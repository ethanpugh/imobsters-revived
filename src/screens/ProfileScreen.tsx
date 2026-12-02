import { useMemo, useState } from 'react';
import {
  AchievementBadgeSvg,
  LootArtSvg,
} from '../components/art/NoirArt';
import {
  ACHIEVEMENT_CATALOG,
  CLASS_CONFIG,
  EQUIPMENT_CATALOG,
  LOOT_CATALOG,
  REAL_ESTATE_CATALOG,
} from '../engine/catalog';
import { calculateHourlyCashFlow, xpForLevel } from '../engine/formulas';
import {
  calculateLootCombatBonuses,
  getSyndicateRank,
  type SkillStat,
} from '../engine/progression';
import { useGameStore } from '../store/gameStore';

type ProfileTab = 'info' | 'skills' | 'loot' | 'comments';

export function ProfileScreen() {
  const { game, spendSkillPoint } = useGameStore();
  const [tab, setTab] = useState<ProfileTab>('info');

  const res = game.resources;
  const classMeta = CLASS_CONFIG[game.characterClass];
  const cashFlow = useMemo(
    () =>
      calculateHourlyCashFlow(
        game.realEstateOwned,
        REAL_ESTATE_CATALOG,
        game.equipmentOwned,
        EQUIPMENT_CATALOG,
        game.characterClass
      ),
    [game.realEstateOwned, game.equipmentOwned, game.characterClass]
  );
  const lootBonuses = useMemo(
    () => calculateLootCombatBonuses(game.lootOwned),
    [game.lootOwned]
  );
  const expRemaining = Math.max(0, xpForLevel(res.level) - res.xp);

  const ownedEquipmentItems = useMemo(
    () => EQUIPMENT_CATALOG.filter((e) => (game.equipmentOwned[e.id] ?? 0) > 0),
    [game.equipmentOwned]
  );
  const ownedRealEstate = useMemo(
    () => REAL_ESTATE_CATALOG.filter((p) => (game.realEstateOwned[p.id] ?? 0) > 0),
    [game.realEstateOwned]
  );
  const ownedLoot = useMemo(
    () => LOOT_CATALOG.filter((l) => (game.lootOwned[l.id] ?? 0) > 0),
    [game.lootOwned]
  );

  return (
    <div className="space-y-3">
      {/* Sub-tabs matching video.mp4 */}
      <div className="grid grid-cols-4 gap-1.5 rounded-xl border border-zinc-800 bg-black/85 p-1.5">
        {(
          [
            ['info', 'Info'],
            ['skills', `Skills${res.skillPoints > 0 ? ` (${res.skillPoints})` : ''}`],
            ['loot', 'Loot'],
            ['comments', 'Comments'],
          ] as Array<[ProfileTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              tab === id ? 'crimson-btn text-white' : 'charcoal-btn text-zinc-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'info' && (
        <div className="space-y-3">
          {/* Header & Stats */}
          <div className="rounded-xl border border-zinc-700 bg-black/85 p-3.5 space-y-3">
            <div>
              <div className="text-base font-bold text-white">{game.playerName}</div>
              <div className="text-xs text-zinc-400">
                Level {res.level} {classMeta.name} &bull;{' '}
                <span className="text-zinc-200 font-semibold">{getSyndicateRank(res.level)}</span>
              </div>
              <div className="text-xs text-amber-300 mt-0.5">
                Exp to Next Level: <strong className="font-mono">{expRemaining}</strong>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs border-t border-zinc-800 pt-2">
              <div className="flex justify-between">
                <span className="text-zinc-400">Missions</span>
                <span className="font-mono text-white">{game.stats.missionsCompleted}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Fights Won</span>
                <span className="font-mono text-emerald-400">{game.stats.fightsWon}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Fights Lost</span>
                <span className="font-mono text-red-400">{game.stats.fightsLost}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Kills / Deaths</span>
                <span className="font-mono text-white">
                  {game.stats.kills} / {game.stats.deaths}
                </span>
              </div>
            </div>

            {/* Cash Flow */}
            <div className="border-t border-zinc-800 pt-2 space-y-1 text-xs">
              <div className="font-bold text-zinc-300">Cash Flow</div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Income</span>
                <span className="font-mono text-[#00ff44]">
                  +${cashFlow.grossIncome.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Upkeep</span>
                <span className="font-mono text-red-400">
                  -${cashFlow.upkeep.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between font-bold border-t border-zinc-800 pt-1">
                <span className="text-white">Net Income</span>
                <span
                  className={`font-mono ${
                    cashFlow.netIncome < 0 ? 'text-red-400' : 'text-[#00ff44]'
                  }`}
                >
                  {cashFlow.netIncome < 0 ? '-' : ''}$
                  {Math.abs(cashFlow.netIncome).toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          {/* 6 Achievements */}
          <div className="rounded-xl border border-zinc-700 bg-black/85 p-3.5 space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-zinc-300">
              Achievements
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {ACHIEVEMENT_CATALOG.map((ach) => {
                const tier = game.achievements[ach.id] ?? 0;
                return (
                  <div
                    key={ach.id}
                    title={ach.description}
                    className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-2 flex flex-col items-center text-center gap-1"
                  >
                    <div className="relative">
                      <AchievementBadgeSvg id={ach.id} tier={tier} className="w-14 h-14" />
                      {tier > 0 && (
                        <span className="absolute -top-1 -right-1 px-1.5 rounded-full bg-amber-500 text-black text-[10px] font-bold">
                          {tier}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-semibold text-zinc-200">{ach.name}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Inventory Showcase */}
          <div className="rounded-xl border border-zinc-700 bg-black/85 p-3.5 space-y-2 text-xs">
            <div className="font-bold uppercase tracking-wider text-zinc-300">
              Empire Showcase
            </div>
            <div className="text-zinc-400">
              Equipment ({ownedEquipmentItems.length} types) &bull; Real Estate ({ownedRealEstate.length} types) &bull; Loot ({ownedLoot.length} types)
            </div>
            {ownedRealEstate.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {ownedRealEstate.map((p) => (
                  <span
                    key={p.id}
                    className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-700 text-zinc-200"
                  >
                    {p.name} &times;{game.realEstateOwned[p.id]}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'skills' && (
        <div className="rounded-xl border border-zinc-700 bg-black/85 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">Skill Points</h3>
            <span className="px-2.5 py-0.5 rounded-full bg-amber-500 text-black text-xs font-bold">
              {res.skillPoints} Available
            </span>
          </div>

          {(
            [
              { stat: 'attack' as SkillStat, label: 'Attack', value: game.skills.attack, cost: 1, gain: '+1 Atk' },
              { stat: 'defense' as SkillStat, label: 'Defense', value: game.skills.defense, cost: 1, gain: '+1 Def' },
              { stat: 'health' as SkillStat, label: 'Max Health', value: res.maxHealth, cost: 1, gain: '+10 HP' },
              { stat: 'energy' as SkillStat, label: 'Max Energy', value: res.maxEnergy, cost: 1, gain: '+1 EN' },
              { stat: 'stamina' as SkillStat, label: 'Max Stamina', value: res.maxStamina, cost: 2, gain: '+1 ST' },
            ]
          ).map((row) => {
            const canSpend = res.skillPoints >= row.cost;
            return (
              <div
                key={row.stat}
                className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900/70 px-3 py-2.5 text-xs"
              >
                <div>
                  <div className="font-bold text-white">
                    {row.label}: <span className="font-mono text-amber-300">{row.value}</span>
                  </div>
                  <div className="text-[11px] text-zinc-400">
                    {row.gain} ({row.cost} SP)
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!canSpend}
                  onClick={() => void spendSkillPoint(row.stat)}
                  className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                    canSpend ? 'crimson-btn text-white' : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                  }`}
                >
                  Upgrade
                </button>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'loot' && (
        <div className="rounded-xl border border-zinc-700 bg-black/85 p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-white">Loot Collection</span>
            <span className="text-zinc-300">
              Bonus: <strong className="text-red-400">+{lootBonuses.attack} Atk</strong> /{' '}
              <strong className="text-sky-400">+{lootBonuses.defense} Def</strong>
            </span>
          </div>

          {ownedLoot.length === 0 ? (
            <p className="text-xs text-zinc-400">
              No loot collected yet. Complete Missions or open Hijacked Shipments at the Godfather!
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              {ownedLoot.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-2.5 flex items-center gap-2.5"
                >
                  <LootArtSvg lootId={item.id} rarity={item.rarity} className="w-11 h-11 shrink-0" />
                  <div className="min-w-0 text-xs">
                    <div className="font-bold text-white truncate">{item.name}</div>
                    <div className="text-[11px] text-zinc-400 capitalize">
                      {item.rarity} &bull; &times;{game.lootOwned[item.id]}
                    </div>
                    <div className="text-[11px] text-zinc-300">
                      +{item.attackBonus}A / +{item.defenseBonus}D
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'comments' && (
        <div className="rounded-xl border border-zinc-700 bg-black/85 p-4 space-y-2">
          <div className="text-sm font-bold text-white">Mobster Wall Comments</div>
          {game.comments.length === 0 ? (
            <p className="text-xs text-zinc-400">
              No comments yet. Rival mobsters will leave taunts here after turf wars.
            </p>
          ) : (
            game.comments.map((c) => (
              <div key={c.id} className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-2.5 text-xs">
                <div className="font-bold text-red-400">{c.author}</div>
                <div className="text-zinc-200">{c.text}</div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
