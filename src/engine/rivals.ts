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

const PROC_FIRST_NAMES = [
  'Vito',
  'Sal',
  'Carmine',
  'Bruno',
  'Gino',
  'Marco',
  'Dante',
  'Rocco',
  'Franco',
  'Leo',
  'Sofia',
  'Nadia',
  'Elena',
  'Vera',
  'Lydia',
  'Chiara',
  'Tessa',
  'Bianca',
  'Nico',
  'Victor',
  'Angelo',
  'Matteo',
  'Lorenzo',
  'Hector',
  'Cesar',
  'Julian',
  'Dominic',
  'Roman',
  'Enzo',
  'Lucian',
];

const PROC_NICKNAMES = [
  'Iron',
  'Velvet',
  'Razor',
  'Ghost',
  'Chrome',
  'Viper',
  'Ice',
  'Shadow',
  'Brass',
  'Slick',
  'Noir',
  'Scar',
  'Ledger',
  'Gold',
  'Spade',
  'Crow',
  'Trigger',
  'Wolf',
];

const PROC_LAST_NAMES = [
  'Moretti',
  'Russo',
  'Bellini',
  'Conti',
  'DeLuca',
  'Ferro',
  'Gambino',
  'Luciano',
  'Mancini',
  'Rinaldi',
  'Valenti',
  'Castellano',
  'Marchetti',
  'Sorrentino',
  'Vargas',
  'Kovacs',
  'Volkov',
  'Mercer',
  'Cross',
  'Thorne',
  'Blackwood',
  'Vance',
  'Sterling',
  'Navarro',
];

const MIN_ACTIVE_RIVALS = 16;
const MIN_NEAR_LEVEL_RIVALS = 10;
const MAX_NON_MOB_RIVALS = 65;
const NEAR_COUNT_BELOW = 6;
const NEAR_COUNT_ABOVE = 10;
const SPAWN_LEVEL_BELOW = 5;
const SPAWN_LEVEL_ABOVE = 6;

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

function generateProceduralName(
  existingNames: Set<string>,
  rng: () => number
): string {
  for (let attempt = 0; attempt < 24; attempt++) {
    const first = PROC_FIRST_NAMES[Math.floor(rng() * PROC_FIRST_NAMES.length)];
    const last = PROC_LAST_NAMES[Math.floor(rng() * PROC_LAST_NAMES.length)];
    const useNickname = rng() < 0.4;
    const candidate = useNickname
      ? `${first} '${PROC_NICKNAMES[Math.floor(rng() * PROC_NICKNAMES.length)]}' ${last}`
      : `${first} ${last}`;
    if (!existingNames.has(candidate)) {
      return candidate;
    }
  }

  const first = PROC_FIRST_NAMES[Math.floor(rng() * PROC_FIRST_NAMES.length)];
  const last = PROC_LAST_NAMES[Math.floor(rng() * PROC_LAST_NAMES.length)];
  let suffix = 2;
  while (existingNames.has(`${first} ${last} #${suffix}`)) {
    suffix += 1;
  }
  return `${first} ${last} #${suffix}`;
}

