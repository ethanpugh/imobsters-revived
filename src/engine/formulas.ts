import type {
  BattleItemUsage,
  CharacterClass,
  EquipmentCategory,
  EquipmentDef,
  RealEstateDef,
} from './types';

export const BANK_FEE_RATE = 0.1;

/**
 * Total XP required to advance from `level` to `level + 1`.
 */
export function xpForLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  if (safeLevel === 1) return 15;
  return Math.floor(15 + (safeLevel - 1) * 28 + Math.pow(safeLevel - 1, 1.45) * 6);
}

/**
 * Computes hourly Real Estate gross income, Equipment upkeep, and net income.
 * Tycoon class receives a +10% real estate income bonus.
 */
export function calculateHourlyCashFlow(
  realEstateOwned: Record<string, number>,
  realEstateCatalog: readonly RealEstateDef[],
  equipmentOwned: Record<string, number>,
  equipmentCatalog: readonly EquipmentDef[],
  characterClass: CharacterClass
): { grossIncome: number; upkeep: number; netIncome: number } {
  let baseIncome = 0;
  for (const prop of realEstateCatalog) {
    const qty = Math.max(0, realEstateOwned[prop.id] ?? 0);
    baseIncome += qty * prop.income;
  }

  const grossIncome =
    characterClass === 'tycoon' ? Math.floor(baseIncome * 1.1) : baseIncome;

  let upkeep = 0;
  for (const item of equipmentCatalog) {
    const qty = Math.max(0, equipmentOwned[item.id] ?? 0);
    upkeep += qty * item.upkeep;
  }

  return {
    grossIncome,
    upkeep,
    netIncome: grossIncome - upkeep,
  };
}

/**
 * Bank deposits take a 10% laundering fee (rounded down).
 */
export function calculateBankDeposit(amount: number): {
  deposited: number;
  fee: number;
} {
  const cleanAmount = Math.max(0, Math.floor(amount));
  const fee = cleanAmount > 0 ? Math.max(1, Math.floor(cleanAmount * BANK_FEE_RATE)) : 0;
  return {
    deposited: cleanAmount - fee,
    fee,
  };
}

/**
 * Advances a regenerating resource (Health, Energy, Stamina) over elapsed time.
 */
export function calculateRegenTicks(
  current: number,
  max: number,
  lastTickMs: number,
  nowMs: number,
  intervalMs: number
): { value: number; nextTickMs: number; ticksGained: number } {
  if (current >= max) {
    return { value: current, nextTickMs: nowMs, ticksGained: 0 };
  }
  if (nowMs <= lastTickMs || intervalMs <= 0) {
    return { value: current, nextTickMs: lastTickMs, ticksGained: 0 };
  }

  const elapsed = nowMs - lastTickMs;
  const rawTicks = Math.floor(elapsed / intervalMs);
  if (rawTicks <= 0) {
    return { value: current, nextTickMs: lastTickMs, ticksGained: 0 };
  }

  const ticksGained = Math.min(rawTicks, max - current);
  const value = current + ticksGained;
  const nextTickMs =
    value >= max ? nowMs : lastTickMs + rawTicks * intervalMs;

  return { value, nextTickMs, ticksGained };
}

/**
 * Computes Attack or Defense power.
 * Classic iMobsters rule: each mob member can bring at most 1 item per category
 * (Weapon, Protection, Vehicle), selecting the strongest owned items first.
 */
export function calculateCombatPower(
  ownedEquipment: Record<string, number>,
  catalog: readonly EquipmentDef[],
  mobSize: number,
  skillBonus: number,
  mode: 'attack' | 'defense'
): { totalPower: number; usedItems: BattleItemUsage[] } {
  const effectiveMob = Math.max(1, Math.floor(mobSize));
  const categories: EquipmentCategory[] = ['weapon', 'protection', 'vehicle'];
  let equipmentPower = 0;
  const usedItems: BattleItemUsage[] = [];

  for (const category of categories) {
    const sorted = catalog
      .filter((item) => item.category === category && (ownedEquipment[item.id] ?? 0) > 0)
      .sort((a, b) => {
        const primaryA = mode === 'attack' ? a.attack : a.defense;
        const primaryB = mode === 'attack' ? b.attack : b.defense;
        return primaryB - primaryA;
      });

    let remainingSlots = effectiveMob;
    for (const item of sorted) {
      if (remainingSlots <= 0) break;
      const owned = Math.max(0, ownedEquipment[item.id] ?? 0);
      const count = Math.min(owned, remainingSlots);
      if (count > 0) {
        const stat = mode === 'attack' ? item.attack : item.defense;
        equipmentPower += stat * count;
        usedItems.push({ itemId: item.id, name: item.name, count });
        remainingSlots -= count;
      }
    }
  }

  return {
    totalPower: equipmentPower + Math.max(0, Math.floor(skillBonus)),
    usedItems,
  };
}
