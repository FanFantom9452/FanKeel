---
status: design-intent
last_verified: 2026-11-18
---

# TODO 全表盤點 F docs Implementation Plan

**Goal:** 把 docs-19 的引用行號對回改完的程式、讓 subagents.md 與 `tests/init-docs.test.js` 數到第十八個 agent `fankeel-todo-writer`、照 survey 改寫兩條 TODO entry，並讓 users.md 的 `## Frame` 說出 H 組做完的 Pane 底部、TODO 圓環與花費圓環。
**Architecture:** 幾乎都是文件。行號照 build 當下 `node scripts/docs-check.js` 印出的 `moved` 行逐條改，不寫死號碼，因為 A、B、C、D、E、H 先改了程式；改完行號再把 subagents.md 的 seventeen 改成 eighteen 並加 `fankeel-todo-writer` 那段，句型不動，`tests/init-docs.test.js` 引用那些句子的三條斷言在同一個 task 跟著換數字；兩條 entry 的改寫沒有對應的動詞，直接改檔；users.md 照 H 做完的 `footSvg`、`spendSvg`、`todoSvg` 改寫。survey 要關的條目不在這組關，由 land 用 `todo.js done` 關。
**Tech Stack:** Node（`node --test`），`scripts/docs-check.js`、`scripts/todo-check.js`；沒有新的依賴。
**Spec:** [../../../.fankeel/build/task-20261117T232931/design.md](../../../.fankeel/build/task-20261117T232931/design.md)
**Planned at:** 06785d682

## Global Constraints

- 這一組在 A、B、C、D、E、H 都做完之後才開始（index 的 `build order:`）；開始前 `git log --oneline -15` 要看得到那六組的 commit。
- 不改 `hooks/gate.js`、`scripts/sessions.js`、`tests/sessions-intercepts.test.js`、`lib/handoff.js`（鄰居 session 正在改，index 第 13 行）。
- 只改 `docs/90-agent/reference/registry.md`、`docs/90-agent/reference/subagents.md`、`docs/90-agent/todo/` 底下的檔、`docs/02-architecture/users.md`，以及 `tests/init-docs.test.js` 的 `:22`、`:46`、`:47` 三行（`:32` 的 17→18 屬 A Task 3；這三行由 coordinator 2026-11-18 指給 F，index 的 owns 欄還沒列，見 notes）。`docs-check.js` 印出的其他頁（例如 `docs/90-agent/reference/profile-keys.md` 屬 C 組、`collisions.md`、`improvement-brief.md`、`docs/01-guide/profile.md`）不在這組，不改。
- 這組不跑 `todo.js done`：survey 要關的 phone-qr-1、phone-qr-2、security-1、agent-2、away-6 與每條 do-now entry 都在 land 關（見 Coverage）。
- TODO 的 `state` 只能是 `ready`、`decision`、`blocked`、`watch`、`done`（`lib/todo.js:315`）。
- TODO 的 title 是「對象｜狀態」，一個全形 ｜ 兩邊都有字（`scripts/todo.js:100`）；title 與 description 不可有沒包反引號的路徑（`scripts/todo.js:103-108`，`tests/source.test.js` 會讓整套失敗）。
- TODO 本文至少 200 字元，寫出來源、要變成什麼、怎樣算做完（`node scripts/todo-check.js` 的 thin body 警告）。
- `docs/02-architecture/users.md` 必須保留 `\n## Frame\n` 與 `\n## Roles\n`（`tests/users-doc.test.js:16`）。
- subagents.md 的句型由 `tests/init-docs.test.js:22`、`:23`、`:38`、`:46`、`:47` 引用：只換數字字（seventeen→eighteen、Fifteen→Sixteen），`:22`、`:46`、`:47` 跟著換；`` `fankeel-init-scout` and `fankeel-retro` — carry `tools: [Read, Grep, Glob, Bash]` `` 與 `` dispatched only by a stage agent: `fankeel-mover`, `fankeel-mutator` and `fankeel-writer` `` 兩句一字不動。
- commit 訊息照 repo 慣例 `docs: ...`，結尾加 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。
- implementer 只跑自己的檢查指令，不跑整套；整套由 parent 在 commit 前跑 `suite.js --fast`。

