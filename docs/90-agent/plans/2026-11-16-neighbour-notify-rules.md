---
status: design-intent
last_verified: 2026-11-16
---

# 鄰座等待與通知 — rules 組（規則文字與收尾） Implementation Plan

**Goal:** 把「暫停等鄰座時 `next` 寫 `等 <id8>：<why>`、照 `wait:` 行背景跑」與「land／stand down 照每行 `notify:` 送 SendMessage」寫進 `lib/stages.js` 的 controller 規則與三個 skill，寫決策頁，版本升 minor 到 0.231.0。
**Architecture:** controller 的規則加在 `` `node {{TASK}} stage <word> …` `` 那條的尾巴：它已在 `lib/render.js` 的 `HUMAN_ONLY` 裡，機器回合不帶，也不動 `tests/stages.test.js:990` 逐字釘住的 `Any other answer` 那條；`ALWAYS` 不動，因為 survey 的注入離 2660 上限只剩 11 字，而且 `docs/02-architecture/pipeline.md` 逐字引用 `ALWAYS`（`tests/render.test.js:286`）。skill 文字照下面每一步給的字面替換，三個 skill 都量過不超過 `tests/skill-size.test.js` 的位元組上限。最後一個任務寫決策頁並跑 `node scripts/version.js 0.231.0`。
**Tech Stack:** Node >=22.13（`package.json` `engines`），`node:test` 與 `node:assert/strict`，沒有任何相依套件。
**Spec:** [2026-11-16-neighbour-notify-design.md](2026-11-16-neighbour-notify-design.md)
**Planned at:** c513917a9

本組在 reg、wait-commit、station 三組都完成後才跑（索引的 `build order:`）。`registry.notifyLines` 與 `task.js next` 的 `wait:` 行由 reg 組產出，形狀照索引 `## 共用介面`。

## Global Constraints

- 測試指令：`node --test tests/neighbour-rules.test.js`；整包是 `package.json` 的 `"test": "node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js"`。implementer 只跑自己的測試檔與下面每個任務列出的既有測試檔，不跑整包。
- 不加相依套件：`package.json` 沒有 `dependencies` 欄位。
- `lib/stages.js` 用 4 格縮排、單引號字串；新測試檔照 `tests/cjk-control.test.js` 的樣子（`'use strict'`、`node:test`、`node:assert/strict`、4 格縮排）。
- 受控區塊上限：`tests/render.test.js:801-825` 要求每個受控 stage 的 render 與 renderResume 在 `sizeAtReference` 下 `< 2400`；c513917a9 量到最大的是 `build renderResume 2314`，剩 85 字。`tests/cjk-control.test.js:29` 帶 inflight mark 的 build 區塊 `< 2460`。
- 機器回合區塊：`tests/render-machine.test.js:36-43` 要求 `< 1400`；`lib/render.js:207` 的 `HUMAN_ONLY` 只濾掉開頭符合 `` /^`node \S+ stage <word> / `` 等四個樣式的規則，所以新句子必須接在那條規則的尾巴，不能自成一條。
- `tests/stages.test.js:990` 逐字比對 `'Any other answer: SendMessage that agent exactly `The user\'s answer is in /r/a.md.`'`；`tests/stages.test.js:955` 與 `tests/render.test.js:788,843`、`tests/task-control.test.js:114,130,152` 只比對 `` `node <plugin>/scripts/task.js stage <word> --session <id>` `` 子字串，尾巴加字不影響。
- `ALWAYS` 不改：`tests/render.test.js:286-300` 要 `docs/02-architecture/pipeline.md` 逐字含兩份 `ALWAYS`，那個檔不屬本組；`tests/render.test.js:581` survey 上限 2660，c513917a9 量到 2648。
- skill 位元組上限（`tests/skill-size.test.js:17-35`）：`fankeel` 38900（現 38843）、`fankeel-build` 46800（現 46641）、`fankeel-land` 30300（現 30211）。照本計畫的字面改完後分別是 38894、46760、30298；字面多一個位元組就可能超過，所以逐字照抄，不自行改寫。`tests/skill-size.test.js` 不屬本組，不能調上限。
- `tests/skills.test.js:1478-1484`：land skill 中以 `` Per `owned by <id8> `` 開頭的段落必須含 `scripts/wait.js --for <id8>` 與 `run_in_background`。
- 版本 19 處一致（`package.json`、`.claude-plugin/plugin.json` 與每個 `skills/*/SKILL.md` 的 `version:` 行，`tests/contract.test.js` 檢查）；c513917a9 時 `node scripts/version.js` 印 `fankeel version — 0.230.0, in all 19 places.`。新功能升 minor、major 不動。要跑本 worktree 的 `scripts/version.js`，不是 fankeel-dist 的。
- 決策頁放 `docs/03-decisions/`（`.fankeel/map.md` 的 filing：`docs/03-decisions — decision`），frontmatter `status: decision`、`last_verified: 2026-11-16`，格式照 `docs/03-decisions/2026-11-13-neighbour-waiter.md`。
- 文字中的 CJK 直接寫，不用跳脫。

