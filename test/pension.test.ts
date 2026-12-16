import { describe, expect, it } from "vitest";
import { addPensionRound } from "../scripts/plan.ts";
import { parsePension } from "../scripts/source.ts";
import { pensionControl, pensionPicks, pensionRank } from "../src/lib/pension.ts";
import type { PensionDraw } from "../src/lib/pension.ts";

const D: PensionDraw = { round: 1, date: "2026-12-10", group: 4, number: "012345", bonus: "999995" };

describe("연금복권 등수 판정", () => {
  it.each([
    [4, "012345", 1],
    [1, "012345", 2],
    [4, "999995", "bonus"], // 끝자리 7등 조건도 맞지만 높은 쪽만
    [4, "912345", 3],
    [4, "992345", 4],
    [4, "999345", 5],
    [4, "999945", 6],
    [4, "000005", 7],
    [4, "012340", 0], // 앞에서 맞는 것은 인정하지 않음
  ])("%i조 %s → %s", (group, number, rank) => expect(pensionRank({ group, number }, D)).toBe(rank));
});

describe("연금복권 추천", () => {
  it("같은 번호의 1~5조, 6자리, 재현 가능", () => {
    for (let round = 346; round < 446; round++) {
      const picks = pensionPicks(round);
      expect(picks.map((t) => t.group)).toEqual([1, 2, 3, 4, 5]);
      expect(new Set(picks.map((t) => t.number)).size).toBe(1);
      for (const t of [...picks, ...pensionControl(round)]) expect(t.number).toMatch(/^\d{6}$/);
      expect(pensionPicks(round)).toEqual(picks);
    }
  });

  it("목요일 17시 전에 한 번만 만든다", () => {
    const first = addPensionRound([D], [], new Date("2026-12-17T16:59:00+09:00"));
    expect(first).toMatchObject([{ round: 2, drawDate: "2026-12-17" }]);
    expect(addPensionRound([D], first, new Date("2026-12-11T00:00:00Z"))).toBe(first);
    expect(addPensionRound([D], [], new Date("2026-12-17T17:00:00+09:00"))).toEqual([]);
  });
});

it("연금복권의 이상한 응답은 거부한다", () => {
  expect(() => parsePension({ data: { result: [] } })).toThrow();
  const row = { psltEpsd: 1, psltRflYmd: "20200507", wnBndNo: "4", wnRnkVl: "16213", bnsRnkVl: "278239" };
  expect(() => parsePension({ data: { result: [row] } })).toThrow("이상");
});
