export type HexId =
  | 'RUNA_ANTICA'
  | 'DESERTO_POLVEROSO'
  | 'VULCANO_SOTTERRANEO'
  | 'LAGUNA_BOLLA'
  | 'PICCHI_DAUTUNNO'
  | 'BOSCO_DEI_ROVI'
  | 'CAVERNA_DI_CRISTALLO';

export interface HexCoord {
  readonly q: number;
  readonly r: number;
}

export type RangePattern = 'R0' | 'R0_1' | 'R1' | 'R0_2' | 'R1_2';

export type CharacterId = 'FRILL' | 'KIT' | 'NUZZLE' | 'HAZE';

export type CharacterForm = 'BASE' | 'SHADOW';

export type DieColor = 'RED' | 'BLUE' | 'PURPLE';

export type ResourceType =
  | 'RED_GEM'
  | 'BLUE_GEM'
  | 'PURPLE_GEM'
  | 'RED_ORB'
  | 'BLUE_ORB'
  | 'PURPLE_ORB'
  | 'SHADOW_FRAGMENT'
  | 'CURSED_CRYSTAL';

export type CostResourceKind =
  | 'RED_GEM'
  | 'BLUE_GEM'
  | 'ANY_GEM'
  | 'RED_ORB'
  | 'BLUE_ORB'
  | 'ANY_ORB'
  | 'SHADOW_FRAGMENT';

export type ResourceCost = Partial<Record<CostResourceKind, number>>;

export interface PoolItem {
  readonly id: string;
  readonly source: 'DIE' | 'TOKEN';
  readonly dieColor?: DieColor;
  readonly resource: ResourceType;
}

export type CardKind =
  | 'RESOURCE'
  | 'ATTACK_SPELL'
  | 'CONVERSION_SPELL'
  | 'COMPANION'
  | 'COUNTERSPELL';

export type SpellLevel = 1 | 2 | 3;

export type TargetMode = 'SINGLE_OPPONENT' | 'HEX_TILE';

export interface VariableDamageTier {
  readonly cost: ResourceCost;
  readonly damage: number;
}

export type ConversionKind =
  | 'CURSED_TO_GEM'
  | 'ORB_SWAP'
  | 'BLUE_ORB_GEM_SWAP'
  | 'RED_ORB_GEM_SWAP'
  | 'DUPLICATE_GEM';

export type CounterspellTrigger = 'ON_DAMAGE' | 'ON_TARGETED';

export interface BaseCardDef {
  readonly id: string;
  readonly kind: CardKind;
  readonly name: string;
  readonly description: string;
  readonly copies: number;
}

export interface ResourceCardDef extends BaseCardDef {
  readonly kind: 'RESOURCE';
  readonly resourceGrant: Exclude<ResourceType, 'CURSED_CRYSTAL' | 'PURPLE_GEM' | 'PURPLE_ORB'>;
}

export interface AttackSpellCardDef extends BaseCardDef {
  readonly kind: 'ATTACK_SPELL';
  readonly level: SpellLevel;
  readonly collectCost: ResourceCost;
  readonly sacrificeSpellLevel?: 1 | 2;
  readonly range: RangePattern;
  readonly targetMode: TargetMode;
  /** Variable or single cast tier. Index 0 is the lowest valid spend tier. */
  readonly tiers: readonly VariableDamageTier[];
  readonly zeroDamageVsShadowForm?: boolean;
}

export interface ConversionSpellCardDef extends BaseCardDef {
  readonly kind: 'CONVERSION_SPELL';
  readonly level: 1 | 2;
  readonly collectCost: ResourceCost;
  readonly sacrificeSpellLevel?: 1;
  readonly conversionKind: ConversionKind;
}

export type CompanionId =
  | 'COMP_TOPO_SAETTA'
  | 'COMP_CERVO_FOLGORANTE'
  | 'COMP_IDRA_REPENTINA'
  | 'COMP_GUFO_DOMBRA'
  | 'COMP_TARTARUGA_DI_FERRO'
  | 'COMP_VOLPE_ARDENTE'
  | 'COMP_LONTRA_GLACIALE'
  | 'COMP_FALENA_DEL_VUOTO';