## Risks

- reg 組的 `wait:` 行或 `notify:` 行字面和索引 `## 共用介面` 不同 — Task 2（它的測試直接呼叫 `registry.notifyLines`） — 先跑 `node -e "console.log(require('./lib/registry.js').notifyLines([{sessionId:'aaaaaaaa1111',task:'t',why:'w',since:'x',host:'local_h'}],{sessionId:'bbbbbbbb2222',task:'B task'},'land'))"`，輸出不是 `notify: SendMessage to=local_h — "bbbbbbbb（B task）已 land，你等的「w」可以重跑了"` 就停下回報，不改測試去遷就。
- 其他組或鄰座在本組之前加了受控區塊的字，85 字的餘裕不夠放新句（72 字） — Task 1 — 改之前先跑 `node --test tests/render.test.js` 看 `build renderResume` 的 diagnostic，超過 2327 就停下回報。
- 其他任務先改了三個 skill，位元組上限的計算失準 — Task 1、Task 2 — 改之前跑 `node -e "for (const s of ['fankeel','fankeel-build','fankeel-land']) console.log(s, Buffer.byteLength(require('fs').readFileSync('skills/'+s+'/SKILL.md','utf8')))"`，數字不是 38843、46641、30211 就重算，改完超過上限就停下回報。
- `version.js` 改到的 skill 剛好是 Task 1、2 改過的檔 — Task 3 — 它排在最後，`version:` 行長度不變（0.230.0 與 0.231.0 同長），位元組上限不受影響。

## Task 1: controller 的暫停規則與 fankeel skill 的 gate 表、Stand down

**Files:**
- Modify: `lib/stages.js:820-870` — `controlRules` 裡 `` `node {{TASK}} stage <word> …` `` 那條（第 860 行）尾巴加暫停等鄰座的一句
- Modify: `skills/fankeel/SKILL.md` — gate 表 `option 3` 列（第 189 行）、第 196-198 行刪掉 survey 的舊史（換位元組）、`**Stand down**` 列（第 420 行）
- Read: `lib/render.js` — `HUMAN_ONLY`（第 207 行）決定新句子在機器回合被濾掉
- Read: `tests/render.test.js` — 受控區塊 `< 2400` 的斷言（第 801-825 行）與 diagnostic
- Read: `tests/skill-size.test.js` — 位元組上限
- Test: `tests/neighbour-rules.test.js`

**Interfaces:**
- Consumes: `controlFor(stage, values, subs)` 與 `NAMES`（`lib/stages.js`，現有）；索引 `## 共用介面` 的 `next` 等待寫法 `等 <id8>：<why>` 與 `task.js next` 的 `wait:` 行（reg 組）
- Produces: controller 規則字串 `` Neighbour pause: `next` `等 <id8>：<why>`; do what the `wait:` line says. ``（接在 stage-word 規則之後，以一個空白分開）；fankeel skill gate 表 option 3 列的字面；Task 2 的 build、land skill 文字引用 `fankeel skill, option 3`

**Dispatch:** implementer, sonnet

1. 先量現況（見 Risks 第二、三條）：

   ```
   node --test tests/render.test.js 2>&1 | grep renderResume
   node -e "for (const s of ['fankeel','fankeel-build','fankeel-land']) console.log(s, Buffer.byteLength(require('fs').readFileSync('skills/'+s+'/SKILL.md','utf8')))"
   ```

   預期 `build renderResume 2314`，三個數字 38843、46641、30211。