## Risks

- 某條 `moved` 行引用的符號被別組改名或刪掉，`grep` 找不到 — Task 1、Task 2 — 先 `grep -nF` 那段引號；找不到時讀那一段文件的上下文，改成程式裡現在負責同一件事的名字與行，並在 commit 訊息裡寫出換了哪個名字。
- 同一個引號在目標檔出現好幾次（例如 `handover`、`stop`、`index.html`、`model`）— Task 1、Task 2 — 挑定義那一行（`function handover`、`EMITTED` 那一行）或文件那句話描述的那一處，不是第一個出現的；改完重跑 `docs-check.js` 確認那條不再印。
- `tests/init-docs.test.js:33`（`agents/` 下每個檔都要在 subagents.md 出現）從 A Task 3 加進 `fankeel-todo-writer` 起就是紅的，一直紅到 Task 2 落地；`:22`、`:46`、`:47` 在 subagents.md 改字的那一刻也會紅 — Task 2 — subagents.md 與三行斷言在同一個 commit 改，第 5 步跑整個檔，全綠才 commit；A 落地到 F Task 2 落地之間整套會紅這一條，parent 要知道。
- H 組做出來的字樣與這份計畫寫的不一樣 — Task 3 — 先讀 `hooks/pane-svg.ts` 的 `footSvg`、`spendSvg` 與 `todoSvg`、`hooks/pane-lang.ts` 的字串，以程式為準寫 users.md。
- docs-19 本身不在這裡關：它由 land 依 `skills/fankeel-land/SKILL.md:162` 用 `todo.js done docs-19 --record ...` 連任務紀錄一起關 — 不影響任何 task。

## Task 1: 改寫兩條 TODO entry，TODO 資料夾的引用行號

依 `docs/90-agent/records/task-20261117T232931/survey.md`：foreign-1 改成在本地 Trovara 試跑一週；station-103 改成等 station 版面重新設計的任務。docs-19 落在 TODO 資料夾的 moved 行（2026-11-18 是 model-3.md:12）也在這裡改，因為 Task 2 已滿三個檔。

**Files:**
- Modify: `docs/90-agent/todo/foreign-1.md` — 整檔改寫
- Modify: `docs/90-agent/todo/station-103.md` — 整檔改寫
- Modify: `docs/90-agent/todo/model-3.md:12` — docs-check 對它印的 `moved` 行改到現在的行號（2026-11-18 是 `lib/stages.js:852 does not hold` `model`）
- Read: `scripts/docs-check.js` — `moved` 行的格式
- Read: `lib/todo.js` — `STATES`
- Read: `docs/90-agent/records/task-20261117T232931/survey.md` — 使用者的選擇

**Interfaces:**
- Consumes: `node scripts/docs-check.js` 的 moved 行 — 產出組 A、B、C、D、E、H；形狀 `  moved: <doc>:<n>  <target>:<line> does not hold \`<quote>\`  [<role>]`
- Produces: none

**Dispatch:** implementer, sonnet — 兩個檔的全文都在計畫裡，model-3 是「找引號在哪一行、改號碼」，照抄加檢查。

1. 把 `docs/90-agent/todo/foreign-1.md` 整檔換成下面這份（改 title、description、state，拿掉只屬於 blocked 的 timing 與 stamp，本文加一段 11-18 的決定）：

