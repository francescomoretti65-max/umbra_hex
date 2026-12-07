import type {
  AttackSpellCardDef,
  CardDef,
  CardInstance,
  CompanionCardDef,
  CompanionId,
  ContentExpansion,
  ConversionSpellCardDef,
  CounterspellCardDef,
  CounterspellId,
  ExpansionId,
  MainDeckCardDef,
  ResourceCardDef,
} from './types.js';

/**
 * Official Casting Shadows Card Registry:
 * - BASE: 52 Main + 10 Companions + 10 Counterspells = 72 cards
 * - ICE_STORM: +24 Main + 4 Companions + 4 Counterspells = +32 cards
 * - MOLTEN_ROCK: +24 Main + 4 Companions + 4 Counterspells = +32 cards
 * - Total: 136 cards across all sets.
 */

export const RESOURCE_CARDS: readonly ResourceCardDef[] = [
  // --- BASE GAME (8) ---
  {
    id: 'RES_RED_GEM',
    kind: 'RESOURCE',
    expansion: 'BASE',
    name: 'Gemma Rossa',
    description:
      'Muovi questa carta nella pila degli scarti per aggiungere 1 Gemma Rossa alla tua Riserva.',
    copies: 3,
    resourceGrant: 'RED_GEM',
  },
  {
    id: 'RES_BLUE_GEM',
    kind: 'RESOURCE',
    expansion: 'BASE',
    name: 'Gemma Blu',
    description:
      'Muovi questa carta nella pila degli scarti per aggiungere 1 Gemma Blu alla tua Riserva.',
    copies: 3,
    resourceGrant: 'BLUE_GEM',
  },
  {
    id: 'RES_RED_ORB',
    kind: 'RESOURCE',
    expansion: 'BASE',
    name: 'Sfera Rossa',
    description:
      'Muovi questa carta nella pila degli scarti per aggiungere 1 Sfera Rossa alla tua Riserva.',
    copies: 1,
    resourceGrant: 'RED_ORB',
  },
  {
    id: 'RES_BLUE_ORB',
    kind: 'RESOURCE',
    expansion: 'BASE',
    name: 'Sfera Blu',
    description:
      'Muovi questa carta nella pila degli scarti per aggiungere 1 Sfera Blu alla tua Riserva.',
    copies: 1,
    resourceGrant: 'BLUE_ORB',
  },
  // --- ICE STORM (+4) ---
  {
    id: 'RES_SHADOW_FRAGMENT',
    kind: 'RESOURCE',
    expansion: 'ICE_STORM',
    name: 'Frammento Ombra',
    description:
      'Muovi questa carta nella pila degli scarti per aggiungere 1 Frammento Ombra alla tua Riserva.',
    copies: 4,
    resourceGrant: 'SHADOW_FRAGMENT',
  },
];