2. Write the failing test。建立 `tests/neighbour-rules.test.js`：

   In `tests/neighbour-rules.test.js`, the whole file:

   ```js
   'use strict';
   // docs/90-agent/plans/2026-11-16-neighbour-notify-design.md §A 第四條、§B 第四條:
   // a session pausing on a neighbour writes `等 <id8>：<why>` as its next and runs
   // the `wait:` line task.js next prints; a land or stand down sends each
   // `notify:` line. The rule text that says so, pinned where it is read.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { controlFor, NAMES } = require('../lib/stages.js');

   const ROOT = path.join(__dirname, '..');
   const skill = (n) => fs.readFileSync(path.join(ROOT, 'skills', n, 'SKILL.md'), 'utf8');
   const PAUSE = 'Neighbour pause: `next` `等 <id8>：<why>`; do what the `wait:` line says.';

   test('every controlled stage tells its controller how to pause on a neighbour', () => {
       for (const stage of NAMES) {
           const rules = controlFor(stage, { 'stage.agents': NAMES.slice() }, { task: '<plugin>/scripts/task.js', session: 'sid' }).rules;
           const line = rules.find((r) => r.startsWith('`node <plugin>/scripts/task.js stage <word> --session sid`'));
           assert.ok(line, stage + ': no stage-word rule');
           assert.ok(line.endsWith(' ' + PAUSE), stage + ': ' + line);
           assert.equal(rules.filter((r) => r.includes('Neighbour pause')).length, 1, stage);
       }
   });

   test('the next the pause rule asks for is the one registry.neighbourIn reads', () => {
       const filled = PAUSE.match(/`(等 <id8>：<why>)`/)[1].replace('<id8>', '0123abcd').replace('<why>', 'B land');
       assert.equal(filled.match(/等\s*([0-9a-f]{8})/)[1], '0123abcd');
   });

   test('the fankeel skill: option 3 names the neighbour pause', () => {
       assert.ok(skill('fankeel').includes('| option 3 | pause. The description says what `next` will be set to; on a neighbour, `等 <id8>：<why>`, then run the `wait:` line it prints in the background. | ≤100 字 |'));
   });

   test('the fankeel skill: Stand down sends each notify: line, with two fallbacks', () => {
       const row = skill('fankeel').split(/\r?\n/).find((l) => l.startsWith('| **Stand down** |'));
       assert.ok(row, 'the Stand down row is gone');
       assert.match(row, /then send each `notify:` line: SendMessage, else `mcp__ccd_session_mgmt__send_message`, else the user\)/);
       assert.doesNotMatch(row, /via `wait\.js --for`/);
   });
   ```

3. Run it and watch it fail：

   ```
   node --test tests/neighbour-rules.test.js
   ```

   預期第一、三、四個測試失敗（找不到 `Neighbour pause`、option 3 與 Stand down 的新字面），第二個通過。

4. Write the minimal implementation。

   In `lib/stages.js`, in `controlRules`, replace the element at line 860:

   ```text
       '`node {{TASK}} stage <word> --session {{SESSION}}`, or `node {{TASK}} down --session {{SESSION}}` for down/收工.',
   ```

   In `lib/stages.js`, the element at line 860 becomes:

   ```js
       '`node {{TASK}} stage <word> --session {{SESSION}}`, or `node {{TASK}} down --session {{SESSION}}` for down/收工. Neighbour pause: `next` `等 <id8>：<why>`; do what the `wait:` line says.',
   ```

   並在 `const controlRules` 上面（第 840 行與 841 行之間）加註解：

   In `lib/stages.js`, directly above `const controlRules = (stage, marks, values) => [`, add:

   ```js
   // neighbour-notify §A: a pause on a neighbour rides the stage-word rule's tail, not a rule of its own — lib/render.js HUMAN_ONLY drops that rule from machine turns, and `Any other answer` is pinned word for word (tests/stages.test.js:990). 72 characters; build renderResume was 2314 of 2400.
   ```

   In `skills/fankeel/SKILL.md`, replace the line 189:

   ```text
   | option 3 | pause. The description says what `next` will be set to. | ≤100 字 |
   ```

   In `skills/fankeel/SKILL.md`, line 189 becomes:

   ```md
   | option 3 | pause. The description says what `next` will be set to; on a neighbour, `等 <id8>：<why>`, then run the `wait:` line it prints in the background. | ≤100 字 |
   ```

   In `skills/fankeel/SKILL.md`, lines 196-198 end with these two lines (the first starts mid-line after `Nothing else ships a`):

   ```text
   fourth; `survey` used to for a different reason, asking whether to read
   further, and that is dispatched now rather than asked.
   ```

   In `skills/fankeel/SKILL.md`, those two lines become the single line:

   ```md
   fourth.
   ```

   In `skills/fankeel/SKILL.md`, in the `**Stand down**` row (line 420), replace:

   ```text
   | **Stand down** | `task.js down` (refuses while a live neighbour waits via `wait.js --for`; `--force` overrides). Ask first
   ```

   with the text below; the rest of the row (` if any `notes` belong somewhere durable; they die with the task. |`) stays.

   In `skills/fankeel/SKILL.md`, the row's opening becomes:

   ```md
   | **Stand down** | `task.js down` (refuses while a neighbour waits; `--force` overrides, then send each `notify:` line: SendMessage, else `mcp__ccd_session_mgmt__send_message`, else the user). Ask first
   ```

   `last_verified:` 在 `skills/fankeel/SKILL.md` frontmatter 若不是 `2026-11-16` 就改成 `2026-11-16`（同長，不影響位元組）。

