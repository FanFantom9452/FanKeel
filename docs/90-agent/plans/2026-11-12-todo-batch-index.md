---
status: design-intent
last_verified: 2026-11-12
---

# TODO 大批次 — plan 索引

**Spec:** [2026-11-12-todo-batch-design.md](2026-11-12-todo-batch-design.md)

這份索引照 spec 第 3 節的新分組規則拆，雖然那條規則要到 C 組才寫成 lint：先列「共用介面」（每個跨組名字與產出它的組），每組宣告自己擁有的檔案且組間不重疊，每組最多 3 個任務、預估 800 行以內，組數不設上限。所以本批切成 13 組，每組是一份一般 plan，`ledger.js --plan <組檔>` 原樣可用。

「擁有」的意思：只有該組可以把這個路徑列在 `Modify:` 或 `Test:`。別組要用到它，只能列 `Read:`，而且只能讀共用介面表裡寫明的名字；讀一個別組正在改的檔，就要在 `depends on` 欄排在那組之後。`TODO.md` 與 `docs/README.md` 照 `ledger.js ready` 的既有規則不算共用檔，哪組都可以加一列。

## 共用介面

跨組的名字只有下表這些。planner 照表寫，不自創跨組名字；表上沒有的名字，就是組內自己的事。

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| registry 欄 `later` | A | D | `data.later: string[]`（每筆 ≤120 字，`registry.laterOf(data) → string[]`）；`scripts/task.js` 重開任務時與 `notes` 一起清掉（`:1114` 一帶），接手時與 `notes` 一起複製（`:1486` 一帶），`n of 5 kept` 只數 `notes`（`:1177` 一帶）——這三處由 D 改 |
| `lib/registry.js` 既有匯出 | （既有，A 不改其簽名） | D | `readSession`、`spendOf(data, stage)`、`burnOf(data, stage)`、`preanswerOf(data)` 照 HEAD 160b0ae11 的簽名；讀它的組排在 A 之後 |
| 任務紀錄目錄 | D | E、N | `docs/90-agent/records/task-<started>/` 底下：`<stage>.md`（站報告，既有，`scripts/record.js` 的 `fileStageReport`）、`<stage>-answer.md`（該站關卡回答檔，原檔 `.fankeel/build/task-<started>/<stage>-answer.md` 照抄）、`land.md`、`context.md`、`card.md`；`<started>` 是 registry 的 `started` 去掉 `-` 與 `:` 後的前 15 字元（`20261111T232250`） |
| `card.md` 的形狀 | D | E | 第一行 `# 任務卡：<task 標題>`；之後依序是 `## 要求`、`## 決定`、`## 各站`、`## 攔截`、`## Commit`、`## 檔案`；`## 各站` 是一張表 `\| 站 \| 日期 \| 耗時 \| 花費 \| 報告 \|`，報告欄是相對連結 `<stage>.md`；日期 `YYYY-MM-DD`，耗時 `<n>m` 或 `<h>h<m>m`，全檔不出現 `HH:MM` 形狀 |
| `lib/schema-redline.js` | F | G、H | `parseSnapshot(text: string) → { tables: { [key: '<schema>.<table>']: { schema: string, table: string, columns: { [name: string]: { type: string, nullable: boolean, default: string \| null } } } }, bad: number }`，快照一行一欄：`{"schema":"public","table":"users","column":"id","type":"bigint","nullable":false,"default":null}`，壞行計入 `bad` 後略過；`diffSnapshots(before, after) → { added: Item[], removed: Item[], changed: Item[] }`，`Item = { kind: 'table' \| 'column', schema, table, column?: string, from?: object, to?: object }`；`redline(root, base, values) → null \| { path, base, added, removed, changed, stale: boolean, staleWhy: { migrations: string, migrated: string, snapped: string } \| null, tables: <after 的 tables> }`，`values` 是 profile 值，`values['schema.snapshot']` 未設時回 `null`；`stale` 由 git 判定：`schema.migrations`（profile 新鍵，預設 `migrations`）目錄最新一筆 commit 時間晚於快照檔最新一筆 commit 時間 |
| profile 鍵 `schema.snapshot`、`schema.migrations` | F | H | `lib/profile.js` 的 `KEYS` 兩列，`values: []`（自由字串），`builtin` 分別是 `''` 與 `'migrations'` |
| `lib/erd.js` | G | H | `schemasOf(tables) → string[]`（排序後的 schema 名）；`renderErd(tables, { schema: string, highlight: string[] }) → Promise<{ svg: string, schema: string, schemas: string[], fallback: boolean, tables: number }>`，`tables` 是 `parseSnapshot` 的 `tables`，`highlight` 是 `'<schema>.<table>'` 陣列；排不出連線時 `fallback: true`，svg 是無連線的表格格線，並帶一行 `data-block="erd-fallback"` 的說明 |
| `lib/flows.js` | I | J、K | `FLOW_NAMES = ['route', 'hooks', 'agents', 'gate']`；`flow(name) → string`（mermaid 原始碼，第一行 `%% flow:<name>`）；`drill(stage) → string`（該站 hook 與 agent 子圖，第一行 `%% flow:drill:<stage>`）；`regionsIn(text) → [{ name, line, body }]`（`<!-- flow:<name> -->` 到 `<!-- /flow -->` 之間，`hand` 也列出）；`renderRegions(text) → string`（每個非 `hand` 區換成 ```` ```mermaid ```` + `flow(name)` + ```` ``` ````） |
| `scripts/flows.js` | I | J | `node scripts/flows.js gen [--root <dir>] <page>...`：改寫各頁的標記區並寫 `assets/station/flows.json`，每頁印一行 `flows: <page> <n> region(s) written`；`node scripts/flows.js check [--root <dir>] <page>...`：不寫檔，過時的區每個印 `flows: <page>:<line> <name> stale`，全部一致時印 `flows: <n> region(s) current`，有過時即 exit 1 |
| `assets/station/flows.json` | I | K | `{ "version": 1, "route": "<flow('route')>", "stages": { "<stage>": "<drill(stage)>" } }`，`stages` 的鍵是 `lib/stages.js` 的 `FULL_ROUTE` 全部站名 |
| `/station/flows.json` | E | K | `scripts/station.js` 的 `SERVED` 列 `flows.json`、`TYPES` 加 `.json: application/json; charset=utf-8`，`lib/station.js` 的 `EMITTED` 列 `station/flows.json`；檔案內容即上一列 |
| `assets/station/station.js` 既有匯出 | （既有，E 只在 `TABS`、`SESSION_TABS` 加 `card`） | H | `V.gateTabHtml` 照 HEAD 160b0ae11（`:490`、`:890`）；H 排在 E 之後讀它 |
| 本批新測試檔 | A、B、C、D、E、G、H、J、K | N | `tests/registry-later.test.js`（A）、`tests/guard-readonly-chain.test.js`、`tests/guard-scratch-rm.test.js`（B）、`tests/plantasks-literal.test.js`、`tests/planindex.test.js`（C）、`tests/card-route-e2e.test.js`（D）、`tests/session-card-tab.test.js`（E）、`tests/erd.test.js`（G）、`tests/gate-redline.test.js`（H）、`tests/docs-audit-flows.test.js`（J）、`tests/diagram-drill.test.js`（K）；N 只用 `git log` 確認它們已落地 |
| bench arm 名 | M | M（使用者任務） | `lib/bench.js` 的 `ARMS` 新增 `rules`（載入 fankeel plugin）與 `bare`（不載入，`plugin: false`）；brain 對照的兩臂 `brain-opus`、`brain-sonnet`，`profile` 只差 `agent.fankeel-brain.model` |

