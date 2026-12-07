import type {
  CharacterId,
  ContentExpansion,
  ExpansionId,
  HexCoord,
  HexId,
  RangePattern,
  ResourceType,
} from './types.js';

export interface HexTileDef {
  readonly id: HexId;
  readonly expansion: ContentExpansion;
  readonly coord: HexCoord;
  readonly name: string;
  readonly subtitle: string;
  readonly description: string;
  readonly homeCharacterId?: CharacterId;
  readonly canCollectMarket: boolean;
  readonly canRefreshMarket: boolean;
  readonly isCounterspellHex: boolean;
  readonly startOfTurnHeal?: number;
  readonly startOfTurnToken?: Exclude<ResourceType, 'CURSED_CRYSTAL' | 'PURPLE_GEM' | 'PURPLE_ORB'>;
  readonly themeColor: string;
}

export const HEX_TILES: readonly HexTileDef[] = [
  // --- BASE GAME (7 Hexes) ---
  {
    id: 'RUNA_ANTICA',
    expansion: 'BASE',
    coord: { q: 0, r: 0 },
    name: 'Runa Antica',
    subtitle: 'Centro Arcano',
    description:
      'All\'inizio del tuo turno qui, guadagni +2 PS (massimo 18). Non puoi Raccogliere né Ripristinare su questa tessera.',
    canCollectMarket: false,
    canRefreshMarket: false,
    isCounterspellHex: false,
    startOfTurnHeal: 2,
    themeColor: '#10b981',
  },
  {
    id: 'DESERTO_POLVEROSO',
    expansion: 'BASE',
    coord: { q: -1, r: 0 },
    name: 'Deserto Polveroso',
    subtitle: 'Santuario dei Controincantesimi',
    description:
      'Raccogliere qui costa 1 PA + 1 Gemma qualsiasi + 1 Sfera qualsiasi per pescare 1 Controincantesimo coperto. Non puoi Ripristinare qui.',
    canCollectMarket: false,
    canRefreshMarket: false,
    isCounterspellHex: true,
    themeColor: '#f59e0b',
  },
  {
    id: 'VULCANO_SOTTERRANEO',
    expansion: 'BASE',
    coord: { q: 1, r: 0 },
    name: 'Vulcano Sotterraneo',
    subtitle: 'Forgia dell\'Ombra',
    description:
      'All\'inizio del tuo turno qui, aggiungi 1 segnalino Frammento Ombra alla tua Riserva.',
    canCollectMarket: true,
    canRefreshMarket: true,
    isCounterspellHex: false,
    startOfTurnToken: 'SHADOW_FRAGMENT',
    themeColor: '#ef4444',
  },
  {
    id: 'LAGUNA_BOLLA',
    expansion: 'BASE',
    coord: { q: 0, r: 1 },
    name: 'Laguna Bolla',
    subtitle: 'Casa di Frill',
    description:
      'All\'inizio del tuo turno qui, aggiungi 1 segnalino Sfera Blu alla tua Riserva.',
    homeCharacterId: 'FRILL',
    canCollectMarket: true,
    canRefreshMarket: true,
    isCounterspellHex: false,
    startOfTurnToken: 'BLUE_ORB',
    themeColor: '#06b6d4',
  },
  {
    id: 'PICCHI_DAUTUNNO',
    expansion: 'BASE',
    coord: { q: -1, r: 1 },
    name: 'Picchi d\'Autunno',
    subtitle: 'Casa di Kit',
    description:
      'Mentre sei l\'UNICO giocatore su questa tessera, non puoi subire DANNI dagli Incantesimi di Attacco.',
    homeCharacterId: 'KIT',
    canCollectMarket: true,
    canRefreshMarket: true,
    isCounterspellHex: false,
    themeColor: '#f97316',
  },
  {
    id: 'BOSCO_DEI_ROVI',
    expansion: 'BASE',
    coord: { q: 0, r: -1 },
    name: 'Bosco dei Rovi',
    subtitle: 'Casa di Nuzzle',
    description:
      'All\'inizio del tuo turno qui, aggiungi 1 segnalino Sfera Rossa alla tua Riserva.',
    homeCharacterId: 'NUZZLE',
    canCollectMarket: true,
    canRefreshMarket: true,
    isCounterspellHex: false,
    startOfTurnToken: 'RED_ORB',
    themeColor: '#a855f7',
  },
  {
    id: 'CAVERNA_DI_CRISTALLO',
    expansion: 'BASE',
    coord: { q: 1, r: -1 },
    name: 'Caverna di Cristallo',
    subtitle: 'Casa di Haze',
    description:
      'Quando un avversario tenta di infliggerti più di 1 DANNO con un Incantesimo di Attacco, riduci quei DANNI di 1.',
    homeCharacterId: 'HAZE',
    canCollectMarket: true,
    canRefreshMarket: true,
    isCounterspellHex: false,
    themeColor: '#ec4899',
  },

  // --- ICE STORM EXPANSION (+2 Hexes -> 9-Hex Board) ---
  {
    id: 'GHIACCIAIO_DESOLATO',
    expansion: 'ICE_STORM',
    coord: { q: -1, r: -1 },
    name: 'Ghiacciaio Desolato',
    subtitle: 'Casa di Frost',
    description:
      'Quando infliggi DANNI a un avversario da questa tessera, puoi spendere 1 Sfera Blu per Congelare quell\'avversario.',
    homeCharacterId: 'FROST',
    canCollectMarket: true,
    canRefreshMarket: true,
    isCounterspellHex: false,
    themeColor: '#38bdf8',
  },
  {
    id: 'TEMPIO_FLUTTUANTE',
    expansion: 'ICE_STORM',
    coord: { q: 1, r: 1 },
    name: 'Tempio Fluttuante',
    subtitle: 'Casa di Talon',
    description:
      'Quando infliggi DANNI a un avversario da questa tessera, puoi spendere 1 Sfera Rossa per Stordire quell\'avversario.',
    homeCharacterId: 'TALON',
    canCollectMarket: true,
    canRefreshMarket: true,
    isCounterspellHex: false,
    themeColor: '#818cf8',
  },

  // --- MOLTEN ROCK EXPANSION (+2 Hexes -> 9/11-Hex Board) ---
  {
    id: 'PRATI_INFUOCATI',
    expansion: 'MOLTEN_ROCK',
    coord: { q: 2, r: -1 },
    name: 'Prati Infuocati',
    subtitle: 'Casa di Ashe',
    description:
      'Quando infliggi DANNI a un avversario da questa tessera, puoi spendere 1 Cristallo Maledetto per Bruciare la tessera di quell\'avversario.',
    homeCharacterId: 'ASHE',
    canCollectMarket: true,
    canRefreshMarket: true,
    isCounterspellHex: false,
    themeColor: '#f43f5e',
  },
  {
    id: 'BAIA_DI_CIOTTOLI',
    expansion: 'MOLTEN_ROCK',
    coord: { q: -2, r: 1 },
    name: 'Baia di Ciottoli',
    subtitle: 'Casa di Dread',
    description:
      'Quando infliggi DANNI a un avversario da questa tessera, puoi spendere 1 Frammento Ombra per Fortificarti.',
    homeCharacterId: 'DREAD',
    canCollectMarket: true,
    canRefreshMarket: true,
    isCounterspellHex: false,
    themeColor: '#d97706',
  },
];