5. Run it and watch it pass，連同釘住這些字的既有測試：

   ```
   node --test tests/neighbour-rules.test.js tests/stages.test.js tests/render.test.js tests/render-machine.test.js tests/cjk-control.test.js tests/task-control.test.js tests/skill-size.test.js tests/skills.test.js
   ```

   預期全過；`build renderResume` diagnostic 約 2386，`fankeel` 位元組 38894。

6. Commit：`git add lib/stages.js skills/fankeel/SKILL.md tests/neighbour-rules.test.js`，訊息 `feat: neighbour pause rule in the controller and the fankeel gate table`（由 build 迴圈的 commit.js 做）。

## Task 2: build、land skill 引同一條規則，land 送 notify: 行

**Files:**
- Modify: `skills/fankeel-build/SKILL.md` — `## Output` 下 `Run in session, build writes this report…` 那行（第 762 行）之後加一行
- Modify: `skills/fankeel-land/SKILL.md` — 第 105 行紅燈 `通知鄰座` 段改成引同一條規則；第 408 行 `**Record the choice.**` 段尾加送 `notify:` 行的一句
- Read: `lib/registry.js` — reg 組的 `notifyLines(waiters, holder, event)`
- Read: `tests/skills.test.js` — 第 1478-1484 行釘住紅燈段的 `wait.js --for <id8>` 與 `run_in_background`
- Read: `tests/skill-size.test.js` — 位元組上限
- Test: `tests/neighbour-rules.test.js`

**Interfaces:**
- Consumes: Task 1 的 gate 表 option 3 列（文字引用 `fankeel skill, option 3`）；reg 組 `registry.notifyLines(waiters, holder, event) → string[]`，`holder` 是 `{ sessionId, task }`，每個字串 `notify: SendMessage to=<host> — "<holder id8>（<task>）已 <land|stand down>，你等的「<why>」可以重跑了"`（索引 `## 共用介面`）
- Produces: none

**Dispatch:** implementer, sonnet