export interface CompanionCardDef extends BaseCardDef {
  readonly id: CompanionId;
  readonly kind: 'COMPANION';
}

export type CounterspellId =
  | 'CTR_CUPOLA_PROTETTIVA'
  | 'CTR_SCUDO_RIFLETTENTE'
  | 'CTR_PASSO_DOMBRA'
  | 'CTR_RISUCCHIO_ESAGONALE';

export interface CounterspellCardDef extends BaseCardDef {
  readonly id: CounterspellId;
  readonly kind: 'COUNTERSPELL';
  readonly trigger: CounterspellTrigger;
}

export type MainDeckCardDef =
  | ResourceCardDef
  | AttackSpellCardDef
  | ConversionSpellCardDef;

export type CardDef = MainDeckCardDef | CompanionCardDef | CounterspellCardDef;

export interface CardInstance {
  readonly instanceId: string;
  readonly cardId: string;
}

export type ProjectedSpellBookCard =
  | {
      readonly hidden: false;
      readonly instanceId: string;
      readonly cardId: string;
    }
  | {
      readonly hidden: true;
      readonly instanceId: string;
    };

export interface PlayerState {
  readonly id: string;
  readonly name: string;
  readonly isBot: boolean;
  readonly characterId: CharacterId;
  readonly hexId: HexId;
  readonly hp: number;
  readonly maxHp: number;
  readonly shadowEnergy: number;
  readonly form: CharacterForm;
  readonly eliminated: boolean;
  readonly spellBook: readonly CardInstance[];
  readonly companion: CardInstance | null;
}

export interface ProjectedPlayerState {
  readonly id: string;
  readonly name: string;
  readonly isBot: boolean;
  readonly characterId: CharacterId;
  readonly hexId: HexId;
  readonly hp: number;
  readonly maxHp: number;
  readonly shadowEnergy: number;
  readonly form: CharacterForm;
  readonly eliminated: boolean;
  readonly spellBook: readonly ProjectedSpellBookCard[];
  readonly companion: CardInstance | null;
}

export type GamePhase =
  | 'PHASE_2'
  | 'AWAITING_COUNTERSPELL'
  | 'AWAITING_CERVO_TRIGGER'
  | 'AWAITING_COMPANION_CHOICE'
  | 'GAME_OVER';

export interface CounterspellResponseRecord {
  readonly defenderId: string;
  readonly counterspellInstanceId: string | null;
  readonly counterspellCardId: CounterspellId | null;
  readonly destinationHexId?: HexId;
}

export interface PendingAttack {
  readonly attackerId: string;
  readonly spellInstanceId: string;
  readonly spellCardId: string;
  readonly targetMode: TargetMode;
  readonly targetPlayerId?: string;
  readonly targetHexId?: HexId;
  readonly baseDamage: number;
  readonly spentRedGem: boolean;
  readonly spentBlueGem: boolean;
  /** Affected defender IDs in clockwise order from next alive player after attacker. */
  readonly affectedDefenderIds: readonly string[];
  /** Queue of defenders who still need to respond (only those with eligible Counterspells). */
  readonly pendingResponderIds: readonly string[];
  readonly responses: readonly CounterspellResponseRecord[];
  /** Optional server-injected epoch ms deadline for UI countdown. */
  readonly expiresAt?: number;
}

export interface ProjectedPendingAttack {
  readonly attackerId: string;
  readonly spellCardId: string;
  readonly targetMode: TargetMode;
  readonly targetPlayerId?: string;
  readonly targetHexId?: HexId;
  readonly baseDamage: number;
  readonly currentResponderId: string | null;
  /** Populated ONLY when recipient === currentResponderId. */
  readonly eligibleCounterspellInstanceIds: readonly string[];
  readonly expiresAt?: number;
}

export interface PendingCervoTrigger {
  readonly attackerId: string;
  readonly eligibleTargetIds: readonly string[];
  readonly expiresAt?: number;
}

export interface PendingCompanionChoice {
  readonly playerId: string;
  readonly expiresAt?: number;
}

