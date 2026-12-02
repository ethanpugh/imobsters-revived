import { describe, expect, it } from 'vitest';
import { createInitialGameState } from '../store/gameStore';
import { MISSION_CATALOG, MISSION_TIER_NAMES } from './catalog';
import {
  allocateSkillPoint,
  applyXpAndLevelUps,
  evaluateAchievements,
  executeGodfatherAction,
  executeMission,
  getBestWeapon,
  getMasteryStars,
} from './progression';

describe('iMobsters progression engine', () => {
  it('handles multi-level-up XP overflow, refills stats, and awards Favor Points', () => {
    const base = createInitialGameState('Vito', 'tycoon');
    base.resources.health = 40;
    base.resources.energy = 2;
    base.resources.stamina = 0;

    // Lv 1 -> 2 is 15 XP, Lv 2 -> 3 is 49 XP (total 64 XP reaches Lv 3)
    const result = applyXpAndLevelUps(base.resources, 70);
    expect(result.levelsGained).toBe(2);
    expect(result.resources.level).toBe(3);
    expect(result.resources.skillPoints).toBe(10);
    expect(result.favorGained).toBe(2);
    expect(result.resources.health).toBe(100);
    expect(result.resources.energy).toBe(35);
    expect(result.resources.stamina).toBe(3);
  });

  it('validates mission gear requirements and rewards mastery stars & loot', () => {
    const base = createInitialGameState('Vito', 'tycoon');
    const missingGear = executeMission(base, 'shakedown_booth');
    expect(missingGear.outcome.ok).toBe(false);
    expect(missingGear.outcome.error).toContain('Brass Knuckles');

    base.missionMastery['pickpocket'] = 9;
    // rng returns 0.05 -> min cash and guarantees 12% loot drop
    const res = executeMission(base, 'pickpocket', () => 0.05);
    expect(res.outcome.ok).toBe(true);
    expect(res.outcome.masteryStarEarned).toBe(true);
    expect(res.outcome.newMasteryStars).toBe(1);
    expect(res.outcome.lootDropped?.id).toBe('silver_chips');
    expect(getMasteryStars(res.nextState.missionMastery['pickpocket'])).toBe(1);
    expect(res.nextState.achievements.rookie).toBe(1);
  });

  it('allocates skill points with 2 SP cost for Stamina', () => {
    const base = createInitialGameState('Vito', 'muscle');
    base.resources.skillPoints = 3;

    const atk = allocateSkillPoint(base, 'attack');
    expect(atk.ok).toBe(true);
    expect(atk.nextState.skills.attack).toBe(9);
    expect(atk.nextState.resources.skillPoints).toBe(2);

    const stam = allocateSkillPoint(atk.nextState, 'stamina');
    expect(stam.ok).toBe(true);
    expect(stam.nextState.resources.maxStamina).toBe(6);
    expect(stam.nextState.resources.skillPoints).toBe(0);

    const fail = allocateSkillPoint(stam.nextState, 'defense');
    expect(fail.ok).toBe(false);
  });

  it('evaluates achievements and executes Godfather Favor Point rewards', () => {
    const base = createInitialGameState('Vito', 'tycoon');
    base.resources.favorPoints = 80;
    base.stats.fightsWon = 30; // Wise Guy Tier 2 (5, 25)

    const ach = evaluateAchievements(base);
    expect(ach.unlockedLabels).toContain('Wise Guy Tier 2');
    expect(ach.favorAwarded).toBe(4);

    // 0.95 roll -> rare loot from Hijacked Shipment
    const shipment = executeGodfatherAction(ach.nextState, 'hijacked_shipment', undefined, () => 0.95);
    expect(shipment.outcome.ok).toBe(true);
    expect(shipment.outcome.lootDropped?.rarity).toBe('rare');
    expect(shipment.nextState.resources.favorPoints).toBe(80 + 4 - 50);

    const mobBoost = executeGodfatherAction(shipment.nextState, 'add_mob_member');
    expect(mobBoost.outcome.ok).toBe(true);
    expect(mobBoost.nextState.mobSize).toBe(2);
  });

  it('selects strongest owned weapon for Home banner', () => {
    expect(getBestWeapon({})).toBeNull();
    expect(getBestWeapon({ switchblade: 3, hk_psg1: 1 })?.id).toBe('hk_psg1');
  });

  it('includes 48 classic missions across 8 tiers (6 per tier)', () => {
    expect(Object.keys(MISSION_TIER_NAMES)).toHaveLength(8);
    expect(MISSION_CATALOG).toHaveLength(48);
    for (let tier = 1; tier <= 8; tier++) {
      expect(MISSION_CATALOG.filter((m) => m.tier === tier)).toHaveLength(6);
    }
  });

  it('prevents spending Favor Points on already-full refills or unchanged names', () => {
    const base = createInitialGameState('Vito', 'tycoon');
    base.resources.favorPoints = 50;

    const fullEnergy = executeGodfatherAction(base, 'refill_energy');
    expect(fullEnergy.outcome.ok).toBe(false);
    expect(fullEnergy.nextState.resources.favorPoints).toBe(50);

    const sameName = executeGodfatherAction(base, 'change_name', { newName: 'Vito' });
    expect(sameName.outcome.ok).toBe(false);
    expect(sameName.nextState.resources.favorPoints).toBe(50);
  });
});
