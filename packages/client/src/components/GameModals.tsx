import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  canAffordCost,
  CHARACTER_BY_ID,
  getActiveHexTiles,
  getAdjacentHexIds,
  getCardDef,
  getConversionOutputs,
  HEX_BY_ID,
  HEX_TILES,
  isGem,
  isHexInRange,
  isOrb,
  isSpellCardDef,
  RESOURCE_LABELS_IT,
} from '@umbra-hex/engine';
import type {
  AttackSpellCardDef,
  ClientGameState,
  ConversionSpellCardDef,
  ExpansionId,
  GameAction,
  HexId,
} from '@umbra-hex/engine';
import { BookOpen, Clock, ShieldAlert, Sparkles, Trophy, X, Zap } from 'lucide-react';
import { CardView } from './CardView';
import { CharacterAvatar, ResourceIcon } from './Icons';

function useCountdownMs(expiresAt?: number): number {
  const [remaining, setRemaining] = useState(() =>
    expiresAt ? Math.max(0, expiresAt - Date.now()) : 0,
  );
  useEffect(() => {
    if (!expiresAt) return;
    const tick = () => setRemaining(Math.max(0, expiresAt - Date.now()));
    tick();
    const id = setInterval(tick, 100);
    return () => clearInterval(id);
  }, [expiresAt]);
  return remaining;
}

/**
 * Dramatic 10-second Counterspell Reaction Overlay.
 */