export const ATTACK_SPELLS: readonly AttackSpellCardDef[] = [
  // --- BASE GAME: Level 1 (8 unique, 25 copies) ---
  {
    id: 'ATK_BOLLE_PERICOLOSE',
    kind: 'ATTACK_SPELL',
    expansion: 'BASE',
    level: 1,
    name: 'Bolle Pericolose',
    description: 'Spendi 1 Gemma Blu per infliggere 3 DANNI a un avversario entro gittata.',
    copies: 3,
    collectCost: { BLUE_ORB: 1, BLUE_GEM: 1 },
    range: 'R1',
    targetMode: 'SINGLE_OPPONENT',
    tiers: [{ cost: { BLUE_GEM: 1 }, damage: 3 }],
  },
  {
    id: 'ATK_FRONDE_FATALI',
    kind: 'ATTACK_SPELL',
    expansion: 'BASE',
    level: 1,
    name: 'Fronde Fatali',
    description: 'Infliggi 2 DANNI a un avversario sulla tua tessera esagono attuale.',
    copies: 4,
    collectCost: { ANY_ORB: 2 },
    range: 'R0',
    targetMode: 'SINGLE_OPPONENT',
    tiers: [{ cost: {}, damage: 2 }],
  },
  {
    id: 'ATK_FRENESIA_FAMELICA',
    kind: 'ATTACK_SPELL',
    expansion: 'BASE',
    level: 1,
    name: 'Frenesia Famelica',
    description:
      'Spendi fino a 2 Gemme Blu per infliggere 2/4 DANNI a un avversario entro gittata.',
    copies: 3,
    collectCost: { BLUE_ORB: 1, BLUE_GEM: 1 },
    range: 'R0_1',
    targetMode: 'SINGLE_OPPONENT',
    tiers: [
      { cost: { BLUE_GEM: 1 }, damage: 2 },
      { cost: { BLUE_GEM: 2 }, damage: 4 },
    ],
  },
  {
    id: 'ATK_ONDATA_DI_CALORE',
    kind: 'ATTACK_SPELL',
    expansion: 'BASE',
    level: 1,
    name: 'Ondata di Calore',
    description: 'Spendi 1 Gemma Rossa per infliggere 3 DANNI a un avversario entro gittata.',
    copies: 3,
    collectCost: { RED_ORB: 1, RED_GEM: 1 },
    range: 'R1',
    targetMode: 'SINGLE_OPPONENT',
    tiers: [{ cost: { RED_GEM: 1 }, damage: 3 }],
  },
  {
    id: 'ATK_MANO_PESANTE',
    kind: 'ATTACK_SPELL',
    expansion: 'BASE',
    level: 1,
    name: 'Mano Pesante',
    description:
      'Spendi fino a 2 Gemme Rosse per infliggere 2/4 DANNI a un avversario entro gittata.',
    copies: 3,
    collectCost: { RED_ORB: 1, RED_GEM: 1 },
    range: 'R0_1',
    targetMode: 'SINGLE_OPPONENT',
    tiers: [
      { cost: { RED_GEM: 1 }, damage: 2 },
      { cost: { RED_GEM: 2 }, damage: 4 },
    ],
  },
  {
    id: 'ATK_INSETTO_FULMINE',
    kind: 'ATTACK_SPELL',
    expansion: 'BASE',
    level: 1,
    name: 'Insetto Fulmine',
    description:
      'Spendi 1 Gemma qualsiasi per infliggere 2 DANNI a un avversario entro gittata. Infliggi 0 DANNI se quell\'avversario è nella sua Forma Ombra.',
    copies: 3,
    collectCost: { ANY_ORB: 1, ANY_GEM: 1 },
    range: 'R1',
    targetMode: 'SINGLE_OPPONENT',
    tiers: [{ cost: { ANY_GEM: 1 }, damage: 2 }],
    zeroDamageVsShadowForm: true,
  },
  {
    id: 'ATK_STRIDO_SINISTRO',
    kind: 'ATTACK_SPELL',
    expansion: 'BASE',
    level: 1,
    name: 'Strido Sinistro',
    description:
      'Spendi 1 Cristallo Maledetto per infliggere 4 DANNI a un avversario entro gittata.',
    copies: 3,
    collectCost: { SHADOW_FRAGMENT: 1, ANY_GEM: 2 },
    range: 'R1',
    targetMode: 'SINGLE_OPPONENT',
    tiers: [{ cost: { CURSED_CRYSTAL: 1 }, damage: 4 }],
  },
  {
    id: 'ATK_SCHIAFFO_SPETTRALE',
    kind: 'ATTACK_SPELL',
    expansion: 'BASE',
    level: 1,
    name: 'Schiaffo Spettrale',
    description:
      'Spendi 1 Gemma Rossa e 1 Gemma Blu per infliggere 3 DANNI a una tessera esagono entro gittata.',
    copies: 3,
    collectCost: { BLUE_ORB: 1, ANY_GEM: 1 },
    range: 'R1',
    targetMode: 'HEX_TILE',
    tiers: [{ cost: { RED_GEM: 1, BLUE_GEM: 1 }, damage: 3 }],
  },

  // --- BASE GAME: Level 2 (7 unique, 7 copies) ---
  {
    id: 'ATK_MANTO_LETALE',
    kind: 'ATTACK_SPELL',
    expansion: 'BASE',
    level: 2,
    name: 'Manto Letale',
    description:
      'Spendi 1 Cristallo Maledetto per infliggere 5 DANNI a una tessera esagono entro gittata.',
    copies: 1,
    collectCost: { SHADOW_FRAGMENT: 2 },
    sacrificeSpellLevel: 1,
    range: 'R1',
    targetMode: 'HEX_TILE',
    tiers: [{ cost: { CURSED_CRYSTAL: 1 }, damage: 5 }],
  },
  {
    id: 'ATK_ONDA_CINETICA',
    kind: 'ATTACK_SPELL',
    expansion: 'BASE',
    level: 2,
    name: 'Onda Cinetica',
    description:
      'Spendi 2 Gemme Blu per infliggere 5 DANNI a una tessera esagono entro gittata.',
    copies: 1,
    collectCost: { BLUE_ORB: 1, SHADOW_FRAGMENT: 1, ANY_GEM: 1 },
    sacrificeSpellLevel: 1,
    range: 'R1_2',
    targetMode: 'HEX_TILE',
    tiers: [{ cost: { BLUE_GEM: 2 }, damage: 5 }],
  },
  {
    id: 'ATK_MANO_DI_MAGMA',
    kind: 'ATTACK_SPELL',
    expansion: 'BASE',
    level: 2,
    name: 'Mano di Magma',
    description:
      'Spendi 2 Gemme qualsiasi per infliggere 5 DANNI a un avversario entro gittata.',
    copies: 1,
    collectCost: { RED_ORB: 1, SHADOW_FRAGMENT: 1, ANY_GEM: 1 },
    sacrificeSpellLevel: 1,
    range: 'R0_2',
    targetMode: 'SINGLE_OPPONENT',
    tiers: [{ cost: { ANY_GEM: 2 }, damage: 5 }],
  },
  {
    id: 'ATK_SPAZIO_PERSONALE',
    kind: 'ATTACK_SPELL',
    expansion: 'BASE',
    level: 2,
    name: 'Spazio Personale',
    description: 'Infliggi 4 DANNI a un avversario sulla tua tessera esagono attuale.',
    copies: 1,
    collectCost: { ANY_ORB: 2 },
    sacrificeSpellLevel: 1,
    range: 'R0',
    targetMode: 'SINGLE_OPPONENT',
    tiers: [{ cost: {}, damage: 4 }],
  },
  {
    id: 'ATK_BAGLIORE_DI_FENICE',
    kind: 'ATTACK_SPELL',
    expansion: 'BASE',
    level: 2,
    name: 'Bagliore di Fenice',
    description:
      'Spendi fino a 3 Gemme Rosse per infliggere 3/5/6 DANNI a un avversario entro gittata.',
    copies: 1,
    collectCost: { ANY_ORB: 1, RED_GEM: 1 },
    sacrificeSpellLevel: 1,
    range: 'R0_1',
    targetMode: 'SINGLE_OPPONENT',
    tiers: [
      { cost: { RED_GEM: 1 }, damage: 3 },
      { cost: { RED_GEM: 2 }, damage: 5 },
      { cost: { RED_GEM: 3 }, damage: 6 },
    ],
  },
  {
    id: 'ATK_ACULEI_PSICHICI',
    kind: 'ATTACK_SPELL',
    expansion: 'BASE',
    level: 2,
    name: 'Aculei Psichici',
    description:
      'Spendi fino a 4 Gemme qualsiasi per infliggere 2/3/5/6 DANNI a una tessera esagono entro gittata.',
    copies: 1,
    collectCost: { RED_ORB: 1, SHADOW_FRAGMENT: 1, ANY_GEM: 1 },
    sacrificeSpellLevel: 1,
    range: 'R1',
    targetMode: 'HEX_TILE',
    tiers: [
      { cost: { ANY_GEM: 1 }, damage: 2 },
      { cost: { ANY_GEM: 2 }, damage: 3 },
      { cost: { ANY_GEM: 3 }, damage: 5 },
      { cost: { ANY_GEM: 4 }, damage: 6 },
    ],
  },
  {
    id: 'ATK_CARICA_UNICORNO',
    kind: 'ATTACK_SPELL',
    expansion: 'BASE',
    level: 2,
    name: 'Carica Unicorno',
    description:
      'Spendi fino a 3 Gemme Blu per infliggere 3/5/6 DANNI a un avversario entro gittata.',
    copies: 1,
    collectCost: { ANY_ORB: 1, BLUE_GEM: 1 },
    sacrificeSpellLevel: 1,
    range: 'R0_1',
    targetMode: 'SINGLE_OPPONENT',
    tiers: [
      { cost: { BLUE_GEM: 1 }, damage: 3 },
      { cost: { BLUE_GEM: 2 }, damage: 5 },
      { cost: { BLUE_GEM: 3 }, damage: 6 },
    ],
  },

  // --- BASE GAME: Level 3 (2 unique, 2 copies) ---
  {
    id: 'ATK_ASSALTO_INFERNALE',
    kind: 'ATTACK_SPELL',
    expansion: 'BASE',
    level: 3,
    name: 'Assalto Infernale',
    description: 'Spendi 2 Gemme Rosse per infliggere 8 DANNI a un avversario entro gittata.',
    copies: 1,
    collectCost: { SHADOW_FRAGMENT: 1, RED_ORB: 1 },
    sacrificeSpellLevel: 2,
    range: 'R0_2',
    targetMode: 'SINGLE_OPPONENT',
    tiers: [{ cost: { RED_GEM: 2 }, damage: 8 }],
  },
  {
    id: 'ATK_ROVINOSO_DESTINO',
    kind: 'ATTACK_SPELL',
    expansion: 'BASE',
    level: 3,
    name: 'Rovinoso Destino',
    description:
      'Spendi fino a 3 Gemme Blu per infliggere 5 DANNI a 1/2/3 tessere esagono entro gittata.',
    copies: 1,
    collectCost: { SHADOW_FRAGMENT: 1, BLUE_ORB: 1 },
    sacrificeSpellLevel: 2,
    range: 'R0_1',
    targetMode: 'MULTI_HEX_TILE',
    tiers: [
      { cost: { BLUE_GEM: 1 }, damage: 5, maxTargets: 1 },
      { cost: { BLUE_GEM: 2 }, damage: 5, maxTargets: 2 },
      { cost: { BLUE_GEM: 3 }, damage: 5, maxTargets: 3 },
    ],
  },

  // --- ICE STORM EXPANSION (9 unique, 15 copies) ---
  {
    id: 'ATK_VITICCI_DRENANTI',
    kind: 'ATTACK_SPELL',
    expansion: 'ICE_STORM',
    level: 2,
    name: 'Viticci Drenanti',
    description:
      'Spendi 2 Gemme qualsiasi per infliggere 5 DANNI a un avversario entro gittata, poi recupera +1 PS.',
    copies: 1,
    collectCost: { RED_GEM: 1, BLUE_GEM: 1 },
    sacrificeSpellLevel: 1,
    range: 'R1',
    targetMode: 'SINGLE_OPPONENT',
    tiers: [{ cost: { ANY_GEM: 2 }, damage: 5 }],
    healCaster: 1,
  },
  {
    id: 'ATK_FRANTUMATERRA',
    kind: 'ATTACK_SPELL',
    expansion: 'ICE_STORM',
    level: 2,
    name: 'Frantumaterra',
    description:
      'Spendi 2 Gemme qualsiasi per infliggere 5 DANNI a un avversario entro gittata. Questi DANNI non possono essere ridotti.',
    copies: 1,
    collectCost: { RED_ORB: 1, BLUE_ORB: 1 },
    sacrificeSpellLevel: 1,
    range: 'R0_1',
    targetMode: 'SINGLE_OPPONENT',
    tiers: [{ cost: { ANY_GEM: 2 }, damage: 5 }],
    unreduceable: true,
  },
  {
    id: 'ATK_TURBINE_ELETTRICO',
    kind: 'ATTACK_SPELL',
    expansion: 'ICE_STORM',
    level: 1,
    name: 'Turbine Elettrico',
    description:
      'Spendi 1 Frammento Ombra per infliggere 3 DANNI a un avversario entro gittata e Stordirlo.',
    copies: 3,
    collectCost: { SHADOW_FRAGMENT: 1, RED_ORB: 1 },
    range: 'R0_1',
    targetMode: 'SINGLE_OPPONENT',
    tiers: [{ cost: { SHADOW_FRAGMENT: 1 }, damage: 3 }],
    applyStatus: 'STUN',
  },
  {
    id: 'ATK_STORMO_GLACIALE',
    kind: 'ATTACK_SPELL',
    expansion: 'ICE_STORM',
    level: 1,
    name: 'Stormo Glaciale',
    description:
      'Spendi 1 Frammento Ombra per infliggere 3 DANNI a un avversario entro gittata e Congelarlo.',
    copies: 3,
    collectCost: { SHADOW_FRAGMENT: 1, BLUE_ORB: 1 },
    range: 'R0_1',
    targetMode: 'SINGLE_OPPONENT',
    tiers: [{ cost: { SHADOW_FRAGMENT: 1 }, damage: 3 }],
    applyStatus: 'FREEZE',
  },
  {
    id: 'ATK_COLPO_GLACIALE',
    kind: 'ATTACK_SPELL',
    expansion: 'ICE_STORM',
    level: 2,
    name: 'Colpo Glaciale',
    description:
      'Spendi 1 Frammento Ombra e 1 Gemma Blu per infliggere 5 DANNI a un avversario entro gittata e Congelarlo.',
    copies: 1,
    collectCost: { SHADOW_FRAGMENT: 1, BLUE_ORB: 1 },
    sacrificeSpellLevel: 1,
    range: 'R0_1',
    targetMode: 'SINGLE_OPPONENT',
    tiers: [{ cost: { SHADOW_FRAGMENT: 1, BLUE_GEM: 1 }, damage: 5 }],
    applyStatus: 'FREEZE',
  },
  {
    id: 'ATK_SPACCASUOLO',
    kind: 'ATTACK_SPELL',
    expansion: 'ICE_STORM',
    level: 2,
    name: 'Spaccasuolo',
    description:
      'Spendi 2 Frammenti Ombra per infliggere 1 DANNO a un avversario entro gittata e scartare 1 carta dal suo Libro degli Incantesimi.',
    copies: 3,
    collectCost: { SHADOW_FRAGMENT: 1, ANY_GEM: 1 },
    sacrificeSpellLevel: 1,
    range: 'R1',
    targetMode: 'SINGLE_OPPONENT',
    tiers: [{ cost: { SHADOW_FRAGMENT: 2 }, damage: 1 }],
    discardTargetBookCard: true,
  },
  {
    id: 'ATK_SCIAME_DOMBRA',
    kind: 'ATTACK_SPELL',
    expansion: 'ICE_STORM',
    level: 1,
    name: 'Sciame d\'Ombra',
    description:
      'Spendi fino a 3 Gemme Blu per infliggere 1/2/3 DANNI a un avversario entro gittata. Raddoppia i DANNI se è in Forma Ombra.',
    copies: 1,
    collectCost: { SHADOW_FRAGMENT: 1, ANY_ORB: 1 },
    range: 'R1',
    targetMode: 'SINGLE_OPPONENT',
    tiers: [
      { cost: { BLUE_GEM: 1 }, damage: 1 },
      { cost: { BLUE_GEM: 2 }, damage: 2 },
      { cost: { BLUE_GEM: 3 }, damage: 3 },
    ],
    doubleDamageVsShadowForm: true,
  },
  {
    id: 'ATK_GIOIELLO_SOVRACCARICO',
    kind: 'ATTACK_SPELL',
    expansion: 'ICE_STORM',
    level: 2,
    name: 'Gioiello Sovraccarico',
    description:
      'Spendi 1 Frammento Ombra e 1 Gemma Rossa per infliggere 5 DANNI a un avversario entro gittata e Stordirlo.',
    copies: 1,
    collectCost: { SHADOW_FRAGMENT: 1, RED_ORB: 1 },
    sacrificeSpellLevel: 1,
    range: 'R0_1',
    targetMode: 'SINGLE_OPPONENT',
    tiers: [{ cost: { SHADOW_FRAGMENT: 1, RED_GEM: 1 }, damage: 5 }],
    applyStatus: 'STUN',
  },
  {
    id: 'ATK_VORT_ESAGONO',
    kind: 'ATTACK_SPELL',
    expansion: 'ICE_STORM',
    level: 3,
    name: 'Vort-Esagono',
    description:
      'Spendi 2 Gemme Rosse per infliggere 5 DANNI a una tessera esagono entro gittata. Ogni avversario colpito scarta 1 carta dal Libro.',
    copies: 1,
    collectCost: { SHADOW_FRAGMENT: 1, RED_GEM: 1 },
    sacrificeSpellLevel: 2,
    range: 'R1_2',
    targetMode: 'HEX_TILE',
    tiers: [{ cost: { RED_GEM: 2 }, damage: 5 }],
    discardTargetBookCard: true,
  },

  // --- MOLTEN ROCK EXPANSION (8 unique, 14 copies) ---
  {
    id: 'ATK_ESPLOSIONE_COMBUSTIONE',
    kind: 'ATTACK_SPELL',
    expansion: 'MOLTEN_ROCK',
    level: 1,
    name: 'Esplosione di Combustione',
    description:
      'Spendi 1 Gemma Blu per infliggere 2 DANNI a una tessera esagono entro gittata. Spendi 1 Gemma Blu extra per anche Bruciarla.',
    copies: 3,
    collectCost: { SHADOW_FRAGMENT: 1, BLUE_ORB: 1 },
    range: 'R1',
    targetMode: 'HEX_TILE',
    tiers: [
      { cost: { BLUE_GEM: 1 }, damage: 2 },
      { cost: { BLUE_GEM: 2 }, damage: 2, scorchTargetHex: true },
    ],
  },
  {
    id: 'ATK_TEMPESTA_COMETE',
    kind: 'ATTACK_SPELL',
    expansion: 'MOLTEN_ROCK',
    level: 1,
    name: 'Tempesta di Comete',
    description:
      'Spendi 1 Gemma Rossa per infliggere 2 DANNI a una tessera esagono entro gittata. Spendi 1 Gemma Rossa extra per anche Bruciarla.',
    copies: 3,
    collectCost: { RED_ORB: 1, SHADOW_FRAGMENT: 1 },
    range: 'R1',
    targetMode: 'HEX_TILE',
    tiers: [
      { cost: { RED_GEM: 1 }, damage: 2 },
      { cost: { RED_GEM: 2 }, damage: 2, scorchTargetHex: true },
    ],
  },
  {
    id: 'ATK_FOCUS_FRAMMENTATO',
    kind: 'ATTACK_SPELL',
    expansion: 'MOLTEN_ROCK',
    level: 1,
    name: 'Focus Frammentato',
    description:
      'Infliggi 3 DANNI a un avversario sulla tua tessera esagono attuale e ritira gratis 1 dado Risorsa.',
    copies: 2,
    collectCost: { ANY_ORB: 3 },
    range: 'R0',
    targetMode: 'SINGLE_OPPONENT',
    tiers: [{ cost: {}, damage: 3 }],
    freeRerollDiceCount: 1,
  },
  {
    id: 'ATK_AZZARDO_GRAVITAZIONALE',
    kind: 'ATTACK_SPELL',
    expansion: 'MOLTEN_ROCK',
    level: 2,
    name: 'Azzardo Gravitazionale',
    description:
      'Infliggi 4 DANNI a un avversario sulla tua tessera esagono attuale e ritira gratis fino a 2 dadi Risorsa.',
    copies: 1,
    collectCost: { ANY_ORB: 3 },
    sacrificeSpellLevel: 1,
    range: 'R0',
    targetMode: 'SINGLE_OPPONENT',
    tiers: [{ cost: {}, damage: 4 }],
    freeRerollDiceCount: 2,
  },
  {
    id: 'ATK_FRECCIA_OSSIDIANA',
    kind: 'ATTACK_SPELL',
    expansion: 'MOLTEN_ROCK',
    level: 2,
    name: 'Freccia d\'Ossidiana',
    description: 'Spendi 2 Gemme Blu per infliggere 4 DANNI a un avversario entro gittata.',
    copies: 1,
    collectCost: { SHADOW_FRAGMENT: 1, BLUE_GEM: 1 },
    sacrificeSpellLevel: 1,
    range: 'R1_2',
    targetMode: 'SINGLE_OPPONENT',
    tiers: [{ cost: { BLUE_GEM: 2 }, damage: 4 }],
  },
  {
    id: 'ATK_GUARDIA_PILASTRO',
    kind: 'ATTACK_SPELL',
    expansion: 'MOLTEN_ROCK',
    level: 2,
    name: 'Guardia del Pilastro',
    description:
      'Spendi 3 Gemme Rosse per infliggere 4 DANNI a un avversario entro gittata, poi Fortificati.',
    copies: 1,
    collectCost: { SHADOW_FRAGMENT: 1, RED_GEM: 1 },
    sacrificeSpellLevel: 1,
    range: 'R1_2',
    targetMode: 'SINGLE_OPPONENT',
    tiers: [{ cost: { RED_GEM: 3 }, damage: 4 }],
    fortifyCaster: true,
  },
  {
    id: 'ATK_DARDI_ROVENTI',
    kind: 'ATTACK_SPELL',
    expansion: 'MOLTEN_ROCK',
    level: 2,
    name: 'Dardi Roventi',
    description:
      'Spendi 2 o 3 Gemme qualsiasi per Bruciare 1 o 2 tessere esagono entro gittata (1 DANNO + segnalino Bruciatura).',
    copies: 2,
    collectCost: { RED_ORB: 1, BLUE_ORB: 1 },
    sacrificeSpellLevel: 1,
    range: 'R1_2',
    targetMode: 'MULTI_HEX_TILE',
    tiers: [
      { cost: { ANY_GEM: 2 }, damage: 0, maxTargets: 1, scorchTargetHex: true },
      { cost: { ANY_GEM: 3 }, damage: 0, maxTargets: 2, scorchTargetHex: true },
    ],
  },
  {
    id: 'ATK_TRANSITO_CREPUSCOLARE',
    kind: 'ATTACK_SPELL',
    expansion: 'MOLTEN_ROCK',
    level: 3,
    name: 'Transito Crepuscolare',
    description:
      'Spendi 3 Gemme qualsiasi per infliggere 5 DANNI a una tessera esagono entro gittata e spingere un avversario colpito su una tessera adiacente.',
    copies: 1,
    collectCost: { ANY_GEM: 2 },
    sacrificeSpellLevel: 2,
    range: 'R1',
    targetMode: 'HEX_TILE',
    tiers: [{ cost: { ANY_GEM: 3 }, damage: 5 }],
    pushTargetHex: true,
  },
];

