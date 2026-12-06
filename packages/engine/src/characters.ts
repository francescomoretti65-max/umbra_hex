import type { CharacterId, HexId } from './types.js';

export interface CharacterDef {
  readonly id: CharacterId;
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
}

export const CHARACTERS: readonly CharacterDef[] = [
  {
    id: 'FRILL',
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
];

export const CHARACTER_BY_ID: Readonly<Record<CharacterId, CharacterDef>> = CHARACTERS.reduce(
  (acc, ch) => {
    acc[ch.id] = ch;
    return acc;
  },
  {} as Record<CharacterId, CharacterDef>,
);

export const BASE_FORM_SHADOW_CAP = 3;
export const SHADOW_FORM_SHADOW_CAP = 5;
export const MAX_HP = 18;
export const MAX_SPELLBOOK_SIZE = 5;
export const BASE_ACTION_POINTS = 4;
