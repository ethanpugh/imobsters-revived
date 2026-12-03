import Dexie, { type Table } from 'dexie';
import type { BattleReport, GameState, NewsFeedItem, SaveFileV1 } from '../engine/types';

interface SaveRecord {
  id: string;
  updatedAtMs: number;
  state: GameState;
}

export class IMobstersDB extends Dexie {
  saves!: Table<SaveRecord, string>;
  battleLogs!: Table<BattleReport, number>;
  newsFeed!: Table<NewsFeedItem, number>;

  constructor() {
    super('imobsters_offline_db');
    this.version(1).stores({
      saves: 'id, updatedAtMs',
      battleLogs: '++id, timestamp, rivalId',
      newsFeed: '++id, timestamp, kind',
    });
  }
}

export const db = new IMobstersDB();

const PRIMARY_SAVE_ID = 'active_profile';

export async function saveGameState(state: GameState): Promise<void> {
  await db.saves.put({
    id: PRIMARY_SAVE_ID,
    updatedAtMs: Date.now(),
    state,
  });
}

export async function loadGameState(): Promise<GameState | null> {
  const record = await db.saves.get(PRIMARY_SAVE_ID);
  return record?.state ?? null;
}

export async function clearGameState(): Promise<void> {
  await db.saves.delete(PRIMARY_SAVE_ID);
  await db.battleLogs.clear();
  await db.newsFeed.clear();
}

export function exportSaveJson(state: GameState): string {
  const payload: SaveFileV1 = {
    schema: 'imobsters-web-save-v1',
    exportedAtMs: Date.now(),
    state,
  };
  return JSON.stringify(payload, null, 2);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function importSaveJson(jsonStr: string): GameState {
  const parsed = JSON.parse(jsonStr) as Partial<SaveFileV1>;
  const s = parsed?.state as Partial<GameState> | undefined;
  if (
    !parsed ||
    parsed.schema !== 'imobsters-web-save-v1' ||
    !s ||
    s.version !== 1 ||
    typeof s.playerName !== 'string' ||
    typeof s.mobSize !== 'number' ||
    (s.characterClass !== 'tycoon' &&
      s.characterClass !== 'muscle' &&
      s.characterClass !== 'operative') ||
    !isRecord(s.resources) ||
    typeof s.resources.level !== 'number' ||
    typeof s.resources.cash !== 'number' ||
    !isRecord(s.skills) ||
    !isRecord(s.stats) ||
    !isRecord(s.equipmentOwned) ||
    !isRecord(s.realEstateOwned) ||
    !isRecord(s.lootOwned) ||
    !isRecord(s.missionMastery) ||
    !isRecord(s.achievements) ||
    !Array.isArray(s.rivals) ||
    !Array.isArray(s.myMobIds) ||
    !Array.isArray(s.hitlist) ||
    !Array.isArray(s.mobInvites) ||
    !Array.isArray(s.comments)
  ) {
    throw new Error('Invalid iMobsters save file format.');
  }
  return s as GameState;
}
