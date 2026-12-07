import {
  buildDeckInstances,
  COMPANION_CARDS,
  COUNTERSPELL_CARDS,
  filterCardsByExpansions,
  MAIN_DECK_CARDS,
} from './cards.js';
import {
  BASE_ACTION_POINTS,
  CHARACTER_BY_ID,
  getAvailableCharacters,
  getMaxPlayersForExpansions,
  MAX_HP,
} from './characters.js';
import {
  getActiveHexIds,
  getActiveMarketHexIds,
  getAdjacentHexIds,
  HEX_BY_ID,
} from './hex.js';
import { RESOURCE_LABELS_IT, rollInitialDice } from './resources.js';
import { normalizeSeed, shuffle } from './rng.js';
import type {
  CardInstance,
  ExpansionId,
  FullGameState,
  GameEvent,
  GameSetupConfig,
  HexId,
  PlayerState,
  PoolItem,
} from './types.js';

export function appendEvent(
  events: readonly GameEvent[],
  nextEventSeq: number,
  turnNumber: number,
  event: Omit<GameEvent, 'seq' | 'turnNumber'>,
): { readonly events: GameEvent[]; readonly nextEventSeq: number } {
  return {
    events: [
      ...events,
      {
        ...event,
        seq: nextEventSeq,
        turnNumber,
      },
    ],
    nextEventSeq: nextEventSeq + 1,
  };
}

/**
 * Executes Phase 1 (roll 5 dice — or 4 if Stunned — + start-of-turn hex trigger)
 * for `activePlayerId` and transitions directly into Phase 2 with 4 AP (or 5 AP with Idra Repentina).
 */