export const CONVERSION_SPELLS: readonly ConversionSpellCardDef[] = [
  // --- BASE GAME (9 unique, 10 copies) ---
  {
    id: 'CONV_CRISTALLIZZAZIONE',
    kind: 'CONVERSION_SPELL',
    expansion: 'BASE',
    level: 1,
    name: 'Cristallizzazione',
    description: 'Converti 1 Gemma nella tua Riserva in 1 Sfera dello stesso colore.',
    copies: 1,
    collectCost: { BLUE_ORB: 1, RED_GEM: 1 },
    conversionKind: 'GEM_TO_ORB',
  },
  {
    id: 'CONV_MALEDIZIONE_DEL_VUOTO',
    kind: 'CONVERSION_SPELL',
    expansion: 'BASE',
    level: 1,
    name: 'Maledizione del Vuoto',
    description: 'Converti 1 Cristallo Maledetto nella tua Riserva in 1 Gemma Rossa o Blu.',
    copies: 2,
    collectCost: { SHADOW_FRAGMENT: 1, ANY_GEM: 1 },
    conversionKind: 'CURSED_TO_GEM',
  },
  {
    id: 'CONV_FIORITURA_ENERGETICA',
    kind: 'CONVERSION_SPELL',
    expansion: 'BASE',
    level: 1,
    name: 'Fioritura Energetica',
    description:
      'Converti 1 Gemma Blu nella tua Riserva in 1 Gemma Rossa, oppure 1 Gemma Rossa in 1 Gemma Blu.',
    copies: 1,
    collectCost: { ANY_GEM: 2 },
    conversionKind: 'GEM_SWAP',
  },
  {
    id: 'CONV_DUPLICAZIONE_DELLA_GEMMA',
    kind: 'CONVERSION_SPELL',
    expansion: 'BASE',
    level: 2,
    name: 'Duplicazione della Gemma',
    description: 'Converti 1 Gemma nella tua Riserva in 2 Gemme dello stesso colore.',
    copies: 1,
    collectCost: { ANY_GEM: 1 },
    sacrificeSpellLevel: 1,
    conversionKind: 'DUPLICATE_GEM',
  },
  {
    id: 'CONV_BAGLIORE_LUMINOSO',
    kind: 'CONVERSION_SPELL',
    expansion: 'BASE',
    level: 1,
    name: 'Bagliore Luminoso',
    description: 'Converti 1 Sfera nella tua Riserva in 1 Gemma dello stesso colore.',
    copies: 1,
    collectCost: { RED_ORB: 1, BLUE_GEM: 1 },
    conversionKind: 'ORB_TO_GEM',
  },
  {
    id: 'CONV_METAMORFOSI',
    kind: 'CONVERSION_SPELL',
    expansion: 'BASE',
    level: 1,
    name: 'Metamorfosi',
    description:
      'Converti 1 Sfera Blu nella tua Riserva in 1 Sfera Rossa, oppure 1 Sfera Rossa in 1 Sfera Blu.',
    copies: 1,
    collectCost: { ANY_ORB: 2 },
    conversionKind: 'ORB_SWAP',
  },
  {
    id: 'CONV_DUPLICAZIONE_DELLA_SFERA',
    kind: 'CONVERSION_SPELL',
    expansion: 'BASE',
    level: 2,
    name: 'Duplicazione della Sfera',
    description: 'Converti 1 Sfera nella tua Riserva in 2 Sfere dello stesso colore.',
    copies: 1,
    collectCost: { ANY_ORB: 1 },
    sacrificeSpellLevel: 1,
    conversionKind: 'DUPLICATE_ORB',
  },
  {
    id: 'CONV_SINTESI_RUBINO',
    kind: 'CONVERSION_SPELL',
    expansion: 'BASE',
    level: 1,
    name: 'Sintesi Rubino',
    description:
      'Converti 1 Sfera Rossa nella tua Riserva in 1 Gemma Rossa, oppure 1 Gemma Rossa in 1 Sfera Rossa.',
    copies: 1,
    collectCost: { ANY_ORB: 1, RED_GEM: 1 },
    conversionKind: 'RED_ORB_GEM_SWAP',
  },
  {
    id: 'CONV_SINTESI_ZAFFIRO',
    kind: 'CONVERSION_SPELL',
    expansion: 'BASE',
    level: 1,
    name: 'Sintesi Zaffiro',
    description:
      'Converti 1 Sfera Blu nella tua Riserva in 1 Gemma Blu, oppure 1 Gemma Blu in 1 Sfera Blu.',
    copies: 1,
    collectCost: { ANY_ORB: 1, BLUE_GEM: 1 },
    conversionKind: 'BLUE_ORB_GEM_SWAP',
  },

  // --- ICE STORM EXPANSION (5 unique, 5 copies) ---
  {
    id: 'CONV_DUPLICAZIONE_OSCURA',
    kind: 'CONVERSION_SPELL',
    expansion: 'ICE_STORM',
    level: 2,
    name: 'Duplicazione Oscura',
    description: 'Converti 1 Frammento Ombra nella tua Riserva in 2 Frammenti Ombra.',
    copies: 1,
    collectCost: { SHADOW_FRAGMENT: 1 },
    sacrificeSpellLevel: 1,
    conversionKind: 'DUPLICATE_SHADOW',
  },
  {
    id: 'CONV_MUTAZIONE_GEMMA',
    kind: 'CONVERSION_SPELL',
    expansion: 'ICE_STORM',
    level: 1,
    name: 'Mutazione Gemma',
    description: 'Converti 2 Gemme nella tua Riserva in 1 Frammento Ombra.',
    copies: 1,
    collectCost: { SHADOW_FRAGMENT: 1, ANY_GEM: 1 },
    conversionKind: 'TWO_GEMS_TO_SHADOW',
  },
  {
    id: 'CONV_GEMMERAZIONE',
    kind: 'CONVERSION_SPELL',
    expansion: 'ICE_STORM',
    level: 1,
    name: 'Gemmerazione',
    description: 'Converti 1 Frammento Ombra nella tua Riserva in 2 Gemme (Rosse o Blu).',
    copies: 1,
    collectCost: { SHADOW_FRAGMENT: 1, ANY_GEM: 2 },
    conversionKind: 'SHADOW_TO_TWO_GEMS',
  },
  {
    id: 'CONV_ASSORBIMENTO_SFERA',
    kind: 'CONVERSION_SPELL',
    expansion: 'ICE_STORM',
    level: 1,
    name: 'Assorbimento Sfera',
    description: 'Converti 2 Sfere nella tua Riserva in 1 Frammento Ombra.',
    copies: 1,
    collectCost: { SHADOW_FRAGMENT: 1, ANY_ORB: 1 },
    conversionKind: 'TWO_ORBS_TO_SHADOW',
  },
  {
    id: 'CONV_SFEROLENZA',
    kind: 'CONVERSION_SPELL',
    expansion: 'ICE_STORM',
    level: 1,
    name: 'Sferolenza',
    description: 'Converti 1 Frammento Ombra nella tua Riserva in 2 Sfere (Rosse o Blu).',
    copies: 1,
    collectCost: { SHADOW_FRAGMENT: 1, ANY_ORB: 2 },
    conversionKind: 'SHADOW_TO_TWO_ORBS',
  },

  // --- MOLTEN ROCK EXPANSION (4 unique, 10 copies) ---
  {
    id: 'CONV_FORGIA_SENZA_FIAMMA',
    kind: 'CONVERSION_SPELL',
    expansion: 'MOLTEN_ROCK',
    level: 2,
    name: 'Forgia Senza Fiamma',
    description:
      'Converti 1 Frammento Ombra in 1 Gemma (Rossa o Blu) e rimuovi un segnalino Bruciatura dalla tua tessera attuale.',
    copies: 2,
    collectCost: { ANY_ORB: 1, SHADOW_FRAGMENT: 1 },
    sacrificeSpellLevel: 1,
    conversionKind: 'SHADOW_TO_GEM_CLEAR_SCORCH',
  },
  {
    id: 'CONV_RIFUGIO_RADIANTE',
    kind: 'CONVERSION_SPELL',
    expansion: 'MOLTEN_ROCK',
    level: 1,
    name: 'Rifugio Radiante',
    description: 'Converti 2 Sfere nella tua Riserva in 1 Gemma (Rossa o Blu), poi Fortificati.',
    copies: 3,
    collectCost: { ANY_ORB: 2, ANY_GEM: 1 },
    conversionKind: 'TWO_ORBS_TO_GEM_FORTIFY',
  },
  {
    id: 'CONV_SANTUARIO_OMBRA',
    kind: 'CONVERSION_SPELL',
    expansion: 'MOLTEN_ROCK',
    level: 2,
    name: 'Santuario d\'Ombra',
    description: 'Converti 1 Frammento Ombra in 1 Gemma (Rossa o Blu), poi Fortificati.',
    copies: 2,
    collectCost: { SHADOW_FRAGMENT: 1, ANY_GEM: 1 },
    sacrificeSpellLevel: 1,
    conversionKind: 'SHADOW_TO_GEM_FORTIFY',
  },
  {
    id: 'CONV_ONDATA_FRANTUMANTE',
    kind: 'CONVERSION_SPELL',
    expansion: 'MOLTEN_ROCK',
    level: 1,
    name: 'Ondata Frantumante',
    description:
      'Converti 1 Gemma in 1 Sfera dello stesso colore e rimuovi un segnalino Bruciatura da una tessera adiacente.',
    copies: 3,
    collectCost: { ANY_GEM: 2, ANY_ORB: 1 },
    conversionKind: 'GEM_TO_ORB_CLEAR_ADJ_SCORCH',
  },
];

