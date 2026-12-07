import { describe, expect, it } from 'vitest';
import { chooseBotAction } from '../src/bot.js';
import { buildCardCatalog, getCardDef } from '../src/cards.js';
import {
  BASE_FORM_SHADOW_CAP,
  MAX_HP,
  MAX_SPELLBOOK_SIZE,
  SHADOW_FORM_SHADOW_CAP,
} from '../src/characters.js';
import { getActiveMarketHexIds } from '../src/hex.js';
import { projectStateForPlayer } from '../src/projection.js';
import { applyAction } from '../src/reducer.js';
import { createInitialGameState } from '../src/setup.js';
import type { CharacterId, ExpansionId, FullGameState } from '../src/types.js';

function assertGameInvariants(state: FullGameState): void {
  // 1. Player invariants
  for (const p of state.players) {
    expect(p.hp).toBeGreaterThanOrEqual(0);
    expect(p.hp).toBeLessThanOrEqual(MAX_HP);
    if (p.eliminated) {
      expect(p.hp).toBe(0);
      expect(p.spellBook).toHaveLength(0);
    } else {
      expect(p.hp).toBeGreaterThan(0);
    }
    const cap = p.form === 'BASE' ? BASE_FORM_SHADOW_CAP : SHADOW_FORM_SHADOW_CAP;
    expect(p.shadowEnergy).toBeGreaterThanOrEqual(0);
    expect(p.shadowEnergy).toBeLessThanOrEqual(cap);
    expect(p.spellBook.length).toBeLessThanOrEqual(MAX_SPELLBOOK_SIZE);
  }

  expect(state.turn.actionPoints).toBeGreaterThanOrEqual(0);

  // 2. Deck separation invariant: Counterspells NEVER in Main Deck or Main Discard
  for (const c of state.mainDeck) {
    expect(getCardDef(c.cardId).kind).not.toBe('COUNTERSPELL');
  }
  for (const c of state.mainDiscard) {
    expect(getCardDef(c.cardId).kind).not.toBe('COUNTERSPELL');
  }
  for (const c of state.counterspellDeck) {
    expect(getCardDef(c.cardId).kind).toBe('COUNTERSPELL');
  }

  // 3. Card conservation invariant (52 Main, 10 Companions, 10 Counterspells, zero duplicates)
  const seenInstanceIds = new Set<string>();
  const register = (id: string) => {
    expect(seenInstanceIds.has(id)).toBe(false);
    seenInstanceIds.add(id);
  };

  let mainCount = 0;
  let compCount = 0;
  let ctrCount = 0;

  for (const c of state.mainDeck) {
    register(c.instanceId);
    mainCount++;
  }
  for (const c of state.mainDiscard) {
    register(c.instanceId);
    mainCount++;
  }
  for (const hexId of getActiveMarketHexIds(state.enabledExpansions)) {
    const mc = state.market[hexId];
    if (mc) {
      register(mc.instanceId);
      mainCount++;
    }
  }
  for (const c of state.companionDeck) {
    register(c.instanceId);
    compCount++;
  }
  for (const c of state.companionPortal) {
    register(c.instanceId);
    compCount++;
  }
  for (const c of state.counterspellDeck) {
    register(c.instanceId);
    ctrCount++;
  }
  for (const p of state.players) {
    if (p.companion) {
      register(p.companion.instanceId);
      compCount++;
    }
    for (const c of p.spellBook) {
      register(c.instanceId);
      if (getCardDef(c.cardId).kind === 'COUNTERSPELL') {
        ctrCount++;
      } else {
        mainCount++;
      }
    }
  }

  const expected = buildCardCatalog(state.enabledExpansions);
  expect(mainCount).toBe(expected.mainDeckTotal);
  expect(compCount).toBe(expected.companionDeckTotal);
  expect(ctrCount).toBe(expected.counterspellDeckTotal);
}

function getActorForPhase(state: FullGameState): string {
  switch (state.phase) {
    case 'AWAITING_COUNTERSPELL':
      return state.pendingAttack!.pendingResponderIds[0]!;
    case 'AWAITING_CERVO_TRIGGER':
      return state.pendingCervo!.attackerId;
    case 'AWAITING_COMPANION_CHOICE':
      return state.pendingCompanionChoice!.playerId;
    case 'PHASE_2':
      return state.turn.activePlayerId;
    case 'GAME_OVER':
      return '';
  }
}

