import { EQUIPMENT_CATALOG } from './catalog';
import { calculateCombatPower } from './formulas';
import {
  applyXpAndLevelUps,
  calculateLootCombatBonuses,
  evaluateAchievements,
} from './progression';
import { maybeGenerateMobInvite, refreshHitlistBounties, replenishRivals } from './rivals';
import type { BattleReport, GameState, RivalMobster } from './types';

export const MIN_COMBAT_HEALTH = 20;

export interface AttackOutcome {
  ok: boolean;
  error?: string;
  nextState: GameState;
  report?: BattleReport;
  bountyClaimedAmount: number;
}

export interface AiTickOutcome {
  nextState: GameState;
  aiReport: BattleReport | null;
  newsMessage: string | null;
}

const TAUNT_MESSAGES = [
  "Watch your back. My crew doesn't forget a cheap shot.",
  'Nice cash on hand. Thanks for funding my next weapon.',
  'Stay out of my turf or end up in the Hospital.',
  "You're on my list now. Expect company.",
];

function computeRivalPower(
  rival: RivalMobster,
  mode: 'attack' | 'defense'
) {
  const skillBonus = 5 + rival.level * 2;
  return calculateCombatPower(
    rival.equipment,
    EQUIPMENT_CATALOG,
    rival.mobSize,
    skillBonus,
    mode
  );
}

