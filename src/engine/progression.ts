import {
  ACHIEVEMENT_CATALOG,
  EQUIPMENT_BY_ID,
  EQUIPMENT_CATALOG,
  LOOT_BY_ID,
  LOOT_CATALOG,
  MISSION_BY_ID,
  REAL_ESTATE_CATALOG,
} from './catalog';
import { calculateHourlyCashFlow, xpForLevel } from './formulas';
import type {
  AchievementId,
  EquipmentDef,
  GameState,
  LootDef,
  PlayerResources,
} from './types';

export const MASTERY_THRESHOLDS: readonly [number, number, number] = [10, 25, 50];

export type SkillStat = 'attack' | 'defense' | 'health' | 'energy' | 'stamina';

export type GodfatherAction =
  | 'hijacked_shipment'
  | 'receive_cash'
  | 'refill_energy'
  | 'refill_stamina'
  | 'refill_health'
  | 'add_mob_member'
  | 'change_name';

export interface MissionOutcome {
  ok: boolean;
  error?: string;
  missionName: string;
  cashEarned: number;
  xpGained: number;
  levelsGained: number;
  favorGained: number;
  masteryStarEarned: boolean;
  newMasteryStars: 0 | 1 | 2 | 3;
  lootDropped: LootDef | null;
  achievementsUnlocked: string[];
}

export interface GodfatherOutcome {
  ok: boolean;
  error?: string;
  message: string;
  lootDropped?: LootDef | null;
  cashAwarded?: number;
}

export function getMasteryStars(completions: number): 0 | 1 | 2 | 3 {
  if (completions >= MASTERY_THRESHOLDS[2]) return 3;
  if (completions >= MASTERY_THRESHOLDS[1]) return 2;
  if (completions >= MASTERY_THRESHOLDS[0]) return 1;
  return 0;
}

export function getSyndicateRank(level: number): string {
  if (level >= 50) return 'Capo di Tutti Capi';
  if (level >= 38) return 'Consigliere';
  if (level >= 27) return 'Underboss';
  if (level >= 18) return 'Caporegime';
  if (level >= 10) return 'Enforcer';
  if (level >= 5) return 'Made Soldier';
  return 'Street Associate';
}

export function getBestWeapon(
  equipmentOwned: Record<string, number>,
  catalog: readonly EquipmentDef[] = EQUIPMENT_CATALOG
): EquipmentDef | null {
  let best: EquipmentDef | null = null;
  for (const item of catalog) {
    if (item.category !== 'weapon') continue;
    if ((equipmentOwned[item.id] ?? 0) <= 0) continue;
    if (!best || item.attack > best.attack) {
      best = item;
    }
  }
  return best;
}

export function applyXpAndLevelUps(
  resources: PlayerResources,
  xpGained: number
): { resources: PlayerResources; levelsGained: number; favorGained: number } {
  let xp = resources.xp + Math.max(0, Math.floor(xpGained));
  let level = resources.level;
  let skillPoints = resources.skillPoints;
  let favorPoints = resources.favorPoints;
  let levelsGained = 0;
  let favorGained = 0;

  while (xp >= xpForLevel(level)) {
    xp -= xpForLevel(level);
    level += 1;
    levelsGained += 1;
    skillPoints += 5;
    const fpBonus = level % 5 === 0 ? 3 : 1;
    favorPoints += fpBonus;
    favorGained += fpBonus;
  }

  return {
    resources: {
      ...resources,
      xp,
      level,
      skillPoints,
      favorPoints,
      health: levelsGained > 0 ? resources.maxHealth : resources.health,
      energy: levelsGained > 0 ? resources.maxEnergy : resources.energy,
      stamina: levelsGained > 0 ? resources.maxStamina : resources.stamina,
    },
    levelsGained,
    favorGained,
  };
}

function getAchievementMetric(state: GameState, id: AchievementId): number {
  switch (id) {
    case 'rookie':
      return state.stats.missionsCompleted;
    case 'mastermind':
      return state.resources.level;
    case 'big_boss':
      return state.mobSize;
    case 'wise_guy':
      return state.stats.fightsWon;
    case 'hitman':
      return state.stats.bountiesClaimed;
    case 'fall_guy':
      return state.stats.fightsLost;
  }
}