export function generateProceduralRival(
  level: number,
  existingIds: Set<string>,
  existingNames: Set<string>,
  rng: () => number = Math.random
): RivalMobster {
  const cleanLevel = Math.max(1, Math.floor(level));
  const name = generateProceduralName(existingNames, rng);
  existingNames.add(name);

  let id = `rival_proc_${cleanLevel}_${Math.floor(rng() * 1_000_000_000).toString(36)}`;
  while (existingIds.has(id)) {
    id = `rival_proc_${cleanLevel}_${Math.floor(rng() * 1_000_000_000).toString(36)}`;
  }
  existingIds.add(id);

  const characterClass = CLASSES[Math.floor(rng() * CLASSES.length)];
  const personality = PERSONALITIES[Math.floor(rng() * PERSONALITIES.length)];
  const mobSize = Math.max(
    1,
    Math.floor(1 + cleanLevel * 1.15 + rng() * Math.max(4, cleanLevel * 0.25))
  );
  const maxHealth = 100 + cleanLevel * 2;
  const cashOnHand = Math.floor((600 + cleanLevel * 1_800) * (0.7 + rng() * 0.9));

  return {
    id,
    name,
    mobCode: generateRivalMobCode(rng),
    characterClass,
    level: cleanLevel,
    mobSize,
    personality,
    grudge: 0,
    cashOnHand,
    health: maxHealth,
    maxHealth,
    equipment: pickEquipmentForLevel(cleanLevel, mobSize, rng),
    lastAttackedMeMs: 0,
  };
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

export function replenishRivals(
  state: GameState,
  nowMs = Date.now(),
  rng: () => number = Math.random
): GameState {
  const playerLevel = Math.max(1, state.resources.level);
  const countMinLevel = Math.max(1, playerLevel - NEAR_COUNT_BELOW);
  const countMaxLevel = playerLevel + NEAR_COUNT_ABOVE;
  const spawnMinLevel = Math.max(1, playerLevel - SPAWN_LEVEL_BELOW);
  const spawnMaxLevel = playerLevel + SPAWN_LEVEL_ABOVE;
  const mobSet = new Set(state.myMobIds);

  const nonMobRivals = state.rivals.filter((r) => !mobSet.has(r.id));
  const nearLevelCount = nonMobRivals.filter(
    (r) => r.level >= countMinLevel && r.level <= countMaxLevel
  ).length;

  const needForTotal = Math.max(0, MIN_ACTIVE_RIVALS - nonMobRivals.length);
  const needForNear = Math.max(0, MIN_NEAR_LEVEL_RIVALS - nearLevelCount);
  const spawnCount = Math.max(needForTotal, needForNear);

  let nextRivals = state.rivals;
  let rivalsChanged = false;

  if (spawnCount > 0) {
    const existingIds = new Set(state.rivals.map((r) => r.id));
    const existingNames = new Set(state.rivals.map((r) => r.name));
    const spawned: RivalMobster[] = [];
    const span = Math.max(1, spawnMaxLevel - spawnMinLevel + 1);

    for (let i = 0; i < spawnCount; i++) {
      const targetLevel = spawnMinLevel + ((i + Math.floor(rng() * span)) % span);
      spawned.push(generateProceduralRival(targetLevel, existingIds, existingNames, rng));
    }

    nextRivals = [...state.rivals, ...spawned];
    rivalsChanged = true;
  }

  // Prune excess non-mob, non-hitlist, non-invite rivals furthest from playerLevel
  const updatedNonMob = nextRivals.filter((r) => !mobSet.has(r.id));
  if (updatedNonMob.length > MAX_NON_MOB_RIVALS) {
    const protectedIds = new Set<string>([
      ...state.hitlist.map((b) => b.targetRivalId),
      ...state.mobInvites.map((inv) => inv.rivalId),
    ]);
    const prunable = updatedNonMob
      .filter((r) => !protectedIds.has(r.id))
      .sort((a, b) => {
        const diffA = Math.abs(a.level - playerLevel);
        const diffB = Math.abs(b.level - playerLevel);
        if (diffB !== diffA) return diffB - diffA;
        return a.level - b.level;
      });

    const excess = updatedNonMob.length - MAX_NON_MOB_RIVALS;
    const toRemove = new Set(prunable.slice(0, excess).map((r) => r.id));
    if (toRemove.size > 0) {
      nextRivals = nextRivals.filter((r) => !toRemove.has(r.id));
      rivalsChanged = true;
    }
  }

  const nextHitlist =
    rivalsChanged || state.hitlist.length < 4
      ? refreshHitlistBounties(
          nextRivals,
          state.hitlist,
          playerLevel,
          state.myMobIds,
          nowMs,
          rng
        )
      : state.hitlist;

  const hitlistChanged = nextHitlist !== state.hitlist && (
    nextHitlist.length !== state.hitlist.length ||
    nextHitlist.some((b, idx) => b.id !== state.hitlist[idx]?.id)
  );

  if (!rivalsChanged && !hitlistChanged) {
    return state;
  }

  return {
    ...state,
    rivals: nextRivals,
    hitlist: nextHitlist,
  };
}

export function ensureWorldPopulated(state: GameState, nowMs = Date.now()): GameState {
  if (state.rivals.length > 0) {
    return replenishRivals(state, nowMs);
  }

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

  return replenishRivals(
    {
      ...state,
      rivals,
      hitlist,
      mobInvites,
    },
    nowMs
  );
}
