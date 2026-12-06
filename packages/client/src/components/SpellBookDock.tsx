import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BASE_FORM_SHADOW_CAP,
  CHARACTER_BY_ID,
  getCardDef,
  MAX_SPELLBOOK_SIZE,
  SHADOW_FORM_SHADOW_CAP,
} from '@umbra-hex/engine';
import type {
  ClientGameState,
  HexId,
  RangePattern,
} from '@umbra-hex/engine';
import { Flame, Heart, Sparkles, Zap } from 'lucide-react';
import { CardView } from './CardView';
import { CharacterAvatar } from './Icons';

export interface SpellBookDockProps {
  state: ClientGameState;
  selfPlayerId: string | null;
  isMyTurn: boolean;
  onHoverAttackRange: (
    preview: { originHexId: HexId; pattern: RangePattern; mode: 'attack' | 'haze' } | null,
  ) => void;
  onSpellBookCardClick: (instanceId: string, cardId: string) => void;
  onActivateShadowAbility: () => void;
  onActivateCompanionAbility: (ability: 'IDRA_GAIN_AP' | 'GUFO_REROLL' | 'FALENA_CONVERT') => void;
}

/**
 * Tactile rotary dial indicator inspired by the physical Casting Shadows player board wheels.
 */
function RotaryDial({
  value,
  max,
  color,
  icon,
  label,
}: {
  value: number;
  max: number;
  color: 'hp' | 'shadow';
  icon: React.ReactNode;
  label: string;
}) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const stroke = color === 'hp' ? '#22c55e' : '#d946ef';
  const lowHp = color === 'hp' && value <= 5;
  const r = 18;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - pct / 100);

  return (
    <div className="flex flex-col items-center gap-0.5" title={`${label}: ${value}/${max}`}>
      <div className="relative w-12 h-12 flex items-center justify-center">
        <svg width="48" height="48" viewBox="0 0 48 48" className="-rotate-90">
          <circle
            cx="24"
            cy="24"
            r={r}
            fill="#0b0816"
            stroke="rgba(255,255,255,0.12)"
            strokeWidth="4.5"
          />
          <circle
            cx="24"
            cy="24"
            r={r}
            fill="none"
            stroke={lowHp ? '#f43f5e' : stroke}
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={dashOffset}
            className="transition-all duration-300"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
          <span className="font-mono text-xs font-extrabold text-white">{value}</span>
          <span className="text-[7.5px] text-slate-400">/{max}</span>
        </div>
      </div>
      <div className="flex items-center gap-0.5 text-[8.5px] font-bold uppercase tracking-wider text-slate-300">
        {icon}
        {label}
      </div>
    </div>
  );
}

