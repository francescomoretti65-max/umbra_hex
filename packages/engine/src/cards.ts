import type {
  AttackSpellCardDef,
  CardDef,
  CardInstance,
  CompanionCardDef,
  CompanionId,
  ConversionSpellCardDef,
  CounterspellCardDef,
  CounterspellId,
  MainDeckCardDef,
  ResourceCardDef,
} from './types.js';

export const RESOURCE_CARDS: readonly ResourceCardDef[] = [
  {
    id: 'RES_RED_GEM',
    kind: 'RESOURCE',
    name: 'Gemma Rossa',
    description: 'Muovi questa carta nella pila degli scarti per aggiungere 1 Gemma Rossa alla tua Riserva.',
    copies: 3,
    resourceGrant: 'RED_GEM',
  },
  {
    id: 'RES_BLUE_GEM',
    kind: 'RESOURCE',
    name: 'Gemma Blu',
    description: 'Muovi questa carta nella pila degli scarti per aggiungere 1 Gemma Blu alla tua Riserva.',
    copies: 3,
    resourceGrant: 'BLUE_GEM',
  },
  {
    id: 'RES_RED_ORB',
    kind: 'RESOURCE',
    name: 'Sfera Rossa',
    description: 'Muovi questa carta nella pila degli scarti per aggiungere 1 Sfera Rossa alla tua Riserva.',
    copies: 2,
    resourceGrant: 'RED_ORB',
  },
  {
    id: 'RES_BLUE_ORB',
    kind: 'RESOURCE',
    name: 'Sfera Blu',
    description: 'Muovi questa carta nella pila degli scarti per aggiungere 1 Sfera Blu alla tua Riserva.',
    copies: 2,
    resourceGrant: 'BLUE_ORB',
  },
  {
    id: 'RES_SHADOW_FRAGMENT',
    kind: 'RESOURCE',
    name: 'Frammento Ombra',
    description: 'Muovi questa carta nella pila degli scarti per aggiungere 1 Frammento Ombra alla tua Riserva.',
    copies: 2,
    resourceGrant: 'SHADOW_FRAGMENT',
  },
];

