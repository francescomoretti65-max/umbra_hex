import { nextInt } from './rng.js';
import type {
  CostResourceKind,
  DieColor,
  PoolItem,
  ResourceCost,
  ResourceType,
} from './types.js';

export const DIE_FACES: Readonly<Record<DieColor, readonly ResourceType[]>> = {
  RED: [
    'RED_GEM',
    'RED_GEM',
    'RED_ORB',
    'RED_ORB',
    'SHADOW_FRAGMENT',
    'CURSED_CRYSTAL',
  ],
  BLUE: [
    'BLUE_GEM',
    'BLUE_GEM',
    'BLUE_ORB',
    'BLUE_ORB',
    'SHADOW_FRAGMENT',
    'CURSED_CRYSTAL',
  ],
  PURPLE: [
    'PURPLE_GEM',
    'PURPLE_GEM',
    'PURPLE_ORB',
    'PURPLE_ORB',
    'SHADOW_FRAGMENT',
    'CURSED_CRYSTAL',
  ],
};

export const INITIAL_DICE_COLORS: readonly DieColor[] = [
  'RED',
  'RED',
  'BLUE',
  'BLUE',
  'PURPLE',
];

export const RESOURCE_LABELS_IT: Readonly<Record<ResourceType, string>> = {
  RED_GEM: 'Gemma Rossa',
  BLUE_GEM: 'Gemma Blu',
  PURPLE_GEM: 'Gemma Viola',
  RED_ORB: 'Sfera Rossa',
  BLUE_ORB: 'Sfera Blu',
  PURPLE_ORB: 'Sfera Viola',
  SHADOW_FRAGMENT: 'Frammento Ombra',
  CURSED_CRYSTAL: 'Cristallo Maledetto',
};

export function rollDieFace(
  dieColor: DieColor,
  rngState: number,
): { readonly face: ResourceType; readonly nextRngState: number } {
  const faces = DIE_FACES[dieColor];
  const step = nextInt(rngState, faces.length);
  return {
    face: faces[step.value]!,
    nextRngState: step.nextState,
  };
}

export function rollInitialDice(
  rngState: number,
  diceCount = INITIAL_DICE_COLORS.length,
): {
  readonly items: PoolItem[];
  readonly nextRngState: number;
} {
  const items: PoolItem[] = [];
  let current = rngState;
  const count = Math.max(0, Math.min(INITIAL_DICE_COLORS.length, diceCount));
  for (let i = 0; i < count; i++) {
    const color = INITIAL_DICE_COLORS[i]!;
    const rolled = rollDieFace(color, current);
    current = rolled.nextRngState;
    items.push({
      id: `die-${i}`,
      source: 'DIE',
      dieColor: color,
      resource: rolled.face,
    });
  }
  return { items, nextRngState: current };
}

export function isGem(resource: ResourceType): boolean {
  return (
    resource === 'RED_GEM' ||
    resource === 'BLUE_GEM' ||
    resource === 'PURPLE_GEM'
  );
}

export function isOrb(resource: ResourceType): boolean {
  return (
    resource === 'RED_ORB' ||
    resource === 'BLUE_ORB' ||
    resource === 'PURPLE_ORB'
  );
}

export function gemToSameColorOrb(resource: ResourceType): ResourceType | null {
  switch (resource) {
    case 'RED_GEM':
      return 'RED_ORB';
    case 'BLUE_GEM':
      return 'BLUE_ORB';
    case 'PURPLE_GEM':
      return 'PURPLE_ORB';
    default:
      return null;
  }
}

export function orbToSameColorGem(resource: ResourceType): ResourceType | null {
  switch (resource) {
    case 'RED_ORB':
      return 'RED_GEM';
    case 'BLUE_ORB':
      return 'BLUE_GEM';
    case 'PURPLE_ORB':
      return 'PURPLE_GEM';
    default:
      return null;
  }
}

export function canResourceSatisfy(
  resource: ResourceType,
  requirement: CostResourceKind,
): boolean {
  switch (requirement) {
    case 'RED_GEM':
      return resource === 'RED_GEM' || resource === 'PURPLE_GEM';
    case 'BLUE_GEM':
      return resource === 'BLUE_GEM' || resource === 'PURPLE_GEM';
    case 'ANY_GEM':
      return isGem(resource);
    case 'RED_ORB':
      return resource === 'RED_ORB' || resource === 'PURPLE_ORB';
    case 'BLUE_ORB':
      return resource === 'BLUE_ORB' || resource === 'PURPLE_ORB';
    case 'ANY_ORB':
      return isOrb(resource);
    case 'SHADOW_FRAGMENT':
      return resource === 'SHADOW_FRAGMENT';
    case 'CURSED_CRYSTAL':
      return resource === 'CURSED_CRYSTAL';
  }
}

export interface PaymentSolution {
  readonly ok: true;
  readonly spentItemIds: readonly string[];
  readonly spentRedGem: boolean;
  readonly spentBlueGem: boolean;
}

export interface PaymentFailure {
  readonly ok: false;
  readonly reason: string;
}

export type PaymentResult = PaymentSolution | PaymentFailure;

/**
 * Expands a ResourceCost into an ordered list of individual slots, most constrained first.
 */
