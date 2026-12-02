import { EQUIPMENT_CATALOG } from './catalog';
import type {
  CharacterClass,
  GameState,
  HitlistBounty,
  MobInvite,
  RivalMobster,
  RivalPersonality,
} from './types';

const RIVAL_ALIASES = [
  'georgio',
  'Miloslav',
  'Ali',
  'Amica',
  'Buster',
  'Don Bellio',
  'Filthy Hyena',
  'JalyMan',
  'J-Dawg',
  'Exherion',
  'ForestHorn',
  'Fatdad',
  'Salieri',
  'Vinnie Knuckles',
  'Tommy Guns',
  'Luca Brasi',
  'Nicky Santoro',
  'Frankie Five',
  'Carmen Noir',
  'Rocco Steel',
  'Gina Vendetta',
  'Dante Vex',
  'Sonny Ledger',
  'Clemenza',
  'Marco Polo',
  'Silvio Razor',
  'Elena Rook',
  'Big Paulie',
  'Carlo Gambino',
  'Mikey Blades',
  'Tony Two-Times',
  'Sophia Spade',
  'Victor Cross',
  'Angelo Ice',
  'Mina Shade',
  'Benoit Blanc',
  'Hector Vault',
  'Johnny Tightlips',
  'Slick Eddie',
  'Raven Lock',
  'Dominic Crow',
  'Nadia Viper',
  'Bruno Heavy',
  'Kieran Ghost',
  'Sasha Gold',
  'Enzo Barone',
  'Maxine Bullet',
  'Gideon Wolfe',
  'Petey Trigger',
  'Lorenzo Rex',
  'Matteo Ferro',
  'Vesper Kane',
  'Cesar Thorne',
  'Valentina Cruz',
];

const CLASSES: CharacterClass[] = ['tycoon', 'muscle', 'operative'];
const PERSONALITIES: RivalPersonality[] = [
  'passive_tycoon',
  'aggressive_muscle',
  'vengeful_operative',
  'bounty_hunter',
];

function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), t | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function generateRivalMobCode(rng: () => number): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(rng() * chars.length)];
  }
  return code;
}

function pickEquipmentForLevel(
  level: number,
  mobSize: number,
  rng: () => number
): Record<string, number> {
  const equipment: Record<string, number> = {};
  const categories = ['weapon', 'protection', 'vehicle'] as const;

  for (const cat of categories) {
    const eligible = EQUIPMENT_CATALOG.filter(
      (e) => e.category === cat && e.unlockLevel <= level
    );
    if (eligible.length === 0) continue;
    const top = eligible[eligible.length - 1];
    const secondary = eligible.length > 1 ? eligible[eligible.length - 2] : top;
    const primaryCount = Math.max(1, Math.min(mobSize, Math.ceil(mobSize * (0.45 + rng() * 0.45))));
    equipment[top.id] = primaryCount;
    if (secondary.id !== top.id && mobSize > primaryCount) {
      equipment[secondary.id] = mobSize - primaryCount;
    }
  }

  return equipment;
}

export function generateRivalEcosystem(seed = 163): RivalMobster[] {
  const rng = mulberry32(seed);
  const rivals: RivalMobster[] = [];

  for (let i = 0; i < RIVAL_ALIASES.length; i++) {
    const name = RIVAL_ALIASES[i];
    // Distribute levels smoothly from Lv 1 to Lv 55
    const level = Math.min(55, Math.max(1, Math.round(1 + (i / (RIVAL_ALIASES.length - 1)) * 54)));
    const characterClass = CLASSES[i % CLASSES.length];
    const personality = PERSONALITIES[i % PERSONALITIES.length];
    const mobSize = Math.max(1, Math.min(80, Math.floor(1 + level * 1.1 + rng() * 4)));
    const maxHealth = 100 + level * 2;
    const cashOnHand = Math.floor((600 + level * 1_800) * (0.7 + rng() * 0.9));

    rivals.push({
      id: `rival_${i + 1}`,
      name,
      mobCode: generateRivalMobCode(rng),
      characterClass,
      level,
      mobSize,
      personality,
      grudge: 0,
      cashOnHand,
      health: maxHealth,
      maxHealth,
      equipment: pickEquipmentForLevel(level, mobSize, rng),
      lastAttackedMeMs: 0,
    });
  }

  return rivals;
}

