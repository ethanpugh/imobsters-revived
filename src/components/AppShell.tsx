import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import {
  Building2,
  HeartPulse,
  HelpCircle,
  Landmark,
  Monitor,
  Music,
  Settings,
  ShieldAlert,
  Smartphone,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { EQUIPMENT_CATALOG, REAL_ESTATE_CATALOG } from '../engine/catalog';
import { calculateHourlyCashFlow } from '../engine/formulas';
import { getSyndicateRank } from '../engine/progression';
import { useGameStore, type ScreenId } from '../store/gameStore';
import { TopHud } from './TopHud';

const SCREEN_BG: Record<ScreenId, string> = {
  home: '/assets/bg/bg_default.jpg',
  missions: '/assets/bg/bg_missions.jpg',
  attack: '/assets/bg/bg_attack.jpg',
  equipment: '/assets/bg/bg_equipment.jpg',
  real_estate: '/assets/bg/bg_investment.jpg',
  bank: '/assets/bg/bg_bank.jpg',
  hospital: '/assets/bg/bg_hospital.jpg',
  godfather: '/assets/bg/bg_favor.jpg',
  profile: '/assets/bg/bg_plain.jpg',
  recruit: '/assets/bg/bg_group.jpg',
  settings: '/assets/bg/bg_plain.jpg',
  help: '/assets/bg/bg_plain.jpg',
};

const BOTTOM_TABS: Array<{
  id: ScreenId;
  label: string;
  icon: string;
  selectedIcon: string;
}> = [
  {
    id: 'home',
    label: 'Home',
    icon: '/assets/icons/home.png',
    selectedIcon: '/assets/icons/home_selected.png',
  },
  {
    id: 'missions',
    label: 'Missions',
    icon: '/assets/icons/missions.png',
    selectedIcon: '/assets/icons/missions_selected.png',
  },
  {
    id: 'attack',
    label: 'Attack',
    icon: '/assets/icons/attack.png',
    selectedIcon: '/assets/icons/attack_selected.png',
  },
  {
    id: 'equipment',
    label: 'Equipment',
    icon: '/assets/icons/equipment.png',
    selectedIcon: '/assets/icons/equipment_selected.png',
  },
  {
    id: 'recruit',
    label: 'Recruit',
    icon: '/assets/icons/recruit.png',
    selectedIcon: '/assets/icons/recruit_selected.png',
  },
];

export function AppShell({ children }: { children: ReactNode }) {
  const {
    activeScreen,
    setScreen,
    viewMode,
    setViewMode,
    audioMuted,
    setAudioMuted,
    musicEnabled,
    setMusicEnabled,
    game,
    newsFeed,
    offlineSummary,
    dismissOfflineSummary,
    lastFeedback,
    clearFeedback,
    depositBank,
    healAtHospital,
  } = useGameStore();

  const [isWideViewport, setIsWideViewport] = useState(
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  useEffect(() => {
    const onResize = () => setIsWideViewport(window.innerWidth >= 1024);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const isDesktopLayout =
    viewMode === 'desktop' || (viewMode === 'auto' && isWideViewport);
  const isNativeMobile = !isWideViewport && !isDesktopLayout;

  useEffect(() => {
    if (isDesktopLayout || !lastFeedback) return;
    const timer = window.setTimeout(() => clearFeedback(), 4500);
    return () => window.clearTimeout(timer);
  }, [isDesktopLayout, lastFeedback, clearFeedback]);

  const cashFlow = calculateHourlyCashFlow(
    game.realEstateOwned,
    REAL_ESTATE_CATALOG,
    game.equipmentOwned,
    EQUIPMENT_CATALOG,
    game.characterClass
  );

  const bgUrl = SCREEN_BG[activeScreen] ?? '/assets/bg/bg_default.jpg';

  const navItems: Array<{ id: ScreenId; label: string; iconSrc?: string; iconNode?: ReactNode }> = [
    { id: 'home', label: 'Home', iconSrc: '/assets/icons/home_w.png' },
    { id: 'missions', label: 'Missions', iconSrc: '/assets/icons/missions_w.png' },
    { id: 'attack', label: 'Attack', iconSrc: '/assets/icons/attack_w.png' },
    { id: 'equipment', label: 'Equipment', iconSrc: '/assets/icons/equipment_w.png' },
    { id: 'real_estate', label: 'Real Estate', iconNode: <Building2 className="w-4 h-4 text-amber-400" /> },
    { id: 'recruit', label: 'My Mob / Recruit', iconSrc: '/assets/icons/recruit_w.png' },
    { id: 'bank', label: 'Bank', iconNode: <Landmark className="w-4 h-4 text-emerald-400" /> },
    { id: 'hospital', label: 'Hospital', iconNode: <HeartPulse className="w-4 h-4 text-red-400" /> },
    { id: 'godfather', label: 'Godfather', iconNode: <ShieldAlert className="w-4 h-4 text-amber-400" /> },
    { id: 'profile', label: 'My Profile', iconNode: <User className="w-4 h-4 text-sky-400" /> },
    { id: 'settings', label: 'Settings', iconNode: <Settings className="w-4 h-4 text-zinc-400" /> },
    { id: 'help', label: 'Help', iconNode: <HelpCircle className="w-4 h-4 text-zinc-400" /> },
  ];

  return (
    <div
      className={
        isNativeMobile
          ? 'h-[100dvh] w-full bg-black text-zinc-100 flex flex-col overflow-hidden'
          : 'min-h-screen bg-[#070709] text-zinc-100 flex flex-col items-center p-2 sm:p-4'
      }
    >
      {/* Top Utility Bar (desktop browsers only; mobile uses Settings + floating toasts) */}
      {isWideViewport && (
        <div className="w-full max-w-6xl mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-950/95 px-3 py-2">
          <div className="flex items-center gap-2">
            <img src="/assets/icons/icon.png" alt="iMobsters" className="w-7 h-7 rounded" />
            <div className="text-xs">
              <span className="font-bold text-white">{game.playerName}</span>{' '}
              <span className="text-zinc-400">&bull; Lv {game.resources.level}</span>{' '}
              <span className="text-zinc-500">&bull; {getSyndicateRank(game.resources.level)}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setViewMode(isDesktopLayout ? 'mobile' : 'desktop')}
              className="flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs font-semibold hover:border-red-500 cursor-pointer"
            >
              {isDesktopLayout ? (
                <>
                  <Smartphone className="w-3.5 h-3.5 text-amber-400" />
                  Mobile View
                </>
              ) : (
                <>
                  <Monitor className="w-3.5 h-3.5 text-sky-400" />
                  Desktop View
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMusicEnabled(!musicEnabled)}
              className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                musicEnabled
                  ? 'border-amber-600 bg-amber-950/40 text-amber-300'
                  : 'border-zinc-700 bg-zinc-900 text-zinc-400'
              }`}
            >
              <Music className="w-3.5 h-3.5" />
              {musicEnabled ? 'Music On' : 'Music Off'}
            </button>

            <button
              type="button"
              onClick={() => setAudioMuted(!audioMuted)}
              className="flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs font-semibold hover:border-red-500 cursor-pointer"
            >
              {audioMuted ? (
                <VolumeX className="w-3.5 h-3.5 text-red-400" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
              )}
              {audioMuted ? 'Muted' : 'SFX'}
            </button>
          </div>
        </div>
      )}

      {/* Offline Progress Banner (inline on Desktop Command Center only) */}
      {isDesktopLayout && offlineSummary && (
        <div className="w-full max-w-6xl mb-3 rounded-xl border border-emerald-700/70 bg-emerald-950/40 px-4 py-3 flex items-center justify-between gap-3">
          <div className="text-xs space-y-0.5">
            <div className="font-bold text-emerald-300">
              While You Were Away ({Math.floor(offlineSummary.elapsedMs / 60_000)}m elapsed)
            </div>
            <div className="text-zinc-200">
              Net Income: <span className="font-mono text-emerald-400">{offlineSummary.netCashDelta >= 0 ? '+' : '-'}${Math.abs(offlineSummary.netCashDelta).toLocaleString()}</span> ({offlineSummary.incomeTicks}h)
              &bull; Regen: +{offlineSummary.healthGained} HP, +{offlineSummary.energyGained} EN, +{offlineSummary.staminaGained} ST
              {offlineSummary.aiAttacksReceived > 0 && (
                <>
                  {' '}
                  &bull; <span className="text-red-400 font-semibold">{offlineSummary.aiAttacksReceived} AI ambush{offlineSummary.aiAttacksReceived > 1 ? 'es' : ''} (-${offlineSummary.aiCashLost.toLocaleString()})</span>
                </>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={dismissOfflineSummary}
            className="p-1 text-zinc-400 hover:text-white cursor-pointer"
            aria-label="Dismiss summary"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* DESKTOP COMMAND CENTER */}
      {isDesktopLayout ? (
        <div className="w-full max-w-6xl grid grid-cols-12 gap-4 items-start">
          {/* Left Sidebar */}
          <aside className="col-span-3 rounded-xl border border-zinc-800 bg-zinc-950/95 p-2.5 space-y-1">
            {navItems.map((item) => {
              const active = activeScreen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setScreen(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'crimson-btn text-white'
                      : 'text-zinc-300 hover:bg-zinc-900 hover:text-white'
                  }`}
                >
                  {item.iconSrc ? (
                    <img src={item.iconSrc} alt="" className="w-4 h-4 object-contain" />
                  ) : (
                    item.iconNode
                  )}
                  <span className="truncate">{item.label}</span>
                  {item.id === 'godfather' && game.resources.favorPoints > 0 && (
                    <span className="ml-auto px-1.5 py-0.5 rounded-full bg-amber-500 text-black text-[10px] font-bold">
                      {game.resources.favorPoints}
                    </span>
                  )}
                  {item.id === 'recruit' && game.mobInvites.length > 0 && (
                    <span className="ml-auto px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-bold">
                      {game.mobInvites.length}
                    </span>
                  )}
                </button>
              );
            })}
          </aside>

          {/* Center Main Pane */}
          <main className="col-span-6 rounded-xl border border-zinc-800 bg-zinc-950 overflow-hidden shadow-2xl">
            <TopHud />
            {lastFeedback && (
              <div className="px-3 py-2 bg-zinc-900 border-b border-zinc-800 flex items-center justify-between text-xs text-amber-300">
                <span>{lastFeedback}</span>
                <button type="button" onClick={clearFeedback} className="text-zinc-400 hover:text-white cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            <div
              className="min-h-[540px] bg-cover bg-top p-3.5"
              style={{
                backgroundImage: `linear-gradient(rgba(9,9,11,0.72), rgba(9,9,11,0.88)), url(${bgUrl})`,
              }}
            >
              {children}
            </div>
          </main>

          {/* Right Live Panel */}
          <aside className="col-span-3 space-y-3">
            <div className="rounded-xl border border-zinc-800 bg-zinc-950/95 p-3.5 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-300">
                <Building2 className="w-4 h-4 text-emerald-400" />
                Empire Cash Flow
              </div>
              <div className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-zinc-400">Vault (Bank)</span>
                  <span className="font-mono text-emerald-400">${game.resources.bank.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Hourly Gross</span>
                  <span className="font-mono text-zinc-200">+${cashFlow.grossIncome.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Hourly Upkeep</span>
                  <span className="font-mono text-red-400">-${cashFlow.upkeep.toLocaleString()}</span>
                </div>
                <div className="flex justify-between border-t border-zinc-800 pt-1 font-bold">
                  <span className="text-zinc-200">Net / Hour</span>
                  <span
                    className={`font-mono ${
                      cashFlow.netIncome < 0 ? 'text-red-400' : 'text-emerald-400'
                    }`}
                  >
                    {cashFlow.netIncome < 0 ? '-' : ''}$
                    {Math.abs(cashFlow.netIncome).toLocaleString()}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void depositBank(game.resources.cash)}
                  className="charcoal-btn rounded-lg py-1.5 px-2 text-xs font-semibold text-zinc-100 cursor-pointer"
                >
                  Bank All
                </button>
                <button
                  type="button"
                  onClick={() => void healAtHospital()}
                  className="charcoal-btn rounded-lg py-1.5 px-2 text-xs font-semibold text-zinc-100 cursor-pointer"
                >
                  Quick Heal
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-950/95 p-3.5 space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                News Feed
              </div>
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {newsFeed.length === 0 ? (
                  <p className="text-xs text-zinc-500">No underworld activity yet.</p>
                ) : (
                  newsFeed.slice(0, 12).map((item, idx) => (
                    <div
                      key={item.id ?? `${item.timestamp}-${idx}`}
                      className="rounded-lg border border-zinc-800/80 bg-zinc-900/70 p-2 text-xs text-zinc-300"
                    >
                      <div>{item.message}</div>
                      <div className="text-[10px] text-zinc-500 mt-0.5">
                        {new Date(item.timestamp).toLocaleTimeString()}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </aside>
        </div>
      ) : (
        /* NATIVE MOBILE PWA / 375PX MOBILE SHELL */
        <div
          className={
            isNativeMobile
              ? 'relative w-full h-full bg-black flex flex-col overflow-hidden'
              : 'relative w-[375px] max-w-full rounded-2xl border-4 border-zinc-800 bg-black overflow-hidden shadow-2xl flex flex-col'
          }
        >
          {/* Floating Toasts Overlay */}
          {(offlineSummary || lastFeedback) && (
            <div className="pointer-events-none absolute top-[max(0.5rem,env(safe-area-inset-top))] inset-x-2 z-50 flex flex-col gap-2">
              {offlineSummary && (
                <div className="pointer-events-auto rounded-xl border border-emerald-500/70 bg-zinc-950/92 backdrop-blur-md shadow-2xl px-3 py-2.5 flex items-start justify-between gap-2.5 text-xs">
                  <div className="space-y-0.5 min-w-0">
                    <div className="font-bold text-emerald-300">
                      While You Were Away ({Math.floor(offlineSummary.elapsedMs / 60_000)}m)
                    </div>
                    <div className="text-zinc-200 leading-snug">
                      Net:{' '}
                      <span className="font-mono text-emerald-400">
                        {offlineSummary.netCashDelta >= 0 ? '+' : '-'}$
                        {Math.abs(offlineSummary.netCashDelta).toLocaleString()}
                      </span>{' '}
                      ({offlineSummary.incomeTicks}h) &bull; +{offlineSummary.healthGained} HP, +
                      {offlineSummary.energyGained} EN, +{offlineSummary.staminaGained} ST
                      {offlineSummary.aiAttacksReceived > 0 && (
                        <>
                          {' '}
                          &bull;{' '}
                          <span className="text-red-400 font-semibold">
                            {offlineSummary.aiAttacksReceived} ambush
                            {offlineSummary.aiAttacksReceived > 1 ? 'es' : ''} (-$
                            {offlineSummary.aiCashLost.toLocaleString()})
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={dismissOfflineSummary}
                    className="p-0.5 text-zinc-400 hover:text-white shrink-0 cursor-pointer"
                    aria-label="Dismiss summary"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              {lastFeedback && (
                <div className="pointer-events-auto rounded-xl border border-amber-500/70 bg-zinc-950/92 backdrop-blur-md shadow-2xl px-3 py-2.5 flex items-start justify-between gap-2.5 text-xs text-amber-200">
                  <span className="leading-snug">{lastFeedback}</span>
                  <button
                    type="button"
                    onClick={clearFeedback}
                    className="p-0.5 text-zinc-400 hover:text-white shrink-0 cursor-pointer"
                    aria-label="Dismiss notification"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}

          {isNativeMobile ? (
            <div className="pt-[env(safe-area-inset-top)] bg-black">
              <TopHud />
            </div>
          ) : (
            <TopHud />
          )}

          <main
            className={`overflow-y-auto bg-cover bg-top p-2.5 flex-1 ${
              isNativeMobile ? '' : 'min-h-[480px] max-h-[640px]'
            }`}
            style={{
              backgroundImage: `linear-gradient(rgba(9,9,11,0.68), rgba(9,9,11,0.86)), url(${bgUrl})`,
            }}
          >
            {children}
          </main>
          <nav
            className={`border-t border-zinc-800 bg-gradient-to-b from-zinc-900 to-black grid grid-cols-5 py-1 ${
              isNativeMobile ? 'pb-[max(0.25rem,env(safe-area-inset-bottom))]' : ''
            }`}
          >
            {BOTTOM_TABS.map((tab) => {
              const selected = activeScreen === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setScreen(tab.id)}
                  className={`relative flex flex-col items-center gap-0.5 py-1 cursor-pointer ${
                    selected ? 'text-white font-semibold' : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <img
                    src={selected ? tab.selectedIcon : tab.icon}
                    alt={tab.label}
                    className="w-6 h-6 object-contain"
                  />
                  {tab.id === 'recruit' && game.mobInvites.length > 0 && (
                    <span className="absolute top-0.5 right-3 px-1 min-w-[16px] h-4 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
                      {game.mobInvites.length}
                    </span>
                  )}
                  <span className="text-[11px] leading-none">{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      )}
    </div>
  );
}