function expandCostSlots(cost: ResourceCost): CostResourceKind[] {
  const order: readonly CostResourceKind[] = [
    'CURSED_CRYSTAL',
    'SHADOW_FRAGMENT',
    'RED_GEM',
    'BLUE_GEM',
    'RED_ORB',
    'BLUE_ORB',
    'ANY_GEM',
    'ANY_ORB',
  ];
  const slots: CostResourceKind[] = [];
  for (const kind of order) {
    const count = cost[kind] ?? 0;
    for (let i = 0; i < count; i++) {
      slots.push(kind);
    }
  }
  return slots;
}

/**
 * Priority score for auto-selecting items (lower score = spend first).
 * Prefers exact non-wild colors over purple wilds, and tokens over rerollable dice.
 */
function itemSpendPriority(item: PoolItem, req: CostResourceKind): number {
  const isWild = item.resource === 'PURPLE_GEM' || item.resource === 'PURPLE_ORB';
  const isExact = item.resource === req;
  const sourcePenalty = item.source === 'TOKEN' ? 0 : 10;
  const wildPenalty = isWild ? 100 : 0;
  const exactBonus = isExact ? 0 : 20;
  return wildPenalty + exactBonus + sourcePenalty;
}

function computeSpentGemFlags(
  assignments: readonly { readonly req: CostResourceKind; readonly item: PoolItem }[],
): { readonly spentRedGem: boolean; readonly spentBlueGem: boolean } {
  let spentRedGem = false;
  let spentBlueGem = false;
  for (const { req, item } of assignments) {
    if (req === 'RED_GEM') {
      spentRedGem = true;
    } else if (req === 'BLUE_GEM') {
      spentBlueGem = true;
    } else if (req === 'ANY_GEM') {
      if (item.resource === 'RED_GEM') {
        spentRedGem = true;
      } else if (item.resource === 'BLUE_GEM') {
        spentBlueGem = true;
      } else if (item.resource === 'PURPLE_GEM') {
        spentRedGem = true;
        spentBlueGem = true;
      }
    }
  }
  return { spentRedGem, spentBlueGem };
}

/**
 * Solves resource payment using backtracking (cost sizes are tiny: 0..4 items).
 * If `explicitItemIds` is provided, verifies that exact subset satisfies the cost.
 */
export function solveResourcePayment(
  pool: readonly PoolItem[],
  cost: ResourceCost,
  explicitItemIds?: readonly string[],
): PaymentResult {
  const slots = expandCostSlots(cost);
  if (slots.length === 0) {
    if (explicitItemIds && explicitItemIds.length > 0) {
      return { ok: false, reason: 'Nessuna risorsa richiesta per questo costo.' };
    }
    return { ok: true, spentItemIds: [], spentRedGem: false, spentBlueGem: false };
  }

  let candidates: PoolItem[];
  if (explicitItemIds !== undefined) {
    if (explicitItemIds.length !== slots.length) {
      return {
        ok: false,
        reason: `Servono esattamente ${slots.length} risorse per pagare questo costo.`,
      };
    }
    const seen = new Set<string>();
    candidates = [];
    for (const id of explicitItemIds) {
      if (seen.has(id)) {
        return { ok: false, reason: 'Risorsa duplicata nella selezione di pagamento.' };
      }
      seen.add(id);
      const found = pool.find((p) => p.id === id);
      if (!found) {
        return { ok: false, reason: 'Una delle risorse selezionate non è nella tua Riserva.' };
      }
      candidates.push(found);
    }
  } else {
    candidates = [...pool];
  }

  if (candidates.length < slots.length) {
    return { ok: false, reason: 'Risorse insufficienti nella tua Riserva.' };
  }

  const used = new Array<boolean>(candidates.length).fill(false);
  const assignments: { req: CostResourceKind; item: PoolItem }[] = [];

  function backtrack(slotIdx: number): boolean {
    if (slotIdx === slots.length) {
      return true;
    }
    const req = slots[slotIdx]!;
    const matchingIndices: number[] = [];
    for (let i = 0; i < candidates.length; i++) {
      if (!used[i] && canResourceSatisfy(candidates[i]!.resource, req)) {
        matchingIndices.push(i);
      }
    }
    matchingIndices.sort(
      (a, b) =>
        itemSpendPriority(candidates[a]!, req) - itemSpendPriority(candidates[b]!, req),
    );
    for (const idx of matchingIndices) {
      used[idx] = true;
      assignments.push({ req, item: candidates[idx]! });
      if (backtrack(slotIdx + 1)) {
        return true;
      }
      assignments.pop();
      used[idx] = false;
    }
    return false;
  }

  if (!backtrack(0)) {
    return { ok: false, reason: 'Risorse insufficienti per soddisfare il costo richiesto.' };
  }

  const flags = computeSpentGemFlags(assignments);
  return {
    ok: true,
    spentItemIds: assignments.map((a) => a.item.id),
    spentRedGem: flags.spentRedGem,
    spentBlueGem: flags.spentBlueGem,
  };
}

export function canAffordCost(pool: readonly PoolItem[], cost: ResourceCost): boolean {
  return solveResourcePayment(pool, cost).ok;
}

export function removePoolItems(
  pool: readonly PoolItem[],
  idsToRemove: readonly string[],
): PoolItem[] {
  const toRemove = new Set(idsToRemove);
  return pool.filter((item) => !toRemove.has(item.id));
}