export const ATTACK_SPELLS: readonly AttackSpellCardDef[] = [
  // Level 1 Attack Spells
  {
    id: 'ATK_FRONDE_FATALI',
    kind: 'ATTACK_SPELL',
    level: 1,
    name: 'Fronde Fatali',
    description: 'Infliggi 2 DANNI a un avversario sulla tua tessera esagono attuale.',
    copies: 3,
    collectCost: { ANY_ORB: 2 },
    range: 'R0',
    targetMode: 'SINGLE_OPPONENT',
    tiers: [{ cost: {}, damage: 2 }],
  },
  {
    id: 'ATK_MANO_PESANTE',
    kind: 'ATTACK_SPELL',
    level: 1,
    name: 'Mano Pesante',
    description: 'Spendi 1 o 2 Gemme Rosse per infliggere 2/4 DANNI a un avversario entro gittata.',
    copies: 3,
    collectCost: { RED_ORB: 1, ANY_GEM: 1 },
    range: 'R0_1',
    targetMode: 'SINGLE_OPPONENT',
    tiers: [
      { cost: { RED_GEM: 1 }, damage: 2 },
      { cost: { RED_GEM: 2 }, damage: 4 },
    ],
  },
  {
    id: 'ATK_FRENESIA_FAMELICA',
    kind: 'ATTACK_SPELL',
    level: 1,
    name: 'Frenesia Famelica',
    description: 'Spendi 1 o 2 Gemme Blu per infliggere 2/4 DANNI a un avversario entro gittata.',
    copies: 3,
    collectCost: { BLUE_ORB: 1, ANY_GEM: 1 },
    range: 'R0_1',
    targetMode: 'SINGLE_OPPONENT',
    tiers: [
      { cost: { BLUE_GEM: 1 }, damage: 2 },
      { cost: { BLUE_GEM: 2 }, damage: 4 },
    ],
  },
  {
    id: 'ATK_SCHIAFFO_SPETTRALE',
    kind: 'ATTACK_SPELL',
    level: 1,
    name: 'Schiaffo Spettrale',
    description: 'Spendi 1 Gemma Rossa e 1 Gemma Blu per infliggere 3 DANNI a una tessera esagono entro gittata.',
    copies: 3,
    collectCost: { BLUE_ORB: 1, ANY_GEM: 1 },
    range: 'R1',
    targetMode: 'HEX_TILE',
    tiers: [{ cost: { RED_GEM: 1, BLUE_GEM: 1 }, damage: 3 }],
  },
  {
    id: 'ATK_INSETTO_FULMINE',
    kind: 'ATTACK_SPELL',
    level: 1,
    name: 'Insetto Fulmine',
    description:
      'Spendi 1 Gemma qualsiasi per infliggere 2 DANNI a un avversario entro gittata. Infliggi 0 DANNI se quell\'avversario è nella sua Forma Ombra.',
    copies: 3,
    collectCost: { ANY_ORB: 1, ANY_GEM: 1 },
    range: 'R1_2',
    targetMode: 'SINGLE_OPPONENT',
    tiers: [{ cost: { ANY_GEM: 1 }, damage: 2 }],
    zeroDamageVsShadowForm: true,
  },

  // Level 2 Attack Spells
  {
    id: 'ATK_SPAZIO_PERSONALE',
    kind: 'ATTACK_SPELL',
    level: 2,
    name: 'Spazio Personale',
    description: 'Infliggi 4 DANNI a un avversario sulla tua tessera esagono attuale.',
    copies: 2,
    collectCost: { ANY_ORB: 2 },
    sacrificeSpellLevel: 1,
    range: 'R0',
    targetMode: 'SINGLE_OPPONENT',
    tiers: [{ cost: {}, damage: 4 }],
  },
  {
    id: 'ATK_BAGLIORE_DI_FENICE',
    kind: 'ATTACK_SPELL',
    level: 2,
    name: 'Bagliore di Fenice',
    description: 'Spendi fino a 3 Gemme Rosse per infliggere 3/5/6 DANNI a un avversario entro gittata.',
    copies: 2,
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
    id: 'ATK_ONDATA_ABISSALE',
    kind: 'ATTACK_SPELL',
    level: 2,
    name: 'Ondata Abissale',
    description: 'Spendi fino a 3 Gemme Blu per infliggere 3/5/6 DANNI a una tessera esagono entro gittata.',
    copies: 2,
    collectCost: { ANY_ORB: 1, BLUE_GEM: 1 },
    sacrificeSpellLevel: 1,
    range: 'R1',
    targetMode: 'HEX_TILE',
    tiers: [
      { cost: { BLUE_GEM: 1 }, damage: 3 },
      { cost: { BLUE_GEM: 2 }, damage: 5 },
      { cost: { BLUE_GEM: 3 }, damage: 6 },
    ],
  },

  // Level 3 Attack Spells
  {
    id: 'ATK_ASSALTO_INFERNALE',
    kind: 'ATTACK_SPELL',
    level: 3,
    name: 'Assalto Infernale',
    description: 'Spendi 2 Gemme Rosse per infliggere 8 DANNI a un avversario entro gittata.',
    copies: 2,
    collectCost: { SHADOW_FRAGMENT: 1, RED_ORB: 1 },
    sacrificeSpellLevel: 2,
    range: 'R0_2',
    targetMode: 'SINGLE_OPPONENT',
    tiers: [{ cost: { RED_GEM: 2 }, damage: 8 }],
  },
  {
    id: 'ATK_TEMPESTA_DOMBRA',
    kind: 'ATTACK_SPELL',
    level: 3,
    name: 'Tempesta d\'Ombra',
    description: 'Spendi 2 Gemme Blu per infliggere 6 DANNI a una tessera esagono entro gittata.',
    copies: 2,
    collectCost: { SHADOW_FRAGMENT: 1, BLUE_ORB: 1 },
    sacrificeSpellLevel: 2,
    range: 'R0_2',
    targetMode: 'HEX_TILE',
    tiers: [{ cost: { BLUE_GEM: 2 }, damage: 6 }],
  },
];

export const CONVERSION_SPELLS: readonly ConversionSpellCardDef[] = [
  {
    id: 'CONV_MALEDIZIONE_DEL_VUOTO',
    kind: 'CONVERSION_SPELL',
    level: 1,
    name: 'Maledizione del Vuoto',
    description: 'Converti 1 Cristallo Maledetto nella tua Riserva in 1 Gemma Rossa o Blu.',
    copies: 3,
    collectCost: { SHADOW_FRAGMENT: 1, ANY_GEM: 1 },
    conversionKind: 'CURSED_TO_GEM',
  },
  {
    id: 'CONV_METAMORFOSI',
    kind: 'CONVERSION_SPELL',
    level: 1,
    name: 'Metamorfosi',
    description: 'Converti 1 Sfera Blu nella tua Riserva in 1 Sfera Rossa, oppure 1 Sfera Rossa in 1 Sfera Blu.',
    copies: 3,
    collectCost: { ANY_ORB: 2 },
    conversionKind: 'ORB_SWAP',
  },
  {
    id: 'CONV_SINTESI_ZAFFIRO',
    kind: 'CONVERSION_SPELL',
    level: 1,
    name: 'Sintesi Zaffiro',
    description: 'Converti 1 Sfera Blu nella tua Riserva in 1 Gemma Blu, oppure 1 Gemma Blu in 1 Sfera Blu.',
    copies: 3,
    collectCost: { ANY_ORB: 1, BLUE_GEM: 1 },
    conversionKind: 'BLUE_ORB_GEM_SWAP',
  },
  {
    id: 'CONV_SINTESI_RUBINO',
    kind: 'CONVERSION_SPELL',
    level: 1,
    name: 'Sintesi Rubino',
    description: 'Converti 1 Sfera Rossa nella tua Riserva in 1 Gemma Rossa, oppure 1 Gemma Rossa in 1 Sfera Rossa.',
    copies: 3,
    collectCost: { ANY_ORB: 1, RED_GEM: 1 },
    conversionKind: 'RED_ORB_GEM_SWAP',
  },
  {
    id: 'CONV_DUPLICAZIONE_DELLA_GEMMA',
    kind: 'CONVERSION_SPELL',
    level: 2,
    name: 'Duplicazione della Gemma',
    description: 'Converti 1 Gemma nella tua Riserva in 2 Gemme dello stesso colore.',
    copies: 2,
    collectCost: { ANY_GEM: 1 },
    sacrificeSpellLevel: 1,
    conversionKind: 'DUPLICATE_GEM',
  },
];