export function resolvePlayerAttack(
  state: GameState,
  rivalId: string,
  nowMs: number,
  rng: () => number = Math.random
): AttackOutcome {
  if (state.resources.health <= MIN_COMBAT_HEALTH) {
    return {
      ok: false,
      error: `Your Health must be above ${MIN_COMBAT_HEALTH} to attack. Visit the Hospital!`,
      nextState: state,
      bountyClaimedAmount: 0,
    };
  }

  if (state.resources.stamina < 1) {
    return {
      ok: false,
      error: 'Need at least 1 Stamina to attack.',
      nextState: state,
      bountyClaimedAmount: 0,
    };
  }

  if (state.myMobIds.includes(rivalId)) {
    return {
      ok: false,
      error: 'Cannot attack someone in your own Mob.',
      nextState: state,
      bountyClaimedAmount: 0,
    };
  }

  const rivalIdx = state.rivals.findIndex((r) => r.id === rivalId);
  if (rivalIdx === -1) {
    return {
      ok: false,
      error: 'Rival mobster not found.',
      nextState: state,
      bountyClaimedAmount: 0,
    };
  }

  const rival = state.rivals[rivalIdx];
  if (rival.health <= 0) {
    return {
      ok: false,
      error: `${rival.name} is currently recovering in the Hospital.`,
      nextState: state,
      bountyClaimedAmount: 0,
    };
  }

  const lootBonuses = calculateLootCombatBonuses(state.lootOwned);
  const playerAtk = calculateCombatPower(
    state.equipmentOwned,
    EQUIPMENT_CATALOG,
    state.mobSize,
    state.skills.attack + lootBonuses.attack,
    'attack'
  );
  const rivalDef = computeRivalPower(rival, 'defense');

  const variance = 0.9 + rng() * 0.2;
  const won = playerAtk.totalPower * variance >= rivalDef.totalPower;

  let damageDealt = 0;
  let damageTaken = 0;
  let cashDelta = 0;
  let xpGained = 0;
  let killedDefender = false;
  let bountyClaimedAmount = 0;

  if (won) {
    damageDealt = 14 + Math.floor(rng() * 19);
    damageTaken = Math.min(2 + Math.floor(rng() * 9), Math.max(0, state.resources.health - 1));
    const stealPct = 0.1 + rng() * 0.15;
    cashDelta = Math.max(150 * rival.level, Math.floor(rival.cashOnHand * stealPct));
    xpGained = 3 + Math.floor(rival.level / 2);
  } else {
    damageDealt = 3 + Math.floor(rng() * 8);
    damageTaken = 12 + Math.floor(rng() * 15);
    cashDelta = -Math.min(50_000, Math.floor(state.resources.cash * 0.08));
    xpGained = state.resources.health - damageTaken <= 0 ? 0 : 1;
  }

  const nextPlayerHealth = Math.max(0, state.resources.health - damageTaken);
  const nextRivalHealth = Math.max(0, rival.health - damageDealt);
  if (won && nextRivalHealth === 0) {
    killedDefender = true;
  }

  let nextHitlist = state.hitlist;
  let bountiesClaimedCount = state.stats.bountiesClaimed;
  if (killedDefender) {
    const matchingBounties = state.hitlist.filter((b) => b.targetRivalId === rival.id);
    if (matchingBounties.length > 0) {
      bountyClaimedAmount = matchingBounties.reduce((sum, b) => sum + b.bountyAmount, 0);
      nextHitlist = state.hitlist.filter((b) => b.targetRivalId !== rival.id);
      if (matchingBounties.some((b) => b.placedBy !== state.playerName)) {
        bountiesClaimedCount += 1;
      }
    }
  }

  const grudgeGain = rival.personality === 'vengeful_operative' ? 40 : 25;
  const updatedRival: RivalMobster = {
    ...rival,
    health: nextRivalHealth,
    cashOnHand: Math.max(
      400 * rival.level,
      rival.cashOnHand - (cashDelta > 0 ? Math.min(rival.cashOnHand, cashDelta) : 0)
    ),
    grudge: rival.grudge + grudgeGain,
  };

  const nextRivals = state.rivals.slice();
  nextRivals[rivalIdx] = updatedRival;

  const baseCash = Math.max(0, state.resources.cash + cashDelta + bountyClaimedAmount);
  const nextStamina = state.resources.stamina - 1;
  const preLevelRes = {
    ...state.resources,
    cash: baseCash,
    health: nextPlayerHealth,
    stamina: nextStamina,
    lastHealthTickMs:
      state.resources.health >= state.resources.maxHealth &&
      nextPlayerHealth < state.resources.maxHealth
        ? nowMs
        : state.resources.lastHealthTickMs,
    lastStaminaTickMs:
      state.resources.stamina >= state.resources.maxStamina &&
      nextStamina < state.resources.maxStamina
        ? nowMs
        : state.resources.lastStaminaTickMs,
  };

  const leveled = applyXpAndLevelUps(preLevelRes, xpGained);

  const midState: GameState = {
    ...state,
    resources: leveled.resources,
    stats: {
      ...state.stats,
      fightsWon: state.stats.fightsWon + (won ? 1 : 0),
      fightsLost: state.stats.fightsLost + (won ? 0 : 1),
      kills: state.stats.kills + (killedDefender ? 1 : 0),
      deaths: state.stats.deaths + (nextPlayerHealth === 0 ? 1 : 0),
      bountiesClaimed: bountiesClaimedCount,
    },
    rivals: nextRivals,
    hitlist: nextHitlist,
    lastSavedAtMs: nowMs,
  };

  const ach = evaluateAchievements(midState);

  const report: BattleReport = {
    timestamp: nowMs,
    attackerName: state.playerName,
    defenderName: rival.name,
    rivalId: rival.id,
    playerInitiated: true,
    won,
    damageDealt,
    damageTaken,
    cashDelta: cashDelta + bountyClaimedAmount,
    xpGained,
    killedDefender,
    playerItemsUsed: playerAtk.usedItems,
    rivalItemsUsed: rivalDef.usedItems,
  };

  return {
    ok: true,
    nextState: ach.nextState,
    report,
    bountyClaimedAmount,
  };
}