export const COMPANION_CARDS: readonly CompanionCardDef[] = [
  // --- BASE GAME (10) ---
  {
    id: 'COMP_CERVO_FOLGORANTE',
    kind: 'COMPANION',
    expansion: 'BASE',
    name: 'Cervo Folgorante',
    description:
      'Ogni volta che Lanci un Incantesimo di Attacco, puoi spendere 1 Gemma per infliggere 2 DANNI a un avversario su una tessera esagono adiacente.',
    copies: 1,
  },
  {
    id: 'COMP_TARTARUGA_FRANTUMANTE',
    kind: 'COMPANION',
    expansion: 'BASE',
    name: 'Tartaruga Frantumante',
    description:
      'Ogni volta che termini il turno sulla stessa tessera esagono di un avversario, infliggi 1 DANNO a ogni avversario su quella tessera.',
    copies: 1,
  },
  {
    id: 'COMP_PROCIONE_MALEDETTO',
    kind: 'COMPANION',
    expansion: 'BASE',
    name: 'Procione Maledetto',
    description:
      'Ogni volta che Ripeti il Tiro, puoi scegliere di ripetere il tiro anche dei Cristalli Maledetti.',
    copies: 1,
  },
  {
    id: 'COMP_IDRA_REPENTINA',
    kind: 'COMPANION',
    expansion: 'BASE',
    name: 'Idra Repentina',
    description: 'Durante il tuo turno puoi spendere fino a 5 Punti Azione invece di 4.',
    copies: 1,
  },
  {
    id: 'COMP_POLPO_OCCULTO',
    kind: 'COMPANION',
    expansion: 'BASE',
    name: 'Polpo Occulto',
    description:
      'Ogni volta che usi Proteggere, puoi infliggere 1 DANNO a una tessera esagono adiacente.',
    copies: 1,
  },
  {
    id: 'COMP_PANDA_PROTETTIVO',
    kind: 'COMPANION',
    expansion: 'BASE',
    name: 'Panda Protettivo',
    description:
      'Ogni volta che un avversario ti infligge più di 1 DANNO con un Incantesimo di Attacco, riduci quei DANNI di 1.',
    copies: 1,
  },
  {
    id: 'COMP_CORVO_CURATIVO',
    kind: 'COMPANION',
    expansion: 'BASE',
    name: 'Corvo Curativo',
    description:
      'Ogni volta che Lanci un Incantesimo di Conversione, puoi spendere 1 Sfera per recuperare 1 PS.',
    copies: 1,
  },
  {
    id: 'COMP_RICCIO_SPINOSO',
    kind: 'COMPANION',
    expansion: 'BASE',
    name: 'Riccio Spinoso',
    description:
      'Ogni volta che un avversario ti infligge più di 1 DANNO con un Incantesimo di Attacco, infliggi 1 DANNO a quell\'avversario.',
    copies: 1,
  },
  {
    id: 'COMP_TOPO_SAETTA',
    kind: 'COMPANION',
    expansion: 'BASE',
    name: 'Topo Saetta',
    description: 'Ogni volta che Viaggi, puoi muoverti fino a 2 tessere esagono invece di 1.',
    copies: 1,
  },
  {
    id: 'COMP_MOSTRO_PALUDE',
    kind: 'COMPANION',
    expansion: 'BASE',
    name: 'Mostro della Palude',
    description:
      'Ogni volta che usi Proteggere, puoi rimuovere qualsiasi numero di Cristalli Maledetti dalla tua Riserva invece di 1.',
    copies: 1,
  },

  // --- ICE STORM (+4) ---
  {
    id: 'COMP_SCIMMIA_MASCHERATA',
    kind: 'COMPANION',
    expansion: 'ICE_STORM',
    name: 'Scimmia Mascherata',
    description:
      'Ogni volta che Viaggi, rimuovi automaticamente 1 Cristallo Maledetto dalla tua Riserva.',
    copies: 1,
  },
  {
    id: 'COMP_GRANCHIO_SPECCHIO',
    kind: 'COMPANION',
    expansion: 'ICE_STORM',
    name: 'Granchio Specchio',
    description:
      'Ogni volta che un avversario prova a Congelarti o Stordirti, rifletti quell\'effetto su quell\'avversario!',
    copies: 1,
  },
  {
    id: 'COMP_GUARITORE_ABISSALE',
    kind: 'COMPANION',
    expansion: 'ICE_STORM',
    name: 'Guaritore Abissale',
    description: 'Ogni volta che usi la stessa Azione 3 volte in un singolo turno, recupera +2 PS.',
    copies: 1,
  },
  {
    id: 'COMP_ALCHIMISTA_SQUAMATO',
    kind: 'COMPANION',
    expansion: 'ICE_STORM',
    name: 'Alchimista Squamato',
    description: 'Ogni volta che Raccogli una Carta Risorsa, recupera +2 PS.',
    copies: 1,
  },

  // --- MOLTEN ROCK (+4) ---
  {
    id: 'COMP_TORO_CARBONIZZATO',
    kind: 'COMPANION',
    expansion: 'MOLTEN_ROCK',
    name: 'Toro Carbonizzato',
    description:
      'Ogni volta che un avversario Brucia una tessera esagono, infliggi 1 DANNO a quell\'avversario.',
    copies: 1,
  },
  {
    id: 'COMP_RAPTOR_BRACE',
    kind: 'COMPANION',
    expansion: 'MOLTEN_ROCK',
    name: 'Raptor Brace',
    description:
      'All\'inizio del tuo turno, Brucia una tessera adiacente con avversari (o rimuovi una Bruciatura adiacente).',
    copies: 1,
  },
  {
    id: 'COMP_FURETTO_PREDATORE',
    kind: 'COMPANION',
    expansion: 'MOLTEN_ROCK',
    name: 'Furetto Predatore',
    description: 'Ogni volta che Viaggi su una tessera Bruciata, recupera +1 PS.',
    copies: 1,
  },
  {
    id: 'COMP_CRICETO_RACCOLTO',
    kind: 'COMPANION',
    expansion: 'MOLTEN_ROCK',
    name: 'Criceto del Raccolto',
    description: 'Ogni volta che termini il turno Fortificato, recupera +1 PS.',
    copies: 1,
  },
];