export function evaluateAchievements(state: GameState): {
  nextState: GameState;
  unlockedLabels: string[];
  favorAwarded: number;
} {
  const updatedAchievements = { ...state.achievements };
  const unlockedLabels: string[] = [];
  let favorAwarded = 0;

  for (const def of ACHIEVEMENT_CATALOG) {
    const metric = getAchievementMetric(state, def.id);
    let tier = 0;
    for (const threshold of def.thresholds) {
      if (metric >= threshold) tier += 1;
    }
    const prevTier = updatedAchievements[def.id] ?? 0;
    if (tier > prevTier) {
      const gainedTiers = tier - prevTier;
      updatedAchievements[def.id] = tier;
      favorAwarded += gainedTiers * 2;
      unlockedLabels.push(`${def.name} Tier ${tier}`);
    }
  }

  if (unlockedLabels.length === 0) {
    return { nextState: state, unlockedLabels, favorAwarded: 0 };
  }

  return {
    nextState: {
      ...state,
      achievements: updatedAchievements,
      resources: {
        ...state.resources,
        favorPoints: state.resources.favorPoints + favorAwarded,
      },
    },
    unlockedLabels,
    favorAwarded,
  };
}

export function executeMission(
  state: GameState,
  missionId: string,
  rng: () => number = Math.random,
  nowMs: number = Date.now()
): { nextState: GameState; outcome: MissionOutcome } {
  const mission = MISSION_BY_ID.get(missionId);
  if (!mission) {
    return {
      nextState: state,
      outcome: {
        ok: false,
        error: 'Unknown mission.',
        missionName: missionId,
        cashEarned: 0,
        xpGained: 0,
        levelsGained: 0,
        favorGained: 0,
        masteryStarEarned: false,
        newMasteryStars: 0,
        lootDropped: null,
        achievementsUnlocked: [],
      },
    };
  }

  if (state.resources.level < mission.unlockLevel) {
    return {
      nextState: state,
      outcome: {
        ok: false,
        error: `Requires Level ${mission.unlockLevel}.`,
        missionName: mission.name,
        cashEarned: 0,
        xpGained: 0,
        levelsGained: 0,
        favorGained: 0,
        masteryStarEarned: false,
        newMasteryStars: getMasteryStars(state.missionMastery[mission.id] ?? 0),
        lootDropped: null,
        achievementsUnlocked: [],
      },
    };
  }

  if (state.resources.energy < mission.energyCost) {
    return {
      nextState: state,
      outcome: {
        ok: false,
        error: `Need ${mission.energyCost} Energy.`,
        missionName: mission.name,
        cashEarned: 0,
        xpGained: 0,
        levelsGained: 0,
        favorGained: 0,
        masteryStarEarned: false,
        newMasteryStars: getMasteryStars(state.missionMastery[mission.id] ?? 0),
        lootDropped: null,
        achievementsUnlocked: [],
      },
    };
  }

  if (mission.requiredEquipment) {
    for (const [eqId, reqQty] of Object.entries(mission.requiredEquipment)) {
      if ((state.equipmentOwned[eqId] ?? 0) < reqQty) {
        const eqName = EQUIPMENT_BY_ID.get(eqId)?.name ?? eqId;
        return {
          nextState: state,
          outcome: {
            ok: false,
            error: `Requires ${reqQty}x ${eqName}.`,
            missionName: mission.name,
            cashEarned: 0,
            xpGained: 0,
            levelsGained: 0,
            favorGained: 0,
            masteryStarEarned: false,
            newMasteryStars: getMasteryStars(state.missionMastery[mission.id] ?? 0),
            lootDropped: null,
            achievementsUnlocked: [],
          },
        };
      }
    }
  }

  const cashSpan = mission.cashMax - mission.cashMin;
  const cashEarned = mission.cashMin + Math.floor(rng() * (cashSpan + 1));

  const prevCount = state.missionMastery[mission.id] ?? 0;
  const nextCount = prevCount + 1;
  const prevStars = getMasteryStars(prevCount);
  const nextStars = getMasteryStars(nextCount);
  const masteryStarEarned = nextStars > prevStars;

  let lootDropped: LootDef | null = null;
  if (mission.lootDropId && mission.lootDropChance && rng() < mission.lootDropChance) {
    lootDropped = LOOT_BY_ID.get(mission.lootDropId) ?? null;
  }

  const nextEnergy = state.resources.energy - mission.energyCost;
  const preLevelRes: PlayerResources = {
    ...state.resources,
    cash: state.resources.cash + cashEarned,
    energy: nextEnergy,
    lastEnergyTickMs:
      state.resources.energy >= state.resources.maxEnergy && nextEnergy < state.resources.maxEnergy
        ? nowMs
        : state.resources.lastEnergyTickMs,
    skillPoints: state.resources.skillPoints + (masteryStarEarned ? 1 : 0),
    favorPoints: state.resources.favorPoints + (masteryStarEarned ? 2 : 0),
  };

  const leveled = applyXpAndLevelUps(preLevelRes, mission.xpGain);

  const nextLoot = lootDropped
    ? {
        ...state.lootOwned,
        [lootDropped.id]: (state.lootOwned[lootDropped.id] ?? 0) + 1,
      }
    : state.lootOwned;

  const midState: GameState = {
    ...state,
    resources: leveled.resources,
    stats: {
      ...state.stats,
      missionsCompleted: state.stats.missionsCompleted + 1,
    },
    missionMastery: {
      ...state.missionMastery,
      [mission.id]: nextCount,
    },
    lootOwned: nextLoot,
    lastSavedAtMs: nowMs,
  };

  const ach = evaluateAchievements(midState);

  return {
    nextState: ach.nextState,
    outcome: {
      ok: true,
      missionName: mission.name,
      cashEarned,
      xpGained: mission.xpGain,
      levelsGained: leveled.levelsGained,
      favorGained: leveled.favorGained + (masteryStarEarned ? 2 : 0) + ach.favorAwarded,
      masteryStarEarned,
      newMasteryStars: nextStars,
      lootDropped,
      achievementsUnlocked: ach.unlockedLabels,
    },
  };
}

