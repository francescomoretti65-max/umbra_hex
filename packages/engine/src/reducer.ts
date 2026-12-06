import {
  COUNTERSPELL_COLLECT_COST,
  getCardDef,
} from './cards.js';
import {
  BASE_FORM_SHADOW_CAP,
  CHARACTER_BY_ID,
  SHADOW_FORM_SHADOW_CAP,
} from './characters.js';
import {
  HEX_BY_ID,
  hexIdDistance,
  isHexInRange,
} from './hex.js';
import { getEligibleCounterspellIds } from './projection.js';
import {
  canAffordCost,
  getConvertedResourceForFalena,
  removePoolItems,
  RESOURCE_LABELS_IT,
  rollDieFace,
  solveResourcePayment,
} from './resources.js';
import { shuffle } from './rng.js';
import { appendEvent, startTurnPhase1 } from './setup.js';
import type {
  ActionApplyResult,
  AttackSpellCardDef,
  CardInstance,
  CounterspellId,
  CounterspellResponseRecord,
  FullGameState,
  GameAction,
  GameEvent,
  HexId,
  PendingAttack,
  PlayerState,
  PoolItem,
  ResourceType,
} from './types.js';
import { validateAction } from './validator.js';

function getShadowCap(form: 'BASE' | 'SHADOW'): number {
  return form === 'BASE' ? BASE_FORM_SHADOW_CAP : SHADOW_FORM_SHADOW_CAP;
}

function getClockwisePlayersAfter(
  turnOrder: readonly string[],
  players: readonly PlayerState[],
  afterPlayerId: string,
): string[] {
  const startIdx = turnOrder.indexOf(afterPlayerId);
  if (startIdx === -1) {
    return [];
  }
  const result: string[] = [];
  for (let offset = 1; offset <= turnOrder.length; offset++) {
    const id = turnOrder[(startIdx + offset) % turnOrder.length]!;
    const p = players.find((pl) => pl.id === id);
    if (p && !p.eliminated) {
      result.push(id);
    }
  }
  return result;
}

function drawFromMainDeck(state: FullGameState): {
  readonly card: CardInstance | null;
  readonly state: FullGameState;
} {
  let mainDeck = [...state.mainDeck];
  let mainDiscard = [...state.mainDiscard];
  let rngState = state.rngState;
  let events = [...state.events];
  let nextEventSeq = state.nextEventSeq;

  if (mainDeck.length === 0 && mainDiscard.length > 0) {
    const reshuffled = shuffle(mainDiscard, rngState);
    mainDeck = reshuffled.value;
    mainDiscard = [];
    rngState = reshuffled.nextState;
    const evt = appendEvent(events, nextEventSeq, state.turn.turnNumber, {
      type: 'DECK_RESHUFFLED',
      message: 'Il mazzo Principale è stato rimescolato dalla pila degli scarti.',
    });
    events = evt.events;
    nextEventSeq = evt.nextEventSeq;
  }

  const card = mainDeck.shift() ?? null;
  return {
    card,
    state: {
      ...state,
      rngState,
      mainDeck,
      mainDiscard,
      events,
      nextEventSeq,
    },
  };
}

function addEvent(
  state: FullGameState,
  event: Omit<GameEvent, 'seq' | 'turnNumber'>,
): FullGameState {
  const appended = appendEvent(
    state.events,
    state.nextEventSeq,
    state.turn.turnNumber,
    event,
  );
  return {
    ...state,
    events: appended.events,
    nextEventSeq: appended.nextEventSeq,
  };
}

function updatePlayer(
  state: FullGameState,
  playerId: string,
  updater: (p: PlayerState) => PlayerState,
): FullGameState {
  return {
    ...state,
    players: state.players.map((p) => (p.id === playerId ? updater(p) : p)),
  };
}

function applyDamageAndCheckElimination(
  state: FullGameState,
  targetId: string,
  damage: number,
  sourceActorId: string | undefined,
  reason: string,
): FullGameState {
  if (damage <= 0) {
    return state;
  }
  const target = state.players.find((p) => p.id === targetId);
  if (!target || target.eliminated) {
    return state;
  }

  const newHp = Math.max(0, target.hp - damage);
  let next = updatePlayer(state, targetId, (p) => ({
    ...p,
    hp: newHp,
  }));

  next = addEvent(next, {
    type: 'DAMAGE_DEALT',
    actorId: sourceActorId,
    targetId,
    message: `${target.name} subisce ${damage} DANNI (${reason}) — PS: ${newHp}/${target.maxHp}.`,
  });

  if (newHp <= 0) {
    // Immediately eliminate player: Main Deck cards -> mainDiscard, Counterspells -> bottom of counterspellDeck
    const mainCardsToDiscard: CardInstance[] = [];
    const counterspellsToReturn: CardInstance[] = [];
    for (const card of target.spellBook) {
      const def = getCardDef(card.cardId);
      if (def.kind === 'COUNTERSPELL') {
        counterspellsToReturn.push(card);
      } else {
        mainCardsToDiscard.push(card);
      }
    }

    next = {
      ...updatePlayer(next, targetId, (p) => ({
        ...p,
        hp: 0,
        eliminated: true,
        spellBook: [],
      })),
      mainDiscard: [...next.mainDiscard, ...mainCardsToDiscard],
      counterspellDeck: [...next.counterspellDeck, ...counterspellsToReturn],
    };

    next = addEvent(next, {
      type: 'PLAYER_ELIMINATED',
      targetId,
      message: `${target.name} raggiunge 0 PS ed è eliminato dalla partita!`,
    });

    const alive = next.players.filter((p) => !p.eliminated);
    if (alive.length <= 1) {
      const winner = alive[0] ?? null;
      next = {
        ...next,
        phase: 'GAME_OVER',
        winnerId: winner?.id ?? null,
        pendingAttack: null,
        pendingCervo: null,
        pendingCompanionChoice: null,
      };
      next = addEvent(next, {
        type: 'GAME_OVER',
        actorId: winner?.id,
        message: winner
          ? `${winner.name} è l'ultimo Evocatore rimasto e vince la partita!`
          : 'La partita si è conclusa senza vincitori.',
      });
    }
  }

  return next;
}

