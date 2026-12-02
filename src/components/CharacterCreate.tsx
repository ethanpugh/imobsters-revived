import { useState } from 'react';
import { CLASS_CONFIG } from '../engine/catalog';
import type { CharacterClass } from '../engine/types';
import { useGameStore } from '../store/gameStore';
import { ClassPortraitSvg } from './art/NoirArt';

const CLASSES: CharacterClass[] = ['tycoon', 'muscle', 'operative'];

export function CharacterCreate() {
  const completeOnboarding = useGameStore((s) => s.completeOnboarding);
  const [name, setName] = useState('Don Vito');
  const [selectedClass, setSelectedClass] = useState<CharacterClass>('tycoon');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void completeOnboarding(name, selectedClass);
  };

  return (
    <div
      className="min-h-screen bg-[#0b0b0d] text-zinc-100 flex items-center justify-center p-4 bg-cover bg-center"
      style={{
        backgroundImage:
          'linear-gradient(rgba(8,8,10,0.82), rgba(8,8,10,0.94)), url(/assets/bg/bg_landing.jpg)',
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-2xl rounded-2xl border border-zinc-800 bg-zinc-950/95 p-5 sm:p-6 space-y-5 shadow-2xl"
      >
        <div className="flex items-center gap-3 border-b border-zinc-800 pb-4">
          <img src="/assets/icons/icon.png" alt="iMobsters" className="w-11 h-11 rounded-lg" />
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-white">Create Your Mobster</h1>
            <p className="text-xs text-zinc-400">
              Choose your underworld specialty and stake your claim in the city.
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="mobster-name" className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
            Mobster Name
          </label>
          <input
            id="mobster-name"
            type="text"
            maxLength={24}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter your alias..."
            className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-red-500 focus:outline-none"
          />
        </div>

        <div className="space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-zinc-300">
            Select Class
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {CLASSES.map((cid) => {
              const meta = CLASS_CONFIG[cid];
              const active = selectedClass === cid;
              return (
                <button
                  key={cid}
                  type="button"
                  onClick={() => setSelectedClass(cid)}
                  className={`text-left rounded-xl border p-3 space-y-2.5 transition cursor-pointer ${
                    active
                      ? 'border-red-500 bg-red-950/30 shadow-lg'
                      : 'border-zinc-800 bg-zinc-900/70 hover:border-zinc-600'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <ClassPortraitSvg characterClass={cid} className="w-14 h-14 shrink-0" />
                    <div>
                      <div className="text-sm font-bold text-white">{meta.name}</div>
                      <div className="text-[11px] text-zinc-400 leading-snug">{meta.tagline}</div>
                    </div>
                  </div>
                  <ul className="space-y-1 text-xs text-zinc-300 border-t border-zinc-800 pt-2">
                    {meta.bonuses.map((b) => (
                      <li key={b} className="flex items-start gap-1.5">
                        <span className="text-amber-400 font-bold">&bull;</span>
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          className="crimson-btn w-full rounded-xl py-3 text-sm font-bold text-white tracking-wide cursor-pointer"
        >
          Start Your Empire
        </button>
      </form>
    </div>
  );
}