```md
---
label: foreign
title: 別專案試跑｜改在本地 Trovara 跑一週
description: 現在：fankeel 好不好用的證據幾乎全來自這一個 repo；數崩壞的量具已經有了，`scripts/sessions.js` --breakdowns 會數 verify 退回 build、沒到 land 就停下、hook 拒絕的操作、hook 逾時或出錯各幾次。 缺什麼：還沒有別的專案用 fankeel 跑滿一週；RH 環境一直沒備妥，2026-11-18 使用者改為先在本機的 Trovara 跑一週。 不補會怎樣：不知道這套設計在別的 repo 上會崩幾次、哪一種最多。
state: ready
link: scripts/sessions.js
group: 在別的專案跑一週
---

來源：2026-10-09 工作流評審第六條（docs/90-agent/reports/2026-10-09-workflow-review.md）與同日 design 第 6 節。量具已在：node scripts/sessions.js --breakdowns --project <slug> --since <date> 數 verify 退回 build、沒到 land 就 stood down、fankeel hook 拒絕的 tool call、hook 逾時或出錯，每筆附時間。要做的：挑一個本機已有 .fankeel 的非 fankeel 專案，一週內的任務都走 fankeel；一週後跑上面那行，refused 已於 2026-10-09 對本機 transcript 核對過，正規式現在兩種形狀都吃；這一週還要核對的是 hookErrors 陣列裡一項長什麼樣，目前只見過空陣列。完成條件：docs/90-agent/reports/<date>-foreign-week.md 寫出四個數字與每筆的 session id，結論一句：這套設計在別的 repo 上崩了幾次、哪一種最多。

2026-10-25 盤點：使用者選定 Trovara（F:/ymlab/SBIR/ProjectWorkspace/Trovara）作為跑一週的專案，條目維持 Blocked，等那一週跑完。

2026-11-01 教授談話（語音 261101_151532.txt L1022–L1051）：跑一週的專案由 Trovara 改為 RH，也就是教授的專案。要先 clone，裝好 Lumos X 與 Remote X，照它的 README 設好 Datapath，並從 NAS 同步資料，才跑得起來。談話另提到德隆是設計文件超過一個 context 的案例（L687–L797），那是同事試的，不是這位開發者。條目維持 blocked，等 RH 環境備妥並跑滿一週。

2026-11-18 TODO 全表盤點 survey：RH 只有 AGENTS.md 與 CLAUDE.md，環境一直沒備妥。使用者說 RH 那個先刪、先拿本地 Trovara 測試，所以跑一週的專案改回本機的 Trovara（F:/ymlab/SBIR/ProjectWorkspace/Trovara），RH 的 clone、Lumos X、Remote X、Datapath 與 NAS 同步不再是開始的條件，條目改為 ready。做法與完成條件照第一段：一週內 Trovara 的任務都走 fankeel，一週後跑 --breakdowns，寫出四個數字的報告。
```

2. 把 `docs/90-agent/todo/station-103.md` 整檔換成下面這份（state 由 decision 改 blocked，等另開的 station 版面重新設計任務；已查證的事實原樣保留）：

```md
---
label: station
title: station｜等版面重新設計任務
description: 現在：使用者覺得 station 又變得很難用；全站已是 React，資料靠每 3 秒重抓整包來更新。 缺什麼：使用者 2026-11-18 選了重新設計版面，要另開一個 station 版面重新設計的任務，這條等那個任務。 不補會怎樣：沒有那個任務就只能猜著改，可能改了輪詢卻沒解決真正難用的地方。
state: blocked
group: station 版面重新設計
timing: after: station 版面重新設計的任務開出並做完
stamp: 2026-11-18
---

來源：2026-11-18 TODO 全表盤點 design 站，使用者原話「我現在覺得整個 STATION 又變得好難用，已經全部都遷移到 REACT 了嗎？可以更新局部的這樣？」使用者還沒說哪個部分難用。

已查證的事實：
- 全站除了專案資料夾裡的靜態任務／gate HTML 之外，都已是 React：station-ui/src/App.tsx:30 列出 11 頁；/f/<id>/<tab> 會轉址到 /#/s/…，見 scripts/station.js:863。
- 資料靠輪詢：station-ui/src/lib/poll.js:11 的 POLL_MS = 3000；station-ui/src/App.tsx:60 一個 setInterval 每 3 秒重抓整包 /station/station-data.js，整個 data 換掉。元件沒有 memo，整棵樹每次都重算，只靠 key 讓 DOM 局部更新。
- 已有分區端點 /station/spend、/pane/<id>.json、/detail/<id>.js，但輪詢沒有使用。沒有 SSE，也沒有 websocket。
- 手機 /m 每 5 秒抓 /station/mobile.json、每 2 秒抓 /station/phone.json（Mobile.tsx:452、:478）。

2026-11-18 TODO 全表盤點 survey 的決定：使用者在四個選項裡選了重新設計版面，要另開一個任務做，不在盤點裡改。條目由 decision 改為 blocked，等 station 版面重新設計的任務開出；那個任務先請使用者指出哪幾頁、哪個動作難用（慢、找不到、點不到），再決定版面怎麼重排，以及要不要順便改成分區抓取或 SSE、加 memo。

完成條件：使用者指出的難用點各有一個可重現的量測或操作步驟，且版面重新設計的任務落地後該量測或步驟通過。
```

