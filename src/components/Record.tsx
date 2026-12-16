import { THEORY, TICKET_PRICE, matchCount, prizeOf, rankOf } from "../lib/score.ts";
import type { Draw, PickRound } from "../lib/types.ts";

function total(draws: Draw[], rounds: PickRound[], key: "picks" | "control") {
  let games = 0, match = 0, wins = 0, prize = 0;
  for (const r of rounds) {
    const draw = draws[r.round - 1];
    if (!draw) continue;
    for (const g of r[key]) {
      const rank = rankOf(g, draw);
      games++;
      match += matchCount(g, draw);
      if (rank) wins++;
      prize += prizeOf(rank, draw);
    }
  }
  return { games, match, wins, prize };
}

const pct = (v: number) => (v * 100).toFixed(2) + "%";

export default function Record({ draws, rounds }: { draws: Draw[]; rounds: PickRound[] }) {
  const rows = [
    { label: "추천 번호", ...total(draws, rounds, "picks") },
    { label: "랜덤 대조군", ...total(draws, rounds, "control") },
  ];
  const games = rows[0].games;

  return (
    <section>
      <h2>누적 성적: 추천 vs 랜덤</h2>
      {games === 0 ? (
        <p className="muted">아직 추첨이 끝난 추천 회차가 없습니다.</p>
      ) : (
        <div className="scroll">
          <table>
            <thead>
              <tr><th></th><th>게임</th><th>평균 일치</th><th>당첨(5등 이상)</th><th>구매액</th><th>당첨금</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.label}>
                  <th>{r.label}</th>
                  <td>{r.games}</td>
                  <td>{(r.match / r.games).toFixed(2)}</td>
                  <td>{r.wins} ({pct(r.wins / r.games)})</td>
                  <td>{(r.games * TICKET_PRICE).toLocaleString()}원</td>
                  <td>{r.prize.toLocaleString()}원</td>
                </tr>
              ))}
              <tr>
                <th>이론값</th>
                <td>{games}</td>
                <td>{THEORY.avgMatch.toFixed(2)}</td>
                <td>{(games * THEORY.hit5).toFixed(1)} ({pct(THEORY.hit5)})</td>
                <td>{(games * TICKET_PRICE).toLocaleString()}원</td>
                <td>-</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
      <p className="muted">
        금액은 추천 번호를 모두 샀다고 가정한 값입니다. 몇 주 정도의 차이는 대부분 운입니다.
      </p>
    </section>
  );
}