function advanceToNextAliveTurn(state: FullGameState): FullGameState {
  if (state.phase === 'GAME_OVER') {
    return state;
  }
  const aliveOrder = getClockwisePlayersAfter(
    state.turnOrder,
    state.players,
    state.turn.activePlayerId,
  );
  if (aliveOrder.length <= 1) {
    const alive = state.players.filter((p) => !p.eliminated);
    if (alive.length <= 1) {
      const winner = alive[0] ?? null;
      return addEvent(
        {
          ...state,
          phase: 'GAME_OVER',
          winnerId: winner?.id ?? null,
          pendingAttack: null,
          pendingCervo: null,
          pendingCompanionChoice: null,
        },
        {
          type: 'GAME_OVER',
          actorId: winner?.id,
          message: winner
            ? `${winner.name} vince la partita!`
            : 'La partita è terminata.',
        },
      );
    }
  }
  const nextPlayerId = aliveOrder[0]!;
  return startTurnPhase1(state, nextPlayerId, state.turn.turnNumber + 1);
}

function resolvePendingAttack(state: FullGameState, attack: PendingAttack): FullGameState {
  let next: FullGameState = {
    ...state,
    pendingAttack: null,
    phase: 'PHASE_2',
  };

  const spellDef = getCardDef(attack.spellCardId) as AttackSpellCardDef;
  const attackerStart = next.players.find((p) => p.id === attack.attackerId)!;

  // Companion damage bonuses (Volpe Ardente / Lontra Glaciale)
  let bonusDmg = 0;
  if (attackerStart.companion?.cardId === 'COMP_VOLPE_ARDENTE' && attack.spentRedGem) {
    bonusDmg += 1;
  }
  if (attackerStart.companion?.cardId === 'COMP_LONTRA_GLACIALE' && attack.spentBlueGem) {
    bonusDmg += 1;
  }

  const responseByDefender = new Map<string, CounterspellResponseRecord>();
  for (const r of attack.responses) {
    responseByDefender.set(r.defenderId, r);
  }

  // Resolve damage to each affected defender in clockwise order
  for (const defenderId of attack.affectedDefenderIds) {
    if (next.phase === 'GAME_OVER') {
      return next;
    }
    const attacker = next.players.find((p) => p.id === attack.attackerId)!;
    const defender = next.players.find((p) => p.id === defenderId);
    if (!defender || defender.eliminated) {
      continue;
    }

    const resp = responseByDefender.get(defenderId);
    let dmg = attack.baseDamage + bonusDmg;

    // 1. Passo d'Ombra dodge check (defender already moved when they activated Passo d'Ombra)
    if (resp?.counterspellCardId === 'CTR_PASSO_DOMBRA') {
      const dodged =
        attack.targetMode === 'SINGLE_OPPONENT'
          ? !isHexInRange(attacker.hexId, defender.hexId, spellDef.range)
          : defender.hexId !== attack.targetHexId;
      if (dodged) {
        next = addEvent(next, {
          type: 'DAMAGE_PREVENTED',
          actorId: defender.id,
          message: `Passo d'Ombra porta ${defender.name} fuori gittata: ${spellDef.name} infligge 0 DANNI!`,
        });
        continue;
      }
    }

    // 2. Insetto Fulmine vs Shadow Form
    if (spellDef.zeroDamageVsShadowForm && defender.form === 'SHADOW') {
      next = addEvent(next, {
        type: 'DAMAGE_PREVENTED',
        actorId: defender.id,
        message: `${defender.name} è in Forma Ombra: ${spellDef.name} infligge 0 DANNI!`,
      });
      continue;
    }

    // 3. Picchi d'Autunno sole-occupant immunity
    if (defender.hexId === 'PICCHI_DAUTUNNO') {
      const occupants = next.players.filter(
        (p) => !p.eliminated && p.hexId === 'PICCHI_DAUTUNNO',
      );
      if (occupants.length === 1) {
        next = addEvent(next, {
          type: 'DAMAGE_PREVENTED',
          actorId: defender.id,
          message: `Picchi d'Autunno protegge ${defender.name} (unico occupante): 0 DANNI da ${spellDef.name}!`,
        });
        continue;
      }
    }

    // 4. Caverna di Cristallo (>1 DMG -> -1 DMG)
    if (defender.hexId === 'CAVERNA_DI_CRISTALLO' && dmg > 1) {
      dmg -= 1;
      next = addEvent(next, {
        type: 'DAMAGE_PREVENTED',
        actorId: defender.id,
        message: `Caverna di Cristallo riduce di 1 i DANNI contro ${defender.name}.`,
      });
    }

    // 5. Counterspell flat damage reduction
    if (resp?.counterspellCardId === 'CTR_RISUCCHIO_ESAGONALE') {
      dmg = Math.max(0, dmg - 1);
    } else if (
      resp?.counterspellCardId === 'CTR_CUPOLA_PROTETTIVA' ||
      resp?.counterspellCardId === 'CTR_SCUDO_RIFLETTENTE'
    ) {
      dmg = Math.max(0, dmg - 2);
    }

    if (dmg > 0) {
      next = applyDamageAndCheckElimination(
        next,
        defender.id,
        dmg,
        attacker.id,
        spellDef.name,
      );
    } else {
      next = addEvent(next, {
        type: 'DAMAGE_PREVENTED',
        actorId: defender.id,
        message: `I DANNI di ${spellDef.name} su ${defender.name} sono ridotti a 0!`,
      });
    }

    // 6. Scudo Riflettente recoil (2 DMG back to attacker)
    if (
      next.phase !== 'GAME_OVER' &&
      resp?.counterspellCardId === 'CTR_SCUDO_RIFLETTENTE'
    ) {
      next = applyDamageAndCheckElimination(
        next,
        attacker.id,
        2,
        defender.id,
        'Scudo Riflettente',
      );
    }
  }

  if (next.phase === 'GAME_OVER') {
    return next;
  }

  // If attacker died from Scudo Riflettente recoil, immediately advance turn
  const attackerAfter = next.players.find((p) => p.id === attack.attackerId)!;
  if (attackerAfter.eliminated) {
    return advanceToNextAliveTurn(next);
  }

  // Check optional Cervo Folgorante trigger
  if (
    attackerAfter.companion?.cardId === 'COMP_CERVO_FOLGORANTE' &&
    canAffordCost(next.turn.resourcePool, { ANY_GEM: 1 })
  ) {
    const adjacentEnemies = next.players
      .filter(
        (p) =>
          !p.eliminated &&
          p.id !== attackerAfter.id &&
          hexIdDistance(attackerAfter.hexId, p.hexId) === 1,
      )
      .map((p) => p.id);
    if (adjacentEnemies.length > 0) {
      return {
        ...next,
        phase: 'AWAITING_CERVO_TRIGGER',
        pendingCervo: {
          attackerId: attackerAfter.id,
          eligibleTargetIds: adjacentEnemies,
        },
      };
    }
  }

  return next;
}

