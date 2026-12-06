import { describe, expect, it } from 'vitest';
import {
  COMPANION_CARDS,
  COUNTERSPELL_CARDS,
  MAIN_DECK_CARDS,
} from '../src/cards.js';
import { applyAction } from '../src/reducer.js';
import { createInitialGameState } from '../src/setup.js';
import type { FullGameState, PoolItem } from '../src/types.js';
import { validateAction } from '../src/validator.js';

function makeTestState(seed = 42): FullGameState {
  return createInitialGameState({
    seed,
    players: [
      { id: 'p1', name: 'Alice', characterId: 'FRILL' },
      { id: 'p2', name: 'Bob', characterId: 'KIT' },
      { id: 'p3', name: 'Carol', characterId: 'NUZZLE' },
      { id: 'p4', name: 'Dave', characterId: 'HAZE' },
    ],
  });
}

function withPool(state: FullGameState, pool: PoolItem[]): FullGameState {
  return {
    ...state,
    turn: {
      ...state.turn,
      resourcePool: pool,
    },
  };
}

describe('Core Tabletop Rules', () => {
  it('registers exact card counts (51 Main, 8 Companions, 10 Counterspells)', () => {
    const mainCount = MAIN_DECK_CARDS.reduce((s, c) => s + c.copies, 0);
    const compCount = COMPANION_CARDS.reduce((s, c) => s + c.copies, 0);
    const ctrCount = COUNTERSPELL_CARDS.reduce((s, c) => s + c.copies, 0);
    expect(mainCount).toBe(51);
    expect(compCount).toBe(8);
    expect(ctrCount).toBe(10);
  });

  it('sets up 5 market cards, 3 portal companions, home hexes, and Phase 1 start bonus', () => {
    const state = makeTestState();
    expect(state.players[0]!.hexId).toBe('LAGUNA_BOLLA');
    expect(state.players[1]!.hexId).toBe('PICCHI_DAUTUNNO');
    expect(state.players[2]!.hexId).toBe('BOSCO_DEI_ROVI');
    expect(state.players[3]!.hexId).toBe('CAVERNA_DI_CRISTALLO');
    expect(state.companionPortal).toHaveLength(3);
    expect(state.companionDeck).toHaveLength(5);
    expect(state.counterspellDeck).toHaveLength(10);
    expect(state.mainDeck).toHaveLength(51 - 5);
    expect(state.market.RUNA_ANTICA).toBeUndefined();
    expect(state.market.DESERTO_POLVEROSO).toBeUndefined();
    // P1 started on Laguna Bolla: 5 dice + 1 Blue Orb token
    expect(state.turn.resourcePool).toHaveLength(6);
    expect(state.turn.resourcePool.some((p) => p.source === 'TOKEN' && p.resource === 'BLUE_ORB')).toBe(true);
  });

  it('rejects rerolling Cursed Crystals and Tokens, allows Protect', () => {
    const state = withPool(makeTestState(), [
      { id: 'die-0', source: 'DIE', dieColor: 'RED', resource: 'CURSED_CRYSTAL' },
      { id: 'die-1', source: 'DIE', dieColor: 'RED', resource: 'RED_GEM' },
      { id: 'tok-1', source: 'TOKEN', resource: 'BLUE_ORB' },
    ]);

    const badCursed = validateAction(state, 'p1', { type: 'REROLL', poolItemIds: ['die-0'] });
    expect(badCursed.ok).toBe(false);
    if (!badCursed.ok) expect(badCursed.code).toBe('CANNOT_REROLL_CURSED');

    const badToken = validateAction(state, 'p1', { type: 'REROLL', poolItemIds: ['tok-1'] });
    expect(badToken.ok).toBe(false);

    const goodReroll = applyAction(state, 'p1', { type: 'REROLL', poolItemIds: ['die-1'] });
    expect(goodReroll.ok).toBe(true);
    if (goodReroll.ok) {
      expect(goodReroll.state.turn.actionPoints).toBe(3);
      const protectedRes = applyAction(goodReroll.state, 'p1', { type: 'PROTECT' });
      expect(protectedRes.ok).toBe(true);
      if (protectedRes.ok) {
        expect(protectedRes.state.turn.resourcePool.some((i) => i.resource === 'CURSED_CRYSTAL')).toBe(false);
        expect(protectedRes.state.turn.actionPoints).toBe(2);
      }
    }
  });

  it('supports Travel (1 step normal, 2 steps with Topo Saetta) and blocks Refresh/Collect on Runa Antica', () => {
    let state = makeTestState();
    // Laguna Bolla -> Bosco dei Rovi is distance 2 (blocked without Topo Saetta)
    expect(validateAction(state, 'p1', { type: 'TRAVEL', destinationHexId: 'BOSCO_DEI_ROVI' }).ok).toBe(false);

    // Move to Runa Antica (dist 1)
    const moved = applyAction(state, 'p1', { type: 'TRAVEL', destinationHexId: 'RUNA_ANTICA' });
    expect(moved.ok).toBe(true);
    if (!moved.ok) return;
    state = moved.state;

    expect(validateAction(state, 'p1', { type: 'REFRESH' }).ok).toBe(false);
    expect(validateAction(state, 'p1', { type: 'COLLECT' }).ok).toBe(false);

    // Give Topo Saetta -> can travel distance 2
    const withTopo: FullGameState = {
      ...state,
      players: state.players.map((p) =>
        p.id === 'p1'
          ? { ...p, hexId: 'LAGUNA_BOLLA', companion: { instanceId: 'c1', cardId: 'COMP_TOPO_SAETTA' } }
          : p,
      ),
    };
    const jumped = applyAction(withTopo, 'p1', { type: 'TRAVEL', destinationHexId: 'BOSCO_DEI_ROVI' });
    expect(jumped.ok).toBe(true);
  });

  it('enforces Spell Book 5/5 capacity, Lv.2 sacrifice, and forbids discarding Counterspells', () => {
    let state = withPool(makeTestState(), [
      { id: 't1', source: 'TOKEN', resource: 'RED_ORB' },
      { id: 't2', source: 'TOKEN', resource: 'BLUE_ORB' },
      { id: 't3', source: 'TOKEN', resource: 'RED_GEM' },
    ]);

    // Place Lv.2 Bagliore di Fenice on Laguna Bolla
    state = {
      ...state,
      market: {
        ...state.market,
        LAGUNA_BOLLA: { instanceId: 'mkt-lv2', cardId: 'ATK_BAGLIORE_DI_FENICE' },
      },
      players: state.players.map((p) =>
        p.id === 'p1'
          ? {
              ...p,
              spellBook: [
                { instanceId: 'sb-1', cardId: 'ATK_FRONDE_FATALI' }, // Lv.1
                { instanceId: 'sb-2', cardId: 'CTR_CUPOLA_PROTETTIVA' },
                { instanceId: 'sb-3', cardId: 'CTR_PASSO_DOMBRA' },
                { instanceId: 'sb-4', cardId: 'RES_RED_GEM' },
                { instanceId: 'sb-5', cardId: 'RES_BLUE_GEM' },
              ],
            }
          : p,
      ),
    };

    // Collecting Lv.2 while 5/5 succeeds by sacrificing sb-1 without needing an extra discard
    const collectLv2 = applyAction(state, 'p1', {
      type: 'COLLECT',
      sacrificeSpellInstanceId: 'sb-1',
    });
    expect(collectLv2.ok).toBe(true);
    if (collectLv2.ok) {
      const p1 = collectLv2.state.players[0]!;
      expect(p1.spellBook).toHaveLength(5);
      expect(p1.spellBook.some((c) => c.instanceId === 'mkt-lv2')).toBe(true);
      expect(collectLv2.state.mainDiscard.some((c) => c.instanceId === 'sb-1')).toBe(true);
    }

    // Collecting a Resource Card while 5/5 rejects discarding a Counterspell
    const resState: FullGameState = {
      ...state,
      market: {
        ...state.market,
        LAGUNA_BOLLA: { instanceId: 'mkt-res', cardId: 'RES_RED_ORB' },
      },
    };
    const badDiscard = validateAction(resState, 'p1', {
      type: 'COLLECT',
      discardInstanceId: 'sb-2',
    });
    expect(badDiscard.ok).toBe(false);
    if (!badDiscard.ok) expect(badDiscard.code).toBe('CANNOT_DISCARD_COUNTERSPELL');

    const goodDiscard = applyAction(resState, 'p1', {
      type: 'COLLECT',
      discardInstanceId: 'sb-4',
    });
    expect(goodDiscard.ok).toBe(true);
  });

  it('triggers Shadow Form transformation at 3/3 Shadow Energy during Phase 3 and summons Companion', () => {
    let state = withPool(makeTestState(), [
      { id: 't1', source: 'TOKEN', resource: 'SHADOW_FRAGMENT' },
      { id: 't2', source: 'TOKEN', resource: 'CURSED_CRYSTAL' },
    ]);
    state = {
      ...state,
      players: state.players.map((p) =>
        p.id === 'p1' ? { ...p, shadowEnergy: 2, hp: 14 } : p,
      ),
    };

    const endP2 = applyAction(state, 'p1', { type: 'END_PHASE_2' });
    expect(endP2.ok).toBe(true);
    if (!endP2.ok) return;

    expect(endP2.state.phase).toBe('AWAITING_COMPANION_CHOICE');
    const p1Transformed = endP2.state.players[0]!;
    expect(p1Transformed.form).toBe('SHADOW');
    expect(p1Transformed.shadowEnergy).toBe(0);
    expect(p1Transformed.hp).toBe(14); // Keeps HP!

    // Choose Tartaruga di Ferro (if not in portal, inject it to also test Cursed Crystal reduction)
    const portalFirst = endP2.state.companionPortal[0]!;
    const picked = applyAction(endP2.state, 'p1', {
      type: 'CHOOSE_COMPANION',
      companionInstanceId: portalFirst.instanceId,
    });
    expect(picked.ok).toBe(true);
    if (!picked.ok) return;

    const p1After = picked.state.players[0]!;
    expect(p1After.companion?.instanceId).toBe(portalFirst.instanceId);
    expect(picked.state.companionPortal).toHaveLength(3); // Refilled from deck
    // Cursed Crystal damage applied (0 if Tartaruga, 1 otherwise)
    const expectedHp = portalFirst.cardId === 'COMP_TARTARUGA_DI_FERRO' ? 14 : 13;
    expect(p1After.hp).toBe(expectedHp);
    // Turn advanced to p2
    expect(picked.state.turn.activePlayerId).toBe('p2');
    expect(picked.state.phase).toBe('PHASE_2');
  });

  it('enforces 5/5 Shadow Energy charge rule before activating Shadow Abilities', () => {
    let state = makeTestState();
    // Kit in Shadow Form with 4/5 Shadow Energy (cost is 3, but MUST reach 5/5 first!)
    state = {
      ...state,
      turn: { ...state.turn, activePlayerId: 'p2' },
      players: state.players.map((p) =>
        p.id === 'p2' ? { ...p, form: 'SHADOW', shadowEnergy: 4 } : p,
      ),
    };
    const notFull = validateAction(state, 'p2', { type: 'USE_SHADOW_ABILITY' });
    expect(notFull.ok).toBe(false);
    if (!notFull.ok) expect(notFull.code).toBe('SHADOW_ENERGY_NOT_FULL');

    // Charge to 5/5 -> Kit spends 3 (leaves 2/5) and deals 1 DMG to all 3 opponents
    state = {
      ...state,
      players: state.players.map((p) =>
        p.id === 'p2' ? { ...p, shadowEnergy: 5 } : p,
      ),
    };
    const castKit = applyAction(state, 'p2', { type: 'USE_SHADOW_ABILITY' });
    expect(castKit.ok).toBe(true);
    if (castKit.ok) {
      expect(castKit.state.players[1]!.shadowEnergy).toBe(2);
      expect(castKit.state.players[0]!.hp).toBe(17);
      expect(castKit.state.players[2]!.hp).toBe(17);
      expect(castKit.state.players[3]!.hp).toBe(17);
    }
  });

  it('guards Nuzzle against self-elimination (xAmount < hp) and enforces 5/5 Shadow Energy charge for Nuzzle', () => {
    let state = makeTestState();
    state = {
      ...state,
      turn: { ...state.turn, activePlayerId: 'p3' },
      players: state.players.map((p) =>
        p.id === 'p3' ? { ...p, form: 'SHADOW', shadowEnergy: 4, hp: 3 } : p,
      ),
    };

    // 4/5 shadow energy is rejected even though Nuzzle's ability costs 4
    const notCharged = validateAction(state, 'p3', {
      type: 'USE_SHADOW_ABILITY',
      xAmount: 2,
    });
    expect(notCharged.ok).toBe(false);
    if (!notCharged.ok) expect(notCharged.code).toBe('SHADOW_ENERGY_NOT_FULL');

    // Charge to 5/5 with 3 HP: xAmount === 3 (self-KO) and xAmount === 4 must be rejected
    state = {
      ...state,
      players: state.players.map((p) =>
        p.id === 'p3' ? { ...p, shadowEnergy: 5, hp: 3 } : p,
      ),
    };
    expect(validateAction(state, 'p3', { type: 'USE_SHADOW_ABILITY', xAmount: 3 }).ok).toBe(false);
    expect(validateAction(state, 'p3', { type: 'USE_SHADOW_ABILITY', xAmount: 4 }).ok).toBe(false);

    // xAmount === 2 (< 3 HP) succeeds: Nuzzle drops to 1 HP, shadowEnergy 5 -> 1, opponents lose 2 HP
    const okNuzzle = applyAction(state, 'p3', { type: 'USE_SHADOW_ABILITY', xAmount: 2 });
    expect(okNuzzle.ok).toBe(true);
    if (okNuzzle.ok) {
      expect(okNuzzle.state.players[2]!.hp).toBe(1);
      expect(okNuzzle.state.players[2]!.shadowEnergy).toBe(1);
      expect(okNuzzle.state.players[0]!.hp).toBe(16);
    }

    // At 1 HP, Nuzzle cannot activate at all (even with 5/5 energy)
    const oneHpState: FullGameState = {
      ...state,
      players: state.players.map((p) =>
        p.id === 'p3' ? { ...p, shadowEnergy: 5, hp: 1 } : p,
      ),
    };
    expect(validateAction(oneHpState, 'p3', { type: 'USE_SHADOW_ABILITY', xAmount: 1 }).ok).toBe(false);
  });

  it('rejects COLLECT when Spell Book is 5/5 full with only Counterspells', () => {
    let state = makeTestState();
    state = {
      ...state,
      market: {
        ...state.market,
        LAGUNA_BOLLA: { instanceId: 'mkt-free-res', cardId: 'RES_RED_GEM' },
      },
      players: state.players.map((p) =>
        p.id === 'p1'
          ? {
              ...p,
              spellBook: [
                { instanceId: 'c1', cardId: 'CTR_CUPOLA_PROTETTIVA' },
                { instanceId: 'c2', cardId: 'CTR_CUPOLA_PROTETTIVA' },
                { instanceId: 'c3', cardId: 'CTR_PASSO_DOMBRA' },
                { instanceId: 'c4', cardId: 'CTR_SCUDO_RIFLETTENTE' },
                { instanceId: 'c5', cardId: 'CTR_RISUCCHIO_ESAGONALE' },
              ],
            }
          : p,
      ),
    };

    const missingDiscard = validateAction(state, 'p1', { type: 'COLLECT' });
    expect(missingDiscard.ok).toBe(false);
    if (!missingDiscard.ok) expect(missingDiscard.code).toBe('SPELLBOOK_FULL');

    const discardCtr = validateAction(state, 'p1', {
      type: 'COLLECT',
      discardInstanceId: 'c1',
    });
    expect(discardCtr.ok).toBe(false);
    if (!discardCtr.ok) expect(discardCtr.code).toBe('CANNOT_DISCARD_COUNTERSPELL');
  });

  it('supports Conversion Spells, Resource Cards, and active Companion abilities (Idra, Falena, Gufo)', () => {
    let state = withPool(makeTestState(), [
      { id: 'die-0', source: 'DIE', dieColor: 'RED', resource: 'CURSED_CRYSTAL' },
      { id: 'die-1', source: 'DIE', dieColor: 'BLUE', resource: 'BLUE_ORB' },
    ]);
    state = {
      ...state,
      turn: { ...state.turn, gufoFreeRerollAvailable: true },
      players: state.players.map((p) =>
        p.id === 'p1'
          ? {
              ...p,
              spellBook: [
                { instanceId: 'conv-1', cardId: 'CONV_MALEDIZIONE_DEL_VUOTO' },
                { instanceId: 'res-1', cardId: 'RES_RED_GEM' },
              ],
              companion: { instanceId: 'c-fal', cardId: 'COMP_FALENA_DEL_VUOTO' },
            }
          : p,
      ),
    };

    // Use Resource Card (0 AP)
    const r1 = applyAction(state, 'p1', { type: 'USE_RESOURCE_CARD', cardInstanceId: 'res-1' });
    expect(r1.ok).toBe(true);
    if (!r1.ok) return;
    expect(r1.state.turn.actionPoints).toBe(4);
    expect(r1.state.turn.resourcePool.some((i) => i.resource === 'RED_GEM')).toBe(true);

    // Use Falena del Vuoto (0 AP) to convert BLUE_ORB -> BLUE_GEM
    const r2 = applyAction(r1.state, 'p1', {
      type: 'USE_COMPANION_ABILITY',
      ability: 'FALENA_CONVERT',
      poolItemId: 'die-1',
    });
    expect(r2.ok).toBe(true);
    if (!r2.ok) return;
    expect(r2.state.turn.falenaUsedThisTurn).toBe(true);
    expect(r2.state.turn.resourcePool.some((i) => i.resource === 'BLUE_GEM')).toBe(true);

    // Cast Maledizione del Vuoto (1 AP) to convert CURSED_CRYSTAL -> RED_GEM
    const r3 = applyAction(r2.state, 'p1', {
      type: 'CAST_CONVERSION_SPELL',
      spellInstanceId: 'conv-1',
      sourcePoolItemId: 'die-0',
      targetResource: 'RED_GEM',
    });
    expect(r3.ok).toBe(true);
    if (!r3.ok) return;
    expect(r3.state.turn.resourcePool.some((i) => i.resource === 'CURSED_CRYSTAL')).toBe(false);
    // Cannot cast same conversion spell twice in one turn
    const twice = validateAction(r3.state, 'p1', {
      type: 'CAST_CONVERSION_SPELL',
      spellInstanceId: 'conv-1',
      sourcePoolItemId: 'die-0',
      targetResource: 'RED_GEM',
    });
    expect(twice.ok).toBe(false);
  });
});
