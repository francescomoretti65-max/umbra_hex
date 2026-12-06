import {
  COUNTERSPELL_COLLECT_COST,
  getCardDef,
  isSpellCardDef,
} from './cards.js';
import {
  BASE_FORM_SHADOW_CAP,
  MAX_SPELLBOOK_SIZE,
  SHADOW_FORM_SHADOW_CAP,
} from './characters.js';
import {
  getAdjacentHexIds,
  HEX_BY_ID,
  HEX_TILES,
  hexIdDistance,
  isHexInRange,
} from './hex.js';
import {
  canAffordCost,
  getConvertedResourceForFalena,
  isGem,
  isOrb,
} from './resources.js';
import type {
  AttackSpellCardDef,
  ClientGameState,
  CompanionId,
  ConversionSpellCardDef,
  GameAction,
  HexId,
  ProjectedPlayerState,
} from './types.js';

function getOwnedVisibleCards(player: ProjectedPlayerState) {
  return player.spellBook.filter(
    (c): c is { readonly hidden: false; readonly instanceId: string; readonly cardId: string } =>
      !c.hidden,
  );
}

function estimateEffectiveSpellDamage(
  state: ClientGameState,
  attacker: ProjectedPlayerState,
  defender: ProjectedPlayerState,
  spell: AttackSpellCardDef,
  baseDamage: number,
  tierIndex: number,
): number {
  if (spell.zeroDamageVsShadowForm && defender.form === 'SHADOW') {
    return 0;
  }
  if (defender.hexId === 'PICCHI_DAUTUNNO') {
    const occupants = state.players.filter(
      (p) => !p.eliminated && p.hexId === 'PICCHI_DAUTUNNO',
    );
    if (occupants.length === 1) {
      return 0;
    }
  }
  const tier = spell.tiers[tierIndex]!;
  let dmg = baseDamage;
  if (
    attacker.companion?.cardId === 'COMP_VOLPE_ARDENTE' &&
    (tier.cost.RED_GEM ?? 0) > 0
  ) {
    dmg += 1;
  }
  if (
    attacker.companion?.cardId === 'COMP_LONTRA_GLACIALE' &&
    (tier.cost.BLUE_GEM ?? 0) > 0
  ) {
    dmg += 1;
  }
  if (defender.hexId === 'CAVERNA_DI_CRISTALLO' && dmg > 1) {
    dmg -= 1;
  }
  return Math.max(0, dmg);
}

