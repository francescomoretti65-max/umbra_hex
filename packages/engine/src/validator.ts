import {
  COUNTERSPELL_COLLECT_COST,
  getCardDef,
  isSpellCardDef,
} from './cards.js';
import {
  MAX_SPELLBOOK_SIZE,
  SHADOW_FORM_SHADOW_CAP,
} from './characters.js';
import {
  HEX_BY_ID,
  hexIdDistance,
  isHexInRange,
} from './hex.js';
import {
  canAffordCost,
  gemToSameColorOrb,
  isGem,
  isOrb,
  orbToSameColorGem,
  solveResourcePayment,
} from './resources.js';
import type {
  ActionErrorCode,
  ConversionKind,
  FullGameState,
  GameAction,
  HexId,
  PoolItem,
  ResourceType,
  ValidationResult,
} from './types.js';

function fail(code: ActionErrorCode, message: string): ValidationResult {
  return { ok: false, code, message };
}

function ok(): ValidationResult {
  return { ok: true };
}

function isActiveHexId(state: FullGameState, hexId: string): hexId is HexId {
  return hexId in HEX_BY_ID && state.activeHexIds.includes(hexId as HexId);
}

export function isTwoInputConversion(kind: ConversionKind): boolean {
  return (
    kind === 'TWO_GEMS_TO_SHADOW' ||
    kind === 'TWO_ORBS_TO_SHADOW' ||
    kind === 'TWO_ORBS_TO_GEM_FORTIFY'
  );
}

export function resolveConversionSecondItem(
  kind: ConversionKind,
  pool: readonly PoolItem[],
  firstItemId: string,
  explicitSecondId?: string,
): PoolItem | null {
  if (!isTwoInputConversion(kind)) return null;
  const matcher =
    kind === 'TWO_GEMS_TO_SHADOW'
      ? (r: ResourceType) => isGem(r)
      : (r: ResourceType) => isOrb(r);
  if (explicitSecondId) {
    if (explicitSecondId === firstItemId) return null;
    const found = pool.find((p) => p.id === explicitSecondId);
    return found && matcher(found.resource) ? found : null;
  }
  return pool.find((p) => p.id !== firstItemId && matcher(p.resource)) ?? null;
}

export function getConversionOutputs(
  kind: ConversionKind,
  source: ResourceType,
  targetResource?: 'RED_GEM' | 'BLUE_GEM' | 'RED_ORB' | 'BLUE_ORB',
): readonly ResourceType[] | null {
  switch (kind) {
    case 'CURSED_TO_GEM':
      if (source !== 'CURSED_CRYSTAL') return null;
      if (targetResource !== 'RED_GEM' && targetResource !== 'BLUE_GEM') return null;
      return [targetResource];
    case 'GEM_TO_ORB':
    case 'GEM_TO_ORB_CLEAR_ADJ_SCORCH': {
      const orb = gemToSameColorOrb(source);
      return orb ? [orb] : null;
    }
    case 'ORB_TO_GEM': {
      const gem = orbToSameColorGem(source);
      return gem ? [gem] : null;
    }
    case 'GEM_SWAP':
      if (source === 'RED_GEM') return ['BLUE_GEM'];
      if (source === 'BLUE_GEM') return ['RED_GEM'];
      return null;
    case 'ORB_SWAP':
      if (source === 'RED_ORB') return ['BLUE_ORB'];
      if (source === 'BLUE_ORB') return ['RED_ORB'];
      return null;
    case 'BLUE_ORB_GEM_SWAP':
      if (source === 'BLUE_ORB') return ['BLUE_GEM'];
      if (source === 'BLUE_GEM') return ['BLUE_ORB'];
      return null;
    case 'RED_ORB_GEM_SWAP':
      if (source === 'RED_ORB') return ['RED_GEM'];
      if (source === 'RED_GEM') return ['RED_ORB'];
      return null;
    case 'DUPLICATE_GEM':
      return isGem(source) ? [source, source] : null;
    case 'DUPLICATE_ORB':
      return isOrb(source) ? [source, source] : null;
    case 'DUPLICATE_SHADOW':
      return source === 'SHADOW_FRAGMENT' ? ['SHADOW_FRAGMENT', 'SHADOW_FRAGMENT'] : null;
    case 'TWO_GEMS_TO_SHADOW':
      return isGem(source) ? ['SHADOW_FRAGMENT'] : null;
    case 'TWO_ORBS_TO_SHADOW':
      return isOrb(source) ? ['SHADOW_FRAGMENT'] : null;
    case 'SHADOW_TO_TWO_GEMS': {
      if (source !== 'SHADOW_FRAGMENT') return null;
      const g = targetResource === 'BLUE_GEM' ? 'BLUE_GEM' : 'RED_GEM';
      return [g, g];
    }
    case 'SHADOW_TO_TWO_ORBS': {
      if (source !== 'SHADOW_FRAGMENT') return null;
      const o = targetResource === 'BLUE_ORB' ? 'BLUE_ORB' : 'RED_ORB';
      return [o, o];
    }
    case 'SHADOW_TO_GEM_CLEAR_SCORCH':
    case 'SHADOW_TO_GEM_FORTIFY': {
      if (source !== 'SHADOW_FRAGMENT') return null;
      const g = targetResource === 'BLUE_GEM' ? 'BLUE_GEM' : 'RED_GEM';
      return [g];
    }
    case 'TWO_ORBS_TO_GEM_FORTIFY': {
      if (!isOrb(source)) return null;
      const g = targetResource === 'BLUE_GEM' ? 'BLUE_GEM' : 'RED_GEM';
      return [g];
    }
  }
}

