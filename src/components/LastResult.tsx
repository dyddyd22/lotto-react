import { matchCount, prizeOf, rankOf } from "../lib/score.ts";
import type { Draw, PickRound } from "../lib/types.ts";
import Balls from "./Balls.tsx";
import { LABELS } from "./WeeklyPicks.tsx";

export default function LastResult({ draws, rounds }: { draws: Draw[]; rounds: PickRound[] }) {
  // 결과가 나온 추천 회차 중 최신. 아직 없으면 최신 당첨번호만 표시
  const scored = rounds.filter((r) => r.round <= draws.length).at(-1);
  const draw = scored ? draws[scored.round - 1] : draws[draws.length - 1];

  return (
    <section>
      <h2>{scored ? "지난 추천 결과" : "최근 당첨번호"}</h2>
      <p className="muted">
        {draw.round}회 · {draw.date} · 1등 {draw.prizes[0].toLocaleString()}원
      </p>
      <div className="winning">
        <Balls numbers={draw.numbers} />
        <span className="bonus">
          + 보너스 <Balls numbers={[draw.bonus]} />
        </span>
      </div>
      {scored ? (
        <ul className="games">
          {scored.picks.map((g, i) => {
            const rank = rankOf(g, draw);
            return (
              <li key={i}>
                <b>{LABELS[i]}</b>
                <Balls numbers={g} match={draw.numbers} />
                <span className={rank ? "rank win" : "rank"}>
                  {matchCount(g, draw)}개
                  {rank ? ` · ${rank}등 ${prizeOf(rank, draw).toLocaleString()}원` : ""}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="muted">첫 추천 결과는 다음 추첨이 반영된 뒤 여기에 표시됩니다.</p>
      )}
    </section>
  );
}
