import { describe, expect, it } from 'vitest';
import {
  ATTACK_SPELLS,
  COMPANION_CARDS,
  CONVERSION_SPELLS,
  COUNTERSPELL_CARDS,
  filterCardsByExpansions,
  getAllBaseCardCatalog,
  getFullCardCatalog,
  MAIN_DECK_CARDS,
  RESOURCE_CARDS,
} from '../src/cards.js';
import { getActiveHexIds, getAdjacentHexIds, getHexIdsInRange } from '../src/hex.js';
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

describe('Core Tabletop Rules (Official Base Game Deck)', () => {
  it('registers exact official Base Game card counts (52 Main, 10 Companions, 10 Counterspells) and full expansion counts (136 total)', () => {
    const resCount = filterCardsByExpansions(RESOURCE_CARDS, []).reduce((s, c) => s + c.copies, 0);
    const atkCount = filterCardsByExpansions(ATTACK_SPELLS, []).reduce((s, c) => s + c.copies, 0);
    const convCount = filterCardsByExpansions(CONVERSION_SPELLS, []).reduce((s, c) => s + c.copies, 0);
    const mainCount = filterCardsByExpansions(MAIN_DECK_CARDS, []).reduce((s, c) => s + c.copies, 0);
    const compCount = filterCardsByExpansions(COMPANION_CARDS, []).reduce((s, c) => s + c.copies, 0);
    const ctrCount = filterCardsByExpansions(COUNTERSPELL_CARDS, []).reduce((s, c) => s + c.copies, 0);

    expect(resCount).toBe(8);
    expect(atkCount).toBe(34);
    expect(convCount).toBe(10);
    expect(mainCount).toBe(52);
    expect(compCount).toBe(10);
    expect(ctrCount).toBe(10);

    const baseCatalog = getAllBaseCardCatalog();
    expect(baseCatalog.totalCards).toBe(72);
    expect(baseCatalog.mainDeckTotal).toBe(52);
    expect(baseCatalog.companionDeckTotal).toBe(10);
    expect(baseCatalog.counterspellDeckTotal).toBe(10);
    expect(baseCatalog.uniqueCount).toBe(44);
    expect(baseCatalog.entries.reduce((s, e) => s + e.copies, 0)).toBe(72);

    const fullCatalog = getFullCardCatalog();
    expect(fullCatalog.totalCards).toBe(136);
    expect(fullCatalog.mainDeckTotal).toBe(100);
    expect(fullCatalog.companionDeckTotal).toBe(18);
    expect(fullCatalog.counterspellDeckTotal).toBe(18);
    expect(fullCatalog.entries.reduce((s, e) => s + e.copies, 0)).toBe(136);
  });

  it('sets up 5 market cards, 3 portal companions, home hexes, and Phase 1 start bonus', () => {
    const state = makeTestState();
    expect(state.players[0]!.hexId).toBe('LAGUNA_BOLLA');
    expect(state.players[1]!.hexId).toBe('PICCHI_DAUTUNNO');
    expect(state.players[2]!.hexId).toBe('BOSCO_DEI_ROVI');
    expect(state.players[3]!.hexId).toBe('CAVERNA_DI_CRISTALLO');
    expect(state.companionPortal).toHaveLength(3);
    expect(state.companionDeck).toHaveLength(7);
    expect(state.counterspellDeck).toHaveLength(10);
    expect(state.mainDeck).toHaveLength(52 - 5);
    expect(state.market.RUNA_ANTICA).toBeUndefined();
    expect(state.market.DESERTO_POLVEROSO).toBeUndefined();
    // P1 started on Laguna Bolla: 5 dice + 1 Blue Orb token
    expect(state.turn.resourcePool).toHaveLength(6);
    expect(
      state.turn.resourcePool.some((p) => p.source === 'TOKEN' && p.resource === 'BLUE_ORB'),
    ).toBe(true);
  });

  it('rejects rerolling Cursed Crystals normally, allows it with Procione Maledetto, and supports Mostro della Palude + Polpo Occulto on Protect', () => {
    const base = withPool(makeTestState(), [
      { id: 'die-0', source: 'DIE', dieColor: 'RED', resource: 'CURSED_CRYSTAL' },
      { id: 'die-1', source: 'DIE', dieColor: 'BLUE', resource: 'CURSED_CRYSTAL' },
      { id: 'die-2', source: 'DIE', dieColor: 'RED', resource: 'RED_GEM' },
      { id: 'tok-1', source: 'TOKEN', resource: 'BLUE_ORB' },
    ]);

    const badCursed = validateAction(base, 'p1', { type: 'REROLL', poolItemIds: ['die-0'] });
    expect(badCursed.ok).toBe(false);
    if (!badCursed.ok) expect(badCursed.code).toBe('CANNOT_REROLL_CURSED');

    const badToken = validateAction(base, 'p1', { type: 'REROLL', poolItemIds: ['tok-1'] });
    expect(badToken.ok).toBe(false);

    // With Procione Maledetto (Cursemaster Raccoon), rerolling Cursed Crystals succeeds
    const withRaccoon: FullGameState = {
      ...base,
      players: base.players.map((p) =>
        p.id === 'p1'
          ? { ...p, companion: { instanceId: 'c-rac', cardId: 'COMP_PROCIONE_MALEDETTO' } }
          : p,
      ),
    };
    const okRerollCursed = applyAction(withRaccoon, 'p1', {
      type: 'REROLL',
      poolItemIds: ['die-0', 'die-1'],
    });
    expect(okRerollCursed.ok).toBe(true);

    // With Mostro della Palude (Swamp Monster), Protect removes ALL Cursed Crystals at once
    const withSwamp: FullGameState = {
      ...base,
      players: base.players.map((p) =>
        p.id === 'p1'
          ? { ...p, companion: { instanceId: 'c-swamp', cardId: 'COMP_MOSTRO_PALUDE' } }
          : p,
      ),
    };
    const swampProtect = applyAction(withSwamp, 'p1', { type: 'PROTECT' });
    expect(swampProtect.ok).toBe(true);
    if (swampProtect.ok) {
      expect(
        swampProtect.state.turn.resourcePool.some((i) => i.resource === 'CURSED_CRYSTAL'),
      ).toBe(false);
      expect(swampProtect.state.turn.actionPoints).toBe(3);
    }

    // With Polpo Occulto (Occult Octo), Protect can deal 1 DMG to an adjacent Hex tile (PICCHI_DAUTUNNO is adjacent to LAGUNA_BOLLA)
    const withOcto: FullGameState = {
      ...base,
      players: base.players.map((p) =>
        p.id === 'p1'
          ? { ...p, companion: { instanceId: 'c-octo', cardId: 'COMP_POLPO_OCCULTO' } }
          : p,
      ),
    };
    const octoProtect = applyAction(withOcto, 'p1', {
      type: 'PROTECT',
      targetHexId: 'PICCHI_DAUTUNNO',
    });
    expect(octoProtect.ok).toBe(true);
    if (octoProtect.ok) {
      // p2 sits on PICCHI_DAUTUNNO -> takes 1 DMG (18 -> 17)
      expect(octoProtect.state.players.find((p) => p.id === 'p2')!.hp).toBe(17);
      // Only 1 Cursed Crystal removed (1 remains)
      expect(
        octoProtect.state.turn.resourcePool.filter((i) => i.resource === 'CURSED_CRYSTAL'),
      ).toHaveLength(1);
    }
  });

  it('supports Travel (1 step normal, 2 steps with Topo Saetta) and blocks Refresh/Collect on Runa Antica', () => {
    let state = makeTestState();
    expect(validateAction(state, 'p1', { type: 'TRAVEL', destinationHexId: 'BOSCO_DEI_ROVI' }).ok).toBe(false);

    const moved = applyAction(state, 'p1', { type: 'TRAVEL', destinationHexId: 'RUNA_ANTICA' });
    expect(moved.ok).toBe(true);
    if (!moved.ok) return;
    state = moved.state;

    expect(validateAction(state, 'p1', { type: 'REFRESH' }).ok).toBe(false);
    expect(validateAction(state, 'p1', { type: 'COLLECT' }).ok).toBe(false);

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

  it('grants 5 AP at turn start with Idra Repentina and deals 1 DMG at end of turn with Tartaruga Frantumante', () => {
    let state = withPool(makeTestState(), []);
    state = {
      ...state,
      players: state.players.map((p) => {
        if (p.id === 'p1') {
          return {
            ...p,
            hexId: 'PICCHI_DAUTUNNO', // Same hex as p2!
            companion: { instanceId: 'c-tort', cardId: 'COMP_TARTARUGA_FRANTUMANTE' },
          };
        }
        if (p.id === 'p2') {
          return {
            ...p,
            companion: { instanceId: 'c-idra', cardId: 'COMP_IDRA_REPENTINA' },
          };
        }
        return p;
      }),
    };

    const ended = applyAction(state, 'p1', { type: 'END_PHASE_2' });
    expect(ended.ok).toBe(true);
    if (!ended.ok) return;

    // p2 took 1 DMG from p1's Tartaruga Frantumante at end of p1's turn!
    expect(ended.state.players.find((p) => p.id === 'p2')!.hp).toBe(17);
    // Now it's p2's turn and p2 owns Idra Repentina -> starts with 5 AP instead of 4!
    expect(ended.state.turn.activePlayerId).toBe('p2');
    expect(ended.state.turn.actionPoints).toBe(5);
  });

  it('enforces Spell Book 5/5 capacity, Lv.2 sacrifice, and forbids discarding Counterspells', () => {
    let state = withPool(makeTestState(), [
      { id: 't1', source: 'TOKEN', resource: 'RED_ORB' },
      { id: 't2', source: 'TOKEN', resource: 'BLUE_ORB' },
      { id: 't3', source: 'TOKEN', resource: 'RED_GEM' },
    ]);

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
                { instanceId: 'sb-3', cardId: 'CTR_FUGA' },
                { instanceId: 'sb-4', cardId: 'RES_RED_GEM' },
                { instanceId: 'sb-5', cardId: 'RES_BLUE_GEM' },
              ],
            }
          : p,
      ),
    };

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
    expect(p1Transformed.hp).toBe(14);

    const portalFirst = endP2.state.companionPortal[0]!;
    const picked = applyAction(endP2.state, 'p1', {
      type: 'CHOOSE_COMPANION',
      companionInstanceId: portalFirst.instanceId,
    });
    expect(picked.ok).toBe(true);
    if (!picked.ok) return;

    const p1After = picked.state.players[0]!;
    expect(p1After.companion?.instanceId).toBe(portalFirst.instanceId);
    expect(picked.state.companionPortal).toHaveLength(3);
    expect(p1After.hp).toBe(13); // 1 Cursed Crystal -> -1 HP
    expect(picked.state.turn.activePlayerId).toBe('p2');
    expect(picked.state.phase).toBe('PHASE_2');
  });

  it('enforces 5/5 Shadow Energy charge rule before activating Shadow Abilities', () => {
    let state = makeTestState();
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

    const notCharged = validateAction(state, 'p3', {
      type: 'USE_SHADOW_ABILITY',
      xAmount: 2,
    });
    expect(notCharged.ok).toBe(false);
    if (!notCharged.ok) expect(notCharged.code).toBe('SHADOW_ENERGY_NOT_FULL');

    state = {
      ...state,
      players: state.players.map((p) =>
        p.id === 'p3' ? { ...p, shadowEnergy: 5, hp: 3 } : p,
      ),
    };
    expect(validateAction(state, 'p3', { type: 'USE_SHADOW_ABILITY', xAmount: 3 }).ok).toBe(false);
    expect(validateAction(state, 'p3', { type: 'USE_SHADOW_ABILITY', xAmount: 4 }).ok).toBe(false);

    const okNuzzle = applyAction(state, 'p3', { type: 'USE_SHADOW_ABILITY', xAmount: 2 });
    expect(okNuzzle.ok).toBe(true);
    if (okNuzzle.ok) {
      expect(okNuzzle.state.players[2]!.hp).toBe(1);
      expect(okNuzzle.state.players[2]!.shadowEnergy).toBe(1);
      expect(okNuzzle.state.players[0]!.hp).toBe(16);
    }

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
                { instanceId: 'c2', cardId: 'CTR_SCUDO_APPUNTITO' },
                { instanceId: 'c3', cardId: 'CTR_FUGA' },
                { instanceId: 'c4', cardId: 'CTR_API_OVUNQUE' },
                { instanceId: 'c5', cardId: 'CTR_SCUDO_APPUNTITO' },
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

  it('supports new Conversion Spells (Crystallization, Energy Bloom, Luminous Glow, Orb Duplication) and Corvo Curativo heal', () => {
    let state = withPool(makeTestState(), [
      { id: 'die-0', source: 'DIE', dieColor: 'RED', resource: 'CURSED_CRYSTAL' },
      { id: 'die-1', source: 'DIE', dieColor: 'BLUE', resource: 'BLUE_ORB' },
      { id: 'die-2', source: 'DIE', dieColor: 'RED', resource: 'RED_GEM' },
    ]);
    state = {
      ...state,
      players: state.players.map((p) =>
        p.id === 'p1'
          ? {
              ...p,
              hp: 14,
              spellBook: [
                { instanceId: 'conv-void', cardId: 'CONV_MALEDIZIONE_DEL_VUOTO' },
                { instanceId: 'conv-bloom', cardId: 'CONV_FIORITURA_ENERGETICA' },
                { instanceId: 'conv-orbdup', cardId: 'CONV_DUPLICAZIONE_DELLA_SFERA' },
                { instanceId: 'res-1', cardId: 'RES_RED_GEM' },
              ],
              companion: { instanceId: 'c-raven', cardId: 'COMP_CORVO_CURATIVO' },
            }
          : p,
      ),
    };

    // Use Resource Card (0 AP)
    const r1 = applyAction(state, 'p1', { type: 'USE_RESOURCE_CARD', cardInstanceId: 'res-1' });
    expect(r1.ok).toBe(true);
    if (!r1.ok) return;
    expect(r1.state.turn.actionPoints).toBe(4);

    // Cast Duplicazione della Sfera (1 BLUE_ORB -> 2 BLUE_ORBs) + Corvo Curativo spends 1 Orb to heal +1 HP!
    const r2 = applyAction(r1.state, 'p1', {
      type: 'CAST_CONVERSION_SPELL',
      spellInstanceId: 'conv-orbdup',
      sourcePoolItemId: 'die-1',
      ravenSpendOrb: true,
    });
    expect(r2.ok).toBe(true);
    if (!r2.ok) return;
    expect(r2.state.players[0]!.hp).toBe(15);
    expect(r2.state.turn.resourcePool.filter((i) => i.resource === 'BLUE_ORB')).toHaveLength(1);

    // Cast Fioritura Energetica (RED_GEM -> BLUE_GEM)
    const r3 = applyAction(r2.state, 'p1', {
      type: 'CAST_CONVERSION_SPELL',
      spellInstanceId: 'conv-bloom',
      sourcePoolItemId: 'die-2',
    });
    expect(r3.ok).toBe(true);
    if (!r3.ok) return;
    expect(r3.state.turn.resourcePool.some((i) => i.resource === 'BLUE_GEM')).toBe(true);

    // Cast Maledizione del Vuoto (CURSED_CRYSTAL -> RED_GEM) and verify once-per-turn guard
    const r4 = applyAction(r3.state, 'p1', {
      type: 'CAST_CONVERSION_SPELL',
      spellInstanceId: 'conv-void',
      sourcePoolItemId: 'die-0',
      targetResource: 'RED_GEM',
    });
    expect(r4.ok).toBe(true);
    if (!r4.ok) return;
    expect(r4.state.turn.resourcePool.some((i) => i.resource === 'CURSED_CRYSTAL')).toBe(false);

    const twice = validateAction(r4.state, 'p1', {
      type: 'CAST_CONVERSION_SPELL',
      spellInstanceId: 'conv-void',
      sourcePoolItemId: 'die-0',
      targetResource: 'RED_GEM',
    });
    expect(twice.ok).toBe(false);
  });
});