export function validateAction(
  state: FullGameState,
  playerId: string,
  action: GameAction,
): ValidationResult {
  if (state.phase === 'GAME_OVER') {
    return fail('GAME_OVER', 'La partita è già terminata.');
  }

  const player = state.players.find((p) => p.id === playerId);
  if (!player) {
    return fail('INVALID_PLAYER', 'Giocatore non trovato in questa partita.');
  }
  if (player.eliminated) {
    return fail('PLAYER_ELIMINATED', 'Sei stato eliminato dalla partita.');
  }

  // --- REACTION SUB-STATE: AWAITING_COUNTERSPELL ---
  if (state.phase === 'AWAITING_COUNTERSPELL') {
    if (action.type !== 'RESPOND_COUNTERSPELL') {
      return fail(
        'INVALID_PHASE',
        'In attesa della risposta ai Controincantesimi prima di proseguire.',
      );
    }
    const pending = state.pendingAttack;
    if (!pending || pending.pendingResponderIds[0] !== playerId) {
      return fail('NOT_YOUR_TURN', 'Non è il tuo turno di rispondere con un Controincantesimo.');
    }
    if (action.counterspellInstanceId === null) {
      return ok();
    }
    const card = player.spellBook.find(
      (c) => c.instanceId === action.counterspellInstanceId,
    );
    if (!card) {
      return fail(
        'INVALID_COUNTERSPELL',
        'Controincantesimo non presente nel tuo Libro degli Incantesimi.',
      );
    }
    const def = getCardDef(card.cardId);
    if (def.kind !== 'COUNTERSPELL') {
      return fail('INVALID_COUNTERSPELL', 'La carta selezionata non è un Controincantesimo.');
    }
    if (def.id === 'CTR_FUGA') {
      if (!action.destinationHexId || !isActiveHexId(state, action.destinationHexId)) {
        return fail('INVALID_HEX', 'Seleziona una tessera esagono adiacente per Fuga!.');
      }
      if (hexIdDistance(player.hexId, action.destinationHexId) !== 1) {
        return fail('OUT_OF_RANGE', 'Fuga! permette di spostarti solo su un esagono adiacente.');
      }
    }
    return ok();
  }

  // --- SUB-STATE: AWAITING_CERVO_TRIGGER ---
  if (state.phase === 'AWAITING_CERVO_TRIGGER') {
    if (action.type !== 'RESOLVE_CERVO_TRIGGER') {
      return fail('INVALID_PHASE', 'Decidi prima se attivare Cervo Folgorante.');
    }
    const pending = state.pendingCervo;
    if (!pending || pending.attackerId !== playerId) {
      return fail('NOT_YOUR_TURN', 'Solo l\'attaccante può attivare Cervo Folgorante.');
    }
    if (!action.activate) {
      return ok();
    }
    if (!action.targetPlayerId || !pending.eligibleTargetIds.includes(action.targetPlayerId)) {
      return fail('INVALID_TARGET', 'Seleziona un avversario valido su una tessera adiacente.');
    }
    if (action.paymentPoolItemId) {
      const item = state.turn.resourcePool.find((i) => i.id === action.paymentPoolItemId);
      if (!item || !isGem(item.resource)) {
        return fail('INSUFFICIENT_RESOURCES', 'Devi spendere 1 Gemma valida dalla tua Riserva.');
      }
    } else if (!canAffordCost(state.turn.resourcePool, { ANY_GEM: 1 })) {
      return fail(
        'INSUFFICIENT_RESOURCES',
        'Non hai nessuna Gemma da spendere per Cervo Folgorante.',
      );
    }
    return ok();
  }

  // --- SUB-STATE: AWAITING_COMPANION_CHOICE ---
  if (state.phase === 'AWAITING_COMPANION_CHOICE') {
    if (action.type !== 'CHOOSE_COMPANION') {
      return fail('INVALID_PHASE', 'Scegli prima un Compagno dal Portale Compagno.');
    }
    if (!state.pendingCompanionChoice || state.pendingCompanionChoice.playerId !== playerId) {
      return fail('NOT_YOUR_TURN', 'Non sei il giocatore che deve scegliere un Compagno.');
    }
    const found = state.companionPortal.find(
      (c) => c.instanceId === action.companionInstanceId,
    );
    if (!found) {
      return fail('INVALID_COMPANION_CHOICE', 'Compagno non disponibile nel Portale Compagno.');
    }
    return ok();
  }

  // --- NORMAL PHASE 2 ---
  if (state.turn.activePlayerId !== playerId) {
    return fail('NOT_YOUR_TURN', 'Non è il tuo turno.');
  }

  switch (action.type) {
    case 'RESPOND_COUNTERSPELL':
    case 'RESOLVE_CERVO_TRIGGER':
    case 'CHOOSE_COMPANION':
      return fail('INVALID_PHASE', 'Questa azione non è disponibile durante la Fase 2.');

    case 'END_PHASE_2':
      return ok();

    case 'TRAVEL': {
      if (state.turn.actionPoints < 1) {
        return fail('INSUFFICIENT_AP', 'Punti Azione insufficienti per Viaggiare.');
      }
      if (player.frozen) {
        return fail('FROZEN_CANNOT_TRAVEL', 'Sei Congelato e non puoi Viaggiare in questo turno!');
      }
      if (!isActiveHexId(state, action.destinationHexId)) {
        return fail('INVALID_HEX', 'Tessera esagono di destinazione non valida.');
      }
      const dist = hexIdDistance(player.hexId, action.destinationHexId);
      const maxSteps = player.companion?.cardId === 'COMP_TOPO_SAETTA' ? 2 : 1;
      if (dist < 1 || dist > maxSteps) {
        return fail(
          'OUT_OF_RANGE',
          maxSteps === 2
            ? 'Puoi Viaggiare fino a 2 tessere di distanza (grazie a Topo Saetta).'
            : 'Puoi Viaggiare solo su una tessera esagono adiacente.',
        );
      }
      return ok();
    }

    case 'REROLL': {
      if (state.turn.actionPoints < 1) {
        return fail('INSUFFICIENT_AP', 'Punti Azione insufficienti per Ripetere il Tiro.');
      }
      if (action.poolItemIds.length === 0) {
        return fail('INVALID_POOL_ITEM', 'Seleziona almeno un dado da ritirare.');
      }
      const canRerollCursed = player.companion?.cardId === 'COMP_PROCIONE_MALEDETTO';
      const seen = new Set<string>();
      for (const itemId of action.poolItemIds) {
        if (seen.has(itemId)) {
          return fail('INVALID_POOL_ITEM', 'Dado duplicato nella selezione.');
        }
        seen.add(itemId);
        const item = state.turn.resourcePool.find((p) => p.id === itemId);
        if (!item) {
          return fail('INVALID_POOL_ITEM', 'Dado non presente nella tua Riserva.');
        }
        if (item.source !== 'DIE') {
          return fail(
            'INVALID_POOL_ITEM',
            'Puoi ripetere il tiro solo dei dadi Risorsa, non dei segnalini.',
          );
        }
        if (item.resource === 'CURSED_CRYSTAL' && !canRerollCursed) {
          return fail('CANNOT_REROLL_CURSED', 'Non puoi ripetere il tiro dei Cristalli Maledetti.');
        }
      }
      return ok();
    }

    case 'PROTECT': {
      if (state.turn.actionPoints < 1) {
        return fail('INSUFFICIENT_AP', 'Punti Azione insufficienti per Proteggere.');
      }
      if (action.removeAllCursed === true && player.companion?.cardId !== 'COMP_MOSTRO_PALUDE') {
        return fail(
          'COMPANION_NOT_OWNED',
          'Solo Mostro della Palude permette di rimuovere tutti i Cristalli Maledetti insieme.',
        );
      }
      if (action.poolItemId) {
        const item = state.turn.resourcePool.find((p) => p.id === action.poolItemId);
        if (!item || item.resource !== 'CURSED_CRYSTAL') {
          return fail('NO_CURSED_CRYSTAL', 'L\'elemento selezionato non è un Cristallo Maledetto.');
        }
      } else {
        const hasCrystal = state.turn.resourcePool.some(
          (p) => p.resource === 'CURSED_CRYSTAL',
        );
        if (!hasCrystal) {
          return fail('NO_CURSED_CRYSTAL', 'Non hai Cristalli Maledetti nella tua Riserva.');
        }
      }
      if (action.targetHexId !== undefined) {
        if (player.companion?.cardId !== 'COMP_POLPO_OCCULTO') {
          return fail('COMPANION_NOT_OWNED', 'Non possiedi Polpo Occulto.');
        }
        if (!isActiveHexId(state, action.targetHexId)) {
          return fail('INVALID_HEX', 'Tessera esagono bersaglio non valida per Polpo Occulto.');
        }
        if (hexIdDistance(player.hexId, action.targetHexId) !== 1) {
          return fail(
            'OUT_OF_RANGE',
            'Polpo Occulto può colpire solo una tessera esagono adiacente.',
          );
        }
        const enemiesOnHex = state.players.filter(
          (p) => !p.eliminated && p.id !== player.id && p.hexId === action.targetHexId,
        );
        if (enemiesOnHex.length === 0) {
          return fail(
            'INVALID_TARGET',
            'Non ci sono avversari sulla tessera scelta per Polpo Occulto.',
          );
        }
      }
      return ok();
    }

    case 'REFRESH': {
      if (state.turn.actionPoints < 1) {
        return fail('INSUFFICIENT_AP', 'Punti Azione insufficienti per Ripristinare.');
      }
      const tile = HEX_BY_ID[player.hexId];
      if (!tile.canRefreshMarket) {
        return fail(
          'CANNOT_REFRESH_HEX',
          `Non puoi Ripristinare una carta su ${tile.name}.`,
        );
      }
      if (
        !state.market[player.hexId] &&
        state.mainDeck.length === 0 &&
        state.mainDiscard.length === 0
      ) {
        return fail('EMPTY_DECK', 'Non ci sono carte disponibili da ripristinare.');
      }
      return ok();
    }

    case 'COLLECT': {
      if (state.turn.actionPoints < 1) {
        return fail('INSUFFICIENT_AP', 'Punti Azione insufficienti per Raccogliere.');
      }
      const tile = HEX_BY_ID[player.hexId];
      if (!tile.canCollectMarket && !tile.isCounterspellHex) {
        return fail('CANNOT_COLLECT_HEX', `Non puoi Raccogliere su ${tile.name}.`);
      }

      if (tile.isCounterspellHex) {
        if (state.counterspellDeck.length === 0) {
          return fail('EMPTY_DECK', 'Il mazzo Controincantesimo è esaurito.');
        }
        if (action.sacrificeSpellInstanceId) {
          return fail(
            'INVALID_SACRIFICE',
            'I Controincantesimi non richiedono il sacrificio di un Incantesimo.',
          );
        }
        const payment = solveResourcePayment(
          state.turn.resourcePool,
          COUNTERSPELL_COLLECT_COST,
          action.paymentPoolItemIds,
        );
        if (!payment.ok) {
          return fail('INSUFFICIENT_RESOURCES', payment.reason);
        }
        return validateSpellBookCapacity(player.spellBook, false, action.discardInstanceId);
      }

      const marketCard = state.market[player.hexId];
      if (!marketCard) {
        return fail('NO_MARKET_CARD', 'Non c\'è nessuna carta disponibile su questa tessera.');
      }
      const cardDef = getCardDef(marketCard.cardId);

      let requiresSacrifice = false;
      if (cardDef.kind === 'ATTACK_SPELL' || cardDef.kind === 'CONVERSION_SPELL') {
        const payment = solveResourcePayment(
          state.turn.resourcePool,
          cardDef.collectCost,
          action.paymentPoolItemIds,
        );
        if (!payment.ok) {
          return fail('INSUFFICIENT_RESOURCES', payment.reason);
        }
        if (cardDef.sacrificeSpellLevel !== undefined) {
          requiresSacrifice = true;
          if (!action.sacrificeSpellInstanceId) {
            return fail(
              'INVALID_SACRIFICE',
              `Questa carta richiede di sacrificare un Incantesimo di livello ${cardDef.sacrificeSpellLevel} dal tuo Libro degli Incantesimi.`,
            );
          }
          const sacCard = player.spellBook.find(
            (c) => c.instanceId === action.sacrificeSpellInstanceId,
          );
          if (!sacCard) {
            return fail(
              'INVALID_SACRIFICE',
              'Incantesimo da sacrificare non trovato nel Libro degli Incantesimi.',
            );
          }
          const sacDef = getCardDef(sacCard.cardId);
          if (!isSpellCardDef(sacDef) || sacDef.level !== cardDef.sacrificeSpellLevel) {
            return fail(
              'INVALID_SACRIFICE',
              `Devi sacrificare un Incantesimo di livello ${cardDef.sacrificeSpellLevel}.`,
            );
          }
        } else if (action.sacrificeSpellInstanceId) {
          return fail('INVALID_SACRIFICE', 'Questa carta non richiede alcun sacrificio.');
        }
      } else {
        if (action.sacrificeSpellInstanceId) {
          return fail('INVALID_SACRIFICE', 'Le carte Risorsa non richiedono alcun sacrificio.');
        }
        if (action.paymentPoolItemIds && action.paymentPoolItemIds.length > 0) {
          return fail(
            'INSUFFICIENT_RESOURCES',
            'Le carte Risorsa non richiedono Risorse per essere raccolte.',
          );
        }
      }

      return validateSpellBookCapacity(
        player.spellBook,
        requiresSacrifice,
        action.discardInstanceId,
      );
    }

    case 'CAST_ATTACK_SPELL': {
      if (state.turn.actionPoints < 1) {
        return fail('INSUFFICIENT_AP', 'Punti Azione insufficienti per Lanciare un Incantesimo.');
      }
      const card = player.spellBook.find((c) => c.instanceId === action.spellInstanceId);
      if (!card) {
        return fail(
          'CARD_NOT_IN_SPELLBOOK',
          'Incantesimo non presente nel tuo Libro degli Incantesimi.',
        );
      }
      const def = getCardDef(card.cardId);
      if (def.kind !== 'ATTACK_SPELL') {
        return fail('INVALID_TARGET', 'La carta selezionata non è un Incantesimo di Attacco.');
      }
      if (state.turn.castCardInstanceIdsThisTurn.includes(card.instanceId)) {
        return fail(
          'ALREADY_CAST_THIS_TURN',
          'Puoi lanciare ogni carta Incantesimo solo 1 volta per turno.',
        );
      }
      const tierIndex = action.tierIndex ?? 0;
      const tier = def.tiers[tierIndex];
      if (!tier) {
        return fail('INVALID_SPELL_TIER', 'Livello di spesa non valido per questo Incantesimo.');
      }
      const payment = solveResourcePayment(
        state.turn.resourcePool,
        tier.cost,
        action.paymentPoolItemIds,
      );
      if (!payment.ok) {
        return fail('INSUFFICIENT_RESOURCES', payment.reason);
      }

      if (def.targetMode === 'SINGLE_OPPONENT') {
        if (!action.targetPlayerId) {
          return fail('INVALID_TARGET', 'Seleziona un avversario bersaglio.');
        }
        const target = state.players.find((p) => p.id === action.targetPlayerId);
        if (!target || target.eliminated || target.id === player.id) {
          return fail('INVALID_TARGET', 'Bersaglio non valido.');
        }
        if (!isHexInRange(player.hexId, target.hexId, def.range)) {
          return fail('OUT_OF_RANGE', 'L\'avversario scelto è fuori gittata.');
        }
      } else if (def.targetMode === 'HEX_TILE') {
        if (!action.targetHexId || !isActiveHexId(state, action.targetHexId)) {
          return fail('INVALID_HEX', 'Seleziona una tessera esagono bersaglio.');
        }
        if (!isHexInRange(player.hexId, action.targetHexId, def.range)) {
          return fail('OUT_OF_RANGE', 'La tessera esagono scelta è fuori gittata.');
        }
        const opponentsOnHex = state.players.filter(
          (p) => !p.eliminated && p.id !== player.id && p.hexId === action.targetHexId,
        );
        if (opponentsOnHex.length === 0) {
          return fail('INVALID_TARGET', 'Non ci sono avversari sulla tessera esagono scelta.');
        }
      } else {
        const hexIds =
          action.targetHexIds ?? (action.targetHexId ? [action.targetHexId] : []);
        const maxTargets = tier.maxTargets ?? 1;
        if (hexIds.length === 0) {
          return fail('INVALID_HEX', 'Seleziona almeno una tessera esagono bersaglio.');
        }
        if (hexIds.length > maxTargets) {
          return fail(
            'INVALID_TARGET',
            `Questo livello di spesa permette di bersagliare al massimo ${maxTargets} tesser${maxTargets === 1 ? 'a' : 'e'}.`,
          );
        }
        const seen = new Set<HexId>();
        for (const h of hexIds) {
          if (!isActiveHexId(state, h)) {
            return fail('INVALID_HEX', 'Tessera esagono bersaglio non valida.');
          }
          if (seen.has(h)) {
            return fail('INVALID_TARGET', 'Non puoi selezionare la stessa tessera più volte.');
          }
          seen.add(h);
          if (!isHexInRange(player.hexId, h, def.range)) {
            return fail('OUT_OF_RANGE', 'Una delle tessere scelte è fuori gittata.');
          }
          const enemies = state.players.filter(
            (p) => !p.eliminated && p.id !== player.id && p.hexId === h,
          );
          if (enemies.length === 0 && !tier.scorchTargetHex) {
            return fail(
              'INVALID_TARGET',
              `Non ci sono avversari su ${HEX_BY_ID[h].name}.`,
            );
          }
        }
      }
      return ok();
    }

    case 'CAST_CONVERSION_SPELL': {
      if (state.turn.actionPoints < 1) {
        return fail('INSUFFICIENT_AP', 'Punti Azione insufficienti per Lanciare un Incantesimo.');
      }
      const card = player.spellBook.find((c) => c.instanceId === action.spellInstanceId);
      if (!card) {
        return fail(
          'CARD_NOT_IN_SPELLBOOK',
          'Incantesimo non presente nel tuo Libro degli Incantesimi.',
        );
      }
      const def = getCardDef(card.cardId);
      if (def.kind !== 'CONVERSION_SPELL') {
        return fail(
          'INVALID_CONVERSION',
          'La carta selezionata non è un Incantesimo di Conversione.',
        );
      }
      if (state.turn.castCardInstanceIdsThisTurn.includes(card.instanceId)) {
        return fail(
          'ALREADY_CAST_THIS_TURN',
          'Puoi lanciare ogni carta Incantesimo solo 1 volta per turno.',
        );
      }
      const item = state.turn.resourcePool.find((p) => p.id === action.sourcePoolItemId);
      if (!item) {
        return fail('INVALID_POOL_ITEM', 'Risorsa selezionata non presente nella tua Riserva.');
      }

      const outputs = getConversionOutputs(
        def.conversionKind,
        item.resource,
        action.targetResource,
      );
      if (!outputs) {
        return fail('INVALID_CONVERSION', `Risorsa non compatibile con ${def.name}.`);
      }

      const consumedIds = new Set<string>([item.id]);
      if (isTwoInputConversion(def.conversionKind)) {
        const second = resolveConversionSecondItem(
          def.conversionKind,
          state.turn.resourcePool,
          item.id,
          action.secondSourcePoolItemId,
        );
        if (!second) {
          return fail(
            'INSUFFICIENT_RESOURCES',
            `${def.name} richiede 2 risorse compatibili nella tua Riserva.`,
          );
        }
        consumedIds.add(second.id);
      }

      if (action.ravenSpendOrb) {
        if (player.companion?.cardId !== 'COMP_CORVO_CURATIVO') {
          return fail('COMPANION_NOT_OWNED', 'Non possiedi Corvo Curativo.');
        }
        if (player.hp >= player.maxHp) {
          return fail('INVALID_CONVERSION', 'Hai già i Punti Salute al massimo.');
        }
        const remainingPool = state.turn.resourcePool.filter((p) => !consumedIds.has(p.id));
        if (action.ravenOrbPoolItemId) {
          const orbItem = remainingPool.find((p) => p.id === action.ravenOrbPoolItemId);
          if (!orbItem || !isOrb(orbItem.resource)) {
            return fail(
              'INSUFFICIENT_RESOURCES',
              'Seleziona una Sfera valida per Corvo Curativo.',
            );
          }
        } else {
          const hasOrbAfter =
            remainingPool.some((p) => isOrb(p.resource)) ||
            outputs.some((res) => isOrb(res));
          if (!hasOrbAfter) {
            return fail(
              'INSUFFICIENT_RESOURCES',
              'Non hai nessuna Sfera disponibile per attivare Corvo Curativo.',
            );
          }
        }
      }
      return ok();
    }

    case 'USE_RESOURCE_CARD': {
      const card = player.spellBook.find((c) => c.instanceId === action.cardInstanceId);
      if (!card) {
        return fail(
          'CARD_NOT_IN_SPELLBOOK',
          'Carta Risorsa non presente nel tuo Libro degli Incantesimi.',
        );
      }
      const def = getCardDef(card.cardId);
      if (def.kind !== 'RESOURCE') {
        return fail('CARD_NOT_IN_SPELLBOOK', 'La carta selezionata non è una carta Risorsa.');
      }
      return ok();
    }

    case 'USE_SHADOW_ABILITY': {
      if (player.form !== 'SHADOW') {
        return fail(
          'SHADOW_FORM_REQUIRED',
          'Devi essere in Forma Ombra per usare la tua Capacità Personaggio.',
        );
      }
      if (player.shadowEnergy < SHADOW_FORM_SHADOW_CAP) {
        return fail(
          'SHADOW_ENERGY_NOT_FULL',
          `Devi caricare l'Energia Ombra al massimo (${SHADOW_FORM_SHADOW_CAP}/${SHADOW_FORM_SHADOW_CAP}) prima di usare la Capacità Personaggio.`,
        );
      }
      if (player.characterId === 'NUZZLE') {
        const maxSafeX = Math.min(4, player.hp - 1);
        if (maxSafeX < 1) {
          return fail(
            'INVALID_SHADOW_PARAM',
            'Hai solo 1 PS: non puoi sacrificare PS per Furia dei Rovi.',
          );
        }
        const x = action.xAmount;
        if (x === undefined || !Number.isInteger(x) || x < 1 || x > maxSafeX) {
          return fail(
            'INVALID_SHADOW_PARAM',
            `Scegli un valore di X compreso tra 1 e ${maxSafeX}.`,
          );
        }
      } else if (player.characterId === 'HAZE') {
        if (!action.targetHexId || !isActiveHexId(state, action.targetHexId)) {
          return fail('INVALID_HEX', 'Seleziona una tessera esagono entro gittata R0-1.');
        }
        if (!isHexInRange(player.hexId, action.targetHexId, 'R0_1')) {
          return fail('OUT_OF_RANGE', 'Haze il Devastatore colpisce solo entro gittata R0-1.');
        }
        const enemies = state.players.filter(
          (p) => !p.eliminated && p.id !== player.id && p.hexId === action.targetHexId,
        );
        if (enemies.length === 0) {
          return fail('INVALID_TARGET', 'Non ci sono avversari sulla tessera esagono scelta.');
        }
      } else if (player.characterId === 'FROST') {
        if (!action.targetHexId || !isActiveHexId(state, action.targetHexId)) {
          return fail('INVALID_HEX', 'Seleziona una tessera esagono adiacente per Frost.');
        }
        if (hexIdDistance(player.hexId, action.targetHexId) !== 1) {
          return fail('OUT_OF_RANGE', 'Presa Glaciale colpisce solo una tessera adiacente.');
        }
        const enemies = state.players.filter(
          (p) => !p.eliminated && p.id !== player.id && p.hexId === action.targetHexId,
        );
        if (enemies.length === 0) {
          return fail('INVALID_TARGET', 'Non ci sono avversari sulla tessera adiacente scelta.');
        }
      } else if (player.characterId === 'ASHE') {
        if (!action.targetHexId || !isActiveHexId(state, action.targetHexId)) {
          return fail('INVALID_HEX', 'Seleziona una tessera esagono adiacente per Eruzione.');
        }
        if (hexIdDistance(player.hexId, action.targetHexId) !== 1) {
          return fail('OUT_OF_RANGE', 'Eruzione può Bruciare solo una tessera adiacente.');
        }
      }
      return ok();
    }
  }
}

