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
        { id: 't3', source: 'TOKEN', resource: 'RED_GEM' },
      ],
    },
  };
}

describe('Combat, Hex Passives & Counterspell Reactions', () => {
  it('prompts multiple defenders in clockwise order and resolves Passo d\'Ombra dodge + Scudo Riflettente recoil', () => {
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
            spellBook: [{ instanceId: 'ctr-p2', cardId: 'CTR_PASSO_DOMBRA' }],
          };
        }
        return {
          ...p,
          hexId: 'VULCANO_SOTTERRANEO',
          spellBook: [{ instanceId: 'ctr-p3', cardId: 'CTR_SCUDO_RIFLETTENTE' }],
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
    // Clockwise after p1: p2 first, then p3
    expect(cast.state.pendingAttack?.pendingResponderIds).toEqual(['p2', 'p3']);

    // p2 activates Passo d'Ombra to move to LAGUNA_BOLLA (off targeted hex -> 0 DMG)
    const rP2 = applyAction(cast.state, 'p2', {
      type: 'RESPOND_COUNTERSPELL',
      counterspellInstanceId: 'ctr-p2',
      destinationHexId: 'LAGUNA_BOLLA',
    });
    expect(rP2.ok).toBe(true);
    if (!rP2.ok) return;
    expect(rP2.state.pendingAttack?.pendingResponderIds).toEqual(['p3']);
    // Used Counterspell returned to bottom of counterspellDeck, NOT mainDiscard
    expect(rP2.state.counterspellDeck.at(-1)?.instanceId).toBe('ctr-p2');
    expect(rP2.state.mainDiscard.some((c) => c.instanceId === 'ctr-p2')).toBe(false);

    // p3 activates Scudo Riflettente (-2 DMG -> takes 1 DMG, deals 2 recoil to p1)
    const rP3 = applyAction(rP2.state, 'p3', {
      type: 'RESPOND_COUNTERSPELL',
      counterspellInstanceId: 'ctr-p3',
    });
    expect(rP3.ok).toBe(true);
    if (!rP3.ok) return;

    expect(rP3.state.phase).toBe('PHASE_2');
    expect(rP3.state.players.find((p) => p.id === 'p2')!.hp).toBe(18); // Dodged!
    expect(rP3.state.players.find((p) => p.id === 'p3')!.hp).toBe(17); // 3 - 2 = 1
    expect(rP3.state.players.find((p) => p.id === 'p1')!.hp).toBe(16); // 2 recoil
    expect(rP3.state.counterspellDeck.at(-1)?.instanceId).toBe('ctr-p3');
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
          return { ...p, hexId: 'PICCHI_DAUTUNNO' }; // Sole occupant
        }
        return { ...p, hexId: 'CAVERNA_DI_CRISTALLO' };
      }),
    };

    // Hit p2 on Picchi d'Autunno alone -> 0 DMG
    const hitP2 = applyAction(state, 'p1', {
      type: 'CAST_ATTACK_SPELL',
      spellInstanceId: 'sp-1',
      tierIndex: 0, // 1 RED_GEM -> 2 DMG
      targetPlayerId: 'p2',
    });
    expect(hitP2.ok).toBe(true);
    if (!hitP2.ok) return;
    expect(hitP2.state.players.find((p) => p.id === 'p2')!.hp).toBe(18);

    // Hit p3 on Caverna di Cristallo -> 2 DMG reduced to 1 DMG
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

    // Insetto Fulmine dealt 0 to Shadow Form p2, then triggered Cervo Folgorante prompt
    expect(cast.state.players.find((p) => p.id === 'p2')!.hp).toBe(2);
    expect(cast.state.phase).toBe('AWAITING_CERVO_TRIGGER');

    // Activate Cervo Folgorante to finish p2 (2 DMG -> eliminated!)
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
    // p2 passes Counterspell -> takes 2 DMG -> eliminated -> p1 wins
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