function finishPhase3AfterTransformCheck(state: FullGameState): FullGameState {
  let next = state;
  const activePlayer = next.players.find((p) => p.id === next.turn.activePlayerId)!;

  // Apply Cursed Crystal damage (reduced by 1 if Tartaruga di Ferro)
  const cursedCount = next.turn.resourcePool.filter(
    (p) => p.resource === 'CURSED_CRYSTAL',
  ).length;
  if (cursedCount > 0) {
    const hasTartaruga = activePlayer.companion?.cardId === 'COMP_TARTARUGA_DI_FERRO';
    const finalCrystalDmg = Math.max(0, cursedCount - (hasTartaruga ? 1 : 0));
    if (finalCrystalDmg > 0) {
      next = addEvent(next, {
        type: 'CURSED_DAMAGE',
        actorId: activePlayer.id,
        message: `${activePlayer.name} subisce ${finalCrystalDmg} DANNI da ${cursedCount} Cristall${cursedCount === 1 ? 'o' : 'i'} Maledett${cursedCount === 1 ? 'o' : 'i'}${hasTartaruga ? ' (-1 da Tartaruga di Ferro)' : ''}.`,
      });
      next = applyDamageAndCheckElimination(
        next,
        activePlayer.id,
        finalCrystalDmg,
        undefined,
        'Cristalli Maledetti',
      );
    } else if (hasTartaruga) {
      next = addEvent(next, {
        type: 'DAMAGE_PREVENTED',
        actorId: activePlayer.id,
        message: `Tartaruga di Ferro annulla il danno del Cristallo Maledetto per ${activePlayer.name}.`,
      });
    }
  }

  if (next.phase === 'GAME_OVER') {
    return next;
  }

  // Clear pool & advance to next alive player
  return advanceToNextAliveTurn(next);
}

