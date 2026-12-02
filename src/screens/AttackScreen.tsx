import { useMemo, useState } from 'react';
import { Crosshair, Flame, Shield, Swords } from 'lucide-react';
import { EquipmentArtSvg } from '../components/art/NoirArt';
import { CLASS_CONFIG, EQUIPMENT_BY_ID } from '../engine/catalog';
import { getRivalsNearLevel } from '../engine/rivals';
import type { RivalPersonality } from '../engine/types';
import { useGameStore } from '../store/gameStore';

type AttackTab = 'rivals' | 'hitlist' | 'logs';

const PERSONALITY_LABEL: Record<RivalPersonality, { label: string; color: string }> = {
  passive_tycoon: { label: 'Tycoon', color: 'text-emerald-300 border-emerald-800/70' },
  aggressive_muscle: { label: 'Aggressive', color: 'text-red-300 border-red-800/70' },
  vengeful_operative: { label: 'Vengeful', color: 'text-amber-300 border-amber-800/70' },
  bounty_hunter: { label: 'Hunter', color: 'text-sky-300 border-sky-800/70' },
};

export function AttackScreen() {
  const {
    game,
    lastBattleReport,
    battleLogs,
    attackRival,
    bountyRival,
    leaveCommentOnWall,
    simulateRivalEvent,
  } = useGameStore();

  const [tab, setTab] = useState<AttackTab>('rivals');
  const [bountyTargetId, setBountyTargetId] = useState<string | null>(null);
  const [bountyAmount, setBountyAmount] = useState('10000');
  const [commentOpen, setCommentOpen] = useState(false);
  const [commentText, setCommentText] = useState('');

  const rivals = useMemo(
    () => getRivalsNearLevel(game.rivals, game.resources.level, game.myMobIds, 14),
    [game.rivals, game.resources.level, game.myMobIds]
  );

  const reportTarget = lastBattleReport
    ? game.rivals.find((r) => r.id === lastBattleReport.rivalId)
    : undefined;
  const canAttackAgain =
    Boolean(reportTarget && reportTarget.health > 0) &&
    Boolean(lastBattleReport && !game.myMobIds.includes(lastBattleReport.rivalId));

  const getCategory = (itemId: string) =>
    EQUIPMENT_BY_ID.get(itemId)?.category ?? 'weapon';

  return (
    <div className="space-y-3">
      {/* Battle Report Box matching 3.jpg */}
      {lastBattleReport && (
        <div className="rounded-xl border border-zinc-700 bg-black/90 p-3.5 space-y-2.5">
          <div
            className={`text-base font-bold ${
              lastBattleReport.won ? 'text-[#00ff44]' : 'text-red-500'
            }`}
          >
            {lastBattleReport.won ? 'Eccellente!' : 'Ambush / Defeat!'}
          </div>

          <p className="text-xs leading-relaxed text-zinc-200">
            <strong className={lastBattleReport.won ? 'text-[#00ff44]' : 'text-red-400'}>
              {lastBattleReport.playerInitiated
                ? lastBattleReport.won
                  ? 'You won the fight,'
                  : 'You lost the fight,'
                : lastBattleReport.won
                  ? `You repelled ${lastBattleReport.attackerName},`
                  : `${lastBattleReport.attackerName} ambushed you,`}
            </strong>{' '}
            taking <strong>{lastBattleReport.damageTaken}</strong> damage while dealing{' '}
            <strong>{lastBattleReport.damageDealt}</strong> damage
            {lastBattleReport.playerInitiated ? ` to ${lastBattleReport.defenderName}` : ''}.{' '}
            {!lastBattleReport.playerInitiated && lastBattleReport.won ? (
              <>You defended your cash.</>
            ) : (
              <>
                {lastBattleReport.won && lastBattleReport.cashDelta >= 0 ? (
                  <>
                    You took{' '}
                    <strong className="font-mono text-[#00ff44]">
                      ${lastBattleReport.cashDelta.toLocaleString()}
                    </strong>
                  </>
                ) : (
                  <>
                    You lost{' '}
                    <strong className="font-mono text-red-400">
                      ${Math.abs(lastBattleReport.cashDelta).toLocaleString()}
                    </strong>
                  </>
                )}{' '}
                and gained <strong className="text-sky-300">{lastBattleReport.xpGained} XP</strong>.
              </>
            )}
            {lastBattleReport.killedDefender && (
              <span className="ml-1 font-bold text-amber-400">Target hospitalized!</span>
            )}
          </p>

          {/* Items Used Breakdown */}
          {lastBattleReport.playerItemsUsed.length > 0 && (
            <div className="space-y-1">
              <div className="text-[11px] font-bold text-zinc-300">
                Your mob of {game.mobSize} used:
              </div>
              <div className="flex flex-wrap gap-2">
                {lastBattleReport.playerItemsUsed.slice(0, 4).map((item) => (
                  <div key={item.itemId} className="text-center">
                    <EquipmentArtSvg
                      itemId={item.itemId}
                      category={getCategory(item.itemId)}
                      className="w-11 h-11"
                    />
                    <div className="text-[10px] font-bold text-zinc-200">x{item.count}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {lastBattleReport.rivalItemsUsed.length > 0 && (
            <div className="space-y-1">
              <div className="text-[11px] font-bold text-zinc-300">
                <span className="text-red-400">
                  {lastBattleReport.playerInitiated
                    ? lastBattleReport.defenderName
                    : lastBattleReport.attackerName}
                </span>
                &apos;s mob used:
              </div>
              <div className="flex flex-wrap gap-2">
                {lastBattleReport.rivalItemsUsed.slice(0, 4).map((item) => (
                  <div key={item.itemId} className="text-center">
                    <EquipmentArtSvg
                      itemId={item.itemId}
                      category={getCategory(item.itemId)}
                      className="w-11 h-11"
                    />
                    <div className="text-[10px] font-bold text-zinc-200">x{item.count}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => setCommentOpen(!commentOpen)}
              className="charcoal-btn rounded-lg py-1.5 text-xs font-bold text-zinc-100 cursor-pointer"
            >
              Leave Comment
            </button>
            <button
              type="button"
              disabled={!canAttackAgain}
              onClick={() => void attackRival(lastBattleReport.rivalId)}
              className={`rounded-lg py-1.5 text-xs font-bold cursor-pointer ${
                canAttackAgain
                  ? 'charcoal-btn text-white'
                  : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
              }`}
            >
              {reportTarget && reportTarget.health <= 0 ? 'Hospitalized' : 'Attack Again'}
            </button>
          </div>

          {commentOpen && (
            <div className="flex gap-2 pt-1">
              <input
                type="text"
                maxLength={140}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a taunt for your wall..."
                className="flex-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs text-white focus:border-red-500 focus:outline-none"
              />
              <button
                type="button"
                disabled={!commentText.trim()}
                onClick={() => {
                  void leaveCommentOnWall(game.playerName, commentText);
                  setCommentText('');
                  setCommentOpen(false);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  commentText.trim()
                    ? 'crimson-btn text-white'
                    : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                }`}
              >
                Post
              </button>
            </div>
          )}
        </div>
      )}

      {/* Segmented Switcher matching 3.jpg */}
      <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-zinc-800 bg-black/85 p-1.5">
        <button
          type="button"
          onClick={() => setTab('rivals')}
          className={`py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
            tab === 'rivals' ? 'crimson-btn text-white' : 'charcoal-btn text-zinc-300'
          }`}
        >
          Attack Rival Mob
        </button>
        <button
          type="button"
          onClick={() => setTab('hitlist')}
          className={`py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
            tab === 'hitlist' ? 'crimson-btn text-white' : 'charcoal-btn text-zinc-300'
          }`}
        >
          Hitlist ({game.hitlist.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('logs')}
          className={`py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
            tab === 'logs' ? 'crimson-btn text-white' : 'charcoal-btn text-zinc-300'
          }`}
        >
          Battle Log
        </button>
      </div>

      {/* Rival Mobsters List */}
      {tab === 'rivals' && (
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1 text-[11px] text-zinc-400">
            <span>Rivals near Lv {game.resources.level}</span>
            <button
              type="button"
              onClick={() => void simulateRivalEvent()}
              className="text-amber-400 hover:underline font-semibold cursor-pointer"
            >
              Patrol Streets (Trigger AI Check)
            </button>
          </div>

          {rivals.map((rival) => {
            const pBadge = PERSONALITY_LABEL[rival.personality];
            const hpPct = Math.floor((rival.health / Math.max(1, rival.maxHealth)) * 100);
            const showBountyForm = bountyTargetId === rival.id;

            return (
              <div
                key={rival.id}
                className="rounded-xl border border-zinc-700/80 bg-black/85 p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-red-400 truncate">
                        {rival.name}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold ${pBadge.color}`}
                      >
                        {pBadge.label}
                      </span>
                      {rival.grudge >= 25 && (
                        <span
                          className="flex items-center gap-0.5 text-[10px] font-bold text-amber-400"
                          title="Provoked: likely to retaliate!"
                        >
                          <Flame className="w-3 h-3" /> Grudge
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-zinc-300">
                      Lv {rival.level} {CLASS_CONFIG[rival.characterClass].name} &bull; Mob Size:{' '}
                      <strong className="text-white">{rival.mobSize}</strong>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-24 h-1.5 rounded-full bg-zinc-900 border border-zinc-800 overflow-hidden">
                        <div
                          className="h-full bg-red-500"
                          style={{ width: `${hpPct}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-mono text-zinc-400">
                        {rival.health}/{rival.maxHealth} HP
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0 flex flex-col gap-1.5">
                    <button
                      type="button"
                      disabled={rival.health <= 0}
                      onClick={() => void attackRival(rival.id)}
                      className="crimson-btn flex items-center justify-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
                    >
                      <Swords className="w-3.5 h-3.5" />
                      {rival.health <= 0 ? 'Hospital' : 'Attack'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setBountyTargetId(showBountyForm ? null : rival.id)
                      }
                      className="charcoal-btn flex items-center justify-center gap-1 rounded-lg px-3 py-1 text-[11px] font-semibold text-zinc-200 cursor-pointer"
                    >
                      <Crosshair className="w-3 h-3 text-amber-400" />
                      Hitlist
                    </button>
                  </div>
                </div>

                {showBountyForm && (
                  <div className="flex items-center gap-2 pt-2 border-t border-zinc-800">
                    <input
                      type="number"
                      min={10000}
                      step={5000}
                      value={bountyAmount}
                      onChange={(e) => setBountyAmount(e.target.value)}
                      className="flex-1 rounded border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs text-white font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        void bountyRival(rival.id, Number(bountyAmount) || 10_000);
                        setBountyTargetId(null);
                      }}
                      className="crimson-btn rounded px-3 py-1 text-xs font-bold text-white cursor-pointer"
                    >
                      Post Bounty
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Hitlist Tab */}
      {tab === 'hitlist' && (
        <div className="space-y-2">
          {game.hitlist.length === 0 ? (
            <div className="rounded-xl border border-zinc-800 bg-black/85 p-4 text-center text-xs text-zinc-400">
              No active bounties right now. Place a bounty on any rival or wait for new Syndicate contracts.
            </div>
          ) : (
            game.hitlist.map((b) => {
              const target = game.rivals.find((r) => r.id === b.targetRivalId);
              return (
                <div
                  key={b.id}
                  className="rounded-xl border border-amber-800/60 bg-black/85 p-3 flex items-center justify-between gap-3"
                >
                  <div className="space-y-0.5">
                    <div className="text-sm font-bold text-red-400">{b.targetName}</div>
                    <div className="text-xs text-zinc-300">
                      Lv {b.targetLevel} &bull; HP: {target?.health ?? 0}/{target?.maxHealth ?? 100}
                    </div>
                    <div className="text-[11px] text-zinc-400">
                      Posted by {b.placedBy}
                    </div>
                  </div>
                  <div className="text-right space-y-1.5">
                    <div className="text-sm font-mono font-bold text-[#00ff44]">
                      ${b.bountyAmount.toLocaleString()}
                    </div>
                    <button
                      type="button"
                      disabled={!target || target.health <= 0}
                      onClick={() => void attackRival(b.targetRivalId)}
                      className="crimson-btn rounded-lg px-3.5 py-1.5 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
                    >
                      Hunt
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Battle Logs Tab */}
      {tab === 'logs' && (
        <div className="space-y-2">
          {battleLogs.length === 0 ? (
            <div className="rounded-xl border border-zinc-800 bg-black/85 p-4 text-center text-xs text-zinc-400">
              No battles logged yet.
            </div>
          ) : (
            battleLogs.map((log, idx) => (
              <div
                key={log.id ?? `${log.timestamp}-${idx}`}
                className="rounded-xl border border-zinc-800 bg-black/85 p-3 text-xs flex items-center justify-between gap-2"
              >
                <div className="space-y-0.5">
                  <div className="font-bold text-white flex items-center gap-1.5">
                    <Shield
                      className={`w-3.5 h-3.5 ${
                        log.won ? 'text-emerald-400' : 'text-red-400'
                      }`}
                    />
                    {log.playerInitiated
                      ? `Attacked ${log.defenderName}`
                      : `Ambushed by ${log.attackerName}`}
                  </div>
                  <div className="text-[11px] text-zinc-400">
                    Dealt {log.damageDealt} / Took {log.damageTaken} &bull;{' '}
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </div>
                </div>
                <div
                  className={`font-mono font-bold ${
                    log.cashDelta >= 0 ? 'text-[#00ff44]' : 'text-red-400'
                  }`}
                >
                  {log.cashDelta >= 0 ? '+' : '-'}${Math.abs(log.cashDelta).toLocaleString()}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
