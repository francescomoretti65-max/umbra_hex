export type ExpansionId = 'ICE_STORM' | 'MOLTEN_ROCK';

export type ContentExpansion = 'BASE' | ExpansionId;

export type HexId =
  | 'RUNA_ANTICA'
  | 'DESERTO_POLVEROSO'
  | 'VULCANO_SOTTERRANEO'
  | 'LAGUNA_BOLLA'
  | 'PICCHI_DAUTUNNO'
  | 'BOSCO_DEI_ROVI'
  | 'CAVERNA_DI_CRISTALLO'
  | 'GHIACCIAIO_DESOLATO'
  | 'TEMPIO_FLUTTUANTE'
  | 'PRATI_INFUOCATI'
  | 'BAIA_DI_CIOTTOLI';

export interface HexCoord {
  readonly q: number;
  readonly r: number;
}

export type RangePattern = 'R0' | 'R0_1' | 'R1' | 'R0_2' | 'R1_2';

export type CharacterId =
  | 'FRILL'
  | 'KIT'
  | 'NUZZLE'
  | 'HAZE'
  | 'FROST'
  | 'TALON'
  | 'ASHE'
  | 'DREAD';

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
  | 'SHADOW_FRAGMENT'
  | 'CURSED_CRYSTAL';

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

export type TargetMode = 'SINGLE_OPPONENT' | 'HEX_TILE' | 'MULTI_HEX_TILE';

export interface VariableDamageTier {
  readonly cost: ResourceCost;
  readonly damage: number;
  /** For MULTI_HEX_TILE spells (e.g., Sudden Doom, Scorching Bolts): max distinct hex tiles targeted by this tier. */
  readonly maxTargets?: number;
  /** If true, this tier also Scorches the targeted hex tile(s). */
  readonly scorchTargetHex?: boolean;
}

export type ConversionKind =
  | 'CURSED_TO_GEM'
  | 'GEM_TO_ORB'
  | 'ORB_TO_GEM'
  | 'GEM_SWAP'
  | 'ORB_SWAP'
  | 'BLUE_ORB_GEM_SWAP'
  | 'RED_ORB_GEM_SWAP'
  | 'DUPLICATE_GEM'
  | 'DUPLICATE_ORB'
  | 'DUPLICATE_SHADOW'
  | 'TWO_GEMS_TO_SHADOW'
  | 'SHADOW_TO_TWO_GEMS'
  | 'TWO_ORBS_TO_SHADOW'
  | 'SHADOW_TO_TWO_ORBS'
  | 'SHADOW_TO_GEM_CLEAR_SCORCH'
  | 'TWO_ORBS_TO_GEM_FORTIFY'
  | 'SHADOW_TO_GEM_FORTIFY'
  | 'GEM_TO_ORB_CLEAR_ADJ_SCORCH';

export type CounterspellTrigger = 'ON_DAMAGE';

export interface BaseCardDef {
  readonly id: string;
  readonly kind: CardKind;
  readonly expansion: ContentExpansion;
  readonly name: string;
  readonly description: string;
  readonly copies: number;
}

export interface ResourceCardDef extends BaseCardDef {
  readonly kind: 'RESOURCE';
  readonly resourceGrant: Exclude<
    ResourceType,
    'CURSED_CRYSTAL' | 'PURPLE_GEM' | 'PURPLE_ORB'
  >;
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
  readonly doubleDamageVsShadowForm?: boolean;
  readonly unreduceable?: boolean;
  readonly healCaster?: number;
  readonly applyStatus?: 'FREEZE' | 'STUN';
  readonly discardTargetBookCard?: boolean;
  readonly fortifyCaster?: boolean;
  readonly freeRerollDiceCount?: number;
  readonly pushTargetHex?: boolean;
}

export interface ConversionSpellCardDef extends BaseCardDef {
  readonly kind: 'CONVERSION_SPELL';
  readonly level: 1 | 2;
  readonly collectCost: ResourceCost;
  readonly sacrificeSpellLevel?: 1;
  readonly conversionKind: ConversionKind;
}

export type CompanionId =
  | 'COMP_CERVO_FOLGORANTE'
  | 'COMP_TARTARUGA_FRANTUMANTE'
  | 'COMP_PROCIONE_MALEDETTO'
  | 'COMP_IDRA_REPENTINA'
  | 'COMP_POLPO_OCCULTO'
  | 'COMP_PANDA_PROTETTIVO'
  | 'COMP_CORVO_CURATIVO'
  | 'COMP_RICCIO_SPINOSO'
  | 'COMP_TOPO_SAETTA'
  | 'COMP_MOSTRO_PALUDE'
  | 'COMP_SCIMMIA_MASCHERATA'
  | 'COMP_GRANCHIO_SPECCHIO'
  | 'COMP_GUARITORE_ABISSALE'
  | 'COMP_ALCHIMISTA_SQUAMATO'
  | 'COMP_TORO_CARBONIZZATO'
  | 'COMP_RAPTOR_BRACE'
  | 'COMP_FURETTO_PREDATORE'
  | 'COMP_CRICETO_RACCOLTO';

