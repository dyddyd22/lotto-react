import type { Draw, PickRound } from "../lib/types.ts";
import Balls from "./Balls.tsx";

export const LABELS = "ABCDEFGHIJ";

export default function WeeklyPicks({ draws, rounds }: { draws: Draw[]; rounds: PickRound[] }) {
  const last = draws[draws.length - 1];
  const next = rounds.find((r) => r.round > last.round);
  // 판매 마감(토 20:00 KST) 뒤에는 "살 번호"로 보이지 않게 함
  const closed = next && Date.now() >= Date.parse(`${next.drawDate}T20:00:00+09:00`);

  return (
    <section>
      <h2>이번 주 추천 10게임</h2>
      {!next ? (
        <p className="muted">다음 회차 추천이 아직 만들어지지 않았습니다.</p>
      ) : (
        <>
          <p className="muted">
            {next.round}회 · {next.drawDate} 추첨 · 판매 마감 토요일 20:00
          </p>
          {closed && <p className="warn">⚠ 이 회차는 판매가 마감되었습니다. 결과 반영을 기다리는 중입니다.</p>}
          <ul className="games">
            {next.picks.map((g, i) => (
              <li key={i}>
                <b>{LABELS[i]}</b>
                <Balls numbers={g} />
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
