map: 1908 markdown files, 7 planned, not built, 485 retired, 375 undeclared（HEAD c4aabe72b）

scanner: survey.js screen-jobs design-traits operate saas — source: git；skipped: 1 over the size cap, 1559 no pattern；`screen-jobs` 與 `saas` 無符號命中，只有 `operate` 與 `design-traits` 的既有檔。

- skills/fankeel-design/rules/ — 現有 a11y、data-extremes、mobile-web、motion、operate，沒有 screen-jobs.md。
- lib/designtraits.js:32-40 — `traits(dir, opts)` 只看 users.md、render.json 手機、surface、motion，沒有 `kind:`。
- scripts/design-traits.js:16 — 只認 `--surface`、`--motion`。
- lib/layout.js:70-72 — `firstScreen` 只收 `data-action`，不看 `data-job`。
- agents/fankeel-render-reviewer.md:36 — `largest`、`firstScreen` 無任何判定規則。
- scripts/design-lint.js:141 — RULES 是 CSS 規則，沒有依畫面種類的規則。
- skills/fankeel-design/SKILL.md:134-141 — 無 render.json 即答 `false`（桌面）。

planned, not built: docs/90-agent/plans/2026-11-09-saas-webapp-design-rules-design.md（design-intent，提議 saas.md；與本任務的 screen-jobs 部分重疊，來源未定）
not found: screen-jobs、saas（程式碼中）
unknown: 上述 saas.md 計畫與 screen-jobs 是並存、合併還是取代；判決的 `design-lint` kind 規則要多少項（整合頁 N 值）。
skipped: 1559 個無宣告樣式檔（多為 .playwright-mcp 日誌與 json），不影響本題；1 個過大檔未開。
users: none — 本專案的 docs 樹中未檢視 users.md，此任務改的是 fankeel 自己的設計流程，不是有前端的目標專案。
considerations: stops=none; away=n; neighbours=none
class: bounded 偏重 — 判決的 pick 已逐檔指明，改動跨 rules、lib、agent、script 與測試；成果是「下一個 SaaS 專案的畫面有任務配方且被機器檢查」。
route: unchanged（survey,design,plan,build,verify,land）

reads:
docs/90-agent/judgements/2026-11-09-uxerflow-frontend.md — 判決的 pick 與第四節逐檔改動大綱
docs/90-agent/plans/2026-11-09-saas-webapp-design-rules-design.md — 重疊的 saas.md 計畫，要決定如何並存
skills/fankeel-design/rules/operate.md — 新模組的格式範本（Draw、Review、來源 tag）
lib/designtraits.js — 載入條件要加 `kind:`
lib/layout.js — firstScreen 要納入 data-job
agents/fankeel-render-reviewer.md — 判定 fix 的位置
tests/design-rules.test.js — MODULES 與 TAGS 要加 screen-jobs

```json gate
{"questions":[{"header":"→Design","question":"Survey -> Design | fankeel : 畫面任務配方，要接受這個範圍進入 design 嗎？","options":[{"label":"Go to Design (Recommended)","description":"接受判決的 pick：六個任務、桌面 SaaS 順序，新增 screen-jobs.md 與機器檢查；saas.md 計畫如何並存由 design 決定。"},{"label":"Stay in Survey","description":"先釐清 saas.md 計畫與 screen-jobs 是合併還是取代，再進 design。"},{"label":"暫停","description":"停在 survey，不進 design，之後再接手。"}]}],"next":"survey 完成，等你決定是否進 design 設計畫面任務配方"}
```
