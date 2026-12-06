import type { CharacterId, HexCoord, HexId, RangePattern, ResourceType } from './types.js';

export interface HexTileDef {
  readonly id: HexId;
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
  {
    id: 'RUNA_ANTICA',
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
];

export const HEX_BY_ID: Readonly<Record<HexId, HexTileDef>> = HEX_TILES.reduce(
  (acc, tile) => {
    acc[tile.id] = tile;
    return acc;
  },
  {} as Record<HexId, HexTileDef>,
);

export const MARKET_HEX_IDS: readonly HexId[] = HEX_TILES.filter(
  (t) => t.canCollectMarket,
).map((t) => t.id);

export function hexDistance(a: HexCoord, b: HexCoord): number {
  const dq = a.q - b.q;
  const dr = a.r - b.r;
  return (Math.abs(dq) + Math.abs(dq + dr) + Math.abs(dr)) / 2;
}

export function hexIdDistance(a: HexId, b: HexId): number {
  return hexDistance(HEX_BY_ID[a].coord, HEX_BY_ID[b].coord);
}

export function getAdjacentHexIds(hexId: HexId): readonly HexId[] {
  return HEX_TILES.filter((t) => hexIdDistance(hexId, t.id) === 1).map((t) => t.id);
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

export function isHexInRange(originHexId: HexId, targetHexId: HexId, pattern: RangePattern): boolean {
  return isDistanceInRange(hexIdDistance(originHexId, targetHexId), pattern);
}

export function getHexIdsInRange(originHexId: HexId, pattern: RangePattern): readonly HexId[] {
  return HEX_TILES.filter((t) => isHexInRange(originHexId, t.id, pattern)).map((t) => t.id);
}

/**
 * Converts pointy-top axial coordinates to 2D pixel offsets for SVG rendering.
 */
export function axialToPixel(coord: HexCoord, size: number): { x: number; y: number } {
  const x = size * Math.sqrt(3) * (coord.q + coord.r / 2);
  const y = size * 1.5 * coord.r;
  return { x, y };
}