## 分組

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A 交棒與排隊 | [2026-11-12-todo-batch-a-handover.md](2026-11-12-todo-batch-a-handover.md) | §1 | `lib/registry.js`、`lib/queued.js`、`scripts/drive.js`、`tests/drive.test.js`、`tests/registry-later.test.js`（新） | 300 | registry 欄 `later: string[]`（每筆 ≤120 字）；`task.js note "later: …"` 照舊可用，由 `registry.addNote` 改寫進 `later` | none |
| B 守門分類 | [2026-11-12-todo-batch-b-guard.md](2026-11-12-todo-batch-b-guard.md) | §2 | `lib/guard.js`、`tests/guard-readonly-chain.test.js`（新）、`tests/guard-scratch-rm.test.js`（新） | 250 | none | none |
| C plan 相依與分組規則 | [2026-11-12-todo-batch-c-plan-rules.md](2026-11-12-todo-batch-c-plan-rules.md) | §3 | `lib/plantasks.js`、`lib/planindex.js`（新）、`scripts/ledger.js`、`skills/fankeel-plan/SKILL.md`、`agents/fankeel-planner.md`、`skills/fankeel-build/SKILL.md`、`docs/90-agent/reference/rationale-plan.md`、`tests/skill-size.test.js`、`tests/plantasks-literal.test.js`（新）、`tests/planindex.test.js`（新）、`tests/fixtures/planindex/`（新） | 700 | `ledger.js --plan <index> lint` 讀索引：每組錯誤一行 `group <g>: <n> tasks > 3`、`group <g>: est. <n> lines > 800`、`<path>: owned by <g1> and <g2>`、`group <g>: <name> from group <g2> is not in 共用介面`；索引的欄位與「共用介面」表即本頁格式 | none |
| D 任務卡留存與合成 | [2026-11-12-todo-batch-d-card.md](2026-11-12-todo-batch-d-card.md) | §4 前三個 bullet 與測試 bullet | `scripts/task.js`、`scripts/record.js`、`scripts/land.js`、`lib/taskcard.js`、`tests/record-answer.test.js`（新）、`tests/card-md.test.js`（新）、`tests/card-route-e2e.test.js`（新） | 780 | 任務紀錄目錄、`card.md` 的形狀（共用介面表） | A（`later` 欄與 registry 讀取） |
| E 任務卡分頁 | [2026-11-12-todo-batch-e-card-tab.md](2026-11-12-todo-batch-e-card-tab.md) | §4 第四個 bullet（station 入口）；另替 K 組送出 `flows.json` | `assets/station/session-page.js`、`assets/station/session-page.css`、`assets/station/station.js`、`assets/station/fmt.js`、`lib/gatepage.js`、`lib/detail.js`、`lib/station.js`、`scripts/station.js`、`tests/session-card-tab.test.js`（新）、`tests/gatepage-records.test.js`（新）、`tests/station-flows-json.test.js`（新） | 800 | session 頁分頁 `#/s/<id>/card`（`TABS`、`SESSION_TABS` 與 `parseHash` 認得 `card`），`data-block="session-card"`；`/station/page/<session>/docs/90-agent/records/task-<started>/<file>.md` 可讀；`/station/flows.json`（共用介面表） | D（只用共用介面表的目錄與檔名；測試用 fixture，可與 D 並行） |
| F schema 紅線核心 | [2026-11-12-todo-batch-f-redline.md](2026-11-12-todo-batch-f-redline.md) | §5 第一、二個 bullet，測試 bullet 的 diff、落後與無 socket 三項 | `lib/schema-redline.js`（新）、`lib/profile.js`、`docs/01-guide/profile.md`（`node scripts/profile-table.js` 重生成，`tests/profile-table.test.js:13` 要它與 `KEYS` 一致）、`tests/schema-redline.test.js`（新）、`tests/fixtures/schema/`（新） | 450 | `lib/schema-redline.js`、profile 兩鍵（共用介面表） | none |
| G ERD | [2026-11-12-todo-batch-g-erd.md](2026-11-12-todo-batch-g-erd.md) | §5 第四個 bullet，測試 bullet 的 80 表一項 | `lib/erd.js`（新）、`lib/board.js`、`lib/chartroom/`（`core/`、`geometry/` 底下的檔）、`tests/erd.test.js`（新）、`tests/board-table-shape.test.js`（新）、`tests/fixtures/erd/`（新） | 750 | `lib/erd.js`（共用介面表）；board 語法新形狀 `table`，欄位列與接到欄位的邊 | F（只讀共用介面表的 `tables` 形狀；測試用自己的 fixture，可與 F 並行） |
| H verify gate 紅線 | [2026-11-12-todo-batch-h-gate-redline.md](2026-11-12-todo-batch-h-gate-redline.md) | §5 第三個 bullet，及 ERD 在 gate 頁的顯示與切換器 | `lib/gatereport.js`、`assets/station/gate-tab.js`、`assets/station/gate-frame.css`、`assets/station/i18n.js`（`det.*` 的英文，`tests/station-i18n.test.js:111-131`）、`tests/gate-redline.test.js`（新） | 400 | `parts.redline`（組內） | F、G、E（讀 E 改的 `assets/station/station.js`） |
| I 流程圖生成器 | [2026-11-12-todo-batch-i-flows.md](2026-11-12-todo-batch-i-flows.md) | §6 第一、二個 bullet，測試 bullet 的四張快照 | `lib/flows.js`（新）、`scripts/flows.js`（新）、`assets/station/flows.json`（新，生成）、`tests/flows.test.js`（新）、`tests/fixtures/flows/`（新） | 600 | `lib/flows.js`、`scripts/flows.js`、`flows.json`（共用介面表） | none |
| J 文件標記與防漂移 | [2026-11-12-todo-batch-j-flow-docs.md](2026-11-12-todo-batch-j-flow-docs.md) | §6 第三、四個 bullet，測試 bullet 的 docs-audit 一項 | `scripts/docs-audit.js`、`tests/docs-audit-flows.test.js`（新）、`docs/02-architecture/pipeline.md`、`docs/02-architecture/layout.md`、`docs/01-guide/design.md`、`docs/90-agent/reference/station.md`、`docs/03-decisions/2026-10-26-station-mermaid-pele.md` | 400 | docs-audit 的 defect 行 `flow region <page>:<line> <name> is stale — run node scripts/flows.js gen <page>` | I |
| K station 鑽入 | [2026-11-12-todo-batch-k-drill.md](2026-11-12-todo-batch-k-drill.md) | §6 第五個 bullet | `assets/station/diagram.js`、`assets/station/diagram.css`、`tests/diagram-drill.test.js`（新） | 450 | 路線圖節點 `data-drill="<stage>"`，麵包屑 `data-block="dg-crumbs"` | I（真 station 上抓得到 `flows.json` 要等 E；測試用 fixture，可與 E 並行） |
| M 兩項付費實驗 | [2026-11-12-todo-batch-m-bench.md](2026-11-12-todo-batch-m-bench.md) | §7 | `scripts/bench.js`、`lib/bench.js`、`tests/bench-rules-arm.test.js`（新）、`docs/90-agent/reports/evidence/2026-10-05-brain-model-ab/`、`docs/90-agent/reports/`（本批兩份新報告）、`docs/90-agent/reference/model-choice.md`、`docs/90-agent/todo/ponytail-1.md`、`docs/90-agent/todo/model-3.md` | 500 | bench arm 名（共用介面表） | none（兩個 `user` 任務放組內最後） |
| N TODO 收尾與再現 | [2026-11-12-todo-batch-n-todo.md](2026-11-12-todo-batch-n-todo.md) | §8、§9，§2 第一個 bullet 的「之後關掉該條」 | `docs/90-agent/todo/` 底下除 `ponytail-1.md`、`model-3.md` 以外本批碰到的條目檔（`away-10`、`away-11`、`speed-7`、`speed-8`、`speed-9`、`plan-3`、`record-5`、`verify-8`、`docs-1`、`stage-agents-10`、`entry-4`、`design-2`、`notify-3`、`tour-2`），以及再現時 `todo.js new` 新開的 `stage-agents-<n>.md` | 150 | none | A、B、C、D、E、F、G、H、I、J、K（關條目要等該條的工作落地） |