export interface CompanionCardDef extends BaseCardDef {
  readonly id: CompanionId;
  readonly kind: 'COMPANION';
}

export type CounterspellId =
  | 'CTR_API_OVUNQUE'
  | 'CTR_SCUDO_APPUNTITO'
  | 'CTR_FUGA'
  | 'CTR_CUPOLA_PROTETTIVA'
  | 'CTR_PUGNI_GELIDI'
  | 'CTR_FURTO_CONOSCENZA'
  | 'CTR_VIBRAZIONI_POSITIVE'
  | 'CTR_ONDE_FOLGORANTI'
  | 'CTR_VARCO_ARCANO'
  | 'CTR_SCUDO_TERMICO'
  | 'CTR_FIAMMA_CURATIVA'
  | 'CTR_SFASAMENTO';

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
  readonly frozen: boolean;
  readonly stunned: boolean;
  readonly fortifyCharges: number;
  readonly asheReviveUsed: boolean;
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
  readonly frozen: boolean;
  readonly stunned: boolean;
  readonly fortifyCharges: number;
  readonly asheReviveUsed: boolean;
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
  readonly targetHexIds?: readonly HexId[];
  readonly baseDamage: number;
  readonly scorchTargetHex?: boolean;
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
  readonly targetHexIds?: readonly HexId[];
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
  readonly nextTokenSeq: number;
  readonly startedFrozen: boolean;
  readonly startedStunned: boolean;
  readonly actionCountsThisTurn: Readonly<Record<string, number>>;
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
    | 'STATUS_APPLIED'
    | 'HEX_SCORCHED'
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
  readonly enabledExpansions: readonly ExpansionId[];
  readonly activeHexIds: readonly HexId[];
  readonly scorchedHexes: Partial<Record<HexId, 1 | 2>>;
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
  readonly enabledExpansions: readonly ExpansionId[];
  readonly activeHexIds: readonly HexId[];
  readonly scorchedHexes: Partial<Record<HexId, 1 | 2>>;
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
      /** When owning COMP_MOSTRO_PALUDE: defaults to true when poolItemId is omitted. */
      readonly removeAllCursed?: boolean;
      /** Optional adjacent hex target for COMP_POLPO_OCCULTO (1 DMG to all enemies on that hex). */
      readonly targetHexId?: HexId;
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
      /** For MULTI_HEX_TILE spells (e.g., Rovinoso Destino, Dardi Roventi). */
      readonly targetHexIds?: readonly HexId[];
      readonly paymentPoolItemIds?: readonly string[];
    }
  | {
      readonly type: 'CAST_CONVERSION_SPELL';
      readonly spellInstanceId: string;
      readonly sourcePoolItemId: string;
      /** Optional second source item for 2-input expansion conversions (e.g. 2 Gems -> 1 Shadow). */
      readonly secondSourcePoolItemId?: string;
      readonly targetResource?: 'RED_GEM' | 'BLUE_GEM' | 'RED_ORB' | 'BLUE_ORB';
      /** Optional COMP_CORVO_CURATIVO trigger: spend 1 Orb to heal +1 HP. */
      readonly ravenSpendOrb?: boolean;
      readonly ravenOrbPoolItemId?: string;
    }
  | {
      readonly type: 'USE_RESOURCE_CARD';
      readonly cardInstanceId: string;
    }
  | {
      readonly type: 'USE_SHADOW_ABILITY';
      /** For Nuzzle il Selvaggio: 1..min(4, hp - 1). */
      readonly xAmount?: number;
      /** For Haze (R0_1), Frost (R1), or Ashe (R1). */
      readonly targetHexId?: HexId;
    }
  | {
      readonly type: 'END_PHASE_2';
    }
  | {
      readonly type: 'RESPOND_COUNTERSPELL';
      /** Null to pass. */
      readonly counterspellInstanceId: string | null;
      /** Required when activating CTR_FUGA. */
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
  | 'FROZEN_CANNOT_TRAVEL'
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
  readonly enabledExpansions?: readonly ExpansionId[];
}

export type CreateGameOptions = GameSetupConfig;
