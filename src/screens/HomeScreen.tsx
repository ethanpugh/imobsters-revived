import { HelpCircle, Settings } from 'lucide-react';
import { ClassPortraitSvg, EquipmentArtSvg } from '../components/art/NoirArt';
import { CLASS_CONFIG } from '../engine/catalog';
import { getBestWeapon, getSyndicateRank } from '../engine/progression';
import { useGameStore } from '../store/gameStore';

export function HomeScreen() {
  const { game, newsFeed, setScreen, viewMode } = useGameStore();
  const classMeta = CLASS_CONFIG[game.characterClass];
  const bestWeapon = getBestWeapon(game.equipmentOwned);

  const inlineNewsVisibility =
    viewMode === 'mobile'
      ? 'block'
      : viewMode === 'desktop'
        ? 'hidden'
        : 'lg:hidden';

  return (
    <div className="space-y-3">
      {/* Classic Hot Tip Banner */}
      <div className="rounded-lg border border-zinc-700 bg-black/80 p-2.5 text-xs leading-relaxed">
        <span className="font-bold text-amber-400">HOT TIP:</span>{' '}
        <span className="text-zinc-200">
          Keep large payouts safe in the{' '}
          <button
            type="button"
            onClick={() => setScreen('bank')}
            className="text-red-400 underline font-semibold cursor-pointer"
          >
            Bank
          </button>{' '}
          and grow hourly cash flow in{' '}
          <button
            type="button"
            onClick={() => setScreen('real_estate')}
            className="text-emerald-400 underline font-semibold cursor-pointer"
          >
            Real Estate
          </button>
          !
        </span>
      </div>

      {/* Character Banner matching 1.png & 4.jpg */}
      <div className="rounded-xl border border-zinc-700/80 bg-gradient-to-b from-red-950/50 via-zinc-950/90 to-black p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="text-[11px] text-zinc-400 min-w-0 max-w-[110px]">
            {bestWeapon ? (
              <button
                type="button"
                onClick={() => setScreen('equipment')}
                className="text-left cursor-pointer hover:opacity-90"
              >
                <div className="truncate font-semibold text-zinc-200">{bestWeapon.name}</div>
                <EquipmentArtSvg
                  itemId={bestWeapon.id}
                  category={bestWeapon.category}
                  className="w-12 h-12 mt-1"
                />
              </button>
            ) : (
              <div>
                <div className="font-semibold text-zinc-200">{classMeta.name}</div>
                <div>Lv {game.resources.level}</div>
              </div>
            )}
          </div>

          <ClassPortraitSvg characterClass={game.characterClass} className="w-16 h-16 shrink-0" />

          <button
            type="button"
            onClick={() => setScreen('recruit')}
            className="text-right text-[11px] text-zinc-400 cursor-pointer hover:opacity-85"
          >
            <div className="font-semibold text-zinc-200">My Mob</div>
            <div className="inline-block px-2 py-0.5 mt-0.5 rounded-full bg-zinc-800 border border-zinc-700 text-white font-bold">
              {game.mobSize}
            </div>
          </button>
        </div>

        <div className="mt-2 flex flex-col items-center">
          <div className="text-[10px] uppercase tracking-widest text-red-400 font-bold">
            Syndicate Rank
          </div>
          <div className="px-4 py-0.5 rounded-full bg-gradient-to-r from-red-950 via-zinc-900 to-red-950 border border-red-800/70 text-xs font-bold tracking-wide text-white">
            {getSyndicateRank(game.resources.level)}
          </div>
        </div>
      </div>

      {/* Glossy Crimson 2x2 Primary Buttons */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => setScreen('missions')}
          className="crimson-btn rounded-lg py-3 text-sm font-bold tracking-wide text-white shadow cursor-pointer"
        >
          Missions
        </button>
        <button
          type="button"
          onClick={() => setScreen('attack')}
          className="crimson-btn rounded-lg py-3 text-sm font-bold tracking-wide text-white shadow cursor-pointer"
        >
          Attack
        </button>
        <button
          type="button"
          onClick={() => setScreen('equipment')}
          className="crimson-btn rounded-lg py-3 text-sm font-bold tracking-wide text-white shadow cursor-pointer"
        >
          Equipment
        </button>
        <button
          type="button"
          onClick={() => setScreen('real_estate')}
          className="crimson-btn rounded-lg py-3 text-sm font-bold tracking-wide text-white shadow cursor-pointer"
        >
          Real Estate
        </button>
      </div>

      {/* Charcoal Utility Grid matching 4.jpg & video.mp4 */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => setScreen('bank')}
          className="charcoal-btn rounded-lg py-2.5 text-xs font-semibold text-zinc-100 cursor-pointer"
        >
          Bank
        </button>
        <button
          type="button"
          onClick={() => setScreen('hospital')}
          className="charcoal-btn rounded-lg py-2.5 text-xs font-semibold text-zinc-100 cursor-pointer"
        >
          Hospital
        </button>
        <button
          type="button"
          onClick={() => setScreen('godfather')}
          className="charcoal-btn relative rounded-lg py-2.5 text-xs font-semibold text-zinc-100 cursor-pointer"
        >
          Godfather
          {game.resources.favorPoints > 0 && (
            <span className="absolute -top-1.5 -right-1 px-1.5 py-0.5 rounded-full bg-amber-500 text-black text-[10px] font-bold">
              {game.resources.favorPoints}
            </span>
          )}
        </button>
      </div>

      <div className="grid grid-cols-12 gap-2">
        <button
          type="button"
          onClick={() => setScreen('profile')}
          className="col-span-4 charcoal-btn rounded-lg py-2.5 text-xs font-semibold text-zinc-100 cursor-pointer"
        >
          My Profile
        </button>
        <button
          type="button"
          onClick={() => setScreen('recruit')}
          className="col-span-4 charcoal-btn relative rounded-lg py-2.5 text-xs font-semibold text-zinc-100 cursor-pointer"
        >
          My Mob
          {game.mobInvites.length > 0 && (
            <span className="absolute -top-1.5 -right-1 px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-bold">
              {game.mobInvites.length}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setScreen('settings')}
          aria-label="Settings"
          className="col-span-2 charcoal-btn rounded-lg py-2.5 flex items-center justify-center text-zinc-200 cursor-pointer"
        >
          <Settings className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => setScreen('help')}
          aria-label="Help"
          className="col-span-2 charcoal-btn rounded-lg py-2.5 flex items-center justify-center text-zinc-200 cursor-pointer"
        >
          <HelpCircle className="w-5 h-5" />
        </button>
      </div>

      {/* News Feed Drawer (Mobile / Narrow viewports; Desktop shows Live Panel on the right) */}
      <div className={`${inlineNewsVisibility} rounded-xl border border-zinc-800 bg-black/80 p-3 space-y-2`}>
        <div className="text-xs font-bold uppercase tracking-widest text-center text-zinc-300 border-b border-zinc-800 pb-1.5">
          News Feed
        </div>
        {newsFeed.length === 0 ? (
          <p className="text-xs text-zinc-500 text-center py-2">No recent news.</p>
        ) : (
          <div className="space-y-1.5">
            {newsFeed.slice(0, 5).map((item, idx) => (
              <div key={item.id ?? `${item.timestamp}-${idx}`} className="text-xs text-zinc-300">
                &bull; {item.message}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
