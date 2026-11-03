docs/90-agent/plans/2026-11-04-token-composition.md — 6 tasks

1. Per-turn USD and compactions in the detail — lib/conversation.js, lib/detail.js, tests/detail-turn-cost.test.js
2. The five kind colours, both themes — assets/station/station.css, tests/station-kind-colours.test.js
3. `station.accounts` profile key — lib/profile.js, docs/01-guide/profile.md, tests/profile-station-accounts.test.js
4. 花費總覽：token-vs-usd、日 tooltip、帳號改名 — assets/station/days-page.js, days-page.css, tests/station-token-usd.test.js
5. Session 頁：turn-cost 與派工長條 — assets/station/session-page.js, session-page.css, tests/station-turn-cost.test.js
6. Station reference — docs/90-agent/reference/station.md, tests/station-token-docs.test.js

constraints: 16 lines, from map.md
lint: fankeel ledger — lint: clean
reviewer: 1 gap, fixed（Task 1 漏列 detail-cache.test.js :100、:140）
groups: 3 groups over 6 tasks — 1: 1, 2, 3 · 2: 4, 5 · 3: 6

```json gate
{"questions":[{"header":"Plan→Build","question":"Plan -> Build | fankeel : station token 組成圖與每輪成本","options":[{"label":"Go to Build (Recommended)","description":"核准 docs/90-agent/plans/2026-11-04-token-composition.md 的 6 個任務，分 3 組依序建（資料／顏色／profile → 兩個頁面 → 文件），每個 implementer 用 opus；之後 build→verify→audit→land 照預答自動往下。"},{"label":"Stay in Plan","description":"沒有待決事項；另一個 session（修改 mobile 手機頁畫面設計）可能動到 station CSS，build 撞檔時 guard 會擋下並回報。"},{"label":"暫停","description":"next 設為：plan gate 待核准 2026-11-04-token-composition（6 tasks）。"}],"multiSelect":false}]}
```
