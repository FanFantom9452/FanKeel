---
status: design-intent
task: task-20261111T131810
---

# 攔截日誌、誤判清理、plan 關卡交棒 — 計畫索引

**Spec:** [2026-11-11-plan-handover-design.md](2026-11-11-plan-handover-design.md)

這份 spec 拆成三份計畫，因為 station 頁與決定頁不碰 hook 的任何一個檔，而 hook 那一組本身超過八個任務。三組之間只靠下表「它交出的介面」一欄銜接：B 組讀 A 組的 `lib/intercepts.js`，C 組寫下 A 組做出的行為。

| group | plan file | spec sections | files | interface it exposes | depends on |
|---|---|---|---|---|---|
| A 日誌、誤判、交棒 | [2026-11-11-plan-handover-a-core.md](2026-11-11-plan-handover-a-core.md) | §1 前四個 bullet（日誌、掛點、不改決定、彙總）、§2 全部、§3 前六個 bullet（關卡選項、resume、guard、收工清單、站內題與 hands、換站順序） | `lib/intercepts.js`（新）、`lib/hook.js`、`hooks/guard.js`、`hooks/gate.js`、`hooks/stop.js`、`scripts/sessions.js`、`lib/guard.js`、`lib/stages.js`、`lib/plain.js`、`lib/handoff.js`、`lib/askreply.js`、`lib/render.js`、`hooks/resume.js`、`lib/registry.js`、`lib/queued.js`、`scripts/task.js`、`skills/fankeel-build/SKILL.md` 與各自的測試 | `require('lib/intercepts.js')`：`record(root, row) → boolean`（從不丟例外；沒有 `.fankeel` 時回 false、不建檔），row 欄位 `{at, session, task, agent, stage, hook, rule, decision, digest, mode}`，`at` 是 ISO 8601 字串（`new Date().toISOString()`，瀏覽器端用 `Date.parse` 讀），`decision` ∈ deny／ask／block／queued／answered，`mode` ∈ present／preanswer／handover／away，`task` 是 `task-<started>` 或 `''`，`digest` 單行、最多 200 字；檔案 `<root>/.fankeel/build/intercepts/<UTC YYYY-MM-DD>.jsonl`，一行一個 JSON；`dirFor(root) → string`；`read(root, day) → row[]`（壞行略過）；`summary(root, {since, until, session, task}) → {total, byRule: [{hook, rule, n, decisions: {<decision>: n}}], recent: [最多 10 筆 row，新的在前]}`，`since` 與 `until` 是 `YYYY-MM-DD`（含當天，任一省略即不設該端界限），`session`／`task` 省略即不篩，`task: ''` 只取沒有 task 的列，沒有日誌檔時 `{total: 0, byRule: [], recent: []}`，讀檔失敗時 `{total: 0, byRule: [], recent: [], error: '<訊息>'}`。CLI：`node scripts/sessions.js --intercepts [--since <date>] [--session <id>] [--task <id>]` 每列印 `<hook>  <rule>  <n>  <decision>=<n>,…`，最後一列 `total <n>`；空時只印一行 `沒有攔截`，讀檔失敗時印一行 `攔截日誌讀不到：<訊息>`。registry 新欄位：`handoverAt`（ISO 字串）與 `gateAnswered: {stage, at}`。 | none |
| B station 攔截摘要 | [2026-11-11-plan-handover-b-station.md](2026-11-11-plan-handover-b-station.md) | §1 第五個 bullet（station 攔截摘要與其子項） | `lib/station.js`、`assets/station/session-page.js`、`assets/station/session-page.css`、`assets/station/live-page.js`、`assets/station/live-page.css`，與各自的測試 | session model 欄位 `intercepts: {total, byRule, recent, error?}`（即 A 組 `summary(root, {since: <session 開始那天>, until: <session 最後更新那天>, session: <id>})` 的回傳）；`gateSummary` 回傳多 `todayIntercepts: <n>`，讀不到日誌時再多 `interceptsError: <訊息>`；頁面區塊 `data-block="intercepts"`（session 頁「經過」分頁）與 `data-block="today-intercepts"`（live-wait 卡片底部） | A（只讀 `lib/intercepts.js`；端到端那一個任務要等 A 的 `sessions.js --intercepts`） |
| C 決定頁與規則頁 | [2026-11-11-plan-handover-c-docs.md](2026-11-11-plan-handover-c-docs.md) | §3 最後兩個 bullet（規則頁、決定頁） | `docs/03-decisions/2026-11-11-plan-handover.md`（新）、`docs/03-decisions/2026-10-19-no-unattended-gate.md`、`docs/03-decisions/2026-11-03-preanswered-gate.md`、`docs/03-decisions/2026-11-06-away-queue.md`、`docs/90-agent/reference/enforcement.md`、`docs/README.md` | none（只寫文件） | A（頁面寫的是 A 做出來的行為與欄位名） |

build order: A 先跑；A 的 `lib/intercepts.js` 任務完成後 B 可以開始，與 A 其餘任務並行；C 等 A 全部完成再跑。A 組內部依 spec 的落地順序：日誌 → 誤判 → 交棒。
