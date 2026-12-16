import type { PensionDraw } from "../src/lib/pension.ts";
import type { Draw } from "../src/lib/types.ts";

/** 동행복권 홈페이지가 내부에서 쓰는 비공식 주소. 바뀌면 이 파일만 고치면 됨 */
const URL_ALL = "https://www.dhlottery.co.kr/lt645/selectPstLt645Info.do?srchLtEpsd=all";
const URL_PENSION = "https://www.dhlottery.co.kr/pt720/selectPstPt720WnList.do";

const isoDate = (ymd: string) => `${ymd.slice(0, 4)}-${ymd.slice(4, 6)}-${ymd.slice(6, 8)}`;

export function parseDraws(json: any): Draw[] {
  const list = json?.data?.list;
  if (!Array.isArray(list) || list.length === 0) throw new Error("응답에 당첨 목록이 없습니다");
  const draws: Draw[] = list
    .map((x: any) => {
      return {
        round: x.ltEpsd,
        date: isoDate(String(x.ltRflYmd)),
        numbers: [1, 2, 3, 4, 5, 6].map((i) => x[`tm${i}WnNo`]).sort((a: number, b: number) => a - b),
        bonus: x.bnsWnNo,
        prizes: [1, 2, 3, 4, 5].map((r) => x[`rnk${r}WnAmt`]),
      };
    })
    .sort((a, b) => a.round - b.round);
  draws.forEach(validate);
  return draws;
}

function validate(d: Draw, i: number) {
  const fail = (why: string) => {
    throw new Error(`${d.round}회 데이터 이상: ${why}`);
  };
  if (d.round !== i + 1) fail("회차가 연속되지 않음");
  const all = [...d.numbers, d.bonus];
  if (!all.every((n) => Number.isInteger(n) && n >= 1 && n <= 45)) fail("번호 범위");
  if (new Set(all).size !== 7) fail("번호 중복");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.date)) fail("날짜");
  if (!d.prizes.every((p) => Number.isFinite(p) && p >= 0)) fail("당첨금");
}

export function parsePension(json: any): PensionDraw[] {
  const list = json?.data?.result;
  if (!Array.isArray(list) || list.length === 0) throw new Error("연금복권 응답에 당첨 목록이 없습니다");
  const draws: PensionDraw[] = list
    .map((x: any) => ({
      round: x.psltEpsd,
      date: isoDate(String(x.psltRflYmd)),
      group: Number(x.wnBndNo),
      number: x.wnRnkVl,
      bonus: x.bnsRnkVl,
    }))
    .sort((a, b) => a.round - b.round);
  draws.forEach((d, i) => {
    const six = (v: unknown) => typeof v === "string" && /^\d{6}$/.test(v);
    const ok = d.round === i + 1 && /^\d{4}-\d{2}-\d{2}$/.test(d.date) && d.group >= 1 && d.group <= 5;
    if (!ok || !six(d.number) || !six(d.bonus)) throw new Error(`연금복권 ${d.round}회 데이터 이상`);
  });
  return draws;
}

async function getJson(url: string) {
  const res = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export const fetchDraws = async () => parseDraws(await getJson(URL_ALL));
export const fetchPension = async () => parsePension(await getJson(URL_PENSION));