export interface TurnState {
  readonly turnNumber: number;
  readonly activePlayerId: string;
  readonly actionPoints: number;
  readonly resourcePool: readonly PoolItem[];
  readonly castCardInstanceIdsThisTurn: readonly string[];
  readonly gufoFreeRerollAvailable: boolean;
  readonly idraUsedThisTurn: boolean;
  readonly falenaUsedThisTurn: boolean;
  readonly nextTokenSeq: number;
}

export interface GameEvent {
  readonly seq: number;
  readonly turnNumber: number;
  readonly type:
    | 'GAME_STARTED'
    | 'TURN_STARTED'
    | 'DICE_ROLLED'
    | 'HEX_START_TRIGGER'
    | 'TRAVELED'
    | 'REROLLED'
    | 'PROTECTED'
    | 'MARKET_REFRESHED'
    | 'CARD_COLLECTED'
    | 'COUNTERSPELL_COLLECTED'
    | 'RESOURCE_CARD_USED'
    | 'CONVERSION_CAST'
    | 'ATTACK_DECLARED'
    | 'COUNTERSPELL_ACTIVATED'
    | 'COUNTERSPELL_PASSED'
    | 'DAMAGE_DEALT'
    | 'DAMAGE_PREVENTED'
    | 'HEALED'
    | 'SHADOW_ABILITY_USED'
    | 'COMPANION_ABILITY_USED'
    | 'SHADOW_ENERGY_GAINED'
    | 'SHADOW_FORM_TRANSFORMED'
    | 'COMPANION_SUMMONED'
    | 'CURSED_DAMAGE'
    | 'PLAYER_ELIMINATED'
    | 'DECK_RESHUFFLED'
    | 'GAME_OVER';
  readonly actorId?: string;
  readonly targetId?: string;
  readonly message: string;
}

export interface FullGameState {
  readonly seed: number;
  readonly rngState: number;
  readonly phase: GamePhase;
  readonly players: readonly PlayerState[];
  readonly turnOrder: readonly string[];
  readonly turn: TurnState;
  /** Face-up market cards keyed by outer HexId (all outer hexes except DESERTO_POLVEROSO). */
  readonly market: Partial<Record<HexId, CardInstance | null>>;
  readonly companionPortal: readonly CardInstance[];
  readonly mainDeck: readonly CardInstance[];
  readonly mainDiscard: readonly CardInstance[];
  readonly companionDeck: readonly CardInstance[];
  readonly counterspellDeck: readonly CardInstance[];
  readonly pendingAttack: PendingAttack | null;
  readonly pendingCervo: PendingCervoTrigger | null;
  readonly pendingCompanionChoice: PendingCompanionChoice | null;
  readonly winnerId: string | null;
  readonly events: readonly GameEvent[];
  readonly nextEventSeq: number;
}

export interface ClientGameState {
  readonly phase: GamePhase;
  readonly selfPlayerId: string | null;
  readonly players: readonly ProjectedPlayerState[];
  readonly turnOrder: readonly string[];
  readonly turn: TurnState;
  readonly market: Partial<Record<HexId, CardInstance | null>>;
  readonly companionPortal: readonly CardInstance[];
  readonly mainDeckCount: number;
  readonly mainDiscard: readonly CardInstance[];
  readonly companionDeckCount: number;
  readonly counterspellDeckCount: number;
  readonly pendingAttack: ProjectedPendingAttack | null;
  readonly pendingCervo: PendingCervoTrigger | null;
  readonly pendingCompanionChoice: PendingCompanionChoice | null;
  readonly winnerId: string | null;
  readonly events: readonly GameEvent[];
}