function validateSpellBookCapacity(
  spellBook: readonly { readonly instanceId: string; readonly cardId: string }[],
  freesSlotViaSacrifice: boolean,
  discardInstanceId?: string,
): ValidationResult {
  const isFull = spellBook.length >= MAX_SPELLBOOK_SIZE;
  if (!isFull || freesSlotViaSacrifice) {
    if (discardInstanceId) {
      return fail(
        'SPELLBOOK_FULL',
        'Non è necessario scartare una carta: hai già spazio disponibile nel Libro degli Incantesimi.',
      );
    }
    return ok();
  }
  if (!discardInstanceId) {
    return fail(
      'SPELLBOOK_FULL',
      'Il tuo Libro degli Incantesimi è pieno (5/5). Scegli una carta Incantesimo o Risorsa da scartare.',
    );
  }
  const toDiscard = spellBook.find((c) => c.instanceId === discardInstanceId);
  if (!toDiscard) {
    return fail(
      'CARD_NOT_IN_SPELLBOOK',
      'Carta da scartare non trovata nel tuo Libro degli Incantesimi.',
    );
  }
  const def = getCardDef(toDiscard.cardId);
  if (def.kind === 'COUNTERSPELL') {
    return fail(
      'CANNOT_DISCARD_COUNTERSPELL',
      'Non puoi scartare un Controincantesimo per fare spazio nel Libro degli Incantesimi.',
    );
  }
  return ok();
}
