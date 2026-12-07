import React from 'react';
import { motion } from 'framer-motion';
import {
  HEX_BY_ID,
  RESOURCE_LABELS_IT,
} from '@umbra-hex/engine';
import type { ClientGameState, PoolItem } from '@umbra-hex/engine';
import {
  Compass,
  Dices,
  FastForward,
  Lock,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';
import { ResourceIcon } from './Icons';

export interface DiceTrayProps {
  state: ClientGameState;
  isMyTurn: boolean;
  travelMode: boolean;
  rerollMode: boolean;
  rollEpoch: number;
  selectedRerollIds: readonly string[];
  onToggleTravel: () => void;
  onToggleRerollMode: () => void;
  onToggleDieForReroll: (poolItemId: string) => void;
  onConfirmReroll: () => void;
  onProtect: () => void;
  onCollect: () => void;
  onRefresh: () => void;
  onEndTurn: () => void;
}

function getDieFaceStyle(item: PoolItem, selected: boolean): string {
  if (selected) {
    return 'bg-gradient-to-br from-emerald-100 to-emerald-300 border-emerald-400 ring-2 ring-emerald-400/80 tabletop-die scale-105';
  }
  if (item.resource === 'CURSED_CRYSTAL') {
    return 'bg-gradient-to-br from-zinc-900 via-[#1f0a2e] to-rose-950 border-fuchsia-500/85 animate-cursed-pulse';
  }
  if (item.source === 'TOKEN') {
    return 'rounded-full bg-gradient-to-br from-cyan-950/90 to-slate-900 border-cyan-300/75 border-dashed shadow-lg';
  }
  // Physical chunky ivory/tinted tabletop dice
  switch (item.dieColor) {
    case 'RED':
      return 'bg-gradient-to-br from-[#fff5f5] via-[#ffe4e6] to-[#fecdd3] border-rose-400/80 tabletop-die';
    case 'BLUE':
      return 'bg-gradient-to-br from-[#f0f9ff] via-[#e0f2fe] to-[#bae6fd] border-sky-400/80 tabletop-die';
    case 'PURPLE':
      return 'bg-gradient-to-br from-[#faf5ff] via-[#f3e8ff] to-[#e9d5ff] border-purple-400/85 tabletop-die';
    default:
      return 'bg-gradient-to-br from-slate-100 to-slate-300 border-slate-400 tabletop-die';
  }
}

export function DiceTray({
  state,
  isMyTurn,
  travelMode,
  rerollMode,
  rollEpoch,
  selectedRerollIds,
  onToggleTravel,
  onToggleRerollMode,
  onToggleDieForReroll,
  onConfirmReroll,
  onProtect,
  onCollect,
  onRefresh,
  onEndTurn,
}: DiceTrayProps) {
  const activePlayer = state.players.find((p) => p.id === state.turn.activePlayerId);
  const currentTile = activePlayer ? HEX_BY_ID[activePlayer.hexId] : null;
  const canRerollCursed = activePlayer?.companion?.cardId === 'COMP_PROCIONE_MALEDETTO';
  const hasSwampMonster = activePlayer?.companion?.cardId === 'COMP_MOSTRO_PALUDE';
  const ap = state.turn.actionPoints;
  const cursedCount = state.turn.resourcePool.filter(
    (i) => i.resource === 'CURSED_CRYSTAL',
  ).length;
  const canCollectHere = Boolean(
    currentTile && (currentTile.canCollectMarket || currentTile.isCounterspellHex),
  );
  const canRefreshHere = Boolean(currentTile?.canRefreshMarket);

  const disabledReason = (cond: 'ap' | 'cursed' | 'collect' | 'refresh'): string | undefined => {
    if (!isMyTurn) return 'Attendi il tuo turno.';
    if (cond === 'ap' && ap < 1) return 'Hai esaurito i Punti Azione (0 PA).';
    if (cond === 'cursed' && cursedCount === 0) return 'Nessun Cristallo Maledetto nella tua Riserva.';
    if (cond === 'collect' && !canCollectHere) return `Non puoi Raccogliere su ${currentTile?.name ?? 'questa tessera'}.`;
    if (cond === 'refresh' && !canRefreshHere) return `Non puoi Ripristinare su ${currentTile?.name ?? 'questa tessera'}.`;
    if (ap < 1) return 'Punti Azione insufficienti (serve 1 PA).';
    return undefined;
  };

  return (
    <div className="flex flex-col gap-2 bg-[#130d24]/92 border border-purple-400/30 rounded-2xl px-3.5 py-2 shadow-[0_10px_28px_rgba(0,0,0,0.55)] backdrop-blur-md">
      {/* Top Row: AP Medallion + Chunky 3D Dice & Resource Tokens */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-gradient-to-br from-amber-500/25 to-orange-600/20 border border-amber-400/55 shadow-inner">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-200">
              PA
            </span>
            <span className="font-display text-lg font-extrabold text-amber-300 leading-none drop-shadow">
              {ap}
            </span>
          </div>

          <div className="text-xs text-slate-300 flex items-center gap-2 flex-wrap">
            <span className="font-bold text-white">Riserva</span>
            {activePlayer?.frozen && (
              <span className="px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-400/50 text-[10px] font-bold text-sky-200">
                ❄️ Congelato
              </span>
            )}
            {activePlayer?.stunned && (
              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-[10px] font-bold text-amber-200">
                ⚡ Stordito
              </span>
            )}
            {(activePlayer?.fortifyCharges ?? 0) > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-orange-500/20 border border-orange-400/50 text-[10px] font-bold text-orange-200">
                🛡️ Fortificato ×{activePlayer!.fortifyCharges}
              </span>
            )}
            {rerollMode && (
              <span className="text-emerald-300 font-semibold">
                {canRerollCursed
                  ? 'Seleziona i dadi da ritirare (Procione Maledetto: anche Cristalli Maledetti!)'
                  : 'Seleziona i dadi da ritirare (no Cristalli Maledetti)'}
              </span>
            )}
          </div>
        </div>

        {/* Physical 3D Dice & Circular Resource Tokens */}
        <div className="flex items-center gap-2.5 flex-wrap py-0.5">
          {state.turn.resourcePool.length === 0 ? (
            <span className="text-xs text-slate-500 italic">Riserva vuota</span>
          ) : (
            state.turn.resourcePool.map((item, idx) => {
              const isCursed = item.resource === 'CURSED_CRYSTAL';
              const isRerollable = item.source === 'DIE' && (!isCursed || canRerollCursed);
              const selected = selectedRerollIds.includes(item.id);
              const isToken = item.source === 'TOKEN';
              return (
                <motion.button
                  key={`${item.id}-${isToken ? item.resource : rollEpoch}`}
                  layout
                  initial={
                    isToken
                      ? { scale: 0.5, opacity: 0 }
                      : { rotate: -140 + idx * 35, y: -12, scale: 0.72, opacity: 0.4 }
                  }
                  animate={{ rotate: 0, y: 0, scale: selected ? 1.08 : 1, opacity: 1 }}
                  transition={{
                    type: 'spring',
                    stiffness: 340,
                    damping: 18,
                    delay: idx * 0.03,
                  }}
                  type="button"
                  disabled={!rerollMode || !isRerollable}
                  onClick={() => rerollMode && isRerollable && onToggleDieForReroll(item.id)}
                  title={`${RESOURCE_LABELS_IT[item.resource]} (${
                    item.source === 'DIE' ? `Dado ${item.dieColor}` : 'Segnalino'
                  })${
                    isCursed
                      ? canRerollCursed
                        ? ' — Ripetibile grazie a Procione Maledetto!'
                        : ' — Bloccato: non ripetibile! Usa Proteggi (1 PA).'
                      : ''
                  }`}
                  className={`relative w-10 h-10 ${
                    isToken ? 'rounded-full' : 'rounded-xl'
                  } border-2 flex flex-col items-center justify-center transition-transform ${getDieFaceStyle(
                    item,
                    selected,
                  )} ${
                    rerollMode && isRerollable
                      ? 'cursor-pointer hover:scale-110 hover:-translate-y-0.5'
                      : 'cursor-default'
                  }`}
                >
                  <ResourceIcon kind={item.resource} size={23} />
                  {isCursed && !canRerollCursed && (
                    <Lock className="w-3.5 h-3.5 text-rose-300 absolute -top-1.5 -right-1.5 bg-zinc-950 rounded-full p-0.5 border border-rose-500/70" />
                  )}
                  {isToken && (
                    <span className="absolute -bottom-1.5 text-[7px] font-extrabold uppercase px-1 rounded-full bg-cyan-950 text-cyan-200 border border-cyan-400/50">
                      Tok
                    </span>
                  )}
                </motion.button>
              );
            })
          )}
        </div>
      </div>

      {/* Bottom Row: Primary Phase 2 Action Bar */}
      <div className="flex items-center gap-1.5 flex-wrap pt-1.5 border-t border-white/10">
        <button
          type="button"
          disabled={!isMyTurn || ap < 1 || Boolean(activePlayer?.frozen)}
          title={
            activePlayer?.frozen
              ? 'Sei Congelato! Non puoi Viaggiare in questo turno.'
              : disabledReason('ap') ?? 'Muovi la tua pedina su una tessera adiacente (1 PA)'
          }
          onClick={onToggleTravel}
          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
            travelMode
              ? 'bg-emerald-400 text-slate-950 shadow-[0_0_14px_rgba(52,211,153,0.65)]'
              : 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/35 hover:bg-emerald-500/30'
          }`}
        >
          <Compass className="w-3.5 h-3.5" />
          {activePlayer?.frozen
            ? 'Congelato'
            : travelMode
              ? 'Scegli Esagono...'
              : 'Viaggia (1 PA)'}
        </button>

        {!rerollMode ? (
          <button
            type="button"
            disabled={!isMyTurn || ap < 1}
            title={disabledReason('ap') ?? 'Ritira qualsiasi numero di dadi non Maledetti (1 PA)'}
            onClick={onToggleRerollMode}
            className="px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 bg-sky-500/20 text-sky-200 border border-sky-400/35 hover:bg-sky-500/30 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-all"
          >
            <Dices className="w-3.5 h-3.5" />
            Ripeti Tiro (1 PA)
          </button>
        ) : (
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={selectedRerollIds.length === 0}
              onClick={onConfirmReroll}
              className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-500 text-slate-950 hover:bg-emerald-400 disabled:opacity-40 cursor-pointer"
            >
              Conferma ({selectedRerollIds.length})
            </button>
            <button
              type="button"
              onClick={onToggleRerollMode}
              className="px-2 py-1.5 rounded-lg text-xs font-semibold bg-white/10 text-slate-200 hover:bg-white/20 cursor-pointer"
            >
              Annulla
            </button>
          </div>
        )}

        <button
          type="button"
          disabled={!isMyTurn || ap < 1 || cursedCount === 0}
          title={
            disabledReason('cursed') ??
            (hasSwampMonster
              ? 'Rimuovi TUTTI i Cristalli Maledetti dalla Riserva (Mostro della Palude, 1 PA)'
              : 'Rimuovi 1 Cristallo Maledetto dalla Riserva (1 PA)')
          }
          onClick={onProtect}
          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
            cursedCount > 0 && isMyTurn
              ? 'bg-rose-500/30 text-rose-100 border border-rose-400/60 hover:bg-rose-500/45 shadow-[0_0_12px_rgba(244,63,94,0.35)]'
              : 'bg-white/5 text-slate-400 border border-white/10'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          Proteggi (1 PA){cursedCount > 0 ? ` [${cursedCount}]` : ''}
        </button>

        <button
          type="button"
          disabled={!isMyTurn || ap < 1 || !canCollectHere}
          title={disabledReason('collect') ?? 'Raccogli la carta della tua tessera attuale (1 PA + Costo)'}
          onClick={onCollect}
          className="px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 bg-fuchsia-500/20 text-fuchsia-200 border border-fuchsia-400/35 hover:bg-fuchsia-500/35 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-all"
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          Raccogli (1 PA)
        </button>

        <button
          type="button"
          disabled={!isMyTurn || ap < 1 || !canRefreshHere}
          title={disabledReason('refresh') ?? 'Sostituisci la carta del mercato sulla tua tessera (1 PA)'}
          onClick={onRefresh}
          className="px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 bg-violet-500/20 text-violet-200 border border-violet-400/35 hover:bg-violet-500/35 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer transition-all"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Ripristina (1 PA)
        </button>

        <button
          type="button"
          disabled={!isMyTurn}
          onClick={onEndTurn}
          className="ml-auto px-3.5 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer shadow-md transition-all"
        >
          <FastForward className="w-3.5 h-3.5" />
          Termina Turno
        </button>
      </div>
    </div>
  );
}