function chooseCounterspellResponse(
  state: ClientGameState,
  bot: ProjectedPlayerState,
): GameAction {
  const pending = state.pendingAttack;
  if (!pending || pending.eligibleCounterspellInstanceIds.length === 0) {
    return { type: 'RESPOND_COUNTERSPELL', counterspellInstanceId: null };
  }

  const attacker = state.players.find((p) => p.id === pending.attackerId);
  const spellDef = getCardDef(pending.spellCardId) as AttackSpellCardDef;

  // Estimate incoming damage before Counterspell
  let incoming = pending.baseDamage;
  if (spellDef.zeroDamageVsShadowForm && bot.form === 'SHADOW') {
    incoming = 0;
  }
  if (bot.hexId === 'PICCHI_DAUTUNNO') {
    const occupants = state.players.filter(
      (p) => !p.eliminated && p.hexId === 'PICCHI_DAUTUNNO',
    );
    if (occupants.length === 1) {
      incoming = 0;
    }
  }
  if (bot.hexId === 'CAVERNA_DI_CRISTALLO' && incoming > 1) {
    incoming -= 1;
  }

  if (incoming <= 0) {
    return { type: 'RESPOND_COUNTERSPELL', counterspellInstanceId: null };
  }

  const eligibleCards = getOwnedVisibleCards(bot).filter((c) =>
    pending.eligibleCounterspellInstanceIds.includes(c.instanceId),
  );

  // 1. Check Passo d'Ombra dodge
  const passo = eligibleCards.find((c) => c.cardId === 'CTR_PASSO_DOMBRA');
  if (passo && attacker) {
    const adjHexes = getAdjacentHexIds(bot.hexId);
    const dodgingHex = adjHexes.find((hexId) =>
      pending.targetMode === 'SINGLE_OPPONENT'
        ? !isHexInRange(attacker.hexId, hexId, spellDef.range)
        : hexId !== pending.targetHexId,
    );
    if (dodgingHex && (incoming >= 2 || incoming >= bot.hp)) {
      return {
        type: 'RESPOND_COUNTERSPELL',
        counterspellInstanceId: passo.instanceId,
        destinationHexId: dodgingHex,
      };
    }
  }

  // 2. Scudo Riflettente (great value: -2 DMG and +2 recoil)
  const scudo = eligibleCards.find((c) => c.cardId === 'CTR_SCUDO_RIFLETTENTE');
  if (scudo && (incoming >= 2 || incoming >= bot.hp || (attacker && attacker.hp <= 2))) {
    return {
      type: 'RESPOND_COUNTERSPELL',
      counterspellInstanceId: scudo.instanceId,
    };
  }

  // 3. Cupola Protettiva (-2 DMG)
  const cupola = eligibleCards.find((c) => c.cardId === 'CTR_CUPOLA_PROTETTIVA');
  if (cupola && (incoming >= 2 || incoming >= bot.hp)) {
    return {
      type: 'RESPOND_COUNTERSPELL',
      counterspellInstanceId: cupola.instanceId,
    };
  }

  // 4. Risucchio Esagonale (+1 Shadow Energy & -1 DMG)
  const risucchio = eligibleCards.find((c) => c.cardId === 'CTR_RISUCCHIO_ESAGONALE');
  if (risucchio && incoming >= 1) {
    return {
      type: 'RESPOND_COUNTERSPELL',
      counterspellInstanceId: risucchio.instanceId,
    };
  }

  return { type: 'RESPOND_COUNTERSPELL', counterspellInstanceId: null };
}

function chooseCompanionFromPortal(
  state: ClientGameState,
  bot: ProjectedPlayerState,
): GameAction {
  const owned = getOwnedVisibleCards(bot);
  const hasRedAttacks = owned.some((c) => {
    const d = getCardDef(c.cardId);
    return (
      d.kind === 'ATTACK_SPELL' &&
      d.tiers.some((t) => (t.cost.RED_GEM ?? 0) > 0)
    );
  });
  const hasBlueAttacks = owned.some((c) => {
    const d = getCardDef(c.cardId);
    return (
      d.kind === 'ATTACK_SPELL' &&
      d.tiers.some((t) => (t.cost.BLUE_GEM ?? 0) > 0)
    );
  });

  const scoreCompanion = (id: CompanionId): number => {
    switch (id) {
      case 'COMP_CERVO_FOLGORANTE':
        return 5.0;
      case 'COMP_TOPO_SAETTA':
        return 4.5;
      case 'COMP_IDRA_REPENTINA':
        return 4.2;
      case 'COMP_VOLPE_ARDENTE':
        return hasRedAttacks ? 5.2 : 2.5;
      case 'COMP_LONTRA_GLACIALE':
        return hasBlueAttacks ? 5.2 : 2.5;
      case 'COMP_FALENA_DEL_VUOTO':
        return 3.8;
      case 'COMP_GUFO_DOMBRA':
        return 3.2;
      case 'COMP_TARTARUGA_DI_FERRO':
        return bot.hp <= 8 ? 5.5 : 2.8;
    }
  };

  let best = state.companionPortal[0]!;
  let bestScore = -Infinity;
  for (const card of state.companionPortal) {
    const s = scoreCompanion(card.cardId as CompanionId);
    if (s > bestScore) {
      bestScore = s;
      best = card;
    }
  }
  return {
    type: 'CHOOSE_COMPANION',
    companionInstanceId: best.instanceId,
  };
}

