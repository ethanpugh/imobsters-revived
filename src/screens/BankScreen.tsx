import { useState } from 'react';
import { Landmark } from 'lucide-react';
import { calculateBankDeposit } from '../engine/formulas';
import { useGameStore } from '../store/gameStore';

export function BankScreen() {
  const { game, depositBank, withdrawBank } = useGameStore();
  const [depositInput, setDepositInput] = useState('');
  const [withdrawInput, setWithdrawInput] = useState('');

  const parsedDeposit = Math.max(0, Math.floor(Number(depositInput) || 0));
  const parsedWithdraw = Math.max(0, Math.floor(Number(withdrawInput) || 0));
  const canDeposit = parsedDeposit >= 2 && game.resources.cash >= 2;
  const canWithdraw = parsedWithdraw > 0 && game.resources.bank > 0;
  const depositPreview = calculateBankDeposit(Math.min(parsedDeposit, game.resources.cash));

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-zinc-700 bg-black/85 p-4 space-y-2">
        <div className="flex items-center gap-2">
          <Landmark className="w-5 h-5 text-emerald-400" />
          <h2 className="text-base font-bold text-white">Mobster Vault &amp; Bank</h2>
        </div>
        <p className="text-xs text-zinc-400">
          Store cash in the Bank to protect it from rival AI muggings. A 10% laundering fee applies to every deposit.
        </p>

        <div className="grid grid-cols-2 gap-3 pt-2">
          <div className="rounded-lg border border-zinc-800 bg-zinc-900/80 p-3">
            <div className="text-[11px] text-zinc-400">Cash on Hand</div>
            <div className="text-base font-mono font-bold text-[#00ff44]">
              ${game.resources.cash.toLocaleString()}
            </div>
          </div>
          <div className="rounded-lg border border-zinc-800 bg-zinc-900/80 p-3">
            <div className="text-[11px] text-zinc-400">Protected Vault</div>
            <div className="text-base font-mono font-bold text-emerald-300">
              ${game.resources.bank.toLocaleString()}
            </div>
          </div>
        </div>
      </div>

      {/* Deposit */}
      <div className="rounded-xl border border-zinc-700 bg-black/85 p-4 space-y-3">
        <div className="text-sm font-bold text-white">Deposit Cash (10% Fee)</div>
        <div className="flex gap-2">
          <input
            type="number"
            min={0}
            value={depositInput}
            onChange={(e) => setDepositInput(e.target.value)}
            placeholder="Amount to deposit..."
            className="flex-1 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
          />
          <button
            type="button"
            disabled={!canDeposit}
            onClick={() => {
              void depositBank(parsedDeposit);
              setDepositInput('');
            }}
            className={`rounded-lg px-4 py-2 text-xs font-bold cursor-pointer ${
              canDeposit ? 'crimson-btn text-white' : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
            }`}
          >
            Deposit
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {[0.25, 0.5, 1].map((pct) => {
            const amt = Math.floor(game.resources.cash * pct);
            return (
              <button
                key={pct}
                type="button"
                onClick={() => setDepositInput(String(amt))}
                className="charcoal-btn rounded px-2.5 py-1 text-xs font-semibold text-zinc-200 cursor-pointer"
              >
                {pct * 100}%
              </button>
            );
          })}
        </div>

        {parsedDeposit > 0 && (
          <div className="text-xs text-zinc-300">
            Vault receives{' '}
            <span className="font-mono text-emerald-400">
              ${depositPreview.deposited.toLocaleString()}
            </span>{' '}
            (Fee: <span className="font-mono text-red-400">${depositPreview.fee.toLocaleString()}</span>)
          </div>
        )}
      </div>

      {/* Withdraw */}
      <div className="rounded-xl border border-zinc-700 bg-black/85 p-4 space-y-3">
        <div className="text-sm font-bold text-white">Withdraw Cash (No Fee)</div>
        <div className="flex gap-2">
          <input
            type="number"
            min={0}
            value={withdrawInput}
            onChange={(e) => setWithdrawInput(e.target.value)}
            placeholder="Amount to withdraw..."
            className="flex-1 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
          />
          <button
            type="button"
            disabled={!canWithdraw}
            onClick={() => {
              void withdrawBank(parsedWithdraw);
              setWithdrawInput('');
            }}
            className={`rounded-lg px-4 py-2 text-xs font-bold cursor-pointer ${
              canWithdraw ? 'charcoal-btn text-white' : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
            }`}
          >
            Withdraw
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {[0.25, 0.5, 1].map((pct) => {
            const amt = Math.floor(game.resources.bank * pct);
            return (
              <button
                key={pct}
                type="button"
                onClick={() => setWithdrawInput(String(amt))}
                className="charcoal-btn rounded px-2.5 py-1 text-xs font-semibold text-zinc-200 cursor-pointer"
              >
                {pct * 100}%
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
