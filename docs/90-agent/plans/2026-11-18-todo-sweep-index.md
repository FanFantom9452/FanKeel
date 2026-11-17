---
status: design-intent
last_verified: 2026-11-18
---

# TODO 全表盤點：Pane 重新設計與 22 條小修 — plan 索引

**Spec:** [../../../.fankeel/build/task-20261117T162222/design.md](../../../.fankeel/build/task-20261117T162222/design.md)
**Planned at:** 20fa06391

這次要做的事有兩份來源。Pane 重新設計照 design.md（六個分頁：總覽、代理、Shell、任務、筆記、花費，見 design §1 到 §4）；其餘小修照 `.fankeel/build/task-20261117T162222/survey.md` 的 do now 條目，每條的修法與完成條件寫在 `docs/90-agent/todo/<id>.md`。這份工作超過一份 plan 的上限（3 個任務），所以拆成十二組，各組是一份一般 plan，`ledger.js --plan <組檔>` 原樣可用。

兩條 do now 不需要程式：`skill-1`（land SKILL 的位元組上限）在 HEAD 已經過關（`tests/skill-size.test.js:21` 上限 33400，檔案 33309 bytes），`title-6`（title 鉤子派工送兩次）使用者選接受現況，兩條都在 land 時關閉，所以沒有組。

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `handedBack(file, since)` | A | B | `lib/handoff.js:1057`，回 boolean：`file` 是 agent transcript，`since` 是毫秒時間戳，transcript 在 `since` 之後有 SubagentHandback 就回 true。A 不改它的簽名與語意，B 只呼叫它 |
| `TABS` | P1 | P2 | `hooks/pane-status.ts`：`export const TABS = ['overview', 'agents', 'shell', 'tasks', 'notes', 'spend'] as const`，`Tab = typeof TABS[number]`；`away` 併進 `tasks`，`todo` 拿掉 |
| `StatusInput.remote` | P1 | P2 | `hooks/pane-status.ts` 的 `StatusInput` 型別：`remote?: boolean \| null`，沒給就不畫，`null` 表示讀不到（畫成「不明」）。P2 讓 `remoteOf`（`hooks/pane.ts:377`）回 `Promise<boolean \| null>`，每個讀取失敗回 `null` |
| `StatusInput.collapsed` | P1 | P2 | `hooks/pane-status.ts`：`collapsed?: string[]`，被收起的 agent id；P2 的 `hooks/pane.ts` 在 `state` 裡逐節點記住它（只在記憶體，和現有 `state.folded` 一樣），每次重畫傳進 `statusRows` |
| `Row.agent` | P1 | P2 | `hooks/pane-status.ts` 的 `Row` 多一個可選欄位 `agent?: { id: string; depth: number; kids: number; spend: number; sum: number; folded: boolean; stalled: boolean }`；`spend` 是這個 agent 自己的美元花費，`sum` 是含子樹的合計（收起時畫 Σ）。代理頁每一層最多 8 列，超過的第 9 列是 `agent` 為空、文字為「還有 N 個」的列。P2 的 `agentsSvg` 改讀這個欄位，不再用正則找 ` ├ `／` └ ` |
| `AgentNode.stalled`、`STALL_MS`、`AgentFile.wrote` | P1 | P2, J | `lib/agentends.js` 匯出 `STALL_MS = 600000`（10 分鐘）與 `KEEP_MS = 604800000`，`readEnds(root, sessionId)` 與 `markEnded(root, sessionId, agentId, at)` 的簽名不變（J 只呼叫這兩個）；`hooks/pane-agents.ts` 的 `AgentFile` 多 `wrote?: number \| null`（transcript 的 mtime，毫秒），P2 的 `hooks/pane.ts` `agentFiles` 要填它；`agentTree(files, ended, since, now = Date.now())` 給每個節點 `stalled: boolean`：`end === null`、`wrote` 早於 `now - STALL_MS`，而且每個子孫不是已結束（`end !== null`）就是也停住。在跑的計數只算 `end === null && !stalled` |
| 總覽跳頁 hit | P1 | P2 | P1 的總覽 `Row` 多可選欄位 `jump?: Tab \| 'gate'`：路線與離開 → `'tasks'`，代理卡 → `'agents'`，背景終端卡 → `'shell'`，筆記卡 → `'notes'`，額度與花費 → `'spend'`，gate → `'gate'`，衝突沒有 `jump`。P2 在 `hooks/pane-svg.ts` 把有 `jump` 的塊畫出 › 並產生 `Hit`，`act` 是既有的 `{ press: 'tab', tab }`；`'gate'` 用既有的 `{ press: 'station', to: '#/s/<id>/gate' }`（`pressed()` 開 `url + act.to`，station 的 gate 路由在 `station-ui/src/lib/route.ts:51`） |
| 摺疊 agent 的 hit | P2 | P2 | `hooks/pane-svg.ts` 的 `Act` 多一種 `{ press: 'agent'; id: string }`，`hooks/pane.ts` 收到時切換 `state.collapsed` 裡的那個 id（組內使用，列出來是因為 P1 的 `Row.agent.id` 是它的來源） |
| `card.stalled` | P1 | P2 | `hooks/pane-lang.ts` 的 `Word` 多一個鍵 `card.stalled`，中文「停住」、英文 `stalled`；P2 畫代理卡的停住段時用 `say(lang, 'card.stalled')` |
| `scripts/task.js` | D | C | C 只以子行程跑既有的 `node scripts/task.js profile set <key> <value>`（`scripts/task.js:1387-1390`）；D 只改 `:2040-2070` 的 `cmdAway`，`profile set` 的行為不變，所以 C 和 D 可以同時做 |
| `lib/guard.js` | B | C | C 的 `profile-keys.md` 只引用 `lib/guard.js` 讀 profile 鍵的行（例如 `landAllows`、`PROFILE_KEY`），B 只新增 `recursiveSearchReason(command, cwd?)` 並在 `brainGitReason` 開頭呼叫，不改任何讀 profile 的行；B 先落地時 C 的行號以落地後的檔為準 |
| `render.js --max <s>` | D | J | J 的 station 瀏覽器測試以子行程跑 `node scripts/render.js ... --max <秒>`；D 新增 `preflight` 子指令，不改既有的 `--max` 旗標（`scripts/render.js:117-119` 拒絕 `--max 0`） |
| `scripts/docs-check.js` | F | K | K 只以子行程跑既有的 `node scripts/docs-check.js` 並讀它印的 gone／moved 行；F 只讓它多跑 `suite.js --docs` 那一層，gone／moved 的判定與輸出格式不變 |
| `skills/fankeel-build/SKILL.md` | D | C | C 的 `profile-keys.md` 只引用它講 `sensitive.review` 的那一句，測試只讀不改；D 在 Setup 加一段 preflight，不動那一句；D 先落地時 C 的行號以落地後的檔為準 |
| ask entry | E | P2 | `node <plugin>/scripts/judge.js open --session <id>`：沒有 active entry 時，在 registry 寫一個 `{ active: true, stage: 'ask', class: 'ask', task: '' }` 的 entry，印 `judge.js: opened ask entry for <id8>`，exit 0；已有 active entry 時不動，印 `judge.js: <task> is active — nothing opened`，exit 0。`lib/stages.js` 匯出 `ASK = { stage: 'ask', class: 'ask', means }`，不加進 `CLASSES`（`CLASSES` 的值是 `{ route, means }`，`tests/route.test.js:222` 鎖住三個鍵），`ask` 不是受控站。P2 讓 `hooks/pane.ts` 的 `look()`（`:756-758`）把 `stage === 'ask'` 的 active entry 當成有任務，展開面板，路線圖不畫 |

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A await | [2026-11-18-todo-sweep-a-await.md](2026-11-18-todo-sweep-a-await.md) | todo `await-27`、`await-28`、`agent-3`、`await-29` | `lib/handoff.js`, `scripts/await.js`, `tests/await-timeout.test.js`, `tests/await-workflow-fence.test.js`, `tests/await-woken.test.js`, `tests/await-busy-self.test.js` | 450 | `handedBack(file, since)` | none |
| B hooks | [2026-11-18-todo-sweep-b-hooks.md](2026-11-18-todo-sweep-b-hooks.md) | todo `handback-1`、`commit-9`、`guard-17` | `hooks/wake-gate.js`, `.claude-plugin/plugin.json`, `scripts/commit.js`, `lib/guard.js`, `tests/contract.test.js`, `tests/hook.test.js`, `docs/01-guide/development.md`, `tests/wake-gate.test.js`, `tests/commit-exit.test.js`, `tests/guard-recursive.test.js` | 450 | none | A |
| C plugin-profile | [2026-11-18-todo-sweep-c-profile.md](2026-11-18-todo-sweep-c-profile.md) | todo `plugin-1`、`profile-5`、`quota-4` | `scripts/plugin-prune.js`, `tests/plugin-prune.test.js`, `docs/90-agent/reference/profile-keys.md`, `docs/README.md`, `tests/hook-reads-profile.test.js`, `.fankeel/profile.json`, `docs/90-agent/todo/profile-6.md`, `docs/90-agent/todo/profile-7.md` | 400 | none | none |
| D render | [2026-11-18-todo-sweep-d-render.md](2026-11-18-todo-sweep-d-render.md) | todo `render-7` | `.fankeel/render.json`, `lib/shots.js`, `scripts/render.js`, `scripts/task.js`, `skills/fankeel-build/SKILL.md`, `skills/fankeel-verify/SKILL.md`, `agents/fankeel-render-reviewer.md`, `tests/render-preflight.test.js`, `tests/shots-origins.test.js` | 500 | none | none |
| E ask | [2026-11-18-todo-sweep-e-ask.md](2026-11-18-todo-sweep-e-ask.md) | todo `entry-9`（面板那一半在 P2） | `scripts/judge.js`, `lib/stages.js`, `skills/fankeel-ask/SKILL.md`, `tests/judge-ask-entry.test.js` | 250 | ask entry | none |
| F suite | [2026-11-18-todo-sweep-f-suite.md](2026-11-18-todo-sweep-f-suite.md) | todo `suite-6`、`suite-7`、`suite-8`、`test-24` | `lib/suite.js`, `scripts/suite.js`, `scripts/docs-check.js`, `.fankeel/suite.json`, `tests/bench-role-*.test.js`, `tests/sources-doc.test.js`, `tests/suite-retry.test.js`, `tests/suite-retry-files.test.js`, `tests/suite-docs-tier.test.js`, `tests/bench-slow.test.js` | 500 | none | none |
| G repo-template | [2026-11-18-todo-sweep-g-repo.md](2026-11-18-todo-sweep-g-repo.md) | todo `test-25` | `tests/helpers/repo.js`, `tests/repo-template.test.js`, `tests/ledger-ranges.test.js`, `tests/profile.test.js`, `tests/survey.test.js`, `tests/task-control.test.js`, `tests/orient.test.js`, `tests/todo-check-folder.test.js`, `tests/ledger-lint.test.js`, `tests/card-route-e2e.test.js`, `tests/ledger.test.js`, `tests/argv.test.js`, `tests/worktree-paths.test.js`, `tests/stages.test.js`, `tests/map.test.js`, `tests/init-entry.test.js`, `tests/docs-check.test.js` | 700 | none | none |
| H in-process | [2026-11-18-todo-sweep-h-inproc.md](2026-11-18-todo-sweep-h-inproc.md) | todo `test-26` | `tests/tune.test.js`, `tests/wait.test.js`, `tests/drift.test.js`, `tests/eval.test.js`, `tests/why.test.js`, `tests/cli-contract.test.js` | 600 | none | none |
| J flaky | [2026-11-18-todo-sweep-j-flaky.md](2026-11-18-todo-sweep-j-flaky.md) | todo `flaky-9` | `tests/inject.test.js`, `tests/station-flow-expect.test.js`, `tests/agent-end.test.js`, `tests/station-real-305.test.js` | 300 | none | P1 |
| K station-doc | [2026-11-18-todo-sweep-k-station-doc.md](2026-11-18-todo-sweep-k-station-doc.md) | todo `docs-18` | `docs/90-agent/reference/station.md`, `docs/90-agent/todo/docs-18.md` | 0 | none | none |
| P1 pane-model | [2026-11-18-todo-sweep-p1-pane-model.md](2026-11-18-todo-sweep-p1-pane-model.md) | design §1 第 1、3 條，§2 第 1、2 條的資料面，§3 全部 | `hooks/pane-status.ts`, `hooks/pane-lang.ts`, `hooks/pane-agents.ts`, `lib/agentends.js`, `tests/pane-status.test.js`, `tests/pane-agents.test.js`, `tests/pane-lang.test.js`, `tests/agentends-stalled.test.js` | 600 | `TABS`、`StatusInput.remote`、`StatusInput.collapsed`、`Row.agent`、`AgentNode.stalled`、`STALL_MS`、總覽跳頁 hit | none |
| P2 pane-draw | [2026-11-18-todo-sweep-p2-pane-draw.md](2026-11-18-todo-sweep-p2-pane-draw.md) | design §1 第 2 條，§2 第 1、3 條的畫面面，§4 全部，Files 表 `hooks/pane-svg.ts`、`hooks/pane-tabs.ts`、`hooks/pane.ts`、`docs/02-architecture/users.md` 四列，proves it done | `hooks/pane-svg.ts`, `hooks/pane-tabs.ts`, `hooks/pane.ts`, `docs/02-architecture/users.md`, `tests/pane-svg.test.js`, `tests/pane.test.js` | 700 | 摺疊 agent 的 hit | P1, E |

build order: A、C、D、E、F、G、H、K、P1 同時開工；B 等 A；J 等 P1；P2 等 P1 與 E。

組間的三條邊界寫在這裡，因為它們不是名字而是範圍。C 的 `profile-5` 若查出某個 hook 沒讀 profile，而那個 hook 檔屬於別組，就只在 `profile-keys.md` 記下判決並開一條 TODO，不改那個檔。J 只改測試檔；若某個紅燈的原因在 `lib/agentends.js` 或 `hooks/agent-end.js`，J 記下原因、不改原始碼。G 的清單裡 `tests/argv.test.js`、`tests/stages.test.js`、`tests/init-entry.test.js` 在 HEAD 沒有 `git init`（它們的 `'init'` 是動詞或站名），所以 G 實際改 12 個檔，test-25 的「15 個檔」在 G 的 Coverage 裡記為 struck。E 的 ask entry 還不能被後來的正式任務接手，因為 `scripts/task.js:594` 與 `:1582` 只接受 `stage === 'init'` 的 entry，而 `scripts/task.js` 屬於 D，所以這一半留成 TODO。G 與 H 的測試檔清單互不重疊，也不含 J、F、P1、P2 擁有的檔。
