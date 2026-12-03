import { describe, expect, it } from 'vitest';
import { createInitialGameState } from '../store/gameStore';
import {
  advanceTimers,
  calculateBulkPropertyCost,
  calculateHospitalHealCost,
  calculateMaxAffordableProperties,
  calculatePropertyRoiHours,
  calculatePropertySellRefund,
  calculatePropertyUnitCost,
} from './economy';

describe('iMobsters economy engine', () => {
  it('scales property purchase cost by +10% per owned unit', () => {
    expect(calculatePropertyUnitCost(10_000, 0)).toBe(10_000);
    expect(calculatePropertyUnitCost(10_000, 1)).toBe(11_000);
    expect(calculatePropertyUnitCost(10_000, 5)).toBe(15_000);
    expect(calculateBulkPropertyCost(10_000, 0, 3)).toBe(10_000 + 11_000 + 12_000);
  });

  it('computes max affordable properties and sell refunds accurately', () => {
    const max = calculateMaxAffordableProperties(33_500, 10_000, 0);
    expect(max).toEqual({ qty: 3, totalCost: 33_000 });

    const sell = calculatePropertySellRefund(10_000, 3, 2);
    // Last 2 units cost 12,000 and 11,000 -> 50% = 6,000 + 5,500 = 11,500
    expect(sell).toEqual({ soldQty: 2, refund: 11_500 });
  });

  it('accounts for Tycoon +10% bonus in ROI hours', () => {
    const muscleRoi = calculatePropertyRoiHours(500_000, 10_000, 'muscle');
    const tycoonRoi = calculatePropertyRoiHours(500_000, 10_000, 'tycoon');
    expect(muscleRoi).toBe(50);
    expect(tycoonRoi).toBeCloseTo(500_000 / 11_000, 4);
  });

  it('calculates hospital heal cost scaling with level and missing HP', () => {
    expect(calculateHospitalHealCost(10, 0)).toBe(0);
    expect(calculateHospitalHealCost(1, 2)).toBe(54);
    expect(calculateHospitalHealCost(10, 50)).toBe(50 * (15 + 120));
  });

  it('advances offline income and regen ticks cleanly', () => {
    const base = createInitialGameState('Al Capone', 'tycoon');
    const startMs = base.lastSavedAtMs;
    base.realEstateOwned = { night_club: 1 }; // $10,000 base -> $11,000 with Tycoon
    base.resources.health = 80;
    base.resources.energy = 10;
    base.resources.stamina = 1;

    const twoHoursLater = startMs + 2 * 60 * 60 * 1000;
    const { nextState, summary } = advanceTimers(base, twoHoursLater);

    expect(summary.incomeTicks).toBe(2);
    expect(summary.netCashDelta).toBe(22_000);
    expect(nextState.resources.cash).toBe(5_000 + 22_000);
    expect(nextState.resources.health).toBe(100);
    expect(nextState.resources.energy).toBe(35);
    expect(nextState.resources.stamina).toBe(3);
  });

  it('returns the exact same state reference 1s later when stats are full', () => {
    const base = createInitialGameState('Al Capone', 'tycoon');
    const oneSecLater = base.lastSavedAtMs + 1_000;
    const { nextState, summary } = advanceTimers(base, oneSecLater);

    expect(nextState).toBe(base);
    expect(summary.incomeTicks).toBe(0);
    expect(summary.healthGained).toBe(0);
  });

  it('deducts negative hourly upkeep shortfall from Bank when cash on hand runs out', () => {
    const base = createInitialGameState('Al Capone', 'muscle');
    const startMs = base.lastSavedAtMs;
    base.resources.cash = 1_000;
    base.resources.bank = 20_000;
    // 1x vulcan_minigun = $65,000/hr upkeep, no real estate -> -$65,000/hr
    base.equipmentOwned = { vulcan_minigun: 1 };

    const oneHourLater = startMs + 60 * 60 * 1000;
    const { nextState, summary } = advanceTimers(base, oneHourLater);

    expect(summary.netCashDelta).toBe(-65_000);
    expect(nextState.resources.cash).toBe(0);
    expect(nextState.resources.bank).toBe(0);
  });
});
