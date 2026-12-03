import { describe, expect, it } from 'vitest';
import { createInitialGameState } from '../store/gameStore';
import { placeHitlistBounty, resolvePlayerAttack, runAiWorldTick } from './combat';
import {
  ensureWorldPopulated,
  generateRivalEcosystem,
  getRivalsNearLevel,
  replenishRivals,
} from './rivals';

describe('iMobsters PvE rivals and combat engine', () => {
  it('generates 54 procedural rivals across levels 1-55 with all 4 personalities', () => {
    const rivals = generateRivalEcosystem(163);
    expect(rivals).toHaveLength(54);
    expect(rivals[0].level).toBe(1);
    expect(rivals[rivals.length - 1].level).toBe(55);

    const personalities = new Set(rivals.map((r) => r.personality));
    expect(personalities.size).toBe(4);
  });

  it('enforces 20 HP floor and resolves player attack with item breakdown and bounty claim', () => {
    const base = ensureWorldPopulated(createInitialGameState('Vito', 'muscle'), 1_000_000);
    base.resources.health = 18;
    const targetId = base.rivals[0].id;

    const tooWeak = resolvePlayerAttack(base, targetId, 1_000_000);
    expect(tooWeak.ok).toBe(false);
    expect(tooWeak.error).toContain('20');

    // Give player strong gear and enough HP/stamina to finish a low-HP rival on Hitlist
    base.resources.health = 100;
    base.equipmentOwned = { hk_psg1: 2, kevlar_vest: 2 };
    base.rivals[0] = { ...base.rivals[0], health: 10 };
    base.hitlist = [
      {
        id: 'test_bounty',
        targetRivalId: targetId,
        targetName: base.rivals[0].name,
        targetLevel: base.rivals[0].level,
        bountyAmount: 25_000,
        placedBy: 'Syndicate',
        createdAtMs: 1_000_000,
      },
    ];

    const res = resolvePlayerAttack(base, targetId, 1_001_000, () => 0.5);
    expect(res.ok).toBe(true);
    expect(res.report?.won).toBe(true);
    expect(res.report?.killedDefender).toBe(true);
    expect(res.bountyClaimedAmount).toBe(25_000);
    expect(res.nextState.stats.kills).toBe(1);
    expect(res.nextState.stats.bountiesClaimed).toBe(1);
    expect(res.nextState.hitlist).toHaveLength(0);
    expect(res.report?.playerItemsUsed.length).toBeGreaterThan(0);
  });

  it('places Hitlist bounties and spikes rival grudge', () => {
    const base = ensureWorldPopulated(createInitialGameState('Vito', 'tycoon'), 1_000_000);
    base.resources.cash = 50_000;
    const rival = base.rivals[2];

    const placed = placeHitlistBounty(base, rival.id, 15_000, 1_005_000);
    expect(placed.ok).toBe(true);
    expect(placed.nextState.resources.cash).toBe(35_000);
    expect(placed.nextState.rivals[2].grudge).toBe(50);
    expect(
      placed.nextState.hitlist.some(
        (b) => b.targetRivalId === rival.id && b.bountyAmount >= 15_000
      )
    ).toBe(true);
  });

  it('triggers AI retaliation when a rival holds grudge and respects 20 HP hospital protection', () => {
    const base = ensureWorldPopulated(createInitialGameState('Vito', 'tycoon'), 1_000_000);
    base.rivals[1] = { ...base.rivals[1], grudge: 60 };

    const tick = runAiWorldTick(base, 1_200_000, () => 0.1);
    expect(tick.aiReport).not.toBeNull();
    expect(tick.aiReport?.rivalId).toBe(base.rivals[1].id);
    expect(tick.nextState.comments.length).toBeGreaterThan(0);

    // Below 20 HP -> safe from AI ambush
    const hospitalized = {
      ...tick.nextState,
      resources: { ...tick.nextState.resources, health: 15 },
    };
    const safeTick = runAiWorldTick(hospitalized, 1_500_000, () => 0.05);
    expect(safeTick.aiReport).toBeNull();
  });

  it('rejects bounties on own mob or 0-HP rivals and prevents self-bounty achievement farming', () => {
    const base = ensureWorldPopulated(createInitialGameState('Vito', 'muscle'), 1_000_000);
    base.resources.cash = 100_000;
    base.mobSize = 5;
    base.equipmentOwned = { hk_psg1: 5, kevlar_vest: 5 };
    const mobMember = base.rivals[0];
    base.myMobIds = [mobMember.id];

    const mobReject = placeHitlistBounty(base, mobMember.id, 10_000, 1_001_000);
    expect(mobReject.ok).toBe(false);

    const target = base.rivals[1];
    base.rivals[1] = { ...target, health: 0 };
    const hospReject = placeHitlistBounty(base, target.id, 10_000, 1_001_000);
    expect(hospReject.ok).toBe(false);

    // Self-placed bounty on low-HP rival should not increment bountiesClaimed
    base.rivals[1] = { ...target, health: 5 };
    base.hitlist = [];
    const selfPlaced = placeHitlistBounty(base, target.id, 10_000, 1_002_000);
    expect(selfPlaced.ok).toBe(true);

    const kill = resolvePlayerAttack(selfPlaced.nextState, target.id, 1_003_000, () => 0.5);
    expect(kill.ok).toBe(true);
    expect(kill.report?.killedDefender).toBe(true);
    expect(kill.bountyClaimedAmount).toBe(10_000);
    expect(kill.nextState.stats.bountiesClaimed).toBe(0);
  });

  it('preserves Syndicate attribution when topping up an existing Hitlist bounty', () => {
    const base = ensureWorldPopulated(createInitialGameState('Vito', 'muscle'), 1_000_000);
    base.resources.cash = 100_000;
    base.mobSize = 5;
    base.equipmentOwned = { hk_psg1: 5, kevlar_vest: 5 };

    const target = base.rivals[1];
    base.rivals[1] = { ...target, health: 5 };
    base.hitlist = [
      {
        id: 'syndicate_bounty',
        targetRivalId: target.id,
        targetName: target.name,
        targetLevel: target.level,
        bountyAmount: 20_000,
        placedBy: 'Underworld Syndicate',
        createdAtMs: 1_000_000,
      },
    ];

    const toppedUp = placeHitlistBounty(base, target.id, 10_000, 1_001_000);
    expect(toppedUp.ok).toBe(true);
    expect(toppedUp.nextState.hitlist[0].placedBy).toBe('Underworld Syndicate');
    expect(toppedUp.nextState.hitlist[0].bountyAmount).toBe(30_000);

    const kill = resolvePlayerAttack(toppedUp.nextState, target.id, 1_002_000, () => 0.5);
    expect(kill.ok).toBe(true);
    expect(kill.bountyClaimedAmount).toBe(30_000);
    expect(kill.nextState.stats.bountiesClaimed).toBe(1);
  });

  it('procedurally replenishes rivals and bounties when all initial rivals are recruited or player exceeds Lv 55', () => {
    const base = ensureWorldPopulated(createInitialGameState('Vito', 'muscle'), 1_000_000);
    const allInitialIds = base.rivals.map((r) => r.id);

    const exhaustedState = {
      ...base,
      myMobIds: allInitialIds,
      mobSize: 1 + allInitialIds.length,
      hitlist: [],
      resources: {
        ...base.resources,
        level: 75,
      },
    };

    const replenished = ensureWorldPopulated(exhaustedState, 2_000_000);
    const available = getRivalsNearLevel(
      replenished.rivals,
      replenished.resources.level,
      replenished.myMobIds,
      20
    );

    expect(available.length).toBeGreaterThanOrEqual(12);
    expect(replenished.hitlist.length).toBeGreaterThanOrEqual(4);

    // Every generated rival should have a unique ID, unique name, and scale around Lv 75
    const ids = new Set(replenished.rivals.map((r) => r.id));
    const names = new Set(replenished.rivals.map((r) => r.name));
    expect(ids.size).toBe(replenished.rivals.length);
    expect(names.size).toBe(replenished.rivals.length);
    expect(available.every((r) => r.level >= 70 && r.level <= 81)).toBe(true);

    // Subsequent call when pool is already healthy should be a no-op
    const secondPass = replenishRivals(replenished, 2_005_000);
    expect(secondPass).toBe(replenished);
  });

  it('prevents winning a fight from killing the player via recoil damage', () => {
    const base = ensureWorldPopulated(createInitialGameState('Vito', 'muscle'), 1_000_000);
    base.resources.health = 21;
    base.mobSize = 10;
    base.equipmentOwned = { vulcan_minigun: 10, bunker_suit: 10 };
    const targetId = base.rivals[0].id;

    // rng = 0.99 would normally deal 10 recoil damage
    const res = resolvePlayerAttack(base, targetId, 1_001_000, () => 0.99);
    expect(res.ok).toBe(true);
    expect(res.report?.won).toBe(true);
    expect(res.nextState.resources.health).toBeGreaterThanOrEqual(1);
    expect(res.nextState.stats.deaths).toBe(0);
  });
});
