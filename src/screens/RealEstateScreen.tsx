import { useState } from 'react';
import { RealEstateArtSvg } from '../components/art/NoirArt';
import { REAL_ESTATE_CATALOG } from '../engine/catalog';
import {
  calculateBulkPropertyCost,
  calculateMaxAffordableProperties,
  calculatePropertyRoiHours,
  calculatePropertySellRefund,
  calculatePropertyUnitCost,
} from '../engine/economy';
import { useGameStore } from '../store/gameStore';

type BulkChoice = 1 | 5 | 10 | 'max';

export function RealEstateScreen() {
  const { game, buyRealEstate, sellRealEstate } = useGameStore();
  const [bulk, setBulk] = useState<BulkChoice>(1);
  const [confirmSellId, setConfirmSellId] = useState<string | null>(null);

  return (
    <div className="space-y-3">
      {/* Header & Bulk Selector */}
      <div className="rounded-xl border border-zinc-800 bg-black/80 p-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-white">Real Estate</h2>
          <p className="text-[11px] text-zinc-400">
            Generate hourly cash flow. Tycoons earn +10% income.
          </p>
        </div>
        <div className="flex items-center gap-1">
          {([1, 5, 10, 'max'] as BulkChoice[]).map((choice) => (
            <button
              key={String(choice)}
              type="button"
              onClick={() => {
                setBulk(choice);
                setConfirmSellId(null);
              }}
              className={`px-2.5 py-1 rounded text-xs font-bold uppercase cursor-pointer ${
                bulk === choice
                  ? 'crimson-btn text-white'
                  : 'charcoal-btn text-zinc-300'
              }`}
            >
              {choice === 'max' ? 'Max' : `x${choice}`}
            </button>
          ))}
        </div>
      </div>

      {/* Property Cards matching 2.jpg */}
      <div className="space-y-2.5">
        {REAL_ESTATE_CATALOG.map((prop) => {
          const owned = game.realEstateOwned[prop.id] ?? 0;
          const unlocked = game.resources.level >= prop.unlockLevel;
          const unitCost = calculatePropertyUnitCost(prop.cost, owned);
          const effectiveIncome =
            game.characterClass === 'tycoon' ? Math.floor(prop.income * 1.1) : prop.income;
          const roiHours = calculatePropertyRoiHours(unitCost, prop.income, game.characterClass);

          const maxRes = calculateMaxAffordableProperties(game.resources.cash, prop.cost, owned);
          const displayQty = bulk === 'max' ? Math.max(1, maxRes.qty) : bulk;
          const buyCost =
            bulk === 'max' && maxRes.qty > 0
              ? maxRes.totalCost
              : calculateBulkPropertyCost(prop.cost, owned, displayQty);
          const canBuy = unlocked && (bulk === 'max' ? maxRes.qty > 0 : game.resources.cash >= buyCost);
          const sellQty = bulk === 'max' ? owned : Math.min(owned, bulk);
          const sellPreview = calculatePropertySellRefund(prop.cost, owned, sellQty);
          const needsConfirm = sellQty > 1 && confirmSellId === prop.id;

          return (
            <div
              key={prop.id}
              className={`rounded-xl border p-3 bg-black/80 ${
                unlocked ? 'border-zinc-700/80' : 'border-zinc-800/60 opacity-65'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <RealEstateArtSvg propertyId={prop.id} className="w-32 h-18 rounded border border-zinc-600" />
                  <div className="text-sm font-bold text-white truncate">{prop.name}</div>
                  <div className="text-xs text-zinc-300">
                    Income:{' '}
                    <span className="font-mono font-bold text-[#00ff44]">
                      ${effectiveIncome.toLocaleString()}
                    </span>
                    /hr
                  </div>
                  <div className="text-[11px] text-zinc-400">
                    ROI: <span className="font-mono text-amber-300">{roiHours.toFixed(1)}h</span>
                    {!unlocked && (
                      <span className="ml-2 text-red-400 font-semibold">
                        Unlocks Lv {prop.unlockLevel}
                      </span>
                    )}
                  </div>
                </div>

                <div className="shrink-0 text-right space-y-2">
                  <div className="text-sm font-mono font-bold text-[#00ff44]">
                    ${buyCost.toLocaleString()}
                  </div>
                  <div className="text-xs font-semibold text-zinc-200">
                    Owned: <span className="font-mono">{owned}</span>
                  </div>
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => void buyRealEstate(prop.id, bulk)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-bold text-white cursor-pointer ${
                        canBuy ? 'crimson-btn' : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                      }`}
                    >
                      Buy {bulk === 'max' && maxRes.qty > 0 ? `(${maxRes.qty})` : bulk !== 1 ? `x${bulk}` : ''}
                    </button>
                    <button
                      type="button"
                      disabled={owned <= 0}
                      onClick={() => {
                        if (sellQty > 1 && confirmSellId !== prop.id) {
                          setConfirmSellId(prop.id);
                          return;
                        }
                        setConfirmSellId(null);
                        void sellRealEstate(prop.id, sellQty);
                      }}
                      title={
                        owned > 0
                          ? `Sell for $${sellPreview.refund.toLocaleString()}`
                          : 'None owned'
                      }
                      className={`px-3 py-2 rounded-lg text-xs font-bold cursor-pointer ${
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
