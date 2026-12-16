import { describe, expect, it } from "vitest";
import { addNextRound } from "../scripts/plan.ts";
import { parseDraws } from "../scripts/source.ts";
import { atLeast, rankOf } from "../src/lib/score.ts";
import { backtest } from "../src/lib/stats.ts";
import { controlPicks, generatePicks, isPopular } from "../src/lib/strategy.ts";
import type { Draw } from "../src/lib/types.ts";

const draw = (round: number, numbers: number[], bonus: number, date = "2026-12-12"): Draw => ({
  round, date, numbers, bonus, prizes: [1e9, 5e7, 1.5e6, 50_000, 5_000],
});
const D = draw(1, [1, 2, 3, 4, 5, 6], 7);

describe("등수 판정", () => {
  it.each([
    [[1, 2, 3, 4, 5, 6], 1],
    [[1, 2, 3, 4, 5, 7], 2],
    [[1, 2, 3, 4, 5, 8], 3],
    [[1, 2, 3, 4, 7, 8], 4],
    [[1, 2, 3, 7, 8, 9], 5],
    [[1, 2, 7, 8, 9, 10], 0],
  ])("%j → %i", (pick, rank) => expect(rankOf(pick, D)).toBe(rank));

  it("이론 확률", () => expect(atLeast(6)).toBeCloseTo(1 / 8_145_060, 12));
});

describe("추천 규칙", () => {
  const previous = [24, 33, 36, 39, 41, 43];

  it("여러 회차에서 제약을 지킨다", () => {
    for (let round = 1255; round < 1355; round++) {
      const games = generatePicks(round, previous);
      expect(games).toHaveLength(10);
      const use = new Map<number, number>();
      for (const g of games) {
        expect(new Set(g).size).toBe(6);
        expect(isPopular(g, previous)).toBe(false);
        for (const n of g) use.set(n, (use.get(n) ?? 0) + 1);
      }
      expect(use.size).toBe(45);
      expect(Math.max(...use.values())).toBeLessThanOrEqual(2);
      games.forEach((a, i) =>
        games.slice(i + 1).forEach((b) => expect(a.filter((n) => b.includes(n)).length).toBeLessThanOrEqual(1)),
      );
    }
  });

  it("같은 회차는 같은 결과", () => {
    expect(generatePicks(1255, previous)).toEqual(generatePicks(1255, previous));
    expect(controlPicks(1255)).toEqual(controlPicks(1255));
  });
});

describe("다음 회차 추가", () => {
  const draws = [draw(1, [1, 9, 17, 25, 33, 41], 7)];

  it("마감 전에 한 번만 만들고 덮어쓰지 않는다", () => {
    const first = addNextRound(draws, [], new Date("2026-12-13T00:00:00Z"));
    expect(first).toMatchObject([{ round: 2, drawDate: "2026-12-19" }]);
    expect(addNextRound(draws, first, new Date("2026-12-14T00:00:00Z"))).toBe(first);
  });

  it("판매 마감 뒤에는 만들지 않는다", () => {
    expect(addNextRound(draws, [], new Date("2026-12-19T20:00:00+09:00"))).toEqual([]);
  });
});

it("백테스트는 미래 데이터를 쓰지 않는다", () => {
  const base = Array.from({ length: 6 }, (_, i) => draw(i + 1, [1 + i, 9 + i, 17 + i, 25 + i, 33 + i, 39 + i], 45));
  const changed = base.map((d) => (d.round === 6 ? draw(6, [2, 3, 5, 7, 11, 13], 44) : d));
  const collect = (draws: Draw[]) => {
    const seen: string[] = [];
    backtest(draws, 2, 1, (key, round, games) => seen.push(JSON.stringify([key, round, games])));
    return seen;
  };
  // 6회 결과를 바꿔도 6회까지 고른 번호는 동일해야 함
  expect(collect(changed)).toEqual(collect(base));
});

it("이상한 응답은 거부한다", () => {
  expect(() => parseDraws({ data: { list: [] } })).toThrow();
  const row = { ltEpsd: 1, ltRflYmd: "20021207", tm1WnNo: 1, tm2WnNo: 1, tm3WnNo: 3, tm4WnNo: 4, tm5WnNo: 5, tm6WnNo: 6, bnsWnNo: 7, rnk1WnAmt: 0, rnk2WnAmt: 0, rnk3WnAmt: 0, rnk4WnAmt: 0, rnk5WnAmt: 0 };
  expect(() => parseDraws({ data: { list: [row] } })).toThrow("중복");
});