3. 改 TODO 資料夾裡的 moved 行。列出來：

```sh
cd F:/ymlab/fankeel
node scripts/docs-check.js 2>&1 | grep -E "moved: docs/90-agent/todo/[^ ]+\.md:"
```

2026-11-18 只有一條：`moved: docs/90-agent/todo/model-3.md:12  lib/stages.js:852 does not hold` 加上引號 `model`；以印出來的為準。每一條：

```sh
cd F:/ymlab/fankeel
grep -nF -- '<quote>' <target>
```

讀文件那一行那句話描述的是哪一處（model-3.md:12 說的是 `lib/stages.js` 裡 brain 用哪個 model 的那段），在印出的行裡挑對上的那一行，把文件裡的 `<target>:<舊號碼>` 改成 `<target>:<新號碼>`，其他字不動。引號找不到（被改名）就照 Risks 第一條。印出 model-3 以外的 todo 檔時一樣照做（TODO 資料夾整個屬這組）。

4. 跑檢查：兩條的狀態要對、連結要都解析、這兩檔不可有 thin body、docs-check 不可對 TODO 資料夾印 moved、不可對這兩檔印任何東西：

```sh
cd F:/ymlab/fankeel
grep -H "^state:" docs/90-agent/todo/foreign-1.md docs/90-agent/todo/station-103.md
node scripts/todo-check.js
node scripts/docs-check.js 2>&1 | grep -E "todo/(foreign-1|station-103)\.md|moved: docs/90-agent/todo/" || echo "no findings on the todo folder"
node --test tests/todo-check-folder.test.js tests/todo-plain-rule.test.js
```

預期：foreign-1 是 `state: ready`，station-103 是 `state: blocked`；todo-check 印 `All links resolve` 與 `no stale citations`，警告裡沒有 foreign-1、station-103；第三個指令印 `no findings on the todo folder`；兩個測試檔全過。

5. Commit：

```sh
cd F:/ymlab/fankeel
git add -u docs/90-agent/todo/
git commit -m "docs: rewrite foreign-1 for a local Trovara week and station-103 to wait on the layout task; model-3 cites the line (docs-19)" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Task 2: reference 頁的引用行號（docs-19），subagents.md 與 init-docs 測試數到十八個

**Files:**
- Modify: `docs/90-agent/reference/registry.md:30-40` — docs-check 對它印的每條 `moved` 行改到現在的行號（2026-11-18 是第 33、34、36、38 行）
- Modify: `docs/90-agent/reference/subagents.md:28-605` — 同上（2026-11-18 是第 88、602 行）；第 28、30、32、65-66、130 行 seventeen→eighteen 並列入 `fankeel-todo-writer`；第 114 行後加一段寫手
- Modify: `tests/init-docs.test.js:22-47` — `:22`、`:46`、`:47` 三條斷言的 seventeen→eighteen、Fifteen→Sixteen（`:32` 由 A Task 3 改，不動）
- Read: `scripts/docs-check.js` — `moved` 行的格式
- Read: `docs/90-agent/todo/docs-19.md` — 完成條件
- Read: `agents/fankeel-todo-writer.md` — A 寫的 frontmatter 與 Return
- Read: `lib/guard.js` — `READ_ONLY_AGENTS`（`:313`）

**Interfaces:**
- Consumes: `node scripts/docs-check.js` 的 moved 行 — 產出組 A、B、C、D、E、H；形狀 `  moved: <doc>:<n>  <target>:<line> does not hold \`<quote>\`  [<role>]`
- Consumes: `fankeel-todo-writer` agent — 產出組 A；`agents/fankeel-todo-writer.md`，`tools: [Read, Grep, Glob, Bash]`、`model: sonnet`、`effort: low`，回一行 `filed: <id>`、`dup: <id>` 或 `refused: <why>`；A Task 3 把 `tests/init-docs.test.js:32` 改成 18，`:33` 從那時起紅到這個 task 落地
- Produces: none

