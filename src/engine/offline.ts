import { EQUIPMENT_CATALOG } from './catalog';
import { runAiWorldTick } from './combat';
import { advanceTimers, type TimerAdvanceSummary } from './economy';
import type { BattleReport, GameState } from './types';

export interface OfflineReportSummary extends TimerAdvanceSummary {
  aiAttacksReceived: number;
  aiCashLost: number;
  aiReports: BattleReport[];
}

export function simulateOfflinePeriod(
  state: GameState,
  nowMs: number,
  rng: () => number = Math.random
): { nextState: GameState; summary: OfflineReportSummary } {
  const { nextState: timedState, summary: timerSummary } = advanceTimers(
    state,
    nowMs,
    EQUIPMENT_CATALOG
  );

  let workingState = timedState;
  const aiReports: BattleReport[] = [];
  let aiCashLost = 0;

  if (workingState.initialized && timerSummary.elapsedMs >= 30 * 60 * 1000) {
    const ticks = Math.min(3, Math.floor(timerSummary.elapsedMs / (30 * 60 * 1000)));
    const stepMs = Math.floor(timerSummary.elapsedMs / (ticks + 1));
    const baseTime = nowMs - timerSummary.elapsedMs;

    for (let i = 1; i <= ticks; i++) {
      const tickTime = baseTime + stepMs * i;
      const ai = runAiWorldTick(workingState, tickTime, rng);
      workingState = ai.nextState;
      if (ai.aiReport) {
        aiReports.push(ai.aiReport);
        if (ai.aiReport.cashDelta < 0) {
          aiCashLost += Math.abs(ai.aiReport.cashDelta);
        }
      }
    }
  }

  return {
    nextState:
      workingState === state ? state : { ...workingState, lastSavedAtMs: nowMs },
    summary: {
      ...timerSummary,
      aiAttacksReceived: aiReports.length,
      aiCashLost,
      aiReports,
    },
  };
}
