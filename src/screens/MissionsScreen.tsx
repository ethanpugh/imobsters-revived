import { useMemo, useState } from 'react';
import { Star, X, Zap } from 'lucide-react';
import {
  EQUIPMENT_BY_ID,
  LOOT_BY_ID,
  MISSION_CATALOG,
  MISSION_TIER_NAMES,
} from '../engine/catalog';
import { getMasteryStars, MASTERY_THRESHOLDS } from '../engine/progression';
import { useGameStore } from '../store/gameStore';

export function MissionsScreen() {
  const { game, doMission, lastMissionOutcome, clearMissionOutcome, setScreen } = useGameStore();
  const [activeTier, setActiveTier] = useState<number>(1);

  const tierMissions = useMemo(
    () => MISSION_CATALOG.filter((m) => m.tier === activeTier),
    [activeTier]
  );

  return (
    <div className="space-y-3">
      {/* Tier Filter Tabs */}
      <div className="rounded-xl border border-zinc-800 bg-black/80 p-2 flex items-center gap-1.5 overflow-x-auto">
        {Object.keys(MISSION_TIER_NAMES)
          .map(Number)
          .map((tier) => {
            const active = activeTier === tier;
            return (
              <button
                key={tier}
                type="button"
                onClick={() => setActiveTier(tier)}
                className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  active ? 'crimson-btn text-white' : 'charcoal-btn text-zinc-300'
                }`}
              >
                {tier}. {MISSION_TIER_NAMES[tier]}
              </button>
            );
          })}
      </div>

      {/* Latest Mission Outcome Banner */}
      {lastMissionOutcome && (
        <div
          className={`rounded-xl border p-3 text-xs space-y-1 ${
            lastMissionOutcome.ok
              ? 'border-emerald-700/70 bg-emerald-950/40 text-emerald-100'
              : 'border-red-700/70 bg-red-950/40 text-red-200'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="font-bold">
              {lastMissionOutcome.ok
                ? `Completed: ${lastMissionOutcome.missionName}`
                : lastMissionOutcome.error}
            </div>
            <button
              type="button"
              onClick={clearMissionOutcome}
              className="text-zinc-400 hover:text-white shrink-0 cursor-pointer"
              aria-label="Dismiss mission outcome"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          {lastMissionOutcome.ok && (
            <div className="text-zinc-200 flex flex-wrap gap-x-3 gap-y-1">
              <span>
                Cash:{' '}
                <strong className="font-mono text-[#00ff44]">
                  +${lastMissionOutcome.cashEarned.toLocaleString()}
                </strong>
              </span>
              <span>
                XP: <strong className="text-amber-300">+{lastMissionOutcome.xpGained}</strong>
              </span>
              {lastMissionOutcome.levelsGained > 0 && (
                <span className="text-amber-300 font-bold">
                  LEVEL UP (+{lastMissionOutcome.levelsGained})!
                </span>
              )}
              {lastMissionOutcome.masteryStarEarned && (
                <span className="text-amber-300 font-bold">
                  Mastery Star {lastMissionOutcome.newMasteryStars}/3 (+1 SP, +2 FP)!
                </span>
              )}
              {lastMissionOutcome.lootDropped && (
                <span className="text-sky-300 font-bold">
                  Loot: {lastMissionOutcome.lootDropped.name}!
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* Mission Cards */}
      <div className="space-y-2.5">
        {tierMissions.map((m) => {
          const unlocked = game.resources.level >= m.unlockLevel;
          const completions = game.missionMastery[m.id] ?? 0;
          const stars = getMasteryStars(completions);
          const nextThreshold =
            stars === 0
              ? MASTERY_THRESHOLDS[0]
              : stars === 1
                ? MASTERY_THRESHOLDS[1]
                : MASTERY_THRESHOLDS[2];
          const masteryPct = Math.min(100, Math.floor((completions / nextThreshold) * 100));
          const lootDef = m.lootDropId ? LOOT_BY_ID.get(m.lootDropId) ?? null : null;

          const missingGear = m.requiredEquipment
            ? Object.entries(m.requiredEquipment).some(
                ([eqId, req]) => (game.equipmentOwned[eqId] ?? 0) < req
              )
            : false;
          const canExecute =
            unlocked && !missingGear && game.resources.energy >= m.energyCost;

          return (
            <div
              key={m.id}
              className={`rounded-xl border p-3 bg-black/85 space-y-2 ${
                unlocked ? 'border-zinc-700/80' : 'border-zinc-800/60 opacity-65'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-bold text-white">{m.name}</span>
                    {!unlocked && (
                      <span className="text-[11px] font-semibold text-red-400">
                        (Unlocks Lv {m.unlockLevel})
                      </span>
                    )}
                  </div>

                  <div className="text-xs text-zinc-300 flex flex-wrap gap-x-3 gap-y-0.5">
                    <span>
                      Payout:{' '}
                      <strong className="font-mono text-[#00ff44]">
                        ${m.cashMin.toLocaleString()}–${m.cashMax.toLocaleString()}
                      </strong>
                    </span>
                    <span>
                      XP: <strong className="text-amber-300">+{m.xpGain}</strong>
                    </span>
                    <span className="flex items-center gap-0.5 text-sky-300 font-semibold">
                      <Zap className="w-3 h-3 fill-sky-400" /> {m.energyCost}
                    </span>
                  </div>

                  {lootDef && (
                    <div className="text-[11px] text-zinc-400">
                      Loot Chance: <span className="text-sky-300">{lootDef.name}</span>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  disabled={!canExecute}
                  onClick={() => void doMission(m.id)}
                  className={`shrink-0 px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                    canExecute
                      ? 'crimson-btn text-white'
                      : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                  }`}
                >
                  Do Job
                </button>
              </div>

              {/* Required Gear */}
              {m.requiredEquipment && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  {Object.entries(m.requiredEquipment).map(([eqId, reqQty]) => {
                    const eq = EQUIPMENT_BY_ID.get(eqId);
                    const have = (game.equipmentOwned[eqId] ?? 0) >= reqQty;
                    return (
                      <button
                        key={eqId}
                        type="button"
                        onClick={() => !have && setScreen('equipment')}
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${
                          have
                            ? 'border-emerald-700/60 bg-emerald-950/40 text-emerald-300'
                            : 'border-red-700/70 bg-red-950/40 text-red-300 hover:border-red-400 cursor-pointer'
                        }`}
                      >
                        {reqQty}x {eq?.name ?? eqId} {have ? '✓' : '(Buy)'}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Mastery Progress */}
              <div className="flex items-center justify-between gap-3 pt-1 border-t border-zinc-800/80">
                <div className="flex items-center gap-1">
                  {[1, 2, 3].map((s) => (
                    <Star
                      key={s}
                      className={`w-3.5 h-3.5 ${
                        stars >= s ? 'text-amber-400 fill-amber-400' : 'text-zinc-600'
                      }`}
                    />
                  ))}
                  <span className="text-[11px] text-zinc-400 ml-1">
                    {stars >= 3
                      ? `Mastered (${completions})`
                      : `Mastery (${completions}/${nextThreshold})`}
                  </span>
                </div>
                <div className="w-24 h-1.5 rounded-full bg-zinc-900 border border-zinc-800 overflow-hidden">
                  <div
                    className="h-full bg-amber-400 transition-all"
                    style={{ width: `${masteryPct}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
