import { EQUIPMENT_CATALOG, getRegenIntervalsMs, REAL_ESTATE_CATALOG } from './catalog';
import { calculateHourlyCashFlow, calculateRegenTicks } from './formulas';
import type { CharacterClass, EquipmentDef, GameState } from './types';

export interface TimerAdvanceSummary {
  incomeTicks: number;
  netCashDelta: number;
  healthGained: number;
  energyGained: number;
  staminaGained: number;
  elapsedMs: number;
}

export function calculatePropertyUnitCost(baseCost: number, ownedCount: number): number {
  const safeOwned = Math.max(0, Math.floor(ownedCount));
  return Math.floor(baseCost * (1 + 0.1 * safeOwned));
}

export function calculateBulkPropertyCost(
  baseCost: number,
  ownedCount: number,
  qty: number
): number {
  const cleanQty = Math.max(0, Math.floor(qty));
  let total = 0;
  for (let i = 0; i < cleanQty; i++) {
    total += calculatePropertyUnitCost(baseCost, ownedCount + i);
  }
  return total;
}

export function calculateMaxAffordableProperties(
  cash: number,
  baseCost: number,
  ownedCount: number,
  cap = 100
): { qty: number; totalCost: number } {
  let remaining = Math.max(0, Math.floor(cash));
  let qty = 0;
  let totalCost = 0;
  while (qty < cap) {
    const nextCost = calculatePropertyUnitCost(baseCost, ownedCount + qty);
    if (nextCost > remaining) break;
    remaining -= nextCost;
    totalCost += nextCost;
    qty++;
  }
  return { qty, totalCost };
}

export function calculatePropertySellRefund(
  baseCost: number,
  ownedCount: number,
  qty: number
): { soldQty: number; refund: number } {
  const safeOwned = Math.max(0, Math.floor(ownedCount));
  const soldQty = Math.min(safeOwned, Math.max(0, Math.floor(qty)));
  let refund = 0;
  for (let i = 0; i < soldQty; i++) {
    const unitCost = calculatePropertyUnitCost(baseCost, safeOwned - 1 - i);
    refund += Math.floor(unitCost * 0.5);
  }
  return { soldQty, refund };
}

export function calculatePropertyRoiHours(
  unitCost: number,
  baseIncome: number,
  characterClass: CharacterClass
): number {
  const effectiveIncome =
    characterClass === 'tycoon' ? Math.floor(baseIncome * 1.1) : baseIncome;
  if (effectiveIncome <= 0) return Infinity;
  return unitCost / effectiveIncome;
}

export function calculateHospitalHealCost(level: number, missingHealth: number): number {
  const missing = Math.max(0, Math.floor(missingHealth));
  if (missing <= 0) return 0;
  return Math.max(50, Math.floor(missing * (15 + Math.max(1, level) * 12)));
}

export function advanceTimers(
  state: GameState,
  nowMs: number,
  equipmentCatalog: readonly EquipmentDef[] = EQUIPMENT_CATALOG
): { nextState: GameState; summary: TimerAdvanceSummary } {
  const intervals = getRegenIntervalsMs(state.characterClass);
  const res = state.resources;
  const elapsedMs = Math.max(0, nowMs - state.lastSavedAtMs);

  const healthTick = calculateRegenTicks(
    res.health,
    res.maxHealth,
    res.lastHealthTickMs,
    nowMs,
    intervals.healthMs
  );
  const energyTick = calculateRegenTicks(
    res.energy,
    res.maxEnergy,
    res.lastEnergyTickMs,
    nowMs,
    intervals.energyMs
  );
  const staminaTick = calculateRegenTicks(
    res.stamina,
    res.maxStamina,
    res.lastStaminaTickMs,
    nowMs,
    intervals.staminaMs
  );

  let incomeTicks = 0;
  let lastIncomeTickMs = res.lastIncomeTickMs;
  if (nowMs > res.lastIncomeTickMs) {
    incomeTicks = Math.floor((nowMs - res.lastIncomeTickMs) / intervals.incomeMs);
    if (incomeTicks > 0) {
      lastIncomeTickMs = res.lastIncomeTickMs + incomeTicks * intervals.incomeMs;
    }
  }

  const cashFlow = calculateHourlyCashFlow(
    state.realEstateOwned,
    REAL_ESTATE_CATALOG,
    state.equipmentOwned,
    equipmentCatalog,
    state.characterClass
  );

  const netCashDelta = incomeTicks * cashFlow.netIncome;
  const rawCash = res.cash + netCashDelta;
  let nextCash = Math.max(0, rawCash);
  let nextBank = res.bank;
  if (rawCash < 0) {
    const deficit = -rawCash;
    nextBank = Math.max(0, res.bank - deficit);
    nextCash = 0;
  }
  const collectedBonus = netCashDelta > 0 ? netCashDelta : 0;

  const changed =
    healthTick.ticksGained > 0 ||
    energyTick.ticksGained > 0 ||
    staminaTick.ticksGained > 0 ||
    incomeTicks > 0;

  if (!changed) {
    return {
      nextState: state,
      summary: {
        incomeTicks: 0,
        netCashDelta: 0,
        healthGained: 0,
        energyGained: 0,
        staminaGained: 0,
        elapsedMs,
      },
    };
  }

  const nextState: GameState = {
    ...state,
    resources: {
      ...res,
      cash: nextCash,
      bank: nextBank,
      health: healthTick.value,
      energy: energyTick.value,
      stamina: staminaTick.value,
      lastHealthTickMs: healthTick.nextTickMs,
      lastEnergyTickMs: energyTick.nextTickMs,
      lastStaminaTickMs: staminaTick.nextTickMs,
      lastIncomeTickMs,
    },
    stats: {
      ...state.stats,
      totalIncomeCollected: state.stats.totalIncomeCollected + collectedBonus,
    },
    lastSavedAtMs: nowMs,
  };

  return {
    nextState,
    summary: {
      incomeTicks,
      netCashDelta,
      healthGained: healthTick.ticksGained,
      energyGained: energyTick.ticksGained,
      staminaGained: staminaTick.ticksGained,
      elapsedMs,
    },
  };
}
