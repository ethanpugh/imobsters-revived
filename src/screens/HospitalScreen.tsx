import { HeartPulse } from 'lucide-react';
import { calculateHospitalHealCost } from '../engine/economy';
import { useGameStore } from '../store/gameStore';

export function HospitalScreen() {
  const { game, healAtHospital } = useGameStore();
  const missing = Math.max(0, game.resources.maxHealth - game.resources.health);
  const cost = calculateHospitalHealCost(game.resources.level, missing);
  const pct = Math.min(
    100,
    Math.floor((game.resources.health / Math.max(1, game.resources.maxHealth)) * 100)
  );

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-zinc-700 bg-black/85 p-4 space-y-3">
        <div className="flex items-center gap-2">
          <HeartPulse className="w-5 h-5 text-red-400" />
          <h2 className="text-base font-bold text-white">Underground Hospital</h2>
        </div>
        <p className="text-xs text-zinc-400">
          Patch up wounds between turf wars. You must stay above 20 Health to initiate or survive attacks.
        </p>

        <div className="space-y-1.5 pt-1">
          <div className="flex justify-between text-xs">
            <span className="text-zinc-300">Current Health</span>
            <span className="font-mono font-bold text-white">
              {game.resources.health} / {game.resources.maxHealth}
            </span>
          </div>
          <div className="w-full h-3 rounded-full bg-zinc-900 border border-zinc-700 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-red-600 to-rose-400 transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <div className="pt-2 flex items-center justify-between border-t border-zinc-800">
          <div className="text-xs">
            <div className="text-zinc-400">Full Treatment Cost</div>
            <div className="font-mono font-bold text-sm text-[#00ff44]">
              ${cost.toLocaleString()}
            </div>
          </div>

          <button
            type="button"
            disabled={missing <= 0 || game.resources.cash < cost}
            onClick={() => void healAtHospital()}
            className={`px-4 py-2.5 rounded-lg text-xs font-bold cursor-pointer ${
              missing > 0 && game.resources.cash >= cost
                ? 'crimson-btn text-white'
                : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
            }`}
          >
            {missing <= 0 ? 'Full Health' : `Heal +${missing} HP`}
          </button>
        </div>
      </div>
    </div>
  );
}