export const HEX_BY_ID: Readonly<Record<HexId, HexTileDef>> = HEX_TILES.reduce(
  (acc, tile) => {
    acc[tile.id] = tile;
    return acc;
  },
  {} as Record<HexId, HexTileDef>,
);

export function getActiveHexTiles(
  enabledExpansions: readonly ExpansionId[] = [],
): readonly HexTileDef[] {
  return HEX_TILES.filter(
    (t) => t.expansion === 'BASE' || enabledExpansions.includes(t.expansion),
  );
}

export function getActiveHexIds(
  enabledExpansions: readonly ExpansionId[] = [],
): readonly HexId[] {
  return getActiveHexTiles(enabledExpansions).map((t) => t.id);
}

export function getActiveMarketHexIds(
  enabledExpansions: readonly ExpansionId[] = [],
): readonly HexId[] {
  return getActiveHexTiles(enabledExpansions)
    .filter((t) => t.canCollectMarket)
    .map((t) => t.id);
}

/** Base Game market hexes (5 outer hexes) kept for backward compatibility. */
export const MARKET_HEX_IDS: readonly HexId[] = getActiveMarketHexIds([]);

export function hexDistance(a: HexCoord, b: HexCoord): number {
  const dq = a.q - b.q;
  const dr = a.r - b.r;
  return (Math.abs(dq) + Math.abs(dq + dr) + Math.abs(dr)) / 2;
}

export function hexIdDistance(a: HexId, b: HexId): number {
  return hexDistance(HEX_BY_ID[a].coord, HEX_BY_ID[b].coord);
}

export function getAdjacentHexIds(
  hexId: HexId,
  activeHexIds?: readonly HexId[],
): readonly HexId[] {
  const pool = activeHexIds ?? getActiveHexIds([]);
  return pool.filter((id) => hexIdDistance(hexId, id) === 1);
}

export function isDistanceInRange(distance: number, pattern: RangePattern): boolean {
  switch (pattern) {
    case 'R0':
      return distance === 0;
    case 'R0_1':
      return distance <= 1;
    case 'R1':
      return distance === 1;
    case 'R0_2':
      return distance <= 2;
    case 'R1_2':
      return distance === 1 || distance === 2;
  }
}

export function isHexInRange(
  originHexId: HexId,
  targetHexId: HexId,
  pattern: RangePattern,
): boolean {
  return isDistanceInRange(hexIdDistance(originHexId, targetHexId), pattern);
}

export function getHexIdsInRange(
  originHexId: HexId,
  pattern: RangePattern,
  activeHexIds?: readonly HexId[],
): readonly HexId[] {
  const pool = activeHexIds ?? getActiveHexIds([]);
  return pool.filter((id) => isHexInRange(originHexId, id, pattern));
}

/**
 * Converts pointy-top axial coordinates to 2D pixel offsets for SVG rendering.
 */
export function axialToPixel(coord: HexCoord, size: number): { x: number; y: number } {
  const x = size * Math.sqrt(3) * (coord.q + coord.r / 2);
  const y = size * 1.5 * coord.r;
  return { x, y };
}