export const COUNTERSPELL_CARDS: readonly CounterspellCardDef[] = [
  // --- BASE GAME (10) ---
  {
    id: 'CTR_API_OVUNQUE',
    kind: 'COUNTERSPELL',
    expansion: 'BASE',
    name: 'Api Ovunque',
    description:
      'Rivela quando un avversario ti infligge DANNI con un Incantesimo di Attacco -> Infliggi 3 DANNI a quell\'avversario.',
    copies: 2,
    trigger: 'ON_DAMAGE',
  },
  {
    id: 'CTR_SCUDO_APPUNTITO',
    kind: 'COUNTERSPELL',
    expansion: 'BASE',
    name: 'Scudo Appuntito',
    description:
      'Rivela quando un avversario ti infligge DANNI con un Incantesimo di Attacco -> Riduci quei DANNI di 2.',
    copies: 4,
    trigger: 'ON_DAMAGE',
  },
  {
    id: 'CTR_FUGA',
    kind: 'COUNTERSPELL',
    expansion: 'BASE',
    name: 'Fuga!',
    description:
      'Rivela quando un avversario ti infligge DANNI con un Incantesimo di Attacco -> Viaggia su una tessera esagono adiacente (subisci comunque i DANNI).',
    copies: 3,
    trigger: 'ON_DAMAGE',
  },
  {
    id: 'CTR_CUPOLA_PROTETTIVA',
    kind: 'COUNTERSPELL',
    expansion: 'BASE',
    name: 'Cupola Protettiva',
    description:
      'Rivela quando un avversario ti infligge DANNI con un Incantesimo di Attacco -> Riduci quei DANNI a 0.',
    copies: 1,
    trigger: 'ON_DAMAGE',
  },

  // --- ICE STORM (+4) ---
  {
    id: 'CTR_PUGNI_GELIDI',
    kind: 'COUNTERSPELL',
    expansion: 'ICE_STORM',
    name: 'Pugni Gelidi',
    description:
      'Rivela quando un avversario ti colpisce con un Incantesimo di Attacco -> Congela quell\'avversario.',
    copies: 1,
    trigger: 'ON_DAMAGE',
  },
  {
    id: 'CTR_FURTO_CONOSCENZA',
    kind: 'COUNTERSPELL',
    expansion: 'ICE_STORM',
    name: 'Furto di Conoscenza',
    description:
      'Rivela quando un avversario ti colpisce con un Incantesimo di Attacco -> Riduci quei DANNI di 1 e ottieni +1 Energia Ombra.',
    copies: 1,
    trigger: 'ON_DAMAGE',
  },
  {
    id: 'CTR_VIBRAZIONI_POSITIVE',
    kind: 'COUNTERSPELL',
    expansion: 'ICE_STORM',
    name: 'Vibrazioni Positive',
    description:
      'Rivela quando un avversario ti colpisce con un Incantesimo di Attacco -> Recupera +2 PS.',
    copies: 1,
    trigger: 'ON_DAMAGE',
  },
  {
    id: 'CTR_ONDE_FOLGORANTI',
    kind: 'COUNTERSPELL',
    expansion: 'ICE_STORM',
    name: 'Onde Folgoranti',
    description:
      'Rivela quando un avversario ti colpisce con un Incantesimo di Attacco -> Stordisci quell\'avversario.',
    copies: 1,
    trigger: 'ON_DAMAGE',
  },

  // --- MOLTEN ROCK (+4) ---
  {
    id: 'CTR_VARCO_ARCANO',
    kind: 'COUNTERSPELL',
    expansion: 'MOLTEN_ROCK',
    name: 'Varco Arcano',
    description:
      'Rivela quando un avversario ti colpisce con un Incantesimo di Attacco -> Brucia la tessera dell\'attaccante.',
    copies: 1,
    trigger: 'ON_DAMAGE',
  },
  {
    id: 'CTR_SCUDO_TERMICO',
    kind: 'COUNTERSPELL',
    expansion: 'MOLTEN_ROCK',
    name: 'Scudo Termico',
    description:
      'Rivela quando un avversario ti colpisce con un Incantesimo di Attacco -> Fortificati (2 cariche).',
    copies: 1,
    trigger: 'ON_DAMAGE',
  },
  {
    id: 'CTR_FIAMMA_CURATIVA',
    kind: 'COUNTERSPELL',
    expansion: 'MOLTEN_ROCK',
    name: 'Fiamma Curativa',
    description:
      'Rivela quando un avversario ti colpisce con un Incantesimo di Attacco -> Rimuovi eventuale Bruciatura dalla tua tessera e recupera +2 PS.',
    copies: 1,
    trigger: 'ON_DAMAGE',
  },
  {
    id: 'CTR_SFASAMENTO',
    kind: 'COUNTERSPELL',
    expansion: 'MOLTEN_ROCK',
    name: 'Sfasamento',
    description:
      'Rivela quando un avversario ti colpisce con un Incantesimo di Attacco -> Riduci quei DANNI di 1, poi Fortificati.',
    copies: 1,
    trigger: 'ON_DAMAGE',
  },
];

