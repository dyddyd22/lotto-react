# 로또 6/45·연금복권720+ 분석·추천

매주 당첨번호를 받아 다음 회차 추천(로또 10게임, 연금복권 모든 조 5장)을 만들고, 지난 추천을 랜덤 대조군과 비교합니다.
**어떤 조합도 당첨 확률을 높이지 않습니다.** 번호 구매는 직접 합니다(로또 토요일 20:00, 연금복권 목요일 17:00 마감).

## 명령
- `npm run dev` 로컬 화면
- `npm test` 테스트
- `npm run update` 당첨번호 수집, 추천 생성

## 고칠 곳
- 추천 규칙: `src/lib/strategy.ts` (로또), `src/lib/pension.ts` (연금복권)
- 당첨번호 출처: `scripts/source.ts` (비공식 주소라 바뀔 수 있음)
- 실행 시각: `.github/workflows/update.yml`

`public/data/picks.json`, `pension-picks.json`의 지난 회차는 수정하지 않습니다.