function scoreCardForBook(
  cardId: string,
  owned: readonly { readonly instanceId: string; readonly cardId: string }[],
): number {
  const def = getCardDef(cardId);
  if (def.kind === 'ATTACK_SPELL') {
    const attackCount = owned.filter((c) => getCardDef(c.cardId).kind === 'ATTACK_SPELL').length;
    if (def.level === 3) return 14;
    if (def.level === 2) return 10;
    return attackCount < 3 ? 7 : 3;
  }
  if (def.kind === 'CONVERSION_SPELL') {
    const convCount = owned.filter(
      (c) => getCardDef(c.cardId).kind === 'CONVERSION_SPELL',
    ).length;
    if (def.id === 'CONV_MALEDIZIONE_DEL_VUOTO') return convCount < 2 ? 6.5 : 2;
    if (def.level === 2) return 6;
    return convCount < 1 ? 4.5 : 1.5;
  }
  if (def.kind === 'RESOURCE') {
    return owned.length < 4 ? 3.5 : 1;
  }
  return 0;
}

function findBestAttackAction(
  state: ClientGameState,
  bot: ProjectedPlayerState,
  originHexId: HexId,
): { readonly action: GameAction; readonly score: number } | null {
  const owned = getOwnedVisibleCards(bot);
  const opponents = state.players.filter((p) => !p.eliminated && p.id !== bot.id);

  let best: { action: GameAction; score: number } | null = null;

  for (const card of owned) {
    if (state.turn.castCardInstanceIdsThisTurn.includes(card.instanceId)) {
      continue;
    }
    const def = getCardDef(card.cardId);
    if (def.kind !== 'ATTACK_SPELL') {
      continue;
    }

    for (let tierIndex = def.tiers.length - 1; tierIndex >= 0; tierIndex--) {
      const tier = def.tiers[tierIndex]!;
      if (!canAffordCost(state.turn.resourcePool, tier.cost)) {
        continue;
      }

      if (def.targetMode === 'SINGLE_OPPONENT') {
        for (const opp of opponents) {
          if (!isHexInRange(originHexId, opp.hexId, def.range)) {
            continue;
          }
          const effDmg = estimateEffectiveSpellDamage(
            state,
            bot,
            opp,
            def,
            tier.damage,
            tierIndex,
          );
          if (effDmg <= 0) continue;
          const lethalBonus = effDmg >= opp.hp ? 50 : 0;
          const lowHpBonus = (18 - opp.hp) * 0.25;
          const score = effDmg * 3 + lethalBonus + lowHpBonus;
          if (!best || score > best.score) {
            best = {
              score,
              action: {
                type: 'CAST_ATTACK_SPELL',
                spellInstanceId: card.instanceId,
                tierIndex,
                targetPlayerId: opp.id,
              },
            };
          }
        }
      } else {
        for (const tile of HEX_TILES) {
          if (!isHexInRange(originHexId, tile.id, def.range)) {
            continue;
          }
          const enemiesOnHex = opponents.filter((o) => o.hexId === tile.id);
          if (enemiesOnHex.length === 0) continue;
          let totalDmg = 0;
          let lethalBonus = 0;
          for (const opp of enemiesOnHex) {
            const effDmg = estimateEffectiveSpellDamage(
              state,
              bot,
              opp,
              def,
              tier.damage,
              tierIndex,
            );
            totalDmg += effDmg;
            if (effDmg >= opp.hp && effDmg > 0) lethalBonus += 50;
          }
          if (totalDmg <= 0) continue;
          const score = totalDmg * 3.2 + lethalBonus;
          if (!best || score > best.score) {
            best = {
              score,
              action: {
                type: 'CAST_ATTACK_SPELL',
                spellInstanceId: card.instanceId,
                tierIndex,
                targetHexId: tile.id,
              },
            };
          }
        }
      }
    }
  }

  return best;
}

