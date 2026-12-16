export type Rng = () => number;

/** 시드가 같으면 같은 수열 (mulberry32) */
export function makeRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(items: T[], rng: Rng): T[] {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const ALL_NUMBERS = Array.from({ length: 45 }, (_, i) => i + 1);

export const byValue = (a: number, b: number) => a - b;

export function sample6(pool: number[], rng: Rng): number[] {
  return shuffle(pool, rng).slice(0, 6).sort(byValue);
}
