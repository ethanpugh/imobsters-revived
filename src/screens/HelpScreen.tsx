import { HelpCircle } from 'lucide-react';
import { useGameStore } from '../store/gameStore';

const MANUAL_SECTIONS = [
  {
    title: '1. Character Classes & Skills',
    body: 'Tycoons earn +10% Real Estate income and regenerate Energy faster. Muscle gains extra starting Attack & Stamina. Operatives start with higher Defense and heal Health faster. Every level-up grants +5 Skill Points to upgrade Attack, Defense, Health (+10), Energy (+1), or Stamina (+1 for 2 SP).',
  },
  {
    title: '2. Real Estate & Equipment Upkeep',
    body: 'Real Estate generates hourly cash flow, scaling all the way to the Level 50 Professional Basketball Team. Weapons, Protection, and Vehicles boost combat power, but only up to your Mob Size per category are brought into battle—and most gear deducts hourly Upkeep from your gross income.',
  },
  {
    title: '3. Bank (10% Fee) & Hospital (20 HP Floor)',
    body: 'Cash on hand can be stolen by rival AI mobsters. Deposit excess money into the Bank (10% laundering fee) to keep it safe. You cannot fight or be attacked while at or below 20 Health—visit the Hospital to heal immediately.',
  },
  {
    title: '4. Missions, Mastery & Rare Loot',
    body: 'Jobs spend Energy for Cash, XP, and rare Loot drops. Repeating a mission unlocks up to 3 Mastery Stars, granting +1 Skill Point and +2 Favor Points per star.',
  },
  {
    title: '5. Offline PvE Rivals & Hitlist',
    body: 'Procedural AI mobsters continuously populate the city with distinct personalities. Attacking rivals builds Grudge—vengeful and aggressive rivals will retaliate or leave taunts on your Wall, and carrying lots of unbanked cash attracts opportunistic muggers. Claim Hitlist bounties by knocking targets to 0 HP.',
  },
  {
    title: '6. The Godfather (Offline Favor Points)',
    body: 'Earn Favor Points from leveling up, unlocking Achievement tiers, earning Mission Mastery stars, and claiming your Daily +5 FP bonus. Spend Favor Points on Hijacked Shipments (55% Common / 35% Uncommon / 10% Rare), instant Cash, full stat Refills, +1 Mob Member, or Renaming.',
  },
];

export function HelpScreen() {
  const setScreen = useGameStore((s) => s.setScreen);

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-zinc-700 bg-black/85 p-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-amber-400" />
          <div>
            <h2 className="text-base font-bold text-white">iMobsters: Revived &mdash; Field Manual</h2>
            <p className="text-xs text-zinc-400">Everything you need to rule the city offline.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setScreen('home')}
          className="charcoal-btn rounded-lg px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
        >
          Back
        </button>
      </div>

      <div className="space-y-2.5">
        {MANUAL_SECTIONS.map((sec) => (
          <div
            key={sec.title}
            className="rounded-xl border border-zinc-800 bg-black/85 p-3.5 space-y-1"
          >
            <h3 className="text-xs font-bold uppercase tracking-wider text-red-400">
              {sec.title}
            </h3>
            <p className="text-xs text-zinc-300 leading-relaxed">{sec.body}</p>
          </div>
        ))}

        <div className="rounded-xl border border-amber-800/60 bg-black/85 p-3.5 space-y-1">
          <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400">
            Copyright &amp; Non-Commercial Fan Project Notice
          </h3>
          <p className="text-xs text-zinc-300 leading-relaxed">
            <strong>iMobsters: Revived</strong> is an unofficial, non-commercial fan project created strictly for fun and game preservation. It is not affiliated with, endorsed by, or sponsored by Storm8, Inc. All <em>iMobsters</em> trademarks, branding, and original game artwork, audio, and video assets belong solely to <strong>Storm8, Inc.</strong>
          </p>
        </div>
      </div>
    </div>
  );
}
