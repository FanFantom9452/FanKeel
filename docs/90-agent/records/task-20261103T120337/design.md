# 前端設計：角色分畫面少點擊 — design

survey 對有前端的專案寫使用者地圖 `users.md`（角色、要解決的問題、先看三件事、最常做的事幾步、看不到什麼、畫面骨架），在 survey gate 由使用者確認；design 依地圖排每角色流程，讓入口畫面最大的區塊就是該角色問題的答案，再用常見與極端資料畫 mockup；mockup 標 `data-roles`／`data-action`，render.js 量溢出與交疊，render-reviewer 對齊（判官：docs/90-agent/judgements/2026-11-03-saas-design-workflow.md、docs/90-agent/judgements/2026-11-03-saas-design-review.md）。

| file | change | dispatch |
|---|---|---|
| skills/fankeel-survey/SKILL.md | 加「使用者地圖」步驟（含畫面骨架、讀不到寫「不知道」）、報告 `users:` 行、gate 選項一列出地圖 | implementer, opus |
| skills/fankeel-design/SKILL.md | 3a 流程先於畫面；design.md 加角色×流程×步數×最大區塊表與每畫面資料範例表；mockup prompt 帶問題原句、骨架、範例 | implementer, opus |
| skills/fankeel-design/design-guide.md | Direction 後加 Operate 小節（最大區塊承載問題、≤7、密度帶、截斷、沿用元件庫等） | implementer, opus |
| agents/fankeel-mockup.md | 讀 users.md 與 map.md；`data-roles`、`data-action`；一份 DOM 用屬性切換常見／極端；每畫面回報最大區塊 | implementer, opus |
| agents/fankeel-render-reviewer.md | 「不該見」先讀 `data-roles`；角色名不符 → `recapture`；`overflow`／`overlap` → `fix` | implementer, opus |
| scripts/render.js | 每張截圖後三層量測（整頁、頂層區塊、交疊），寫進 index.json cell | implementer, opus |
| lib/stages.js | survey、design 注入規則各加一句 | implementer, opus |
| docs/02-architecture/pipeline.md、docs/02-architecture/users.md | 記地圖欄位、確認方式與流向；fankeel 自己的範例 | implementer, opus |
| tests/ | 注入規則；users.md 角色名；render.js 的 overflow／clipped／overlap 各一例 | implementer, opus |

proves it done: 新測試現在失敗（注入規則沒有地圖、users.md 不存在、index.json 沒有 overflow 欄），改完通過；另一專案實跑的六條可失敗標準在 spec「完成標準」。
against the map: 沒有衝突；pipeline.md 會跟著改。
mockup: 不畫。這次改的是 skill、agent 與腳本，沒有畫面要變。
unverified: 實跑的專案有沒有 seed 能塞最長資料。
spec: docs/90-agent/plans/2026-11-03-saas-user-map-design.md

```json gate
{"questions":[{"header":"Design→Plan","question":"Design -> Plan | fankeel : 前端設計：角色分畫面少點擊","options":[{"label":"Go to Plan (Recommended)","description":"同意照審查改過的 spec docs/90-agent/plans/2026-11-03-saas-user-map-design.md：地圖在 survey gate 確認、入口最大區塊＝角色問題的答案、render.js 三層量溢出；依據 docs/90-agent/judgements/2026-11-03-saas-design-review.md。"},{"label":"Stay in Design","description":"沒有待決的設計問題；想再改 spec 的哪一節時選這個。"},{"label":"暫停","description":"先停在 design；next 會設成「把使用者地圖 spec 拆成 plan」。"}],"multiSelect":false}],"next":"把使用者地圖 spec 拆成 plan"}
```
