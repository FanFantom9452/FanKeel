---
status: design-intent
last_verified: 2026-11-18
---

# TODO 全表盤點（11-18）— plan 索引

**Spec:** [../../../.fankeel/build/task-20261117T232931/design.md](../../../.fankeel/build/task-20261117T232931/design.md)
**Planned at:** 06785d682

survey 的結論在 `docs/90-agent/records/task-20261117T232931/survey.md`：`do now` 那 20 條，加上 design 核准的 Pane 圓環版（`.fankeel/build/2026-11-18-pane-foot-todo/mockup.html`）與花費頁帳號名。每條 TODO 的完整描述在 `docs/90-agent/todo/<id>.md`，survey.md 的每一行寫了使用者的選擇與引用的 path:line。

鄰居 session（untitled @ ask）正在改 `hooks/gate.js`、`scripts/sessions.js`、`tests/sessions-intercepts.test.js`、`lib/handoff.js`，任何一組都不改這四個檔。

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `node scripts/docs-check.js` 的 moved 行 | A, B, C, D, E, H | F | F 在其他組都做完後跑 `node scripts/docs-check.js`，照它印出的 `moved` 行改引用行號；其他組不改 `docs/90-agent/reference/registry.md`、`subagents.md`，只改自己擁有的程式 |
| `scripts/suite.js` 的防護 (5)（`--task` 在 suite.json 未提交時拒絕） | E | E2 | E2 改寫 `tests/ledger-task-check.test.js:214-236` 時依賴 E 已落地的 `scripts/suite.js`；E2 只讀不改 suite.js，E 只讀不改 ledger.js 與該測試 |
| `fankeel-todo-writer` agent | A | F, D | A 新增 `agents/fankeel-todo-writer.md` 並登記進 `.claude-plugin/plugin.json`、`tests/agents.test.js`，並改 `tests/init-docs.test.js:32`（17→18，檔案歸 F，A 先改這一行）；F 把 `docs/90-agent/reference/subagents.md` 的 seventeen 改成 eighteen 並加一列；D 在 `lib/stages.js` 加一句「碰到問題寫進報告的 `found:` 區塊」，放在進站時印一次的 `gateReportRule`；原計畫也放進受控階段的 `rulesFor`，build 時因 brain 簡報已到 9499／9500 而拿掉，那一半改由 A 的 `task.js stage` 拒絕兜住 |
| 只讀別組的檔（對照用，不改） | 擁有者 | 讀者 | B 讀 `hooks/pane.ts`（H）、`scripts/task.js`（A）、`tests/hook-reads-profile.test.js` 與 `docs/90-agent/reference/profile-keys.md`（C）；C、D、G 讀 `scripts/task.js`（A）；D 讀 `hooks/guard.js`（C）；E 讀 `scripts/ledger.js`（E2）；D 讀 `tests/skill-size.test.js`（B）量 land skill 的上限；F 讀 `lib/guard.js`（C）與 `hooks/pane-svg.ts`、`hooks/pane-lang.ts`、`hooks/pane-status.ts`（H）。都只讀，行號以讀的當下為準 |
| `task.js stage` 的 `found:` 拒絕 | A | D | A 讓 `task.js stage` 在報告的 `found:` 區塊有一項沒對到 TODO id 時拒絕換站，拒絕訊息點名 `fankeel:fankeel-todo-writer`；D 的規則句只說「碰到問題寫進 `found:`」 |
| `fankeel-todo-writer` 的回傳格式 | A | F | agent frontmatter `tools: [Read, Grep, Glob, Bash]`、`model: sonnet`、`effort: low`；每項回一行 `filed: <id>`、`dup: <id>` 或 `refused: <why>`；F 在 subagents.md 照這個寫 |
| `todoSvg` | H | F | H 的 TODO 圓環；F 的 users.md 照做完的程式描述 |
| Pane 的 foot 與 spend 長相 | H | F | `docs/02-architecture/users.md` 的 `## Frame` 照 H 做完的 `footSvg`（短標籤 模型／思考／遠端／監控站／EN，兩列高）與 `spendSvg`（分類圓環、點一段列出明細）改寫；H 不改 users.md |

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A task | [2026-11-18-todo-patrol-a-task.md](2026-11-18-todo-patrol-a-task.md) | survey do now：ask entry｜正式任務接不走（ask-2）、收工｜沒整合紀錄也放行（down-land-1，印一行提醒照放）、TODO 寫手｜碰到問題當下就記（todo-10，換站檢查 found: 區塊＋新增寫手 agent 兩者都做） | `scripts/task.js`, `scripts/record.js`, `agents/fankeel-todo-writer.md`, `.claude-plugin/plugin.json`, `tests/agents.test.js`, init-docs 測試的 :32 一行（檔案歸 F，見共用介面）, `tests/task-ask-adopt.test.js`, `tests/task-down-land.test.js`, `tests/todo-found.test.js` | 400 | none | none |
| B inject | [2026-11-18-todo-patrol-b-inject.md](2026-11-18-todo-patrol-b-inject.md) | ask entry｜可能觸發自動壓縮（ask-3）、design｜`design.skill`未注入（profile-7） | `hooks/inject.js`, `hooks/compact.ts`, `skills/fankeel-design/SKILL.md`, `tests/skill-size.test.js`（fankeel-design 上限 19400 跟著調）, `tests/inject-ask.test.js`, `tests/compact-ask.test.js`, `tests/design-skill-inject.test.js` | 250 | none | none |
| C guard | [2026-11-18-todo-patrol-c-guard.md](2026-11-18-todo-patrol-c-guard.md) | guard｜遞迴搜尋還有漏洞（guard-18）、profile｜`land.push` 仍擋（profile-6，`land.push` 為 true 時交棒後放行 push，加測試） | `lib/guard.js`, `hooks/guard.js`, `docs/90-agent/reference/profile-keys.md`（含 B 修好 profile-7 後把 `design.skill` 那列改成一致）, `tests/hook-reads-profile.test.js`（放寬 :75 的 `open >= 1`）, `tests/guard-recursive.test.js`, `tests/guard-push-profile.test.js` | 300 | none | none |
| D stages | [2026-11-18-todo-patrol-d-stages.md](2026-11-18-todo-patrol-d-stages.md) | 交棒｜親手做步驟說法不一（handover-hands-1，只改說法）、計畫歸檔｜有延後步驟沒例外（archive-plan-1，有延後就不歸檔）、閒置 agent｜續派重寫快取（cache-1，閒置超過 5 分鐘改派新的並給交接檔路徑） | `lib/stages.js`, `scripts/await.js`, `skills/fankeel-land/SKILL.md`（:193-195 有延後步驟不歸檔）, `skills/registry.json`（land 預算 2850→2900 後用 `node scripts/stage-registry.js` 重產；land 合併後再跑一次）, `tests/stages-handover-hands.test.js`, `tests/stages-archive-deferred.test.js`, `tests/await-idle-fresh.test.js` | 300 | none | none |
| E suite | [2026-11-18-todo-patrol-e-suite.md](2026-11-18-todo-patrol-e-suite.md) | suite 鎖｜EPERM 直接丟出（suite-9）、任務交件聯鎖｜五處防護缺口（entry-6，五條都做） | `lib/suitelock.js`, `scripts/suite.js`, `tests/suitelock-eperm.test.js`, `tests/suite-task-baseline.test.js` | 350 | none | none |
| E2 ledger | [2026-11-18-todo-patrol-e2-ledger.md](2026-11-18-todo-patrol-e2-ledger.md) | entry-6 的防護 (2)（`complete` 檢查 `run.n` 與範圍起點）與 (4) 的 ledger.js 半邊（從範圍起點 commit 讀 tier、壞的 suite.json 拒絕）；改寫 `tests/ledger-task-check.test.js:231-235`，因為 E 的防護 (5) 會擋它 | `scripts/ledger.js`, `tests/ledger-task-check.test.js` | 200 | none | E |
| F docs | [2026-11-18-todo-patrol-f-docs.md](2026-11-18-todo-patrol-f-docs.md) | docs｜七條引用行號漂移（docs-19）；TODO entry 的改寫與關閉（別專案試跑改成本地 Trovara 試跑一週；關掉 iPhone 配對兩條、資安審查、Agent Teams、外部事件叫醒；station｜又變得難用改成等版面重設任務）；users.md `## Frame` | `docs/90-agent/reference/registry.md`, `docs/90-agent/reference/subagents.md`, `docs/90-agent/todo/`, `docs/02-architecture/users.md`, `tests/init-docs.test.js`（只改 :22、:46、:47 的 seventeen；A 先改 :32） | 150 | none | A, B, C, D, E, H |
| G prose | [2026-11-18-todo-patrol-g-prose.md](2026-11-18-todo-patrol-g-prose.md) | 報告寫法｜白話版待並排比較（prose-1，兩版並排比：同一份報告用預設寫法與白話候選各寫一次，並排成一頁，使用者在 verify 挑） | `.fankeel/build/task-20261117T232931/prose-compare.html`, `.fankeel/prose.md`, `.fankeel/profile.json`（只在 verify 選了白話版時跑 `profile set prose.style`，只 stage 這一段）, `docs/90-agent/judgements/2026-11-15-plain-output-rules-compare.md`（文末加上使用者挑的結果）, `docs/90-agent/todo/prose-2.md`（挑白話版時新增） | 200 | none | none |
| H pane | [2026-11-18-todo-patrol-h-pane.md](2026-11-18-todo-patrol-h-pane.md) | design.md 的 Approach 與檔案表（Pane 各列）、mockup.html 與 mockup-review.md | `hooks/pane.ts`, `hooks/pane-status.ts`, `hooks/pane-svg.ts`, `hooks/pane-lang.ts`, `hooks/pane-agents.ts`, `tests/pane-status.test.js`, `tests/pane-svg.test.js`, `tests/pane.test.js`, `tests/overview-parity.test.js`（舊斷言照新設計改）, `tests/pane-todo-donut.test.js`, `tests/pane-spend-donut.test.js`, `tests/pane-foot-labels.test.js` | 800 | Pane 的 foot 與 spend 長相 | none |
| I spend | [2026-11-18-todo-patrol-i-spend.md](2026-11-18-todo-patrol-i-spend.md) | design.md 檔案表 `station-ui/src/lib/spend.ts` 一列 | `station-ui/src/lib/spend.ts`, `station-ui/src/lib/spend.test.ts`, `assets/station-v2/app.js`, `tests/station-spend-account-name.test.js` | 40 | none | none |

build order: A、B、C、D、E、G、H、I 同時開始，因為它們擁有的檔案互不重疊；E2 等 E 做完，因為它改的測試要配合 E 的防護 (5)；F 等其他各組都做完，因為行號引用要照改完的程式重新對，users.md 要照 H 做完的 Pane 改寫。

升版（minor，因為有 UI 改動）在 land 時於 main 合併後做，不是任何一組的任務。