**Dispatch:** implementer, sonnet — 每條行號都是「找引號在哪一行、改號碼」，subagents.md 與測試的字全在計畫裡，步驟與判斷規則都寫在下面。

1. 列出這個 task 要改的 moved 行（只看兩頁 reference），存到 scratch 檔：

```sh
cd F:/ymlab/fankeel
mkdir -p .fankeel/build/task-20261117T232931/scratch
node scripts/docs-check.js 2>&1 | grep -E "moved: docs/90-agent/reference/(registry|subagents)\.md:" | tee .fankeel/build/task-20261117T232931/scratch/f-moved.txt
wc -l < .fankeel/build/task-20261117T232931/scratch/f-moved.txt
```

這一步先做、第 4 步的 subagents.md 改寫後做，所以文件行號在改號碼時不會動，變的是右邊程式的行號。2026-11-18 的這份清單有 14 條（registry.md:33 三條、:34、:36 三條、:38 兩條，subagents.md:88、:602）；A 到 H 改過程式之後數目與號碼會變，以這一步印出來的為準。

2. 每一條 moved 行，照這三步改：

   a. 在目標檔找引號現在在哪幾行（`<target>` 與 `<quote>` 照抄那一行反引號裡的字）：

```sh
cd F:/ymlab/fankeel
grep -nF -- '<quote>' <target>
```

   b. 挑對的那一行：引號是函式或常數名（`addStuck`、`markStuckSeen`、`handover`、`handoverDeletes`、`deleteAllows`、`EMITTED` 這類）就挑宣告它的那行（`function addStuck(`、`const EMITTED =`）；引號是一段程式（`Date.now()`、`sessions/`、`if (payload.tool_name === 'Write' || payload.tool_name === 'Edit') {`、`index.html`）就挑文件那句話描述的那一處——讀文件那一行的前後句，再讀 `<target>` 那幾行的上下文，對上的那一處。同一句裡同一個 `<target>` 有好幾個號碼時（registry.md:33 的 `lib/registry.js:969` 與 `:986`），各自對各自的引號。

   c. 在文件那一行把 `<target>:<舊號碼>` 改成 `<target>:<新號碼>`，引號與其他字不動。例：docs-check 印 `moved: docs/90-agent/reference/registry.md:33  lib/registry.js:969 does not hold \`addStuck\``，`grep -nF -- 'addStuck' lib/registry.js` 印出 `981:function addStuck(root, sid, entry) {` 時，把 registry.md 第 33 行的 `lib/registry.js:969` 改成 `lib/registry.js:981`。

   找不到引號時（符號被改名或刪了）照 Risks 第一條處理，並把那條記在 scratch 檔：

```sh
cd F:/ymlab/fankeel
echo "<doc>:<n> <target> <quote> — renamed to <new name> at <target>:<line>" >> .fankeel/build/task-20261117T232931/scratch/f-renamed.txt
```

3. 重跑第 1 步的 grep，直到它什麼都不印：

```sh
cd F:/ymlab/fankeel
node scripts/docs-check.js 2>&1 | grep -E "moved: docs/90-agent/reference/(registry|subagents)\.md:" || echo "no moved lines in F's reference pages"
```

最後一行要是 `no moved lines in F's reference pages`。

4. 數到十八個。先確認 A 的 agent 檔在、A 已把 `:32` 改成 18，並看 `:33` 正因為 subagents.md 還沒寫到它而紅：

```sh
cd F:/ymlab/fankeel
ls agents/*.md | wc -l
grep -n "fankeel-todo-writer" .claude-plugin/plugin.json
grep -n "names.length, 1[78]" tests/init-docs.test.js
node --test tests/init-docs.test.js 2>&1 | grep "fankeel-todo-writer" | head -3
```

第一行要是 `18`，第二個指令要印一行，第三個印 `names.length, 18`，第四個印出 `fankeel-todo-writer`（`:33` 的失敗訊息）。前三個不對就停下回報，A 還沒做完。

   在 `docs/90-agent/reference/subagents.md` 做下面五處替換（每處左邊的字在檔裡只出現一次）：

