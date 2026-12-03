import { describe, expect, it } from 'vitest';
import {
  calculateBankDeposit,
  calculateCombatPower,
  calculateHourlyCashFlow,
  calculateRegenTicks,
  xpForLevel,
} from './formulas';
import type { EquipmentDef, RealEstateDef } from './types';

const SAMPLE_EQUIPMENT: EquipmentDef[] = [
  {
    id: 'hk_psg1',
    name: 'HK PSG1 Sniper Rifle',
    category: 'weapon',
    attack: 45,
    defense: 20,
    cost: 150_000,
    upkeep: 2_500,
    unlockLevel: 8,
  },
  {
    id: 'molotov',
    name: 'Molotov Cocktail',
    category: 'weapon',
    attack: 8,
    defense: 2,
    cost: 1_500,
    upkeep: 0,
    unlockLevel: 1,
  },
  {
    id: 'guard_dog',
    name: 'Guard Dog',
    category: 'protection',
    attack: 5,
    defense: 14,
    cost: 8_000,
    upkeep: 150,
    unlockLevel: 2,
  },
  {
    id: 'escalade',
    name: 'Armored SUV',
    category: 'vehicle',
    attack: 12,
    defense: 18,
    cost: 90_000,
    upkeep: 900,
    unlockLevel: 5,
  },
];

const SAMPLE_REAL_ESTATE: RealEstateDef[] = [
  {
    id: 'night_club',
    name: 'Night Club',
    income: 10_000,
    cost: 500_000,
    unlockLevel: 4,
  },
  {
    id: 'condo_complex',
    name: 'Condo Complex',
    income: 16_000,
    cost: 1_100_000,
    unlockLevel: 6,
  },
];

describe('iMobsters core formulas', () => {
  it('scales XP thresholds monotonically with level', () => {
    expect(xpForLevel(1)).toBe(15);
    expect(xpForLevel(8)).toBeGreaterThan(xpForLevel(7));
    expect(xpForLevel(50)).toBeGreaterThan(xpForLevel(20));
  });

  it('applies 10% laundering fee on bank deposits', () => {
    expect(calculateBankDeposit(100_000)).toEqual({
      deposited: 90_000,
      fee: 10_000,
    });
    expect(calculateBankDeposit(155)).toEqual({
      deposited: 140,
      fee: 15,
    });
    expect(calculateBankDeposit(5)).toEqual({
      deposited: 4,
      fee: 1,
    });
    expect(calculateBankDeposit(1)).toEqual({
      deposited: 0,
      fee: 1,
    });
  });

  it('computes hourly income, Tycoon +10% bonus, and upkeep', () => {
    const ownedRE = { night_club: 2, condo_complex: 1 };
    const ownedEq = { hk_psg1: 2, guard_dog: 3 };

    const muscleFlow = calculateHourlyCashFlow(
      ownedRE,
      SAMPLE_REAL_ESTATE,
      ownedEq,
      SAMPLE_EQUIPMENT,
      'muscle'
    );
    expect(muscleFlow).toEqual({
      grossIncome: 36_000,
      upkeep: 5_450,
      netIncome: 30_550,
    });

    const tycoonFlow = calculateHourlyCashFlow(
      ownedRE,
      SAMPLE_REAL_ESTATE,
      ownedEq,
      SAMPLE_EQUIPMENT,
      'tycoon'
    );
    expect(tycoonFlow).toEqual({
      grossIncome: 39_600,
      upkeep: 5_450,
      netIncome: 34_150,
    });
  });

  it('caps regenerating resources at max and preserves fractional progress', () => {
    const interval = 180_000; // 3 mins
    const partial = calculateRegenTicks(10, 33, 1_000_000, 1_000_000 + 400_000, interval);
    expect(partial.ticksGained).toBe(2);
    expect(partial.value).toBe(12);
    expect(partial.nextTickMs).toBe(1_000_000 + 360_000);

    const capped = calculateRegenTicks(32, 33, 1_000_000, 1_000_000 + 900_000, interval);
    expect(capped.ticksGained).toBe(1);
    expect(capped.value).toBe(33);
    expect(capped.nextTickMs).toBe(1_900_000);
  });

  it('caps active combat items per category by mob size and picks strongest first', () => {
    const owned = {
      hk_psg1: 2,
      molotov: 10,
      guard_dog: 5,
      escalade: 2,
    };

    const result = calculateCombatPower(owned, SAMPLE_EQUIPMENT, 4, 25, 'attack');
    // Weapons (4 slots): 2x hk_psg1 (90) + 2x molotov (16) = 106
    // Protection (4 slots): 4x guard_dog (20)
    // Vehicles (4 slots): 2x escalade (24)
    // Skill bonus: 25 => Total = 175
    expect(result.totalPower).toBe(175);
    expect(result.usedItems).toEqual([
      { itemId: 'hk_psg1', name: 'HK PSG1 Sniper Rifle', count: 2 },
      { itemId: 'molotov', name: 'Molotov Cocktail', count: 2 },
      { itemId: 'guard_dog', name: 'Guard Dog', count: 4 },
      { itemId: 'escalade', name: 'Armored SUV', count: 2 },
    ]);
  });
});