1. Write the failing test。

   In `tests/neighbour-rules.test.js`, append at the end of the file:

   ```js
   test('fankeel-build: a pause on a neighbour cites the same rule', () => {
       assert.ok(skill('fankeel-build').includes('A pause on a neighbour: `next` `等 <id8>：<why>`, then the `wait:` line in the background (fankeel skill, option 3).'));
   });

   test('fankeel-land: the red stop pauses with 等 <id8>： and its wait: line, no hand-written next', () => {
       const para = skill('fankeel-land').split(/\r?\n\r?\n/).find((p) => p.startsWith('Per `owned by <id8>'));
       assert.ok(para, 'the red stop paragraph is gone');
       const flat = para.replace(/\s+/g, ' ');
       assert.match(flat, /`next` `等 <id8>：<test>`; run its `wait:` line \(`node <plugin>\/scripts\/wait\.js --for <id8> …`\) with `run_in_background`, end turn\./);
       assert.doesNotMatch(flat, /已在背景/);
   });

   test('fankeel-land: every notify: line task.js land prints goes out before the gate', () => {
       const flat = skill('fankeel-land').replace(/\s+/g, ' ');
       assert.ok(flat.includes('Send each `notify:` line `task.js land` prints before the gate: SendMessage, else `mcp__ccd_session_mgmt__send_message`, else the user.'));
   });

   test('the notify: lines the skills send are what registry.notifyLines prints', () => {
       const registry = require('../lib/registry.js');
       const waiter = { sessionId: 'aaaaaaaa1111', task: 't', why: 'w', since: '2026-11-16T00:00:00.000Z', host: 'local_h' };
       const lines = registry.notifyLines([waiter], { sessionId: 'bbbbbbbb2222', task: 'B task' }, 'land');
       assert.deepEqual(lines, ['notify: SendMessage to=local_h — "bbbbbbbb（B task）已 land，你等的「w」可以重跑了"']);
       const down = registry.notifyLines([Object.assign({}, waiter, { host: null })], { sessionId: 'bbbbbbbb2222', task: 'B task' }, 'stand down');
       assert.deepEqual(down, ['notify: aaaaaaaa 沒有 host — 它的 wait.js 會自己醒']);
   });
   ```

2. Run it and watch it fail：

   ```
   node --test tests/neighbour-rules.test.js
   ```

   預期新加的前三個失敗；第四個在 reg 組完成後應該已經通過（不通過就是 Risks 第一條，停下回報）。

3. Write the minimal implementation。

   In `skills/fankeel-build/SKILL.md`, line 762 is the one in `## Output` that opens `Run in session, build writes this report to` and ends `before its AskUserQuestion.`; directly below it (same paragraph, no blank line between), add the line:

   ```md
   A pause on a neighbour: `next` `等 <id8>：<why>`, then the `wait:` line in the background (fankeel skill, option 3).
   ```

   In `skills/fankeel-land/SKILL.md`, in the line 105 paragraph (`Per `owned by <id8> …` line before the last, red adds `通知鄰座`: …`), replace:

   ```text
   ask a reply. Run `node <plugin>/scripts/wait.js --for <id8> --why "<test>" --session <id>` in Bash `run_in_background`, end turn. Exit 0: rerun suite. 3: run again. 4: ask the user (printed clear cmd). `next`: `等 <id8>（wait.js --for 已在背景）後重跑 suite`. Never edit its files (invariant 1).
   ```

   In `skills/fankeel-land/SKILL.md`, that text becomes:

   ```md
   ask a reply. `next` `等 <id8>：<test>`; run its `wait:` line (`node <plugin>/scripts/wait.js --for <id8> …`) with `run_in_background`, end turn. Exit 0: rerun suite. 3: run again. 4: ask the user (printed clear cmd). Never edit its files (invariant 1).
   ```

   In `skills/fankeel-land/SKILL.md`, the `**Record the choice.**` paragraph ends at line 408 with:

   ```text
   subjects read `Merge pull request`.
   ```

   In `skills/fankeel-land/SKILL.md`, that line becomes:

   ```md
   subjects read `Merge pull request`. Send each `notify:` line `task.js land` prints before the gate: SendMessage, else `mcp__ccd_session_mgmt__send_message`, else the user.
   ```

   兩個 skill 的 frontmatter `last_verified:` 若不是 `2026-11-16` 就改成 `2026-11-16`。

4. Run it and watch it pass：

   ```
   node --test tests/neighbour-rules.test.js tests/skills.test.js tests/skill-size.test.js
   ```

   預期全過；位元組 `fankeel-build` 46760、`fankeel-land` 30298。

5. Commit：`git add skills/fankeel-build/SKILL.md skills/fankeel-land/SKILL.md tests/neighbour-rules.test.js`，訊息 `feat: build and land skills cite the neighbour pause rule; land sends notify: lines`（由 build 迴圈的 commit.js 做）。

## Task 3: 決策頁與發版 0.231.0（最後一個任務）

