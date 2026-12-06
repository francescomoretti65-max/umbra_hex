/**
 * Pure deterministic Mulberry32 PRNG.
 * All engine randomness flows through `rngState` stored inside FullGameState.
 */

export interface RngStep<T> {
  readonly value: T;
  readonly nextState: number;
}

export function normalizeSeed(seed: number): number {
  return seed >>> 0;
}

export function nextFloat(rngState: number): RngStep<number> {
  const s = (rngState + 0x6d2b79f5) >>> 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, nextState: s };
}

export function nextInt(rngState: number, maxExclusive: number): RngStep<number> {
  if (maxExclusive <= 1) {
    return { value: 0, nextState: rngState };
  }
  const step = nextFloat(rngState);
  return {
    value: Math.floor(step.value * maxExclusive),
    nextState: step.nextState,
  };
}

export function shuffle<T>(items: readonly T[], rngState: number): RngStep<T[]> {
  const copy = [...items];
  let current = rngState;
  for (let i = copy.length - 1; i > 0; i--) {
    const roll = nextInt(current, i + 1);
    current = roll.nextState;
    const j = roll.value;
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return { value: copy, nextState: current };
}
