import { Crosshair, Heart, Zap } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { EQUIPMENT_CATALOG, getRegenIntervalsMs, REAL_ESTATE_CATALOG } from '../engine/catalog';
import { calculateHourlyCashFlow, xpForLevel } from '../engine/formulas';
import { useGameStore } from '../store/gameStore';

function formatCountdown(targetMs: number, nowMs: number): string {
  const remainingSec = Math.max(0, Math.ceil((targetMs - nowMs) / 1000));
  const mins = Math.floor(remainingSec / 60);
  const secs = remainingSec % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function TopHud() {
  const { res, characterClass, realEstateOwned, equipmentOwned, setScreen } = useGameStore(
    useShallow((s) => ({
      res: s.game.resources,
      characterClass: s.game.characterClass,
      realEstateOwned: s.game.realEstateOwned,
      equipmentOwned: s.game.equipmentOwned,
      setScreen: s.setScreen,
    }))
  );
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const intervals = getRegenIntervalsMs(characterClass);
  const cashFlow = useMemo(
    () =>
      calculateHourlyCashFlow(
        realEstateOwned,
        REAL_ESTATE_CATALOG,
        equipmentOwned,
        EQUIPMENT_CATALOG,
        characterClass
      ),
    [realEstateOwned, equipmentOwned, characterClass]
  );
  const nextXp = xpForLevel(res.level);
  const xpPct = Math.min(100, Math.max(0, Math.floor((res.xp / Math.max(1, nextXp)) * 100)));

  const incomeSign = cashFlow.netIncome >= 0 ? '+' : '-';

  return (
    <header className="steel-hud select-none">
      {/* Row 1: Cash + Income Timer | XP Bar | Level */}
      <div className="px-3 py-1.5 flex items-center justify-between gap-2 border-b border-zinc-800/80">
        <div className="min-w-0">
          <div className="font-mono font-bold text-sm sm:text-base text-[#00ff44] leading-tight truncate">
            ${res.cash.toLocaleString()}
          </div>
          <div className="text-[11px] text-zinc-400 leading-tight font-mono">
            {cashFlow.grossIncome === 0 && cashFlow.upkeep === 0 ? (
              '$0/hr'
            ) : (
              <>
                {incomeSign}${Math.abs(cashFlow.netIncome).toLocaleString()} in{' '}
                {formatCountdown(res.lastIncomeTickMs + intervals.incomeMs, nowMs)}
              </>
            )}
          </div>
        </div>

        <div className="flex flex-col items-center shrink-0">
          <div className="w-24 sm:w-32 h-2.5 rounded-full bg-zinc-900 border border-zinc-700 overflow-hidden shadow-inner">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all"
              style={{ width: `${xpPct}%` }}
            />
          </div>
          <div className="text-[11px] text-zinc-300 mt-0.5 font-mono">
            Exp: {res.xp}/{nextXp}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setScreen('profile')}
          className="text-right shrink-0 cursor-pointer hover:opacity-85"
          title={res.skillPoints > 0 ? 'Unspent Skill Points!' : 'View Profile'}
        >
          <div className="font-bold text-sm sm:text-base text-red-500 leading-tight">
            {res.level}
            {res.skillPoints > 0 ? '!' : ''}
          </div>
          <div className="text-[11px] text-zinc-400 leading-tight">Level</div>
        </button>
      </div>

      {/* Row 2: Health | Energy | Stamina */}
      <div className="px-3 py-1.5 grid grid-cols-3 gap-2 text-xs">
        <button
          type="button"
          onClick={() => setScreen('hospital')}
          className="flex items-center gap-1.5 text-left cursor-pointer hover:opacity-85"
        >
          <Heart className="w-4 h-4 text-red-500 fill-red-500 shrink-0" />
          <div className="leading-tight min-w-0">
            <div className="font-semibold text-white">
              {res.health} <span className="text-zinc-400 font-normal">/ {res.maxHealth}</span>
            </div>
            <div className="text-[10px] text-zinc-400">
              {res.health < res.maxHealth
                ? formatCountdown(res.lastHealthTickMs + intervals.healthMs, nowMs)
                : 'Health'}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setScreen('missions')}
          className="flex items-center justify-center gap-1.5 text-left cursor-pointer hover:opacity-85"
        >
          <Zap className="w-4 h-4 text-sky-400 fill-sky-400 shrink-0" />
          <div className="leading-tight min-w-0">
            <div className="font-semibold text-white">
              {res.energy} <span className="text-zinc-400 font-normal">/ {res.maxEnergy}</span>
            </div>
            <div className="text-[10px] text-zinc-400">
              {res.energy < res.maxEnergy
                ? formatCountdown(res.lastEnergyTickMs + intervals.energyMs, nowMs)
                : 'Energy'}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setScreen('attack')}
          className="flex items-center justify-end gap-1.5 text-left cursor-pointer hover:opacity-85"
        >
          <Crosshair className="w-4 h-4 text-amber-400 shrink-0" />
          <div className="leading-tight min-w-0">
            <div className="font-semibold text-white">
              {res.stamina} <span className="text-zinc-400 font-normal">/ {res.maxStamina}</span>
            </div>
            <div className="text-[10px] text-zinc-400">
              {res.stamina < res.maxStamina
                ? formatCountdown(res.lastStaminaTickMs + intervals.staminaMs, nowMs)
                : 'Stamina'}
            </div>
          </div>
        </button>
      </div>
    </header>
  );
}
