import { describe, expect, it } from 'vitest';
import { projectStateForPlayer } from '../src/projection.js';
import { applyAction } from '../src/reducer.js';
import { createInitialGameState } from '../src/setup.js';
import type { FullGameState } from '../src/types.js';

describe('Strict Fog-of-War Projection', () => {
  it('masks opponents\' Counterspells, exposes owner\'s Counterspells, and strips decks & rngState', () => {
    let state: FullGameState = createInitialGameState({
      seed: 123,
      players: [
        { id: 'p1', name: 'Alice', characterId: 'FRILL' },
        { id: 'p2', name: 'Bob', characterId: 'KIT' },
      ],
    });
    state = {
      ...state,
      players: state.players.map((p) =>
        p.id === 'p1'
          ? {
              ...p,
              hexId: 'LAGUNA_BOLLA',
              spellBook: [
                { instanceId: 'p1-sp', cardId: 'ATK_FRONDE_FATALI' },
                { instanceId: 'p1-ctr', cardId: 'CTR_CUPOLA_PROTETTIVA' },
              ],
            }
          : {
              ...p,
              hexId: 'LAGUNA_BOLLA',
              spellBook: [
                { instanceId: 'p2-ctr', cardId: 'CTR_SCUDO_RIFLETTENTE' },
              ],
            },
      ),
    };

    // Trigger a Counterspell reaction window for p2
    const cast = applyAction(state, 'p1', {
      type: 'CAST_ATTACK_SPELL',
      spellInstanceId: 'p1-sp',
      targetPlayerId: 'p2',
    });
    expect(cast.ok).toBe(true);
    if (!cast.ok) return;

    const p1View = projectStateForPlayer(cast.state, 'p1');
    const p2View = projectStateForPlayer(cast.state, 'p2');

    // Neither view contains raw decks or rngState
    const serializedP1 = JSON.stringify(p1View);
    expect(serializedP1).not.toContain('rngState');
    expect(serializedP1).not.toContain('CTR_SCUDO_RIFLETTENTE');

    // P1 sees own Counterspell, masks P2's Counterspell
    const p1OwnCtr = p1View.players[0]!.spellBook.find((c) => c.instanceId === 'p1-ctr');
    const p1SeesP2Ctr = p1View.players[1]!.spellBook.find((c) => c.instanceId === 'p2-ctr');
    expect(p1OwnCtr).toEqual({
      hidden: false,
      instanceId: 'p1-ctr',
      cardId: 'CTR_CUPOLA_PROTETTIVA',
    });
    expect(p1SeesP2Ctr).toEqual({
      hidden: true,
      instanceId: 'p2-ctr',
    });
    // P1 does NOT see P2's eligibleCounterspellInstanceIds
    expect(p1View.pendingAttack?.eligibleCounterspellInstanceIds).toEqual([]);

    // P2 sees own Counterspell and own eligibleCounterspellInstanceIds, masks P1's Counterspell
    const p2OwnCtr = p2View.players[1]!.spellBook.find((c) => c.instanceId === 'p2-ctr');
    const p2SeesP1Ctr = p2View.players[0]!.spellBook.find((c) => c.instanceId === 'p1-ctr');
    expect(p2OwnCtr).toEqual({
      hidden: false,
      instanceId: 'p2-ctr',
      cardId: 'CTR_SCUDO_RIFLETTENTE',
    });
    expect(p2SeesP1Ctr).toEqual({
      hidden: true,
      instanceId: 'p1-ctr',
    });
    expect(p2View.pendingAttack?.eligibleCounterspellInstanceIds).toEqual(['p2-ctr']);
  });
});
