import {
  COUNTERSPELL_COLLECT_COST,
  getCardDef,
} from './cards.js';
import {
  BASE_FORM_SHADOW_CAP,
  CHARACTER_BY_ID,
} from './characters.js';
import {
  getAdjacentHexIds,
  HEX_BY_ID,
  hexIdDistance,
} from './hex.js';
import { getEligibleCounterspellIds } from './projection.js';
import {
  canAffordCost,
  isGem,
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
import {
  getConversionOutputs,
  isTwoInputConversion,
  resolveConversionSecondItem,
  validateAction,
} from './validator.js';

function getShadowCap(form: 'BASE' | 'SHADOW'): number {
  return form === 'BASE' ? BASE_FORM_SHADOW_CAP : 5;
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

function healPlayer(
  state: FullGameState,
  playerId: string,
  amount: number,
  reason: string,
): FullGameState {
  if (amount <= 0) return state;
  const target = state.players.find((p) => p.id === playerId);
  if (!target || target.eliminated || target.hp >= target.maxHp) return state;
  const healed = Math.min(target.maxHp - target.hp, amount);
  let next = updatePlayer(state, playerId, (p) => ({
    ...p,
    hp: p.hp + healed,
  }));
  next = addEvent(next, {
    type: 'HEALED',
    actorId: playerId,
    message: `${target.name} recupera +${healed} PS (${reason}) — PS: ${target.hp + healed}/${target.maxHp}.`,
  });
  return next;
}

function applyFortify(state: FullGameState, playerId: string, reason: string): FullGameState {
  const target = state.players.find((p) => p.id === playerId);
  if (!target || target.eliminated) return state;
  if (target.fortifyCharges > 0) return state; // Max 1 Fortify token per player
  let next = updatePlayer(state, playerId, (p) => ({
    ...p,
    fortifyCharges: 2,
  }));
  next = addEvent(next, {
    type: 'STATUS_APPLIED',
    actorId: playerId,
    message: `${target.name} si Fortifica (2 cariche) grazie a ${reason}!`,
  });
  return next;
}

function applyStatusEffect(
  state: FullGameState,
  targetId: string,
  sourceActorId: string | undefined,
  status: 'FREEZE' | 'STUN',
  reason: string,
): FullGameState {
  const target = state.players.find((p) => p.id === targetId);
  if (!target || target.eliminated) return state;

  // Mirror Crab (COMP_GRANCHIO_SPECCHIO): reflects Freeze/Stun back to the attacker!
  let finalTargetId = targetId;
  let next = state;
  if (
    sourceActorId &&
    sourceActorId !== targetId &&
    target.companion?.cardId === 'COMP_GRANCHIO_SPECCHIO'
  ) {
    const attacker = state.players.find((p) => p.id === sourceActorId);
    if (attacker && !attacker.eliminated) {
      finalTargetId = sourceActorId;
      next = addEvent(next, {
        type: 'COMPANION_ABILITY_USED',
        actorId: targetId,
        targetId: sourceActorId,
        message: `Granchio Specchio di ${target.name} riflette ${status === 'FREEZE' ? 'Congelamento' : 'Stordimento'} su ${attacker.name}!`,
      });
    }
  }

  const recipient = next.players.find((p) => p.id === finalTargetId);
  if (!recipient || recipient.eliminated) return next;

  if (status === 'FREEZE') {
    if (recipient.frozen) return next;
    next = updatePlayer(next, finalTargetId, (p) => ({ ...p, frozen: true }));
    next = addEvent(next, {
      type: 'STATUS_APPLIED',
      actorId: sourceActorId,
      targetId: finalTargetId,
      message: `${recipient.name} è Congelato (${reason})!`,
    });
  } else {
    if (!recipient.stunned) {
      next = updatePlayer(next, finalTargetId, (p) => ({ ...p, stunned: true }));
      next = addEvent(next, {
        type: 'STATUS_APPLIED',
        actorId: sourceActorId,
        targetId: finalTargetId,
        message: `${recipient.name} è Stordito (${reason})!`,
      });
    }
    // If Stunned during their own turn, remove 1 resource from their Resource Pool
    if (
      next.turn.activePlayerId === finalTargetId &&
      next.turn.resourcePool.length > 0
    ) {
      const removed = next.turn.resourcePool[0]!;
      next = {
        ...next,
        turn: {
          ...next.turn,
          resourcePool: next.turn.resourcePool.slice(1),
        },
      };
      next = addEvent(next, {
        type: 'STATUS_APPLIED',
        actorId: sourceActorId,
        targetId: finalTargetId,
        message: `Stordimento rimuove 1 ${RESOURCE_LABELS_IT[removed.resource]} dalla Riserva di ${recipient.name}.`,
      });
    }
  }
  return next;
}

function applyScorchToHex(
  state: FullGameState,
  hexId: HexId,
  actorId: string,
  reason: string,
): FullGameState {
  let next = state;
  const existing = next.scorchedHexes[hexId];
  const updatedScorched: Partial<Record<HexId, 1 | 2>> = {
    ...next.scorchedHexes,
    ...(existing === undefined ? { [hexId]: 2 as const } : {}),
  };
  next = {
    ...next,
    scorchedHexes: updatedScorched,
  };
  next = addEvent(next, {
    type: 'HEX_SCORCHED',
    actorId,
    message: `${HEX_BY_ID[hexId].name} viene Bruciata (${reason})!`,
  });

  // Deal 1 DMG to each enemy on that tile (cross-expansion: Frozen player thaws instead of taking 1 DMG!)
  const enemiesOnHex = getClockwisePlayersAfter(
    next.turnOrder,
    next.players,
    actorId,
  ).filter((id) => {
    const p = next.players.find((pl) => pl.id === id);
    return p && !p.eliminated && p.id !== actorId && p.hexId === hexId;
  });

  for (const oppId of enemiesOnHex) {
    if (next.phase === 'GAME_OVER') return next;
    const opp = next.players.find((p) => p.id === oppId);
    if (!opp || opp.eliminated) continue;
    if (opp.frozen) {
      next = updatePlayer(next, oppId, (p) => ({ ...p, frozen: false }));
      next = addEvent(next, {
        type: 'DAMAGE_PREVENTED',
        actorId: oppId,
        message: `${opp.name} scioglie il proprio Congelamento invece di subire 1 DANNO da Bruciatura!`,
      });
    } else {
      next = applyDamageAndCheckElimination(next, oppId, 1, actorId, `Bruciatura (${reason})`);
    }
  }

  // Char Bull (COMP_TORO_CARBONIZZATO): each enemy who owns Char Bull deals 1 DMG to the scorcher
  for (const p of next.players) {
    if (next.phase === 'GAME_OVER') return next;
    if (!p.eliminated && p.id !== actorId && p.companion?.cardId === 'COMP_TORO_CARBONIZZATO') {
      next = addEvent(next, {
        type: 'COMPANION_ABILITY_USED',
        actorId: p.id,
        targetId: actorId,
        message: `Toro Carbonizzato di ${p.name} contrattacca per 1 DANNO!`,
      });
      next = applyDamageAndCheckElimination(next, actorId, 1, p.id, 'Toro Carbonizzato');
    }
  }

  return next;
}

function triggerScorchedHexStepDamage(
  state: FullGameState,
  playerId: string,
  hexId: HexId,
  contextLabel: string,
): FullGameState {
  const charges = state.scorchedHexes[hexId];
  if (!charges) return state;

  const updatedScorched: Partial<Record<HexId, 1 | 2>> = { ...state.scorchedHexes };
  if (charges === 2) {
    updatedScorched[hexId] = 1;
  } else {
    delete updatedScorched[hexId];
  }
  let next: FullGameState = {
    ...state,
    scorchedHexes: updatedScorched,
  };
  next = applyDamageAndCheckElimination(
    next,
    playerId,
    1,
    undefined,
    `Bruciatura su ${HEX_BY_ID[hexId].name} (${contextLabel})`,
  );
  return next;
}

function applyDamageAndCheckElimination(
  state: FullGameState,
  targetId: string,
  damage: number,
  sourceActorId: string | undefined,
  reason: string,
  unreduceable = false,
): FullGameState {
  if (damage <= 0) {
    return state;
  }
  const target = state.players.find((p) => p.id === targetId);
  if (!target || target.eliminated) {
    return state;
  }

  let next = state;
  let effectiveDmg = damage;

  // Fortify token (-1 DMG, decrement 2 -> 1 -> 0) unless unreduceable
  if (!unreduceable && target.fortifyCharges > 0 && effectiveDmg > 0) {
    effectiveDmg = Math.max(0, effectiveDmg - 1);
    const remainingFortify = target.fortifyCharges - 1;
    next = updatePlayer(next, targetId, (p) => ({
      ...p,
      fortifyCharges: remainingFortify,
    }));
    next = addEvent(next, {
      type: 'DAMAGE_PREVENTED',
      actorId: targetId,
      message: `Fortificazione riduce di 1 i DANNI contro ${target.name} (${remainingFortify} cariche rimaste).`,
    });
  }

  // Dread the Ironclad passive: when taking lethal enemy DMG in Shadow Form with Shadow Energy, spend Shadow Energy to survive!
  const targetAfterFortify = next.players.find((p) => p.id === targetId)!;
  if (
    !unreduceable &&
    effectiveDmg > 0 &&
    sourceActorId &&
    sourceActorId !== targetId &&
    targetAfterFortify.characterId === 'DREAD' &&
    targetAfterFortify.form === 'SHADOW' &&
    targetAfterFortify.shadowEnergy > 0 &&
    effectiveDmg >= targetAfterFortify.hp
  ) {
    const needed = Math.min(
      targetAfterFortify.shadowEnergy,
      effectiveDmg - targetAfterFortify.hp + 1,
    );
    if (needed > 0) {
      effectiveDmg -= needed;
      next = updatePlayer(next, targetId, (p) => ({
        ...p,
        shadowEnergy: p.shadowEnergy - needed,
      }));
      next = addEvent(next, {
        type: 'SHADOW_ABILITY_USED',
        actorId: targetId,
        message: `Dread il Corazzato spende ${needed} Energia Ombra per ridurre di ${needed} i DANNI letali!`,
      });
    }
  }

  if (effectiveDmg <= 0) {
    return next;
  }

  const curTarget = next.players.find((p) => p.id === targetId)!;
  const newHp = Math.max(0, curTarget.hp - effectiveDmg);
  next = updatePlayer(next, targetId, (p) => ({
    ...p,
    hp: newHp,
  }));

  next = addEvent(next, {
    type: 'DAMAGE_DEALT',
    actorId: sourceActorId,
    targetId,
    message: `${curTarget.name} subisce ${effectiveDmg} DANNI (${reason}) — PS: ${newHp}/${curTarget.maxHp}.`,
  });

  if (newHp <= 0) {
    // Ashe the Inferno passive (once per game): spend Shadow Energy (1..5) to revive with that much HP!
    const dying = next.players.find((p) => p.id === targetId)!;
    if (
      dying.characterId === 'ASHE' &&
      dying.form === 'SHADOW' &&
      !dying.asheReviveUsed &&
      dying.shadowEnergy > 0
    ) {
      const revivedHp = Math.min(5, dying.shadowEnergy);
      next = updatePlayer(next, targetId, (p) => ({
        ...p,
        hp: revivedHp,
        shadowEnergy: 0,
        asheReviveUsed: true,
      }));
      next = addEvent(next, {
        type: 'SHADOW_ABILITY_USED',
        actorId: targetId,
        message: `Ashe l'Inferno risorge dalle ceneri spendendo ${revivedHp} Energia Ombra e torna a ${revivedHp} PS!`,
      });
      return next;
    }

    // Immediately eliminate player: Main Deck cards -> mainDiscard, Counterspells -> bottom of counterspellDeck
    const mainCardsToDiscard: CardInstance[] = [];
    const counterspellsToReturn: CardInstance[] = [];
    for (const card of dying.spellBook) {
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
        frozen: false,
        stunned: false,
        fortifyCharges: 0,
      })),
      mainDiscard: [...next.mainDiscard, ...mainCardsToDiscard],
      counterspellDeck: [...next.counterspellDeck, ...counterspellsToReturn],
    };

    next = addEvent(next, {
      type: 'PLAYER_ELIMINATED',
      targetId,
      message: `${dying.name} raggiunge 0 PS ed è eliminato dalla partita!`,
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

function recordActionAndCheckUnderseaHealer(
  state: FullGameState,
  playerId: string,
  actionBucket: string,
): FullGameState {
  const prevCount = state.turn.actionCountsThisTurn[actionBucket] ?? 0;
  const newCount = prevCount + 1;
  let next: FullGameState = {
    ...state,
    turn: {
      ...state.turn,
      actionCountsThisTurn: {
        ...state.turn.actionCountsThisTurn,
        [actionBucket]: newCount,
      },
    },
  };
  const p = next.players.find((pl) => pl.id === playerId);
  if (p && !p.eliminated && p.companion?.cardId === 'COMP_GUARITORE_ABISSALE' && newCount === 3) {
    next = healPlayer(next, playerId, 2, 'Guaritore Abissale (3× stessa azione)');
  }
  return next;
}

function resolvePendingAttack(state: FullGameState, attack: PendingAttack): FullGameState {
  let next: FullGameState = {
    ...state,
    pendingAttack: null,
    phase: 'PHASE_2',
  };

  const spellDef = getCardDef(attack.spellCardId) as AttackSpellCardDef;
  const responseByDefender = new Map<string, CounterspellResponseRecord>();
  for (const r of attack.responses) {
    responseByDefender.set(r.defenderId, r);
  }

  let anyDamageDealt = false;
  let firstDamagedDefenderId: string | null = null;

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
    let dmg = attack.baseDamage;

    // Sciame d'Ombra: double damage vs Shadow Form
    if (spellDef.doubleDamageVsShadowForm && defender.form === 'SHADOW') {
      dmg *= 2;
    }

    // 1. Insetto Fulmine vs Shadow Form
    if (spellDef.zeroDamageVsShadowForm && defender.form === 'SHADOW') {
      next = addEvent(next, {
        type: 'DAMAGE_PREVENTED',
        actorId: defender.id,
        message: `${defender.name} è in Forma Ombra: ${spellDef.name} infligge 0 DANNI!`,
      });
      continue;
    }

    // 2. Picchi d'Autunno sole-occupant immunity
    if (!spellDef.unreduceable && defender.hexId === 'PICCHI_DAUTUNNO') {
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

    if (!spellDef.unreduceable) {
      // 3. Caverna di Cristallo (>1 DMG -> -1 DMG)
      if (defender.hexId === 'CAVERNA_DI_CRISTALLO' && dmg > 1) {
        dmg -= 1;
        next = addEvent(next, {
          type: 'DAMAGE_PREVENTED',
          actorId: defender.id,
          message: `Caverna di Cristallo riduce di 1 i DANNI contro ${defender.name}.`,
        });
      }

      // 4. Panda Protettivo (>1 DMG -> -1 DMG)
      if (defender.companion?.cardId === 'COMP_PANDA_PROTETTIVO' && dmg > 1) {
        dmg -= 1;
        next = addEvent(next, {
          type: 'DAMAGE_PREVENTED',
          actorId: defender.id,
          message: `Panda Protettivo riduce di 1 i DANNI contro ${defender.name}.`,
        });
      }

      // 5. Counterspell damage reduction
      if (resp?.counterspellCardId === 'CTR_CUPOLA_PROTETTIVA') {
        dmg = 0;
      } else if (resp?.counterspellCardId === 'CTR_SCUDO_APPUNTITO') {
        dmg = Math.max(0, dmg - 2);
      } else if (
        resp?.counterspellCardId === 'CTR_SFASAMENTO' ||
        resp?.counterspellCardId === 'CTR_FURTO_CONOSCENZA'
      ) {
        dmg = Math.max(0, dmg - 1);
      }
    }

    // 6. Apply incoming Attack Spell damage
    if (dmg > 0) {
      anyDamageDealt = true;
      if (!firstDamagedDefenderId) firstDamagedDefenderId = defender.id;
      next = applyDamageAndCheckElimination(
        next,
        defender.id,
        dmg,
        attacker.id,
        spellDef.name,
        Boolean(spellDef.unreduceable),
      );
    } else if (attack.baseDamage > 0) {
      next = addEvent(next, {
        type: 'DAMAGE_PREVENTED',
        actorId: defender.id,
        message: `I DANNI di ${spellDef.name} su ${defender.name} sono ridotti a 0!`,
      });
    }

    if (next.phase === 'GAME_OVER') return next;

    // 7. Expansion Spell secondary effects on surviving defender
    const defAfterDmg = next.players.find((p) => p.id === defender.id);
    if (defAfterDmg && !defAfterDmg.eliminated) {
      if (spellDef.applyStatus) {
        next = applyStatusEffect(
          next,
          defender.id,
          attacker.id,
          spellDef.applyStatus,
          spellDef.name,
        );
      }

      if (spellDef.discardTargetBookCard) {
        const curDef = next.players.find((p) => p.id === defender.id)!;
        const discardable = curDef.spellBook.find(
          (c) => getCardDef(c.cardId).kind !== 'COUNTERSPELL',
        );
        if (discardable) {
          next = {
            ...updatePlayer(next, defender.id, (p) => ({
              ...p,
              spellBook: p.spellBook.filter((c) => c.instanceId !== discardable.instanceId),
            })),
            mainDiscard: [...next.mainDiscard, discardable],
          };
          next = addEvent(next, {
            type: 'DAMAGE_DEALT',
            actorId: attacker.id,
            targetId: defender.id,
            message: `${spellDef.name} costringe ${curDef.name} a scartare ${getCardDef(discardable.cardId).name}!`,
          });
        }
      }

      if (spellDef.pushTargetHex) {
        const curDef = next.players.find((p) => p.id === defender.id)!;
        const adj = getAdjacentHexIds(curDef.hexId, next.activeHexIds);
        const dest = adj.find((h) => h !== attacker.hexId) ?? adj[0];
        if (dest) {
          next = updatePlayer(next, defender.id, (p) => ({ ...p, hexId: dest }));
          next = addEvent(next, {
            type: 'TRAVELED',
            actorId: defender.id,
            message: `${spellDef.name} spinge ${curDef.name} su ${HEX_BY_ID[dest].name}!`,
          });
        }
      }
    }

    // 8. Counterspell side effects
    const ctrId = resp?.counterspellCardId;
    if (ctrId === 'CTR_FUGA' && resp?.destinationHexId) {
      const defNow = next.players.find((p) => p.id === defender.id);
      if (defNow && !defNow.eliminated) {
        next = updatePlayer(next, defender.id, (p) => ({
          ...p,
          hexId: resp.destinationHexId!,
        }));
        next = addEvent(next, {
          type: 'TRAVELED',
          actorId: defender.id,
          message: `${defender.name} fugge su ${HEX_BY_ID[resp.destinationHexId].name} grazie a Fuga!!`,
        });
      }
    } else if (ctrId === 'CTR_PUGNI_GELIDI') {
      next = applyStatusEffect(next, attacker.id, defender.id, 'FREEZE', 'Pugni Gelidi');
    } else if (ctrId === 'CTR_ONDE_FOLGORANTI') {
      next = applyStatusEffect(next, attacker.id, defender.id, 'STUN', 'Onde Folgoranti');
    } else if (ctrId === 'CTR_VIBRAZIONI_POSITIVE') {
      next = healPlayer(next, defender.id, 2, 'Vibrazioni Positive');
    } else if (ctrId === 'CTR_FURTO_CONOSCENZA') {
      const dNow = next.players.find((p) => p.id === defender.id);
      if (dNow && !dNow.eliminated) {
        const cap = getShadowCap(dNow.form);
        next = updatePlayer(next, defender.id, (p) => ({
          ...p,
          shadowEnergy: Math.min(cap, p.shadowEnergy + 1),
        }));
      }
    } else if (ctrId === 'CTR_SCUDO_TERMICO' || ctrId === 'CTR_SFASAMENTO') {
      next = applyFortify(
        next,
        defender.id,
        ctrId === 'CTR_SFASAMENTO' ? 'Sfasamento' : 'Scudo Termico',
      );
    } else if (ctrId === 'CTR_FIAMMA_CURATIVA') {
      const dNow = next.players.find((p) => p.id === defender.id);
      if (dNow && !dNow.eliminated) {
        if (next.scorchedHexes[dNow.hexId]) {
          const updatedScorched = { ...next.scorchedHexes };
          delete updatedScorched[dNow.hexId];
          next = { ...next, scorchedHexes: updatedScorched };
        }
        next = healPlayer(next, defender.id, 2, 'Fiamma Curativa');
      }
    } else if (ctrId === 'CTR_VARCO_ARCANO') {
      next = applyScorchToHex(next, attacker.hexId, defender.id, 'Varco Arcano');
    }

    if (next.phase === 'GAME_OVER') return next;

    // 9. Riccio Spinoso (>1 Attack Spell DMG dealt -> 1 recoil DMG)
    if (dmg > 1 && defender.companion?.cardId === 'COMP_RICCIO_SPINOSO') {
      next = addEvent(next, {
        type: 'COMPANION_ABILITY_USED',
        actorId: defender.id,
        targetId: attacker.id,
        message: `Riccio Spinoso di ${defender.name} contrattacca infliggendo 1 DANNO a ${attacker.name}!`,
      });
      next = applyDamageAndCheckElimination(next, attacker.id, 1, defender.id, 'Riccio Spinoso');
    }

    // 10. Api Ovunque (3 recoil DMG)
    if (next.phase !== 'GAME_OVER' && ctrId === 'CTR_API_OVUNQUE') {
      next = applyDamageAndCheckElimination(next, attacker.id, 3, defender.id, 'Api Ovunque');
    }
  }

  if (next.phase === 'GAME_OVER') {
    return next;
  }

  // Scorch target hex(es) if tier specifies scorchTargetHex (Combustion Blast, Comet Storm, Scorching Bolts)
  if (attack.scorchTargetHex) {
    const hexesToScorch: HexId[] =
      attack.targetHexIds && attack.targetHexIds.length > 0
        ? [...attack.targetHexIds]
        : attack.targetHexId
          ? [attack.targetHexId]
          : [];
    for (const h of hexesToScorch) {
      if (next.phase === 'GAME_OVER') return next;
      next = applyScorchToHex(next, h, attack.attackerId, spellDef.name);
    }
  }

  if (next.phase === 'GAME_OVER') return next;

  // Caster post-cast benefits (healCaster, fortifyCaster, freeRerollDiceCount)
  const attackerMid = next.players.find((p) => p.id === attack.attackerId)!;
  if (!attackerMid.eliminated) {
    if (spellDef.healCaster) {
      next = healPlayer(next, attackerMid.id, spellDef.healCaster, spellDef.name);
    }
    if (spellDef.fortifyCaster) {
      next = applyFortify(next, attackerMid.id, spellDef.name);
    }
    if (spellDef.freeRerollDiceCount && spellDef.freeRerollDiceCount > 0) {
      let rerollsLeft = spellDef.freeRerollDiceCount;
      let rngState = next.rngState;
      const newPool = next.turn.resourcePool.map((item) => {
        if (
          rerollsLeft > 0 &&
          item.source === 'DIE' &&
          item.resource !== 'CURSED_CRYSTAL' &&
          !isGem(item.resource)
        ) {
          rerollsLeft--;
          const rolled = rollDieFace(item.dieColor!, rngState);
          rngState = rolled.nextRngState;
          return { ...item, resource: rolled.face };
        }
        return item;
      });
      if (rerollsLeft < spellDef.freeRerollDiceCount) {
        next = {
          ...next,
          rngState,
          turn: { ...next.turn, resourcePool: newPool },
        };
      }
    }

    // Expansion Home Hex attack-damage bonuses (auto-apply beneficial crystal cleanse on Fiery Meadows)
    if (anyDamageDealt && firstDamagedDefenderId) {
      const victim = next.players.find((p) => p.id === firstDamagedDefenderId);
      if (
        attackerMid.hexId === 'PRATI_INFUOCATI' &&
        victim &&
        !victim.eliminated &&
        canAffordCost(next.turn.resourcePool, { CURSED_CRYSTAL: 1 })
      ) {
        const pay = solveResourcePayment(next.turn.resourcePool, { CURSED_CRYSTAL: 1 });
        if (pay.ok) {
          next = {
            ...next,
            turn: {
              ...next.turn,
              resourcePool: removePoolItems(next.turn.resourcePool, pay.spentItemIds),
            },
          };
          next = applyScorchToHex(next, victim.hexId, attackerMid.id, 'Prati Infuocati');
        }
      }
    }
  }

  if (next.phase === 'GAME_OVER') return next;

  // If attacker died from recoil, immediately advance turn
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

  // 1. Apply Cursed Crystal damage (1 DMG per remaining Cursed Crystal)
  const cursedCount = next.turn.resourcePool.filter(
    (p) => p.resource === 'CURSED_CRYSTAL',
  ).length;
  if (cursedCount > 0) {
    next = addEvent(next, {
      type: 'CURSED_DAMAGE',
      actorId: activePlayer.id,
      message: `${activePlayer.name} subisce ${cursedCount} DANNI da ${cursedCount} Cristall${cursedCount === 1 ? 'o' : 'i'} Maledett${cursedCount === 1 ? 'o' : 'i'}.`,
    });
    next = applyDamageAndCheckElimination(
      next,
      activePlayer.id,
      cursedCount,
      undefined,
      'Cristalli Maledetti',
    );
  }

  if (next.phase === 'GAME_OVER') return next;

  // 2. End-of-turn Scorched Hex damage
  const activeMid = next.players.find((p) => p.id === next.turn.activePlayerId)!;
  if (!activeMid.eliminated && next.scorchedHexes[activeMid.hexId]) {
    next = triggerScorchedHexStepDamage(next, activeMid.id, activeMid.hexId, 'fine turno');
  }

  if (next.phase === 'GAME_OVER') return next;

  // 3. End-of-turn Companion triggers (Tartaruga Frantumante, Criceto del Raccolto)
  const activeAfter = next.players.find((p) => p.id === next.turn.activePlayerId)!;
  if (!activeAfter.eliminated) {
    if (activeAfter.companion?.cardId === 'COMP_CRICETO_RACCOLTO' && activeAfter.fortifyCharges > 0) {
      next = healPlayer(next, activeAfter.id, 1, 'Criceto del Raccolto');
    }

    if (activeAfter.companion?.cardId === 'COMP_TARTARUGA_FRANTUMANTE') {
      const sameHexEnemies = getClockwisePlayersAfter(
        next.turnOrder,
        next.players,
        activeAfter.id,
      ).filter((id) => {
        const p = next.players.find((pl) => pl.id === id);
        return p && !p.eliminated && p.id !== activeAfter.id && p.hexId === activeAfter.hexId;
      });
      if (sameHexEnemies.length > 0) {
        next = addEvent(next, {
          type: 'COMPANION_ABILITY_USED',
          actorId: activeAfter.id,
          message: `Tartaruga Frantumante di ${activeAfter.name} schiaccia gli avversari su ${HEX_BY_ID[activeAfter.hexId].name}!`,
        });
        for (const oppId of sameHexEnemies) {
          if (next.phase === 'GAME_OVER') return next;
          next = applyDamageAndCheckElimination(
            next,
            oppId,
            1,
            activeAfter.id,
            'Tartaruga Frantumante',
          );
        }
      }
    }

    // 4. Clear Freeze / Stun tokens if player started the turn with them
    if (next.turn.startedFrozen || next.turn.startedStunned) {
      next = updatePlayer(next, activeAfter.id, (p) => ({
        ...p,
        frozen: next.turn.startedFrozen ? false : p.frozen,
        stunned: next.turn.startedStunned ? false : p.stunned,
      }));
    }
  }

  if (next.phase === 'GAME_OVER') return next;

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

      // Masked Monkey (COMP_SCIMMIA_MASCHERATA): remove 1 Cursed Crystal on Travel
      if (player.companion?.cardId === 'COMP_SCIMMIA_MASCHERATA') {
        const cursed = next.turn.resourcePool.find((i) => i.resource === 'CURSED_CRYSTAL');
        if (cursed) {
          next = {
            ...next,
            turn: {
              ...next.turn,
              resourcePool: removePoolItems(next.turn.resourcePool, [cursed.id]),
            },
          };
          next = addEvent(next, {
            type: 'COMPANION_ABILITY_USED',
            actorId: playerId,
            message: `Scimmia Mascherata rimuove 1 Cristallo Maledetto dalla Riserva di ${player.name}.`,
          });
        }
      }

      // Travel onto Scorched Hex: Ferret Prowler heals +1 HP, then take 1 DMG and decrement Scorch
      if (next.scorchedHexes[action.destinationHexId]) {
        if (player.companion?.cardId === 'COMP_FURETTO_PREDATORE') {
          next = healPlayer(next, playerId, 1, 'Furetto Predatore');
        }
        next = triggerScorchedHexStepDamage(
          next,
          playerId,
          action.destinationHexId,
          'viaggio',
        );
      }

      if (next.phase !== 'GAME_OVER') {
        next = recordActionAndCheckUnderseaHealer(next, playerId, 'TRAVEL');
        const actorNow = next.players.find((p) => p.id === playerId);
        if (actorNow?.eliminated) {
          next = advanceToNextAliveTurn(next);
        }
      }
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
      next = recordActionAndCheckUnderseaHealer(next, playerId, 'REROLL');
      break;
    }

    case 'PROTECT': {
      const hasSwampMonster = player.companion?.cardId === 'COMP_MOSTRO_PALUDE';
      const removeAll =
        hasSwampMonster &&
        (action.removeAllCursed === true ||
          (!action.poolItemId && action.removeAllCursed !== false));

      let idsToRemove: string[];
      if (removeAll) {
        idsToRemove = next.turn.resourcePool
          .filter((p) => p.resource === 'CURSED_CRYSTAL')
          .map((p) => p.id);
      } else {
        const targetItem = action.poolItemId
          ? next.turn.resourcePool.find((p) => p.id === action.poolItemId)!
          : next.turn.resourcePool.find((p) => p.resource === 'CURSED_CRYSTAL')!;
        idsToRemove = [targetItem.id];
      }

      next = {
        ...next,
        turn: {
          ...next.turn,
          actionPoints: next.turn.actionPoints - 1,
          resourcePool: removePoolItems(next.turn.resourcePool, idsToRemove),
        },
      };
      next = addEvent(next, {
        type: 'PROTECTED',
        actorId: playerId,
        message:
          idsToRemove.length > 1
            ? `${player.name} usa Proteggere (Mostro della Palude) e rimuove ${idsToRemove.length} Cristalli Maledetti dalla Riserva!`
            : `${player.name} usa Proteggere e rimuove 1 Cristallo Maledetto dalla Riserva.`,
      });

      if (action.targetHexId) {
        const targetHex = action.targetHexId;
        const opponentsOnHex = getClockwisePlayersAfter(
          next.turnOrder,
          next.players,
          playerId,
        ).filter((id) => {
          const p = next.players.find((pl) => pl.id === id);
          return p && !p.eliminated && p.id !== playerId && p.hexId === targetHex;
        });
        next = addEvent(next, {
          type: 'COMPANION_ABILITY_USED',
          actorId: playerId,
          message: `Polpo Occulto di ${player.name} colpisce ${HEX_BY_ID[targetHex].name} per 1 DANNO!`,
        });
        for (const oppId of opponentsOnHex) {
          if (next.phase === 'GAME_OVER') break;
          next = applyDamageAndCheckElimination(next, oppId, 1, playerId, 'Polpo Occulto');
        }
      }
      if (next.phase !== 'GAME_OVER') {
        next = recordActionAndCheckUnderseaHealer(next, playerId, 'PROTECT');
      }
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
      next = recordActionAndCheckUnderseaHealer(next, playerId, 'REFRESH');
      break;
    }

    case 'COLLECT': {
      const hexId = player.hexId;
      const tile = HEX_BY_ID[hexId];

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

        // Scaled Alchemist (COMP_ALCHIMISTA_SQUAMATO): +2 HP when collecting a Resource card
        if (cardDef.kind === 'RESOURCE' && player.companion?.cardId === 'COMP_ALCHIMISTA_SQUAMATO') {
          next = healPlayer(next, playerId, 2, 'Alchimista Squamato');
        }
      }
      next = recordActionAndCheckUnderseaHealer(next, playerId, 'COLLECT');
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
        return {
          ok: false,
          code: 'INVALID_CONVERSION',
          message: 'Non è un Incantesimo di Conversione.',
        };
      }
      const sourceItem = next.turn.resourcePool.find(
        (p) => p.id === action.sourcePoolItemId,
      )!;
      const outputs = getConversionOutputs(
        def.conversionKind,
        sourceItem.resource,
        action.targetResource,
      );
      if (!outputs) {
        return { ok: false, code: 'INVALID_CONVERSION', message: 'Conversione non valida.' };
      }

      const consumedIds = [sourceItem.id];
      if (isTwoInputConversion(def.conversionKind)) {
        const second = resolveConversionSecondItem(
          def.conversionKind,
          next.turn.resourcePool,
          sourceItem.id,
          action.secondSourcePoolItemId,
        )!;
        consumedIds.push(second.id);
      }

      let poolAfter = removePoolItems(next.turn.resourcePool, consumedIds);
      let tokenSeq = next.turn.nextTokenSeq;
      const addedTokens: PoolItem[] = outputs.map((resource: ResourceType) => ({
        id: `tok-${next.turn.turnNumber}-${tokenSeq++}`,
        source: 'TOKEN',
        resource,
      }));
      poolAfter = [...poolAfter, ...addedTokens];

      next = {
        ...next,
        turn: {
          ...next.turn,
          actionPoints: next.turn.actionPoints - 1,
          resourcePool: poolAfter,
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

      // Molten Rock conversion side effects (Fortify / clear Scorch)
      if (
        def.conversionKind === 'TWO_ORBS_TO_GEM_FORTIFY' ||
        def.conversionKind === 'SHADOW_TO_GEM_FORTIFY'
      ) {
        next = applyFortify(next, playerId, def.name);
      } else if (def.conversionKind === 'SHADOW_TO_GEM_CLEAR_SCORCH') {
        if (next.scorchedHexes[player.hexId]) {
          const updatedScorched = { ...next.scorchedHexes };
          delete updatedScorched[player.hexId];
          next = { ...next, scorchedHexes: updatedScorched };
        }
      } else if (def.conversionKind === 'GEM_TO_ORB_CLEAR_ADJ_SCORCH') {
        const adjScorched = getAdjacentHexIds(player.hexId, next.activeHexIds).find(
          (h) => next.scorchedHexes[h] !== undefined,
        );
        if (adjScorched) {
          const updatedScorched = { ...next.scorchedHexes };
          delete updatedScorched[adjScorched];
          next = { ...next, scorchedHexes: updatedScorched };
        }
      }

      if (action.ravenSpendOrb) {
        const orbPayment = solveResourcePayment(
          next.turn.resourcePool,
          { ANY_ORB: 1 },
          action.ravenOrbPoolItemId ? [action.ravenOrbPoolItemId] : undefined,
        );
        if (orbPayment.ok) {
          next = {
            ...next,
            turn: {
              ...next.turn,
              resourcePool: removePoolItems(next.turn.resourcePool, orbPayment.spentItemIds),
            },
          };
          next = healPlayer(next, playerId, 1, 'Corvo Curativo');
        }
      }
      next = recordActionAndCheckUnderseaHealer(next, playerId, 'CAST');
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
      next = recordActionAndCheckUnderseaHealer(next, playerId, 'CAST');

      const clockwiseOthers = getClockwisePlayersAfter(
        next.turnOrder,
        next.players,
        playerId,
      ).filter((id) => id !== playerId);

      const resolvedHexIds: readonly HexId[] | undefined =
        def.targetMode === 'MULTI_HEX_TILE'
          ? (action.targetHexIds ?? (action.targetHexId ? [action.targetHexId] : []))
          : undefined;

      const affectedDefenderIds =
        def.targetMode === 'SINGLE_OPPONENT'
          ? [action.targetPlayerId!]
          : def.targetMode === 'HEX_TILE'
            ? clockwiseOthers.filter((id) => {
                const p = next.players.find((pl) => pl.id === id);
                return p && !p.eliminated && p.hexId === action.targetHexId;
              })
            : clockwiseOthers.filter((id) => {
                const p = next.players.find((pl) => pl.id === id);
                return p && !p.eliminated && resolvedHexIds!.includes(p.hexId);
              });

      const targetLabel =
        def.targetMode === 'SINGLE_OPPONENT'
          ? next.players.find((p) => p.id === action.targetPlayerId)!.name
          : def.targetMode === 'HEX_TILE'
            ? HEX_BY_ID[action.targetHexId!].name
            : resolvedHexIds!.map((h) => HEX_BY_ID[h].name).join(', ');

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
        targetHexIds: resolvedHexIds,
        baseDamage: tier.damage,
        scorchTargetHex: tier.scorchTargetHex,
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

        next = {
          ...updatePlayer(next, playerId, (p) => ({
            ...p,
            spellBook: p.spellBook.filter((c) => c.instanceId !== ctrCard.instanceId),
          })),
          counterspellDeck: [...next.counterspellDeck, ctrCard],
        };

        next = addEvent(next, {
          type: 'COUNTERSPELL_ACTIVATED',
          actorId: playerId,
          message: `${defender.name} rivela ${ctrDef.name}!`,
        });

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
        next = healPlayer(next, playerId, 5, charDef.shadowAbilityName);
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
            true, // Kit's damage cannot be reduced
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
          true,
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
      } else if (player.characterId === 'FROST') {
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
          next = applyStatusEffect(next, oppId, playerId, 'FREEZE', charDef.shadowAbilityName);
        }
      } else if (player.characterId === 'TALON') {
        const opponents = getClockwisePlayersAfter(
          next.turnOrder,
          next.players,
          playerId,
        ).filter((id) => {
          const p = next.players.find((pl) => pl.id === id);
          return p && !p.eliminated && p.id !== playerId && p.hexId === player.hexId;
        });
        for (const oppId of opponents) {
          next = applyStatusEffect(next, oppId, playerId, 'STUN', charDef.shadowAbilityName);
        }
      } else if (player.characterId === 'ASHE') {
        next = applyScorchToHex(next, action.targetHexId!, playerId, charDef.shadowAbilityName);
      } else if (player.characterId === 'DREAD') {
        next = applyFortify(next, playerId, charDef.shadowAbilityName);
      }

      const actorAfterShadow = next.players.find((p) => p.id === playerId);
      if (next.phase !== 'GAME_OVER' && actorAfterShadow?.eliminated) {
        next = advanceToNextAliveTurn(next);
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