export const MAIN_DECK_CARDS: readonly MainDeckCardDef[] = [
  ...RESOURCE_CARDS,
  ...ATTACK_SPELLS,
  ...CONVERSION_SPELLS,
];

export const ALL_CARDS: readonly CardDef[] = [
  ...MAIN_DECK_CARDS,
  ...COMPANION_CARDS,
  ...COUNTERSPELL_CARDS,
];

export function filterCardsByExpansions<T extends CardDef>(
  cards: readonly T[],
  enabledExpansions: readonly ExpansionId[] = [],
): readonly T[] {
  return cards.filter(
    (c) => c.expansion === 'BASE' || enabledExpansions.includes(c.expansion),
  );
}

export const CARD_BY_ID: Readonly<Record<string, CardDef>> = ALL_CARDS.reduce(
  (acc, card) => {
    acc[card.id] = card;
    return acc;
  },
  {} as Record<string, CardDef>,
);

export const COMPANION_BY_ID: Readonly<Record<CompanionId, CompanionCardDef>> =
  COMPANION_CARDS.reduce(
    (acc, card) => {
      acc[card.id] = card;
      return acc;
    },
    {} as Record<CompanionId, CompanionCardDef>,
  );

export const COUNTERSPELL_BY_ID: Readonly<Record<CounterspellId, CounterspellCardDef>> =
  COUNTERSPELL_CARDS.reduce(
    (acc, card) => {
      acc[card.id] = card;
      return acc;
    },
    {} as Record<CounterspellId, CounterspellCardDef>,
  );