function findCollectActionAtHex(
  state: ClientGameState,
  bot: ProjectedPlayerState,
  hexId: HexId,
): { readonly action: GameAction; readonly score: number } | null {
  const tile = HEX_BY_ID[hexId];
  const owned = getOwnedVisibleCards(bot);
  const isFull = bot.spellBook.length >= MAX_SPELLBOOK_SIZE;

  const findLowestDiscard = (minKeepScore: number): string | null => {
    let worstId: string | null = null;
    let worstScore = minKeepScore;
    for (const c of owned) {
      const def = getCardDef(c.cardId);
      if (def.kind === 'COUNTERSPELL') continue;
      const s = scoreCardForBook(c.cardId, owned);
      if (s < worstScore) {
        worstScore = s;
        worstId = c.instanceId;
      }
    }
    return worstId;
  };

  if (tile.isCounterspellHex) {
    if (state.counterspellDeckCount <= 0) return null;
    if (!canAffordCost(state.turn.resourcePool, COUNTERSPELL_COLLECT_COST)) return null;
    const ctrOwned = owned.filter((c) => getCardDef(c.cardId).kind === 'COUNTERSPELL').length;
    if (ctrOwned >= 2) return null;
    const score = ctrOwned === 0 ? 5.5 : 3.0;
    if (isFull) {
      const discardId = findLowestDiscard(score);
      if (!discardId) return null;
      return {
        score,
        action: { type: 'COLLECT', discardInstanceId: discardId },
      };
    }
    return { score, action: { type: 'COLLECT' } };
  }

  if (!tile.canCollectMarket) return null;
  const marketCard = state.market[hexId];
  if (!marketCard) return null;
  const def = getCardDef(marketCard.cardId);

  let sacrificeId: string | undefined;
  if (def.kind === 'ATTACK_SPELL' || def.kind === 'CONVERSION_SPELL') {
    if (!canAffordCost(state.turn.resourcePool, def.collectCost)) {
      return null;
    }
    if (def.sacrificeSpellLevel !== undefined) {
      const candidates = owned.filter((c) => {
        const d = getCardDef(c.cardId);
        return isSpellCardDef(d) && d.level === def.sacrificeSpellLevel;
      });
      if (candidates.length === 0) return null;
      // Sacrifice the lowest-value spell of that level (prefer sacrificing Conversion over Attack if equal)
      candidates.sort(
        (a, b) => scoreCardForBook(a.cardId, owned) - scoreCardForBook(b.cardId, owned),
      );
      sacrificeId = candidates[0]!.instanceId;
    }
  }

  const cardScore = scoreCardForBook(marketCard.cardId, owned);
  if (isFull && !sacrificeId) {
    const discardId = findLowestDiscard(cardScore - 0.5);
    if (!discardId) return null;
    return {
      score: cardScore,
      action: { type: 'COLLECT', discardInstanceId: discardId },
    };
  }

  return {
    score: cardScore,
    action: {
      type: 'COLLECT',
      ...(sacrificeId ? { sacrificeSpellInstanceId: sacrificeId } : {}),
    },
  };
}