function runSoakSuite(options: {
  label: string;
  totalGames: number;
  maxActionsPerGame: number;
  enabledExpansions: readonly ExpansionId[];
  characters: readonly CharacterId[];
  seedOffset?: number;
}): {
  totalTurns: number;
  totalShadowTransforms: number;
  totalCounterspellsPlayed: number;
} {
  const seedOffset = options.seedOffset ?? 0;
  let totalTurns = 0;
  let totalShadowTransforms = 0;
  let totalCounterspellsPlayed = 0;

  for (let i = 1; i <= options.totalGames; i++) {
    const seed = seedOffset + i;
    let state = createInitialGameState({
      seed,
      enabledExpansions: options.enabledExpansions,
      players: options.characters.map((characterId, idx) => ({
        id: `b${idx + 1}`,
        name: `Bot ${characterId}`,
        characterId,
        isBot: true,
      })),
    });

    assertGameInvariants(state);

    let steps = 0;
    while (state.phase !== 'GAME_OVER' && steps < options.maxActionsPerGame) {
      const actorId = getActorForPhase(state);
      // Bot sees ONLY Fog-of-War projected state
      const projected = projectStateForPlayer(state, actorId);
      const action = chooseBotAction(projected, actorId);
      const res = applyAction(state, actorId, action);
      if (!res.ok) {
        throw new Error(
          `[${options.label}] Seed ${seed}, step ${steps}, phase ${state.phase}, actor ${actorId}: bot chose invalid action ${JSON.stringify(action)} -> ${res.code}: ${res.message}`,
        );
      }
      for (const ev of res.events) {
        if (ev.type === 'SHADOW_FORM_TRANSFORMED') totalShadowTransforms++;
        if (ev.type === 'COUNTERSPELL_ACTIVATED') totalCounterspellsPlayed++;
      }
      state = res.state;
      assertGameInvariants(state);
      steps++;
    }

    expect(state.phase).toBe('GAME_OVER');
    expect(state.winnerId).not.toBeNull();
    const alive = state.players.filter((p) => !p.eliminated);
    expect(alive).toHaveLength(1);
    expect(alive[0]!.id).toBe(state.winnerId);
    totalTurns += state.turn.turnNumber;
  }

  console.log(
    `[SOAK METRICS: ${options.label}] games=${options.totalGames} | totalTurns=${totalTurns} | avgTurns=${(totalTurns / options.totalGames).toFixed(2)} | shadowTransforms=${totalShadowTransforms} | counterspellsActivated=${totalCounterspellsPlayed} | invariantViolations=0`,
  );

  return { totalTurns, totalShadowTransforms, totalCounterspellsPlayed };
}

describe('AI Bot Soak Tests (Base 4P, Ice Storm 6P, Full 8P)', () => {
  it('completes 300 full 4-player Base Game matches with zero invariant violations', () => {
    const res = runSoakSuite({
      label: 'BASE-4P',
      totalGames: 300,
      maxActionsPerGame: 2000,
      enabledExpansions: [],
      characters: ['FRILL', 'KIT', 'NUZZLE', 'HAZE'],
    });
    expect(res.totalTurns).toBeGreaterThan(300 * 5);
    expect(res.totalShadowTransforms).toBeGreaterThan(100);
    expect(res.totalCounterspellsPlayed).toBeGreaterThan(20);
  }, 60_000);

  it('completes 100 full 6-player Ice Storm matches (9-hex board, 104 cards) with zero invariant violations', () => {
    const res = runSoakSuite({
      label: 'ICE-STORM-6P',
      totalGames: 100,
      maxActionsPerGame: 3500,
      enabledExpansions: ['ICE_STORM'],
      characters: ['FRILL', 'KIT', 'NUZZLE', 'HAZE', 'FROST', 'TALON'],
      seedOffset: 1000,
    });
    expect(res.totalTurns).toBeGreaterThan(100 * 6);
    expect(res.totalShadowTransforms).toBeGreaterThan(50);
  }, 120_000);

  it('completes 50 full 8-player Ice Storm + Molten Rock matches (11-hex board, 136 cards) with zero invariant violations', () => {
    const res = runSoakSuite({
      label: 'FULL-8P',
      totalGames: 50,
      maxActionsPerGame: 5000,
      enabledExpansions: ['ICE_STORM', 'MOLTEN_ROCK'],
      characters: ['FRILL', 'KIT', 'NUZZLE', 'HAZE', 'FROST', 'TALON', 'ASHE', 'DREAD'],
      seedOffset: 2000,
    });
    expect(res.totalTurns).toBeGreaterThan(50 * 8);
    expect(res.totalShadowTransforms).toBeGreaterThan(30);
  }, 120_000);
});