export const COMPANION_CARDS: readonly CompanionCardDef[] = [
  {
    id: 'COMP_TOPO_SAETTA',
    kind: 'COMPANION',
    name: 'Topo Saetta',
    description: 'Ogni volta che Viaggi, puoi muoverti fino a 2 tessere esagono invece di 1.',
    copies: 1,
  },
  {
    id: 'COMP_CERVO_FOLGORANTE',
    kind: 'COMPANION',
    name: 'Cervo Folgorante',
    description:
      'Ogni volta che Lanci un Incantesimo di Attacco, puoi spendere 1 Gemma qualsiasi per infliggere 2 DANNI bonus a un avversario su una tessera esagono adiacente.',
    copies: 1,
  },
  {
    id: 'COMP_IDRA_REPENTINA',
    kind: 'COMPANION',
    name: 'Idra Repentina',
    description: 'Una volta per turno durante la Fase 2, spendi 1 Sfera qualsiasi per ottenere +1 PA.',
    copies: 1,
  },
  {
    id: 'COMP_GUFO_DOMBRA',
    kind: 'COMPANION',
    name: 'Gufo d\'Ombra',
    description: 'All\'inizio del turno, ottieni 1 Ripetizione gratuita su 1 dado non Maledetto.',
    copies: 1,
  },
  {
    id: 'COMP_TARTARUGA_DI_FERRO',
    kind: 'COMPANION',
    name: 'Tartaruga di Ferro',
    description: 'Riduci di 1 i DANNI subiti dai Cristalli Maledetti alla fine del tuo turno.',
    copies: 1,
  },
  {
    id: 'COMP_VOLPE_ARDENTE',
    kind: 'COMPANION',
    name: 'Volpe Ardente',
    description: 'I tuoi Incantesimi di Attacco che spendono Gemme Rosse infliggono +1 DANNO bonus.',
    copies: 1,
  },
  {
    id: 'COMP_LONTRA_GLACIALE',
    kind: 'COMPANION',
    name: 'Lontra Glaciale',
    description: 'I tuoi Incantesimi di Attacco che spendono Gemme Blu infliggono +1 DANNO bonus.',
    copies: 1,
  },
  {
    id: 'COMP_FALENA_DEL_VUOTO',
    kind: 'COMPANION',
    name: 'Falena del Vuoto',
    description: 'Una volta per turno, trasforma 1 Sfera nella tua Riserva in una Gemma dello stesso colore.',
    copies: 1,
  },
];

export const COUNTERSPELL_CARDS: readonly CounterspellCardDef[] = [
  {
    id: 'CTR_CUPOLA_PROTETTIVA',
    kind: 'COUNTERSPELL',
    name: 'Cupola Protettiva',
    description: 'Innesco: Subisci DANNI da un Incantesimo di Attacco -> Riduci i DANNI di 2.',
    copies: 3,
    trigger: 'ON_DAMAGE',
  },
  {
    id: 'CTR_SCUDO_RIFLETTENTE',
    kind: 'COUNTERSPELL',
    name: 'Scudo Riflettente',
    description:
      'Innesco: Subisci DANNI da un Incantesimo di Attacco -> Riduci i DANNI di 2 e infliggi 2 DANNI all\'attaccante.',
    copies: 2,
    trigger: 'ON_DAMAGE',
  },
  {
    id: 'CTR_PASSO_DOMBRA',
    kind: 'COUNTERSPELL',
    name: 'Passo d\'Ombra',
    description:
      'Innesco: Sei bersagliato da un Incantesimo di Attacco -> Muoviti subito su un esagono adiacente; se ora sei fuori gittata, l\'attacco infligge 0 DANNI.',
    copies: 3,
    trigger: 'ON_TARGETED',
  },
  {
    id: 'CTR_RISUCCHIO_ESAGONALE',
    kind: 'COUNTERSPELL',
    name: 'Risucchio Esagonale',
    description:
      'Innesco: Sei bersagliato da un Incantesimo di Attacco -> Ottieni +1 Energia Ombra e riduci i DANNI in arrivo di 1.',
    copies: 2,
    trigger: 'ON_TARGETED',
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
