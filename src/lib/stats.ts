import { matchCount } from "./score.ts";
import { ALL_NUMBERS, byValue, makeRng, sample6 } from "./random.ts";
import type { Rng } from "./random.ts";
import { GAMES, coveragePicks } from "./strategy.ts";
import type { Draw, StrategyResult } from "./types.ts";

export function frequency(draws: Draw[]): number[] {
  const f = new Array<number>(45).fill(0);
  for (const d of draws) for (const n of d.numbers) f[n - 1]++;
  return f;
}

function chiSquareOf(freq: number[], rounds: number): number {
  const expected = (rounds * 6) / 45;
  return freq.reduce((s, c) => s + (c - expected) ** 2 / expected, 0);
}

/** 번호 빈도의 치우침이 순수 무작위에서도 흔한지 모의실험으로 확인 */
export function uniformityTest(draws: Draw[], trials = 2000) {
  const chiSquare = chiSquareOf(frequency(draws), draws.length);
  const rng = makeRng(1);
  const pool = ALL_NUMBERS.slice();
  let atLeastAsExtreme = 0;
  for (let t = 0; t < trials; t++) {
    const f = new Array<number>(45).fill(0);
    for (let r = 0; r < draws.length; r++) {
      for (let i = 0; i < 6; i++) {
        const j = i + Math.floor(rng() * (45 - i));
        [pool[i], pool[j]] = [pool[j], pool[i]];
        f[pool[i] - 1]++;
      }
    }
    if (chiSquareOf(f, draws.length) >= chiSquare) atLeastAsExtreme++;
  }
  return { chiSquare, pValue: atLeastAsExtreme / trials };
}

// ----- 백테스트 -----

export interface History {
  freq: number[];
  previous: number[];
}

/** 기존 lotto.js 방식: 빈도 가중 추출 + 흔한 당첨 패턴 검증 */
function legacyPick(freq: number[], rng: Rng): number[] {
  const draw = () => {
    const pool = ALL_NUMBERS.slice();
    const out: number[] = [];
    for (let i = 0; i < 6; i++) {
      let r = rng() * pool.reduce((s, n) => s + freq[n - 1], 0);
      let k = 0;
      while (k < pool.length - 1 && (r -= freq[pool[k] - 1]) > 0) k++;
      out.push(pool.splice(k, 1)[0]);
    }
    return out.sort(byValue);
  };
  for (let t = 0; t < 200; t++) {
    const nums = draw();
    const sum = nums.reduce((s, n) => s + n, 0);
    const odd = nums.filter((n) => n % 2).length;
    const low = nums.filter((n) => n <= 22).length;
    const triple = nums.some((n, i) => i >= 2 && n - nums[i - 2] === 2);
    const ends = nums.map((n) => n % 10);
    const sameEnd = ends.some((e) => ends.filter((x) => x === e).length > 3);
    if (sum >= 100 && sum <= 175 && odd >= 2 && odd <= 4 && low >= 2 && low <= 4 && !triple && !sameEnd)
      return nums;
  }
  return draw();
}

const ranked = (freq: number[]) => ALL_NUMBERS.slice().sort((a, b) => freq[b - 1] - freq[a - 1] || a - b);
const tenGames = (make: () => number[]) => Array.from({ length: GAMES }, make);

export const STRATEGIES: { key: string; label: string; pick: (h: History, rng: Rng) => number[][] }[] = [
  { key: "coverage", label: "이번 추천 규칙", pick: (h, rng) => coveragePicks(h.previous, rng) },
  { key: "hot", label: "핫넘버 (상위 15개)", pick: (h, rng) => { const p = ranked(h.freq).slice(0, 15); return tenGames(() => sample6(p, rng)); } },
  { key: "cold", label: "콜드넘버 (하위 15개)", pick: (h, rng) => { const p = ranked(h.freq).slice(-15); return tenGames(() => sample6(p, rng)); } },
  { key: "legacy", label: "빈도 가중 (기존 방식)", pick: (h, rng) => tenGames(() => legacyPick(h.freq, rng)) },
  { key: "random", label: "순수 랜덤", pick: (_h, rng) => tenGames(() => sample6(ALL_NUMBERS, rng)) },
];

/**
 * 각 회차마다 "그 이전" 당첨 기록만 보고 번호를 골라 실제 결과와 대조.
 * onPick 은 테스트에서 고른 번호를 확인하는 용도.
 */
export function backtest(
  draws: Draw[],
  fromRound: number,
  repeats: number,
  onPick?: (key: string, round: number, games: number[][]) => void,
): StrategyResult[] {
  return STRATEGIES.map((s, si) => {
    let games = 0, match = 0, h5 = 0, h4 = 0, h3 = 0;
    for (let rep = 0; rep < repeats; rep++) {
      const rng = makeRng(1000 * (si + 1) + rep);
      const freq = new Array<number>(45).fill(0);
      let previous: number[] = [];
      for (const d of draws) {
        if (d.round >= fromRound) {
          const picked = s.pick({ freq, previous }, rng);
          onPick?.(s.key, d.round, picked);
          for (const g of picked) {
            const m = matchCount(g, d);
            games++;
            match += m;
            if (m >= 3) h5++;
            if (m >= 4) h4++;
            if (m >= 5) h3++;
          }
        }
        for (const n of d.numbers) freq[n - 1]++;
        previous = d.numbers;
      }
    }
    return { key: s.key, label: s.label, games, avgMatch: match / games, hit5: h5 / games, hit4: h4 / games, hit3: h3 / games };
  });
}
