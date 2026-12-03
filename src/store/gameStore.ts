import { create } from 'zustand';
import { playSfx, setMusicState, type SfxKey } from '../audio/soundManager';
import {
  clearGameState,
  db,
  importSaveJson,
  loadGameState,
  saveGameState,
} from '../db/saveDb';
import {
  CLASS_CONFIG,
  EQUIPMENT_BY_ID,
  EQUIPMENT_CATALOG,
  REAL_ESTATE_BY_ID,
} from '../engine/catalog';
import {
  placeHitlistBounty,
  resolvePlayerAttack,
  runAiWorldTick,
} from '../engine/combat';
import {
  advanceTimers,
  calculateBulkPropertyCost,
  calculateHospitalHealCost,
  calculateMaxAffordableProperties,
  calculatePropertySellRefund,
} from '../engine/economy';
import { calculateBankDeposit } from '../engine/formulas';
import {
  simulateOfflinePeriod,
  type OfflineReportSummary,
} from '../engine/offline';
import {
  allocateSkillPoint,
  evaluateAchievements,
  executeGodfatherAction,
  executeMission,
  type GodfatherAction,
  type MissionOutcome,
  type SkillStat,
} from '../engine/progression';
import { ensureWorldPopulated, replenishRivals } from '../engine/rivals';
import type {
  BattleReport,
  CharacterClass,
  EquipmentCategory,
  GameState,
  NewsFeedItem,
} from '../engine/types';

export type ViewMode = 'auto' | 'mobile' | 'desktop';

export type ScreenId =
  | 'home'
  | 'missions'
  | 'attack'
  | 'equipment'
  | 'real_estate'
  | 'bank'
  | 'hospital'
  | 'godfather'
  | 'profile'
  | 'recruit'
  | 'settings'
  | 'help';

const DAILY_FAVOR_KEY = 'imobsters_last_daily_favor';
const UI_PREFS_KEY = 'imobsters_ui_prefs';

interface UiPrefs {
  viewMode: ViewMode;
  audioMuted: boolean;
  musicTrack: 1 | 2 | 3;
}

const DEFAULT_UI_PREFS: UiPrefs = {
  viewMode: 'auto',
  audioMuted: false,
  musicTrack: 1,
};

function readUiPrefs(): UiPrefs {
  if (typeof window === 'undefined') return DEFAULT_UI_PREFS;
  try {
    const raw = window.localStorage.getItem(UI_PREFS_KEY);
    if (!raw) return DEFAULT_UI_PREFS;
    const parsed = JSON.parse(raw) as Partial<UiPrefs>;
    return {
      viewMode:
        parsed.viewMode === 'mobile' || parsed.viewMode === 'desktop' || parsed.viewMode === 'auto'
          ? parsed.viewMode
          : 'auto',
      audioMuted: typeof parsed.audioMuted === 'boolean' ? parsed.audioMuted : false,
      musicTrack:
        parsed.musicTrack === 1 || parsed.musicTrack === 2 || parsed.musicTrack === 3
          ? parsed.musicTrack
          : 1,
    };
  } catch {
    return DEFAULT_UI_PREFS;
  }
}

function writeUiPrefs(prefs: UiPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(UI_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage restriction
  }
}

function todayDateKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function readDailyFavorClaimed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(DAILY_FAVOR_KEY) === todayDateKey();
  } catch {
    return false;
  }
}

function isDailyFavorClaimedForState(game: GameState): boolean {
  const today = todayDateKey();
  if (game.lastDailyFavorDate !== undefined) {
    return game.lastDailyFavorDate === today;
  }
  return readDailyFavorClaimed();
}

function writeDailyFavorClaimed(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DAILY_FAVOR_KEY, todayDateKey());
  } catch {
    // Ignore storage restriction
  }
}

function generateMobCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function createInitialGameState(
  playerName = 'Don Vito',
  characterClass: CharacterClass = 'tycoon'
): GameState {
  const now = Date.now();
  const cfg = CLASS_CONFIG[characterClass];
  return {
    version: 1,
    initialized: false,
    playerName,
    mobCode: generateMobCode(),
    characterClass,
    mobSize: 1,
    resources: {
      cash: 5_000,
      bank: 0,
      favorPoints: 10,
      health: 100,
      maxHealth: 100,
      energy: cfg.startingEnergy,
      maxEnergy: cfg.startingEnergy,
      stamina: cfg.startingStamina,
      maxStamina: cfg.startingStamina,
      xp: 0,
      level: 1,
      skillPoints: 0,
      lastIncomeTickMs: now,
      lastHealthTickMs: now,
      lastEnergyTickMs: now,
      lastStaminaTickMs: now,
    },
    skills: {
      attack: cfg.startingAttack,
      defense: cfg.startingDefense,
    },
    stats: {
      missionsCompleted: 0,
      fightsWon: 0,
      fightsLost: 0,
      kills: 0,
      deaths: 0,
      bountiesClaimed: 0,
      totalIncomeCollected: 0,
    },
    equipmentOwned: {},
    realEstateOwned: {},
    lootOwned: {},
    missionMastery: {},
    achievements: {
      big_boss: 0,
      fall_guy: 0,
      hitman: 0,
      mastermind: 0,
      rookie: 0,
      wise_guy: 0,
    },
    rivals: [],
    hitlist: [],
    mobInvites: [],
    myMobIds: [],
    comments: [],
    lastSavedAtMs: now,
  };
}

