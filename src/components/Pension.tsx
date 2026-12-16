import { useEffect, useMemo, useState } from "react";
import { load } from "../App.tsx";
import { GROUPS, PENSION_PRICE, PRIZE, digitFrequency, digitUniformity, pensionRank } from "../lib/pension.ts";
import type { PensionDraw, PensionRound, Ticket } from "../lib/pension.ts";

/** win 이 있으면 끝자리부터 일치하지 않는 숫자는 흐리게 */
function Num({ t, win }: { t: Ticket; win?: string }) {
  let hit = 0;
  while (win && hit < 6 && t.number[5 - hit] === win[5 - hit]) hit++;
  return (
    <span className="pnum">
      <span className="group">{t.group}조</span>
      {[...t.number].map((c, i) => (
        <span key={i} className={win && i < 6 - hit ? "digit miss" : "digit"}>{c}</span>
      ))}
    </span>
  );
}

function total(draws: PensionDraw[], rounds: PensionRound[], key: "picks" | "control") {
  let games = 0, wins = 0, prize = 0;
  for (const r of rounds) {
    const draw = draws[r.round - 1];
    if (!draw) continue;
    for (const t of r[key]) {
      const rank = pensionRank(t, draw);
      games++;
      if (rank !== 0) {
        wins++;
        prize += PRIZE[rank].total;
      }
    }
  }
  return { games, wins, prize };
}

export default function Pension() {
  const [data, setData] = useState<{ draws: PensionDraw[]; rounds: PensionRound[] }>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    Promise.all([load<PensionDraw[]>("pension-draws.json"), load<PensionRound[]>("pension-picks.json")])
      .then(([draws, rounds]) => setData({ draws, rounds }))
      .catch((e) => setError(String(e)));
  }, []);

  const stats = useMemo(() => {
    if (!data) return;
    const numbers = data.draws.map((d) => d.number);
    return { digits: digitFrequency(numbers), ...digitUniformity(numbers) };
  }, [data]);

  if (error) return <p>데이터를 불러오지 못했습니다. {error}</p>;
  if (!data || !stats) return <p>불러오는 중...</p>;

  const { draws, rounds } = data;
  const last = draws[draws.length - 1];
  const next = rounds.find((r) => r.round > last.round);
  const closed = next && Date.now() >= Date.parse(`${next.drawDate}T17:00:00+09:00`);
  const scored = rounds.filter((r) => r.round <= draws.length).at(-1);
  const draw = scored ? draws[scored.round - 1] : last;
  const rows = [
    { label: "추천 번호", ...total(draws, rounds, "picks") },
    { label: "랜덤 대조군", ...total(draws, rounds, "control") },
  ];

  return (
    <>
      <p className="notice">
        추첨은 매번 독립적인 무작위라서, 어떤 번호를 골라도 1장당 1등 확률(1/5,000,000)은 같습니다. 모든 조 세트는
        번호가 맞으면 1등 1장과 2등 4장이 함께 당첨되고, 빗나가면 5장이 모두 빗나갑니다.
      </p>

      <section>
        <h2>이번 주 추천 5장 (모든 조 세트)</h2>
        {!next ? (
          <p className="muted">다음 회차 추천이 아직 만들어지지 않았습니다.</p>
        ) : (
          <>
            <p className="muted">{next.round}회 · {next.drawDate} 추첨 · 판매 마감 목요일 17:00</p>
            {closed && <p className="warn">⚠ 이 회차는 판매가 마감되었습니다. 결과 반영을 기다리는 중입니다.</p>}
            <ul className="games">
              {next.picks.map((t) => <li key={t.group}><Num t={t} /></li>)}
            </ul>
          </>
        )}
      </section>

      <section>
        <h2>{scored ? "지난 추천 결과" : "최근 당첨번호"}</h2>
        <p className="muted">{draw.round}회 · {draw.date}</p>
        <div className="winning">1등 <Num t={draw} /></div>
        <div className="winning">보너스 <span className="muted">각 조</span> {draw.bonus}</div>
        {scored ? (
          <ul className="games">
            {scored.picks.map((t) => {
              const rank = pensionRank(t, draw);
              return (
                <li key={t.group}>
                  <Num t={t} win={rank === "bonus" ? draw.bonus : draw.number} />
                  <span className={rank ? "rank win" : "rank"}>
                    {rank ? `${PRIZE[rank].label} · ${PRIZE[rank].text}` : "낙첨"}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="muted">첫 추천 결과는 다음 추첨이 반영된 뒤 여기에 표시됩니다.</p>
        )}
      </section>

      <section>
        <h2>누적 성적: 추천 vs 랜덤</h2>
        {rows[0].games === 0 ? (
          <p className="muted">아직 추첨이 끝난 추천 회차가 없습니다.</p>
        ) : (
          <div className="scroll">
            <table>
              <thead><tr><th></th><th>장</th><th>당첨 장수</th><th>구매액</th><th>당첨금</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.label}>
                    <th>{r.label}</th>
                    <td>{r.games}</td>
                    <td>{r.wins}</td>
                    <td>{(r.games * PENSION_PRICE).toLocaleString()}원</td>
                    <td>{r.prize.toLocaleString()}원</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="muted">
          모두 샀다고 가정한 값입니다. 당첨금은 세전 총액이며, 1·2등과 보너스는 한 번에 받지 않고 매달 나눠 받습니다.
        </p>
      </section>

      <section>
        <h2>자리별 1등 숫자 출현 횟수</h2>
        <p className="muted">1~{last.round}회 · 자리마다 숫자당 평균 {(last.round / 10).toFixed(1)}회</p>
        <div className="scroll">
          <table>
            <thead>
              <tr><th>자리</th>{stats.digits[0].map((_, n) => <th key={n}>{n}</th>)}</tr>
            </thead>
            <tbody>
              {stats.digits.map((row, i) => (
                <tr key={i}>
                  <th>{i + 1}번째</th>
                  {row.map((c, n) => <td key={n}>{c}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          치우침 검정: χ² = {stats.chiSquare.toFixed(1)}, p = {stats.pValue.toFixed(2)}.{" "}
          {stats.pValue > 0.05
            ? "순수 무작위에서도 흔히 생기는 수준의 차이입니다."
            : "우연치고는 드문 치우침입니다. 그래도 다음 추첨을 예측해 주지는 않습니다."}
        </p>
        <p className="muted">
          1등 조: {GROUPS.map((g) => `${g}조 ${draws.filter((d) => d.group === g).length}회`).join(" · ")}
        </p>
      </section>
    </>
  );
}