export function allocateSkillPoint(
  state: GameState,
  stat: SkillStat
): { nextState: GameState; ok: boolean; error?: string } {
  const cost = stat === 'stamina' ? 2 : 1;
  if (state.resources.skillPoints < cost) {
    return {
      nextState: state,
      ok: false,
      error: `Need ${cost} Skill Point${cost > 1 ? 's' : ''}.`,
    };
  }

  const res = { ...state.resources, skillPoints: state.resources.skillPoints - cost };
  const skills = { ...state.skills };

  switch (stat) {
    case 'attack':
      skills.attack += 1;
      break;
    case 'defense':
      skills.defense += 1;
      break;
    case 'health':
      res.maxHealth += 10;
      res.health += 10;
      break;
    case 'energy':
      res.maxEnergy += 1;
      res.energy += 1;
      break;
    case 'stamina':
      res.maxStamina += 1;
      res.stamina += 1;
      break;
  }

  return {
    nextState: {
      ...state,
      resources: res,
      skills,
      lastSavedAtMs: Date.now(),
    },
    ok: true,
  };
}

export function calculateGodfatherCashAmount(state: GameState): number {
  const flow = calculateHourlyCashFlow(
    state.realEstateOwned,
    REAL_ESTATE_CATALOG,
    state.equipmentOwned,
    EQUIPMENT_CATALOG,
    state.characterClass
  );
  return Math.max(10_000, state.resources.level * 25_000 + Math.max(0, flow.grossIncome) * 3);
}