export function placeHitlistBounty(
  state: GameState,
  rivalId: string,
  amount: number,
  nowMs: number
): { ok: boolean; error?: string; nextState: GameState } {
  const cleanAmount = Math.floor(amount);
  if (cleanAmount < 10_000) {
    return { ok: false, error: 'Minimum Hitlist bounty is $10,000.', nextState: state };
  }
  if (state.resources.cash < cleanAmount) {
    return { ok: false, error: 'Not enough cash on hand.', nextState: state };
  }
  if (state.myMobIds.includes(rivalId)) {
    return {
      ok: false,
      error: 'Cannot place a bounty on a member of your own Mob.',
      nextState: state,
    };
  }
  const rivalIdx = state.rivals.findIndex((r) => r.id === rivalId);
  if (rivalIdx === -1) {
    return { ok: false, error: 'Target rival not found.', nextState: state };
  }
  const rival = state.rivals[rivalIdx];
  if (rival.health <= 0) {
    return {
      ok: false,
      error: `${rival.name} is already in the Hospital.`,
      nextState: state,
    };
  }

  const nextRivals = state.rivals.slice();
  nextRivals[rivalIdx] = {
    ...rival,
    grudge: rival.grudge + 50,
  };

  const existingIdx = state.hitlist.findIndex((b) => b.targetRivalId === rivalId);
  const nextHitlist = state.hitlist.slice();
  if (existingIdx >= 0) {
    nextHitlist[existingIdx] = {
      ...nextHitlist[existingIdx],
      bountyAmount: nextHitlist[existingIdx].bountyAmount + cleanAmount,
    };
  } else {
    nextHitlist.unshift({
      id: `bounty_${rival.id}_${nowMs}`,
      targetRivalId: rival.id,
      targetName: rival.name,
      targetLevel: rival.level,
      bountyAmount: cleanAmount,
      placedBy: state.playerName,
      createdAtMs: nowMs,
    });
  }

  return {
    ok: true,
    nextState: {
      ...state,
      resources: {
        ...state.resources,
        cash: state.resources.cash - cleanAmount,
      },
      rivals: nextRivals,
      hitlist: nextHitlist,
      lastSavedAtMs: nowMs,
    },
  };
}

