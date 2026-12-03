import { describe, expect, it } from 'vitest';
import { exportSaveJson, importSaveJson } from '../db/saveDb';
import { createInitialGameState } from '../store/gameStore';
import { simulateOfflinePeriod } from './offline';
import { ensureWorldPopulated } from './rivals';

describe('iMobsters offline simulation and save serialization', () => {
  it('simulates multi-hour offline income, regen, and rival retaliation', () => {
    const base = ensureWorldPopulated(createInitialGameState('Vito', 'tycoon'));
    const startMs = base.lastSavedAtMs;
    base.initialized = true;
    base.realEstateOwned = { night_club: 1 }; // $10,000 -> $11,000/hr for Tycoon
    base.resources.health = 90;
    base.resources.energy = 10;
    base.rivals[0] = { ...base.rivals[0], grudge: 60 };

    const twoHoursLater = startMs + 2 * 60 * 60 * 1000;
    const { nextState, summary } = simulateOfflinePeriod(base, twoHoursLater, () => 0.1);

    expect(summary.incomeTicks).toBe(2);
    expect(summary.netCashDelta).toBe(22_000);
    expect(summary.energyGained).toBe(25);
    expect(summary.aiAttacksReceived).toBeGreaterThanOrEqual(1);
    expect(nextState.resources.lastIncomeTickMs).toBe(twoHoursLater);
    expect(nextState.lastSavedAtMs).toBe(twoHoursLater);
  });

  it('round-trips save JSON cleanly and rejects invalid schemas', () => {
    const base = ensureWorldPopulated(createInitialGameState('Miloslav', 'operative'), 5_000_000);
    base.initialized = true;
    base.resources.cash = 123_456;

    const json = exportSaveJson(base);
    const restored = importSaveJson(json);

    expect(restored.playerName).toBe('Miloslav');
    expect(restored.characterClass).toBe('operative');
    expect(restored.resources.cash).toBe(123_456);
    expect(restored.rivals).toHaveLength(54);

    expect(() => importSaveJson('{"schema":"bad"}')).toThrow();
    expect(() =>
      importSaveJson('{"schema":"imobsters-web-save-v1","state":{"version":1}}')
    ).toThrow();
    expect(() =>
      importSaveJson(
        JSON.stringify({
          schema: 'imobsters-web-save-v1',
          state: { ...base, rivals: 'corrupted' },
        })
      )
    ).toThrow();
    expect(() =>
      importSaveJson(
        JSON.stringify({
          schema: 'imobsters-web-save-v1',
          state: { ...base, characterClass: 'wizard' },
        })
      )
    ).toThrow();
  });
});
