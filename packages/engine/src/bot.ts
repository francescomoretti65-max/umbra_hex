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
  hexIdDistance,
  isHexInRange,
} from './hex.js';
import {
  canAffordCost,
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
  defender: ProjectedPlayerState,
  spell: AttackSpellCardDef,
  baseDamage: number,
): number {
  if (spell.zeroDamageVsShadowForm && defender.form === 'SHADOW') {
    return 0;
  }
  let dmg = baseDamage;
  if (spell.doubleDamageVsShadowForm && defender.form === 'SHADOW') {
    dmg *= 2;
  }
  if (!spell.unreduceable) {
    if (defender.hexId === 'PICCHI_DAUTUNNO') {
      const occupants = state.players.filter(
        (p) => !p.eliminated && p.hexId === 'PICCHI_DAUTUNNO',
      );
      if (occupants.length === 1) {
        return 0;
      }
    }
    if (defender.hexId === 'CAVERNA_DI_CRISTALLO' && dmg > 1) {
      dmg -= 1;
    }
    if (defender.companion?.cardId === 'COMP_PANDA_PROTETTIVO' && dmg > 1) {
      dmg -= 1;
    }
    if (defender.fortifyCharges > 0 && dmg > 0) {
      dmg -= 1;
    }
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
  const incoming = estimateEffectiveSpellDamage(state, bot, spellDef, pending.baseDamage);

  if (incoming <= 0) {
    return { type: 'RESPOND_COUNTERSPELL', counterspellInstanceId: null };
  }

  const eligibleCards = getOwnedVisibleCards(bot).filter((c) =>
    pending.eligibleCounterspellInstanceIds.includes(c.instanceId),
  );

  // 1. Cupola Protettiva (0 DMG; save for lethal or >= 4 DMG)
  const cupola = eligibleCards.find((c) => c.cardId === 'CTR_CUPOLA_PROTETTIVA');
  if (cupola && !spellDef.unreduceable && (incoming >= bot.hp || incoming >= 4)) {
    return { type: 'RESPOND_COUNTERSPELL', counterspellInstanceId: cupola.instanceId };
  }

  // 2. Scudo Appuntito (-2 DMG)
  const scudo = eligibleCards.find((c) => c.cardId === 'CTR_SCUDO_APPUNTITO');
  if (scudo && !spellDef.unreduceable && (incoming >= 2 || incoming >= bot.hp)) {
    return { type: 'RESPOND_COUNTERSPELL', counterspellInstanceId: scudo.instanceId };
  }

  // 3. Api Ovunque (3 recoil DMG)
  const api = eligibleCards.find((c) => c.cardId === 'CTR_API_OVUNQUE');
  if (api && attacker && (attacker.hp <= 3 || incoming < bot.hp)) {
    return { type: 'RESPOND_COUNTERSPELL', counterspellInstanceId: api.instanceId };
  }

  // 4. Expansion defensive/status counterspells
  const sfasamento = eligibleCards.find((c) => c.cardId === 'CTR_SFASAMENTO');
  if (sfasamento && incoming >= 2) {
    return { type: 'RESPOND_COUNTERSPELL', counterspellInstanceId: sfasamento.instanceId };
  }

  const healing = eligibleCards.find(
    (c) => c.cardId === 'CTR_VIBRAZIONI_POSITIVE' || c.cardId === 'CTR_FIAMMA_CURATIVA',
  );
  if (healing && bot.hp < bot.maxHp && incoming < bot.hp) {
    return { type: 'RESPOND_COUNTERSPELL', counterspellInstanceId: healing.instanceId };
  }

  const reactive = eligibleCards.find(
    (c) =>
      c.cardId === 'CTR_PUGNI_GELIDI' ||
      c.cardId === 'CTR_ONDE_FOLGORANTI' ||
      c.cardId === 'CTR_VARCO_ARCANO' ||
      c.cardId === 'CTR_SCUDO_TERMICO' ||
      c.cardId === 'CTR_FURTO_CONOSCENZA',
  );
  if (reactive && incoming >= 2) {
    return { type: 'RESPOND_COUNTERSPELL', counterspellInstanceId: reactive.instanceId };
  }

  // 5. Fuga! (move to adjacent active hex if surviving)
  const fuga = eligibleCards.find((c) => c.cardId === 'CTR_FUGA');
  if (fuga && incoming < bot.hp && attacker) {
    const adjHexes = getAdjacentHexIds(bot.hexId, state.activeHexIds);
    const bestEscape =
      adjHexes.find((h) => hexIdDistance(attacker.hexId, h) >= 2 && !state.scorchedHexes[h]) ??
      adjHexes[0];
    if (bestEscape) {
      return {
        type: 'RESPOND_COUNTERSPELL',
        counterspellInstanceId: fuga.instanceId,
        destinationHexId: bestEscape,
      };
    }
  }

  if (cupola && !spellDef.unreduceable && incoming >= 2) {
    return { type: 'RESPOND_COUNTERSPELL', counterspellInstanceId: cupola.instanceId };
  }

  return { type: 'RESPOND_COUNTERSPELL', counterspellInstanceId: null };
}

function chooseCompanionFromPortal(
  state: ClientGameState,
  bot: ProjectedPlayerState,
): GameAction {
  const owned = getOwnedVisibleCards(bot);
  const hasConversions = owned.some(
    (c) => getCardDef(c.cardId).kind === 'CONVERSION_SPELL',
  );

  const scoreCompanion = (id: CompanionId): number => {
    switch (id) {
      case 'COMP_IDRA_REPENTINA':
        return 5.6;
      case 'COMP_CERVO_FOLGORANTE':
        return 5.2;
      case 'COMP_PANDA_PROTETTIVO':
        return bot.hp <= 10 ? 5.5 : 4.6;
      case 'COMP_TOPO_SAETTA':
        return 4.8;
      case 'COMP_RICCIO_SPINOSO':
        return 4.5;
      case 'COMP_RAPTOR_BRACE':
        return 4.6;
      case 'COMP_GRANCHIO_SPECCHIO':
        return 4.3;
      case 'COMP_SCIMMIA_MASCHERATA':
        return 4.2;
      case 'COMP_TARTARUGA_FRANTUMANTE':
        return 4.1;
      case 'COMP_PROCIONE_MALEDETTO':
        return 4.0;
      case 'COMP_TORO_CARBONIZZATO':
        return 4.0;
      case 'COMP_ALCHIMISTA_SQUAMATO':
        return 3.9;
      case 'COMP_GUARITORE_ABISSALE':
        return 3.8;
      case 'COMP_MOSTRO_PALUDE':
        return 3.7;
      case 'COMP_POLPO_OCCULTO':
        return 3.6;
      case 'COMP_CRICETO_RACCOLTO':
        return 3.5;
      case 'COMP_FURETTO_PREDATORE':
        return 3.4;
      case 'COMP_CORVO_CURATIVO':
        return hasConversions ? 4.4 : 2.8;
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
      const cursedSpendBonus = (tier.cost.CURSED_CRYSTAL ?? 0) * 2.5;
      const scorchBonus = tier.scorchTargetHex ? 3.0 : 0;

      if (def.targetMode === 'SINGLE_OPPONENT') {
        for (const opp of opponents) {
          if (!isHexInRange(originHexId, opp.hexId, def.range)) continue;
          const effDmg = estimateEffectiveSpellDamage(state, opp, def, tier.damage);
          if (effDmg <= 0 && !def.applyStatus) continue;
          const lethalBonus = effDmg >= opp.hp ? 50 : 0;
          const lowHpBonus = (18 - opp.hp) * 0.25;
          const statusBonus = def.applyStatus ? 2.5 : 0;
          const score = effDmg * 3 + lethalBonus + lowHpBonus + cursedSpendBonus + statusBonus;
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
      } else if (def.targetMode === 'HEX_TILE') {
        for (const hexId of state.activeHexIds) {
          if (!isHexInRange(originHexId, hexId, def.range)) continue;
          const enemiesOnHex = opponents.filter((o) => o.hexId === hexId);
          if (enemiesOnHex.length === 0) continue;
          let totalDmg = 0;
          let lethalBonus = 0;
          for (const opp of enemiesOnHex) {
            const effDmg = estimateEffectiveSpellDamage(state, opp, def, tier.damage);
            totalDmg += effDmg;
            if (effDmg >= opp.hp && effDmg > 0) lethalBonus += 50;
          }
          if (totalDmg <= 0 && !tier.scorchTargetHex) continue;
          const score = totalDmg * 3.2 + lethalBonus + cursedSpendBonus + scorchBonus;
          if (!best || score > best.score) {
            best = {
              score,
              action: {
                type: 'CAST_ATTACK_SPELL',
                spellInstanceId: card.instanceId,
                tierIndex,
                targetHexId: hexId,
              },
            };
          }
        }
      } else {
        const maxTargets = tier.maxTargets ?? 1;
        const hexScores: { hexId: HexId; score: number }[] = [];
        for (const hexId of state.activeHexIds) {
          if (!isHexInRange(originHexId, hexId, def.range)) continue;
          const enemiesOnHex = opponents.filter((o) => o.hexId === hexId);
          if (enemiesOnHex.length === 0) continue;
          let totalDmg = 0;
          let lethalBonus = 0;
          for (const opp of enemiesOnHex) {
            const effDmg =
              estimateEffectiveSpellDamage(state, opp, def, tier.damage) +
              (tier.scorchTargetHex ? 1 : 0);
            totalDmg += effDmg;
            if (effDmg >= opp.hp && effDmg > 0) lethalBonus += 50;
          }
          if (totalDmg > 0) {
            hexScores.push({ hexId, score: totalDmg * 3.2 + lethalBonus + scorchBonus });
          }
        }
        if (hexScores.length === 0) continue;
        if (hexScores.length < maxTargets && tierIndex > 0) continue;
        hexScores.sort((a, b) => b.score - a.score);
        const picked = hexScores.slice(0, maxTargets);
        const totalScore = picked.reduce((s, h) => s + h.score, 0);
        if (!best || totalScore > best.score) {
          best = {
            score: totalScore,
            action: {
              type: 'CAST_ATTACK_SPELL',
              spellInstanceId: card.instanceId,
              tierIndex,
              targetHexIds: picked.map((p) => p.hexId),
            },
          };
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
      return { score, action: { type: 'COLLECT', discardInstanceId: discardId } };
    }
    return { score, action: { type: 'COLLECT' } };
  }

  if (!tile.canCollectMarket) return null;
  const marketCard = state.market[hexId];
  if (!marketCard) return null;
  const def = getCardDef(marketCard.cardId);

  let sacrificeId: string | undefined;
  if (def.kind === 'ATTACK_SPELL' || def.kind === 'CONVERSION_SPELL') {
    if (!canAffordCost(state.turn.resourcePool, def.collectCost)) return null;
    if (def.sacrificeSpellLevel !== undefined) {
      const candidates = owned.filter((c) => {
        const d = getCardDef(c.cardId);
        return isSpellCardDef(d) && d.level === def.sacrificeSpellLevel;
      });
      if (candidates.length === 0) return null;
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
    return { score: cardScore, action: { type: 'COLLECT', discardInstanceId: discardId } };
  }

  return {
    score: cardScore,
    action: {
      type: 'COLLECT',
      ...(sacrificeId ? { sacrificeSpellInstanceId: sacrificeId } : {}),
    },
  };
}

function buildProtectAction(
  state: ClientGameState,
  bot: ProjectedPlayerState,
  firstCursedId: string,
): GameAction {
  const hasOcto = bot.companion?.cardId === 'COMP_POLPO_OCCULTO';
  const hasSwamp = bot.companion?.cardId === 'COMP_MOSTRO_PALUDE';
  let targetHexId: HexId | undefined;
  if (hasOcto) {
    const opponents = state.players.filter((p) => !p.eliminated && p.id !== bot.id);
    let bestCount = 0;
    for (const adj of getAdjacentHexIds(bot.hexId, state.activeHexIds)) {
      const count = opponents.filter((o) => o.hexId === adj).length;
      if (count > bestCount) {
        bestCount = count;
        targetHexId = adj;
      }
    }
  }
  return {
    type: 'PROTECT',
    ...(hasSwamp ? { removeAllCursed: true } : { poolItemId: firstCursedId }),
    ...(targetHexId ? { targetHexId } : {}),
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
      for (const hexId of state.activeHexIds) {
        if (!isHexInRange(bot.hexId, hexId, 'R0_1')) continue;
        const count = opponents.filter((o) => o.hexId === hexId).length;
        if (count > bestCount) {
          bestCount = count;
          bestHex = hexId;
        }
      }
      if (bestHex) {
        return { type: 'USE_SHADOW_ABILITY', targetHexId: bestHex };
      }
    }
    if (bot.characterId === 'FROST') {
      const adj = getAdjacentHexIds(bot.hexId, state.activeHexIds);
      const targetHex = adj.find((h) =>
        opponents.some((o) => o.hexId === h && !o.frozen),
      );
      if (targetHex) {
        return { type: 'USE_SHADOW_ABILITY', targetHexId: targetHex };
      }
    }
    if (bot.characterId === 'TALON') {
      const hasSameHexOpp = opponents.some((o) => o.hexId === bot.hexId && !o.stunned);
      if (hasSameHexOpp) {
        return { type: 'USE_SHADOW_ABILITY' };
      }
    }
    if (bot.characterId === 'ASHE') {
      const adj = getAdjacentHexIds(bot.hexId, state.activeHexIds);
      const targetHex =
        adj.find((h) => opponents.some((o) => o.hexId === h)) ?? adj[0];
      if (targetHex) {
        return { type: 'USE_SHADOW_ABILITY', targetHexId: targetHex };
      }
    }
    if (bot.characterId === 'DREAD' && bot.fortifyCharges === 0) {
      return { type: 'USE_SHADOW_ABILITY' };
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

  if (state.turn.actionPoints <= 0) {
    return { type: 'END_PHASE_2' };
  }

  // 3. Cast an Attack Spell if we have a good target right now
  const attackNow = findBestAttackAction(state, bot, bot.hexId);
  if (attackNow && attackNow.score > 0) {
    return attackNow.action;
  }

  // 4. Cast useful Conversion Spells
  const hasRaven = bot.companion?.cardId === 'COMP_CORVO_CURATIVO';
  for (const card of owned) {
    if (state.turn.castCardInstanceIdsThisTurn.includes(card.instanceId)) continue;
    const def = getCardDef(card.cardId);
    if (def.kind !== 'CONVERSION_SPELL') continue;
    const convDef = def as ConversionSpellCardDef;

    const canRavenHeal = (consumedIds: string[], producesOrb: boolean): boolean => {
      if (!hasRaven || bot.hp >= bot.maxHp) return false;
      const otherOrb = state.turn.resourcePool.some(
        (i) => !consumedIds.includes(i.id) && isOrb(i.resource),
      );
      return otherOrb || producesOrb;
    };

    if (convDef.conversionKind === 'CURSED_TO_GEM') {
      const crystal = state.turn.resourcePool.find((i) => i.resource === 'CURSED_CRYSTAL');
      if (crystal) {
        return {
          type: 'CAST_CONVERSION_SPELL',
          spellInstanceId: card.instanceId,
          sourcePoolItemId: crystal.id,
          targetResource: 'RED_GEM',
          ...(canRavenHeal([crystal.id], false) ? { ravenSpendOrb: true } : {}),
        };
      }
    } else if (convDef.conversionKind === 'DUPLICATE_GEM' && state.turn.actionPoints >= 2) {
      const gem = state.turn.resourcePool.find((i) => isGem(i.resource));
      if (gem) {
        return {
          type: 'CAST_CONVERSION_SPELL',
          spellInstanceId: card.instanceId,
          sourcePoolItemId: gem.id,
          ...(canRavenHeal([gem.id], false) ? { ravenSpendOrb: true } : {}),
        };
      }
    } else if (convDef.conversionKind === 'ORB_TO_GEM' && state.turn.actionPoints >= 2) {
      const hasAttacks = owned.some((c) => getCardDef(c.cardId).kind === 'ATTACK_SPELL');
      const orb = state.turn.resourcePool.find((i) => isOrb(i.resource));
      if (hasAttacks && orb) {
        return {
          type: 'CAST_CONVERSION_SPELL',
          spellInstanceId: card.instanceId,
          sourcePoolItemId: orb.id,
          ...(canRavenHeal([orb.id], false) ? { ravenSpendOrb: true } : {}),
        };
      }
    } else if (
      convDef.conversionKind === 'TWO_ORBS_TO_GEM_FORTIFY' &&
      bot.fortifyCharges === 0
    ) {
      const orbs = state.turn.resourcePool.filter((i) => isOrb(i.resource));
      if (orbs.length >= 2) {
        return {
          type: 'CAST_CONVERSION_SPELL',
          spellInstanceId: card.instanceId,
          sourcePoolItemId: orbs[0]!.id,
          secondSourcePoolItemId: orbs[1]!.id,
          targetResource: 'RED_GEM',
          ...(canRavenHeal([orbs[0]!.id, orbs[1]!.id], false) ? { ravenSpendOrb: true } : {}),
        };
      }
    } else if (
      convDef.conversionKind === 'SHADOW_TO_GEM_FORTIFY' &&
      bot.fortifyCharges === 0 &&
      bot.shadowEnergy >= shadowCap
    ) {
      const sh = state.turn.resourcePool.find((i) => i.resource === 'SHADOW_FRAGMENT');
      if (sh) {
        return {
          type: 'CAST_CONVERSION_SPELL',
          spellInstanceId: card.instanceId,
          sourcePoolItemId: sh.id,
          targetResource: 'RED_GEM',
          ...(canRavenHeal([sh.id], false) ? { ravenSpendOrb: true } : {}),
        };
      }
    }
  }

  // 5. Protect against lethal or heavy Cursed Crystals
  const cursedItems = state.turn.resourcePool.filter(
    (i) => i.resource === 'CURSED_CRYSTAL',
  );
  if (
    cursedItems.length > 0 &&
    (cursedItems.length >= bot.hp ||
      (cursedItems.length >= 2 && bot.hp <= 12) ||
      (bot.companion?.cardId === 'COMP_MOSTRO_PALUDE' && cursedItems.length >= 2))
  ) {
    return buildProtectAction(state, bot, cursedItems[0]!.id);
  }

  // 6. Collect a valuable card on our current hex
  const collectNow = findCollectActionAtHex(state, bot, bot.hexId);
  if (collectNow && collectNow.score >= 3.0) {
    return collectNow.action;
  }

  // 7. Travel tactically (only if NOT Frozen!)
  if (!bot.frozen) {
    const maxSteps = bot.companion?.cardId === 'COMP_TOPO_SAETTA' ? 2 : 1;
    const scoreHexPosition = (hexId: HexId): number => {
      let score = 0;

      if (hexId !== bot.hexId && state.turn.actionPoints >= 2) {
        const atk = findBestAttackAction(state, bot, hexId);
        if (atk) score += atk.score * 1.1;

        const col = findCollectActionAtHex(state, bot, hexId);
        if (col) score += col.score * 1.5;
      }

      // Avoid traveling onto Scorched hexes unless we own Ferret Prowler
      if (
        hexId !== bot.hexId &&
        state.scorchedHexes[hexId] &&
        bot.companion?.cardId !== 'COMP_FURETTO_PREDATORE'
      ) {
        score -= bot.hp <= 2 ? 100 : 4.5;
      }

      if (
        bot.characterId === 'HAZE' &&
        bot.form === 'SHADOW' &&
        bot.shadowEnergy === SHADOW_FORM_SHADOW_CAP
      ) {
        const enemiesInR01 = opponents.filter((o) => isHexInRange(hexId, o.hexId, 'R0_1')).length;
        score += enemiesInR01 * 18;
      }

      if (bot.companion?.cardId === 'COMP_TARTARUGA_FRANTUMANTE') {
        const enemiesHere = opponents.filter((o) => o.hexId === hexId).length;
        score += enemiesHere * 2.5;
      }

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

      const hasAttacks = owned.some((c) => getCardDef(c.cardId).kind === 'ATTACK_SPELL');
      if (hasAttacks && opponents.length > 0) {
        const minDist = Math.min(...opponents.map((o) => hexIdDistance(hexId, o.hexId)));
        score += (3 - minDist) * 2.2;
      }

      return score;
    };

    const currentScore = scoreHexPosition(bot.hexId);
    let bestDest: HexId | null = null;
    let bestDestScore = currentScore + 1.0;

    for (const hexId of state.activeHexIds) {
      const d = hexIdDistance(bot.hexId, hexId);
      if (d < 1 || d > maxSteps) continue;
      const s = scoreHexPosition(hexId);
      if (s > bestDestScore) {
        bestDestScore = s;
        bestDest = hexId;
      }
    }

    if (bestDest) {
      return { type: 'TRAVEL', destinationHexId: bestDest };
    }
  }

  // 8. Reroll unproductive dice if we still have >= 2 AP
  if (state.turn.actionPoints >= 2) {
    const canRerollCursed = bot.companion?.cardId === 'COMP_PROCIONE_MALEDETTO';
    const rerollCandidates = state.turn.resourcePool.filter(
      (i) =>
        i.source === 'DIE' &&
        (i.resource !== 'CURSED_CRYSTAL' || canRerollCursed) &&
        !(i.resource === 'SHADOW_FRAGMENT' && bot.shadowEnergy < shadowCap),
    );
    if (rerollCandidates.length > 0) {
      return {
        type: 'REROLL',
        poolItemIds: rerollCandidates.map((i) => i.id),
      };
    }
  }

  // 9. Refresh an unwanted Market card if standing on a market hex with AP left and no attacks yet
  const tile = HEX_BY_ID[bot.hexId];
  const hasAttacks = owned.some((c) => getCardDef(c.cardId).kind === 'ATTACK_SPELL');
  if (
    tile.canRefreshMarket &&
    !hasAttacks &&
    state.turn.actionPoints >= 2 &&
    state.mainDeckCount > 0
  ) {
    return { type: 'REFRESH' };
  }

  // 10. Protect remaining Cursed Crystal if any AP left
  if (cursedItems.length > 0) {
    return buildProtectAction(state, bot, cursedItems[0]!.id);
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
