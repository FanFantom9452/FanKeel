# 任務卡：落地同類產品先例：direction.md 派 researcher、precedents: 三行與 situation.js 檢查，含 mobbin 判決的依據規則

總耗時：1h5m　拆出任務：無

## 要求

深度分析 mobbin/skills 的手機設計 skill，並把判決要借的「畫草圖前查三個同類產品」落地

## 決定

- survey：Survey -> Design | fankeel : 同類產品先例，照 bounded 進 design 嗎？ → Go to Design (Recommended)
- build：Build -> Verify | fankeel : 同類產品先例已落地，進 verify？ → Go to Verify (Recommended)
- verify：Verify -> Land | fankeel : 同類產品先例驗證完，進 land？ → Go to Land (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-28 | 15m | — | [survey-2.md](survey-2.md) |
| design | 2026-11-28 | 3m | — | [design-2.md](design-2.md) |
| build | 2026-11-28 | 14m | 13k tok | [build-2.md](build-2.md) |
| verify | 2026-11-28 | 11m | 3k tok | [verify-2.md](verify-2.md) |
| land | 2026-11-28 | 22m | 7k tok | [land-2.md](land-2.md) |

收尾距離：領先 0、落後 0、沒推 3557

## 攔截

- 共 28 次
- budget other：16 次
- guard other：4 次
- gate preanswer：2 次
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
