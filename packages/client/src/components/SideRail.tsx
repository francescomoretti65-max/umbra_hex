import React, { useEffect, useRef, useState } from 'react';
import { getCardDef } from '@umbra-hex/engine';
import type { ClientGameState, GameEvent } from '@umbra-hex/engine';
import { ChevronDown, ChevronUp, Layers, ScrollText, Sparkles } from 'lucide-react';

function getEventAccent(type: GameEvent['type']): string {
  switch (type) {
    case 'ATTACK_DECLARED':
    case 'DAMAGE_DEALT':
    case 'CURSED_DAMAGE':
    case 'PLAYER_ELIMINATED':
      return 'border-l-rose-500 text-rose-100';
    case 'COUNTERSPELL_ACTIVATED':
    case 'DAMAGE_PREVENTED':
      return 'border-l-amber-400 text-amber-100';
    case 'SHADOW_FORM_TRANSFORMED':
    case 'SHADOW_ABILITY_USED':
    case 'COMPANION_SUMMONED':
    case 'SHADOW_ENERGY_GAINED':
      return 'border-l-fuchsia-400 text-fuchsia-100';
    case 'HEALED':
    case 'HEX_START_TRIGGER':
      return 'border-l-emerald-400 text-emerald-100';
    default:
      return 'border-l-purple-500/50 text-slate-300';
  }
}

export function SideRail({ state }: { state: ClientGameState }) {
  const logEndRef = useRef<HTMLDivElement | null>(null);
  const [logExpanded, setLogExpanded] = useState(true);

  useEffect(() => {
    if (logExpanded) {
      logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [state.events.length, logExpanded]);

  return (
    <aside className="w-[258px] xl:w-[300px] shrink-0 flex flex-col gap-2 min-h-0">
      {/* Portale Compagno & Deck Counters */}
      <div className="rounded-2xl border border-fuchsia-500/30 bg-[#120d22]/90 p-2.5 shadow-xl space-y-1.5 shrink-0 max-h-[56%] flex flex-col">
        <div className="flex items-center justify-between shrink-0">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-fuchsia-300">
            <Sparkles className="w-3.5 h-3.5" />
            Portale Compagno
          </div>
          <span className="text-[10px] text-slate-400">
            Mazzo: {state.companionDeckCount}
          </span>
        </div>

        <div className="space-y-1 overflow-y-auto pr-0.5">
          {state.companionPortal.map((c) => {
            const def = getCardDef(c.cardId);
            return (
              <div
                key={c.instanceId}
                title={`${def.name}: ${def.description}`}
                className="rounded-lg border border-fuchsia-400/25 bg-fuchsia-950/25 px-2 py-1"
              >
                <div className="font-display text-[10px] font-bold text-fuchsia-200 leading-tight">
                  {def.name}
                </div>
                <p className="text-[9.5px] text-slate-300/90 leading-snug line-clamp-2">
                  {def.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* Deck Counters Strip */}
        <div className="grid grid-cols-3 gap-1.5 pt-1.5 border-t border-white/10 text-center shrink-0">
          <div className="rounded-lg bg-black/35 py-1 px-1.5 border border-white/5">
            <div className="text-[9px] text-slate-400 uppercase flex items-center justify-center gap-1">
              <Layers className="w-2.5 h-2.5" /> Mazzo
            </div>
            <div className="font-mono text-xs font-bold text-white">
              {state.mainDeckCount}
            </div>
          </div>
          <div className="rounded-lg bg-black/35 py-1 px-1.5 border border-white/5">
            <div className="text-[9px] text-slate-400 uppercase">Scarti</div>
            <div className="font-mono text-xs font-bold text-slate-200">
              {state.mainDiscard.length}
            </div>
          </div>
          <div className="rounded-lg bg-amber-950/30 py-1 px-1.5 border border-amber-500/25">
            <div className="text-[9px] text-amber-300 uppercase">Contro</div>
            <div className="font-mono text-xs font-bold text-amber-200">
              {state.counterspellDeckCount}
            </div>
          </div>
        </div>
      </div>

      {/* Live Italian Action Log (collapsible) */}
      <div
        className={`${
          logExpanded ? 'flex-1 min-h-0' : 'shrink-0'
        } rounded-2xl border border-purple-500/25 bg-[#110c1f]/90 p-2.5 shadow-xl flex flex-col`}
      >
        <button
          type="button"
          onClick={() => setLogExpanded((v) => !v)}
          className="flex items-center justify-between w-full text-left cursor-pointer"
        >
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-purple-300">
            <ScrollText className="w-3.5 h-3.5" />
            Cronaca di Battaglia
          </div>
          <div className="flex items-center gap-1.5 text-[10px] font-mono text-slate-400">
            <span>T{state.turn.turnNumber}</span>
            {logExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </div>
        </button>

        {logExpanded && (
          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 mt-2">
            {state.events.slice(-60).map((ev) => (
              <div
                key={ev.seq}
                className={`text-[10.5px] leading-snug pl-2 py-1 border-l-2 bg-black/25 rounded-r-md ${getEventAccent(
                  ev.type,
                )}`}
              >
                <span className="text-[9px] font-mono text-slate-500 mr-1.5">
                  T{ev.turnNumber}
                </span>
                {ev.message}
              </div>
            ))}
            <div ref={logEndRef} />
          </div>
        )}
      </div>
    </aside>
  );
}
