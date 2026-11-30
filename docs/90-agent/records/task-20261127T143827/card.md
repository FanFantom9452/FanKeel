# 任務卡：落地同類產品先例：direction.md 派 researcher、precedents: 三行與 situation.js 檢查，含 mobbin 判決的依據規則

狀態：已收尾

總耗時：1h6m　拆出任務：無

## 要求

深度分析 mobbin/skills 的手機設計 skill，並把判決要借的「畫草圖前查三個同類產品」落地

## 做到了沒

這個任務沒有列出承諾

## 還欠

沒有還欠

## 決定

- survey：Survey -> Design | fankeel : 同類產品先例，照 bounded 進 design 嗎？ → Go to Design (Recommended)
- build：Build -> Verify | fankeel : 同類產品先例已落地，進 verify？ → Go to Verify (Recommended)
- verify：Verify -> Land | fankeel : 同類產品先例驗證完，進 land？ → Go to Land (Recommended)
- design：Design→Build → 未回
- design：Design→Build → Go to Build — 交棒，之後全部走 Recommended (Recommended)
- land：Land→收工 → 未回
- land：TODO 分類 → 未回
- land：Land→收工 → 未回
- land：Land→收工 → Wrap up — 收工 (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-28 | 15m | $15.09 | [survey-2.md](survey-2.md) |
| design | 2026-11-28 | 3m | $0.91 | [design-2.md](design-2.md) |
| build | 2026-11-28 | 14m | $1.78 | [build-2.md](build-2.md) |
| verify | 2026-11-28 | 11m | $0.73 | [verify-2.md](verify-2.md) |
| land | 2026-11-28 | 23m | $2.29 | [land-2.md](land-2.md) |

收尾距離：領先 0、落後 0、沒推 3558

設計重來：0 次（停留）

## 攔截

- 共 31 次
- budget other：16 次
- guard other：4 次
- gate preanswer：3 次
- gate away-unanswered：2 次
- guard read-only-agent：2 次
- gate gate19-format：1 次
- guard controlled-stage：1 次
- guard delete：1 次
- wrap-up other：1 次

## Commit

- `60ed61541` feat: refuse sketches without precedent lines
- `501782e94` test: pin the precedents none 20-character boundary

## 檔案

- docs/
  - 01-guide/
    - `design.md`
- lib/
  - `situation.js`
- skills/
  - fankeel-design/
    - `direction.md`
- tests/
  - `guard-entry-lines.test.js`
  - `situation-precedents.test.js`
  - `situation.test.js`