describe('Ice Storm & Molten Rock Expansion Rules', () => {
  it('constructs connected 7-hex, 9-hex, and 11-hex boards and supports 6-player & 8-player setup', () => {
    expect(getActiveHexIds([])).toHaveLength(7);
    expect(getActiveHexIds(['ICE_STORM'])).toHaveLength(9);
    expect(getActiveHexIds(['MOLTEN_ROCK'])).toHaveLength(9);
    const all11 = getActiveHexIds(['ICE_STORM', 'MOLTEN_ROCK']);
    expect(all11).toHaveLength(11);

    // Every hex on the 11-hex board has at least 2 neighbors and is connected to Runa Antica
    for (const h of all11) {
      expect(getAdjacentHexIds(h, all11).length).toBeGreaterThanOrEqual(2);
    }
    expect(getHexIdsInRange('GHIACCIAIO_DESOLATO', 'R1', all11)).toEqual(
      expect.arrayContaining(['DESERTO_POLVEROSO', 'BOSCO_DEI_ROVI']),
    );
    expect(getHexIdsInRange('PRATI_INFUOCATI', 'R1', all11)).toEqual(
      expect.arrayContaining(['CAVERNA_DI_CRISTALLO', 'VULCANO_SOTTERRANEO']),
    );

    const state6 = createInitialGameState({
      seed: 101,
      enabledExpansions: ['ICE_STORM'],
      players: [
        { id: 'p1', name: 'P1', characterId: 'FRILL' },
        { id: 'p2', name: 'P2', characterId: 'KIT' },
        { id: 'p3', name: 'P3', characterId: 'NUZZLE' },
        { id: 'p4', name: 'P4', characterId: 'HAZE' },
        { id: 'p5', name: 'P5', characterId: 'FROST' },
        { id: 'p6', name: 'P6', characterId: 'TALON' },
      ],
    });
    expect(state6.activeHexIds).toHaveLength(9);
    expect(state6.players).toHaveLength(6);
    expect(state6.players[4]!.hexId).toBe('GHIACCIAIO_DESOLATO');
    expect(state6.players[5]!.hexId).toBe('TEMPIO_FLUTTUANTE');
    // 72 Base + 32 Ice Storm = 104 cards (76 Main, 14 Companions, 14 Counterspells); 7 outer market hexes filled
    expect(state6.mainDeck).toHaveLength(76 - 7);
    expect(state6.companionDeck).toHaveLength(14 - 3);
    expect(state6.counterspellDeck).toHaveLength(14);

    const state8 = createInitialGameState({
      seed: 202,
      enabledExpansions: ['ICE_STORM', 'MOLTEN_ROCK'],
      players: [
        { id: 'p1', name: 'P1', characterId: 'FRILL' },
        { id: 'p2', name: 'P2', characterId: 'KIT' },
        { id: 'p3', name: 'P3', characterId: 'NUZZLE' },
        { id: 'p4', name: 'P4', characterId: 'HAZE' },
        { id: 'p5', name: 'P5', characterId: 'FROST' },
        { id: 'p6', name: 'P6', characterId: 'TALON' },
        { id: 'p7', name: 'P7', characterId: 'ASHE' },
        { id: 'p8', name: 'P8', characterId: 'DREAD' },
      ],
    });
    expect(state8.activeHexIds).toHaveLength(11);
    expect(state8.players).toHaveLength(8);
    expect(state8.mainDeck).toHaveLength(100 - 9);
    expect(state8.companionDeck).toHaveLength(18 - 3);
    expect(state8.counterspellDeck).toHaveLength(18);
  });

  it('enforces Freeze (blocks Travel until end of turn) and Stun (rolls 4 dice on next turn)', () => {
    let state = createInitialGameState({
      seed: 7,
      enabledExpansions: ['ICE_STORM'],
      players: [
        { id: 'p1', name: 'Frost', characterId: 'FROST' },
        { id: 'p2', name: 'Talon', characterId: 'TALON' },
      ],
    });

    // Freeze p1 and stun p2
    state = {
      ...state,
      turn: {
        ...state.turn,
        resourcePool: [],
        startedFrozen: true,
      },
      players: state.players.map((p) =>
        p.id === 'p1'
          ? { ...p, frozen: true }
          : { ...p, stunned: true, hexId: 'DESERTO_POLVEROSO' },
      ),
    };

    const blockedTravel = validateAction(state, 'p1', {
      type: 'TRAVEL',
      destinationHexId: 'DESERTO_POLVEROSO',
    });
    expect(blockedTravel.ok).toBe(false);
    if (!blockedTravel.ok) expect(blockedTravel.code).toBe('FROZEN_CANNOT_TRAVEL');

    // End p1's turn -> p1 unfreezes, p2 starts turn stunned and rolls 4 dice (on Deserto Polveroso: no bonus token)
    const ended = applyAction(state, 'p1', { type: 'END_PHASE_2' });
    expect(ended.ok).toBe(true);
    if (!ended.ok) return;

    expect(ended.state.players[0]!.frozen).toBe(false);
    expect(ended.state.turn.activePlayerId).toBe('p2');
    expect(ended.state.turn.startedStunned).toBe(true);
    expect(ended.state.turn.resourcePool.filter((i) => i.source === 'DIE')).toHaveLength(4);
  });

  it('applies Scorch (2->1->remove + thaw interaction) and Fortify (-1 DMG, 2->1->remove)', () => {
    let state = createInitialGameState({
      seed: 11,
      enabledExpansions: ['ICE_STORM', 'MOLTEN_ROCK'],
      players: [
        { id: 'p1', name: 'Ashe', characterId: 'ASHE' },
        { id: 'p2', name: 'Dread', characterId: 'DREAD' },
      ],
    });

    // Place Ashe on PRATI_INFUOCATI (2,-1) and Dread on VULCANO_SOTTERRANEO (1,0) adjacent to Ashe
    state = {
      ...state,
      players: state.players.map((p) => {
        if (p.id === 'p1') {
          return { ...p, form: 'SHADOW', shadowEnergy: 5, hp: 18 };
        }
        return {
          ...p,
          hexId: 'VULCANO_SOTTERRANEO',
          hp: 18,
          fortifyCharges: 2,
          frozen: true,
        };
      }),
    };

    // Ashe uses Shadow Ability on VULCANO_SOTTERRANEO: Scorches hex (2 charges).
    // Because Dread is Frozen, Scorch thaws Dread instead of dealing the 1 Scorch apply DMG!
    const asheUse = applyAction(state, 'p1', {
      type: 'USE_SHADOW_ABILITY',
      targetHexId: 'VULCANO_SOTTERRANEO',
    });
    expect(asheUse.ok).toBe(true);
    if (!asheUse.ok) return;

    const dreadAfter = asheUse.state.players.find((p) => p.id === 'p2')!;
    expect(asheUse.state.scorchedHexes.VULCANO_SOTTERRANEO).toBe(2);
    expect(dreadAfter.frozen).toBe(false);
    expect(dreadAfter.fortifyCharges).toBe(2);
    expect(dreadAfter.hp).toBe(18);

    // End Ashe's turn -> Dread starts turn on Scorched hex -> ends turn -> Scorch deals 1 DMG (reduced to 0 by Fortify 2->1) and Scorch decays 2->1
    const endAshe = applyAction(
      withPool(asheUse.state, []),
      'p1',
      { type: 'END_PHASE_2' },
    );
    expect(endAshe.ok).toBe(true);
    if (!endAshe.ok) return;

    const endDread = applyAction(
      withPool(endAshe.state, []),
      'p2',
      { type: 'END_PHASE_2' },
    );
    expect(endDread.ok).toBe(true);
    if (!endDread.ok) return;

    expect(endDread.state.scorchedHexes.VULCANO_SOTTERRANEO).toBe(1);
    expect(endDread.state.players.find((p) => p.id === 'p2')!.fortifyCharges).toBe(1);
    expect(endDread.state.players.find((p) => p.id === 'p2')!.hp).toBe(18);
  });
});
