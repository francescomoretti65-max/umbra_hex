import { describe, expect, it } from 'vitest';
import {
  rollInitialDice,
  solveResourcePayment,
} from '../src/resources.js';
import type { PoolItem } from '../src/types.js';

describe('Resources & Smart Payment Solver', () => {
  it('rolls 5 deterministic dice matching 2 RED, 2 BLUE, 1 PURPLE', () => {
    const a = rollInitialDice(12345);
    const b = rollInitialDice(12345);
    expect(a.items).toEqual(b.items);
    expect(a.items.map((i) => i.dieColor)).toEqual(['RED', 'RED', 'BLUE', 'BLUE', 'PURPLE']);
  });

  it('prefers exact-color tokens over dice and preserves Purple wilds when possible', () => {
    const pool: PoolItem[] = [
      { id: 'die-0', source: 'DIE', dieColor: 'RED', resource: 'RED_GEM' },
      { id: 'die-4', source: 'DIE', dieColor: 'PURPLE', resource: 'PURPLE_GEM' },
      { id: 'tok-1', source: 'TOKEN', resource: 'RED_GEM' },
    ];
    const res = solveResourcePayment(pool, { RED_GEM: 1 });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.spentItemIds).toEqual(['tok-1']);
      expect(res.spentRedGem).toBe(true);
      expect(res.spentBlueGem).toBe(false);
    }
  });

  it('uses Purple wilds when exact color is missing and records logical color flags', () => {
    const pool: PoolItem[] = [
      { id: 'die-4', source: 'DIE', dieColor: 'PURPLE', resource: 'PURPLE_GEM' },
      { id: 'die-2', source: 'DIE', dieColor: 'BLUE', resource: 'BLUE_GEM' },
    ];
    const res = solveResourcePayment(pool, { RED_GEM: 1, BLUE_GEM: 1 });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.spentItemIds.sort()).toEqual(['die-2', 'die-4']);
      expect(res.spentRedGem).toBe(true);
      expect(res.spentBlueGem).toBe(true);
    }
  });

  it('validates explicit payment IDs and rejects insufficient or duplicate selections', () => {
    const pool: PoolItem[] = [
      { id: 'die-0', source: 'DIE', dieColor: 'RED', resource: 'RED_ORB' },
      { id: 'die-1', source: 'DIE', dieColor: 'RED', resource: 'RED_GEM' },
    ];
    expect(solveResourcePayment(pool, { RED_ORB: 2 }, ['die-0', 'die-0']).ok).toBe(false);
    expect(solveResourcePayment(pool, { RED_ORB: 1, ANY_GEM: 1 }, ['die-0', 'die-1']).ok).toBe(true);
    expect(solveResourcePayment(pool, { SHADOW_FRAGMENT: 1 }).ok).toBe(false);
  });
});