export function getRivalsNearLevel(
  rivals: readonly RivalMobster[],
  playerLevel: number,
  myMobIds: readonly string[],
  limit = 12
): RivalMobster[] {
  const mobSet = new Set(myMobIds);
  return rivals
    .filter((r) => !mobSet.has(r.id))
    .slice()
    .sort((a, b) => {
      const diffA = Math.abs(a.level - playerLevel);
      const diffB = Math.abs(b.level - playerLevel);
      if (diffA !== diffB) return diffA - diffB;
      return a.level - b.level;
    })
    .slice(0, limit);
}

export function refreshHitlistBounties(
  rivals: readonly RivalMobster[],
  existingHitlist: readonly HitlistBounty[],
  playerLevel: number,
  myMobIds: readonly string[],
  nowMs: number,
  rng: () => number = Math.random
): HitlistBounty[] {
  const mobSet = new Set(myMobIds);
  const validExisting = existingHitlist.filter((b) => {
    const rival = rivals.find((r) => r.id === b.targetRivalId);
    return rival && rival.health > 0 && !mobSet.has(rival.id);
  });

  if (validExisting.length >= 4) return validExisting;

  const existingIds = new Set(validExisting.map((b) => b.targetRivalId));
  const candidates = getRivalsNearLevel(rivals, playerLevel, myMobIds, 18).filter(
    (r) => r.health > 0 && !existingIds.has(r.id)
  );

  const next = [...validExisting];
  while (next.length < 4 && candidates.length > 0) {
    const idx = Math.floor(rng() * candidates.length);
    const target = candidates.splice(idx, 1)[0];
    const bountyAmount = Math.max(
      10_000,
      Math.floor((target.level * 6_500 + target.mobSize * 1_200) * (0.85 + rng() * 0.5))
    );
    next.push({
      id: `bounty_${target.id}_${nowMs}_${next.length}`,
      targetRivalId: target.id,
      targetName: target.name,
      targetLevel: target.level,
      bountyAmount,
      placedBy: 'Underworld Syndicate',
      createdAtMs: nowMs,
    });
  }

  return next;
}

export function maybeGenerateMobInvite(
  rivals: readonly RivalMobster[],
  myMobIds: readonly string[],
  existingInvites: readonly MobInvite[],
  playerLevel: number,
  nowMs: number,
  rng: () => number = Math.random
): MobInvite | null {
  if (existingInvites.length >= 4) return null;
  const mobSet = new Set(myMobIds);
  const inviteSet = new Set(existingInvites.map((i) => i.rivalId));

  const pool = getRivalsNearLevel(rivals, playerLevel, myMobIds, 20).filter(
    (r) => !mobSet.has(r.id) && !inviteSet.has(r.id)
  );
  if (pool.length === 0) return null;

  const picked = pool[Math.floor(rng() * pool.length)];
  return {
    id: `invite_${picked.id}_${nowMs}`,
    rivalId: picked.id,
    name: picked.name,
    level: picked.level,
    characterClass: picked.characterClass,
    sentAtMs: nowMs,
  };
}

export function ensureWorldPopulated(state: GameState, nowMs = Date.now()): GameState {
  if (state.rivals.length > 0) return state;

  const rivals = generateRivalEcosystem(163);
  const hitlist = refreshHitlistBounties(
    rivals,
    state.hitlist,
    state.resources.level,
    state.myMobIds,
    nowMs
  );

  const mobInvites: MobInvite[] = [...state.mobInvites];
  for (let i = 0; i < 2; i++) {
    const invite = maybeGenerateMobInvite(
      rivals,
      state.myMobIds,
      mobInvites,
      state.resources.level,
      nowMs + i
    );
    if (invite) mobInvites.push(invite);
  }

  return {
    ...state,
    rivals,
    hitlist,
    mobInvites,
  };
}