export function CounterspellModal({
  state,
  selfPlayerId,
  onDispatch,
}: {
  state: ClientGameState;
  selfPlayerId: string;
  onDispatch: (action: GameAction) => void;
}) {
  const pending = state.pendingAttack;
  const remainingMs = useCountdownMs(pending?.expiresAt);
  const [selectedCtrId, setSelectedCtrId] = useState<string | null>(null);
  const [passoDest, setPassoDest] = useState<HexId | null>(null);

  if (!pending || pending.currentResponderId !== selfPlayerId) {
    return null;
  }

  const self = state.players.find((p) => p.id === selfPlayerId)!;
  const attacker = state.players.find((p) => p.id === pending.attackerId);
  const spellDef = getCardDef(pending.spellCardId);
  const eligibleCards = self.spellBook.filter(
    (c): c is { hidden: false; instanceId: string; cardId: string } =>
      !c.hidden && pending.eligibleCounterspellInstanceIds.includes(c.instanceId),
  );

  const selectedCard = eligibleCards.find((c) => c.instanceId === selectedCtrId);
  const needsFugaHex = selectedCard?.cardId === 'CTR_FUGA';
  const adjHexes = getAdjacentHexIds(self.hexId, state.activeHexIds);
  const seconds = (remainingMs / 1000).toFixed(1);
  const pct = Math.min(100, (remainingMs / 10_000) * 100);

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div
        initial={{ scale: 0.92, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="max-w-2xl w-full rounded-2xl border-2 border-amber-400/75 bg-[#150e24] p-6 shadow-[0_0_50px_rgba(251,191,36,0.3)] space-y-5"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center">
              <ShieldAlert className="w-6 h-6 text-amber-300" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-widest text-amber-300">
                Finestra di Reazione — Controincantesimo!
              </div>
              <h2 className="font-display text-2xl font-bold text-white">
                {attacker?.name} lancia {spellDef.name} ({pending.baseDamage} DANNI base)
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-400/40 font-mono text-sm font-bold text-amber-200">
            <Clock className="w-4 h-4" />
            {seconds}s
          </div>
        </div>

        {/* Countdown Progress Bar */}
        <div className="h-2 rounded-full bg-black/50 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-amber-400 to-rose-500 transition-all duration-100"
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Eligible Counterspells */}
        <div className="flex items-center justify-center gap-4 flex-wrap">
          {eligibleCards.map((c) => (
            <CardView
              key={c.instanceId}
              cardId={c.cardId}
              highlight={selectedCtrId === c.instanceId ? 'selected' : 'playable'}
              onClick={() => {
                setSelectedCtrId(c.instanceId);
                setPassoDest(null);
              }}
            />
          ))}
        </div>

        {/* Adjacent hex chooser for Fuga! */}
        {needsFugaHex && (
          <div className="rounded-xl bg-black/40 border border-fuchsia-400/35 p-3 space-y-2">
            <div className="text-xs font-bold text-fuchsia-200">
              Scegli la tessera adiacente verso cui fuggire con Fuga! (subirai comunque i DANNI):
            </div>
            <div className="flex flex-wrap gap-2">
              {adjHexes.map((hexId) => (
                <button
                  key={hexId}
                  type="button"
                  onClick={() => setPassoDest(hexId)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                    passoDest === hexId
                      ? 'bg-fuchsia-500 text-white border-fuchsia-300'
                      : 'bg-white/5 text-slate-200 border-white/15 hover:border-fuchsia-400/50'
                  }`}
                >
                  {HEX_BY_ID[hexId].name}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={() =>
              onDispatch({ type: 'RESPOND_COUNTERSPELL', counterspellInstanceId: null })
            }
            className="px-5 py-2.5 rounded-xl text-sm font-bold bg-white/10 hover:bg-white/20 text-slate-200 cursor-pointer"
          >
            Passa
          </button>
          <button
            type="button"
            disabled={!selectedCtrId || (needsFugaHex && !passoDest)}
            onClick={() =>
              onDispatch({
                type: 'RESPOND_COUNTERSPELL',
                counterspellInstanceId: selectedCtrId,
                ...(needsFugaHex && passoDest ? { destinationHexId: passoDest } : {}),
              })
            }
            className="px-6 py-2.5 rounded-xl text-sm font-extrabold bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 disabled:opacity-40 cursor-pointer shadow-lg"
          >
            Attiva Controincantesimo
          </button>
        </div>
      </motion.div>
    </div>
  );
}

/**
 * Shadow Form Transformation & Companion Portal Picker Modal.
 */
export function ShadowTransformModal({
  state,
  selfPlayerId,
  onDispatch,
}: {
  state: ClientGameState;
  selfPlayerId: string;
  onDispatch: (action: GameAction) => void;
}) {
  if (
    state.phase !== 'AWAITING_COMPANION_CHOICE' ||
    state.pendingCompanionChoice?.playerId !== selfPlayerId
  ) {
    return null;
  }

  const self = state.players.find((p) => p.id === selfPlayerId)!;
  const ch = CHARACTER_BY_ID[self.characterId];

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="max-w-3xl w-full rounded-2xl border-2 border-fuchsia-400/80 bg-gradient-to-b from-[#1e0f35] to-[#10091c] p-6 shadow-[0_0_60px_rgba(217,70,239,0.4)] space-y-5 text-center"
      >
        <div className="flex flex-col items-center gap-2">
          <CharacterAvatar characterId={self.characterId} form="SHADOW" size={76} />
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-fuchsia-300">
            <Sparkles className="w-4 h-4" /> Trasformazione in Forma Ombra!
          </div>
          <h2 className="font-display text-3xl font-extrabold text-white">
            {ch.shadowName}
          </h2>
          <p className="text-xs text-slate-300 max-w-lg">
            Hai sbloccato la tua Capacità Personaggio: {ch.shadowAbilityDescription} Scegli ora 1 Compagno permanente dal Portale Compagno:
          </p>
        </div>

        <div className="flex items-center justify-center gap-4 flex-wrap">
          {state.companionPortal.map((card) => (
            <CardView
              key={card.instanceId}
              cardId={card.cardId}
              highlight="playable"
              badgeText="Clicca per Evocare"
              onClick={() =>
                onDispatch({
                  type: 'CHOOSE_COMPANION',
                  companionInstanceId: card.instanceId,
                })
              }
            />
          ))}
        </div>
      </motion.div>
    </div>
  );
}

/**
 * Cervo Folgorante Bonus Damage Modal.
 */
export function CervoModal({
  state,
  selfPlayerId,
  onDispatch,
}: {
  state: ClientGameState;
  selfPlayerId: string;
  onDispatch: (action: GameAction) => void;
}) {
  if (
    state.phase !== 'AWAITING_CERVO_TRIGGER' ||
    state.pendingCervo?.attackerId !== selfPlayerId
  ) {
    return null;
  }

  const targets = state.players.filter((p) =>
    state.pendingCervo!.eligibleTargetIds.includes(p.id),
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="max-w-md w-full rounded-2xl border border-fuchsia-400/60 bg-[#150e24] p-5 space-y-4 shadow-2xl">
        <div className="flex items-center gap-2 text-fuchsia-300 font-display font-bold text-lg">
          <Zap className="w-5 h-5" />
          Cervo Folgorante — Bonus +2 DANNI
        </div>
        <p className="text-xs text-slate-300">
          Puoi spendere 1 Gemma dalla tua Riserva per infliggere 2 DANNI bonus a un avversario su una tessera adiacente:
        </p>
        <div className="space-y-2">
          {targets.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() =>
                onDispatch({
                  type: 'RESOLVE_CERVO_TRIGGER',
                  activate: true,
                  targetPlayerId: t.id,
                })
              }
              className="w-full flex items-center justify-between p-2.5 rounded-xl bg-rose-500/20 border border-rose-400/40 hover:bg-rose-500/35 text-white text-xs font-bold cursor-pointer"
            >
              <span>
                Colpisci {t.name} ({HEX_BY_ID[t.hexId].name})
              </span>
              <span className="text-rose-200">{t.hp} PS &rarr; {Math.max(0, t.hp - 2)} PS</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => onDispatch({ type: 'RESOLVE_CERVO_TRIGGER', activate: false })}
          className="w-full py-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 text-xs font-bold cursor-pointer"
        >
          Salta (Conserva la Gemma)
        </button>
      </div>
    </div>
  );
}

/**
 * Guided Modal for Casting an Attack or Conversion Spell.
 */
export function CastSpellModal({
  state,
  selfPlayerId,
  spellInstanceId,
  cardId,
  onClose,
  onDispatch,
}: {
  state: ClientGameState;
  selfPlayerId: string;
  spellInstanceId: string;
  cardId: string;
  onClose: () => void;
  onDispatch: (action: GameAction) => void;
}) {
  const def = getCardDef(cardId);
  const self = state.players.find((p) => p.id === selfPlayerId)!;
  const [tierIndex, setTierIndex] = useState(0);
  const [selectedMultiHexes, setSelectedMultiHexes] = useState<HexId[]>([]);
  const [sourcePoolItemId, setSourcePoolItemId] = useState<string | null>(null);
  const [secondSourcePoolItemId, setSecondSourcePoolItemId] = useState<string | null>(null);
  const [targetGemColor, setTargetGemColor] = useState<'RED_GEM' | 'BLUE_GEM'>('RED_GEM');
  const [targetOrbColor, setTargetOrbColor] = useState<'RED_ORB' | 'BLUE_ORB'>('RED_ORB');
  const [ravenSpendOrb, setRavenSpendOrb] = useState(false);

  if (def.kind === 'ATTACK_SPELL') {
    const atk = def as AttackSpellCardDef;
    const selectedTier = atk.tiers[tierIndex] ?? atk.tiers[0]!;
    const affordable = canAffordCost(state.turn.resourcePool, selectedTier.cost);
    const maxTargets = selectedTier.maxTargets ?? 1;
    const validOpponents = state.players.filter(
      (p) => !p.eliminated && p.id !== self.id && isHexInRange(self.hexId, p.hexId, atk.range),
    );
    const activeTiles = state.activeHexIds.map((id) => HEX_BY_ID[id]);
    const validHexes = activeTiles.filter(
      (t) =>
        isHexInRange(self.hexId, t.id, atk.range) &&
        state.players.some((p) => !p.eliminated && p.id !== self.id && p.hexId === t.id),
    );

    const toggleMultiHex = (hexId: HexId) => {
      setSelectedMultiHexes((prev) => {
        if (prev.includes(hexId)) return prev.filter((h) => h !== hexId);
        if (prev.length >= maxTargets) return [...prev.slice(1), hexId];
        return [...prev, hexId];
      });
    };

    return (
      <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="max-w-lg w-full rounded-2xl border border-rose-400/50 bg-[#150e24] p-5 space-y-4 shadow-2xl">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold text-white">
              Lancia {atk.name} (1 PA)
            </h3>
            <button type="button" onClick={onClose} className="text-slate-400 hover:text-white cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
          <p className="text-xs text-slate-300">{atk.description}</p>

          {atk.tiers.length > 1 && (
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-slate-200">Scegli potenza / spesa:</div>
              <div
                className={`grid gap-2 ${
                  atk.tiers.length >= 4
                    ? 'grid-cols-4'
                    : atk.tiers.length === 3
                      ? 'grid-cols-3'
                      : 'grid-cols-2'
                }`}
              >
                {atk.tiers.map((tier, idx) => {
                  const canPay = canAffordCost(state.turn.resourcePool, tier.cost);
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={!canPay}
                      onClick={() => {
                        setTierIndex(idx);
                        setSelectedMultiHexes((prev) => prev.slice(0, tier.maxTargets ?? 1));
                      }}
                      className={`p-2 rounded-xl border text-xs font-bold transition-all cursor-pointer disabled:opacity-35 ${
                        tierIndex === idx
                          ? 'bg-rose-500/30 border-rose-400 text-white'
                          : 'bg-black/30 border-white/10 text-slate-300'
                      }`}
                    >
                      <div>{idx + 1} Gemm{idx === 0 ? 'a' : 'e'}</div>
                      <div className="text-rose-300 text-sm">
                        {atk.targetMode === 'MULTI_HEX_TILE'
                          ? `${tier.damage} × ${tier.maxTargets ?? 1} Es.`
                          : `${tier.damage} DANNI`}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {!affordable ? (
            <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-500/40 text-xs text-rose-200">
              Risorse insufficienti nella tua Riserva per lanciare questo Incantesimo.
            </div>
          ) : atk.targetMode === 'SINGLE_OPPONENT' ? (
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-200">Scegli un avversario entro gittata:</div>
              {validOpponents.length === 0 ? (
                <div className="p-3 rounded-xl bg-black/40 text-xs text-slate-400">
                  Nessun avversario entro gittata ({atk.range}). Prova a Viaggiare prima!
                </div>
              ) : (
                validOpponents.map((opp) => (
                  <button
                    key={opp.id}
                    type="button"
                    onClick={() => {
                      onDispatch({
                        type: 'CAST_ATTACK_SPELL',
                        spellInstanceId,
                        tierIndex,
                        targetPlayerId: opp.id,
                      });
                      onClose();
                    }}
                    className="w-full flex items-center justify-between p-2.5 rounded-xl bg-rose-500/20 border border-rose-400/45 hover:bg-rose-500/35 text-xs font-bold text-white cursor-pointer"
                  >
                    <span>
                      {opp.name} — {HEX_BY_ID[opp.hexId].name}
                    </span>
                    <span className="text-rose-200">
                      {opp.hp} PS · {selectedTier.damage} DANNI base
                    </span>
                  </button>
                ))
              )}
            </div>
          ) : atk.targetMode === 'MULTI_HEX_TILE' ? (
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-200">
                Seleziona fino a {maxTargets} tesser{maxTargets === 1 ? 'a' : 'e'} esagono bersaglio ({selectedMultiHexes.length}/{maxTargets}):
              </div>
              {validHexes.length === 0 ? (
                <div className="p-3 rounded-xl bg-black/40 text-xs text-slate-400">
                  Nessuna tessera con avversari entro gittata ({atk.range}).
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    {validHexes.map((tile) => {
                      const enemies = state.players
                        .filter((p) => !p.eliminated && p.id !== self.id && p.hexId === tile.id)
                        .map((p) => p.name)
                        .join(', ');
                      const selected = selectedMultiHexes.includes(tile.id);
                      return (
                        <button
                          key={tile.id}
                          type="button"
                          onClick={() => toggleMultiHex(tile.id)}
                          className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-xs font-bold cursor-pointer transition-all ${
                            selected
                              ? 'bg-rose-500/40 border-rose-300 text-white shadow'
                              : 'bg-rose-500/15 border-rose-400/35 text-slate-200 hover:bg-rose-500/25'
                          }`}
                        >
                          <span>{tile.name}</span>
                          <span className="text-rose-200">Colpisce: {enemies}</span>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    disabled={selectedMultiHexes.length === 0}
                    onClick={() => {
                      onDispatch({
                        type: 'CAST_ATTACK_SPELL',
                        spellInstanceId,
                        tierIndex,
                        targetHexIds: selectedMultiHexes,
                      });
                      onClose();
                    }}
                    className="w-full py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 disabled:opacity-40 text-white text-xs font-extrabold cursor-pointer"
                  >
                    Lancia su {selectedMultiHexes.length} tesser{selectedMultiHexes.length === 1 ? 'a' : 'e'} ({selectedTier.damage} DANNI ciascuna)
                  </button>
                </>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-200">Scegli una tessera esagono bersaglio:</div>
              {validHexes.length === 0 ? (
                <div className="p-3 rounded-xl bg-black/40 text-xs text-slate-400">
                  Nessuna tessera con avversari entro gittata ({atk.range}).
                </div>
              ) : (
                validHexes.map((tile) => {
                  const enemies = state.players
                    .filter((p) => !p.eliminated && p.id !== self.id && p.hexId === tile.id)
                    .map((p) => p.name)
                    .join(', ');
                  return (
                    <button
                      key={tile.id}
                      type="button"
                      onClick={() => {
                        onDispatch({
                          type: 'CAST_ATTACK_SPELL',
                          spellInstanceId,
                          tierIndex,
                          targetHexId: tile.id,
                        });
                        onClose();
                      }}
                      className="w-full flex items-center justify-between p-2.5 rounded-xl bg-rose-500/20 border border-rose-400/45 hover:bg-rose-500/35 text-xs font-bold text-white cursor-pointer"
                    >
                      <span>{tile.name}</span>
                      <span className="text-rose-200">Colpisce: {enemies}</span>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (def.kind === 'CONVERSION_SPELL') {
    const conv = def as ConversionSpellCardDef;
    const needsTwoInputs =
      conv.conversionKind === 'TWO_GEMS_TO_SHADOW' ||
      conv.conversionKind === 'TWO_ORBS_TO_SHADOW' ||
      conv.conversionKind === 'TWO_ORBS_TO_GEM_FORTIFY';

    const needsGemChoice =
      conv.conversionKind === 'CURSED_TO_GEM' ||
      conv.conversionKind === 'SHADOW_TO_TWO_GEMS' ||
      conv.conversionKind === 'SHADOW_TO_GEM_CLEAR_SCORCH' ||
      conv.conversionKind === 'TWO_ORBS_TO_GEM_FORTIFY' ||
      conv.conversionKind === 'SHADOW_TO_GEM_FORTIFY';

    const needsOrbChoice = conv.conversionKind === 'SHADOW_TO_TWO_ORBS';

    const validItems = state.turn.resourcePool.filter((i) => {
      switch (conv.conversionKind) {
        case 'CURSED_TO_GEM':
          return i.resource === 'CURSED_CRYSTAL';
        case 'GEM_TO_ORB':
        case 'DUPLICATE_GEM':
        case 'TWO_GEMS_TO_SHADOW':
        case 'GEM_TO_ORB_CLEAR_ADJ_SCORCH':
          return isGem(i.resource);
        case 'ORB_TO_GEM':
        case 'DUPLICATE_ORB':
        case 'TWO_ORBS_TO_SHADOW':
        case 'TWO_ORBS_TO_GEM_FORTIFY':
          return isOrb(i.resource);
        case 'GEM_SWAP':
          return i.resource === 'RED_GEM' || i.resource === 'BLUE_GEM';
        case 'ORB_SWAP':
          return i.resource === 'RED_ORB' || i.resource === 'BLUE_ORB';
        case 'BLUE_ORB_GEM_SWAP':
          return i.resource === 'BLUE_ORB' || i.resource === 'BLUE_GEM';
        case 'RED_ORB_GEM_SWAP':
          return i.resource === 'RED_ORB' || i.resource === 'RED_GEM';
        case 'DUPLICATE_SHADOW':
        case 'SHADOW_TO_TWO_GEMS':
        case 'SHADOW_TO_TWO_ORBS':
        case 'SHADOW_TO_GEM_CLEAR_SCORCH':
        case 'SHADOW_TO_GEM_FORTIFY':
          return i.resource === 'SHADOW_FRAGMENT';
      }
    });

    const selectedItem = validItems.find((i) => i.id === sourcePoolItemId) ?? null;
    const selectedSecond = needsTwoInputs
      ? validItems.find((i) => i.id === secondSourcePoolItemId && i.id !== sourcePoolItemId) ?? null
      : null;
    const chosenTarget = needsGemChoice
      ? targetGemColor
      : needsOrbChoice
        ? targetOrbColor
        : undefined;
    const hasRaven = self.companion?.cardId === 'COMP_CORVO_CURATIVO';
    const canOfferRaven = (() => {
      if (!hasRaven || self.hp >= self.maxHp || !selectedItem) return false;
      if (needsTwoInputs && !selectedSecond) return false;
      const outputs =
        getConversionOutputs(conv.conversionKind, selectedItem.resource, chosenTarget) ?? [];
      const otherOrb = state.turn.resourcePool.some(
        (p) => p.id !== selectedItem.id && p.id !== selectedSecond?.id && isOrb(p.resource),
      );
      return otherOrb || outputs.some((r) => isOrb(r));
    })();

    const toggleConvItem = (itemId: string) => {
      setRavenSpendOrb(false);
      if (!needsTwoInputs) {
        setSourcePoolItemId(itemId);
        return;
      }
      if (sourcePoolItemId === itemId) {
        setSourcePoolItemId(secondSourcePoolItemId);
        setSecondSourcePoolItemId(null);
      } else if (secondSourcePoolItemId === itemId) {
        setSecondSourcePoolItemId(null);
      } else if (!sourcePoolItemId) {
        setSourcePoolItemId(itemId);
      } else {
        setSecondSourcePoolItemId(itemId);
      }
    };

    const enoughValid = needsTwoInputs ? validItems.length >= 2 : validItems.length >= 1;
    const canConfirm = Boolean(sourcePoolItemId && (!needsTwoInputs || secondSourcePoolItemId));

    return (
      <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-2xl border border-teal-400/50 bg-[#140e24] p-5 space-y-4 shadow-2xl">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold text-white">
              Lancia {conv.name} (1 PA)
            </h3>
            <button type="button" onClick={onClose} className="text-slate-400 hover:text-white cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
          <p className="text-xs text-slate-300">{conv.description}</p>

          {!enoughValid ? (
            <div className="p-3 rounded-xl bg-black/40 text-xs text-slate-400">
              {needsTwoInputs
                ? 'Servono almeno 2 risorse compatibili nella tua Riserva.'
                : 'Nessuna risorsa compatibile nella tua Riserva.'}
            </div>
          ) : (
            <div className="space-y-3">
              {needsTwoInputs && (
                <div className="text-[11px] text-teal-200 font-semibold">
                  Seleziona 2 risorse da convertire ({(sourcePoolItemId ? 1 : 0) + (secondSourcePoolItemId ? 1 : 0)}/2):
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                {validItems.map((item) => {
                  const isPicked =
                    sourcePoolItemId === item.id || secondSourcePoolItemId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleConvItem(item.id)}
                      className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                        isPicked
                          ? 'bg-teal-500/30 border-teal-300 text-white'
                          : 'bg-black/35 border-white/15 text-slate-200'
                      }`}
                    >
                      <ResourceIcon kind={item.resource} size={18} />
                      {RESOURCE_LABELS_IT[item.resource]}
                    </button>
                  );
                })}
              </div>

              {needsGemChoice && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-300">Converti in:</span>
                  {(['RED_GEM', 'BLUE_GEM'] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setTargetGemColor(g)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer flex items-center gap-1 ${
                        targetGemColor === g
                          ? 'bg-teal-500/35 border-teal-300 text-white'
                          : 'bg-black/30 border-white/10 text-slate-300'
                      }`}
                    >
                      <ResourceIcon kind={g} size={15} />
                      {RESOURCE_LABELS_IT[g]}
                    </button>
                  ))}
                </div>
              )}

              {conv.conversionKind === 'SHADOW_TO_TWO_ORBS' && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-300">Converti in 2×:</span>
                  {(['RED_ORB', 'BLUE_ORB'] as const).map((o) => (
                    <button
                      key={o}
                      type="button"
                      onClick={() => setTargetOrbColor(o)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer flex items-center gap-1 ${
                        targetOrbColor === o
                          ? 'bg-teal-500/35 border-teal-300 text-white'
                          : 'bg-black/30 border-white/10 text-slate-300'
                      }`}
                    >
                      <ResourceIcon kind={o} size={15} />
                      {RESOURCE_LABELS_IT[o]}
                    </button>
                  ))}
                </div>
              )}

              {canOfferRaven && (
                <label className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-xs text-emerald-100 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ravenSpendOrb}
                    onChange={(e) => setRavenSpendOrb(e.target.checked)}
                    className="accent-emerald-400"
                  />
                  <span>
                    <strong>Corvo Curativo:</strong> spendi 1 Sfera per recuperare +1 PS ({self.hp} &rarr; {Math.min(self.maxHp, self.hp + 1)})
                  </span>
                </label>
              )}

              <button
                type="button"
                disabled={!canConfirm}
                onClick={() => {
                  if (!sourcePoolItemId) return;
                  onDispatch({
                    type: 'CAST_CONVERSION_SPELL',
                    spellInstanceId,
                    sourcePoolItemId,
                    ...(needsTwoInputs && secondSourcePoolItemId
                      ? { secondSourcePoolItemId }
                      : {}),
                    ...(chosenTarget ? { targetResource: chosenTarget } : {}),
                    ...(canOfferRaven && ravenSpendOrb ? { ravenSpendOrb: true } : {}),
                  });
                  onClose();
                }}
                className="w-full py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-40 text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                Conferma Conversione
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return null;
}

/**
 * Guided Modal for Collect when a Lv.1/Lv.2 Sacrifice or 5/5 Full-Book Discard is required.
 */
export function CollectChoiceModal({
  state,
  selfPlayerId,
  requiredSacrificeLevel,
  requiresDiscard,
  onClose,
  onDispatch,
}: {
  state: ClientGameState;
  selfPlayerId: string;
  requiredSacrificeLevel?: 1 | 2;
  requiresDiscard: boolean;
  onClose: () => void;
  onDispatch: (action: GameAction) => void;
}) {
  const self = state.players.find((p) => p.id === selfPlayerId)!;
  const visibleBook = self.spellBook.filter(
    (c): c is { hidden: false; instanceId: string; cardId: string } => !c.hidden,
  );

  const candidates = requiredSacrificeLevel
    ? visibleBook.filter((c) => {
        const d = getCardDef(c.cardId);
        return isSpellCardDef(d) && d.level === requiredSacrificeLevel;
      })
    : visibleBook.filter((c) => getCardDef(c.cardId).kind !== 'COUNTERSPELL');

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="max-w-lg w-full rounded-2xl border border-fuchsia-400/50 bg-[#150e24] p-5 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-white">
            {requiredSacrificeLevel
              ? `Sacrifica 1 Incantesimo di Livello ${requiredSacrificeLevel}`
              : 'Libro Pieno (5/5) — Scarta 1 Carta'}
          </h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {candidates.length === 0 ? (
          <p className="text-xs text-rose-300">
            {requiredSacrificeLevel
              ? `Non hai nessun Incantesimo di Livello ${requiredSacrificeLevel} da sacrificare.`
              : 'Non hai nessuna carta Incantesimo o Risorsa da scartare (i Controincantesimi non possono essere scartati).'}
          </p>
        ) : (
          <div className="space-y-2">
            {candidates.map((c) => {
              const def = getCardDef(c.cardId);
              return (
                <button
                  key={c.instanceId}
                  type="button"
                  onClick={() => {
                    onDispatch({
                      type: 'COLLECT',
                      ...(requiredSacrificeLevel
                        ? { sacrificeSpellInstanceId: c.instanceId }
                        : requiresDiscard
                          ? { discardInstanceId: c.instanceId }
                          : {}),
                    });
                    onClose();
                  }}
                  className="w-full flex items-center justify-between p-2.5 rounded-xl bg-white/5 border border-white/15 hover:border-fuchsia-400 text-left text-xs cursor-pointer"
                >
                  <div>
                    <div className="font-bold text-white">{def.name}</div>
                    <div className="text-[11px] text-slate-400">{def.description}</div>
                  </div>
                  <span className="text-fuchsia-300 font-bold ml-3 shrink-0">Scegli</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Polpo Occulto (Occult Octo) Protect Bonus Target Modal.
 */
export function OctoProtectModal({
  state,
  selfPlayerId,
  onClose,
  onDispatch,
}: {
  state: ClientGameState;
  selfPlayerId: string;
  onClose: () => void;
  onDispatch: (action: GameAction) => void;
}) {
  const self = state.players.find((p) => p.id === selfPlayerId)!;
  const occupiedAdjacent = getAdjacentHexIds(self.hexId, state.activeHexIds).filter((hexId) =>
    state.players.some((p) => !p.eliminated && p.id !== self.id && p.hexId === hexId),
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="max-w-md w-full rounded-2xl border border-fuchsia-400/60 bg-[#150e24] p-5 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-fuchsia-300 font-display font-bold text-lg">
            <Zap className="w-5 h-5" />
            Polpo Occulto — Proteggi + 1 DANNO
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-xs text-slate-300">
          Rimuovi 1 Cristallo Maledetto e scegli una tessera esagono adiacente a cui infliggere 1 DANNO:
        </p>
        <div className="space-y-2">
          {occupiedAdjacent.map((hexId) => {
            const enemies = state.players
              .filter((p) => !p.eliminated && p.id !== self.id && p.hexId === hexId)
              .map((p) => p.name)
              .join(', ');
            return (
              <button
                key={hexId}
                type="button"
                onClick={() => {
                  onDispatch({ type: 'PROTECT', targetHexId: hexId });
                  onClose();
                }}
                className="w-full flex items-center justify-between p-2.5 rounded-xl bg-fuchsia-500/20 border border-fuchsia-400/45 hover:bg-fuchsia-500/35 text-xs font-bold text-white cursor-pointer"
              >
                <span>{HEX_BY_ID[hexId].name}</span>
                <span className="text-fuchsia-200">1 DANNO a: {enemies}</span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => {
            onDispatch({ type: 'PROTECT' });
            onClose();
          }}
          className="w-full py-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 text-xs font-bold cursor-pointer"
        >
          Proteggi senza colpire
        </button>
      </div>
    </div>
  );
}

/**
 * Nuzzle il Selvaggio X Picker Modal.
 */
export function NuzzleModal({
  maxX,
  onClose,
  onConfirm,
}: {
  maxX: number;
  onClose: () => void;
  onConfirm: (x: number) => void;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="max-w-sm w-full rounded-2xl border border-purple-400/60 bg-[#150e24] p-5 space-y-4 text-center">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-white">Furia dei Rovi (Nuzzle)</h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-xs text-slate-300">
          Scegli X: perdi X PS e infliggi X DANNI a ogni avversario!
        </p>
        <div className="grid grid-cols-4 gap-2">
          {[1, 2, 3, 4].map((val) => (
            <button
              key={val}
              type="button"
              disabled={val > maxX}
              onClick={() => onConfirm(val)}
              className="py-3 rounded-xl bg-purple-500/25 border border-purple-400/50 hover:bg-purple-500/45 disabled:opacity-30 font-display text-xl font-bold text-white cursor-pointer"
            >
              {val}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Italian Rules Reference Modal (Carta Consultazione + Tessere Esagono).
 */
export function RulesModal({
  onClose,
  enabledExpansions = [],
}: {
  onClose: () => void;
  enabledExpansions?: readonly ExpansionId[];
}) {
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

  const displayedTiles =
    enabledExpansions.length > 0 ? getActiveHexTiles(enabledExpansions) : HEX_TILES;
  const showIce = enabledExpansions.length === 0 || enabledExpansions.includes('ICE_STORM');
  const showMolten = enabledExpansions.length === 0 || enabledExpansions.includes('MOLTEN_ROCK');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Carta Consultazione"
      onClick={onClose}
      className="fixed inset-0 z-40 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-w-2xl w-full max-h-[85vh] overflow-y-auto rounded-2xl border border-purple-400/50 bg-[#140e24] p-6 space-y-5 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2 font-display text-xl font-bold text-white">
            <BookOpen className="w-5 h-5 text-fuchsia-300" />
            Carta Consultazione — Umbra Hex
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2 text-xs text-slate-300 leading-relaxed">
          <h4 className="font-bold uppercase tracking-wider text-fuchsia-300">
            Struttura del Turno (4 Punti Azione in Fase 2)
          </h4>
          <ul className="space-y-1.5 list-disc pl-5">
            <li><strong>Fase 1 (Automatica):</strong> Tiri i 5 dadi Risorsa (2 Rossi, 2 Blu, 1 Viola jolly) e attivi l&apos;effetto di inizio turno della tua tessera esagono.</li>
            <li><strong>Viaggiare (1 PA):</strong> Muoviti su un esagono adiacente (fino a 2 con Topo Saetta).</li>
            <li><strong>Lanciare un Incantesimo (1 PA + Risorse):</strong> Usa un Incantesimo di Attacco o Conversione (massimo 1 volta per carta per turno).</li>
            <li><strong>Ripetere il Tiro (1 PA):</strong> Ritira qualsiasi numero di dadi non Maledetti.</li>
            <li><strong>Proteggere (1 PA):</strong> Rimuovi 1 Cristallo Maledetto (ogni Cristallo rimasto infligge 1 DANNO in Fase 3).</li>
            <li><strong>Raccogliere (1 PA + Costo):</strong> Aggiungi al Libro (max 5 carte) la carta della tua tessera, oppure 1 Controincantesimo coperto su Deserto Polveroso (1 Gemma + 1 Sfera).</li>
            <li><strong>Ripristinare (1 PA):</strong> Scarta la carta della tessera attuale e pescane una nuova (bloccato su Runa Antica e Deserto Polveroso).</li>
            <li><strong>Fase 3 (Fine Turno):</strong> Assorbi i Frammenti Ombra rimasti (+1 Energia Ombra). A 3/3 in Forma Base ti trasformi in Forma Ombra ed evochi 1 Compagno dal Portale! Poi subisci 1 DANNO per ogni Cristallo Maledetto rimasto.</li>
          </ul>
        </div>

        {(showIce || showMolten) && (
          <div className="space-y-2 text-xs text-slate-300 leading-relaxed">
            <h4 className="font-bold uppercase tracking-wider text-cyan-300">
              Meccaniche delle Espansioni
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {showIce && (
                <div className="p-2.5 rounded-xl bg-cyan-950/35 border border-cyan-400/30 space-y-1">
                  <div className="font-display font-bold text-cyan-200">
                    ❄️ Tempesta di Ghiaccio (5–6 Giocatori)
                  </div>
                  <p className="text-[11px]">
                    <strong>Congelato:</strong> Non puoi Viaggiare fino alla fine del tuo turno.
                  </p>
                  <p className="text-[11px]">
                    <strong>Stordito:</strong> Tiri 4 dadi invece di 5 all&apos;inizio del prossimo turno (se stordito durante il tuo turno, perdi subito 1 risorsa).
                  </p>
                </div>
              )}
              {showMolten && (
                <div className="p-2.5 rounded-xl bg-orange-950/35 border border-orange-400/30 space-y-1">
                  <div className="font-display font-bold text-orange-200">
                    🔥 Roccia Fusa (fino a 8 Giocatori)
                  </div>
                  <p className="text-[11px]">
                    <strong>Bruciatura (2&rarr;1):</strong> Una tessera bruciata infligge 1 DANNO all&apos;applicazione, entrando e a fine turno (scongela invece di infliggere 1 DANNO ai nemici Congelati).
                  </p>
                  <p className="text-[11px]">
                    <strong>Fortificazione (2&rarr;1):</strong> Riduce di 1 i prossimi DANNI riducibili subiti.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="space-y-2 text-xs">
          <h4 className="font-bold uppercase tracking-wider text-emerald-300">
            Le {displayedTiles.length} Tessere Esagono
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {displayedTiles.map((t) => (
              <div key={t.id} className="p-2.5 rounded-xl bg-black/35 border border-white/10">
                <div className="font-display font-bold text-white" style={{ color: t.themeColor }}>
                  {t.name}
                </div>
                <div className="text-[11px] text-slate-300 mt-0.5">{t.description}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Victory Overlay when Game Ends.
 */
export function VictoryOverlay({
  state,
  isHost,
  onReturnToLobby,
}: {
  state: ClientGameState;
  isHost: boolean;
  onReturnToLobby: () => void;
}) {
  if (state.phase !== 'GAME_OVER') return null;
  const winner = state.players.find((p) => p.id === state.winnerId);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <motion.div
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="max-w-md w-full rounded-2xl border-2 border-amber-400/80 bg-gradient-to-b from-[#1e1233] to-[#0e0919] p-8 text-center shadow-[0_0_60px_rgba(251,191,36,0.35)] space-y-5"
      >
        <div className="w-16 h-16 mx-auto rounded-full bg-amber-500/20 border border-amber-400/50 flex items-center justify-center">
          <Trophy className="w-9 h-9 text-amber-300" />
        </div>
        {winner && (
          <div className="flex flex-col items-center gap-2">
            <CharacterAvatar characterId={winner.characterId} form={winner.form} size={72} />
            <div className="text-xs font-bold uppercase tracking-widest text-amber-300">
              Sommo Evocatore di Ombre
            </div>
            <h2 className="font-display text-3xl font-extrabold text-white">
              {winner.name} Vince!
            </h2>
            <p className="text-xs text-slate-300">
              Sopravvissuto con {winner.hp}/{winner.maxHp} PS al Turno {state.turn.turnNumber}.
            </p>
          </div>
        )}
        {isHost ? (
          <button
            type="button"
            onClick={onReturnToLobby}
            className="w-full py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 cursor-pointer shadow-lg"
          >
            Torna alla Lobby per Rivincita
          </button>
        ) : (
          <p className="text-xs text-slate-400">
            In attesa che l&apos;host avvii una nuova partita...
          </p>
        )}
      </motion.div>
    </div>
  );
}