```md
## The seventeen agents this plugin defines
```

在 `docs/90-agent/reference/subagents.md` 換成：

```md
## The eighteen agents this plugin defines
```

在 `docs/90-agent/reference/subagents.md` 找到：

```md
Seventeen subagent types are not just described in prose — they are declared as
```

在 `docs/90-agent/reference/subagents.md` 換成：

```md
Eighteen subagent types are not just described in prose — they are declared as
```

在 `docs/90-agent/reference/subagents.md` 找到：

```md
`fankeel-retro`, `fankeel-researcher` and `fankeel-planner`.
```

在 `docs/90-agent/reference/subagents.md` 換成：

```md
`fankeel-retro`, `fankeel-researcher`, `fankeel-planner` and `fankeel-todo-writer`.
```

在 `docs/90-agent/reference/subagents.md` 找到：

```md
carries what that denylist actually matches, not restated here. Fifteen of
the seventeen agents hold `Bash`; `fankeel-fixer` and `fankeel-researcher` are the two that do not —
```

在 `docs/90-agent/reference/subagents.md` 換成：

```md
carries what that denylist actually matches, not restated here. Sixteen of
the eighteen agents hold `Bash`; `fankeel-fixer` and `fankeel-researcher` are the two that do not —
```

在 `docs/90-agent/reference/subagents.md` 找到：

```md
Three of the seventeen are dispatched only by a stage agent: `fankeel-mover`,
```

在 `docs/90-agent/reference/subagents.md` 換成：

```md
Three of the eighteen are dispatched only by a stage agent: `fankeel-mover`,
```

   再在 `docs/90-agent/reference/subagents.md`，找到這一行：

```md
`context.js add` when the prompt names a session id.
```

在 `docs/90-agent/reference/subagents.md` 那一行後面空一行，加上這一段：

```md
`fankeel-todo-writer` files one problem a stage met as a TODO entry the
moment it is met. A stage report ends with a `found:` block, one `- ` item
per problem, and `task.js stage` refuses to leave a stage while an item names
no TODO id (`foundGaps` in `scripts/record.js`); the refusal names this agent.
A stage agent or the controller sends one writer per problem, with its
`path:line` and the project root. It lists the open entries with
`todo.js list`, returns `dup: <id>` when one already says it, and otherwise
runs `todo.js new` and returns `filed: <id>`; `refused: <why>` is the third
answer. It carries `tools: [Read, Grep, Glob, Bash]` at `model: sonnet`,
effort `low`, and its `Bash` runs those two commands and nothing else. It is
not on `guard.js`'s read-only list (`READ_ONLY_AGENTS` in `lib/guard.js`),
because `todo.js new` writes the entry file.
```

   在 `tests/init-docs.test.js` 做兩處替換。`:22`：

```js
    assert.match(flat('subagents.md'), /## The seventeen agents this plugin defines/);
```

在 `tests/init-docs.test.js` 換成：

```js
    assert.match(flat('subagents.md'), /## The eighteen agents this plugin defines/);
```

在 `tests/init-docs.test.js` 的 `:46-47`：

```js
    assert.match(text, /Fifteen of the seventeen agents hold `Bash`; `fankeel-fixer` and `fankeel-researcher` are the two that do not/);
    assert.match(text, /Three of the seventeen are dispatched only by a stage agent/);
```

在 `tests/init-docs.test.js` 換成：

```js
    assert.match(text, /Sixteen of the eighteen agents hold `Bash`; `fankeel-fixer` and `fankeel-researcher` are the two that do not/);
    assert.match(text, /Three of the eighteen are dispatched only by a stage agent/);
```

5. 確認沒有因為改號碼或加段落而新出現的 `moved`、`past end` 或 `gone`，init-docs 的 test 全綠：

```sh
cd F:/ymlab/fankeel
node scripts/docs-check.js 2>&1 | grep -E "docs/90-agent/reference/(registry|subagents)\.md:" | grep -v "carries no quote" || echo "clean"
node scripts/todo-check.js
node --test tests/docs-check.test.js tests/init-docs.test.js tests/agents.test.js
```

