import { useState } from "react";
import { THEORY } from "../lib/score.ts";
import type { Analysis } from "../lib/types.ts";

const pct = (v: number, digits = 2) => (v * 100).toFixed(digits) + "%";

export default function Stats({ analysis }: { analysis: Analysis }) {
  const { frequency, lastRound, chiSquare, pValue, backtest } = analysis;
  const [hover, setHover] = useState<number>();
  const expected = (lastRound * 6) / 45;
  const max = Math.max(...frequency);

  return (
    <>
      <section>
        <h2>번호별 1등 당첨번호 출현 횟수</h2>
        <p className="muted">
          1~{lastRound}회 · 점선은 평균 {expected.toFixed(1)}회 ·{" "}
          {hover ? <b>{hover}번 {frequency[hover - 1]}회</b> : "막대를 가리키면 값이 보입니다"}
        </p>
        <div className="chart" onMouseLeave={() => setHover(undefined)}>
          <div className="mean" style={{ bottom: `${(expected / max) * 100}%` }} />
          {frequency.map((c, i) => (
            <button
              key={i}
              type="button"
              className="col"
              aria-label={`${i + 1}번 ${c}회`}
              onMouseEnter={() => setHover(i + 1)}
              onFocus={() => setHover(i + 1)}
              onClick={() => setHover(i + 1)}
            >
              <span style={{ height: `${(c / max) * 100}%` }} />
            </button>
          ))}
        </div>
        <div className="axis" aria-hidden="true">
          {frequency.map((_, i) => <span key={i}>{i === 0 || (i + 1) % 5 === 0 ? i + 1 : ""}</span>)}
        </div>
        <p>
          치우침 검정: χ² = {chiSquare.toFixed(1)}, p = {pValue.toFixed(2)}.{" "}
          {pValue > 0.05
            ? "순수 무작위에서도 흔히 생기는 수준의 차이입니다. 많이 나온 번호가 앞으로 더 나온다는 근거가 없습니다."
            : "우연치고는 드문 치우침입니다. 그래도 다음 추첨을 예측해 주지는 않습니다."}
        </p>
        <details>
          <summary>표로 보기</summary>
          <div className="freq">
            {frequency.map((c, i) => <span key={i}><b>{i + 1}</b> {c}</span>)}
          </div>
        </details>
      </section>

      <section>
        <h2>과거 회차 시뮬레이션</h2>
        <p className="muted">
          {backtest.fromRound}~{lastRound}회를 그 이전 기록만 보고 {backtest.repeats}번씩 반복한 결과
        </p>
        <div className="scroll">
          <table>
            <thead>
              <tr><th>방법</th><th>평균 일치</th><th>5등 이상</th><th>4등 이상</th></tr>
            </thead>
            <tbody>
              {backtest.results.map((r) => (
                <tr key={r.key}>
                  <th>{r.label}</th>
                  <td>{r.avgMatch.toFixed(3)}</td>
                  <td>{pct(r.hit5)}</td>
                  <td>{pct(r.hit4, 3)}</td>
                </tr>
              ))}
              <tr>
                <th>이론값</th>
                <td>{THEORY.avgMatch.toFixed(3)}</td>
                <td>{pct(THEORY.hit5)}</td>
                <td>{pct(THEORY.hit4, 3)}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="muted">
          방법 사이의 작은 차이는 우연입니다. 한 회차의 10게임이 후보 번호를 공유해 결과가 함께 출렁이며, 완전
          무작위로 만든 가짜 기록에서도 콜드넘버의 5등 이상 비율은 약 2.1~2.6%로 흔들렸습니다(2026-12 확인).
        </p>
      </section>
    </>
  );
}
