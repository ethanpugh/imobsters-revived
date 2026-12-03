export type CharacterClass = 'tycoon' | 'muscle' | 'operative';

export type EquipmentCategory = 'weapon' | 'protection' | 'vehicle';

export type RivalPersonality =
  | 'passive_tycoon'
  | 'aggressive_muscle'
  | 'vengeful_operative'
  | 'bounty_hunter';

export type AchievementId =
  | 'big_boss'
  | 'fall_guy'
  | 'hitman'
  | 'mastermind'
  | 'rookie'
  | 'wise_guy';

export interface PlayerResources {
  cash: number;
  bank: number;
  favorPoints: number;
  health: number;
  maxHealth: number;
  energy: number;
  maxEnergy: number;
  stamina: number;
  maxStamina: number;
  xp: number;
  level: number;
  skillPoints: number;
  lastIncomeTickMs: number;
  lastHealthTickMs: number;
  lastEnergyTickMs: number;
  lastStaminaTickMs: number;
}

export interface PlayerSkills {
  attack: number;
  defense: number;
}

export interface PlayerStats {
  missionsCompleted: number;
  fightsWon: number;
  fightsLost: number;
  kills: number;
  deaths: number;
  bountiesClaimed: number;
  totalIncomeCollected: number;
}

export interface EquipmentDef {
  id: string;
  name: string;
  category: EquipmentCategory;
  attack: number;
  defense: number;
  cost: number;
  upkeep: number;
  unlockLevel: number;
  lootOnly?: boolean;
}

export interface RealEstateDef {
  id: string;
  name: string;
  income: number;
  cost: number;
  unlockLevel: number;
}

export interface MissionDef {
  id: string;
  tier: number;
  name: string;
  energyCost: number;
  cashMin: number;
  cashMax: number;
  xpGain: number;
  unlockLevel: number;
  requiredEquipment?: Record<string, number>;
  lootDropId?: string;
  lootDropChance?: number;
}

export interface LootDef {
  id: string;
  name: string;
  rarity: 'common' | 'uncommon' | 'rare';
  attackBonus: number;
  defenseBonus: number;
}

export interface RivalMobster {
  id: string;
  name: string;
  mobCode: string;
  characterClass: CharacterClass;
  level: number;
  mobSize: number;
  personality: RivalPersonality;
  grudge: number;
  cashOnHand: number;
  health: number;
  maxHealth: number;
  equipment: Record<string, number>;
  lastAttackedMeMs: number;
}

export interface BattleItemUsage {
  itemId: string;
  name: string;
  count: number;
}

export interface BattleReport {
  id?: number;
  timestamp: number;
  attackerName: string;
  defenderName: string;
  rivalId: string;
  playerInitiated: boolean;
  won: boolean;
  damageDealt: number;
  damageTaken: number;
  cashDelta: number;
  xpGained: number;
  killedDefender: boolean;
  playerItemsUsed: BattleItemUsage[];
  rivalItemsUsed: BattleItemUsage[];
}

export interface HitlistBounty {
  id: string;
  targetRivalId: string;
  targetName: string;
  targetLevel: number;
  bountyAmount: number;
  placedBy: string;
  createdAtMs: number;
}

export interface MobInvite {
  id: string;
  rivalId: string;
  name: string;
  level: number;
  characterClass: CharacterClass;
  sentAtMs: number;
}

export interface NewsFeedItem {
  id?: number;
  timestamp: number;
  kind: 'combat' | 'income' | 'mission' | 'recruit' | 'hitlist' | 'comment';
  message: string;
}

export interface GameState {
  version: 1;
  initialized: boolean;
  playerName: string;
  mobCode: string;
  characterClass: CharacterClass;
  mobSize: number;
  resources: PlayerResources;
  skills: PlayerSkills;
  stats: PlayerStats;
  equipmentOwned: Record<string, number>;
  realEstateOwned: Record<string, number>;
  lootOwned: Record<string, number>;
  missionMastery: Record<string, number>;
  achievements: Record<AchievementId, number>;
  rivals: RivalMobster[];
  hitlist: HitlistBounty[];
  mobInvites: MobInvite[];
  myMobIds: string[];
  comments: Array<{ id: string; author: string; text: string; timestamp: number }>;
  lastDailyFavorDate?: string;
  lastSavedAtMs: number;
}

export interface SaveFileV1 {
  schema: 'imobsters-web-save-v1';
  exportedAtMs: number;
  state: GameState;
}