第一個指令要印 `clean`（只剩本來就有的 `carries no quote` 行可以留著，那些不檢查行號）；todo-check 要印 `no stale citations`；三個測試檔全過，`tests/init-docs.test.js:33` 這時由紅轉綠。

6. Commit：

```sh
cd F:/ymlab/fankeel
git add -u docs/90-agent/reference/registry.md docs/90-agent/reference/subagents.md tests/init-docs.test.js
git commit -m "docs: cite the lines the code is at now (docs-19); subagents.md counts eighteen with fankeel-todo-writer" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Task 3: users.md 的 `## Frame` 照 H 做完的 Pane 改寫

**Files:**
- Modify: `docs/02-architecture/users.md` — `## Frame` 的 Pane 那幾行：spend 分頁、總覽的 TODO 圓環、foot；frontmatter 的 `source_of_truth` 加 `hooks/pane-svg.ts`
- Read: `hooks/pane-svg.ts` — H 做完的 `footSvg`、`spendSvg`、`todoSvg`：標籤、列數、點選行為
- Read: `hooks/pane-lang.ts` — 標籤的中英字串
- Read: `hooks/pane-status.ts` — `todoBlock` 什麼時候畫、畫在總覽哪裡
- Read: `tests/users-doc.test.js` — 這頁必須保留的結構

**Flows:** F1, F2

**Interfaces:**
- Consumes: Pane 的 foot 與 spend 長相 — 產出組 H；形狀：`footSvg` 兩列各 32px，第一列 模型＋模型名、思考＋五格 effort 條、遠端（連上實心點、沒連空心圈、讀不到虛線圈）與版本，第二列 監控站 按鈕（沒開時虛線框 `監控站沒開 · 輸入 /fankeel`）與 EN；寬度不夠先丟標籤，模型名從中間截斷；`spendSvg` 分類圓環、點一段列出明細、× 或 Esc 收起；`todoSvg` 分狀態圓環，沒開監控站時一行 `開監控站後，點一類看清單`
- Produces: none

**Dispatch:** implementer, sonnet — 要寫的句子在計畫裡，只需對照 H 的程式改字。

1. 先讀 H 做出來的字樣，記下實際的標籤、未連線的畫法、花費明細的收起方式、TODO 圓環在總覽的位置：

```sh
cd F:/ymlab/fankeel
grep -n "function footSvg\|function spendSvg\|function todoSvg\|foot\.\(model\|think\|short\|idleLong\|langShort\)\|todos\.hint\|spend\.close\|Escape\|cut in its middle" hooks/pane-svg.ts hooks/pane-lang.ts | head -60
grep -n "todoBlock\|todo:" hooks/pane-status.ts | head -20
```

下面第 2 到 4 步的句子照 H 的計畫（`2026-11-18-todo-patrol-h-pane.md` Task 2、Task 3）寫；跟這一步讀到的程式有出入的字（標籤、按什麼收起、TODO 塊在哪、模型名從哪裡截），以程式為準改掉。design §2 的終端文字列（`模型 opus 5.5 · 思考 medium`、`[開監控站，看所有對話]`）H 沒做（`2026-11-18-todo-patrol-h-pane-notes.md` §2），users.md 不寫它。

2. 在 `docs/02-architecture/users.md` 的 `## Frame`，找到這一行：

```md
  Notes asks what was written down, and spend asks where the money went.
```

在 `docs/02-architecture/users.md` 換成：

```md
  Notes asks what was written down, and spend asks where the money went.
  Spend draws the money as a ring split by kind; pressing a segment dims the others and lists that kind's agents under the ring, each with its $ and share, largest first, and the ×, Esc or a second press closes the list.
```

3. 在 `docs/02-architecture/users.md` 的 `## Frame`，找到這一行：

```md
  The agents tab folds each agent's own agents away at its chevron and marks one quiet past ten minutes as stalled.
```

在 `docs/02-architecture/users.md` 換成：

```md
  The agents tab folds each agent's own agents away at its chevron and marks one quiet past ten minutes as stalled.
  The overview's TODO block comes right after the summary: a ring split by state with the total in it, drawn whether or not the station runs; with the station up each state's count opens the station's TODO group, and with it off the counts are plain and one dim line says 開監控站後，點一類看清單.
```