function runPhase3Start(state: FullGameState): FullGameState {
  let next = state;
  const activePlayer = next.players.find((p) => p.id === next.turn.activePlayerId)!;

  // 1. Absorb remaining Shadow Fragments into Shadow Energy (up to current form's cap)
  const fragmentCount = next.turn.resourcePool.filter(
    (p) => p.resource === 'SHADOW_FRAGMENT',
  ).length;
  const cap = getShadowCap(activePlayer.form);
  if (fragmentCount > 0 && activePlayer.shadowEnergy < cap) {
    const gained = Math.min(cap - activePlayer.shadowEnergy, fragmentCount);
    const newEnergy = activePlayer.shadowEnergy + gained;
    next = updatePlayer(next, activePlayer.id, (p) => ({
      ...p,
      shadowEnergy: newEnergy,
    }));
    next = addEvent(next, {
      type: 'SHADOW_ENERGY_GAINED',
      actorId: activePlayer.id,
      message: `${activePlayer.name} assorbe +${gained} Energia Ombra (${newEnergy}/${cap}).`,
    });
  }

  // 2. Check Base Form -> Shadow Form transformation (Shadow Energy === 3)
  const afterAbsorb = next.players.find((p) => p.id === activePlayer.id)!;
  if (afterAbsorb.form === 'BASE' && afterAbsorb.shadowEnergy >= BASE_FORM_SHADOW_CAP) {
    const charDef = CHARACTER_BY_ID[afterAbsorb.characterId];
    next = updatePlayer(next, afterAbsorb.id, (p) => ({
      ...p,
      form: 'SHADOW',
      shadowEnergy: 0,
    }));
    next = addEvent(next, {
      type: 'SHADOW_FORM_TRANSFORMED',
      actorId: afterAbsorb.id,
      message: `${afterAbsorb.name} si trasforma nella sua Forma Ombra: ${charDef.shadowName}!`,
    });

    if (next.companionPortal.length > 0) {
      return {
        ...next,
        phase: 'AWAITING_COMPANION_CHOICE',
        pendingCompanionChoice: {
          playerId: afterAbsorb.id,
        },
      };
    }
  }

  return finishPhase3AfterTransformCheck(next);
}