export function SpellBookDock({
  state,
  selfPlayerId,
  isMyTurn,
  onHoverAttackRange,
  onSpellBookCardClick,
  onActivateShadowAbility,
  onActivateCompanionAbility,
}: SpellBookDockProps) {
  const self = state.players.find((p) => p.id === selfPlayerId);
  const prevFormRef = useRef(self?.form);
  const [showShockwave, setShowShockwave] = useState(false);

  useEffect(() => {
    if (self && prevFormRef.current === 'BASE' && self.form === 'SHADOW') {
      setShowShockwave(true);
      const t = setTimeout(() => setShowShockwave(false), 1200);
      prevFormRef.current = self.form;
      return () => clearTimeout(t);
    }
    prevFormRef.current = self?.form;
  }, [self?.form]);

  if (!self) return null;

  const ch = CHARACTER_BY_ID[self.characterId];
  const isShadow = self.form === 'SHADOW';
  const shadowCap = isShadow ? SHADOW_FORM_SHADOW_CAP : BASE_FORM_SHADOW_CAP;
  const canUseShadowAbility =
    isMyTurn && isShadow && self.shadowEnergy >= SHADOW_FORM_SHADOW_CAP;
  const ap = state.turn.actionPoints;

  const companionDef = self.companion ? getCardDef(self.companion.cardId) : null;
  const companionActiveAction: {
    ability: 'IDRA_GAIN_AP' | 'GUFO_REROLL' | 'FALENA_CONVERT';
    label: string;
    available: boolean;
  } | null = (() => {
    if (!self.companion) return null;
    switch (self.companion.cardId) {
      case 'COMP_IDRA_REPENTINA':
        return {
          ability: 'IDRA_GAIN_AP',
          label: '1 Sfera -> +1 PA',
          available: isMyTurn && !state.turn.idraUsedThisTurn,
        };
      case 'COMP_GUFO_DOMBRA':
        return {
          ability: 'GUFO_REROLL',
          label: 'Ripeti 1 Dado (Gratis)',
          available: isMyTurn && state.turn.gufoFreeRerollAvailable,
        };
      case 'COMP_FALENA_DEL_VUOTO':
        return {
          ability: 'FALENA_CONVERT',
          label: 'Sfera -> Gemma (0 PA)',
          available: isMyTurn && !state.turn.falenaUsedThisTurn,
        };
      default:
        return null;
    }
  })();

  return (
    <div className="flex items-stretch gap-2.5 bg-[#110b20]/95 border border-purple-400/35 rounded-2xl p-2.5 shadow-[0_-8px_32px_rgba(0,0,0,0.65)] backdrop-blur-md">
      {/* Left: Physical Dual-Sided Player Board with Rotary Dials & 3D Shadow Flip */}
      <div className="relative w-[228px] shrink-0" style={{ perspective: '900px' }}>
        <motion.div
          key={self.form}
          initial={isShadow ? { rotateY: 180, scale: 0.92 } : false}
          animate={{ rotateY: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 180, damping: 18 }}
          className={`relative h-full rounded-xl border-2 p-2.5 flex flex-col justify-between card-elevation overflow-hidden ${
            isShadow
              ? 'border-fuchsia-400/80 bg-gradient-to-br from-[#2b0c49] via-[#1c0933] to-[#0f061c] shadow-[0_0_26px_rgba(217,70,239,0.35)]'
              : 'border-slate-500/40 bg-gradient-to-br from-[#1b1631] via-[#151026] to-[#0d0a1a]'
          }`}
        >
          {/* Violet shockwave burst on Shadow Form transformation */}
          <AnimatePresence>
            {showShockwave && (
              <motion.div
                initial={{ scale: 0.2, opacity: 0.9 }}
                animate={{ scale: 2.6, opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.95, ease: 'easeOut' }}
                className="absolute inset-0 m-auto w-24 h-24 rounded-full border-4 border-fuchsia-400 pointer-events-none z-20"
              />
            )}
          </AnimatePresence>

          <div className="flex items-center gap-2.5">
            <div className="relative">
              <CharacterAvatar
                characterId={self.characterId}
                form={self.form}
                size={46}
              />
              {isShadow && (
                <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-fuchsia-500 border border-white flex items-center justify-center shadow">
                  <Flame className="w-2.5 h-2.5 text-white" />
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <span
                className={`text-[8.5px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded ${
                  isShadow
                    ? 'bg-fuchsia-500/35 text-fuchsia-200 border border-fuchsia-400/50'
                    : 'bg-white/10 text-slate-300'
                }`}
              >
                {isShadow ? 'Forma Ombra' : 'Forma Base'}
              </span>
              <div className="font-display text-xs font-bold text-white leading-tight mt-0.5">
                {isShadow ? ch.shadowName : ch.baseName}
              </div>
              <div className="text-[10px] text-slate-400 truncate">{self.name}</div>
            </div>
          </div>

          {/* Physical Rotary Dials (HP + Shadow Energy — mirrors Base/Shadow side swap!) */}
          <div
            className={`flex items-center justify-around my-1.5 py-1 rounded-xl bg-black/35 border border-white/10 ${
              isShadow ? 'flex-row' : 'flex-row-reverse'
            }`}
          >
            <RotaryDial
              value={self.hp}
              max={self.maxHp}
              color="hp"
              label="PS"
              icon={<Heart className="w-2.5 h-2.5 fill-emerald-400 text-emerald-400" />}
            />
            <div className="h-9 w-px bg-white/10" />
            <RotaryDial
              value={self.shadowEnergy}
              max={shadowCap}
              color="shadow"
              label="Ombra"
              icon={<Flame className="w-2.5 h-2.5 fill-fuchsia-400 text-fuchsia-400" />}
            />
          </div>

          {/* Shadow Ability Button or Base Transform Hint */}
          {isShadow ? (
            <button
              type="button"
              disabled={!canUseShadowAbility}
              onClick={onActivateShadowAbility}
              onMouseEnter={() => {
                if (self.characterId === 'HAZE' && canUseShadowAbility) {
                  onHoverAttackRange({ originHexId: self.hexId, pattern: 'R0_1', mode: 'haze' });
                }
              }}
              onMouseLeave={() => onHoverAttackRange(null)}
              title={ch.shadowAbilityDescription}
              className={`w-full py-1.5 px-2 rounded-lg text-[10.5px] font-bold flex items-center justify-center gap-1 transition-all ${
                canUseShadowAbility
                  ? 'bg-gradient-to-r from-fuchsia-500 to-purple-500 text-white shadow-[0_0_16px_rgba(217,70,239,0.65)] hover:brightness-110 cursor-pointer'
                  : 'bg-white/5 text-slate-400 border border-white/10 cursor-not-allowed'
              }`}
            >
              <Zap className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {canUseShadowAbility
                  ? `${ch.shadowAbilityName} (0 PA)`
                  : `5/5 · ${ch.shadowAbilityName}`}
              </span>
            </button>
          ) : (
            <div className="text-[9.5px] text-slate-300 bg-black/40 rounded-lg px-2 py-1 border border-white/10 text-center">
              <strong className="text-fuchsia-300">3/3 Ombra</strong> in Fase 3 &rarr; Forma Ombra!
            </div>
          )}
        </motion.div>
      </div>

      {/* Center: 5-Slot Spell Book */}
      <div className="flex-1 flex flex-col gap-1.5 min-w-0">
        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-200">
            Libro degli Incantesimi ({self.spellBook.length}/{MAX_SPELLBOOK_SIZE})
          </span>
          <span className="text-[10px] text-slate-400">
            Passa il mouse sugli Incantesimi di Attacco per evidenziare la gittata
          </span>
        </div>

        <div className="grid grid-cols-5 gap-2">
          {self.spellBook.map((card) => {
            if (card.hidden) {
              return <CardView key={card.instanceId} hidden />;
            }
            const def = getCardDef(card.cardId);
            const alreadyCast = state.turn.castCardInstanceIdsThisTurn.includes(card.instanceId);
            const isResource = def.kind === 'RESOURCE';
            const isCounter = def.kind === 'COUNTERSPELL';
            const isSpell = def.kind === 'ATTACK_SPELL' || def.kind === 'CONVERSION_SPELL';
            const canClick =
              isMyTurn &&
              !isCounter &&
              (isResource || (isSpell && !alreadyCast && ap >= 1));

            return (
              <CardView
                key={card.instanceId}
                cardId={card.cardId}
                disabled={isSpell && alreadyCast}
                highlight={isCounter ? 'secret' : canClick ? 'playable' : 'none'}
                badgeText={
                  isCounter
                    ? 'Segreta (solo tu)'
                    : alreadyCast
                      ? 'Già lanciato'
                      : isResource && isMyTurn
                        ? 'Usa gratis (0 PA)'
                        : undefined
                }
                onClick={canClick ? () => onSpellBookCardClick(card.instanceId, card.cardId) : undefined}
                onMouseEnter={() => {
                  if (def.kind === 'ATTACK_SPELL') {
                    onHoverAttackRange({
                      originHexId: self.hexId,
                      pattern: def.range,
                      mode: 'attack',
                    });
                  }
                }}
                onMouseLeave={() => onHoverAttackRange(null)}
              />
            );
          })}

          {Array.from({ length: Math.max(0, MAX_SPELLBOOK_SIZE - self.spellBook.length) }).map(
            (_, idx) => (
              <div
                key={`empty-slot-${idx}`}
                className="w-full h-[170px] rounded-xl border border-dashed border-purple-400/25 bg-black/25 shadow-inner flex flex-col items-center justify-center text-center p-2.5"
              >
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Slot Vuoto
                </span>
                <span className="text-[9px] text-slate-600 mt-1">
                  Raccogli carte sugli esagoni esterni
                </span>
              </div>
            ),
          )}
        </div>
      </div>

      {/* Right: Dedicated Permanent Companion Slot */}
      <div className="w-[162px] shrink-0 flex flex-col gap-1.5 border-l border-white/10 pl-2.5">
        <div className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-fuchsia-300">
          <Sparkles className="w-3.5 h-3.5" />
          Slot Compagno
        </div>

        {self.companion && companionDef ? (
          <CardView
            cardId={self.companion.cardId}
            highlight={companionActiveAction?.available ? 'playable' : 'none'}
            onClick={
              companionActiveAction?.available
                ? () => onActivateCompanionAbility(companionActiveAction.ability)
                : undefined
            }
            badgeText={
              companionActiveAction
                ? companionActiveAction.available
                  ? companionActiveAction.label
                  : 'Usato questo turno'
                : 'Passiva Sempre Attiva'
            }
          />
        ) : (
          <div className="w-full h-[170px] rounded-xl border border-dashed border-fuchsia-400/30 bg-fuchsia-950/15 shadow-inner flex flex-col items-center justify-center text-center p-3">
            <Sparkles className="w-6 h-6 text-fuchsia-500/40 mb-2" />
            <span className="text-[11px] font-semibold text-fuchsia-300/75">
              Nessun Compagno
            </span>
            <span className="text-[9.5px] text-slate-500 mt-1">
              Si sblocca trasformandoti in Forma Ombra
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