export function executeGodfatherAction(
  state: GameState,
  action: GodfatherAction,
  payload?: { newName?: string },
  rng: () => number = Math.random
): { nextState: GameState; outcome: GodfatherOutcome } {
  const costs: Record<GodfatherAction, number> = {
    hijacked_shipment: 50,
    receive_cash: 10,
    refill_energy: 10,
    refill_stamina: 10,
    refill_health: 10,
    add_mob_member: 20,
    change_name: 15,
  };

  const fpCost = costs[action];
  if (state.resources.favorPoints < fpCost) {
    return {
      nextState: state,
      outcome: {
        ok: false,
        error: `Requires ${fpCost} Favor Points.`,
        message: `Requires ${fpCost} Favor Points.`,
      },
    };
  }

  const baseRes: PlayerResources = {
    ...state.resources,
    favorPoints: state.resources.favorPoints - fpCost,
  };

  switch (action) {
    case 'hijacked_shipment': {
      const roll = rng();
      const targetRarity: LootDef['rarity'] =
        roll < 0.55 ? 'common' : roll < 0.9 ? 'uncommon' : 'rare';
      const pool = LOOT_CATALOG.filter((l) => l.rarity === targetRarity);
      const picked = pool[Math.floor(rng() * pool.length)] ?? LOOT_CATALOG[0];
      const bonusCash = Math.floor(calculateGodfatherCashAmount(state) * 0.5);

      return {
        nextState: {
          ...state,
          resources: {
            ...baseRes,
            cash: baseRes.cash + bonusCash,
          },
          lootOwned: {
            ...state.lootOwned,
            [picked.id]: (state.lootOwned[picked.id] ?? 0) + 1,
          },
          lastSavedAtMs: Date.now(),
        },
        outcome: {
          ok: true,
          lootDropped: picked,
          cashAwarded: bonusCash,
          message: `Hijacked Shipment yielded [${picked.rarity.toUpperCase()}] ${picked.name} + $${bonusCash.toLocaleString()}!`,
        },
      };
    }

    case 'receive_cash': {
      const cashAwarded = calculateGodfatherCashAmount(state);
      return {
        nextState: {
          ...state,
          resources: { ...baseRes, cash: baseRes.cash + cashAwarded },
          lastSavedAtMs: Date.now(),
        },
        outcome: {
          ok: true,
          cashAwarded,
          message: `The Godfather wired $${cashAwarded.toLocaleString()} to your pocket.`,
        },
      };
    }

    case 'refill_energy':
      if (state.resources.energy >= state.resources.maxEnergy) {
        return {
          nextState: state,
          outcome: { ok: false, error: 'Energy is already full.', message: 'Energy is already full.' },
        };
      }
      return {
        nextState: {
          ...state,
          resources: { ...baseRes, energy: baseRes.maxEnergy, lastEnergyTickMs: Date.now() },
          lastSavedAtMs: Date.now(),
        },
        outcome: { ok: true, message: 'Energy refilled to maximum!' },
      };

    case 'refill_stamina':
      if (state.resources.stamina >= state.resources.maxStamina) {
        return {
          nextState: state,
          outcome: { ok: false, error: 'Stamina is already full.', message: 'Stamina is already full.' },
        };
      }
      return {
        nextState: {
          ...state,
          resources: { ...baseRes, stamina: baseRes.maxStamina, lastStaminaTickMs: Date.now() },
          lastSavedAtMs: Date.now(),
        },
        outcome: { ok: true, message: 'Stamina refilled to maximum!' },
      };

    case 'refill_health':
      if (state.resources.health >= state.resources.maxHealth) {
        return {
          nextState: state,
          outcome: { ok: false, error: 'Health is already full.', message: 'Health is already full.' },
        };
      }
      return {
        nextState: {
          ...state,
          resources: { ...baseRes, health: baseRes.maxHealth, lastHealthTickMs: Date.now() },
          lastSavedAtMs: Date.now(),
        },
        outcome: { ok: true, message: 'Health restored to maximum!' },
      };

    case 'add_mob_member': {
      const mid: GameState = {
        ...state,
        mobSize: state.mobSize + 1,
        resources: baseRes,
        lastSavedAtMs: Date.now(),
      };
      const ach = evaluateAchievements(mid);
      return {
        nextState: ach.nextState,
        outcome: { ok: true, message: `Added +1 Mob Member (Mob Size: ${ach.nextState.mobSize}).` },
      };
    }

    case 'change_name': {
      const cleanName = (payload?.newName ?? '').trim().slice(0, 24);
      if (!cleanName) {
        return {
          nextState: state,
          outcome: { ok: false, error: 'Enter a valid name.', message: 'Enter a valid name.' },
        };
      }
      if (cleanName === state.playerName) {
        return {
          nextState: state,
          outcome: { ok: false, error: 'Enter a different name.', message: 'Enter a different name.' },
        };
      }
      return {
        nextState: {
          ...state,
          playerName: cleanName,
          resources: baseRes,
          lastSavedAtMs: Date.now(),
        },
        outcome: { ok: true, message: `Renamed mobster to "${cleanName}".` },
      };
    }
  }
}

export function calculateLootCombatBonuses(
  lootOwned: Record<string, number>,
  catalog: readonly LootDef[] = LOOT_CATALOG
): { attack: number; defense: number } {
  let attack = 0;
  let defense = 0;
  for (const item of catalog) {
    const qty = Math.max(0, lootOwned[item.id] ?? 0);
    attack += qty * item.attackBonus;
    defense += qty * item.defenseBonus;
  }
  return { attack, defense };
}
