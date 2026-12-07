import { getCardDef } from './cards.js';
import type {
  ClientGameState,
  FullGameState,
  PlayerState,
  ProjectedPendingAttack,
  ProjectedPlayerState,
  ProjectedSpellBookCard,
} from './types.js';

/**
 * Returns the instance IDs of Counterspells in a defender's Spell Book
 * that can legally react to an Attack Spell.
 */
export function getEligibleCounterspellIds(defender: PlayerState): string[] {
  if (defender.eliminated) {
    return [];
  }
  const eligible: string[] = [];
  for (const card of defender.spellBook) {
    const def = getCardDef(card.cardId);
    if (def.kind === 'COUNTERSPELL') {
      eligible.push(card.instanceId);
    }
  }
  return eligible;
}

/**
 * STRICT FOG-OF-WAR PROJECTION.
 * Never exposes:
 * - rngState
 * - mainDeck, companionDeck, counterspellDeck card orders
 * - opponents' face-down Counterspell cardIds
 * - another defender's eligible counterspell list
 */
export function projectStateForPlayer(
  state: FullGameState,
  recipientPlayerId: string | null,
): ClientGameState {
  const projectedPlayers: ProjectedPlayerState[] = state.players.map((p) => {
    const isOwner = recipientPlayerId !== null && p.id === recipientPlayerId;
    const projectedSpellBook: ProjectedSpellBookCard[] = p.spellBook.map((card) => {
      const def = getCardDef(card.cardId);
      if (def.kind === 'COUNTERSPELL' && !isOwner) {
        return {
          hidden: true,
          instanceId: card.instanceId,
        };
      }
      return {
        hidden: false,
        instanceId: card.instanceId,
        cardId: card.cardId,
      };
    });

    return {
      id: p.id,
      name: p.name,
      isBot: p.isBot,
      characterId: p.characterId,
      hexId: p.hexId,
      hp: p.hp,
      maxHp: p.maxHp,
      shadowEnergy: p.shadowEnergy,
      form: p.form,
      eliminated: p.eliminated,
      spellBook: projectedSpellBook,
      companion: p.companion,
      frozen: p.frozen,
      stunned: p.stunned,
      fortifyCharges: p.fortifyCharges,
      asheReviveUsed: p.asheReviveUsed,
    };
  });

  let projectedPendingAttack: ProjectedPendingAttack | null = null;
  if (state.pendingAttack) {
    const currentResponderId = state.pendingAttack.pendingResponderIds[0] ?? null;
    let eligibleCounterspellInstanceIds: string[] = [];
    if (
      currentResponderId !== null &&
      recipientPlayerId !== null &&
      currentResponderId === recipientPlayerId
    ) {
      const responder = state.players.find((p) => p.id === currentResponderId);
      if (responder) {
        eligibleCounterspellInstanceIds = getEligibleCounterspellIds(responder);
      }
    }
    projectedPendingAttack = {
      attackerId: state.pendingAttack.attackerId,
      spellCardId: state.pendingAttack.spellCardId,
      targetMode: state.pendingAttack.targetMode,
      targetPlayerId: state.pendingAttack.targetPlayerId,
      targetHexId: state.pendingAttack.targetHexId,
      targetHexIds: state.pendingAttack.targetHexIds,
      baseDamage: state.pendingAttack.baseDamage,
      currentResponderId,
      eligibleCounterspellInstanceIds,
      expiresAt: state.pendingAttack.expiresAt,
    };
  }

  return {
    enabledExpansions: state.enabledExpansions,
    activeHexIds: state.activeHexIds,
    scorchedHexes: state.scorchedHexes,
    phase: state.phase,
    selfPlayerId: recipientPlayerId,
    players: projectedPlayers,
    turnOrder: state.turnOrder,
    turn: state.turn,
    market: state.market,
    companionPortal: state.companionPortal,
    mainDeckCount: state.mainDeck.length,
    mainDiscard: state.mainDiscard,
    companionDeckCount: state.companionDeck.length,
    counterspellDeckCount: state.counterspellDeck.length,
    pendingAttack: projectedPendingAttack,
    pendingCervo: state.pendingCervo,
    pendingCompanionChoice: state.pendingCompanionChoice,
    winnerId: state.winnerId,
    events: state.events,
  };
}