export function getCardDef(cardId: string): CardDef {
  const def = CARD_BY_ID[cardId];
  if (!def) {
    throw new Error(`Unknown cardId: ${cardId}`);
  }
  return def;
}

export function isSpellCardDef(
  def: CardDef,
): def is AttackSpellCardDef | ConversionSpellCardDef {
  return def.kind === 'ATTACK_SPELL' || def.kind === 'CONVERSION_SPELL';
}

export function buildDeckInstances(
  defs: readonly CardDef[],
  prefix: string,
): CardInstance[] {
  const instances: CardInstance[] = [];
  let seq = 1;
  for (const def of defs) {
    for (let i = 0; i < def.copies; i++) {
      instances.push({
        instanceId: `${prefix}-${seq++}`,
        cardId: def.id,
      });
    }
  }
  return instances;
}

export const COUNTERSPELL_COLLECT_COST = {
  ANY_GEM: 1,
  ANY_ORB: 1,
} as const;

export type CardDeckGroup = 'MAIN' | 'COMPANION' | 'COUNTERSPELL';

export type CardSetId = ContentExpansion;

export interface CardCatalogEntry {
  readonly card: CardDef;
  readonly deckGroup: CardDeckGroup;
  readonly setId: CardSetId;
  readonly copies: number;
}