**Files:**
- Modify: `docs/03-decisions/2026-11-16-neighbour-notify.md` — 新建的決策頁
- Modify: `docs/03-decisions/2026-11-13-neighbour-waiter.md` — frontmatter `last_verified` 與文末一行指向新決策頁
- Modify: `package.json` — `version` 改成 `0.231.0`。同一支 `scripts/version.js` 也寫 `.claude-plugin/plugin.json` 的 `version` 與 17 個 `skills/*/SKILL.md` 的 `version:` 行；這些只由那支 script 改，不另列（FILE_CAP 3）
- Read: `scripts/version.js` — CLI：無參數印一致與否，`<x.y.z>` 寫入全部 19 處（第 180-238 行）
- Read: `docs/90-agent/plans/2026-11-16-neighbour-notify-design.md` — 決策頁的內容來源
- Read: `docs/90-agent/plans/2026-11-16-neighbour-notify-index.md` — `## 共用介面` 的精確字面

**Interfaces:**
- Consumes: Task 1、2 的規則字面；reg、wait-commit、station 三組已完成的行為（索引 `## 共用介面`）
- Produces: none

**Dispatch:** implementer, sonnet

1. 先看版本現況（這一步就是本任務的失敗測試：預期是 0.230.0）：

   ```
   node scripts/version.js
   node --test tests/contract.test.js
   ```

   預期第一行印 `fankeel version — 0.230.0, in all 19 places.`，contract 測試通過。

2. Write the decision page。

   In `docs/03-decisions/2026-11-16-neighbour-notify.md`, the whole file:

   ```md
   ---
   status: decision
   last_verified: 2026-11-16
   ---

   # 任何 gate 暫停等鄰座都登記等待，被等的一方 land/down 時主動通知（11-16）

   一句話：暫停等鄰座時 `next` 寫 `等 <id8>：<why>`，`task.js next` 認出活鄰座就印 `wait:` 行，主控照行在背景跑 `wait.js --for`；`hooks/stop.js` 在這種 `next` 下沒有 `waitingFor` 時擋一次結束回合；被等的一方 `task.js land` 與 `down --force` 對每個等待者印 `notify:` 行，主控照行送 SendMessage；`wait.js` 只把被等者（或沒有 trailer）的 commit 算成 moved；站頁畫出誰在等誰。

   來由：2026-11-16 task-20261115T170642 的 build 選「暫停等 away-stuck land」，主控只結束回合沒跑 wait.js；鄰座 land 時看到 0 個等待者，也沒有通知。延續 [2026-11-13 neighbour-waiter](2026-11-13-neighbour-waiter.md)。設計在 `docs/90-agent/plans/2026-11-16-neighbour-notify-design.md`。

   ## 決定

   - `next` 的等待寫法是 `等 <id8>：<why>`，`<id8>` 是被等 session id 的前 8 個小寫十六進位字元；`registry.neighbourIn(root, id, text, liveState)` 用 `/等\s*([0-9a-f]{8})/` 讀它，對到活著的別的 session 才回傳完整 id。
   - `task.js next`（含 `--from-gate`）在 `neighbourIn` 有值時多印 `wait: run in background, then end the turn — node <plugin>/scripts/wait.js --for <full id> --why "<next text>" --session <id>`；script 不自己 spawn，因為叫醒靠的是主控 Bash 背景工作結束的通知。
   - `hooks/stop.js`：條目 `active`、`next` 對到活鄰座、條目沒有 `waitingFor`、`stop_hook_active` 不是 `true` 時輸出 `decision: block`，reason 是同一行 `wait:` 指令，只擋一次。
   - 規則文字：controller 的 stage-word 規則尾巴加 `` Neighbour pause: `next` `等 <id8>：<why>`; do what the `wait:` line says. ``；fankeel skill gate 表的 option 3 列寫同一件事，build 與 land skill 引它（land 紅燈的 `通知鄰座` 不再自己寫 `next`）。`ALWAYS` 不動：survey 的注入離上限只剩 11 字，`docs/02-architecture/pipeline.md` 又逐字引用它。
   - `registry.waitersOn` 每筆多帶 `host`；`registry.notifyLines(waiters, holder, event)` 每個等待者一行 `notify: SendMessage to=<host> — "<holder id8>（<task>）已 <land|stand down>，你等的「<why>」可以重跑了"`，沒有 host 的印 `notify: <id8> 沒有 host — 它的 wait.js 會自己醒`。`task.js land` 與 `down --force` 印在「有 N 個 session 在等你」之下；land skill 與 fankeel skill 的 Stand down 照行送 SendMessage，失敗退回 `mcp__ccd_session_mgmt__send_message`，再不行告訴使用者，送完才問 gate。
   - `wait.js --for`：HEAD 變了時讀 `head..HEAD` 每筆 commit 的 `Fankeel-Session` trailer，有一筆是被等的 session 或沒有 trailer 才算 moved；全是自己的就把 `head` 推到新 HEAD 繼續等（待辦 wait-2）。
   - 站頁：`lib/station.js` 的 session 資料多帶 `waiting: { session, task, why, since } | null` 與 `waitedBy: <n>`，桌面總覽與手機首頁照 mockup 畫出（待辦 station-102）。

   ## 為什麼

   - 等鄰座的暫停只有 land 紅燈一處寫了要跑 `wait.js --for`，其他 gate 的暫停沒有，所以等待者條目裡沒有 `waitingFor`，被等者也就看不到誰在等。把等法寫進 `next` 的固定字面，script 與 hook 都讀得到，不靠主控記得。
   - 用 id8 而不是任務名：模糊比對任務名會誤認鄰座。
   - 主動通知只印行、由主控送：script 沒有 SendMessage，host 由 `task.js start` 寫進條目（`live.liveHostId`），`suite.js` 的 owned by 行早就用同一個 host。

   ## 放棄了什麼

   - `task.js next` 直接 spawn wait.js：自己 spawn 的程序結束時沒人被叫醒。
   - 用任務名猜鄰座（像「away-stuck」）：見上。
   - mockup 的「等待已斷」狀態：`waitersOn` 已經略過 wait.js pid 不在的等待者，斷掉的等待直接不顯示。
   - 規則放進 `ALWAYS[0]`：注入上限沒有空間，見上。
   ```

