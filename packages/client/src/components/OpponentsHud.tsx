import React from 'react';
import {
  BASE_FORM_SHADOW_CAP,
  CHARACTER_BY_ID,
  getCardDef,
  HEX_BY_ID,
  SHADOW_FORM_SHADOW_CAP,
} from '@umbra-hex/engine';
import type { ClientGameState } from '@umbra-hex/engine';
import { Eye, EyeOff, Flame, Heart, Skull, Sparkles } from 'lucide-react';
import { CharacterAvatar } from './Icons';

export function OpponentsHud({
  state,
  selfPlayerId,
  onInspectOpponent,
}: {
  state: ClientGameState;
  selfPlayerId: string | null;
  onInspectOpponent: (playerId: string) => void;
}) {
  const opponents = state.players.filter((p) => p.id !== selfPlayerId);
  const compactMode = opponents.length >= 4;
  const gridCols =
    opponents.length <= 1
      ? 'grid-cols-1 max-w-xs'
      : opponents.length === 2
        ? 'grid-cols-2 max-w-xl'
        : opponents.length === 3
          ? 'grid-cols-3 max-w-3xl'
          : opponents.length === 4
            ? 'grid-cols-4'
            : opponents.length === 5
              ? 'grid-cols-5'
              : opponents.length === 6
                ? 'grid-cols-6'
                : 'grid-cols-7';

  return (
    <div className={`grid ${gridCols} ${compactMode ? 'gap-1' : 'gap-2'} w-full`}>
      {opponents.map((opp) => {
        const ch = CHARACTER_BY_ID[opp.characterId];
        const isActive = state.turn.activePlayerId === opp.id;
        const shadowCap =
          opp.form === 'BASE' ? BASE_FORM_SHADOW_CAP : SHADOW_FORM_SHADOW_CAP;
        const compDef = opp.companion ? getCardDef(opp.companion.cardId) : null;
        const visiblePills = opp.spellBook.slice(0, 3);
        const extraCount = Math.max(0, opp.spellBook.length - visiblePills.length);
        const hiddenCount = opp.spellBook.filter((c) => c.hidden).length;

        if (compactMode) {
          return (
            <button
              key={opp.id}
              type="button"
              onClick={() => onInspectOpponent(opp.id)}
              title={`${opp.name} (${ch.baseName}) · ${HEX_BY_ID[opp.hexId].name} — Clicca per ispezionare il Libro (${opp.spellBook.length}/5)`}
              className={`group min-w-0 overflow-hidden text-left rounded-xl border px-1.5 py-1 flex flex-col gap-0.5 transition-all cursor-pointer ${
                opp.eliminated
                  ? 'border-white/10 bg-black/40 opacity-55 grayscale hover:opacity-80 hover:border-purple-400/40'
                  : isActive
                    ? 'border-amber-400/80 bg-[#1b1331]/95 shadow-[0_0_12px_rgba(251,191,36,0.28)] hover:border-fuchsia-400'
                    : 'border-white/15 bg-[#130e22]/85 hover:border-fuchsia-400/70 hover:bg-[#1a1130]/95'
              }`}
            >
              {/* Row 1: Avatar + Name + Form/KO icon */}
              <div className="flex items-center gap-1 min-w-0">
                <CharacterAvatar
                  characterId={opp.characterId}
                  form={opp.form}
                  size={20}
                />
                <span className="font-bold text-[10px] text-white truncate flex-1 min-w-0">
                  {opp.name}
                </span>
                {opp.eliminated ? (
                  <Skull className="w-2.5 h-2.5 text-rose-400 shrink-0" />
                ) : opp.form === 'SHADOW' ? (
                  <Sparkles className="w-2.5 h-2.5 text-fuchsia-300 shrink-0" />
                ) : null}
              </div>

              {/* Row 2: Compact HP, Shadow Energy, Book Count (when <=5 opps) & Status */}
              <div className="flex items-center justify-between gap-1 text-[9px] leading-none min-w-0 pt-0.5 border-t border-white/10">
                <span className="inline-flex items-center gap-0.5 font-bold text-rose-300 shrink-0">
                  <Heart className="w-2.5 h-2.5 fill-rose-500 text-rose-500" />
                  {opp.hp}
                </span>
                <span className="inline-flex items-center gap-0.5 font-bold text-fuchsia-300 shrink-0">
                  <Flame className="w-2.5 h-2.5 fill-fuchsia-500 text-fuchsia-400" />
                  {opp.shadowEnergy}/{shadowCap}
                </span>
                {opponents.length <= 5 && (
                  <span className="inline-flex items-center gap-0.5 text-slate-300 font-semibold shrink-0">
                    {hiddenCount > 0 ? (
                      <EyeOff className="w-2.5 h-2.5 text-amber-300" />
                    ) : (
                      <Eye className="w-2.5 h-2.5 text-slate-400 group-hover:text-fuchsia-300" />
                    )}
                    {opp.spellBook.length}
                  </span>
                )}
                {(opp.frozen || opp.stunned || opp.fortifyCharges > 0) && (
                  <span className="text-[8.5px] shrink-0">
                    {opp.frozen ? '❄️' : ''}
                    {opp.stunned ? '⚡' : ''}
                    {opp.fortifyCharges > 0 ? '🛡️' : ''}
                  </span>
                )}
              </div>

              <span className="sr-only">{ch.baseName}</span>
            </button>
          );
        }

        return (
          <button
            key={opp.id}
            type="button"
            onClick={() => onInspectOpponent(opp.id)}
            title="Clicca per ispezionare il Libro degli Incantesimi"
            className={`group min-w-0 overflow-hidden text-left rounded-xl border px-2.5 py-1.5 flex flex-col gap-1 transition-all cursor-pointer ${
              opp.eliminated
                ? 'border-white/10 bg-black/40 opacity-55 grayscale hover:opacity-80 hover:border-purple-400/40'
                : isActive
                  ? 'border-amber-400/75 bg-[#1b1331]/95 shadow-[0_0_14px_rgba(251,191,36,0.22)] hover:border-fuchsia-400 hover:shadow-[0_0_16px_rgba(232,121,249,0.35)]'
                  : 'border-white/15 bg-[#130e22]/85 hover:border-fuchsia-400/70 hover:bg-[#1a1130]/95 hover:shadow-[0_0_14px_rgba(232,121,249,0.25)]'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <CharacterAvatar
                characterId={opp.characterId}
                form={opp.form}
                size={32}
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-bold text-[11px] text-white truncate">
                    {opp.name}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <Eye className="w-3 h-3 text-slate-400 group-hover:text-fuchsia-300 transition-colors" />
                    {opp.eliminated ? (
                      <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-rose-400 uppercase">
                        <Skull className="w-2.5 h-2.5" /> KO
                      </span>
                    ) : (
                      <span
                        className={`text-[8.5px] font-bold px-1.5 py-0.5 rounded uppercase ${
                          opp.form === 'SHADOW'
                            ? 'bg-fuchsia-500/30 text-fuchsia-200 border border-fuchsia-400/40'
                            : 'bg-white/10 text-slate-300'
                        }`}
                      >
                        {opp.form === 'SHADOW' ? 'Ombra' : 'Base'}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 text-[10px] mt-0.5 min-w-0">
                  <span className="inline-flex items-center gap-0.5 font-bold text-rose-300 shrink-0">
                    <Heart className="w-2.5 h-2.5 fill-rose-500 text-rose-500" />
                    {opp.hp}/{opp.maxHp}
                  </span>
                  <span className="inline-flex items-center gap-0.5 font-bold text-fuchsia-300 shrink-0">
                    <Flame className="w-2.5 h-2.5 fill-fuchsia-500 text-fuchsia-400" />
                    {opp.shadowEnergy}/{shadowCap}
                  </span>
                  {(opp.frozen || opp.stunned || opp.fortifyCharges > 0) && (
                    <span className="text-[9px] shrink-0" title="Stati attivi">
                      {opp.frozen ? '❄️' : ''}
                      {opp.stunned ? '⚡' : ''}
                      {opp.fortifyCharges > 0 ? `🛡️${opp.fortifyCharges}` : ''}
                    </span>
                  )}
                  <span className="text-[9.5px] text-slate-400 truncate">
                    {HEX_BY_ID[opp.hexId].name}
                  </span>
                </div>
              </div>
            </div>

            {/* Single-row Opponent Spell Book Strip + Companion (never grows header vertically) */}
            {!opp.eliminated && (
              <div className="flex items-center gap-1 overflow-hidden pt-1 border-t border-white/10 h-5">
                {opp.spellBook.length === 0 ? (
                  <span className="text-[9.5px] text-slate-500 italic truncate">
                    Libro vuoto (0/5)
                  </span>
                ) : (
                  <>
                    {visiblePills.map((card) =>
                      card.hidden ? (
                        <span
                          key={card.instanceId}
                          title="Controincantesimo coperto"
                          className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded bg-amber-950/90 border border-amber-500/45 text-[8.5px] font-bold text-amber-300 shrink-0"
                        >
                          <EyeOff className="w-2.5 h-2.5" /> ???
                        </span>
                      ) : (
                        <span
                          key={card.instanceId}
                          title={`${getCardDef(card.cardId).name}: ${getCardDef(card.cardId).description}`}
                          className="px-1.5 py-0.5 rounded bg-white/8 border border-white/15 text-[8.5px] text-slate-200 truncate max-w-[74px]"
                        >
                          {getCardDef(card.cardId).name}
                        </span>
                      ),
                    )}
                    {extraCount > 0 && (
                      <span
                        title={opp.spellBook
                          .map((c) => (c.hidden ? 'Controincantesimo coperto' : getCardDef(c.cardId).name))
                          .join(', ')}
                        className="px-1 py-0.5 rounded bg-white/10 text-[8.5px] font-bold text-slate-300 shrink-0"
                      >
                        +{extraCount}
                      </span>
                    )}
                  </>
                )}
                {compDef && (
                  <span
                    title={`Compagno — ${compDef.name}: ${compDef.description}`}
                    className="ml-auto inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-fuchsia-950/90 border border-fuchsia-400/45 text-[8.5px] font-bold text-fuchsia-200 shrink-0"
                  >
                    <Sparkles className="w-2.5 h-2.5" /> {compDef.name.split(' ')[0]}
                  </span>
                )}
              </div>
            )}

            <span className="sr-only">{ch.baseName}</span>
          </button>
        );
      })}
    </div>
  );
}
