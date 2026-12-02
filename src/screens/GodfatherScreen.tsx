import { useEffect, useState } from 'react';
import { Gift, ShieldAlert } from 'lucide-react';
import { calculateGodfatherCashAmount } from '../engine/progression';
import { useGameStore } from '../store/gameStore';

export function GodfatherScreen() {
  const { game, redeemGodfather, claimDailyFavor, dailyFavorClaimed } = useGameStore();
  const [newName, setNewName] = useState(game.playerName);
  useEffect(() => {
    setNewName(game.playerName);
  }, [game.playerName]);
  const cashOffer = calculateGodfatherCashAmount(game);

  const fp = game.resources.favorPoints;

  return (
    <div className="space-y-3">
      {/* Header matching video.mp4 Godfather screen */}
      <div className="rounded-xl border border-zinc-700 bg-black/85 p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-amber-400" />
            <h2 className="text-base font-bold text-white">The Godfather</h2>
          </div>
          <p className="text-xs text-zinc-400">
            Show your loyalty and the Godfather returns the favor. Earn FP from levels, achievements, mastery &amp; daily check-ins.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-[11px] text-zinc-400">Favor Points</div>
            <div className="text-xl font-mono font-bold text-sky-400">{fp}</div>
          </div>
          <button
            type="button"
            disabled={dailyFavorClaimed}
            onClick={() => void claimDailyFavor()}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold cursor-pointer ${
              !dailyFavorClaimed
                ? 'crimson-btn text-white'
                : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
            }`}
          >
            <Gift className="w-3.5 h-3.5" />
            {dailyFavorClaimed ? 'Daily Claimed' : 'Daily +5 FP'}
          </button>
        </div>
      </div>

      {/* Hijacked Shipment */}
      <div className="rounded-xl border border-amber-800/60 bg-black/85 p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-sm font-bold text-white">Hijacked Shipment</div>
            <div className="text-xs text-sky-300 font-semibold">For 50 Favor Points</div>
          </div>
          <button
            type="button"
            disabled={fp < 50}
            onClick={() => void redeemGodfather('hijacked_shipment')}
            className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
              fp >= 50 ? 'crimson-btn text-white' : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
            }`}
          >
            Accept
          </button>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
          <div className="rounded bg-zinc-900 border border-zinc-700 py-1 text-zinc-200">
            55% Common
          </div>
          <div className="rounded bg-sky-950/60 border border-sky-700 py-1 text-sky-300">
            35% Uncommon
          </div>
          <div className="rounded bg-amber-950/60 border border-amber-600 py-1 text-amber-300 font-bold">
            10% Rare
          </div>
        </div>
      </div>

      {/* Standard Favors */}
      <div className="space-y-2">
        {[
          {
            action: 'receive_cash' as const,
            title: `Receive $${cashOffer.toLocaleString()}`,
            cost: 10,
            blocked: false,
            blockedLabel: '',
          },
          {
            action: 'refill_energy' as const,
            title: 'Refill Energy',
            cost: 10,
            blocked: game.resources.energy >= game.resources.maxEnergy,
            blockedLabel: 'Full',
          },
          {
            action: 'refill_stamina' as const,
            title: 'Refill Stamina',
            cost: 10,
            blocked: game.resources.stamina >= game.resources.maxStamina,
            blockedLabel: 'Full',
          },
          {
            action: 'refill_health' as const,
            title: 'Refill Health',
            cost: 10,
            blocked: game.resources.health >= game.resources.maxHealth,
            blockedLabel: 'Full',
          },
          {
            action: 'add_mob_member' as const,
            title: 'Add 1 Mob Member',
            cost: 20,
            blocked: false,
            blockedLabel: '',
          },
        ].map((offer) => {
          const disabled = fp < offer.cost || offer.blocked;
          return (
            <div
              key={offer.action}
              className="rounded-xl border border-zinc-700/80 bg-black/85 p-3 flex items-center justify-between gap-3"
            >
              <div>
                <div className="text-sm font-bold text-white">{offer.title}</div>
                <div className="text-xs text-sky-300">For {offer.cost} Favor Points</div>
              </div>
              <button
                type="button"
                disabled={disabled}
                onClick={() => void redeemGodfather(offer.action)}
                className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer ${
                  !disabled ? 'crimson-btn text-white' : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                }`}
              >
                {offer.blocked ? offer.blockedLabel : 'Accept'}
              </button>
            </div>
          );
        })}
      </div>

      {/* Change Your Name */}
      <div className="rounded-xl border border-zinc-700/80 bg-black/85 p-3 space-y-2">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-bold text-white">Change Your Name</div>
            <div className="text-xs text-sky-300">For 15 Favor Points</div>
          </div>
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            maxLength={24}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="flex-1 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs text-white focus:border-amber-500 focus:outline-none"
          />
          <button
            type="button"
            disabled={fp < 15 || !newName.trim() || newName.trim() === game.playerName}
            onClick={() => void redeemGodfather('change_name', newName)}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              fp >= 15 && newName.trim() && newName.trim() !== game.playerName
                ? 'crimson-btn text-white'
                : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
            }`}
          >
            Rename
          </button>
        </div>
      </div>
    </div>
  );
}
