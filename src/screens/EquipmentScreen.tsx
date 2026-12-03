import { useState } from 'react';
import { EquipmentArtSvg } from '../components/art/NoirArt';
import { EQUIPMENT_CATALOG } from '../engine/catalog';
import { calculateHourlyCashFlow } from '../engine/formulas';
import type { EquipmentCategory } from '../engine/types';
import { useGameStore } from '../store/gameStore';

type BulkChoice = 1 | 5 | 10 | 'max';

export function EquipmentScreen() {
  const {
    game,
    buyEquipment,
    sellEquipment,
    equipmentCategory: category,
    setEquipmentCategory: setCategory,
  } = useGameStore();
  const [bulk, setBulk] = useState<BulkChoice>(1);
  const [confirmSellId, setConfirmSellId] = useState<string | null>(null);

  const items = EQUIPMENT_CATALOG.filter((e) => e.category === category);
  const cashFlow = calculateHourlyCashFlow(
    {},
    [],
    game.equipmentOwned,
    EQUIPMENT_CATALOG,
    game.characterClass
  );

  return (
    <div className="space-y-3">
      {/* Category & Bulk Bar */}
      <div className="rounded-xl border border-zinc-800 bg-black/85 p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex gap-1.5">
            {(
              [
                ['weapon', 'Weapons'],
                ['protection', 'Protection'],
                ['vehicle', 'Vehicles'],
              ] as Array<[EquipmentCategory, string]>
            ).map(([cat, label]) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategory(cat);
                  setConfirmSellId(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  category === cat ? 'crimson-btn text-white' : 'charcoal-btn text-zinc-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex gap-1">
            {([1, 5, 10, 'max'] as BulkChoice[]).map((choice) => (
              <button
                key={String(choice)}
                type="button"
                onClick={() => {
                  setBulk(choice);
                  setConfirmSellId(null);
                }}
                className={`px-2 py-1 rounded text-xs font-bold uppercase cursor-pointer ${
                  bulk === choice ? 'crimson-btn text-white' : 'charcoal-btn text-zinc-300'
                }`}
              >
                {choice === 'max' ? 'Max' : `x${choice}`}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between text-[11px] text-zinc-400 border-t border-zinc-800 pt-2">
          <span>
            Active Combat Cap: <strong className="text-white">{game.mobSize}</strong> per category (Mob Size)
          </span>
          <span>
            Gear Upkeep:{' '}
            <strong className="font-mono text-red-400">
              -${cashFlow.upkeep.toLocaleString()}/hr
            </strong>
          </span>
        </div>
      </div>

      {/* Equipment List */}
      <div className="space-y-2.5">
        {items.map((item) => {
          const owned = game.equipmentOwned[item.id] ?? 0;
          const unlocked = game.resources.level >= item.unlockLevel;
          const maxQty = Math.min(100, Math.floor(game.resources.cash / item.cost));
          const displayQty = bulk === 'max' ? Math.max(1, maxQty) : bulk;
          const totalCost = displayQty * item.cost;
          const canBuy = unlocked && (bulk === 'max' ? maxQty > 0 : game.resources.cash >= totalCost);
          const sellQty = bulk === 'max' ? owned : Math.min(owned, bulk);
          const needsConfirm = sellQty > 1 && confirmSellId === item.id;

          return (
            <div
              key={item.id}
              className={`rounded-xl border p-3 bg-black/85 ${
                unlocked ? 'border-zinc-700/80' : 'border-zinc-800/60 opacity-65'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <EquipmentArtSvg
                    itemId={item.id}
                    category={item.category}
                    className="w-14 h-14 shrink-0"
                  />
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-sm font-bold text-white truncate">{item.name}</div>
                    <div className="text-xs text-zinc-300 flex flex-wrap gap-x-2.5">
                      <span>
                        Atk: <strong className="text-red-400">{item.attack}</strong>
                      </span>
                      <span>
                        Def: <strong className="text-sky-400">{item.defense}</strong>
                      </span>
                    </div>
                    <div className="text-[11px] text-zinc-400">
                      Upkeep: <span className="font-mono text-zinc-300">${item.upkeep.toLocaleString()}/hr</span>
                      {!unlocked && (
                        <span className="ml-2 text-red-400 font-semibold">
                          Unlocks Lv {item.unlockLevel}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="shrink-0 text-right space-y-1.5">
                  <div className="text-sm font-mono font-bold text-[#00ff44]">
                    ${totalCost.toLocaleString()}
                  </div>
                  <div className="text-xs text-zinc-200">
                    Owned: <strong className="font-mono">{owned}</strong>
                  </div>
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => void buyEquipment(item.id, bulk)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                        canBuy ? 'crimson-btn text-white' : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                      }`}
                    >
                      Buy {bulk === 'max' && maxQty > 0 ? `(${maxQty})` : bulk !== 1 ? `x${bulk}` : ''}
                    </button>
                    <button
                      type="button"
                      disabled={owned <= 0}
                      onClick={() => {
                        if (sellQty > 1 && confirmSellId !== item.id) {
                          setConfirmSellId(item.id);
                          return;
                        }
                        setConfirmSellId(null);
                        void sellEquipment(item.id, sellQty);
                      }}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                        owned <= 0
                          ? 'bg-zinc-900 border border-zinc-800 text-zinc-600 cursor-not-allowed'
                          : needsConfirm
                            ? 'bg-orange-700 hover:bg-orange-600 text-white border border-orange-400'
                            : 'charcoal-btn text-zinc-100'
                      }`}
                    >
                      {needsConfirm
                        ? `Confirm (${sellQty})?`
                        : bulk !== 1 && owned > 0
                          ? `Sell (${bulk === 'max' ? owned : `x${Math.min(bulk, owned)}`})`
                          : 'Sell'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