export function applyAction(
  state: FullGameState,
  playerId: string,
  action: GameAction,
): ActionApplyResult {
  const validation = validateAction(state, playerId, action);
  if (!validation.ok) {
    return validation;
  }

  const startEventCount = state.events.length;
  let next = state;
  const player = next.players.find((p) => p.id === playerId)!;

  switch (action.type) {
    case 'TRAVEL': {
      const destTile = HEX_BY_ID[action.destinationHexId];
      next = {
        ...updatePlayer(next, playerId, (p) => ({
          ...p,
          hexId: action.destinationHexId,
        })),
        turn: {
          ...next.turn,
          actionPoints: next.turn.actionPoints - 1,
        },
      };
      next = addEvent(next, {
        type: 'TRAVELED',
        actorId: playerId,
        message: `${player.name} viaggia verso ${destTile.name}.`,
      });
      break;
    }

    case 'REROLL': {
      const selected = new Set(action.poolItemIds);
      let rngState = next.rngState;
      const rolledLabels: string[] = [];
      const newPool: PoolItem[] = next.turn.resourcePool.map((item) => {
        if (!selected.has(item.id)) {
          return item;
        }
        const rolled = rollDieFace(item.dieColor!, rngState);
        rngState = rolled.nextRngState;
        rolledLabels.push(RESOURCE_LABELS_IT[rolled.face]);
        return {
          ...item,
          resource: rolled.face,
        };
      });
      next = {
        ...next,
        rngState,
        turn: {
          ...next.turn,
          actionPoints: next.turn.actionPoints - 1,
          resourcePool: newPool,
        },
      };
      next = addEvent(next, {
        type: 'REROLLED',
        actorId: playerId,
        message: `${player.name} ripete il tiro di ${action.poolItemIds.length} dad${action.poolItemIds.length === 1 ? 'o' : 'i'}: ${rolledLabels.join(', ')}.`,
      });
      break;
    }

    case 'PROTECT': {
      const targetItem = action.poolItemId
        ? next.turn.resourcePool.find((p) => p.id === action.poolItemId)!
        : next.turn.resourcePool.find((p) => p.resource === 'CURSED_CRYSTAL')!;
      next = {
        ...next,
        turn: {
          ...next.turn,
          actionPoints: next.turn.actionPoints - 1,
          resourcePool: removePoolItems(next.turn.resourcePool, [targetItem.id]),
        },
      };
      next = addEvent(next, {
        type: 'PROTECTED',
        actorId: playerId,
        message: `${player.name} usa Proteggere e rimuove 1 Cristallo Maledetto dalla Riserva.`,
      });
      break;
    }

    case 'REFRESH': {
      const hexId = player.hexId;
      const oldCard = next.market[hexId] ?? null;
      if (oldCard) {
        next = {
          ...next,
          mainDiscard: [...next.mainDiscard, oldCard],
        };
      }
      const drawn = drawFromMainDeck(next);
      next = {
        ...drawn.state,
        market: {
          ...drawn.state.market,
          [hexId]: drawn.card,
        },
        turn: {
          ...drawn.state.turn,
          actionPoints: drawn.state.turn.actionPoints - 1,
        },
      };
      const newCardName = drawn.card ? getCardDef(drawn.card.cardId).name : 'nessuna carta';
      next = addEvent(next, {
        type: 'MARKET_REFRESHED',
        actorId: playerId,
        message: `${player.name} ripristina il mercato su ${HEX_BY_ID[hexId].name}: appare ${newCardName}.`,
      });
      break;
    }

    case 'COLLECT': {
      const hexId = player.hexId;
      const tile = HEX_BY_ID[hexId];

      // Optional discard when Spell Book is 5/5 (never a Counterspell)
      let updatedSpellBook = [...player.spellBook];
      let updatedMainDiscard = [...next.mainDiscard];
      if (action.discardInstanceId) {
        const idx = updatedSpellBook.findIndex(
          (c) => c.instanceId === action.discardInstanceId,
        );
        const [discarded] = updatedSpellBook.splice(idx, 1);
        if (discarded) {
          updatedMainDiscard.push(discarded);
        }
      }

      if (tile.isCounterspellHex) {
        const payment = solveResourcePayment(
          next.turn.resourcePool,
          COUNTERSPELL_COLLECT_COST,
          action.paymentPoolItemIds,
        );
        if (!payment.ok) {
          return { ok: false, code: 'INSUFFICIENT_RESOURCES', message: payment.reason };
        }
        const newCounterDeck = [...next.counterspellDeck];
        const drawnCtr = newCounterDeck.shift()!;
        updatedSpellBook.push(drawnCtr);

        next = {
          ...updatePlayer(next, playerId, (p) => ({
            ...p,
            spellBook: updatedSpellBook,
          })),
          mainDiscard: updatedMainDiscard,
          counterspellDeck: newCounterDeck,
          turn: {
            ...next.turn,
            actionPoints: next.turn.actionPoints - 1,
            resourcePool: removePoolItems(next.turn.resourcePool, payment.spentItemIds),
          },
        };
        next = addEvent(next, {
          type: 'COUNTERSPELL_COLLECTED',
          actorId: playerId,
          message: `${player.name} raccoglie 1 carta Controincantesimo coperta dal Deserto Polveroso.`,
        });
      } else {
        const marketCard = next.market[hexId]!;
        const cardDef = getCardDef(marketCard.cardId);
        let spentIds: readonly string[] = [];

        if (cardDef.kind === 'ATTACK_SPELL' || cardDef.kind === 'CONVERSION_SPELL') {
          const payment = solveResourcePayment(
            next.turn.resourcePool,
            cardDef.collectCost,
            action.paymentPoolItemIds,
          );
          if (!payment.ok) {
            return { ok: false, code: 'INSUFFICIENT_RESOURCES', message: payment.reason };
          }
          spentIds = payment.spentItemIds;

          if (action.sacrificeSpellInstanceId) {
            const sacIdx = updatedSpellBook.findIndex(
              (c) => c.instanceId === action.sacrificeSpellInstanceId,
            );
            const [sacrificed] = updatedSpellBook.splice(sacIdx, 1);
            if (sacrificed) {
              updatedMainDiscard.push(sacrificed);
            }
          }
        }

        updatedSpellBook.push(marketCard);
        next = {
          ...updatePlayer(next, playerId, (p) => ({
            ...p,
            spellBook: updatedSpellBook,
          })),
          mainDiscard: updatedMainDiscard,
          turn: {
            ...next.turn,
            actionPoints: next.turn.actionPoints - 1,
            resourcePool: removePoolItems(next.turn.resourcePool, spentIds),
          },
        };

        const replacement = drawFromMainDeck(next);
        next = {
          ...replacement.state,
          market: {
            ...replacement.state.market,
            [hexId]: replacement.card,
          },
        };
        next = addEvent(next, {
          type: 'CARD_COLLECTED',
          actorId: playerId,
          message: `${player.name} raccoglie ${cardDef.name} da ${tile.name}.`,
        });
      }
      break;
    }

    case 'USE_RESOURCE_CARD': {
      const cardIdx = player.spellBook.findIndex(
        (c) => c.instanceId === action.cardInstanceId,
      );
      const card = player.spellBook[cardIdx]!;
      const cardDef = getCardDef(card.cardId);
      if (cardDef.kind !== 'RESOURCE') {
        return { ok: false, code: 'CARD_NOT_IN_SPELLBOOK', message: 'Non è una carta Risorsa.' };
      }

      const newSpellBook = player.spellBook.filter((c) => c.instanceId !== card.instanceId);
      const newToken: PoolItem = {
        id: `tok-${next.turn.turnNumber}-${next.turn.nextTokenSeq}`,
        source: 'TOKEN',
        resource: cardDef.resourceGrant,
      };
      next = {
        ...updatePlayer(next, playerId, (p) => ({
          ...p,
          spellBook: newSpellBook,
        })),
        mainDiscard: [...next.mainDiscard, card],
        turn: {
          ...next.turn,
          resourcePool: [...next.turn.resourcePool, newToken],
          nextTokenSeq: next.turn.nextTokenSeq + 1,
        },
      };
      next = addEvent(next, {
        type: 'RESOURCE_CARD_USED',
        actorId: playerId,
        message: `${player.name} usa la carta Risorsa ${cardDef.name} e aggiunge 1 ${RESOURCE_LABELS_IT[cardDef.resourceGrant]} alla Riserva.`,
      });
      break;
    }

    case 'CAST_CONVERSION_SPELL': {
      const card = player.spellBook.find((c) => c.instanceId === action.spellInstanceId)!;
      const def = getCardDef(card.cardId);
      if (def.kind !== 'CONVERSION_SPELL') {
        return { ok: false, code: 'INVALID_CONVERSION', message: 'Non è un Incantesimo di Conversione.' };
      }
      const sourceItem = next.turn.resourcePool.find(
        (p) => p.id === action.sourcePoolItemId,
      )!;

      let poolWithoutSource = removePoolItems(next.turn.resourcePool, [sourceItem.id]);
      let tokenSeq = next.turn.nextTokenSeq;
      const addedTokens: PoolItem[] = [];

      const pushToken = (resource: ResourceType) => {
        addedTokens.push({
          id: `tok-${next.turn.turnNumber}-${tokenSeq++}`,
          source: 'TOKEN',
          resource,
        });
      };

      switch (def.conversionKind) {
        case 'CURSED_TO_GEM':
          pushToken(action.targetResource!);
          break;
        case 'ORB_SWAP':
          pushToken(sourceItem.resource === 'RED_ORB' ? 'BLUE_ORB' : 'RED_ORB');
          break;
        case 'BLUE_ORB_GEM_SWAP':
          pushToken(sourceItem.resource === 'BLUE_ORB' ? 'BLUE_GEM' : 'BLUE_ORB');
          break;
        case 'RED_ORB_GEM_SWAP':
          pushToken(sourceItem.resource === 'RED_ORB' ? 'RED_GEM' : 'RED_ORB');
          break;
        case 'DUPLICATE_GEM':
          pushToken(sourceItem.resource);
          pushToken(sourceItem.resource);
          break;
      }

      poolWithoutSource = [...poolWithoutSource, ...addedTokens];
      next = {
        ...next,
        turn: {
          ...next.turn,
          actionPoints: next.turn.actionPoints - 1,
          resourcePool: poolWithoutSource,
          castCardInstanceIdsThisTurn: [
            ...next.turn.castCardInstanceIdsThisTurn,
            card.instanceId,
          ],
          nextTokenSeq: tokenSeq,
        },
      };
      const resultText = addedTokens.map((t) => RESOURCE_LABELS_IT[t.resource]).join(' + ');
      next = addEvent(next, {
        type: 'CONVERSION_CAST',
        actorId: playerId,
        message: `${player.name} lancia ${def.name}: ${RESOURCE_LABELS_IT[sourceItem.resource]} -> ${resultText}.`,
      });
      break;
    }

    case 'CAST_ATTACK_SPELL': {
      const card = player.spellBook.find((c) => c.instanceId === action.spellInstanceId)!;
      const def = getCardDef(card.cardId) as AttackSpellCardDef;
      const tier = def.tiers[action.tierIndex ?? 0]!;
      const payment = solveResourcePayment(
        next.turn.resourcePool,
        tier.cost,
        action.paymentPoolItemIds,
      );
      if (!payment.ok) {
        return { ok: false, code: 'INSUFFICIENT_RESOURCES', message: payment.reason };
      }

      next = {
        ...next,
        turn: {
          ...next.turn,
          actionPoints: next.turn.actionPoints - 1,
          resourcePool: removePoolItems(next.turn.resourcePool, payment.spentItemIds),
          castCardInstanceIdsThisTurn: [
            ...next.turn.castCardInstanceIdsThisTurn,
            card.instanceId,
          ],
        },
      };

      const clockwiseOthers = getClockwisePlayersAfter(
        next.turnOrder,
        next.players,
        playerId,
      ).filter((id) => id !== playerId);

      const affectedDefenderIds =
        def.targetMode === 'SINGLE_OPPONENT'
          ? [action.targetPlayerId!]
          : clockwiseOthers.filter((id) => {
              const p = next.players.find((pl) => pl.id === id);
              return p && !p.eliminated && p.hexId === action.targetHexId;
            });

      const targetLabel =
        def.targetMode === 'SINGLE_OPPONENT'
          ? next.players.find((p) => p.id === action.targetPlayerId)!.name
          : HEX_BY_ID[action.targetHexId!].name;

      next = addEvent(next, {
        type: 'ATTACK_DECLARED',
        actorId: playerId,
        targetId: action.targetPlayerId,
        message: `${player.name} lancia ${def.name} (${tier.damage} DANNI base) su ${targetLabel}!`,
      });

      const pendingResponderIds = affectedDefenderIds.filter((defId) => {
        const defender = next.players.find((p) => p.id === defId)!;
        return getEligibleCounterspellIds(defender).length > 0;
      });

      const pendingAttack: PendingAttack = {
        attackerId: playerId,
        spellInstanceId: card.instanceId,
        spellCardId: def.id,
        targetMode: def.targetMode,
        targetPlayerId: action.targetPlayerId,
        targetHexId: action.targetHexId,
        baseDamage: tier.damage,
        spentRedGem: payment.spentRedGem,
        spentBlueGem: payment.spentBlueGem,
        affectedDefenderIds,
        pendingResponderIds,
        responses: [],
      };

      if (pendingResponderIds.length > 0) {
        next = {
          ...next,
          phase: 'AWAITING_COUNTERSPELL',
          pendingAttack,
        };
      } else {
        next = resolvePendingAttack(next, pendingAttack);
      }
      break;
    }

    case 'RESPOND_COUNTERSPELL': {
      const pending = next.pendingAttack!;
      const defender = next.players.find((p) => p.id === playerId)!;
      const remainingResponders = pending.pendingResponderIds.slice(1);
      let responseRecord: CounterspellResponseRecord;

      if (action.counterspellInstanceId === null) {
        responseRecord = {
          defenderId: playerId,
          counterspellInstanceId: null,
          counterspellCardId: null,
        };
        next = addEvent(next, {
          type: 'COUNTERSPELL_PASSED',
          actorId: playerId,
          message: `${defender.name} decide di non attivare alcun Controincantesimo.`,
        });
      } else {
        const ctrCard = defender.spellBook.find(
          (c) => c.instanceId === action.counterspellInstanceId,
        )!;
        const ctrDef = getCardDef(ctrCard.cardId);
        const ctrId = ctrDef.id as CounterspellId;

        // Remove Counterspell from Spell Book and place at BOTTOM of counterspellDeck
        next = {
          ...updatePlayer(next, playerId, (p) => ({
            ...p,
            spellBook: p.spellBook.filter((c) => c.instanceId !== ctrCard.instanceId),
          })),
          counterspellDeck: [...next.counterspellDeck, ctrCard],
        };

        // Immediate counterspell side effects
        if (ctrId === 'CTR_PASSO_DOMBRA' && action.destinationHexId) {
          next = updatePlayer(next, playerId, (p) => ({
            ...p,
            hexId: action.destinationHexId!,
          }));
          next = addEvent(next, {
            type: 'COUNTERSPELL_ACTIVATED',
            actorId: playerId,
            message: `${defender.name} rivela Passo d'Ombra e si sposta su ${HEX_BY_ID[action.destinationHexId].name}!`,
          });
        } else if (ctrId === 'CTR_RISUCCHIO_ESAGONALE') {
          const cap = getShadowCap(defender.form);
          const newEnergy = Math.min(cap, defender.shadowEnergy + 1);
          next = updatePlayer(next, playerId, (p) => ({
            ...p,
            shadowEnergy: newEnergy,
          }));
          next = addEvent(next, {
            type: 'COUNTERSPELL_ACTIVATED',
            actorId: playerId,
            message: `${defender.name} rivela Risucchio Esagonale (+1 Energia Ombra -> ${newEnergy}/${cap}, -1 DANNO)!`,
          });
        } else {
          next = addEvent(next, {
            type: 'COUNTERSPELL_ACTIVATED',
            actorId: playerId,
            message: `${defender.name} rivela ${ctrDef.name}!`,
          });
        }

        responseRecord = {
          defenderId: playerId,
          counterspellInstanceId: ctrCard.instanceId,
          counterspellCardId: ctrId,
          destinationHexId: action.destinationHexId,
        };
      }

      const updatedPending: PendingAttack = {
        ...pending,
        pendingResponderIds: remainingResponders,
        responses: [...pending.responses, responseRecord],
      };

      if (remainingResponders.length > 0) {
        next = {
          ...next,
          pendingAttack: updatedPending,
        };
      } else {
        next = resolvePendingAttack(next, updatedPending);
      }
      break;
    }

    case 'RESOLVE_CERVO_TRIGGER': {
      if (!action.activate) {
        next = {
          ...next,
          phase: 'PHASE_2',
          pendingCervo: null,
        };
        break;
      }

      const payment = solveResourcePayment(
        next.turn.resourcePool,
        { ANY_GEM: 1 },
        action.paymentPoolItemId ? [action.paymentPoolItemId] : undefined,
      );
      if (!payment.ok) {
        return { ok: false, code: 'INSUFFICIENT_RESOURCES', message: payment.reason };
      }

      next = {
        ...next,
        phase: 'PHASE_2',
        pendingCervo: null,
        turn: {
          ...next.turn,
          resourcePool: removePoolItems(next.turn.resourcePool, payment.spentItemIds),
        },
      };
      next = addEvent(next, {
        type: 'COMPANION_ABILITY_USED',
        actorId: playerId,
        targetId: action.targetPlayerId,
        message: `${player.name} attiva Cervo Folgorante (spende 1 Gemma) per infliggere 2 DANNI bonus!`,
      });
      next = applyDamageAndCheckElimination(
        next,
        action.targetPlayerId!,
        2,
        playerId,
        'Cervo Folgorante',
      );
      break;
    }

    case 'USE_SHADOW_ABILITY': {
      const charDef = CHARACTER_BY_ID[player.characterId];
      next = updatePlayer(next, playerId, (p) => ({
        ...p,
        shadowEnergy: p.shadowEnergy - charDef.shadowAbilityCost,
      }));
      next = addEvent(next, {
        type: 'SHADOW_ABILITY_USED',
        actorId: playerId,
        message: `${player.name} (${charDef.shadowName}) attiva ${charDef.shadowAbilityName} (spende ${charDef.shadowAbilityCost} Energia Ombra)!`,
      });

      if (player.characterId === 'FRILL') {
        const current = next.players.find((p) => p.id === playerId)!;
        const healed = Math.min(current.maxHp - current.hp, 5);
        next = updatePlayer(next, playerId, (p) => ({
          ...p,
          hp: p.hp + healed,
        }));
        next = addEvent(next, {
          type: 'HEALED',
          actorId: playerId,
          message: `${player.name} recupera +${healed} PS (${current.hp + healed}/${current.maxHp}).`,
        });
      } else if (player.characterId === 'KIT') {
        const opponents = getClockwisePlayersAfter(
          next.turnOrder,
          next.players,
          playerId,
        ).filter((id) => id !== playerId);
        for (const oppId of opponents) {
          if (next.phase === 'GAME_OVER') break;
          next = applyDamageAndCheckElimination(
            next,
            oppId,
            1,
            playerId,
            charDef.shadowAbilityName,
          );
        }
      } else if (player.characterId === 'NUZZLE') {
        const x = action.xAmount!;
        next = applyDamageAndCheckElimination(
          next,
          playerId,
          x,
          playerId,
          'Costo di Furia dei Rovi',
        );
        const opponents = getClockwisePlayersAfter(
          next.turnOrder,
          next.players,
          playerId,
        ).filter((id) => id !== playerId);
        for (const oppId of opponents) {
          if (next.phase === 'GAME_OVER') break;
          next = applyDamageAndCheckElimination(
            next,
            oppId,
            x,
            playerId,
            charDef.shadowAbilityName,
          );
        }
      } else if (player.characterId === 'HAZE') {
        const targetHex = action.targetHexId!;
        const opponents = getClockwisePlayersAfter(
          next.turnOrder,
          next.players,
          playerId,
        ).filter((id) => {
          const p = next.players.find((pl) => pl.id === id);
          return p && !p.eliminated && p.id !== playerId && p.hexId === targetHex;
        });
        for (const oppId of opponents) {
          if (next.phase === 'GAME_OVER') break;
          next = applyDamageAndCheckElimination(
            next,
            oppId,
            5,
            playerId,
            `${charDef.shadowAbilityName} su ${HEX_BY_ID[targetHex].name}`,
          );
        }
      }
      const actorAfterShadow = next.players.find((p) => p.id === playerId);
      if (next.phase !== 'GAME_OVER' && actorAfterShadow?.eliminated) {
        next = advanceToNextAliveTurn(next);
      }
      break;
    }

    case 'USE_COMPANION_ABILITY': {
      if (action.ability === 'IDRA_GAIN_AP') {
        const item = next.turn.resourcePool.find((p) => p.id === action.poolItemId)!;
        next = {
          ...next,
          turn: {
            ...next.turn,
            actionPoints: next.turn.actionPoints + 1,
            idraUsedThisTurn: true,
            resourcePool: removePoolItems(next.turn.resourcePool, [item.id]),
          },
        };
        next = addEvent(next, {
          type: 'COMPANION_ABILITY_USED',
          actorId: playerId,
          message: `${player.name} attiva Idra Repentina (spende 1 ${RESOURCE_LABELS_IT[item.resource]}) e ottiene +1 PA!`,
        });
      } else if (action.ability === 'GUFO_REROLL') {
        let rngState = next.rngState;
        let newFaceLabel = '';
        const newPool = next.turn.resourcePool.map((item) => {
          if (item.id !== action.poolItemId) return item;
          const rolled = rollDieFace(item.dieColor!, rngState);
          rngState = rolled.nextRngState;
          newFaceLabel = RESOURCE_LABELS_IT[rolled.face];
          return { ...item, resource: rolled.face };
        });
        next = {
          ...next,
          rngState,
          turn: {
            ...next.turn,
            gufoFreeRerollAvailable: false,
            resourcePool: newPool,
          },
        };
        next = addEvent(next, {
          type: 'COMPANION_ABILITY_USED',
          actorId: playerId,
          message: `${player.name} usa Gufo d'Ombra per ripetere gratis 1 dado: ${newFaceLabel}.`,
        });
      } else if (action.ability === 'FALENA_CONVERT') {
        const item = next.turn.resourcePool.find((p) => p.id === action.poolItemId)!;
        const converted = getConvertedResourceForFalena(item.resource)!;
        const newToken: PoolItem = {
          id: `tok-${next.turn.turnNumber}-${next.turn.nextTokenSeq}`,
          source: 'TOKEN',
          resource: converted,
        };
        next = {
          ...next,
          turn: {
            ...next.turn,
            falenaUsedThisTurn: true,
            resourcePool: [
              ...removePoolItems(next.turn.resourcePool, [item.id]),
              newToken,
            ],
            nextTokenSeq: next.turn.nextTokenSeq + 1,
          },
        };
        next = addEvent(next, {
          type: 'COMPANION_ABILITY_USED',
          actorId: playerId,
          message: `${player.name} usa Falena del Vuoto: ${RESOURCE_LABELS_IT[item.resource]} -> ${RESOURCE_LABELS_IT[converted]}.`,
        });
      }
      break;
    }

    case 'END_PHASE_2': {
      next = runPhase3Start(next);
      break;
    }

    case 'CHOOSE_COMPANION': {
      const idx = next.companionPortal.findIndex(
        (c) => c.instanceId === action.companionInstanceId,
      );
      const chosen = next.companionPortal[idx]!;
      const newPortal = next.companionPortal.filter(
        (c) => c.instanceId !== chosen.instanceId,
      );
      const newCompanionDeck = [...next.companionDeck];
      const replacement = newCompanionDeck.shift();
      if (replacement) {
        newPortal.push(replacement);
      }

      next = {
        ...updatePlayer(next, playerId, (p) => ({
          ...p,
          companion: chosen,
        })),
        companionPortal: newPortal,
        companionDeck: newCompanionDeck,
        pendingCompanionChoice: null,
      };
      const compDef = getCardDef(chosen.cardId);
      next = addEvent(next, {
        type: 'COMPANION_SUMMONED',
        actorId: playerId,
        message: `${player.name} evoca il Compagno ${compDef.name} dal Portale Compagno!`,
      });
      next = finishPhase3AfterTransformCheck(next);
      break;
    }
  }

  return {
    ok: true,
    state: next,
    events: next.events.slice(startEventCount),
  };
}
