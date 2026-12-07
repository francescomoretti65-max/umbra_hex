import { describe, expect, it } from 'vitest';
import { applyAction } from '../src/reducer.js';
import { createInitialGameState } from '../src/setup.js';
import type { FullGameState } from '../src/types.js';

function makeCombatState(): FullGameState {
  const base = createInitialGameState({
    seed: 99,
    players: [
      { id: 'p1', name: 'Alice', characterId: 'FRILL' },
      { id: 'p2', name: 'Bob', characterId: 'KIT' },
      { id: 'p3', name: 'Carol', characterId: 'NUZZLE' },
    ],
  });
  return {
    ...base,
    turn: {
      ...base.turn,
      resourcePool: [
        { id: 't1', source: 'TOKEN', resource: 'RED_GEM' },
        { id: 't2', source: 'TOKEN', resource: 'BLUE_GEM' },
        { id: 't3', source: 'TOKEN', resource: 'BLUE_GEM' },
        { id: 't4', source: 'TOKEN', resource: 'RED_GEM' },
        { id: 'c1', source: 'DIE', dieColor: 'RED', resource: 'CURSED_CRYSTAL' },
      ],
    },
  };
}

describe('Combat, Hex Passives, Official Base Game Spells & Counterspell Reactions', () => {
  it('prompts multiple defenders in clockwise order and resolves Fuga! (takes DMG then moves) + Api Ovunque (3 recoil)', () => {
    let state = makeCombatState();
    // Place p1 on RUNA_ANTICA, p2 & p3 on VULCANO_SOTTERRANEO (adjacent -> valid R1 HEX_TILE target)
    state = {
      ...state,
      players: state.players.map((p) => {
        if (p.id === 'p1') {
          return {
            ...p,
            hexId: 'RUNA_ANTICA',
            spellBook: [{ instanceId: 'sp-1', cardId: 'ATK_SCHIAFFO_SPETTRALE' }], // R1 HEX_TILE, 3 DMG
          };
        }
        if (p.id === 'p2') {
          return {
            ...p,
            hexId: 'VULCANO_SOTTERRANEO',
            spellBook: [{ instanceId: 'ctr-p2', cardId: 'CTR_FUGA' }],
          };
        }
        return {
          ...p,
          hexId: 'VULCANO_SOTTERRANEO',
          spellBook: [{ instanceId: 'ctr-p3', cardId: 'CTR_API_OVUNQUE' }],
        };
      }),
    };

    const cast = applyAction(state, 'p1', {
      type: 'CAST_ATTACK_SPELL',
      spellInstanceId: 'sp-1',
      targetHexId: 'VULCANO_SOTTERRANEO',
    });
    expect(cast.ok).toBe(true);
    if (!cast.ok) return;

    expect(cast.state.phase).toBe('AWAITING_COUNTERSPELL');
    expect(cast.state.pendingAttack?.pendingResponderIds).toEqual(['p2', 'p3']);

    // p2 activates Fuga! to move to LAGUNA_BOLLA (still takes 3 DMG, then moves)
    const rP2 = applyAction(cast.state, 'p2', {
      type: 'RESPOND_COUNTERSPELL',
      counterspellInstanceId: 'ctr-p2',
      destinationHexId: 'LAGUNA_BOLLA',
    });
    expect(rP2.ok).toBe(true);
    if (!rP2.ok) return;
    expect(rP2.state.pendingAttack?.pendingResponderIds).toEqual(['p3']);
    expect(rP2.state.counterspellDeck.at(-1)?.instanceId).toBe('ctr-p2');
    expect(rP2.state.mainDiscard.some((c) => c.instanceId === 'ctr-p2')).toBe(false);

    // p3 activates Api Ovunque (takes 3 DMG, deals 3 DMG back to p1)
    const rP3 = applyAction(rP2.state, 'p3', {
      type: 'RESPOND_COUNTERSPELL',
      counterspellInstanceId: 'ctr-p3',
    });
    expect(rP3.ok).toBe(true);
    if (!rP3.ok) return;

    expect(rP3.state.phase).toBe('PHASE_2');
    const p2After = rP3.state.players.find((p) => p.id === 'p2')!;
    expect(p2After.hp).toBe(15); // Fuga! does NOT negate damage (18 - 3 = 15)
    expect(p2After.hexId).toBe('LAGUNA_BOLLA'); // Escaped to Laguna Bolla!
    expect(rP3.state.players.find((p) => p.id === 'p3')!.hp).toBe(15); // 18 - 3 = 15
    expect(rP3.state.players.find((p) => p.id === 'p1')!.hp).toBe(15); // 3 recoil from Api Ovunque
    expect(rP3.state.counterspellDeck.at(-1)?.instanceId).toBe('ctr-p3');
  });

  it('resolves Cupola Protettiva (reduces DMG to 0) and Scudo Appuntito (-2 DMG), plus Panda Protettivo & Riccio Spinoso', () => {
    let state = makeCombatState();
    state = {
      ...state,
      players: state.players.map((p) => {
        if (p.id === 'p1') {
          return {
            ...p,
            hexId: 'RUNA_ANTICA',
            spellBook: [
              { instanceId: 'sp-doom', cardId: 'ATK_ROVINOSO_DESTINO' }, // R0_1 MULTI_HEX_TILE, 5 DMG per hex
            ],
          };
        }
        if (p.id === 'p2') {
          return {
            ...p,
            hexId: 'VULCANO_SOTTERRANEO',
            spellBook: [{ instanceId: 'ctr-dome', cardId: 'CTR_CUPOLA_PROTETTIVA' }],
          };
        }
        return {
          ...p,
          hexId: 'BOSCO_DEI_ROVI',
          companion: { instanceId: 'c-panda', cardId: 'COMP_PANDA_PROTETTIVO' },
          spellBook: [{ instanceId: 'ctr-shield', cardId: 'CTR_SCUDO_APPUNTITO' }],
        };
      }),
    };

    // Cast Rovinoso Destino (Sudden Doom) tier 1 (2 Blue Gems -> 5 DMG to 2 distinct hexes!)
    const cast = applyAction(state, 'p1', {
      type: 'CAST_ATTACK_SPELL',
      spellInstanceId: 'sp-doom',
      tierIndex: 1,
      targetHexIds: ['VULCANO_SOTTERRANEO', 'BOSCO_DEI_ROVI'],
    });
    expect(cast.ok).toBe(true);
    if (!cast.ok) return;
    expect(cast.state.phase).toBe('AWAITING_COUNTERSPELL');

    // p2 uses Cupola Protettiva -> 5 DMG reduced to 0!
    const rP2 = applyAction(cast.state, 'p2', {
      type: 'RESPOND_COUNTERSPELL',
      counterspellInstanceId: 'ctr-dome',
    });
    expect(rP2.ok).toBe(true);
    if (!rP2.ok) return;

    // p3 uses Scudo Appuntito (-2 DMG) + Panda Protettivo (-1 DMG) -> 5 - 1 - 2 = 2 DMG!
    const rP3 = applyAction(rP2.state, 'p3', {
      type: 'RESPOND_COUNTERSPELL',
      counterspellInstanceId: 'ctr-shield',
    });
    expect(rP3.ok).toBe(true);
    if (!rP3.ok) return;

    expect(rP3.state.players.find((p) => p.id === 'p2')!.hp).toBe(18);
    expect(rP3.state.players.find((p) => p.id === 'p3')!.hp).toBe(16);
  });

  it('supports Cursed Crystal cast cost (Strido Sinistro) and Riccio Spinoso counterattack', () => {
    let state = makeCombatState();
    state = {
      ...state,
      players: state.players.map((p) => {
        if (p.id === 'p1') {
          return {
            ...p,
            hexId: 'RUNA_ANTICA',
            spellBook: [{ instanceId: 'sp-screech', cardId: 'ATK_STRIDO_SINISTRO' }], // 1 CURSED_CRYSTAL -> 4 DMG
          };
        }
        if (p.id === 'p2') {
          return {
            ...p,
            hexId: 'VULCANO_SOTTERRANEO',
            companion: { instanceId: 'c-hedge', cardId: 'COMP_RICCIO_SPINOSO' },
          };
        }
        return p;
      }),
    };

    const cast = applyAction(state, 'p1', {
      type: 'CAST_ATTACK_SPELL',
      spellInstanceId: 'sp-screech',
      targetPlayerId: 'p2',
    });
    expect(cast.ok).toBe(true);
    if (!cast.ok) return;

    // Cursed Crystal was spent from pool!
    expect(cast.state.turn.resourcePool.some((i) => i.resource === 'CURSED_CRYSTAL')).toBe(false);
    // p2 took 4 DMG (18 -> 14) and Riccio Spinoso dealt 1 DMG back to p1 (18 -> 17)!
    expect(cast.state.players.find((p) => p.id === 'p2')!.hp).toBe(14);
    expect(cast.state.players.find((p) => p.id === 'p1')!.hp).toBe(17);
  });

  it('enforces Picchi d\'Autunno sole-occupant immunity and Caverna di Cristallo -1 reduction', () => {
    let state = makeCombatState();
    state = {
      ...state,
      players: state.players.map((p) => {
        if (p.id === 'p1') {
          return {
            ...p,
            hexId: 'RUNA_ANTICA',
            spellBook: [
              { instanceId: 'sp-1', cardId: 'ATK_MANO_PESANTE' },
              { instanceId: 'sp-2', cardId: 'ATK_MANO_PESANTE' },
            ],
          };
        }
        if (p.id === 'p2') {
          return { ...p, hexId: 'PICCHI_DAUTUNNO' };
        }
        return { ...p, hexId: 'CAVERNA_DI_CRISTALLO' };
      }),
    };

    const hitP2 = applyAction(state, 'p1', {
      type: 'CAST_ATTACK_SPELL',
      spellInstanceId: 'sp-1',
      tierIndex: 0,
      targetPlayerId: 'p2',
    });
    expect(hitP2.ok).toBe(true);
    if (!hitP2.ok) return;
    expect(hitP2.state.players.find((p) => p.id === 'p2')!.hp).toBe(18);

    const hitP3 = applyAction(hitP2.state, 'p1', {
      type: 'CAST_ATTACK_SPELL',
      spellInstanceId: 'sp-2',
      tierIndex: 0,
      targetPlayerId: 'p3',
    });
    expect(hitP3.ok).toBe(true);
    if (!hitP3.ok) return;
    expect(hitP3.state.players.find((p) => p.id === 'p3')!.hp).toBe(17);
  });

  it('deals 0 DMG with Insetto Fulmine vs Shadow Form and handles Cervo Folgorante bonus trigger', () => {
    let state = makeCombatState();
    state = {
      ...state,
      players: state.players.map((p) => {
        if (p.id === 'p1') {
          return {
            ...p,
            hexId: 'RUNA_ANTICA',
            companion: { instanceId: 'c-cervo', cardId: 'COMP_CERVO_FOLGORANTE' },
            spellBook: [{ instanceId: 'sp-bug', cardId: 'ATK_INSETTO_FULMINE' }],
          };
        }
        if (p.id === 'p2') {
          return { ...p, hexId: 'VULCANO_SOTTERRANEO', form: 'SHADOW', hp: 2 };
        }
        return { ...p, hexId: 'BOSCO_DEI_ROVI', hp: 10 };
      }),
    };

    const cast = applyAction(state, 'p1', {
      type: 'CAST_ATTACK_SPELL',
      spellInstanceId: 'sp-bug',
      targetPlayerId: 'p2',
    });
    expect(cast.ok).toBe(true);
    if (!cast.ok) return;

    expect(cast.state.players.find((p) => p.id === 'p2')!.hp).toBe(2);
    expect(cast.state.phase).toBe('AWAITING_CERVO_TRIGGER');

    const cervo = applyAction(cast.state, 'p1', {
      type: 'RESOLVE_CERVO_TRIGGER',
      activate: true,
      targetPlayerId: 'p2',
    });
    expect(cervo.ok).toBe(true);
    if (!cervo.ok) return;
    expect(cervo.state.players.find((p) => p.id === 'p2')!.eliminated).toBe(true);
    expect(cervo.state.phase).toBe('PHASE_2');
  });

  it('eliminates player cleanly, keeps Counterspells out of Main Discard, and ends game with 1 survivor', () => {
    let state = createInitialGameState({
      seed: 7,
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
              spellBook: [{ instanceId: 'sp-fronde', cardId: 'ATK_FRONDE_FATALI' }],
            }
          : {
              ...p,
              hexId: 'LAGUNA_BOLLA',
              hp: 2,
              spellBook: [
                { instanceId: 'p2-res', cardId: 'RES_RED_GEM' },
                { instanceId: 'p2-ctr', cardId: 'CTR_CUPOLA_PROTETTIVA' },
              ],
            },
      ),
    };

    const cast = applyAction(state, 'p1', {
      type: 'CAST_ATTACK_SPELL',
      spellInstanceId: 'sp-fronde',
      targetPlayerId: 'p2',
    });
    expect(cast.ok).toBe(true);
    if (!cast.ok) return;
    const pass = applyAction(cast.state, 'p2', {
      type: 'RESPOND_COUNTERSPELL',
      counterspellInstanceId: null,
    });
    expect(pass.ok).toBe(true);
    if (!pass.ok) return;

    expect(pass.state.phase).toBe('GAME_OVER');
    expect(pass.state.winnerId).toBe('p1');
    expect(pass.state.mainDiscard.some((c) => c.instanceId === 'p2-res')).toBe(true);
    expect(pass.state.mainDiscard.some((c) => c.instanceId === 'p2-ctr')).toBe(false);
    expect(pass.state.counterspellDeck.at(-1)?.instanceId).toBe('p2-ctr');
  });
});
