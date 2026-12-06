import {
  buildDeckInstances,
  COMPANION_CARDS,
  COUNTERSPELL_CARDS,
  MAIN_DECK_CARDS,
} from './cards.js';
import { BASE_ACTION_POINTS, CHARACTER_BY_ID, MAX_HP } from './characters.js';
import { HEX_BY_ID, MARKET_HEX_IDS } from './hex.js';
import { RESOURCE_LABELS_IT, rollInitialDice } from './resources.js';
import { normalizeSeed, shuffle } from './rng.js';
import type {
  CardInstance,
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
 * Executes Phase 1 (roll 5 dice + start-of-turn hex trigger) for `activePlayerId`
 * and transitions directly into Phase 2 with 4 AP.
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

  const rolled = rollInitialDice(rngState);
  rngState = rolled.nextRngState;
  const pool: PoolItem[] = [...rolled.items];
  let nextTokenSeq = 1;

  const diceSummary = pool.map((p) => RESOURCE_LABELS_IT[p.resource]).join(', ');
  const diceEvt = appendEvent(events, nextEventSeq, turnNumber, {
    type: 'DICE_ROLLED',
    actorId: activePlayer.id,
    message: `${activePlayer.name} tira i dadi: ${diceSummary}.`,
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

  const players = state.players.map((p, idx) => (idx === playerIdx ? updatedPlayer : p));
  const hasGufo = updatedPlayer.companion?.cardId === 'COMP_GUFO_DOMBRA';

  return {
    ...state,
    rngState,
    phase: 'PHASE_2',
    players,
    turn: {
      turnNumber,
      activePlayerId: activePlayer.id,
      actionPoints: BASE_ACTION_POINTS,
      resourcePool: pool,
      castCardInstanceIdsThisTurn: [],
      gufoFreeRerollAvailable: hasGufo,
      idraUsedThisTurn: false,
      falenaUsedThisTurn: false,
      nextTokenSeq,
    },
    pendingAttack: null,
    pendingCervo: null,
    pendingCompanionChoice: null,
    events,
    nextEventSeq,
  };
}

export function createInitialGameState(config: GameSetupConfig): FullGameState {
  if (config.players.length < 2 || config.players.length > 4) {
    throw new Error('Umbra Hex requires between 2 and 4 players.');
  }

  const seenChars = new Set<string>();
  const seenIds = new Set<string>();
  for (const p of config.players) {
    if (seenIds.has(p.id)) {
      throw new Error(`Duplicate player id: ${p.id}`);
    }
    if (seenChars.has(p.characterId)) {
      throw new Error(`Duplicate character selection: ${p.characterId}`);
    }
    seenIds.add(p.id);
    seenChars.add(p.characterId);
  }

  let rngState = normalizeSeed(config.seed);

  const mainShuffled = shuffle(buildDeckInstances(MAIN_DECK_CARDS, 'main'), rngState);
  rngState = mainShuffled.nextState;
  const mainDeck = [...mainShuffled.value];

  const compShuffled = shuffle(buildDeckInstances(COMPANION_CARDS, 'comp'), rngState);
  rngState = compShuffled.nextState;
  const companionDeck = [...compShuffled.value];

  const ctrShuffled = shuffle(buildDeckInstances(COUNTERSPELL_CARDS, 'ctr'), rngState);
  rngState = ctrShuffled.nextState;
  const counterspellDeck = [...ctrShuffled.value];

  // Deal 5 face-up Market cards onto outer hexes except DESERTO_POLVEROSO
  const market: Partial<Record<HexId, CardInstance | null>> = {};
  for (const hexId of MARKET_HEX_IDS) {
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
    };
  });

  const turnOrder = players.map((p) => p.id);
  const firstPlayerId = turnOrder[0]!;

  const baseState: FullGameState = {
    seed: normalizeSeed(config.seed),
    rngState,
    phase: 'PHASE_2',
    players,
    turnOrder,
    turn: {
      turnNumber: 1,
      activePlayerId: firstPlayerId,
      actionPoints: BASE_ACTION_POINTS,
      resourcePool: [],
      castCardInstanceIdsThisTurn: [],
      gufoFreeRerollAvailable: false,
      idraUsedThisTurn: false,
      falenaUsedThisTurn: false,
      nextTokenSeq: 1,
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
