import type { Draw } from "./types.ts";

export const TICKET_PRICE = 1000;

export function matchCount(pick: number[], draw: Draw): number {
  return pick.filter((n) => draw.numbers.includes(n)).length;
}

/** 1~5 = 등수, 0 = 낙첨 */
export function rankOf(pick: number[], draw: Draw): number {
  const m = matchCount(pick, draw);
  if (m === 6) return 1;
  if (m === 5) return pick.includes(draw.bonus) ? 2 : 3;
  if (m === 4) return 4;
  if (m === 3) return 5;
  return 0;
}

export function prizeOf(rank: number, draw: Draw): number {
  return rank === 0 ? 0 : draw.prizes[rank - 1];
}

const C = (n: number, k: number) => {
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return Math.round(r);
};

const TOTAL = C(45, 6);

/** 한 게임이 m개 이상 맞을 이론 확률 */
export function atLeast(m: number): number {
  let ways = 0;
  for (let k = m; k <= 6; k++) ways += C(6, k) * C(39, 6 - k);
  return ways / TOTAL;
}

export const THEORY = {
  avgMatch: 36 / 45,
  hit5: atLeast(3),
  hit4: atLeast(4),
  // 3등 이상 = 5개 이상 일치 (2·3등 포함)
  hit3: atLeast(5),
};