3. 在舊決策頁加指標。

   In `docs/03-decisions/2026-11-13-neighbour-waiter.md`, change the frontmatter line `last_verified: 2026-11-13` to `last_verified: 2026-11-16`, and append at the end of the file (after the last bullet of `## 放棄了什麼`, one blank line before it):

   ```md
   後續：[2026-11-16 neighbour-notify](2026-11-16-neighbour-notify.md) — 任何 gate 暫停等鄰座都登記 `waitingFor`，被等的一方 land 或 stand down 時印 `notify:` 行主動通知，`wait.js` 只認被等者的 commit。
   ```

4. Bump minor（新功能），在本 worktree 跑：

   ```
   node scripts/version.js 0.231.0
   node scripts/version.js
   ```

   第一行預期印 `fankeel version — 0.231.0, in all 19 places (19 changed).` 加一行 `suite: the manifests changed — run suite.js again before task.js land`；第二行預期印 `fankeel version — 0.231.0, in all 19 places.`。

5. Run it and watch it pass：

   ```
   node --test tests/contract.test.js tests/skill-size.test.js tests/neighbour-rules.test.js
   ```

   預期全過。

6. Commit：`git add -u` 加 `git add docs/03-decisions/2026-11-16-neighbour-notify.md`，訊息 `chore: 0.231.0 — neighbour notify`（由 build 迴圈的 commit.js 做）。

## Coverage

| promise | task |
|---|---|
| 規則文字：`lib/stages.js` 的 gate 規則（`ALWAYS` 的 pause 那條，或 controller 的 `Any other answer` 前）加一句：暫停等鄰座時 `next` 寫 `等 <id8>：<why>`，照 `task.js next` 印的 `wait:` 行在背景跑再結束回合。 | Task 1（controller 的 stage-word 規則尾巴，`Any other answer` 之前；`ALWAYS` 見 Global Constraints） |
| `skills/fankeel/SKILL.md` 的 gate 表、`skills/fankeel-build/SKILL.md` 的 build gate 暫停、`skills/fankeel-land/SKILL.md:105` 改成引同一條規則。 | Task 1（gate 表）、Task 2（build、land） |
| `skills/fankeel-land/SKILL.md` 與 `skills/fankeel/SKILL.md` 的 Stand down：每行 `notify:` 照行送 SendMessage（失敗退回 `mcp__ccd_session_mgmt__send_message`，再不行告訴使用者），送完才問 gate。 | Task 1（Stand down）、Task 2（land） |
| 收工時寫 `docs/03-decisions/2026-11-16-neighbour-notify.md`，接在 2026-11-13-neighbour-waiter.md 之後，並在那頁加一行指過去。 | Task 3 |
| 版本升 minor（索引 rules 列） | Task 3 |
