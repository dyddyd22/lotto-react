import { pensionControl, pensionPicks } from "../src/lib/pension.ts";
import type { PensionDraw, PensionRound } from "../src/lib/pension.ts";
import { STRATEGY, controlPicks, generatePicks } from "../src/lib/strategy.ts";
import type { Draw, PickRound } from "../src/lib/types.ts";

const DAY = 86_400_000;

/** 판매 마감: 추첨일 토요일 20:00 KST */
export const salesClose = (drawDate: string) => Date.parse(`${drawDate}T20:00:00+09:00`);

export const nextDrawDate = (date: string) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + 7 * DAY).toISOString().slice(0, 10);

/**
 * 다음 회차 추천을 추가. 이미 있으면 그대로 두고(수정 금지),
 * 판매가 끝난 회차에는 뒤늦게 만들지 않음.
 */
export function addNextRound(draws: Draw[], rounds: PickRound[], now: Date): PickRound[] {
  const last = draws[draws.length - 1];
  const round = last.round + 1;
  const drawDate = nextDrawDate(last.date);
  if (rounds.some((r) => r.round === round) || now.getTime() >= salesClose(drawDate)) return rounds;
  return [
    ...rounds,
    {
      round,
      drawDate,
      createdAt: now.toISOString(),
      strategy: STRATEGY,
      picks: generatePicks(round, last.numbers),
      control: controlPicks(round),
    },
  ];
}

/** 연금복권 판매 마감: 추첨일 목요일 17:00 KST */
export const pensionClose = (drawDate: string) => Date.parse(`${drawDate}T17:00:00+09:00`);

export function addPensionRound(draws: PensionDraw[], rounds: PensionRound[], now: Date): PensionRound[] {
  const last = draws[draws.length - 1];
  const round = last.round + 1;
  const drawDate = nextDrawDate(last.date);
  if (rounds.some((r) => r.round === round) || now.getTime() >= pensionClose(drawDate)) return rounds;
  return [
    ...rounds,
    { round, drawDate, createdAt: now.toISOString(), picks: pensionPicks(round), control: pensionControl(round) },
  ];
}
