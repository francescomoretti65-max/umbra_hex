import { describe, expect, it } from 'vitest';
import {
  getActiveHexTiles,
  getAdjacentHexIds,
  getHexIdsInRange,
  HEX_TILES,
  hexIdDistance,
  isHexInRange,
} from '../src/hex.js';

describe('Axial Hex Geometry', () => {
  it('defines 7 Base tiles (and 11 total with expansions) with Runa Antica at center (0,0)', () => {
    expect(getActiveHexTiles([])).toHaveLength(7);
    expect(HEX_TILES).toHaveLength(11);
    const center = HEX_TILES.find((t) => t.id === 'RUNA_ANTICA');
    expect(center?.coord).toEqual({ q: 0, r: 0 });
  });

  it('gives distance 1 from Runa Antica to all 6 outer hexes', () => {
    const adj = getAdjacentHexIds('RUNA_ANTICA');
    expect(adj).toHaveLength(6);
    for (const hexId of adj) {
      expect(hexIdDistance('RUNA_ANTICA', hexId)).toBe(1);
    }
  });

  it('computes accurate ring distances between outer hexes', () => {
    // Deserto (-1,0) is adjacent to Runa (0,0), Picchi (-1,1), Bosco (0,-1)
    expect(getAdjacentHexIds('DESERTO_POLVEROSO').sort()).toEqual([
      'BOSCO_DEI_ROVI',
      'PICCHI_DAUTUNNO',
      'RUNA_ANTICA',
    ]);
    // Opposite sides are distance 2
    expect(hexIdDistance('DESERTO_POLVEROSO', 'VULCANO_SOTTERRANEO')).toBe(2);
    expect(hexIdDistance('LAGUNA_BOLLA', 'BOSCO_DEI_ROVI')).toBe(2);
  });

  it('evaluates all 5 Range patterns accurately', () => {
    expect(getHexIdsInRange('DESERTO_POLVEROSO', 'R0')).toEqual(['DESERTO_POLVEROSO']);
    expect(getHexIdsInRange('DESERTO_POLVEROSO', 'R1')).toHaveLength(3);
    expect(getHexIdsInRange('DESERTO_POLVEROSO', 'R0_1')).toHaveLength(4);
    expect(getHexIdsInRange('DESERTO_POLVEROSO', 'R0_2')).toHaveLength(7);
    expect(getHexIdsInRange('DESERTO_POLVEROSO', 'R1_2')).toHaveLength(6);
    expect(isHexInRange('DESERTO_POLVEROSO', 'DESERTO_POLVEROSO', 'R1_2')).toBe(false);
    expect(isHexInRange('DESERTO_POLVEROSO', 'VULCANO_SOTTERRANEO', 'R1_2')).toBe(true);
  });
});
