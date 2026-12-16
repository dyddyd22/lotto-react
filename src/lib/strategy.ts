import { ALL_NUMBERS, byValue, makeRng, sample6, shuffle } from "./random.ts";
import type { Rng } from "./random.ts";

export const GAMES = 10;
export const STRATEGY = "coverage-v1";

const overlap = (a: number[], b: number[]) => a.filter((n) => b.includes(n)).length;

/**
 * 남들이 많이 고르는 모양인지 검사 (nums 는 오름차순).
 * 당첨 확률과는 무관하고, 당첨됐을 때 나눠 갖는 사람을 줄이려는 목적.
 */
export function isPopular(nums: number[], previous: number[]): boolean {
  if (nums[5] <= 31) return true; // 생일 조합
  const step = nums[1] - nums[0];
  if (nums.every((n, i) => i === 0 || n - nums[i - 1] === step)) return true; // 등차수열
  if (nums.some((n, i) => i >= 2 && n - nums[i - 2] === 2)) return true; // 3연속
  return overlap(nums, previous) >= 4; // 직전 당첨번호 따라 사기
}

/**
 * 10게임: 45개 번호 전부 사용, 번호당 최대 2게임, 게임끼리 겹침 최대 1개.
 */
export function coveragePicks(previous: number[], rng: Rng): number[][] {
  for (let attempt = 0; attempt < 100_000; attempt++) {
    const extra = shuffle(ALL_NUMBERS, rng).slice(0, GAMES * 6 - 45);
    const slots = shuffle([...ALL_NUMBERS, ...extra], rng);
    const games: number[][] = [];
    for (let i = 0; i < GAMES; i++) {
      const g = slots.slice(i * 6, i * 6 + 6).sort(byValue);
      if (new Set(g).size < 6 || isPopular(g, previous)) break;
      if (games.some((other) => overlap(g, other) > 1)) break;
      games.push(g);
    }
    if (games.length === GAMES) return games;
  }
  throw new Error("조건에 맞는 조합을 만들지 못했습니다");
}

/** 추첨 회차를 시드로 사용해 누구나 같은 결과를 재현할 수 있음 */
export function generatePicks(round: number, previous: number[]): number[][] {
  return coveragePicks(previous, makeRng(round));
}

/** 대조군: 아무 조건 없는 랜덤 */
export function controlPicks(round: number): number[][] {
  const rng = makeRng(round ^ 0x5eed5eed);
  return Array.from({ length: GAMES }, () => sample6(ALL_NUMBERS, rng));
}
