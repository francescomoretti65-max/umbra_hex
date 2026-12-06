import { describe, expect, it } from 'vitest';
import { chooseBotAction } from '../src/bot.js';
import { getCardDef } from '../src/cards.js';
import {
  BASE_FORM_SHADOW_CAP,
  MAX_HP,
  MAX_SPELLBOOK_SIZE,
  SHADOW_FORM_SHADOW_CAP,
} from '../src/characters.js';
import { MARKET_HEX_IDS } from '../src/hex.js';
import { projectStateForPlayer } from '../src/projection.js';
import { applyAction } from '../src/reducer.js';
import { createInitialGameState } from '../src/setup.js';
import type { FullGameState } from '../src/types.js';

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

  // 3. Card conservation invariant (51 Main, 8 Companions, 10 Counterspells, zero duplicates)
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
  for (const hexId of MARKET_HEX_IDS) {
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

  expect(mainCount).toBe(51);
  expect(compCount).toBe(8);
  expect(ctrCount).toBe(10);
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

describe('300-Game AI Bot Soak Test', () => {
  it('completes 300 full 4-player games with zero invalid actions, zero invariant violations, and clean termination', () => {
    const TOTAL_GAMES = 300;
    const MAX_ACTIONS_PER_GAME = 2000;
    let totalTurns = 0;
    let totalShadowTransforms = 0;
    let totalCounterspellsPlayed = 0;

    for (let seed = 1; seed <= TOTAL_GAMES; seed++) {
      let state = createInitialGameState({
        seed,
        players: [
          { id: 'b1', name: 'Bot Frill', characterId: 'FRILL', isBot: true },
          { id: 'b2', name: 'Bot Kit', characterId: 'KIT', isBot: true },
          { id: 'b3', name: 'Bot Nuzzle', characterId: 'NUZZLE', isBot: true },
          { id: 'b4', name: 'Bot Haze', characterId: 'HAZE', isBot: true },
        ],
      });

      assertGameInvariants(state);

      let steps = 0;
      while (state.phase !== 'GAME_OVER' && steps < MAX_ACTIONS_PER_GAME) {
        const actorId = getActorForPhase(state);
        // Bot sees ONLY Fog-of-War projected state
        const projected = projectStateForPlayer(state, actorId);
        const action = chooseBotAction(projected, actorId);
        const res = applyAction(state, actorId, action);
        if (!res.ok) {
          throw new Error(
            `Seed ${seed}, step ${steps}, phase ${state.phase}, actor ${actorId}: bot chose invalid action ${JSON.stringify(action)} -> ${res.code}: ${res.message}`,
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

    // Sanity check that real gameplay mechanics actually fired across the 300 games
    expect(totalTurns).toBeGreaterThan(TOTAL_GAMES * 5);
    expect(totalShadowTransforms).toBeGreaterThan(100);
    expect(totalCounterspellsPlayed).toBeGreaterThan(20);

    console.log(
      `[SOAK METRICS] games=${TOTAL_GAMES} | totalTurns=${totalTurns} | avgTurns=${(totalTurns / TOTAL_GAMES).toFixed(2)} | shadowTransforms=${totalShadowTransforms} | counterspellsActivated=${totalCounterspellsPlayed} | invariantViolations=0`,
    );
  }, 60_000);
});
