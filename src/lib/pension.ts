import { makeRng } from "./random.ts";
import type { Rng } from "./random.ts";

/** 연금복권720+. 번호는 앞자리 0 때문에 문자열 */
export interface PensionDraw {
  round: number;
  date: string; // YYYY-MM-DD (추첨일, KST)
  group: number; // 1등 조
  number: string; // 1등 6자리
  bonus: string; // 보너스 6자리 (모든 조)
}

export interface Ticket {
  group: number;
  number: string;
}

export interface PensionRound {
  round: number;
  drawDate: string;
  createdAt: string;
  picks: Ticket[]; // 추천: 같은 번호 1~5조
  control: Ticket[]; // 대조군: 조·번호 모두 랜덤 5장
}

export type Rank = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | "bonus";

export const GROUPS = [1, 2, 3, 4, 5];
export const PENSION_PRICE = 1000;

/** 1장당 당첨금. 연금식(1·2등, 보너스)은 세전 지급 총액 */
export const PRIZE: Record<Exclude<Rank, 0>, { label: string; total: number; text: string }> = {
  1: { label: "1등", total: 7_000_000 * 240, text: "월 700만원 × 20년" },
  2: { label: "2등", total: 1_000_000 * 120, text: "월 100만원 × 10년" },
  bonus: { label: "보너스", total: 1_000_000 * 120, text: "월 100만원 × 10년" },
  3: { label: "3등", total: 1_000_000, text: "100만원" },
  4: { label: "4등", total: 100_000, text: "10만원" },
  5: { label: "5등", total: 50_000, text: "5만원" },
  6: { label: "6등", total: 5_000, text: "5천원" },
  7: { label: "7등", total: 1_000, text: "1천원" },
};

/** 끝자리부터 연속으로 일치하는 개수 */
export function tailMatch(a: string, b: string): number {
  let n = 0;
  while (n < 6 && a[5 - n] === b[5 - n]) n++;
  return n;
}

/** 한 장이 여러 등위에 해당하면 가장 높은 것 하나만 지급 */
export function pensionRank(t: Ticket, d: PensionDraw): Rank {
  const m = tailMatch(t.number, d.number);
  if (m === 6) return t.group === d.group ? 1 : 2;
  if (t.number === d.bonus) return "bonus";
  return m === 0 ? 0 : ((8 - m) as Rank); // 5자리 → 3등 … 1자리 → 7등
}

const digits = (rng: Rng) => String(Math.floor(rng() * 1_000_000)).padStart(6, "0");

/** 당첨금이 정액이라 피해야 할 "인기 번호"가 없어, 회차를 시드로 한 난수를 그대로 사용 */
export function pensionPicks(round: number): Ticket[] {
  const number = digits(makeRng(round ^ 0x720720));
  return GROUPS.map((group) => ({ group, number }));
}

export function pensionControl(round: number): Ticket[] {
  const rng = makeRng(round ^ 0x5eed720);
  return GROUPS.map(() => ({ group: 1 + Math.floor(rng() * 5), number: digits(rng) }));
}

/** 자리별(앞→뒤) 0~9 출현 횟수 */
export function digitFrequency(numbers: string[]): number[][] {
  const f = Array.from({ length: 6 }, () => new Array<number>(10).fill(0));
  for (const s of numbers) for (let i = 0; i < 6; i++) f[i][Number(s[i])]++;
  return f;
}

const chiSquareOf = (f: number[][], rounds: number) =>
  f.flat().reduce((s, c) => s + (c - rounds / 10) ** 2 / (rounds / 10), 0);

/** 1등 번호의 숫자 치우침이 순수 무작위에서도 흔한지 모의실험으로 확인 */
export function digitUniformity(numbers: string[], trials = 1000) {
  const chiSquare = chiSquareOf(digitFrequency(numbers), numbers.length);
  const rng = makeRng(1);
  let extreme = 0;
  for (let t = 0; t < trials; t++) {
    const sim = numbers.map(() => digits(rng));
    if (chiSquareOf(digitFrequency(sim), sim.length) >= chiSquare) extreme++;
  }
  return { chiSquare, pValue: extreme / trials };
}
