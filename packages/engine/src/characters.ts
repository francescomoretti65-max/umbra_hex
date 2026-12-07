import type { CharacterId, ContentExpansion, ExpansionId, HexId } from './types.js';

export interface CharacterDef {
  readonly id: CharacterId;
  readonly expansion: ContentExpansion;
  readonly baseName: string;
  readonly shadowName: string;
  readonly homeHexId: HexId;
  readonly accentColor: string;
  readonly secondaryColor: string;
  readonly shadowAbilityCost: number;
  readonly shadowAbilityName: string;
  readonly shadowAbilityDescription: string;
  readonly requiresXAmount?: boolean;
  readonly requiresTargetHexR01?: boolean;
  readonly requiresTargetHexR1?: boolean;
}

export const CHARACTERS: readonly CharacterDef[] = [
  // --- BASE GAME (4 Characters) ---
  {
    id: 'FRILL',
    expansion: 'BASE',
    baseName: 'Frill Ninfeafoglia',
    shadowName: 'Frill il Rigeneratore',
    homeHexId: 'LAGUNA_BOLLA',
    accentColor: '#22d3ee',
    secondaryColor: '#0e7490',
    shadowAbilityCost: 5,
    shadowAbilityName: 'Rigenerazione Abissale',
    shadowAbilityDescription:
      'Spendi 5 Energia Ombra per guadagnare +5 PS (fino a un massimo di 18).',
  },
  {
    id: 'KIT',
    expansion: 'BASE',
    baseName: 'Kit Brezzalieve',
    shadowName: 'Kit il Turbolento',
    homeHexId: 'PICCHI_DAUTUNNO',
    accentColor: '#fb923c',
    secondaryColor: '#c2410c',
    shadowAbilityCost: 3,
    shadowAbilityName: 'Raffica Turbolenta',
    shadowAbilityDescription:
      'Spendi 3 Energia Ombra per infliggere 1 DANNO a ogni avversario (non può essere ridotto).',
  },
  {
    id: 'NUZZLE',
    expansion: 'BASE',
    baseName: 'Nuzzle Rovotorvo',
    shadowName: 'Nuzzle il Selvaggio',
    homeHexId: 'BOSCO_DEI_ROVI',
    accentColor: '#c084fc',
    secondaryColor: '#7e22ce',
    shadowAbilityCost: 4,
    shadowAbilityName: 'Furia dei Rovi',
    shadowAbilityDescription:
      'Spendi 4 Energia Ombra: scegli X (da 1 a 4), perdi X PS e infliggi X DANNI a ogni avversario.',
    requiresXAmount: true,
  },
  {
    id: 'HAZE',
    expansion: 'BASE',
    baseName: 'Haze Linguaverde',
    shadowName: 'Haze il Devastatore',
    homeHexId: 'CAVERNA_DI_CRISTALLO',
    accentColor: '#4ade80',
    secondaryColor: '#15803d',
    shadowAbilityCost: 5,
    shadowAbilityName: 'Esplosione Devastante',
    shadowAbilityDescription:
      'Spendi 5 Energia Ombra per infliggere 5 DANNI a una tessera esagono entro gittata R0-1 (colpisce tutti gli avversari su quella tessera).',
    requiresTargetHexR01: true,
  },

  // --- ICE STORM EXPANSION (+2 Characters) ---
  {
    id: 'FROST',
    expansion: 'ICE_STORM',
    baseName: 'Frost Zampapolare',
    shadowName: 'Frost lo Spietato',
    homeHexId: 'GHIACCIAIO_DESOLATO',
    accentColor: '#38bdf8',
    secondaryColor: '#0369a1',
    shadowAbilityCost: 4,
    shadowAbilityName: 'Presa Glaciale',
    shadowAbilityDescription:
      'Spendi 4 Energia Ombra per scegliere una tessera esagono adiacente e Congelare ogni avversario su di essa.',
    requiresTargetHexR1: true,
  },
  {
    id: 'TALON',
    expansion: 'ICE_STORM',
    baseName: 'Talon Piumalieve',
    shadowName: 'Talon Tempesta Oscura',
    homeHexId: 'TEMPIO_FLUTTUANTE',
    accentColor: '#a5b4fc',
    secondaryColor: '#4338ca',
    shadowAbilityCost: 4,
    shadowAbilityName: 'Onda d\'Urto',
    shadowAbilityDescription:
      'Spendi 4 Energia Ombra per Stordire ogni avversario sulla tua tessera esagono attuale.',
  },

  // --- MOLTEN ROCK EXPANSION (+2 Characters) ---
  {
    id: 'ASHE',
    expansion: 'MOLTEN_ROCK',
    baseName: 'Ashe Crestadifuoco',
    shadowName: 'Ashe l\'Inferno',
    homeHexId: 'PRATI_INFUOCATI',
    accentColor: '#fb7185',
    secondaryColor: '#be123c',
    shadowAbilityCost: 2,
    shadowAbilityName: 'Eruzione',
    shadowAbilityDescription:
      'Spendi 2 Energia Ombra per Bruciare una tessera esagono adiacente. Passiva (1×/partita): se scendi a 0 PS in Forma Ombra, spendi la tua Energia Ombra per risorgere con altrettanti PS.',
    requiresTargetHexR1: true,
  },
  {
    id: 'DREAD',
    expansion: 'MOLTEN_ROCK',
    baseName: 'Dread Guscioterra',
    shadowName: 'Dread il Corazzato',
    homeHexId: 'BAIA_DI_CIOTTOLI',
    accentColor: '#fbbf24',
    secondaryColor: '#b45309',
    shadowAbilityCost: 2,
    shadowAbilityName: 'Bastione',
    shadowAbilityDescription:
      'Spendi 2 Energia Ombra per Fortificarti (2 cariche). Passiva: se stai per subire DANNI letali in Forma Ombra, spendi Energia Ombra per ridurli.',
  },
];

export const CHARACTER_BY_ID: Readonly<Record<CharacterId, CharacterDef>> = CHARACTERS.reduce(
  (acc, ch) => {
    acc[ch.id] = ch;
    return acc;
  },
  {} as Record<CharacterId, CharacterDef>,
);

export function getAvailableCharacters(
  enabledExpansions: readonly ExpansionId[] = [],
): readonly CharacterDef[] {
  return CHARACTERS.filter(
    (c) => c.expansion === 'BASE' || enabledExpansions.includes(c.expansion),
  );
}

export function getMaxPlayersForExpansions(
  enabledExpansions: readonly ExpansionId[] = [],
): number {
  const unique = new Set(enabledExpansions);
  return 4 + unique.size * 2;
}

export const BASE_FORM_SHADOW_CAP = 3;
export const SHADOW_FORM_SHADOW_CAP = 5;
export const MAX_HP = 18;
export const MAX_SPELLBOOK_SIZE = 5;
export const BASE_ACTION_POINTS = 4;
