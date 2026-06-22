/** Injectable random source for tile spawning (defaults to `Math.random`). */
export type Rng = () => number;

let rng: Rng = () => Math.random();

export function getRng(): Rng {
  return rng;
}

export function setRng(source: Rng): void {
  rng = source;
}

export function resetRng(): void {
  rng = () => Math.random();
}

/** Mulberry32 PRNG — same algorithm used by the e2e test harness. */
export function createMulberry32(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