export function startTurnPhase1(
  state: FullGameState,
  activePlayerId: string,
  turnNumber: number,
): FullGameState {
  const playerIdx = state.players.findIndex((p) => p.id === activePlayerId);
  if (playerIdx === -1) {
    throw new Error(`Cannot start turn for unknown player ${activePlayerId}`);
  }
  const activePlayer = state.players[playerIdx]!;

  let rngState = state.rngState;
  let events: GameEvent[] = [...state.events];
  let nextEventSeq = state.nextEventSeq;

  const turnStarted = appendEvent(events, nextEventSeq, turnNumber, {
    type: 'TURN_STARTED',
    actorId: activePlayer.id,
    message: `Inizia il turno ${turnNumber} di ${activePlayer.name}.`,
  });
  events = turnStarted.events;
  nextEventSeq = turnStarted.nextEventSeq;

  const startedFrozen = activePlayer.frozen;
  const startedStunned = activePlayer.stunned;
  const diceCount = startedStunned ? 4 : 5;

  const rolled = rollInitialDice(rngState, diceCount);
  rngState = rolled.nextRngState;
  const pool: PoolItem[] = [...rolled.items];
  let nextTokenSeq = 1;

  const diceSummary = pool.map((p) => RESOURCE_LABELS_IT[p.resource]).join(', ');
  const diceEvt = appendEvent(events, nextEventSeq, turnNumber, {
    type: 'DICE_ROLLED',
    actorId: activePlayer.id,
    message: startedStunned
      ? `${activePlayer.name} è Stordito e tira solo 4 dadi: ${diceSummary}.`
      : `${activePlayer.name} tira i dadi: ${diceSummary}.`,
  });
  events = diceEvt.events;
  nextEventSeq = diceEvt.nextEventSeq;

  let updatedPlayer = activePlayer;
  const tile = HEX_BY_ID[activePlayer.hexId];

  if (tile.startOfTurnHeal && activePlayer.hp < activePlayer.maxHp) {
    const healed = Math.min(activePlayer.maxHp - activePlayer.hp, tile.startOfTurnHeal);
    updatedPlayer = {
      ...updatedPlayer,
      hp: updatedPlayer.hp + healed,
    };
    const healEvt = appendEvent(events, nextEventSeq, turnNumber, {
      type: 'HEX_START_TRIGGER',
      actorId: activePlayer.id,
      message: `${tile.name}: ${activePlayer.name} recupera +${healed} PS (${updatedPlayer.hp}/${updatedPlayer.maxHp}).`,
    });
    events = healEvt.events;
    nextEventSeq = healEvt.nextEventSeq;
  }

  if (tile.startOfTurnToken) {
    pool.push({
      id: `tok-${turnNumber}-${nextTokenSeq++}`,
      source: 'TOKEN',
      resource: tile.startOfTurnToken,
    });
    const tokEvt = appendEvent(events, nextEventSeq, turnNumber, {
      type: 'HEX_START_TRIGGER',
      actorId: activePlayer.id,
      message: `${tile.name}: ${activePlayer.name} aggiunge 1 ${RESOURCE_LABELS_IT[tile.startOfTurnToken]} alla Riserva.`,
    });
    events = tokEvt.events;
    nextEventSeq = tokEvt.nextEventSeq;
  }

  // Ember Raptor (Molten Rock): start-of-turn Scorch an adjacent occupied hex (or clear a Scorch if none occupied)
  let scorchedHexes: Partial<Record<HexId, 1 | 2>> = { ...state.scorchedHexes };
  let players = state.players.map((p, idx) => (idx === playerIdx ? updatedPlayer : p));

  if (updatedPlayer.companion?.cardId === 'COMP_RAPTOR_BRACE') {
    const adjHexes = getAdjacentHexIds(updatedPlayer.hexId, state.activeHexIds);
    const enemyAdjHex = adjHexes.find((h) =>
      players.some((p) => !p.eliminated && p.id !== updatedPlayer.id && p.hexId === h),
    );
    if (enemyAdjHex && !scorchedHexes[enemyAdjHex]) {
      scorchedHexes[enemyAdjHex] = 2;
      const scorchEvt = appendEvent(events, nextEventSeq, turnNumber, {
        type: 'HEX_SCORCHED',
        actorId: updatedPlayer.id,
        message: `Raptor Brace di ${updatedPlayer.name} applica Bruciatura su ${HEX_BY_ID[enemyAdjHex].name}!`,
      });
      events = scorchEvt.events;
      nextEventSeq = scorchEvt.nextEventSeq;
    } else {
      const scorchedAdj = adjHexes.find((h) => scorchedHexes[h] !== undefined);
      if (scorchedAdj) {
        delete scorchedHexes[scorchedAdj];
        const clrEvt = appendEvent(events, nextEventSeq, turnNumber, {
          type: 'COMPANION_ABILITY_USED',
          actorId: updatedPlayer.id,
          message: `Raptor Brace di ${updatedPlayer.name} rimuove la Bruciatura da ${HEX_BY_ID[scorchedAdj].name}.`,
        });
        events = clrEvt.events;
        nextEventSeq = clrEvt.nextEventSeq;
      }
    }
  }

  const hasIdra = updatedPlayer.companion?.cardId === 'COMP_IDRA_REPENTINA';
  const startingAp = hasIdra ? BASE_ACTION_POINTS + 1 : BASE_ACTION_POINTS;

  return {
    ...state,
    rngState,
    scorchedHexes,
    phase: 'PHASE_2',
    players,
    turn: {
      turnNumber,
      activePlayerId: activePlayer.id,
      actionPoints: startingAp,
      resourcePool: pool,
      castCardInstanceIdsThisTurn: [],
      nextTokenSeq,
      startedFrozen,
      startedStunned,
      actionCountsThisTurn: {},
    },
    pendingAttack: null,
    pendingCervo: null,
    pendingCompanionChoice: null,
    events,
    nextEventSeq,
  };
}