function choosePhase2Action(
  state: ClientGameState,
  bot: ProjectedPlayerState,
): GameAction {
  const owned = getOwnedVisibleCards(bot);
  const opponents = state.players.filter((p) => !p.eliminated && p.id !== bot.id);
  const shadowCap =
    bot.form === 'BASE' ? BASE_FORM_SHADOW_CAP : SHADOW_FORM_SHADOW_CAP;

  // 1. Free Shadow Ability when charged 5/5
  if (bot.form === 'SHADOW' && bot.shadowEnergy >= SHADOW_FORM_SHADOW_CAP) {
    if (bot.characterId === 'FRILL' && bot.hp <= 15) {
      return { type: 'USE_SHADOW_ABILITY' };
    }
    if (bot.characterId === 'KIT' && opponents.length > 0) {
      return { type: 'USE_SHADOW_ABILITY' };
    }
    if (bot.characterId === 'NUZZLE' && bot.hp >= 2 && opponents.length > 0) {
      const maxX = Math.min(4, bot.hp - 1);
      const minOppHp = Math.min(...opponents.map((o) => o.hp));
      if (minOppHp <= maxX) {
        return { type: 'USE_SHADOW_ABILITY', xAmount: Math.min(maxX, minOppHp) };
      }
      if (bot.hp >= 6) {
        return { type: 'USE_SHADOW_ABILITY', xAmount: Math.min(3, maxX) };
      }
      if (bot.hp >= 3) {
        return { type: 'USE_SHADOW_ABILITY', xAmount: 1 };
      }
    }
    if (bot.characterId === 'HAZE') {
      let bestHex: HexId | null = null;
      let bestCount = 0;
      for (const tile of HEX_TILES) {
        if (!isHexInRange(bot.hexId, tile.id, 'R0_1')) continue;
        const count = opponents.filter((o) => o.hexId === tile.id).length;
        if (count > bestCount) {
          bestCount = count;
          bestHex = tile.id;
        }
      }
      if (bestHex) {
        return { type: 'USE_SHADOW_ABILITY', targetHexId: bestHex };
      }
    }
  }

  // 2. Free Resource Cards in Spell Book
  for (const card of owned) {
    const def = getCardDef(card.cardId);
    if (def.kind !== 'RESOURCE') continue;
    if (def.resourceGrant === 'SHADOW_FRAGMENT' && bot.shadowEnergy < shadowCap) {
      return { type: 'USE_RESOURCE_CARD', cardInstanceId: card.instanceId };
    }
    if (state.turn.actionPoints >= 1) {
      return { type: 'USE_RESOURCE_CARD', cardInstanceId: card.instanceId };
    }
  }

  // 3. Free Companion Abilities (Gufo, Falena, Idra)
  if (
    bot.companion?.cardId === 'COMP_GUFO_DOMBRA' &&
    state.turn.gufoFreeRerollAvailable
  ) {
    const rerollable = state.turn.resourcePool.find(
      (i) =>
        i.source === 'DIE' &&
        i.resource !== 'CURSED_CRYSTAL' &&
        i.resource !== 'SHADOW_FRAGMENT' &&
        !isGem(i.resource),
    );
    if (rerollable) {
      return {
        type: 'USE_COMPANION_ABILITY',
        ability: 'GUFO_REROLL',
        poolItemId: rerollable.id,
      };
    }
  }

  if (
    bot.companion?.cardId === 'COMP_FALENA_DEL_VUOTO' &&
    !state.turn.falenaUsedThisTurn &&
    state.turn.actionPoints >= 1
  ) {
    const hasAttackSpells = owned.some((c) => getCardDef(c.cardId).kind === 'ATTACK_SPELL');
    const orb = state.turn.resourcePool.find(
      (i) => getConvertedResourceForFalena(i.resource) !== null,
    );
    if (hasAttackSpells && orb) {
      return {
        type: 'USE_COMPANION_ABILITY',
        ability: 'FALENA_CONVERT',
        poolItemId: orb.id,
      };
    }
  }

  if (
    bot.companion?.cardId === 'COMP_IDRA_REPENTINA' &&
    !state.turn.idraUsedThisTurn &&
    state.turn.actionPoints === 0
  ) {
    const orb = state.turn.resourcePool.find((i) => isOrb(i.resource));
    if (orb) {
      return {
        type: 'USE_COMPANION_ABILITY',
        ability: 'IDRA_GAIN_AP',
        poolItemId: orb.id,
      };
    }
  }

  // If 0 AP remaining, end Phase 2
  if (state.turn.actionPoints <= 0) {
    return { type: 'END_PHASE_2' };
  }

  // 4. Cast an Attack Spell if we have a good target right now
  const attackNow = findBestAttackAction(state, bot, bot.hexId);
  if (attackNow && attackNow.score > 0) {
    return attackNow.action;
  }

  // 5. Cast Maledizione del Vuoto or Duplicazione della Gemma if useful
  for (const card of owned) {
    if (state.turn.castCardInstanceIdsThisTurn.includes(card.instanceId)) continue;
    const def = getCardDef(card.cardId);
    if (def.kind !== 'CONVERSION_SPELL') continue;
    const convDef = def as ConversionSpellCardDef;

    if (convDef.conversionKind === 'CURSED_TO_GEM') {
      const crystal = state.turn.resourcePool.find((i) => i.resource === 'CURSED_CRYSTAL');
      if (crystal) {
        return {
          type: 'CAST_CONVERSION_SPELL',
          spellInstanceId: card.instanceId,
          sourcePoolItemId: crystal.id,
          targetResource: 'RED_GEM',
        };
      }
    } else if (convDef.conversionKind === 'DUPLICATE_GEM' && state.turn.actionPoints >= 2) {
      const gem = state.turn.resourcePool.find((i) => isGem(i.resource));
      if (gem) {
        return {
          type: 'CAST_CONVERSION_SPELL',
          spellInstanceId: card.instanceId,
          sourcePoolItemId: gem.id,
        };
      }
    }
  }

  // 6. Protect against lethal or heavy Cursed Crystals
  const cursedItems = state.turn.resourcePool.filter(
    (i) => i.resource === 'CURSED_CRYSTAL',
  );
  const effectiveCursedDmg = Math.max(
    0,
    cursedItems.length - (bot.companion?.cardId === 'COMP_TARTARUGA_DI_FERRO' ? 1 : 0),
  );
  if (
    effectiveCursedDmg > 0 &&
    (effectiveCursedDmg >= bot.hp || (effectiveCursedDmg >= 2 && bot.hp <= 12))
  ) {
    return { type: 'PROTECT', poolItemId: cursedItems[0]!.id };
  }

  // 7. Collect a valuable card on our current hex
  const collectNow = findCollectActionAtHex(state, bot, bot.hexId);
  if (collectNow && collectNow.score >= 3.0) {
    return collectNow.action;
  }

  // 8. Travel tactically (move into attack range, towards an affordable card, or Runa/Vulcano)
  const maxSteps = bot.companion?.cardId === 'COMP_TOPO_SAETTA' ? 2 : 1;
  const scoreHexPosition = (hexId: HexId): number => {
    let score = 0;

    // Can we attack from this hex if we still have AP after traveling?
    if (hexId !== bot.hexId && state.turn.actionPoints >= 2) {
      const atk = findBestAttackAction(state, bot, hexId);
      if (atk) score += atk.score * 1.1;

      const col = findCollectActionAtHex(state, bot, hexId);
      if (col) score += col.score * 1.5;
    }

    // If Haze in Shadow Form with 5/5 energy, get in R0_1 of an opponent!
    if (
      bot.characterId === 'HAZE' &&
      bot.form === 'SHADOW' &&
      bot.shadowEnergy === SHADOW_FORM_SHADOW_CAP
    ) {
      const enemiesInR01 = opponents.filter((o) => isHexInRange(hexId, o.hexId, 'R0_1')).length;
      score += enemiesInR01 * 18;
    }

    // Start-of-next-turn hex bonuses
    if (hexId === 'RUNA_ANTICA' && bot.hp <= 12) {
      score += (18 - bot.hp) * 0.7;
    }
    if (hexId === 'VULCANO_SOTTERRANEO' && bot.shadowEnergy < shadowCap) {
      score += bot.form === 'BASE' ? 5.5 : 3.5;
    }
    if (hexId === 'PICCHI_DAUTUNNO') {
      const others = opponents.filter((o) => o.hexId === 'PICCHI_DAUTUNNO').length;
      if (others === 0 && bot.hp <= 10) score += 4.0;
    }

    // Proximity to nearest opponent if we own Attack Spells
    const hasAttacks = owned.some((c) => getCardDef(c.cardId).kind === 'ATTACK_SPELL');
    if (hasAttacks && opponents.length > 0) {
      const minDist = Math.min(...opponents.map((o) => hexIdDistance(hexId, o.hexId)));
      score += (2 - minDist) * 2.2;
    }

    return score;
  };

  const currentScore = scoreHexPosition(bot.hexId);
  let bestDest: HexId | null = null;
  let bestDestScore = currentScore + 1.0; // Require clear improvement to avoid ping-ponging

  for (const tile of HEX_TILES) {
    const d = hexIdDistance(bot.hexId, tile.id);
    if (d < 1 || d > maxSteps) continue;
    const s = scoreHexPosition(tile.id);
    if (s > bestDestScore) {
      bestDestScore = s;
      bestDest = tile.id;
    }
  }

  if (bestDest) {
    return { type: 'TRAVEL', destinationHexId: bestDest };
  }

  // 9. Reroll unproductive non-Cursed dice if we still have >= 2 AP
  if (state.turn.actionPoints >= 2) {
    const rerollCandidates = state.turn.resourcePool.filter(
      (i) =>
        i.source === 'DIE' &&
        i.resource !== 'CURSED_CRYSTAL' &&
        !(i.resource === 'SHADOW_FRAGMENT' && bot.shadowEnergy < shadowCap),
    );
    if (rerollCandidates.length > 0) {
      return {
        type: 'REROLL',
        poolItemIds: rerollCandidates.map((i) => i.id),
      };
    }
  }

  // 10. Refresh an unwanted Market card if standing on a market hex with AP left and no attacks yet
  const tile = HEX_BY_ID[bot.hexId];
  const hasAttacks = owned.some((c) => getCardDef(c.cardId).kind === 'ATTACK_SPELL');
  if (tile.canRefreshMarket && !hasAttacks && state.turn.actionPoints >= 2 && state.mainDeckCount > 0) {
    return { type: 'REFRESH' };
  }

  // 11. Protect remaining Cursed Crystal if any AP left
  if (effectiveCursedDmg > 0 && cursedItems.length > 0) {
    return { type: 'PROTECT', poolItemId: cursedItems[0]!.id };
  }

  return { type: 'END_PHASE_2' };
}