export interface CardCatalogSummary {
  readonly entries: readonly CardCatalogEntry[];
  readonly uniqueCount: number;
  readonly totalCards: number;
  readonly mainDeckTotal: number;
  readonly companionDeckTotal: number;
  readonly counterspellDeckTotal: number;
  readonly sets: readonly CardSetId[];
}

export interface ExpansionMetadata {
  readonly id: ExpansionId;
  readonly name: string;
  readonly tagline: string;
  readonly extraPlayers: number;
  readonly extraHexes: number;
  readonly extraCharacters: number;
  readonly extraMainCards: number;
  readonly extraCompanions: number;
  readonly extraCounterspells: number;
  readonly totalExtraCards: number;
  readonly accentColor: string;
}

export const EXPANSION_METADATA: readonly ExpansionMetadata[] = [
  {
    id: 'ICE_STORM',
    name: 'Tempesta di Ghiaccio',
    tagline:
      'Introduce Congelamento e Stordimento, 2 nuovi Evocatori (Frost e Talon), 2 nuove tessere esagono e 32 nuove carte.',
    extraPlayers: 2,
    extraHexes: 2,
    extraCharacters: 2,
    extraMainCards: 24,
    extraCompanions: 4,
    extraCounterspells: 4,
    totalExtraCards: 32,
    accentColor: '#38bdf8',
  },
  {
    id: 'MOLTEN_ROCK',
    name: 'Roccia Fusa',
    tagline:
      'Introduce Bruciatura delle tessere e Fortificazione difensiva, 2 nuovi Evocatori (Ashe e Dread), 2 nuove tessere esagono e 32 nuove carte.',
    extraPlayers: 2,
    extraHexes: 2,
    extraCharacters: 2,
    extraMainCards: 24,
    extraCompanions: 4,
    extraCounterspells: 4,
    totalExtraCards: 32,
    accentColor: '#fb7185',
  },
];

export function buildCardCatalog(
  enabledExpansions: readonly ExpansionId[] = [],
): CardCatalogSummary {
  const mainCards = filterCardsByExpansions(MAIN_DECK_CARDS, enabledExpansions);
  const compCards = filterCardsByExpansions(COMPANION_CARDS, enabledExpansions);
  const ctrCards = filterCardsByExpansions(COUNTERSPELL_CARDS, enabledExpansions);

  const entries: CardCatalogEntry[] = [
    ...filterCardsByExpansions(ATTACK_SPELLS, enabledExpansions).map(
      (card): CardCatalogEntry => ({
        card,
        deckGroup: 'MAIN',
        setId: card.expansion,
        copies: card.copies,
      }),
    ),
    ...filterCardsByExpansions(CONVERSION_SPELLS, enabledExpansions).map(
      (card): CardCatalogEntry => ({
        card,
        deckGroup: 'MAIN',
        setId: card.expansion,
        copies: card.copies,
      }),
    ),
    ...filterCardsByExpansions(RESOURCE_CARDS, enabledExpansions).map(
      (card): CardCatalogEntry => ({
        card,
        deckGroup: 'MAIN',
        setId: card.expansion,
        copies: card.copies,
      }),
    ),
    ...compCards.map(
      (card): CardCatalogEntry => ({
        card,
        deckGroup: 'COMPANION',
        setId: card.expansion,
        copies: card.copies,
      }),
    ),
    ...ctrCards.map(
      (card): CardCatalogEntry => ({
        card,
        deckGroup: 'COUNTERSPELL',
        setId: card.expansion,
        copies: card.copies,
      }),
    ),
  ];

  const mainDeckTotal = mainCards.reduce((s, c) => s + c.copies, 0);
  const companionDeckTotal = compCards.reduce((s, c) => s + c.copies, 0);
  const counterspellDeckTotal = ctrCards.reduce((s, c) => s + c.copies, 0);
  const sets: CardSetId[] = ['BASE', ...enabledExpansions];

  return {
    entries,
    uniqueCount: entries.length,
    totalCards: mainDeckTotal + companionDeckTotal + counterspellDeckTotal,
    mainDeckTotal,
    companionDeckTotal,
    counterspellDeckTotal,
    sets,
  };
}

const BASE_CARD_CATALOG: CardCatalogSummary = buildCardCatalog([]);
const ALL_CARD_CATALOG: CardCatalogSummary = buildCardCatalog([
  'ICE_STORM',
  'MOLTEN_ROCK',
]);

/** Returns the read-only Base Game card catalog (72 cards). */
export function getAllBaseCardCatalog(): CardCatalogSummary {
  return BASE_CARD_CATALOG;
}

/** Returns the complete read-only catalog across Base + all Expansions (136 cards). */
export function getFullCardCatalog(): CardCatalogSummary {
  return ALL_CARD_CATALOG;
}
