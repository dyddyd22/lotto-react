export interface Draw {
  round: number;
  date: string; // YYYY-MM-DD (추첨일, KST)
  numbers: number[]; // 오름차순 6개
  bonus: number;
  prizes: number[]; // 1~5등 1게임당 당첨금(원)
}

export interface PickRound {
  round: number;
  drawDate: string;
  createdAt: string; // ISO 8601
  strategy: string;
  picks: number[][]; // 추천 게임
  control: number[][]; // 대조군: 순수 랜덤
}

export interface StrategyResult {
  key: string;
  label: string;
  games: number;
  avgMatch: number;
  hit5: number; // 5등 이상 비율
  hit4: number; // 4등 이상 비율
  hit3: number; // 3등 이상 비율
}

export interface Analysis {
  lastRound: number;
  frequency: number[]; // index 0 = 1번
  chiSquare: number;
  pValue: number;
  backtest: { fromRound: number; repeats: number; results: StrategyResult[] };
}