interface GameStore {
  hydrated: boolean;
  showSplash: boolean;
  activeScreen: ScreenId;
  viewMode: ViewMode;
  audioMuted: boolean;
  musicEnabled: boolean;
  musicTrack: 1 | 2 | 3;
  game: GameState;
  newsFeed: NewsFeedItem[];
  battleLogs: BattleReport[];
  lastBattleReport: BattleReport | null;
  lastAiTickMs: number;
  offlineSummary: OfflineReportSummary | null;
  lastFeedback: string | null;
  feedbackSeq: number;
  lastMissionOutcome: MissionOutcome | null;
  missionTier: number;
  equipmentCategory: EquipmentCategory;
  dailyFavorClaimed: boolean;

  hydrate: () => Promise<void>;
  dismissSplash: () => void;
  openSplash: () => void;
  dismissOfflineSummary: () => void;
  clearFeedback: () => void;
  clearMissionOutcome: () => void;
  setScreen: (screen: ScreenId) => void;
  setMissionTier: (tier: number) => void;
  setEquipmentCategory: (category: EquipmentCategory) => void;
  setViewMode: (mode: ViewMode) => void;
  setAudioMuted: (muted: boolean) => void;
  setMusicEnabled: (enabled: boolean) => void;
  setMusicTrack: (track: 1 | 2 | 3) => void;
  completeOnboarding: (playerName: string, characterClass: CharacterClass) => Promise<void>;
  tickNow: () => Promise<void>;
  buyRealEstate: (propertyId: string, qty: number | 'max') => Promise<void>;
  sellRealEstate: (propertyId: string, qty: number) => Promise<void>;
  buyEquipment: (itemId: string, qty: number | 'max') => Promise<void>;
  sellEquipment: (itemId: string, qty: number) => Promise<void>;
  doMission: (missionId: string) => Promise<void>;
  spendSkillPoint: (stat: SkillStat) => Promise<void>;
  redeemGodfather: (action: GodfatherAction, newName?: string) => Promise<void>;
  claimDailyFavor: () => Promise<void>;
  depositBank: (amount: number) => Promise<void>;
  withdrawBank: (amount: number) => Promise<void>;
  healAtHospital: () => Promise<void>;
  attackRival: (rivalId: string) => Promise<void>;
  bountyRival: (rivalId: string, amount: number) => Promise<void>;
  leaveCommentOnWall: (author: string, text: string) => Promise<void>;
  acceptMobInvite: (inviteId: string) => Promise<void>;
  rejectMobInvite: (inviteId: string) => Promise<void>;
  acceptAllMobInvites: () => Promise<void>;
  recruitRivalById: (rivalId: string) => Promise<void>;
  removeMobMember: (rivalId: string) => Promise<void>;
  removeHiredMobMember: () => Promise<void>;
  broadcastToMob: (message: string) => Promise<void>;
  simulateRivalEvent: () => Promise<void>;
  simulateOneHour: () => Promise<void>;
  importSaveString: (jsonStr: string) => Promise<void>;
  resetProfile: () => Promise<void>;
  addNewsItem: (kind: NewsFeedItem['kind'], message: string) => Promise<void>;
  logBattleReport: (report: BattleReport) => Promise<void>;
}

let isTicking = false;
const initialUiPrefs = readUiPrefs();