4. 在 `docs/02-architecture/users.md` 的 `## Frame`，找到 foot 這三行：

```md
  The foot is one status bar.
  It holds the model with its effort and the Remote Control chip (已連線 / 未連線 / 不明 where the session file cannot be read).
  It also holds the version, and the station and language buttons.
```

在 `docs/02-architecture/users.md` 換成：

```md
  The foot is a status bar two rows high.
  Its first row holds 模型 with the model, 思考 with the effort as a five-step bar, and 遠端, the Remote Control chip: a dot when connected, a hollow ring when not, a dashed ring where the session file cannot be read; the version sits at its right end.
  Its second row holds the station button, 監控站, or a dashed slot saying 監控站沒開 · 輸入 /fankeel when no station runs, and the language button, EN.
  Short of width the labels drop before the values, and a model name too long is cut in its middle, the full name in the hover title.
```

5. `docs/02-architecture/users.md` 的 frontmatter：`source_of_truth` 行尾加上 `, hooks/pane-svg.ts`，`last_verified` 改成 build 當天的日期（`date +%F`），其他行不動。改完的 `docs/02-architecture/users.md` 那一行是：

```md
source_of_truth: .fankeel/render.json, station-ui/src/components/Shell.tsx, assets/station-v2/index.html, lib/station.js, scripts/station.js, station-ui/package.json, lib/remote.js, hooks/pane.ts, lib/overview-fields.json, hooks/pane-svg.ts
```

6. 跑檢查：

```sh
cd F:/ymlab/fankeel
node --test tests/users-doc.test.js tests/survey-user-map.test.js tests/design-screen-jobs-docs.test.js
node scripts/docs-check.js 2>&1 | grep "docs/02-architecture/users.md" || echo "users.md clean"
```

測試檔全過；第二個指令印 `users.md clean`。

7. Commit：

```sh
cd F:/ymlab/fankeel
git add docs/02-architecture/users.md
git commit -m "docs: users.md frame names the Pane foot rows, the TODO ring and the spend ring" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Coverage

| promise | task |
|---|---|
| `hooks/pane.ts` reads TODO entries whether or not the station is up; `hooks/pane-status.ts` draws the todo block whenever there is an entry. | H（程式）；Task 3 寫進 users.md |
| With the station up each state's count is a button opening the station's TODO group; with it off the counts are plain text plus one dim line saying the station opens them. | H（程式）；Task 3 寫進 users.md |
| The foot rows read: `模型 opus 5.5 · 思考 medium` with `遠端控制 ✓ 已連線` | struck for the terminal text rows — H 沿用 `footSvg` 只加短標籤（`2026-11-18-todo-patrol-h-pane-notes.md` §2）；Task 3 把 H 做的兩列 `footSvg` 寫進 users.md |
| The English strings in `hooks/pane-lang.ts` change to match. | H |
| `station-ui/src/lib/spend.ts:75` names an unnamed account `週<wd> <hm> 重置的帳號` | I |
| against the map: docs/02-architecture/users.md `## Frame` 的 foot 與 spend 描述要跟著改 | Task 3 |
| docs-19：把每條引用改到現在的行；node scripts/docs-check.js 不再印這幾頁的 moved 行 | Task 1（TODO 資料夾）、Task 2（registry.md、subagents.md） |
| `fankeel-todo-writer`：subagents.md 的 seventeen 改成 eighteen 並加一列（index `## 共用介面`）；`tests/init-docs.test.js:22`、`:46`、`:47` 跟著改 | Task 2 |
| survey：關掉 iPhone 配對兩條、資安審查、Agent Teams、外部事件叫醒（phone-qr-1、phone-qr-2、security-1、agent-2、away-6），以及每條 do-now entry | land — 不在 build 關；land 用 `node scripts/todo.js done <id> --sha <sha> --disposition <d>` 逐條關（survey 不追的五條 `abandoned`、sha 指 survey 結論 commit；do-now 各條 `done`、sha 指做完它的 commit） |
| survey：別專案試跑改成本地 Trovara 試跑一週 | Task 1 |
| survey：station-103 改成等 station 版面重新設計的任務 | Task 1 |
