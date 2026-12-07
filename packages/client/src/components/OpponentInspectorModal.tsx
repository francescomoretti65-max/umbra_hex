import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  BASE_FORM_SHADOW_CAP,
  CHARACTER_BY_ID,
  getCardDef,
  HEX_BY_ID,
  isHexInRange,
  MAX_SPELLBOOK_SIZE,
  SHADOW_FORM_SHADOW_CAP,
} from '@umbra-hex/engine';
import type { ClientGameState } from '@umbra-hex/engine';
import {
  Crosshair,
  Eye,
  EyeOff,
  Flame,
  Heart,
  Lock,
  MapPin,
  Skull,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { CardView } from './CardView';
import { CharacterAvatar } from './Icons';

export interface OpponentInspectorModalProps {
  state: ClientGameState;
  selfPlayerId: string | null;
  inspectedPlayerId: string;
  onSelectOpponent: (playerId: string) => void;
  onClose: () => void;
}

/**
 * Full-size Opponent Inventory Inspector ("Inventario di [Nome Giocatore]").
 * Strictly respects Fog of War: hidden enemy Counterspells always render face-down.
 */
export function OpponentInspectorModal({
  state,
  selfPlayerId,
  inspectedPlayerId,
  onSelectOpponent,
  onClose,
}: OpponentInspectorModalProps) {
  const opponents = state.players.filter((p) => p.id !== selfPlayerId);
  const inspected =
    opponents.find((p) => p.id === inspectedPlayerId) ?? opponents[0] ?? null;
  const self = state.players.find((p) => p.id === selfPlayerId) ?? null;

  // Close cleanly on ESC
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  if (!inspected) return null;

  const ch = CHARACTER_BY_ID[inspected.characterId];
  const isShadow = inspected.form === 'SHADOW';
  const shadowCap = isShadow ? SHADOW_FORM_SHADOW_CAP : BASE_FORM_SHADOW_CAP;
  const shadowReady = isShadow && inspected.shadowEnergy >= SHADOW_FORM_SHADOW_CAP;
  const hexTile = HEX_BY_ID[inspected.hexId];
  const isOpponentTurn = state.turn.activePlayerId === inspected.id;
  const companionDef = inspected.companion
    ? getCardDef(inspected.companion.cardId)
    : null;
  const emptySlots = Math.max(0, MAX_SPELLBOOK_SIZE - inspected.spellBook.length);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Inventario di ${inspected.name}`}
      onClick={onClose}
      className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
    >
      <motion.div
        initial={{ scale: 0.96, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.16 }}
        onClick={(e) => e.stopPropagation()}
        className="max-w-6xl w-full max-h-[90vh] flex flex-col rounded-2xl border border-fuchsia-400/50 bg-[#120c22]/98 shadow-[0_0_55px_rgba(217,70,239,0.28)] overflow-hidden"
      >
        {/* Top Bar: Modal Title + Quick Opponent Switcher + Close */}
        <div className="px-5 py-3.5 border-b border-white/10 bg-gradient-to-r from-[#1d1035] via-[#150d28] to-[#1b0f2f] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-fuchsia-500/20 border border-fuchsia-400/45 flex items-center justify-center">
              <Eye className="w-4 h-4 text-fuchsia-300" />
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold text-white leading-tight">
                Inventario di {inspected.name}
              </h2>
              <p className="text-[11px] text-slate-400">
                Ispeziona Incantesimi scoperti, gittata e Capacità Forma Ombra
              </p>
            </div>
          </div>

          {/* 1-Click Quick Opponent Switcher */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {opponents.map((opp) => {
              const selected = opp.id === inspected.id;
              return (
                <button
                  key={opp.id}
                  type="button"
                  onClick={() => onSelectOpponent(opp.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    selected
                      ? 'bg-fuchsia-500/30 border-fuchsia-400 text-white shadow-[0_0_12px_rgba(232,121,249,0.35)]'
                      : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:border-purple-400/40'
                  } ${opp.eliminated ? 'opacity-55' : ''}`}
                >
                  <CharacterAvatar characterId={opp.characterId} form={opp.form} size={22} />
                  <span className="truncate max-w-[90px]">{opp.name}</span>
                  {opp.eliminated ? (
                    <span className="text-[9.5px] font-extrabold text-rose-400">KO</span>
                  ) : (
                    <span className="text-[10px] font-mono text-rose-300">
                      {opp.hp} PS
                    </span>
                  )}
                </button>
              );
            })}

            <button
              type="button"
              onClick={onClose}
              aria-label="Chiudi Inventario Avversario"
              className="ml-1 p-2 rounded-xl bg-white/8 hover:bg-white/15 border border-white/15 text-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Player Status Header (3-card strip) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            {/* Character Identity, HP & Shadow Energy */}
            <div className="lg:col-span-4 rounded-xl border border-white/10 bg-black/35 p-3.5 flex items-center gap-3.5">
              <div className="relative shrink-0">
                <CharacterAvatar
                  characterId={inspected.characterId}
                  form={inspected.form}
                  size={60}
                />
                {inspected.eliminated && (
                  <span className="absolute -bottom-1 -right-1 px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[9px] font-extrabold flex items-center gap-0.5">
                    <Skull className="w-2.5 h-2.5" /> KO
                  </span>
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span
                    className={`text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded ${
                      isShadow
                        ? 'bg-fuchsia-500/30 text-fuchsia-200 border border-fuchsia-400/50'
                        : 'bg-white/10 text-slate-300'
                    }`}
                  >
                    {isShadow ? 'Forma Ombra' : 'Forma Base'}
                  </span>
                  {isOpponentTurn && !inspected.eliminated && (
                    <span className="text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-500/25 text-amber-200 border border-amber-400/45">
                      Turno Attivo
                    </span>
                  )}
                </div>
                <div className="font-display text-sm font-extrabold text-white truncate">
                  {isShadow ? ch.shadowName : ch.baseName}
                </div>
                <div className="flex items-center gap-3 text-xs font-bold">
                  <span className="inline-flex items-center gap-1 text-emerald-300">
                    <Heart className="w-3.5 h-3.5 fill-emerald-400 text-emerald-400" />
                    {inspected.hp}/{inspected.maxHp} PS
                  </span>
                  <span className="inline-flex items-center gap-1 text-fuchsia-300">
                    <Flame className="w-3.5 h-3.5 fill-fuchsia-400 text-fuchsia-400" />
                    {inspected.shadowEnergy}/{shadowCap} Ombra
                  </span>
                </div>
              </div>
            </div>

            {/* Current Hex Tile + Passive */}
            <div className="lg:col-span-4 rounded-xl border border-white/10 bg-black/35 p-3.5 flex flex-col justify-center gap-1">
              <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                <MapPin className="w-3.5 h-3.5" style={{ color: hexTile.themeColor }} />
                Posizione Attuale
              </div>
              <div
                className="font-display text-sm font-extrabold"
                style={{ color: hexTile.themeColor }}
              >
                {hexTile.name}
              </div>
              <p className="text-[11px] text-slate-300 leading-snug">
                {hexTile.description}
              </p>
            </div>

            {/* Shadow Form Ability + Live Charge Status */}
            <div
              className={`lg:col-span-4 rounded-xl border p-3.5 flex flex-col justify-center gap-1.5 ${
                shadowReady
                  ? 'border-fuchsia-400/75 bg-fuchsia-950/35 shadow-[0_0_20px_rgba(217,70,239,0.25)]'
                  : 'border-white/10 bg-black/35'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-fuchsia-300">
                  <Zap className="w-3.5 h-3.5" />
                  Capacità Forma Ombra
                </span>
                {!isShadow ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/10 text-[9.5px] font-bold text-slate-300">
                    <Lock className="w-2.5 h-2.5" /> Bloccata
                  </span>
                ) : shadowReady ? (
                  <span className="px-2 py-0.5 rounded-full bg-fuchsia-500 text-white text-[9.5px] font-extrabold shadow">
                    Pronta (5/5)
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full bg-purple-900/80 border border-purple-400/40 text-[9.5px] font-bold text-purple-200">
                    In carica ({inspected.shadowEnergy}/5)
                  </span>
                )}
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-display text-xs font-extrabold text-white">
                  {ch.shadowAbilityName}
                </span>
                <span className="text-[10px] font-mono text-fuchsia-300 shrink-0">
                  Costo: {ch.shadowAbilityCost} Ombra
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-snug">
                {ch.shadowAbilityDescription}
              </p>
            </div>
          </div>

          {/* Full-Size 5-Slot Libro degli Incantesimi */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-200">
                Libro degli Incantesimi ({inspected.spellBook.length}/{MAX_SPELLBOOK_SIZE})
              </h3>
              {self && !self.eliminated && !inspected.eliminated && (
                <span className="text-[11px] text-slate-400">
                  Gli Incantesimi di Attacco che raggiungono la tua tessera ({HEX_BY_ID[self.hexId].name}) sono evidenziati con{' '}
                  <strong className="text-fuchsia-300">Sei a gittata!</strong>
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 justify-items-center">
              {inspected.spellBook.map((card) => {
                if (card.hidden) {
                  return (
                    <div key={card.instanceId} className="flex flex-col items-center gap-1.5">
                      <CardView hidden zoom />
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-950/90 border border-amber-400/45 text-[10px] font-bold text-amber-200">
                        <EyeOff className="w-3 h-3" /> Carta Segreta
                      </span>
                    </div>
                  );
                }

                const def = getCardDef(card.cardId);
                const alreadyCast =
                  isOpponentTurn &&
                  state.turn.castCardInstanceIdsThisTurn.includes(card.instanceId);
                const selfInRange =
                  def.kind === 'ATTACK_SPELL' &&
                  self !== null &&
                  !self.eliminated &&
                  !inspected.eliminated &&
                  isHexInRange(inspected.hexId, self.hexId, def.range);

                return (
                  <div key={card.instanceId} className="flex flex-col items-center gap-1.5">
                    <CardView
                      cardId={card.cardId}
                      zoom
                      disabled={alreadyCast}
                      highlight={selfInRange ? 'selected' : 'none'}
                      badgeText={alreadyCast ? 'Già lanciato' : undefined}
                    />
                    <div className="flex flex-wrap items-center justify-center gap-1 min-h-[22px]">
                      {selfInRange && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-fuchsia-500/30 border border-fuchsia-400 text-[10px] font-extrabold text-fuchsia-100 shadow-[0_0_12px_rgba(232,121,249,0.4)]">
                          <Crosshair className="w-3 h-3 text-fuchsia-300" />
                          Sei a gittata!
                        </span>
                      )}
                      {alreadyCast && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/45 text-[9.5px] font-bold text-amber-200">
                          Già lanciato questo turno
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}

              {Array.from({ length: emptySlots }).map((_, idx) => (
                <div
                  key={`opp-empty-${idx}`}
                  className="w-[192px] h-[222px] rounded-xl border border-dashed border-purple-400/25 bg-black/25 shadow-inner flex flex-col items-center justify-center text-center p-4"
                >
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Slot vuoto
                  </span>
                  <span className="text-[10px] text-slate-600 mt-1">
                    Nessuna carta in questo slot
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Dedicated 6th Slot: Companion */}
          <div className="pt-3 border-t border-white/10 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-fuchsia-300">
              <Sparkles className="w-4 h-4" />
              Slot Compagno (6° Slot Permanente)
            </div>

            {inspected.companion && companionDef ? (
              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 p-3.5 rounded-xl border border-fuchsia-400/35 bg-fuchsia-950/20">
                <div className="shrink-0">
                  <CardView cardId={inspected.companion.cardId} zoom />
                </div>
                <div className="space-y-1.5 text-center sm:text-left">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-fuchsia-500/25 border border-fuchsia-400/45 text-[10px] font-extrabold uppercase tracking-wider text-fuchsia-200">
                    Compagno Evocato
                  </span>
                  <h4 className="font-display text-lg font-extrabold text-white">
                    {companionDef.name}
                  </h4>
                  <p className="text-xs text-slate-200 leading-relaxed max-w-xl">
                    {companionDef.description}
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl border border-dashed border-fuchsia-400/25 bg-black/20 flex items-center gap-3 text-slate-400">
                <Sparkles className="w-5 h-5 text-fuchsia-500/40 shrink-0" />
                <div className="text-xs">
                  <strong className="text-slate-300">Nessun Compagno evocato.</strong>{' '}
                  {inspected.name} evocherà 1 Compagno dal Portale Compagno trasformandosi in Forma Ombra.
                </div>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