export function runAiWorldTick(
  state: GameState,
  nowMs: number,
  rng: () => number = Math.random
): AiTickOutcome {
  const replenished = replenishRivals(state, nowMs, rng);
  const mobSet = new Set(replenished.myMobIds);

  // 1. Heal injured rivals slowly
  const healedRivals = replenished.rivals.map((r) =>
    r.health < r.maxHealth ? { ...r, health: Math.min(r.maxHealth, r.health + 15) } : r
  );

  // 2. Refresh Hitlist & maybe generate a Mob Invite
  const nextHitlist = refreshHitlistBounties(
    healedRivals,
    replenished.hitlist,
    replenished.resources.level,
    replenished.myMobIds,
    nowMs,
    rng
  );

  let nextInvites = replenished.mobInvites;
  if (rng() < 0.35) {
    const invite = maybeGenerateMobInvite(
      healedRivals,
      replenished.myMobIds,
      replenished.mobInvites,
      replenished.resources.level,
      nowMs,
      rng
    );
    if (invite) nextInvites = [...replenished.mobInvites, invite];
  }

  let updatedState: GameState = {
    ...replenished,
    rivals: healedRivals,
    hitlist: nextHitlist,
    mobInvites: nextInvites,
  };

  // 3. Evaluate Rival Retaliation or Opportunistic Mugging
  if (state.resources.health <= MIN_COMBAT_HEALTH) {
    return { nextState: updatedState, aiReport: null, newsMessage: null };
  }

  const provokedPool = healedRivals.filter(
    (r) =>
      !mobSet.has(r.id) &&
      r.health > 20 &&
      r.grudge >= 25 &&
      nowMs - r.lastAttackedMeMs >= 60_000
  );

  const opportunisticPool = healedRivals.filter(
    (r) =>
      !mobSet.has(r.id) &&
      r.health > 20 &&
      Math.abs(r.level - state.resources.level) <= 5 &&
      (r.personality === 'aggressive_muscle' || r.personality === 'bounty_hunter') &&
      nowMs - r.lastAttackedMeMs >= 120_000
  );

  const highUnbankedCash =
    state.resources.cash > 5_000 && state.resources.cash > state.resources.bank * 0.5;
  const baseRaidChance = provokedPool.length > 0 ? 0.55 : highUnbankedCash ? 0.25 : 0.1;

  if (rng() > baseRaidChance) {
    return { nextState: updatedState, aiReport: null, newsMessage: null };
  }

  const attackerPool = provokedPool.length > 0 ? provokedPool : opportunisticPool;
  if (attackerPool.length === 0) {
    return { nextState: updatedState, aiReport: null, newsMessage: null };
  }

  // Pick highest-grudge rival if provoked, else random nearby aggressive rival
  const attacker =
    provokedPool.length > 0
      ? attackerPool.slice().sort((a, b) => b.grudge - a.grudge)[0]
      : attackerPool[Math.floor(rng() * attackerPool.length)];

  const lootBonuses = calculateLootCombatBonuses(state.lootOwned);
  const playerDef = calculateCombatPower(
    state.equipmentOwned,
    EQUIPMENT_CATALOG,
    state.mobSize,
    state.skills.defense + lootBonuses.defense,
    'defense'
  );
  const rivalAtk = computeRivalPower(attacker, 'attack');

  const rivalWon = rivalAtk.totalPower * (0.9 + rng() * 0.2) > playerDef.totalPower;
  const damageToPlayer = rivalWon ? 10 + Math.floor(rng() * 14) : 2 + Math.floor(rng() * 6);
  const damageToRival = rivalWon ? 3 + Math.floor(rng() * 7) : 12 + Math.floor(rng() * 14);
  const stolenFromPlayer = rivalWon
    ? Math.min(state.resources.cash, Math.floor(state.resources.cash * 0.1))
    : 0;

  const nextRivals = healedRivals.map((r) =>
    r.id === attacker.id
      ? {
          ...r,
          health: Math.max(0, r.health - damageToRival),
          grudge: Math.max(0, r.grudge - 15),
          cashOnHand: r.cashOnHand + stolenFromPlayer,
          lastAttackedMeMs: nowMs,
        }
      : r
  );

  const taunt = TAUNT_MESSAGES[Math.floor(rng() * TAUNT_MESSAGES.length)];
  const nextComments = [
    {
      id: `cmt_${attacker.id}_${nowMs}`,
      author: attacker.name,
      text: taunt,
      timestamp: nowMs,
    },
    ...state.comments,
  ].slice(0, 25);

  const nextPlayerHealth = Math.max(0, state.resources.health - damageToPlayer);

  const midState: GameState = {
    ...updatedState,
    resources: {
      ...updatedState.resources,
      cash: Math.max(0, updatedState.resources.cash - stolenFromPlayer),
      health: nextPlayerHealth,
      lastHealthTickMs:
        state.resources.health >= state.resources.maxHealth &&
        nextPlayerHealth < state.resources.maxHealth
          ? nowMs
          : updatedState.resources.lastHealthTickMs,
    },
    stats: {
      ...updatedState.stats,
      fightsWon: updatedState.stats.fightsWon + (rivalWon ? 0 : 1),
      fightsLost: updatedState.stats.fightsLost + (rivalWon ? 1 : 0),
      deaths: updatedState.stats.deaths + (nextPlayerHealth === 0 ? 1 : 0),
    },
    rivals: nextRivals,
    comments: nextComments,
    lastSavedAtMs: nowMs,
  };

  const ach = evaluateAchievements(midState);
  updatedState = ach.nextState;

  const aiReport: BattleReport = {
    timestamp: nowMs,
    attackerName: attacker.name,
    defenderName: state.playerName,
    rivalId: attacker.id,
    playerInitiated: false,
    won: !rivalWon,
    damageDealt: damageToRival,
    damageTaken: damageToPlayer,
    cashDelta: -stolenFromPlayer,
    xpGained: 0,
    killedDefender: false,
    playerItemsUsed: playerDef.usedItems,
    rivalItemsUsed: rivalAtk.usedItems,
  };

  const newsMessage = rivalWon
    ? `${attacker.name} ambushed you! Took ${damageToPlayer} dmg and stole $${stolenFromPlayer.toLocaleString()}.`
    : `${attacker.name} attacked your mob and was repelled (${damageToRival} dmg dealt)!`;

  return {
    nextState: updatedState,
    aiReport,
    newsMessage,
  };
}
