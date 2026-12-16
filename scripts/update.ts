import { mkdir, readFile, writeFile } from "node:fs/promises";
import { backtest, frequency, uniformityTest } from "../src/lib/stats.ts";
import type { PensionDraw, PensionRound } from "../src/lib/pension.ts";
import type { Analysis, Draw, PickRound } from "../src/lib/types.ts";
import { addNextRound, addPensionRound, nextDrawDate, pensionClose, salesClose } from "./plan.ts";
import { fetchDraws, fetchPension } from "./source.ts";

const DIR = new URL("../public/data/", import.meta.url);
const BACKTEST_FROM = 101;
const BACKTEST_REPEATS = 20;

async function read<T>(name: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await readFile(new URL(name, DIR), "utf8")) as T;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return fallback;
    throw e;
  }
}

const write = (name: string, value: unknown) => writeFile(new URL(name, DIR), JSON.stringify(value) + "\n");

/** 과거 기록이 줄거나 바뀌면 덮어쓰지 않고 실패 처리 */
function assertUnchanged<T extends { round: number }>(old: T[], draws: T[], key: (d: T) => string) {
  if (draws.length < old.length) throw new Error(`회차 수가 줄었습니다 (${old.length} → ${draws.length})`);
  for (const d of old) if (key(draws[d.round - 1]) !== key(d)) throw new Error(`${d.round}회 번호가 바뀌었습니다`);
}

/** 추첨이 끝났는데도 결과가 안 들어오면 눈에 띄게 실패 (재시도까지 지난 경우) */
function assertFresh(now: Date, nextClose: number) {
  if (now.getTime() > nextClose + 36 * 3_600_000) throw new Error("새 회차 결과가 아직 반영되지 않았습니다");
}

async function updateLotto(now: Date) {
  const old = await read<Draw[]>("draws.json", []);
  const draws = await fetchDraws();
  assertUnchanged(old, draws, (d) => String([...d.numbers, d.bonus]));
  await write("draws.json", draws);

  const last = draws[draws.length - 1];
  const rounds = await read<PickRound[]>("picks.json", []);
  await write("picks.json", addNextRound(draws, rounds, now));

  const analysis = await read<Analysis | null>("analysis.json", null);
  if (analysis?.lastRound !== last.round) {
    console.log("통계·백테스트 계산 중...");
    await write("analysis.json", {
      lastRound: last.round,
      frequency: frequency(draws),
      ...uniformityTest(draws),
      backtest: { fromRound: BACKTEST_FROM, repeats: BACKTEST_REPEATS, results: backtest(draws, BACKTEST_FROM, BACKTEST_REPEATS) },
    } satisfies Analysis);
  }

  console.log(`로또 최신 ${last.round}회 (${last.date})`);
  assertFresh(now, salesClose(nextDrawDate(last.date)));
}

async function updatePension(now: Date) {
  const old = await read<PensionDraw[]>("pension-draws.json", []);
  const draws = await fetchPension();
  assertUnchanged(old, draws, (d) => String([d.group, d.number, d.bonus]));
  await write("pension-draws.json", draws);

  const last = draws[draws.length - 1];
  const rounds = await read<PensionRound[]>("pension-picks.json", []);
  await write("pension-picks.json", addPensionRound(draws, rounds, now));

  console.log(`연금복권 최신 ${last.round}회 (${last.date})`);
  assertFresh(now, pensionClose(nextDrawDate(last.date)));
}

await mkdir(DIR, { recursive: true });

// 한쪽이 실패해도 다른 쪽은 갱신
const now = new Date();
for (const [name, update] of [["로또", updateLotto], ["연금복권", updatePension]] as const) {
  try {
    await update(now);
  } catch (e) {
    console.error(`${name} 갱신 실패:`, e);
    process.exitCode = 1;
  }
}
