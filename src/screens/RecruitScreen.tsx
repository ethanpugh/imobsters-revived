import { useMemo, useState } from 'react';
import { Crown, UserPlus, Users } from 'lucide-react';
import { CLASS_CONFIG, EQUIPMENT_CATALOG, REAL_ESTATE_CATALOG } from '../engine/catalog';
import { calculateHourlyCashFlow } from '../engine/formulas';
import { useGameStore } from '../store/gameStore';

type RecruitTab = 'recruit' | 'mymob' | 'leaderboard';

export function RecruitScreen() {
  const {
    game,
    acceptMobInvite,
    rejectMobInvite,
    acceptAllMobInvites,
    recruitRivalById,
    removeMobMember,
    removeHiredMobMember,
    broadcastToMob,
  } = useGameStore();

  const [tab, setTab] = useState<RecruitTab>('recruit');
  const [broadcastMsg, setBroadcastMsg] = useState('');

  const myMobMembers = useMemo(
    () => game.rivals.filter((r) => game.myMobIds.includes(r.id)),
    [game.rivals, game.myMobIds]
  );
  const hiredMobCount = Math.max(0, game.mobSize - 1 - game.myMobIds.length);

  const playerCashFlow = useMemo(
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

  const playerScore =
    game.resources.level * 100_000 +
    game.resources.cash +
    game.resources.bank +
    playerCashFlow.grossIncome * 10;

  const leaderboard = useMemo(
    () =>
      [
        {
          id: 'player',
          name: game.playerName,
          level: game.resources.level,
          characterClass: game.characterClass,
          mobSize: game.mobSize,
          score: playerScore,
          isPlayer: true,
        },
        ...game.rivals.map((r) => ({
          id: r.id,
          name: r.name,
          level: r.level,
          characterClass: r.characterClass,
          mobSize: r.mobSize,
          score: r.level * 100_000 + r.cashOnHand * 5 + r.mobSize * 25_000,
          isPlayer: false,
        })),
      ]
        .sort((a, b) => b.score - a.score)
        .slice(0, 15),
    [
      game.playerName,
      game.resources.level,
      game.characterClass,
      game.mobSize,
      playerScore,
      game.rivals,
    ]
  );

  return (
    <div className="space-y-3">
      {/* Sub-tabs matching video.mp4 */}
      <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-zinc-800 bg-black/85 p-1.5">
        <button
          type="button"
          onClick={() => setTab('recruit')}
          className={`py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
            tab === 'recruit' ? 'crimson-btn text-white' : 'charcoal-btn text-zinc-300'
          }`}
        >
          Recruit ({game.mobInvites.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('mymob')}
          className={`py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
            tab === 'mymob' ? 'crimson-btn text-white' : 'charcoal-btn text-zinc-300'
          }`}
        >
          My Mob ({game.mobSize})
        </button>
        <button
          type="button"
          onClick={() => setTab('leaderboard')}
          className={`py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
            tab === 'leaderboard' ? 'crimson-btn text-white' : 'charcoal-btn text-zinc-300'
          }`}
        >
          Leaderboard
        </button>
      </div>

      {/* Recruit Tab */}
      {tab === 'recruit' && (
        <div className="space-y-3">
          <div className="rounded-xl border border-zinc-700 bg-black/85 p-3.5 space-y-1.5 text-center">
            <div className="text-xs font-bold uppercase tracking-wider text-amber-400">
              Mob Size Strategy
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed">
              Growing your Mob lets more members bring Weapons, Protection, and Vehicles into fights. Watch your hourly Equipment Upkeep so you stay profitable—you can remove members anytime or recruit top rivals from the Leaderboard.
            </p>
          </div>

          <div className="rounded-xl border border-zinc-700 bg-black/85 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-sm font-bold text-white">
                <UserPlus className="w-4 h-4 text-sky-400" />
                Invitations from Other Mobs
              </div>
              {game.mobInvites.length > 0 && (
                <button
                  type="button"
                  onClick={() => void acceptAllMobInvites()}
                  className="charcoal-btn rounded px-2.5 py-1 text-xs font-bold text-white cursor-pointer"
                >
                  Accept All
                </button>
              )}
            </div>

            {game.mobInvites.length === 0 ? (
              <p className="text-xs text-zinc-400 py-2">
                No pending mob invitations right now. New mobsters will reach out soon.
              </p>
            ) : (
              <div className="space-y-2">
                {game.mobInvites.map((inv) => (
                  <div
                    key={inv.id}
                    className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-2.5 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="text-sm font-bold text-red-400">{inv.name}</div>
                      <div className="text-xs text-zinc-300">
                        Lv {inv.level} {CLASS_CONFIG[inv.characterClass].name}
                      </div>
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => void acceptMobInvite(inv.id)}
                        className="crimson-btn rounded px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => void rejectMobInvite(inv.id)}
                        className="charcoal-btn rounded px-3 py-1.5 text-xs font-bold text-zinc-200 cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* My Mob Tab */}
      {tab === 'mymob' && (
        <div className="space-y-3">
          <div className="rounded-xl border border-zinc-700 bg-black/85 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-sm font-bold text-white">
                <Users className="w-4 h-4 text-amber-400" />
                Your Mob Size: {game.mobSize}
              </div>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={120}
                value={broadcastMsg}
                onChange={(e) => setBroadcastMsg(e.target.value)}
                placeholder="Broadcast a message to your Mob..."
                className="flex-1 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs text-white focus:border-red-500 focus:outline-none"
              />
              <button
                type="button"
                disabled={!broadcastMsg.trim()}
                onClick={() => {
                  void broadcastToMob(broadcastMsg);
                  setBroadcastMsg('');
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  broadcastMsg.trim()
                    ? 'charcoal-btn text-white'
                    : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                }`}
              >
                Broadcast
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {hiredMobCount > 0 && (
              <div className="rounded-xl border border-amber-700/60 bg-black/85 p-3 flex items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-bold text-amber-300">
                    Godfather Enforcers (&times;{hiredMobCount})
                  </div>
                  <div className="text-xs text-zinc-300">
                    Syndicate mercs hired via Favor Points
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void removeHiredMobMember()}
                  className="rounded-lg border border-orange-700 bg-orange-950/60 px-3 py-1.5 text-xs font-bold text-orange-200 hover:bg-orange-900/70 cursor-pointer"
                >
                  Dismiss 1
                </button>
              </div>
            )}

            {myMobMembers.length === 0 && hiredMobCount === 0 ? (
              <div className="rounded-xl border border-zinc-800 bg-black/85 p-4 text-center text-xs text-zinc-400">
                Only you (Mob Size {game.mobSize}). Accept invites in Recruit or add members at The Godfather!
              </div>
            ) : (
              myMobMembers.map((member) => (
                <div
                  key={member.id}
                  className="rounded-xl border border-zinc-700/80 bg-black/85 p-3 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-sm font-bold text-red-400">{member.name}</div>
                    <div className="text-xs text-zinc-300">
                      Level {member.level} {CLASS_CONFIG[member.characterClass].name}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void removeMobMember(member.id)}
                    className="rounded-lg border border-orange-700 bg-orange-950/60 px-3 py-1.5 text-xs font-bold text-orange-200 hover:bg-orange-900/70 cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Leaderboard Tab */}
      {tab === 'leaderboard' && (
        <div className="rounded-xl border border-zinc-700 bg-black/85 p-3 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-300 pb-1 border-b border-zinc-800">
            <Crown className="w-4 h-4 text-amber-400" />
            City Syndicate Rankings
          </div>
          {leaderboard.map((row, idx) => (
            <div
              key={row.id}
              className={`rounded-lg px-2.5 py-2 flex items-center justify-between text-xs ${
                row.isPlayer
                  ? 'border border-amber-500/70 bg-amber-950/30'
                  : 'border border-zinc-800/70 bg-zinc-900/50'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-5 font-mono font-bold text-zinc-400">#{idx + 1}</span>
                <div className="min-w-0">
                  <div className={`font-bold truncate ${row.isPlayer ? 'text-amber-300' : 'text-white'}`}>
                    {row.name} {row.isPlayer ? '(You)' : ''}
                  </div>
                  <div className="text-[11px] text-zinc-400">
                    Lv {row.level} {CLASS_CONFIG[row.characterClass].name} &bull; Mob {row.mobSize}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <div className="font-mono font-bold text-[#00ff44]">
                  ${row.score.toLocaleString()}
                </div>
                {!row.isPlayer && !game.myMobIds.includes(row.id) && (
                  <button
                    type="button"
                    onClick={() => void recruitRivalById(row.id)}
                    className="charcoal-btn rounded px-2 py-1 text-[11px] font-bold text-zinc-100 cursor-pointer"
                  >
                    Recruit
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