export type GameAction =
  | {
      readonly type: 'TRAVEL';
      readonly destinationHexId: HexId;
    }
  | {
      readonly type: 'REROLL';
      readonly poolItemIds: readonly string[];
    }
  | {
      readonly type: 'PROTECT';
      readonly poolItemId?: string;
    }
  | {
      readonly type: 'REFRESH';
    }
  | {
      readonly type: 'COLLECT';
      /** Required when collecting a Lv.2 or Lv.3 Spell. */
      readonly sacrificeSpellInstanceId?: string;
      /** Required when Spell Book is 5/5 and no spell is being sacrificed. */
      readonly discardInstanceId?: string;
      /** Optional explicit pool items to pay cost. */
      readonly paymentPoolItemIds?: readonly string[];
    }
  | {
      readonly type: 'CAST_ATTACK_SPELL';
      readonly spellInstanceId: string;
      readonly tierIndex?: number;
      readonly targetPlayerId?: string;
      readonly targetHexId?: HexId;
      readonly paymentPoolItemIds?: readonly string[];
    }
  | {
      readonly type: 'CAST_CONVERSION_SPELL';
      readonly spellInstanceId: string;
      readonly sourcePoolItemId: string;
      readonly targetResource?: 'RED_GEM' | 'BLUE_GEM';
    }
  | {
      readonly type: 'USE_RESOURCE_CARD';
      readonly cardInstanceId: string;
    }
  | {
      readonly type: 'USE_SHADOW_ABILITY';
      /** For Nuzzle il Selvaggio: 1..min(4, hp - 1). */
      readonly xAmount?: number;
      /** For Haze il Devastatore: hex within R0_1. */
      readonly targetHexId?: HexId;
    }
  | {
      readonly type: 'USE_COMPANION_ABILITY';
      readonly ability: 'IDRA_GAIN_AP' | 'GUFO_REROLL' | 'FALENA_CONVERT';
      readonly poolItemId: string;
    }
  | {
      readonly type: 'END_PHASE_2';
    }
  | {
      readonly type: 'RESPOND_COUNTERSPELL';
      /** Null to pass. */
      readonly counterspellInstanceId: string | null;
      /** Required when activating CTR_PASSO_DOMBRA. */
      readonly destinationHexId?: HexId;
    }
  | {
      readonly type: 'RESOLVE_CERVO_TRIGGER';
      readonly activate: boolean;
      readonly targetPlayerId?: string;
      readonly paymentPoolItemId?: string;
    }
  | {
      readonly type: 'CHOOSE_COMPANION';
      readonly companionInstanceId: string;
    };

export type ActionErrorCode =
  | 'GAME_OVER'
  | 'INVALID_PLAYER'
  | 'PLAYER_ELIMINATED'
  | 'NOT_YOUR_TURN'
  | 'INVALID_PHASE'
  | 'INSUFFICIENT_AP'
  | 'INVALID_HEX'
  | 'OUT_OF_RANGE'
  | 'INVALID_POOL_ITEM'
  | 'CANNOT_REROLL_CURSED'
  | 'NO_CURSED_CRYSTAL'
  | 'CANNOT_REFRESH_HEX'
  | 'CANNOT_COLLECT_HEX'
  | 'NO_MARKET_CARD'
  | 'EMPTY_DECK'
  | 'INSUFFICIENT_RESOURCES'
  | 'INVALID_SACRIFICE'
  | 'SPELLBOOK_FULL'
  | 'CANNOT_DISCARD_COUNTERSPELL'
  | 'CARD_NOT_IN_SPELLBOOK'
  | 'ALREADY_CAST_THIS_TURN'
  | 'INVALID_SPELL_TIER'
  | 'INVALID_TARGET'
  | 'INVALID_CONVERSION'
  | 'SHADOW_FORM_REQUIRED'
  | 'SHADOW_ENERGY_NOT_FULL'
  | 'INVALID_SHADOW_PARAM'
  | 'COMPANION_NOT_OWNED'
  | 'COMPANION_ALREADY_USED'
  | 'INVALID_COUNTERSPELL'
  | 'INVALID_COMPANION_CHOICE';

export type ValidationResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly code: ActionErrorCode; readonly message: string };

export type ActionApplyResult =
  | {
      readonly ok: true;
      readonly state: FullGameState;
      readonly events: readonly GameEvent[];
    }
  | {
      readonly ok: false;
      readonly code: ActionErrorCode;
      readonly message: string;
    };

export interface PlayerSetupConfig {
  readonly id: string;
  readonly name: string;
  readonly characterId: CharacterId;
  readonly isBot?: boolean;
}

export interface GameSetupConfig {
  readonly seed: number;
  readonly players: readonly PlayerSetupConfig[];
}
