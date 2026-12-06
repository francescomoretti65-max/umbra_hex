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
  getConvertedResourceForFalena,
  isGem,
  isOrb,
  solveResourcePayment,
} from './resources.js';
import type {
  ActionErrorCode,
  FullGameState,
  GameAction,
  HexId,
  ValidationResult,
} from './types.js';

function fail(code: ActionErrorCode, message: string): ValidationResult {
  return { ok: false, code, message };
}

function ok(): ValidationResult {
  return { ok: true };
}

function isValidHexId(hexId: string): hexId is HexId {
  return hexId in HEX_BY_ID;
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
      return fail('INVALID_COUNTERSPELL', 'Controincantesimo non presente nel tuo Libro degli Incantesimi.');
    }
    const def = getCardDef(card.cardId);
    if (def.kind !== 'COUNTERSPELL') {
      return fail('INVALID_COUNTERSPELL', 'La carta selezionata non è un Controincantesimo.');
    }
    if (def.id === 'CTR_PASSO_DOMBRA') {
      if (!action.destinationHexId || !isValidHexId(action.destinationHexId)) {
        return fail('INVALID_HEX', 'Seleziona una tessera esagono adiacente per Passo d\'Ombra.');
      }
      if (hexIdDistance(player.hexId, action.destinationHexId) !== 1) {
        return fail('OUT_OF_RANGE', 'Passo d\'Ombra permette di spostarti solo su un esagono adiacente.');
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
      return fail('INSUFFICIENT_RESOURCES', 'Non hai nessuna Gemma da spendere per Cervo Folgorante.');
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
      if (!isValidHexId(action.destinationHexId)) {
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
          return fail('INVALID_POOL_ITEM', 'Puoi ripetere il tiro solo dei dadi Risorsa, non dei segnalini.');
        }
        if (item.resource === 'CURSED_CRYSTAL') {
          return fail('CANNOT_REROLL_CURSED', 'Non puoi ripetere il tiro dei Cristalli Maledetti.');
        }
      }
      return ok();
    }

    case 'PROTECT': {
      if (state.turn.actionPoints < 1) {
        return fail('INSUFFICIENT_AP', 'Punti Azione insufficienti per Proteggere.');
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
      if (!state.market[player.hexId] && state.mainDeck.length === 0 && state.mainDiscard.length === 0) {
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

      // Case A: Counterspell at Deserto Polveroso
      if (tile.isCounterspellHex) {
        if (state.counterspellDeck.length === 0) {
          return fail('EMPTY_DECK', 'Il mazzo Controincantesimo è esaurito.');
        }
        if (action.sacrificeSpellInstanceId) {
          return fail('INVALID_SACRIFICE', 'I Controincantesimi non richiedono il sacrificio di un Incantesimo.');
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

      // Case B: Outer Market Hex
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
            return fail('INVALID_SACRIFICE', 'Incantesimo da sacrificare non trovato nel Libro degli Incantesimi.');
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
        // RESOURCE card: 0 resources, 1 AP
        if (action.sacrificeSpellInstanceId) {
          return fail('INVALID_SACRIFICE', 'Le carte Risorsa non richiedono alcun sacrificio.');
        }
        if (action.paymentPoolItemIds && action.paymentPoolItemIds.length > 0) {
          return fail('INSUFFICIENT_RESOURCES', 'Le carte Risorsa non richiedono Risorse per essere raccolte.');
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
        return fail('CARD_NOT_IN_SPELLBOOK', 'Incantesimo non presente nel tuo Libro degli Incantesimi.');
      }
      const def = getCardDef(card.cardId);
      if (def.kind !== 'ATTACK_SPELL') {
        return fail('INVALID_TARGET', 'La carta selezionata non è un Incantesimo di Attacco.');
      }
      if (state.turn.castCardInstanceIdsThisTurn.includes(card.instanceId)) {
        return fail('ALREADY_CAST_THIS_TURN', 'Puoi lanciare ogni carta Incantesimo solo 1 volta per turno.');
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
      } else {
        if (!action.targetHexId || !isValidHexId(action.targetHexId)) {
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
      }
      return ok();
    }

    case 'CAST_CONVERSION_SPELL': {
      if (state.turn.actionPoints < 1) {
        return fail('INSUFFICIENT_AP', 'Punti Azione insufficienti per Lanciare un Incantesimo.');
      }
      const card = player.spellBook.find((c) => c.instanceId === action.spellInstanceId);
      if (!card) {
        return fail('CARD_NOT_IN_SPELLBOOK', 'Incantesimo non presente nel tuo Libro degli Incantesimi.');
      }
      const def = getCardDef(card.cardId);
      if (def.kind !== 'CONVERSION_SPELL') {
        return fail('INVALID_CONVERSION', 'La carta selezionata non è un Incantesimo di Conversione.');
      }
      if (state.turn.castCardInstanceIdsThisTurn.includes(card.instanceId)) {
        return fail('ALREADY_CAST_THIS_TURN', 'Puoi lanciare ogni carta Incantesimo solo 1 volta per turno.');
      }
      const item = state.turn.resourcePool.find((p) => p.id === action.sourcePoolItemId);
      if (!item) {
        return fail('INVALID_POOL_ITEM', 'Risorsa selezionata non presente nella tua Riserva.');
      }

      switch (def.conversionKind) {
        case 'CURSED_TO_GEM':
          if (item.resource !== 'CURSED_CRYSTAL') {
            return fail('INVALID_CONVERSION', 'Maledizione del Vuoto richiede un Cristallo Maledetto.');
          }
          if (action.targetResource !== 'RED_GEM' && action.targetResource !== 'BLUE_GEM') {
            return fail('INVALID_CONVERSION', 'Scegli Gemma Rossa o Gemma Blu come risultato della conversione.');
          }
          return ok();
        case 'ORB_SWAP':
          if (item.resource !== 'RED_ORB' && item.resource !== 'BLUE_ORB') {
            return fail('INVALID_CONVERSION', 'Metamorfosi richiede una Sfera Rossa o una Sfera Blu.');
          }
          return ok();
        case 'BLUE_ORB_GEM_SWAP':
          if (item.resource !== 'BLUE_ORB' && item.resource !== 'BLUE_GEM') {
            return fail('INVALID_CONVERSION', 'Sintesi Zaffiro richiede una Sfera Blu o una Gemma Blu.');
          }
          return ok();
        case 'RED_ORB_GEM_SWAP':
          if (item.resource !== 'RED_ORB' && item.resource !== 'RED_GEM') {
            return fail('INVALID_CONVERSION', 'Sintesi Rubino richiede una Sfera Rossa o una Gemma Rossa.');
          }
          return ok();
        case 'DUPLICATE_GEM':
          if (!isGem(item.resource)) {
            return fail('INVALID_CONVERSION', 'Duplicazione della Gemma richiede una Gemma nella tua Riserva.');
          }
          return ok();
      }
    }

    case 'USE_RESOURCE_CARD': {
      const card = player.spellBook.find((c) => c.instanceId === action.cardInstanceId);
      if (!card) {
        return fail('CARD_NOT_IN_SPELLBOOK', 'Carta Risorsa non presente nel tuo Libro degli Incantesimi.');
      }
      const def = getCardDef(card.cardId);
      if (def.kind !== 'RESOURCE') {
        return fail('CARD_NOT_IN_SPELLBOOK', 'La carta selezionata non è una carta Risorsa.');
      }
      return ok();
    }

    case 'USE_SHADOW_ABILITY': {
      if (player.form !== 'SHADOW') {
        return fail('SHADOW_FORM_REQUIRED', 'Devi essere in Forma Ombra per usare la tua Capacità Personaggio.');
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
        if (!action.targetHexId || !isValidHexId(action.targetHexId)) {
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
      }
      return ok();
    }

    case 'USE_COMPANION_ABILITY': {
      const compId = player.companion?.cardId;
      if (action.ability === 'IDRA_GAIN_AP') {
        if (compId !== 'COMP_IDRA_REPENTINA') {
          return fail('COMPANION_NOT_OWNED', 'Non possiedi Idra Repentina.');
        }
        if (state.turn.idraUsedThisTurn) {
          return fail('COMPANION_ALREADY_USED', 'Hai già usato Idra Repentina in questo turno.');
        }
        const item = state.turn.resourcePool.find((p) => p.id === action.poolItemId);
        if (!item || !isOrb(item.resource)) {
          return fail('INVALID_POOL_ITEM', 'Seleziona una Sfera valida dalla tua Riserva.');
        }
        return ok();
      }
      if (action.ability === 'GUFO_REROLL') {
        if (compId !== 'COMP_GUFO_DOMBRA') {
          return fail('COMPANION_NOT_OWNED', 'Non possiedi Gufo d\'Ombra.');
        }
        if (!state.turn.gufoFreeRerollAvailable) {
          return fail('COMPANION_ALREADY_USED', 'Hai già usato la ripetizione gratuita di Gufo d\'Ombra in questo turno.');
        }
        const item = state.turn.resourcePool.find((p) => p.id === action.poolItemId);
        if (!item || item.source !== 'DIE') {
          return fail('INVALID_POOL_ITEM', 'Seleziona 1 dado Risorsa dalla tua Riserva.');
        }
        if (item.resource === 'CURSED_CRYSTAL') {
          return fail('CANNOT_REROLL_CURSED', 'Non puoi ripetere il tiro di un Cristallo Maledetto.');
        }
        return ok();
      }
      if (action.ability === 'FALENA_CONVERT') {
        if (compId !== 'COMP_FALENA_DEL_VUOTO') {
          return fail('COMPANION_NOT_OWNED', 'Non possiedi Falena del Vuoto.');
        }
        if (state.turn.falenaUsedThisTurn) {
          return fail('COMPANION_ALREADY_USED', 'Hai già usato Falena del Vuoto in questo turno.');
        }
        const item = state.turn.resourcePool.find((p) => p.id === action.poolItemId);
        if (!item || getConvertedResourceForFalena(item.resource) === null) {
          return fail('INVALID_POOL_ITEM', 'Seleziona una Sfera valida dalla tua Riserva.');
        }
        return ok();
      }
      return fail('COMPANION_NOT_OWNED', 'Abilità Compagno non riconosciuta.');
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
    return fail('CARD_NOT_IN_SPELLBOOK', 'Carta da scartare non trovata nel tuo Libro degli Incantesimi.');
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