/**
 * Pure deterministic tactical AI.
 * Accepts ONLY `ClientGameState` (projected for `botPlayerId`) so bots strictly respect Fog of War.
 */
export function chooseBotAction(
  state: ClientGameState,
  botPlayerId: string,
): GameAction {
  const bot = state.players.find((p) => p.id === botPlayerId);
  if (!bot || bot.eliminated) {
    return { type: 'END_PHASE_2' };
  }

  switch (state.phase) {
    case 'AWAITING_COUNTERSPELL':
      return chooseCounterspellResponse(state, bot);

    case 'AWAITING_CERVO_TRIGGER': {
      const pending = state.pendingCervo;
      if (!pending || pending.eligibleTargetIds.length === 0) {
        return { type: 'RESOLVE_CERVO_TRIGGER', activate: false };
      }
      const candidates = state.players
        .filter((p) => pending.eligibleTargetIds.includes(p.id) && !p.eliminated)
        .sort((a, b) => a.hp - b.hp);
      if (candidates.length === 0 || !canAffordCost(state.turn.resourcePool, { ANY_GEM: 1 })) {
        return { type: 'RESOLVE_CERVO_TRIGGER', activate: false };
      }
      return {
        type: 'RESOLVE_CERVO_TRIGGER',
        activate: true,
        targetPlayerId: candidates[0]!.id,
      };
    }

    case 'AWAITING_COMPANION_CHOICE':
      return chooseCompanionFromPortal(state, bot);

    case 'PHASE_2':
      return choosePhase2Action(state, bot);

    case 'GAME_OVER':
      return { type: 'END_PHASE_2' };
  }
}