build order: A、B、C、E、F、G、I、M 同時開工；D 等 A；H 等 F、G 與 E；J 與 K 等 I；N 最後。

M 組的兩個實驗與 N 組的再現是 `user` 任務（在本 session 由使用者陪同跑，各 `--cap 15`，合計 $30），放在各自組內最後，沒有派出的任務依賴它們。spec §8 的「station 圖需要真瀏覽器驗證」不是 build 任務：verify 站開起 station 後列網址，使用者在真 gate 頁標記一個 node 並送出，所以 `entry-4` 在 N 組只補註、不關。別組做完的條目受 `FILE_CAP` 限制不在 N 組逐條改檔：N 組把 registry 的 `todo` 清單修成只剩本批做完的條目，land 的 `closeLines`（`scripts/record.js:182`）照清單印出帶 `--record` 的 `todo.js done`。

沒有任何檔跨組擁有。planner 回報的三處缺口（`flows.json` 在真 station 上送不出、`card` 分頁進不了 hash 路由、`det.*` 英文字串與 profile 頁）都已改成由單一組擁有，見 E、F、H 三列。

## Global Constraints

每份組 plan 照抄這一節，數值取自 `node scripts/map.js`、`CONTRIBUTING.md`、`package.json` 與測試：

- 執行環境 Node `>=22.13`（`package.json` 的 `engines`）；不加任何依賴。
- `lib/*.js` 是純函式、直接測；`lib/` 不得 require `scripts/` 或 `hooks/`，只能反方向（`CONTRIBUTING.md:20`「Core logic」列）。
- 每支 hook 在每條路徑都 exit `0`，連自己的錯誤也是（`CONTRIBUTING.md:22`「Hooks」列）。
- 每個 export 出去的名字都要有東西 import 它，測試算數（`tests/source.test.js:144`）；新的測試檔要先 `git add` 才看得到（`CONTRIBUTING.md:24`）。
- 每一站的規則區塊注入後要小於 `BLOCK_CAP = 2640` 字元（`lib/render.js:795`）。
- 新頁面在同一個變更裡補 `docs/README.md` 的索引列（`CONTRIBUTING.md:25`）；報告進 `docs/90-agent/reports`，參考頁進 `docs/90-agent/reference`（`.fankeel/map.md` filing）。
- 縮排：`lib/`、`hooks/`、`scripts/` 四個空白；測試檔沿用所在檔的縮排（新檔四個空白）。`lib/chartroom/` 沿用它自己的兩個空白。
- 版本號只用 `scripts/version.js` 動（`CONTRIBUTING.md:29`）；發版在 land，不在任何組的任務裡。
- Commit：`type: what changed`，60 字元以內（`lib/stages.js:219` `COMMIT`）。
- 被派出的 implementer 只跑自己任務的測試檔；整套由 parent 跑 `node scripts/suite.js --fast`。
- `READ_CAP = 1500`、`FILE_CAP = 3`（`lib/plantasks.js:387-388`）：`scripts/task.js` 有 2022 行，`Modify:` 一律帶行號範圍；每個任務最多三個 `Modify:`。
- CJK 字元直接寫進工具輸入，不轉義；暫存檔寫 brief 的 `scratch:` 目錄（`lib/render.js:677`），不寫系統暫存。
