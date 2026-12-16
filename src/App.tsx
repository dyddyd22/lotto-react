import { useEffect, useState } from "react";
import Pension from "./components/Pension.tsx";
import LastResult from "./components/LastResult.tsx";
import Record from "./components/Record.tsx";
import Stats from "./components/Stats.tsx";
import WeeklyPicks from "./components/WeeklyPicks.tsx";
import type { Analysis, Draw, PickRound } from "./lib/types.ts";

interface Data {
  draws: Draw[];
  rounds: PickRound[];
  analysis: Analysis;
}

export async function load<T>(name: string): Promise<T> {
  const res = await fetch(`${import.meta.env.BASE_URL}data/${name}`, { cache: "no-cache" });
  if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
  return res.json();
}

function Lotto() {
  const [data, setData] = useState<Data>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    Promise.all([load<Draw[]>("draws.json"), load<PickRound[]>("picks.json"), load<Analysis>("analysis.json")])
      .then(([draws, rounds, analysis]) => setData({ draws, rounds, analysis }))
      .catch((e) => setError(String(e)));
  }, []);

  if (error) return <p>데이터를 불러오지 못했습니다. {error}</p>;
  if (!data) return <p>불러오는 중...</p>;

  const { draws, rounds, analysis } = data;
  return (
    <>
      <p className="notice">
        추첨은 매번 독립적인 무작위라서, 어떤 번호 조합도 1등 확률(1/8,145,060)을 높이지 못합니다. 평균 환급률은
        약 50%입니다.
      </p>
      <WeeklyPicks draws={draws} rounds={rounds} />
      <LastResult draws={draws} rounds={rounds} />
      <Record draws={draws} rounds={rounds} />
      <Stats analysis={analysis} />
    </>
  );
}

const TABS = [
  { key: "lotto", label: "로또 6/45", View: Lotto },
  { key: "pension", label: "연금복권720+", View: Pension },
];

export default function App() {
  // 주소 뒤의 #pension 으로 바로 열 수 있음
  const [tab, setTab] = useState(location.hash === "#pension" ? "pension" : "lotto");
  const { View } = TABS.find((t) => t.key === tab)!;

  return (
    <main>
      <h1>복권 분석·추천</h1>
      <nav className="tabs">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            aria-pressed={t.key === tab}
            onClick={() => {
              setTab(t.key);
              history.replaceState(null, "", `#${t.key}`);
            }}
          >
            {t.label}
          </button>
        ))}
      </nav>
      <View />
    </main>
  );
}