export function createInitialGameState(config: GameSetupConfig): FullGameState {
  const enabledExpansions: readonly ExpansionId[] = Array.from(
    new Set(config.enabledExpansions ?? []),
  );
  const maxPlayers = getMaxPlayersForExpansions(enabledExpansions);
  if (config.players.length < 2 || config.players.length > maxPlayers) {
    throw new Error(
      `Umbra Hex requires between 2 and ${maxPlayers} players for the selected expansions.`,
    );
  }

  const availableCharIds = new Set(
    getAvailableCharacters(enabledExpansions).map((c) => c.id),
  );
  const seenChars = new Set<string>();
  const seenIds = new Set<string>();
  for (const p of config.players) {
    if (seenIds.has(p.id)) {
      throw new Error(`Duplicate player id: ${p.id}`);
    }
    if (seenChars.has(p.characterId)) {
      throw new Error(`Duplicate character selection: ${p.characterId}`);
    }
    if (!availableCharIds.has(p.characterId)) {
      throw new Error(
        `Character ${p.characterId} is not unlocked by the enabled expansions.`,
      );
    }
    seenIds.add(p.id);
    seenChars.add(p.characterId);
  }

  let rngState = normalizeSeed(config.seed);

  const activeMainDefs = filterCardsByExpansions(MAIN_DECK_CARDS, enabledExpansions);
  const activeCompDefs = filterCardsByExpansions(COMPANION_CARDS, enabledExpansions);
  const activeCtrDefs = filterCardsByExpansions(COUNTERSPELL_CARDS, enabledExpansions);

  const mainShuffled = shuffle(buildDeckInstances(activeMainDefs, 'main'), rngState);
  rngState = mainShuffled.nextState;
  const mainDeck = [...mainShuffled.value];

  const compShuffled = shuffle(buildDeckInstances(activeCompDefs, 'comp'), rngState);
  rngState = compShuffled.nextState;
  const companionDeck = [...compShuffled.value];

  const ctrShuffled = shuffle(buildDeckInstances(activeCtrDefs, 'ctr'), rngState);
  rngState = ctrShuffled.nextState;
  const counterspellDeck = [...ctrShuffled.value];

  const activeHexIds = getActiveHexIds(enabledExpansions);
  const marketHexIds = getActiveMarketHexIds(enabledExpansions);

  // Deal face-up Market cards onto every non-center, non-Deserto-Polveroso outer hex
  const market: Partial<Record<HexId, CardInstance | null>> = {};
  for (const hexId of marketHexIds) {
    market[hexId] = mainDeck.shift() ?? null;
  }

  // Deal 3 face-up Companion Portal cards
  const companionPortal: CardInstance[] = [];
  for (let i = 0; i < 3; i++) {
    const card = companionDeck.shift();
    if (card) {
      companionPortal.push(card);
    }
  }

  const players: PlayerState[] = config.players.map((p) => {
    const charDef = CHARACTER_BY_ID[p.characterId];
    return {
      id: p.id,
      name: p.name,
      isBot: Boolean(p.isBot),
      characterId: p.characterId,
      hexId: charDef.homeHexId,
      hp: MAX_HP,
      maxHp: MAX_HP,
      shadowEnergy: 0,
      form: 'BASE',
      eliminated: false,
      spellBook: [],
      companion: null,
      frozen: false,
      stunned: false,
      fortifyCharges: 0,
      asheReviveUsed: false,
    };
  });

  const turnOrder = players.map((p) => p.id);
  const firstPlayerId = turnOrder[0]!;

  const baseState: FullGameState = {
    seed: normalizeSeed(config.seed),
    rngState,
    enabledExpansions,
    activeHexIds,
    scorchedHexes: {},
    phase: 'PHASE_2',
    players,
    turnOrder,
    turn: {
      turnNumber: 1,
      activePlayerId: firstPlayerId,
      actionPoints: BASE_ACTION_POINTS,
      resourcePool: [],
      castCardInstanceIdsThisTurn: [],
      nextTokenSeq: 1,
      startedFrozen: false,
      startedStunned: false,
      actionCountsThisTurn: {},
    },
    market,
    companionPortal,
    mainDeck,
    mainDiscard: [],
    companionDeck,
    counterspellDeck,
    pendingAttack: null,
    pendingCervo: null,
    pendingCompanionChoice: null,
    winnerId: null,
    events: [
      {
        seq: 1,
        turnNumber: 1,
        type: 'GAME_STARTED',
        message: `La partita di Umbra Hex ha inizio con ${players.length} Evocatori!`,
      },
    ],
    nextEventSeq: 2,
  };

  return startTurnPhase1(baseState, firstPlayerId, 1);
}