export const useGameStore = create<GameStore>((set, get) => {
  const pushFeedback = (message: string, extra?: Partial<GameStore>) =>
    set((s) => ({
      ...extra,
      lastFeedback: message,
      feedbackSeq: s.feedbackSeq + 1,
    }));

  return {
  hydrated: false,
  showSplash: true,
  activeScreen: 'home',
  viewMode: initialUiPrefs.viewMode,
  audioMuted: initialUiPrefs.audioMuted,
  musicEnabled: false,
  musicTrack: initialUiPrefs.musicTrack,
  game: createInitialGameState(),
  newsFeed: [],
  battleLogs: [],
  lastBattleReport: null,
  lastAiTickMs: Date.now(),
  offlineSummary: null,
  lastFeedback: null,
  feedbackSeq: 0,
  lastMissionOutcome: null,
  missionTier: 1,
  equipmentCategory: 'weapon',
  dailyFavorClaimed: readDailyFavorClaimed(),

  hydrate: async () => {
    try {
      const [saved, recentNews, recentBattles] = await Promise.all([
        loadGameState(),
        db.newsFeed.orderBy('timestamp').reverse().limit(50).toArray(),
        db.battleLogs.orderBy('timestamp').reverse().limit(30).toArray(),
      ]);

      if (saved) {
        const now = Date.now();
        const populated = ensureWorldPopulated(saved, now);
        const { nextState, summary } = simulateOfflinePeriod(populated, now);
        const awayEnough =
          saved.initialized &&
          summary.elapsedMs >= 5 * 60 * 1000 &&
          (summary.incomeTicks > 0 ||
            summary.healthGained > 0 ||
            summary.energyGained > 0 ||
            summary.staminaGained > 0 ||
            summary.aiAttacksReceived > 0);

        if (nextState !== saved) {
          await saveGameState(nextState);
        }

        set({
          game: nextState,
          newsFeed: recentNews,
          battleLogs: recentBattles,
          lastBattleReport: summary.aiReports[0] ?? recentBattles[0] ?? null,
          offlineSummary: awayEnough ? summary : null,
          hydrated: true,
          dailyFavorClaimed: isDailyFavorClaimedForState(nextState),
        });

        for (const r of summary.aiReports) {
          await get().logBattleReport(r);
          await get().addNewsItem(
            'combat',
            r.won
              ? `Offline: Repelled ambush from ${r.attackerName}.`
              : `Offline: ${r.attackerName} mugged you for $${Math.abs(r.cashDelta).toLocaleString()}!`
          );
        }
        return;
      }

      set({
        newsFeed: recentNews,
        battleLogs: recentBattles,
        hydrated: true,
        dailyFavorClaimed: readDailyFavorClaimed(),
      });
    } catch {
      set({ hydrated: true });
    }
  },

  dismissSplash: () => {
    playSfx('tap', get().audioMuted);
    set({ showSplash: false });
  },

  openSplash: () => {
    playSfx('tap', get().audioMuted);
    set({ showSplash: true });
  },

  dismissOfflineSummary: () => set({ offlineSummary: null }),
  clearFeedback: () => set({ lastFeedback: null }),
  clearMissionOutcome: () => set({ lastMissionOutcome: null }),

  setScreen: (screen) => {
    playSfx('tap', get().audioMuted);
    set({ activeScreen: screen, lastFeedback: null, lastMissionOutcome: null });
  },

  setMissionTier: (missionTier) => set({ missionTier }),
  setEquipmentCategory: (equipmentCategory) => set({ equipmentCategory }),

  setViewMode: (viewMode) => {
    playSfx('tap', get().audioMuted);
    set({ viewMode });
    const { audioMuted, musicTrack } = get();
    writeUiPrefs({ viewMode, audioMuted, musicTrack });
  },

  setAudioMuted: (audioMuted) => {
    set({ audioMuted });
    const { viewMode, musicEnabled, musicTrack } = get();
    writeUiPrefs({ viewMode, audioMuted, musicTrack });
    setMusicState(musicEnabled, audioMuted, musicTrack);
  },

  setMusicEnabled: (musicEnabled) => {
    set({ musicEnabled });
    const { audioMuted, musicTrack } = get();
    setMusicState(musicEnabled, audioMuted, musicTrack);
  },

  setMusicTrack: (musicTrack) => {
    set({ musicTrack });
    const { viewMode, musicEnabled, audioMuted } = get();
    writeUiPrefs({ viewMode, audioMuted, musicTrack });
    setMusicState(musicEnabled, audioMuted, musicTrack);
  },

  completeOnboarding: async (playerName, characterClass) => {
    const cleanName = playerName.trim().slice(0, 24) || 'Don Vito';
    const fresh = ensureWorldPopulated(createInitialGameState(cleanName, characterClass));
    fresh.initialized = true;
    await saveGameState(fresh);
    playSfx('cashregisteropen1', get().audioMuted);
    set({
      game: fresh,
      activeScreen: 'home',
      showSplash: false,
      lastAiTickMs: Date.now(),
    });
    await get().addNewsItem(
      'recruit',
      `${cleanName} joined the underworld as a ${CLASS_CONFIG[characterClass].name}.`
    );
  },

  tickNow: async () => {
    if (isTicking) return;
    isTicking = true;
    try {
      const { game, lastAiTickMs, audioMuted, dailyFavorClaimed } = get();
      const latestClaimed = isDailyFavorClaimedForState(game);
      if (latestClaimed !== dailyFavorClaimed) {
        set({ dailyFavorClaimed: latestClaimed });
      }
      if (!game.initialized) return;
      const now = Date.now();
      const { nextState, summary } = advanceTimers(game, now, EQUIPMENT_CATALOG);

      let workingState = nextState;
      let stateChanged = nextState !== game;
      let aiResult: ReturnType<typeof runAiWorldTick> | null = null;
      let nextAiTickMs = lastAiTickMs;

      if (now - lastAiTickMs >= 45_000) {
        aiResult = runAiWorldTick(workingState, now);
        workingState = aiResult.nextState;
        stateChanged = true;
        nextAiTickMs = now;
      }

      if (stateChanged) {
        set({
          game: workingState,
          lastAiTickMs: nextAiTickMs,
          ...(aiResult?.aiReport ? { lastBattleReport: aiResult.aiReport } : {}),
        });
        if (aiResult?.aiReport) {
          playSfx('gunfire2', audioMuted);
          await get().logBattleReport(aiResult.aiReport);
        }
        if (aiResult?.newsMessage) {
          await get().addNewsItem('combat', aiResult.newsMessage);
        }
        await saveGameState(workingState);
        if (summary.incomeTicks > 0 && summary.netCashDelta !== 0) {
          const sign = summary.netCashDelta >= 0 ? '+' : '-';
          await get().addNewsItem(
            'income',
            `Hourly payout collected: ${sign}$${Math.abs(summary.netCashDelta).toLocaleString()}.`
          );
        }
      }
    } finally {
      isTicking = false;
    }
  },

  buyRealEstate: async (propertyId, qty) => {
    const { game, audioMuted } = get();
    const prop = REAL_ESTATE_BY_ID.get(propertyId);
    if (!prop || game.resources.level < prop.unlockLevel) return;

    const owned = game.realEstateOwned[propertyId] ?? 0;
    let buyQty = 0;
    let totalCost = 0;

    if (qty === 'max') {
      const res = calculateMaxAffordableProperties(game.resources.cash, prop.cost, owned);
      buyQty = res.qty;
      totalCost = res.totalCost;
    } else {
      buyQty = Math.max(1, Math.floor(qty));
      totalCost = calculateBulkPropertyCost(prop.cost, owned, buyQty);
    }

    if (buyQty <= 0 || game.resources.cash < totalCost) {
      pushFeedback(`Not enough cash to buy ${prop.name}.`);
      return;
    }

    const updated: GameState = {
      ...game,
      resources: {
        ...game.resources,
        cash: game.resources.cash - totalCost,
      },
      realEstateOwned: {
        ...game.realEstateOwned,
        [propertyId]: owned + buyQty,
      },
      lastSavedAtMs: Date.now(),
    };

    playSfx('cashregisteropen1', audioMuted);
    pushFeedback(`Purchased ${buyQty}x ${prop.name} for $${totalCost.toLocaleString()}.`, {
      game: updated,
    });
    await saveGameState(updated);
  },

  sellRealEstate: async (propertyId, qty) => {
    const { game, audioMuted } = get();
    const prop = REAL_ESTATE_BY_ID.get(propertyId);
    const owned = game.realEstateOwned[propertyId] ?? 0;
    if (!prop || owned <= 0) return;

    const { soldQty, refund } = calculatePropertySellRefund(prop.cost, owned, qty);
    if (soldQty <= 0) return;

    const updated: GameState = {
      ...game,
      resources: {
        ...game.resources,
        cash: game.resources.cash + refund,
      },
      realEstateOwned: {
        ...game.realEstateOwned,
        [propertyId]: owned - soldQty,
      },
      lastSavedAtMs: Date.now(),
    };

    playSfx('cashregisterclose1', audioMuted);
    pushFeedback(`Sold ${soldQty}x ${prop.name} for $${refund.toLocaleString()}.`, {
      game: updated,
    });
    await saveGameState(updated);
  },

  buyEquipment: async (itemId, qty) => {
    const { game, audioMuted } = get();
    const item = EQUIPMENT_BY_ID.get(itemId);
    if (!item || game.resources.level < item.unlockLevel) return;

    const owned = game.equipmentOwned[itemId] ?? 0;
    const buyQty =
      qty === 'max'
        ? Math.min(100, Math.floor(game.resources.cash / item.cost))
        : Math.max(1, Math.floor(qty));
    const totalCost = buyQty * item.cost;

    if (buyQty <= 0 || game.resources.cash < totalCost) {
      pushFeedback(`Not enough cash to buy ${item.name}.`);
      return;
    }

    const updated: GameState = {
      ...game,
      resources: {
        ...game.resources,
        cash: game.resources.cash - totalCost,
      },
      equipmentOwned: {
        ...game.equipmentOwned,
        [itemId]: owned + buyQty,
      },
      lastSavedAtMs: Date.now(),
    };

    playSfx('cashregisteropen1', audioMuted);
    pushFeedback(`Bought ${buyQty}x ${item.name} for $${totalCost.toLocaleString()}.`, {
      game: updated,
    });
    await saveGameState(updated);
  },

  sellEquipment: async (itemId, qty) => {
    const { game, audioMuted } = get();
    const item = EQUIPMENT_BY_ID.get(itemId);
    const owned = game.equipmentOwned[itemId] ?? 0;
    if (!item || owned <= 0) return;

    const soldQty = Math.min(owned, Math.max(1, Math.floor(qty)));
    const refund = Math.floor(soldQty * item.cost * 0.5);

    const updated: GameState = {
      ...game,
      resources: {
        ...game.resources,
        cash: game.resources.cash + refund,
      },
      equipmentOwned: {
        ...game.equipmentOwned,
        [itemId]: owned - soldQty,
      },
      lastSavedAtMs: Date.now(),
    };

    playSfx('cashregisterclose1', audioMuted);
    pushFeedback(`Sold ${soldQty}x ${item.name} for $${refund.toLocaleString()}.`, {
      game: updated,
    });
    await saveGameState(updated);
  },

  doMission: async (missionId) => {
    const { game, audioMuted } = get();
    const { nextState, outcome } = executeMission(game, missionId);
    if (!outcome.ok) {
      pushFeedback(outcome.error ?? 'Mission failed.', { lastMissionOutcome: outcome });
      return;
    }

    playSfx(
      outcome.lootDropped || outcome.levelsGained > 0 ? 'cashregisteropen1' : 'policesiren1',
      audioMuted
    );

    const parts = [
      `${outcome.missionName}: +$${outcome.cashEarned.toLocaleString()}, +${outcome.xpGained} XP`,
    ];
    if (outcome.levelsGained > 0) parts.push('LEVEL UP!');
    if (outcome.masteryStarEarned) parts.push(`★${outcome.newMasteryStars} Mastery!`);
    if (outcome.lootDropped) parts.push(`Loot: ${outcome.lootDropped.name}!`);

    pushFeedback(parts.join(' • '), {
      game: nextState,
      lastMissionOutcome: outcome,
    });
    await saveGameState(nextState);

    if (outcome.levelsGained > 0) {
      await get().addNewsItem(
        'mission',
        `Reached Level ${nextState.resources.level}! (+5 Skill Points, +${outcome.favorGained} Favor)`
      );
    }
    if (outcome.lootDropped) {
      await get().addNewsItem(
        'mission',
        `Mission loot found: ${outcome.lootDropped.name} (${outcome.lootDropped.rarity}).`
      );
    }
    if (outcome.achievementsUnlocked.length > 0) {
      await get().addNewsItem(
        'mission',
        `Achievement unlocked: ${outcome.achievementsUnlocked.join(', ')}!`
      );
    }
  },

  spendSkillPoint: async (stat) => {
    const { game, audioMuted } = get();
    const res = allocateSkillPoint(game, stat);
    if (!res.ok) {
      pushFeedback(res.error ?? 'Not enough Skill Points.');
      return;
    }
    playSfx('tap', audioMuted);
    pushFeedback(`Upgraded ${stat.toUpperCase()}!`, { game: res.nextState });
    await saveGameState(res.nextState);
  },

  redeemGodfather: async (action, newName) => {
    const { game, audioMuted } = get();
    const { nextState, outcome } = executeGodfatherAction(game, action, { newName });
    if (!outcome.ok) {
      pushFeedback(outcome.error ?? 'Cannot complete Godfather favor.');
      return;
    }
    playSfx('cashregisteropen1', audioMuted);
    pushFeedback(outcome.message, { game: nextState });
    await saveGameState(nextState);
    await get().addNewsItem('recruit', outcome.message);
  },

  claimDailyFavor: async () => {
    const { game, audioMuted } = get();
    if (isDailyFavorClaimedForState(game)) {
      pushFeedback('Daily loyalty bonus already claimed today.');
      return;
    }
    const today = todayDateKey();
    const updated: GameState = {
      ...game,
      resources: {
        ...game.resources,
        favorPoints: game.resources.favorPoints + 5,
      },
      lastDailyFavorDate: today,
      lastSavedAtMs: Date.now(),
    };
    writeDailyFavorClaimed();
    playSfx('cashregisteropen1', audioMuted);
    pushFeedback('Claimed +5 Daily Loyalty Favor Points!', {
      game: updated,
      dailyFavorClaimed: true,
    });
    await saveGameState(updated);
  },

  depositBank: async (amount) => {
    const { game, audioMuted } = get();
    const clean = Math.min(game.resources.cash, Math.max(0, Math.floor(amount)));
    if (clean <= 0) {
      pushFeedback('Enter a valid cash amount to deposit.');
      return;
    }

    const { deposited, fee } = calculateBankDeposit(clean);
    if (deposited <= 0) {
      pushFeedback('Deposit at least $2 to cover the laundering fee.');
      return;
    }
    const updated: GameState = {
      ...game,
      resources: {
        ...game.resources,
        cash: game.resources.cash - clean,
        bank: game.resources.bank + deposited,
      },
      lastSavedAtMs: Date.now(),
    };

    playSfx('cashregisteropen1', audioMuted);
    pushFeedback(`Deposited $${deposited.toLocaleString()} (10% fee: $${fee.toLocaleString()}).`, {
      game: updated,
    });
    await saveGameState(updated);
  },

  withdrawBank: async (amount) => {
    const { game, audioMuted } = get();
    const clean = Math.min(game.resources.bank, Math.max(0, Math.floor(amount)));
    if (clean <= 0) {
      pushFeedback('Enter a valid vault amount to withdraw.');
      return;
    }

    const updated: GameState = {
      ...game,
      resources: {
        ...game.resources,
        cash: game.resources.cash + clean,
        bank: game.resources.bank - clean,
      },
      lastSavedAtMs: Date.now(),
    };

    playSfx('cashregisterclose1', audioMuted);
    pushFeedback(`Withdrew $${clean.toLocaleString()} from the Bank.`, { game: updated });
    await saveGameState(updated);
  },

  healAtHospital: async () => {
    const { game, audioMuted } = get();
    const missing = game.resources.maxHealth - game.resources.health;
    if (missing <= 0) {
      pushFeedback('You are already at full health.');
      return;
    }

    const cost = calculateHospitalHealCost(game.resources.level, missing);
    if (game.resources.cash < cost) {
      pushFeedback(`Need $${cost.toLocaleString()} cash on hand to heal.`);
      return;
    }

    const updated: GameState = {
      ...game,
      resources: {
        ...game.resources,
        cash: game.resources.cash - cost,
        health: game.resources.maxHealth,
        lastHealthTickMs: Date.now(),
      },
      lastSavedAtMs: Date.now(),
    };

    playSfx('cashregisteropen1', audioMuted);
    pushFeedback(`Treated ${missing} HP at the Hospital for $${cost.toLocaleString()}.`, {
      game: updated,
    });
    await saveGameState(updated);
  },

  attackRival: async (rivalId) => {
    const { game, audioMuted } = get();
    const now = Date.now();
    const res = resolvePlayerAttack(game, rivalId, now);
    if (!res.ok || !res.report) {
      pushFeedback(res.error ?? 'Attack failed.');
      return;
    }

    const gunKeys: SfxKey[] = ['gunfire1', 'gunfire2', 'gunfire3'];
    playSfx(gunKeys[Math.floor(Math.random() * gunKeys.length)], audioMuted);

    const r = res.report;
    const summaryMsg = r.won
      ? `Defeated ${r.defenderName} (+$${r.cashDelta.toLocaleString()}, +${r.xpGained} XP${
          res.bountyClaimedAmount > 0
            ? `, Bounty: $${res.bountyClaimedAmount.toLocaleString()}`
            : ''
        }).`
      : `Lost fight against ${r.defenderName} (-${r.damageTaken} HP).`;

    set({
      game: res.nextState,
      lastBattleReport: r,
    });

    await saveGameState(res.nextState);
    await get().logBattleReport(r);
    await get().addNewsItem(r.killedDefender ? 'hitlist' : 'combat', summaryMsg);
  },

  bountyRival: async (rivalId, amount) => {
    const { game, audioMuted } = get();
    const res = placeHitlistBounty(game, rivalId, amount, Date.now());
    if (!res.ok) {
      pushFeedback(res.error ?? 'Could not place bounty.');
      return;
    }
    const cleanAmount = Math.floor(amount);
    const target = game.rivals.find((r) => r.id === rivalId);
    playSfx('cashregisterclose1', audioMuted);
    pushFeedback(`Placed $${cleanAmount.toLocaleString()} Hitlist bounty on ${target?.name ?? 'rival'}!`, {
      game: res.nextState,
    });
    await saveGameState(res.nextState);
    await get().addNewsItem(
      'hitlist',
      `You placed a $${cleanAmount.toLocaleString()} bounty on ${target?.name ?? 'a rival'}.`
    );
  },

  leaveCommentOnWall: async (author, text) => {
    const clean = text.trim().slice(0, 140);
    if (!clean) return;
    const { game, audioMuted } = get();
    const updated: GameState = {
      ...game,
      comments: [
        { id: `cmt_${Date.now()}`, author, text: clean, timestamp: Date.now() },
        ...game.comments,
      ].slice(0, 25),
      lastSavedAtMs: Date.now(),
    };
    playSfx('tap', audioMuted);
    pushFeedback('Posted comment to wall.', { game: updated });
    await saveGameState(updated);
  },

  acceptMobInvite: async (inviteId) => {
    const { game, audioMuted } = get();
    const invite = game.mobInvites.find((i) => i.id === inviteId);
    if (!invite) return;

    const now = Date.now();
    const alreadyInMob = game.myMobIds.includes(invite.rivalId);
    const mid: GameState = {
      ...game,
      mobSize: alreadyInMob ? game.mobSize : game.mobSize + 1,
      myMobIds: alreadyInMob ? game.myMobIds : [...game.myMobIds, invite.rivalId],
      mobInvites: game.mobInvites.filter((i) => i.id !== inviteId),
      hitlist: game.hitlist.filter((b) => b.targetRivalId !== invite.rivalId),
      lastSavedAtMs: now,
    };
    const ach = evaluateAchievements(replenishRivals(mid, now));
    playSfx('cashregisteropen1', audioMuted);
    pushFeedback(`${invite.name} joined your Mob! (Mob Size: ${ach.nextState.mobSize})`, {
      game: ach.nextState,
    });
    await saveGameState(ach.nextState);
    await get().addNewsItem('recruit', `${invite.name} (Lv ${invite.level}) joined your Mob.`);
  },

  rejectMobInvite: async (inviteId) => {
    const { game, audioMuted } = get();
    const updated: GameState = {
      ...game,
      mobInvites: game.mobInvites.filter((i) => i.id !== inviteId),
      lastSavedAtMs: Date.now(),
    };
    playSfx('tap', audioMuted);
    set({ game: updated });
    await saveGameState(updated);
  },

  acceptAllMobInvites: async () => {
    const { game, audioMuted } = get();
    if (game.mobInvites.length === 0) return;
    const now = Date.now();
    const newIds = game.mobInvites
      .map((i) => i.rivalId)
      .filter((id) => !game.myMobIds.includes(id));

    const newIdSet = new Set(newIds);
    const mid: GameState = {
      ...game,
      mobSize: game.mobSize + newIds.length,
      myMobIds: [...game.myMobIds, ...newIds],
      mobInvites: [],
      hitlist: game.hitlist.filter((b) => !newIdSet.has(b.targetRivalId)),
      lastSavedAtMs: now,
    };
    const ach = evaluateAchievements(replenishRivals(mid, now));
    playSfx('cashregisteropen1', audioMuted);
    pushFeedback(`Recruited ${newIds.length} new mob members!`, { game: ach.nextState });
    await saveGameState(ach.nextState);
    await get().addNewsItem('recruit', `Accepted ${newIds.length} pending Mob invites.`);
  },

  recruitRivalById: async (rivalId) => {
    const { game, audioMuted } = get();
    const rival = game.rivals.find((r) => r.id === rivalId);
    if (!rival) {
      pushFeedback('Mobster not found.');
      return;
    }
    if (game.myMobIds.includes(rival.id)) {
      pushFeedback(`${rival.name} is already in your Mob.`);
      return;
    }

    const now = Date.now();
    const mid: GameState = {
      ...game,
      mobSize: game.mobSize + 1,
      myMobIds: [...game.myMobIds, rival.id],
      mobInvites: game.mobInvites.filter((i) => i.rivalId !== rival.id),
      hitlist: game.hitlist.filter((b) => b.targetRivalId !== rival.id),
      lastSavedAtMs: now,
    };
    const ach = evaluateAchievements(replenishRivals(mid, now));
    playSfx('cashregisteropen1', audioMuted);
    pushFeedback(`Recruited ${rival.name} into your Mob! (Mob Size: ${ach.nextState.mobSize})`, {
      game: ach.nextState,
    });
    await saveGameState(ach.nextState);
    await get().addNewsItem('recruit', `Recruited ${rival.name} (Lv ${rival.level}) into your Mob.`);
  },

  removeMobMember: async (rivalId) => {
    const { game, audioMuted } = get();
    if (!game.myMobIds.includes(rivalId)) return;
    const updated: GameState = {
      ...game,
      mobSize: Math.max(1, game.mobSize - 1),
      myMobIds: game.myMobIds.filter((id) => id !== rivalId),
      lastSavedAtMs: Date.now(),
    };
    playSfx('tap', audioMuted);
    pushFeedback('Removed member from your Mob.', { game: updated });
    await saveGameState(updated);
  },

  removeHiredMobMember: async () => {
    const { game, audioMuted } = get();
    if (game.mobSize <= 1 + game.myMobIds.length) return;
    const updated: GameState = {
      ...game,
      mobSize: Math.max(1 + game.myMobIds.length, game.mobSize - 1),
      lastSavedAtMs: Date.now(),
    };
    playSfx('tap', audioMuted);
    pushFeedback('Dismissed 1 Godfather enforcer.', { game: updated });
    await saveGameState(updated);
  },

  broadcastToMob: async (message) => {
    const clean = message.trim().slice(0, 120);
    if (!clean) return;
    playSfx('tap', get().audioMuted);
    await get().addNewsItem('recruit', `[Mob Broadcast] ${get().game.playerName}: "${clean}"`);
    pushFeedback('Message broadcast to your Mob.');
  },

  simulateRivalEvent: async () => {
    const { game, audioMuted } = get();
    const now = Date.now();
    // Use low rng so provoked or nearby aggressive rival triggers cleanly
    const ai = runAiWorldTick(game, now, () => 0.05);
    set({ game: ai.nextState, lastAiTickMs: now });
    await saveGameState(ai.nextState);

    if (ai.aiReport) {
      playSfx('gunfire2', audioMuted);
      pushFeedback(ai.newsMessage ?? 'Rival ambush!', { lastBattleReport: ai.aiReport });
      await get().logBattleReport(ai.aiReport);
      if (ai.newsMessage) await get().addNewsItem('combat', ai.newsMessage);
    } else {
      pushFeedback('The streets are quiet (stay above 20 HP for raids).');
    }
  },

  simulateOneHour: async () => {
    const { game, audioMuted } = get();
    const now = Date.now();
    const oneHourMs = 60 * 60 * 1000;
    const shifted: GameState = {
      ...game,
      lastSavedAtMs: game.lastSavedAtMs - oneHourMs,
      resources: {
        ...game.resources,
        lastIncomeTickMs: game.resources.lastIncomeTickMs - oneHourMs,
        lastHealthTickMs: game.resources.lastHealthTickMs - oneHourMs,
        lastEnergyTickMs: game.resources.lastEnergyTickMs - oneHourMs,
        lastStaminaTickMs: game.resources.lastStaminaTickMs - oneHourMs,
      },
    };
    const { nextState, summary } = simulateOfflinePeriod(shifted, now);
    // Normalize timestamps back to <= now so HUD timers remain positive and full stats aren't stale
    const normalized: GameState = {
      ...nextState,
      lastSavedAtMs: now,
      resources: {
        ...nextState.resources,
        lastIncomeTickMs: now,
        lastHealthTickMs:
          nextState.resources.health >= nextState.resources.maxHealth
            ? now
            : Math.min(now, nextState.resources.lastHealthTickMs),
        lastEnergyTickMs:
          nextState.resources.energy >= nextState.resources.maxEnergy
            ? now
            : Math.min(now, nextState.resources.lastEnergyTickMs),
        lastStaminaTickMs:
          nextState.resources.stamina >= nextState.resources.maxStamina
            ? now
            : Math.min(now, nextState.resources.lastStaminaTickMs),
      },
    };
    playSfx('cashregisteropen1', audioMuted);
    pushFeedback(
      `Simulated +1h: ${summary.netCashDelta >= 0 ? '+' : '-'}$${Math.abs(summary.netCashDelta).toLocaleString()} net income.`,
      { game: normalized, offlineSummary: summary }
    );
    await saveGameState(normalized);
    for (const r of summary.aiReports) {
      await get().logBattleReport(r);
      await get().addNewsItem(
        'combat',
        r.won
          ? `Repelled ambush from ${r.attackerName}.`
          : `${r.attackerName} ambushed you for $${Math.abs(r.cashDelta).toLocaleString()}!`
      );
    }
  },

  importSaveString: async (jsonStr) => {
    const imported = ensureWorldPopulated(importSaveJson(jsonStr));
    await saveGameState(imported);
    playSfx('cashregisteropen1', get().audioMuted);
    pushFeedback(`Imported profile "${imported.playerName}" (Lv ${imported.resources.level}).`, {
      game: imported,
      activeScreen: 'home',
      dailyFavorClaimed: isDailyFavorClaimedForState(imported),
    });
  },

  resetProfile: async () => {
    await clearGameState();
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(DAILY_FAVOR_KEY);
      } catch {
        // Ignore storage restriction
      }
    }
    const fresh = createInitialGameState();
    set({
      game: fresh,
      newsFeed: [],
      battleLogs: [],
      lastBattleReport: null,
      offlineSummary: null,
      lastMissionOutcome: null,
      missionTier: 1,
      equipmentCategory: 'weapon',
      dailyFavorClaimed: false,
      activeScreen: 'home',
      lastFeedback: null,
      feedbackSeq: 0,
    });
  },

  addNewsItem: async (kind, message) => {
    const item: NewsFeedItem = { timestamp: Date.now(), kind, message };
    try {
      const id = await db.newsFeed.add(item);
      item.id = id;
      const count = await db.newsFeed.count();
      if (count > 100) {
        const stale = await db.newsFeed.orderBy('timestamp').limit(count - 60).primaryKeys();
        await db.newsFeed.bulkDelete(stale);
      }
    } catch {
      // Ignore if IndexedDB unavailable
    }
    set((s) => ({ newsFeed: [item, ...s.newsFeed].slice(0, 50) }));
  },

  logBattleReport: async (report) => {
    const saved = { ...report };
    try {
      const id = await db.battleLogs.add(saved);
      saved.id = id;
      const count = await db.battleLogs.count();
      if (count > 60) {
        const stale = await db.battleLogs.orderBy('timestamp').limit(count - 40).primaryKeys();
        await db.battleLogs.bulkDelete(stale);
      }
    } catch {
      // Ignore if IndexedDB unavailable
    }
    set((s) => ({ battleLogs: [saved, ...s.battleLogs].slice(0, 30) }));
  },
  };
});
