---
status: design-intent
last_verified: 2026-11-07
---

# await parked 與 agent-end 攔截 Implementation Plan

**Goal:** 把 e7ad5a323（已刪的 bold-clarke 分支）有、main 沒有的兩段重寫回來並附測試：`scripts/await.js` 的 `parked`（`--park` 預設 300 秒），以及 `hooks/agent-end.js` 在 brain 還有背景 shell 且未寫 handoff 時攔一次 SubagentStop。
**Architecture:** 兩段共用的零件先落在 `lib/`：`lib/shells.js` 多一個 `allShellsOf`（每個背景 shell 帶輸出檔路徑與 mtime，且採用 shell 結果自己說的輸出路徑），`lib/handoff.js` 多一個 `markFiles`（由 in-flight mark 推出 handoff 與 commit 候選檔，hook 與 await 共用）和 `awaitState` 的 `parked` 判斷。然後 `scripts/await.js` 與 `hooks/agent-end.js` 各自接上，互不共用檔。`suite.js --wait` 已由 d43e5f106 補上，不在本計畫。
**Tech Stack:** Node >=22.13（`package.json` engines），無依賴；測試用 `node --test`，scratch 目錄一律取自 `tests/tmp.js`。
**Spec:** `../records/task-20261107T032623/survey.md`

## Global Constraints

由 `node F:/ymlab/fankeel-dist/scripts/map.js` 重產（`.fankeel/map.md`，HEAD 969ba5d9e：1787 markdown 檔）、`CONTRIBUTING.md`（本 repo 沒有 `CLAUDE.md`、沒有 `AGENTS.md`）與 `package.json`（version 0.177.0）抄出，數值照抄：

- `package.json`：`"engines": { "node": ">=22.13" }`；沒有 `dependencies`，不加依賴。
- 測試指令：`node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`（`npm test`）；快速版 `npm run test:fast` 多一個 `--test-skip-pattern=@slow`。dispatch 的 implementer 只跑自己的測試檔，父層才跑 `suite.js --fast`。
- `CONTRIBUTING.md` Core logic：`lib/*.js` 是純函式、直接測；`lib/` 絕不 require `scripts/` 或 `hooks/`，只能反方向。
- `CONTRIBUTING.md` Hooks：每個 hook 在每條路徑都以 `0` 結束，包括自己的錯誤；`hooks/agent-end.js` 的唯一 stdout 是 SubagentStop 的 `{decision:'block'}`。
- `CONTRIBUTING.md` Tests：`tests/*.test.js`，`node --test`；每個匯出的名字都要有 importer；新檔案要先 `git add`，`tests/source.test.js` 才看得到。
- `CONTRIBUTING.md` Version numbers：只用 `scripts/version.js` 改版號（十八處一起動），不手改。
- 縮排：`lib/`、`scripts/`、`hooks/` 為 4 空格；`tests/agent-end.test.js` 既有檔為 2 空格，沿用各檔自己的。
- `READ_CAP` 1500、`FILE_CAP` 3（`lib/plantasks.js`）：`lib/handoff.js` 1052 行、`scripts/await.js` 336 行、`docs/90-agent/reference/subagents.md` 1131 行，都在上限內。
- 檔案歸屬（map.md）：計畫頁在 `docs/90-agent/plans/`，`status: design-intent`；TODO 條目只用 `scripts/todo.js` 改，不手改。

## Risks

- 原測試寫在 e7ad5a323 的 base 上，main 後來給 `awaitState` 加了 `handedBack`、`workflow`，給 `waitFor` 加了 `withCheckout` — Task 3、4 — 各自先跑自己的測試，失敗時看是 fixture 缺欄位還是實作錯，不改 `awaitState` 既有分支。
- `lib/shells.js` 的 `launchesOf` 有以 transcript 路徑為鍵的模組快取 — Task 1 — 每個測試用獨立的 tmp 路徑，不重用檔名。
- `parked` 判斷放進 `awaitState` 會改變既有 await 測試看到的狀態順序 — Task 2 — `parked` 只在 `o.parked()` 回傳非 null 時才參與；先跑 `tests/handoff.test.js`、`tests/await.test.js`、`tests/await-stalled.test.js` 確認沒有變。
- `awaitHandoff` 的計時器原本只排到 `idleMs`，`--park` 比它大時會晚一輪才看到 `parked` — Task 2 — 在排程處把 `parkMs` 也算進 `wait`。
- hook 讀 `tasksDirOf(payload.transcript_path, ...)` 在 harness 把輸出放在雜湊目錄時猜錯 — Task 1、4 — 以 shell 結果裡的 `Output is being written to:` 路徑為準，測試覆蓋。

## Task 1: lib/shells.js 的 allShellsOf

**Files:**
- Modify: `lib/shells.js` — `take` 記下 shell 結果點名的輸出檔；新增 `allShellsOf`；`shellsOf` 改為包它
- Read: `lib/context.js` — `readTail`
- Test: `tests/shells-all.test.js`

**Interfaces:**
- Consumes: none
- Produces: `allShellsOf(transcriptPath: string, tasksDir: string) → Array<{ id, command, label, state: 'running'|'ended', code: number|null, startedAt: string, output: string, mtimeMs: number|null }>`；`shellsOf` 的回傳形狀不變（不含 `output`、`mtimeMs`）。

**Dispatch:** implementer, sonnet — 程式碼在計畫裡，是轉錄加測試。

- [ ] **Step 1: 寫失敗的測試**

Create `tests/shells-all.test.js`:

```js
'use strict';
// lib/shells.js allShellsOf: every background shell a transcript launched,
// with the output file the shell result names and that file's mtime.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { allShellsOf, shellsOf } = require('../lib/shells.js');
const tmp = require('./tmp.js');

const line = (o) => JSON.stringify(o) + '\n';
const launch = (use, command) => line({ type: 'assistant', timestamp: '2026-11-07T00:00:00.000Z',
    message: { content: [{ type: 'tool_use', id: use, name: 'Bash', input: { command, description: 'fast suite', run_in_background: true } }] } });
const started = (use, id, text) => line({ type: 'user', timestamp: '2026-11-07T00:00:01.000Z',
    message: { content: [{ type: 'tool_result', tool_use_id: use, content: text }] },
    toolUseResult: { backgroundTaskId: id } });

test('allShellsOf follows the output path the shell result names, and reports its mtime', () => {
    const dir = tmp('fankeel-shells-all-');
    const hashed = path.join(dir, 'hash1364', 'bsh1.output');
    fs.mkdirSync(path.dirname(hashed), { recursive: true });
    fs.writeFileSync(hashed, '# pass 3\n[exited with code 0]\n');
    const transcript = path.join(dir, 'a.jsonl');
    fs.writeFileSync(transcript, launch('u1', 'node scripts/suite.js --fast')
        + started('u1', 'bsh1', 'Command running in background with ID: bsh1. Output is being written to: ' + hashed + ' . You will be notified'));
    const [s] = allShellsOf(transcript, path.join(dir, 'guessed-wrong'));
    assert.equal(s.id, 'bsh1');
    assert.equal(s.state, 'ended');
    assert.equal(s.code, 0);
    assert.equal(s.output, hashed);
    assert.ok(Number.isFinite(s.mtimeMs));
});

test('without a named path the tasks directory decides, and a running shell has an mtime of null when its file is gone', () => {
    const dir = tmp('fankeel-shells-all-');
    const transcript = path.join(dir, 'b.jsonl');
    fs.writeFileSync(transcript, launch('u1', 'sleep 9') + started('u1', 'bsh2', 'Command running in background with ID: bsh2'));
    const tasks = path.join(dir, 'tasks');
    fs.mkdirSync(tasks);
    fs.writeFileSync(path.join(tasks, 'bsh2.output'), '# still going\n');
    const [s] = allShellsOf(transcript, tasks);
    assert.equal(s.state, 'running');
    assert.equal(s.output, path.join(tasks, 'bsh2.output'));
    assert.ok(Number.isFinite(s.mtimeMs));
});

test('shellsOf keeps its row shape: no output, no mtimeMs', () => {
    const dir = tmp('fankeel-shells-all-');
    const transcript = path.join(dir, 'c.jsonl');
    fs.writeFileSync(transcript, launch('u1', 'sleep 9') + started('u1', 'bsh3', 'Command running in background with ID: bsh3'));
    const tasks = path.join(dir, 'tasks');
    fs.mkdirSync(tasks);
    fs.writeFileSync(path.join(tasks, 'bsh3.output'), '# going\n');
    const [row] = shellsOf(transcript, tasks);
    assert.equal(row.id, 'bsh3');
    assert.equal('output' in row, false);
    assert.equal('mtimeMs' in row, false);
});
```

- [ ] **Step 2: 跑測試，確認失敗**

```
node --test tests/shells-all.test.js
```

預期：`allShellsOf is not a function`。

- [ ] **Step 3: 實作**

In `lib/shells.js`, in `take()`, replace the `c.shells.set(id, { id, command: use.command, ... end: null });` line with:

```js
        // The result names the output file itself; this harness's directory
        // can be a hash rather than the transcript's project slug (seen
        // 2026-11-04), so the named path wins over tasksDirOf's guess.
        const text = Array.isArray(b.content) ? b.content.map((x) => (x && x.text) || '').join('\n') : String(b.content || '');
        const named = /Output is being written to: (.+?\.output)\b/.exec(text);
        c.shells.set(id, { id, command: use.command, description: use.description, startedAt: use.startedAt, end: null, output: named ? named[1].trim() : null });
```

In `lib/shells.js`, replace `shellsOf` and the `module.exports` line with:

```js
// Every background shell a transcript launched, uncut, each with its output
// file and that file's mtime (null when it is gone): hooks/agent-end.js and
// scripts/await.js ask a stage agent's own transcript what it left running.
function allShellsOf(transcriptPath, tasksDir) {
    return launchesOf(transcriptPath).map((s) => {
        const output = s.output || path.join(tasksDir, s.id + '.output');
        if (!s.end) {
            const got = endOf(output);
            if (got.ended) s.end = got;
        }
        let mtimeMs = null;
        try { mtimeMs = fs.statSync(output).mtimeMs; } catch (e) { /* gone */ }
        return { id: s.id, command: s.command, label: shellLabelOf(s.command, s.description), state: s.end ? 'ended' : 'running', code: s.end ? s.end.code : null, startedAt: s.startedAt, output, mtimeMs };
    });
}

function shellsOf(transcriptPath, tasksDir) {
    return cutShells(allShellsOf(transcriptPath, tasksDir).map(({ output, mtimeMs, ...s }) => s));
}

module.exports = { shellsOf, allShellsOf, tasksDirOf, parseTail, cutShells, shellLabelOf };
```

- [ ] **Step 4: 跑測試，確認通過；既有的也要綠**

```
node --test tests/shells-all.test.js tests/shells.test.js
```

- [ ] **Step 5: Commit**

```
git add lib/shells.js tests/shells-all.test.js
git commit -m "feat: lib/shells.js allShellsOf names each shell's output file"
```

## Task 2: lib/handoff.js 的 markFiles 與 parked

**Files:**
- Modify: `lib/handoff.js` — `PARK_MS`、`awaitState` 的 `parked` 分支、`awaitHandoff` 傳入與排程、新增 `commitCandidates` 與 `markFiles`、匯出 `markFiles`
- Read: `lib/agentends.js` — `readEnds`（task 3 才用，這裡只確認 mark 與 stop 的時間形狀）
- Test: `tests/handoff-parked.test.js`

**Interfaces:**
- Consumes: none
- Produces: `markFiles(root, data, mark, own, plan) → { lap, kind, group, handoff, commit: string[] }`（`plan` 是 `lib/render.js` 的 `newestPlan(...)` 結果，由呼叫端傳入，因為 render.js 反過來 require handoff.js）；`awaitState(o)` 認 `o.parked: () => ({ last: number, shells: string[] }) | null` 與 `o.parkMs`，回傳新狀態字串 `'parked'`；`awaitHandoff(o)` 轉傳 `o.parked`、`o.parkMs`。

**Dispatch:** implementer, sonnet — 程式碼在計畫裡，是轉錄加測試。

- [ ] **Step 1: 寫失敗的測試**

Create `tests/handoff-parked.test.js`:

```js
'use strict';
// lib/handoff.js: `parked` in awaitState / awaitHandoff, and markFiles.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { awaitState, awaitHandoff, markFiles, handoffPath, commitPath } = require('../lib/handoff.js');
const tmp = require('./tmp.js');

const T = Date.parse('2026-11-07T00:00:00.000Z');

function activityFile(dir) {
    const file = path.join(dir, 'agent.jsonl');
    fs.writeFileSync(file, '{}\n');
    fs.utimesSync(file, T / 1000, T / 1000);
    return file;
}

test('awaitState says parked once the shells\' last sign and every activity file are parkMs old', () => {
    const dir = tmp('fankeel-handoff-parked-');
    const base = { handoff: path.join(dir, 'h.md'), commit: [], since: 0, activity: [activityFile(dir)], idleMs: 999000, started: T - 10000,
        parked: () => ({ last: T, shells: ['fast suite'] }), parkMs: 300000 };
    assert.equal(awaitState({ ...base, now: T + 400000 }), 'parked');
    assert.equal(awaitState({ ...base, now: T + 100000 }), null, 'not yet parkMs old');
    assert.equal(awaitState({ ...base, now: T + 400000, parked: () => null }), null, 'a brain that is not parked is judged as before');
    assert.equal(awaitState({ ...base, now: T + 400000, parked: undefined }), null);
});

test('a handoff written after since still wins over parked', () => {
    const dir = tmp('fankeel-handoff-parked-');
    const handoff = path.join(dir, 'h.md');
    fs.writeFileSync(handoff, 'report');
    fs.utimesSync(handoff, (T + 1000) / 1000, (T + 1000) / 1000);
    const state = awaitState({ handoff, commit: [], since: T, activity: [activityFile(dir)], idleMs: 999000, started: T - 10000, now: T + 400000, parkMs: 300000,
        parked: () => ({ last: T, shells: ['x'] }), handedBack: true });
    assert.equal(state, 'handoff');
});

test('awaitHandoff resolves parked on its first look and does not need the idle timer', async () => {
    const dir = tmp('fankeel-handoff-parked-');
    const state = await awaitHandoff({ handoff: path.join(dir, 'h.md'), commit: [], since: 0, activity: () => [activityFile(dir)], idleMs: 999000, timeoutMs: 20000,
        parked: () => ({ last: Date.now() - 5000, shells: ['x'] }), parkMs: 1000 });
    assert.equal(state, 'parked');
});

test('awaitHandoff wakes for parkMs when that falls due before the idle mark', async () => {
    const dir = tmp('fankeel-handoff-parked-');
    const file = path.join(dir, 'agent.jsonl');
    fs.writeFileSync(file, '{}\n');
    const last = Date.now();
    const state = await awaitHandoff({ handoff: path.join(dir, 'h.md'), commit: [], since: 0, activity: () => [file], idleMs: 999000, timeoutMs: 20000,
        parked: () => ({ last, shells: ['x'] }), parkMs: 400 });
    assert.equal(state, 'parked');
});

test('markFiles reads lap, kind and group off the mark, and names the handoff and commit files', () => {
    const root = tmp('fankeel-mark-files-');
    const data = { stage: 'build', started: '2026-11-04T04:21:57.000Z' };
    const close = markFiles(root, data, { kind: 'close', group: 6, lap: 2 }, null, null);
    assert.equal(close.kind, 'close');
    assert.equal(close.group, undefined, 'a close mark watches the plain handoff whatever number it carries');
    assert.equal(close.lap, 2);
    assert.equal(close.handoff, handoffPath(root, data, 'build', 2, undefined));
    assert.deepEqual(close.commit, [commitPath(root, data, 'build', 2, undefined)].filter(Boolean));
    const group = markFiles(root, data, { kind: 'group', group: 3 }, null, null);
    assert.equal(group.group, 3);
    assert.equal(group.handoff, handoffPath(root, data, 'build', undefined, 3));
    const survey = markFiles(root, { stage: 'survey', started: data.started }, { group: 3 }, null, null);
    assert.equal(survey.group, undefined, 'only build names a group handoff');
});

test('markFiles adds the plan-stem ledger commit file on build', () => {
    const root = tmp('fankeel-mark-files-');
    const data = { stage: 'build', started: '2026-11-04T04:21:57.000Z' };
    const got = markFiles(root, data, { kind: 'close' }, null, '/x/docs/plans/2026-11-04-demo.md');
    assert.ok(got.commit.some((f) => f.endsWith('/.fankeel/build/2026-11-04-demo/build-commit.md')), got.commit.join(','));
});
```

- [ ] **Step 2: 跑測試，確認失敗**

```
node --test tests/handoff-parked.test.js
```

預期：`markFiles is not a function`，`awaitState` 的 parked 斷言失敗。

- [ ] **Step 3: 實作 `PARK_MS` 與 `awaitState`**

In `lib/handoff.js`, directly under the `SHELL_BUSY_MS` constant (around line 694), add:

```js
// A stage agent that ended its turn on background shells of its own, all of
// them ended since, with no file moving for this long: the wake the harness
// owed it did not come (2026-11-04, three build closes left for two 30-minute
// timeouts each). `parked` says so long before the timeout does.
const PARK_MS = 5 * 60 * 1000;
const parkMsOf = (o) => (Number.isFinite(o.parkMs) ? o.parkMs : PARK_MS);
```

In `lib/handoff.js`, in `awaitState`, between the closing brace of the `if (handoff !== null && handoff > since) { ... }` block and `if (!activity.length) return null;`, add:

```js
    // `parked`: o.parked() (scripts/await.js) is when a stage agent that
    // stopped on background shells of its own last saw one move; once that and
    // every activity file are parkMs old, the wake it was owed never came.
    const parked = typeof o.parked === 'function' ? o.parked() : null;
    if (parked) {
        const last = Math.max(parked.last || 0, ...activity.map(mtimeOf).filter((t) => t !== null));
        if (o.now - last >= parkMsOf(o)) return 'parked';
    }
```

- [ ] **Step 4: 實作 `awaitHandoff` 的轉傳與排程**

In `lib/handoff.js`, in `awaitHandoff`'s `check`, change the `awaitState({ ... })` call to add `parked: o.parked, parkMs: o.parkMs` before the closing `})`:

```js
            const state = awaitState({ handoff: o.handoff, commit: o.commit, since: o.since, activity, idleMs: o.idleMs, busyMs: o.busyMs, started, now: Date.now(), waiting: o.waiting ? o.waiting() : [], handedBack: o.handedBack ? o.handedBack() : undefined, workflow: Boolean(o.workflow && o.workflow()), parked: o.parked, parkMs: o.parkMs });
```

In `lib/handoff.js`, in the same function, in the `if (activity.length) { ... }` block, replace `idle = setTimeout(check, wait + 1);` with:

```js
                // A parked brain is due at its last sign plus parkMs, which can
                // fall before the next idle mark.
                const parked = typeof o.parked === 'function' ? o.parked() : null;
                if (parked) wait = Math.min(wait, Math.max(0, Math.max(parked.last || 0, last) + parkMsOf(o) - Date.now()));
                idle = setTimeout(check, wait + 1);
```

- [ ] **Step 5: 實作 `commitCandidates` 與 `markFiles`**

In `lib/handoff.js`, directly above the comment block that starts `// Which case a build brain was sent for`, add:

```js
// The commit file candidates: `commitPath()`, the exact path a stage agent's
// brief names, and — on `build` only — the plan-stem ledger directory
// `lib/ledger.js` already uses for `progress.md` and every task brief, which is
// where a stage agent writes out of habit when it does not follow the exact
// path. Both are watched; whichever lands first is the commit found.
// docs/reports/2026-09-23-brain-wakeup.md. `plan` is lib/render.js's
// newestPlan, passed in: render.js requires this file.
function commitCandidates(root, data, lap, group, plan) {
    const candidates = [commitPath(root, data, data.stage, lap, group)];
    if (data.stage === 'build') {
        const ledger = ledgerCommitPath(root, plan, data.stage);
        if (ledger) candidates.push(ledger);
    }
    return candidates.filter(Boolean);
}

// The files a stage agent's in-flight mark owes the controller — its handoff
// and its commit candidates — with the lap, kind and group they were read
// for. scripts/await.js watches them; hooks/agent-end.js asks whether any was
// written before it lets a brain stop with a shell still running.
// Only build's brief names a `-g<n>` handoff (lib/render.js, renderBrainBrief),
// and only for a group brain: a `close` mark watches the plain one whatever
// number `markInflight` gave it, so the mark's `kind` decides, not its `group`.
// A build mark with no `kind` is one hooks/brief.js could not read the case
// for: on 09-30 a live `build close` brain's mark carried `group: 6` and no
// `kind` (TODO 〔await〕). By the time anyone reads it, its transcript `own`
// is there, so the case is read off line 1. A group brain keeps the mark's
// number: that is the one its brief named, whatever its prompt says.
function markFiles(root, data, mark, own, plan) {
    const lap = mark && Number.isInteger(mark.lap) && mark.lap > 0 ? mark.lap : undefined;
    let kind = mark && (mark.kind === 'group' || mark.kind === 'close') ? mark.kind : undefined;
    if (data.stage === 'build' && mark && !kind && own) {
        const sent = caseOfPrompt(promptOf(own));
        if (sent) kind = sent.kind;
    }
    const group = data.stage === 'build' && mark && kind !== 'close' && Number.isInteger(mark.group) ? mark.group : undefined;
    return { lap, kind, group, handoff: handoffPath(root, data, data.stage, lap, group), commit: commitCandidates(root, data, lap, group, plan) };
}
```

In `lib/handoff.js`, in the final `module.exports = { ... }` line, add `markFiles` after `promptOf`:

```js
module.exports = { holder, handedBack, liveAwait, tailEntries, checkoutFor, withCheckout, baseFor, dirFor, handoffPath, commitPath, answerPath, contextPath, relayPath, pendingPath, readPending, answersSince, answeredOf, handedOffSince, ledgerCommitPath, readGate, isPatrol, patrolEntries, patrolProblem, reportProblem, formatProblem, gateProblem, formatProblems, gateProblems, PAUSE, stageWord, gateHeader, skipReason, gateMatches, answersGate, writeAnswer, lapOf, lapsUsed, readsOf, workflowOf, previousHandoff, width, awaitState, awaitHandoff, newestCommit, pendingTool, owesReply, backgroundedShell, backgroundRun, busyFor, SHELL_BUSY_MS, launched, caseOfPrompt, promptOf, markFiles, liveMarks };
```

- [ ] **Step 6: 跑測試，確認通過；既有 await 測試不變**

```
node --test tests/handoff-parked.test.js tests/handoff.test.js tests/await.test.js tests/await-stalled.test.js tests/await-handback.test.js
```

- [ ] **Step 7: Commit**

```
git add lib/handoff.js tests/handoff-parked.test.js
git commit -m "feat: lib/handoff.js parked state and markFiles"
```

## Task 3: scripts/await.js 的 --park 與 parked

**Files:**
- Modify: `scripts/await.js` — `--park`、`waitFor` 改用 `markFiles` 並加 `parked`、`writeFailure`／`lineFor`／`main` 認 `parked`
- Modify: `docs/90-agent/reference/subagents.md:646-646` — 在 await 狀態說明裡加 `parked` 一句
- Read: `lib/handoff.js` — `markFiles`、`awaitState` 的 `parked` 契約（Task 2 的產物，這個任務不改它）
- Read: `lib/shells.js` — `allShellsOf`、`tasksDirOf`
- Read: `lib/agentends.js` — `readEnds`
- Test: `tests/await-parked.test.js`

**Interfaces:**
- Consumes: `markFiles(root, data, mark, own, plan)`、`awaitHandoff` 轉傳 `parked`／`parkMs`（Task 2）；`allShellsOf(transcriptPath, tasksDir)`（Task 1）；`readEnds(root, sessionId) → { [agentId]: ms }`（既有）。
- Produces: CLI `node scripts/await.js --session <id> [...] [--park <seconds>]`（預設 300）；新輸出行 `parked <agent> — it ended its turn on its background shell \`<label>\`, which has ended, and nothing has moved for <n> minutes: the wake it was owed never came. Dispatch a fresh stage agent with the same line, naming the last handoff path: <path|none written yet>. Do not wait out the timeout.`；`parked` 清掉該 agent 的 inflight mark，並寫 `<handoff>-failed.md`（`mode: parked`、`next: dispatch a fresh stage agent with the same line and the last handoff path`）。

**Dispatch:** implementer, sonnet — 程式碼在計畫裡，是轉錄加測試。

- [ ] **Step 1: 寫失敗的測試**

Create `tests/await-parked.test.js`:

```js
'use strict';

// 2026-11-04 (task-20261104T042157): a build close brain ended its turn on the
// fast suite it ran in the background, the suite ended, and no wake reached
// it; await.js sat out two 30-minute timeouts before asking the user. Once the
// brain's own stop is recorded, every shell it launched has ended and nothing
// has moved for --park seconds, await.js says `parked` and to dispatch a fresh
// brain with the last handoff path.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');

// lib/shells.js reads background shell output under os.tmpdir().
const TMP = tmp('fankeel-await-parked-tmp-');
process.env.TEMP = TMP;
process.env.TMP = TMP;
process.env.TMPDIR = TMP;

const { main: awaitMain } = require('../scripts/await.js');
const { markEnded } = require('../lib/agentends.js');
const registry = require('../lib/registry.js');

const SID = 'aaaaaaaa-0000-4000-8000-0000000000f1';
const AGENT = 'a3f9c2';
const line = (o) => JSON.stringify(o) + '\n';
const OLD = Date.now() - 10 * 60 * 1000;

let n = 0;
function brain({ shellEnded = true, stopped = true } = {}) {
    const slug = 'F--x' + (++n);
    const root = tmp('fankeel-await-parked-root-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify({ active: true, stage: 'build', started: '2026-11-04T04:21:57.000Z',
        moves: [['build', 1]], inflight: { stage: 'build', at: OLD - 60000, agentId: AGENT, kind: 'close' } }));
    const config = tmp('fankeel-await-parked-config-');
    const project = path.join(config, 'projects', slug);
    fs.mkdirSync(path.join(project, SID, 'subagents'), { recursive: true });
    fs.writeFileSync(path.join(project, SID + '.jsonl'), 'x\n');
    const own = path.join(project, SID, 'subagents', 'agent-' + AGENT + '.jsonl');
    fs.writeFileSync(own, line({ type: 'user', message: { content: 'build close' } })
        + line({ type: 'assistant', message: { id: 'm1', content: [{ type: 'tool_use', id: 'toolu_s', name: 'Bash', input: { command: 'node scripts/suite.js --fast', description: 'fast suite', run_in_background: true } }] } })
        + line({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 'toolu_s', content: 'Command running in background with ID: bsh1' }] }, toolUseResult: { backgroundTaskId: 'bsh1' } })
        + line({ type: 'assistant', message: { id: 'm2', content: [{ type: 'text', text: 'waiting' }] } }));
    fs.utimesSync(own, OLD / 1000, OLD / 1000);
    const tasks = path.join(TMP, 'claude', slug, SID, 'tasks');
    fs.mkdirSync(tasks, { recursive: true });
    const out = path.join(tasks, 'bsh1.output');
    fs.writeFileSync(out, 'suite: 900 pass, 0 fail @ 1234abcd\n' + (shellEnded ? '[exited with code 0]\n' : ''));
    fs.utimesSync(out, OLD / 1000, OLD / 1000);
    if (stopped) markEnded(root, SID, AGENT, OLD);
    return { root, env: { CLAUDE_CONFIG_DIR: config }, task: path.join(root, '.fankeel', 'build', 'task-20261104T042157').replace(/\\/g, '/') };
}

test('await.js says parked for a brain that stopped on a background shell which ended with nothing moving since, and clears its mark', async () => {
    const g = brain();
    const out = await awaitMain(['--session', SID, '--root', g.root, '--idle', '999', '--park', '1', '--timeout', '20'], g.env);
    assert.match(out.text, /^parked a3f9c2 — it ended its turn on its background shell `fast suite`, which has ended, and nothing has moved for 0 minutes: the wake it was owed never came\. Dispatch a fresh stage agent with the same line, naming the last handoff path: none written yet\./, out.text);
    assert.match(out.text, /Failure handoff: /);
    const body = fs.readFileSync(g.task + '/build-failed.md', 'utf8');
    assert.match(body, /^mode: parked$/m);
    assert.match(body, /^next: dispatch a fresh stage agent with the same line and the last handoff path$/m);
    assert.deepEqual(registry.inflights(registry.readSession(g.root, SID)), [], 'the parked brain\'s mark is cleared like a lost one');
});

test('await.js does not say parked while the shell still runs, nor for a brain whose stop was never recorded', async () => {
    for (const g of [brain({ shellEnded: false }), brain({ stopped: false })]) {
        const out = await awaitMain(['--session', SID, '--root', g.root, '--idle', '999', '--park', '1', '--timeout', '1.5'], g.env);
        assert.match(out.text, /^timeout — /, out.text);
    }
});

test('--park must be a positive number', async () => {
    const out = await awaitMain(['--session', SID, '--park', '0']);
    assert.equal(out.code, 2);
    assert.match(out.text, /--park <seconds>/);
});
```

- [ ] **Step 2: 跑測試，確認失敗**

```
node --test tests/await-parked.test.js
```

預期：`--park` 被 `parseArgs` 拒絕，三個測試都失敗。

- [ ] **Step 3: `--park` 旗標**

In `scripts/await.js`, replace the `USAGE` constant with:

```js
const USAGE = 'await.js: usage: await.js --session <id> [--root <dir>] [--since <file>] [--idle <seconds>] [--timeout <seconds>] [--park <seconds>] [--agent <id>]';
```

In `scripts/await.js`, in `parseArgs`, replace the `options:` line with:

```js
            options: { session: { type: 'string' }, root: { type: 'string' }, since: { type: 'string' }, agent: { type: 'string' }, idle: { type: 'string' }, timeout: { type: 'string' }, park: { type: 'string' } },
```

In `scripts/await.js`, in `parseArgs`, replace the `const opts = ...` line with:

```js
    const opts = { idle: 180, timeout: 1800, park: 300, ...values };
```

In `scripts/await.js`, in `parseArgs`, replace the `for (const key of ['idle', 'timeout'])` line with:

```js
    for (const key of ['idle', 'timeout', 'park']) {
```

Also in the header comment, change the `//   node await.js ...` line to end with `[--timeout <s>] [--park <s>]`.

- [ ] **Step 4: `waitFor` 改用 `markFiles`，加 `parked`**

In `scripts/await.js`, replace the destructure line that imports from the handoff module with:

```js
const { answerPath, awaitHandoff, newestCommit, launched, holder, handedBack, workflowOf, readGate, withCheckout, markFiles } = require('../lib/handoff.js');
```

In `scripts/await.js`, below the line that imports from the serve module add:

```js
const { readEnds } = require('../lib/agentends.js');
const { allShellsOf, tasksDirOf } = require('../lib/shells.js');
```

Delete the whole `commitCandidates` function and its comment block (the one starting `// The commit file candidates:`).

In `scripts/await.js`, in `waitFor`, delete the lines from `const lap = mark && Number.isInteger(mark.lap)` ... but keep `agentId`, `dir`, `own`; then replace everything from the comment `// Only build's brief names a \`-g<n>\` handoff` through `const handoff = handoffPath(root, data, data.stage, lap, group);` with:

```js
    const { lap, kind, group, handoff, commit } = markFiles(root, data, mark, own, newestPlan(root, data.started));
```

In `scripts/await.js`, in `waitFor`, directly above `return {`, add:

```js
    // `parked`: the agent's own stop (hooks/agent-end.js) came after its mark,
    // it launched background shells and every one has ended. Its last sign of
    // life is the later of that stop and the shells' output files; a shell
    // still running is a wake still to come, so it is never parked.
    const tasksDir = dir ? tasksDirOf(dir + '.jsonl', opts.session) : null;
    const parked = () => {
        if (!own || !fs.existsSync(own)) return null;
        const endedAt = readEnds(root, opts.session)[agentId];
        if (!Number.isFinite(endedAt) || !(mark && Number.isFinite(mark.at) && endedAt >= mark.at)) return null;
        const shells = allShellsOf(own, tasksDir);
        if (!shells.length || shells.some((s) => s.state === 'running')) return null;
        return { last: Math.max(endedAt, ...shells.map((s) => s.mtimeMs || 0)), shells: shells.map((s) => s.label) };
    };
```

In the returned object, replace `root, handoff, commit: commitCandidates(root, data, lap, group), since, ...` with `root, handoff, commit, since, ...` and add `parkMs: opts.park * 1000, parked,` after `timeoutMs: opts.timeout * 1000,`.

- [ ] **Step 5: `writeFailure`、`lineFor`、`main` 認 `parked`**

In `scripts/await.js`, in `writeFailure`, add this branch between the `state === 'lost'` branch and `: 'run await again'`:

```js
        : state === 'parked' ? 'dispatch a fresh stage agent with the same line and the last handoff path'
```

In `scripts/await.js`, in `lineFor`, directly after the `if (state === 'lost') return ...` line, add:

```js
    if (state === 'parked') {
        const p = o.parked ? o.parked() : null;
        const last = fs.existsSync(o.handoff) ? o.handoff.replace(/\\/g, '/') : 'none written yet';
        return tag + 'parked ' + (o.agentId || '?') + ' — it ended its turn on its background shell ' + ((p && p.shells.map((l) => '`' + l + '`').join(', ')) || '?')
            + ', which has ended, and nothing has moved for ' + Math.round(o.parkMs / 60000) + ' minutes: the wake it was owed never came.'
            + ' Dispatch a fresh stage agent with the same line, naming the last handoff path: ' + last + '. Do not wait out the timeout.';
    }
```

In `scripts/await.js`, in `main`, change the clear-mark condition and the failure condition:

```js
        else if (state === 'lost' || state === 'parked' || (state === 'handoff' && o.kind !== 'close' && Number.isInteger(o.group))) registry.clearInflight(o.root, opts.session, o.agentId);
```

In `scripts/await.js`, in `main`, the failure condition becomes:

```js
        const failing = state === 'lost' || state === 'timeout' || state === 'stalled' || state === 'parked';
        const failed = failing ? writeFailure(state, o) : null;
```

and in the `const line = lineFor(...)` expression replace `state === 'lost' || state === 'timeout' || state === 'stalled' ? ' (failure handoff not written)'` with `failing ? ' (failure handoff not written)'`.

Note `lineFor`'s `o.parked()` is called after `awaitHandoff` resolved, so shells are re-read once; if it returns null the label prints `?`.

- [ ] **Step 6: 說明文件一句**

In `docs/90-agent/reference/subagents.md`, line 646, after the sentence ending `(await-16). Its mark stays.` insert:

```md
 A sixth, `parked <id>`, is a brain whose own stop `hooks/agent-end.js` recorded after its mark, whose background shells have all ended and nothing has moved for `--park` seconds (300): it ended its turn on a shell and the wake never came; the line says to dispatch a fresh stage agent naming the last handoff path, its mark is cleared like a lost one, and `<handoff>-failed.md` records `mode: parked`.
```

- [ ] **Step 7: 跑測試，確認通過；既有 await 測試不變**

```
node --test tests/await-parked.test.js tests/await.test.js tests/await-stalled.test.js tests/await-timeout.test.js tests/await-pending.test.js tests/await-gate-rules.test.js
```

- [ ] **Step 8: Commit**

```
git add scripts/await.js docs/90-agent/reference/subagents.md tests/await-parked.test.js
git commit -m "feat: await.js says parked when a brain's wake never came"
```

## Task 4: hooks/agent-end.js 攔背景 shell

**Files:**
- Modify: `hooks/agent-end.js` — `pendingShell`，在 `main` 裡排在 `overCap` 之前
- Read: `lib/handoff.js` — `markFiles`、`newestCommit`（Task 2 的產物）
- Read: `lib/shells.js` — `allShellsOf`、`tasksDirOf`（Task 1 的產物）
- Test: `tests/agent-end.test.js`

**Interfaces:**
- Consumes: `markFiles(root, data, mark, own, plan)`、`newestCommit(commit, since)`（Task 2）；`allShellsOf(transcriptPath, tasksDir)`（Task 1）；`newestPlan(projectRoot, started)`（`lib/render.js`，既有）。
- Produces: 對 `agent_type` 結尾為 `fankeel-brain` 的 SubagentStop：該 brain 的 mark 之後沒寫 handoff 也沒寫 commit 檔、且自己還有 running 的背景 shell 時，stdout 印 `{"decision":"block","reason":"fankeel: you are ending your turn while ... \`<label>\` (<id>, output <path>) ... suite.js --session <sid> --wait <sha> ..."}`，只擋一次（`stop_hook_active === true` 放行）；被擋的 stop 不寫 `markEnded`。

**Dispatch:** implementer, sonnet — 程式碼在計畫裡，是轉錄加測試。

- [ ] **Step 1: 寫失敗的測試**

Append to the end of `tests/agent-end.test.js`:

```js
// 2026-11-04 (task-20261104T042157): a build close brain started the fast
// suite with run_in_background, ended its turn on it, and was not always woken
// when it finished. The stop is refused while the shell runs and no handoff
// or commit file has been written since the brain's dispatch mark.
const { handoffPath } = require('../lib/handoff.js');
const BRAIN = 'b0a1n';

function brainFixture({ ended = false } = {}) {
  const root = mkTmp('fankeel-agent-end-brain-');
  const data = { task: 't', claims: [], stage: 'build', active: true, started: '2026-11-04T04:21:57.000Z', updated: new Date().toISOString(),
    inflight: { stage: 'build', at: Date.now() - 60000, group: 1, kind: 'close', agentId: BRAIN } };
  fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
  fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SESSION + '.json'), JSON.stringify(data));
  const config = mkTmp('fankeel-cfg-');
  const transcript = path.join(config, 'projects', 'F--proj', SESSION + '.jsonl');
  const own = path.join(config, 'projects', 'F--proj', SESSION, 'subagents', 'agent-' + BRAIN + '.jsonl');
  fs.mkdirSync(path.dirname(own), { recursive: true });
  fs.writeFileSync(transcript, '');
  const at = new Date().toISOString();
  fs.writeFileSync(own, [
    { type: 'user', timestamp: at, message: { role: 'user', content: 'build close' } },
    { type: 'assistant', timestamp: at, message: { id: 'm1', role: 'assistant', content: [{ type: 'tool_use', id: 'toolu_s', name: 'Bash', input: { command: 'node scripts/suite.js --session ' + SESSION + ' --fast', description: 'fast suite', run_in_background: true } }] } },
    { type: 'user', timestamp: at, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_s', content: 'Command running in background with ID: bsh1' }] }, toolUseResult: { backgroundTaskId: 'bsh1' } },
    { type: 'assistant', timestamp: at, message: { id: 'm2', role: 'assistant', content: [{ type: 'text', text: 'waiting' }] } },
  ].map((e) => JSON.stringify(e)).join('\n') + '\n');
  const tmpdir = mkTmp('fankeel-agent-end-tmp-');
  const tasks = path.join(tmpdir, 'claude', 'F--proj', SESSION, 'tasks');
  fs.mkdirSync(tasks, { recursive: true });
  fs.writeFileSync(path.join(tasks, 'bsh1.output'), '# pass 120\n' + (ended ? '[exited with code 0]\n' : ''));
  return { root, data, config, transcript, own, tmpdir };
}

function stopBrain(f, extra = {}) {
  return execFileSync(process.execPath, [HOOK], {
    input: JSON.stringify({ session_id: SESSION, cwd: f.root, hook_event_name: 'SubagentStop', agent_id: BRAIN, agent_type: 'fankeel:fankeel-brain',
      transcript_path: f.transcript, agent_transcript_path: f.own, last_assistant_message: 'waiting', ...extra }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: f.root, CLAUDE_CONFIG_DIR: f.config, TEMP: f.tmpdir, TMP: f.tmpdir, TMPDIR: f.tmpdir }),
  });
}

test('a brain that stops with its own background suite still running and no handoff is refused, told which shell and to --wait', () => {
  const f = brainFixture();
  const out = JSON.parse(stopBrain(f));
  assert.equal(out.decision, 'block');
  assert.match(out.reason, /`fast suite` \(bsh1, output [^)]*bsh1\.output\)/);
  assert.match(out.reason, /suite\.js --session \S+ --wait <sha>/);
  assert.equal(readEnds(f.root, SESSION)[BRAIN], undefined, 'a refused stop is no stop');
  // The derived transcript path serves where the payload carries none.
  assert.equal(JSON.parse(stopBrain(f, { agent_transcript_path: undefined })).decision, 'block');
});

test('the same brain stops freely once the shell ended, once its handoff is written, on the stop after a refusal, and when it is not a brain', () => {
  assert.equal(stopBrain(brainFixture({ ended: true })), '');
  const f = brainFixture();
  assert.equal(stopBrain(f, { stop_hook_active: true }), '');
  assert.equal(stopBrain(f, { agent_type: 'fankeel:fankeel-reader' }), '');
  const handoff = handoffPath(f.root, f.data, 'build');
  fs.mkdirSync(path.dirname(handoff), { recursive: true });
  fs.writeFileSync(handoff, '# build\n');
  assert.equal(stopBrain(f), '');
  assert.ok(readEnds(f.root, SESSION)[BRAIN] > 0);
});

test('the refusal follows the output path the shell result names, where the harness keeps it under a hashed directory', () => {
  const f = brainFixture();
  const hashed = path.join(f.tmpdir, 'claude', '1364a758df1573a4', SESSION, 'tasks', 'bsh1.output');
  fs.mkdirSync(path.dirname(hashed), { recursive: true });
  fs.writeFileSync(hashed, '# pass 3\n');
  fs.rmSync(path.join(f.tmpdir, 'claude', 'F--proj'), { recursive: true });
  const body = fs.readFileSync(f.own, 'utf8').replace('Command running in background with ID: bsh1',
    'Command running in background with ID: bsh1. Output is being written to: ' + JSON.stringify(hashed).slice(1, -1) + '. You will be notified');
  fs.writeFileSync(f.own, body);
  assert.equal(JSON.parse(stopBrain(f)).decision, 'block');
  fs.appendFileSync(hashed, '[exited with code 0]\n');
  assert.equal(stopBrain(f), '');
});
```

- [ ] **Step 2: 跑測試，確認失敗**

```
node --test tests/agent-end.test.js
```

預期：前兩個既有測試過，三個新測試因 `stopBrain` 輸出 `''` 而 `JSON.parse` 失敗。

- [ ] **Step 3: 實作**

In `hooks/agent-end.js`, replace the header sentence `One thing goes to stdout: the SubagentStop\n// refusal below, for a final message past RETURN_CAP.` with:

```js
// a session that owns no active task. Two things go to stdout, both SubagentStop
// refusals below: a stage agent stopping on a background shell it still owes a
// result for, and a final message past RETURN_CAP.
```

(the first line `// Same rules as every hook here: exit 0 on every path, and nothing at all for` stays as it is.)

In `hooks/agent-end.js`, replace the two `require` lines for `handoff.js` and `render.js` and add the others, so the import block reads:

```js
const fs = require('node:fs');
const path = require('node:path');
const registry = require('../lib/registry.js');
const { handoffPath, withCheckout, markFiles, newestCommit } = require('../lib/handoff.js');
const { markEnded, clearEnded } = require('../lib/agentends.js');
const { RETURN_CAP, newestPlan } = require('../lib/render.js');
const { run, parse } = require('../lib/hook.js');
const { allShellsOf, tasksDirOf } = require('../lib/shells.js');
const { sessionDirOf } = require('../lib/usage.js');

const SUITE = path.join(__dirname, '..', 'scripts', 'suite.js').replace(/\\/g, '/');
```

In `hooks/agent-end.js`, directly above the `// spend-6:` comment, add:

```js
// 2026-11-04 (task-20261104T042157): three times a build close brain started
// the fast suite with run_in_background and ended its turn on it; the harness
// did not always wake it when the shell ended, and the controller's await sat
// out two 30-minute timeouts. A brain that has written neither its handoff nor
// a commit file since its dispatch mark, and has a background shell of its own
// still running, is refused the stop once (stop_hook_active lets the next one
// through) and told which shell to block on.
function ownTranscript(payload) {
    if (typeof payload.agent_transcript_path === 'string' && payload.agent_transcript_path) return payload.agent_transcript_path;
    const dir = sessionDirOf(payload.transcript_path);
    return dir ? path.join(dir, 'subagents', 'agent-' + payload.agent_id + '.jsonl') : null;
}

function mtimeOf(file) {
    try { return fs.statSync(file).mtimeMs; } catch (e) { return null; }
}

function pendingShell(payload, root, mine) {
    if (payload.hook_event_name !== 'SubagentStop' || payload.stop_hook_active === true) return null;
    if (!/fankeel-brain$/.test(String(payload.agent_type || ''))) return null;
    if (typeof payload.transcript_path !== 'string' || !payload.transcript_path) return null;
    const mark = registry.inflights(mine).find((m) => m.agentId === payload.agent_id);
    if (!mark || !Number.isFinite(mark.at)) return null;
    const own = ownTranscript(payload);
    if (!own || !fs.existsSync(own)) return null;
    const files = markFiles(root, withCheckout(root, mine, registry.launchRoot(payload)) || mine, mark, own, newestPlan(root, mine.started));
    const handoffAt = files.handoff ? mtimeOf(files.handoff) : null;
    if ((handoffAt !== null && handoffAt > mark.at) || newestCommit(files.commit, mark.at)) return null;
    const running = allShellsOf(own, tasksDirOf(payload.transcript_path, payload.session_id)).filter((s) => s.state === 'running');
    if (!running.length) return null;
    const named = running.map((s) => '`' + s.label + '` (' + s.id + ', output ' + s.output.replace(/\\/g, '/') + ')').join(', ');
    return 'fankeel: you are ending your turn while ' + (running.length === 1 ? 'a background shell you started still runs: ' : 'background shells you started still run: ') + named
        + ' — and you have written neither ' + String(files.handoff || 'your handoff').replace(/\\/g, '/') + ' nor a commit file since you were dispatched. A shell ending does not reliably wake you, and the controller waits on your files.'
        + ' Block on it now in the foreground: for the suite, `node ' + SUITE + ' --session ' + payload.session_id + ' --wait <sha>` (run it again while it prints `still running`);'
        + ' for any other shell, read its output file until it ends, or run the command again in the foreground. Then finish the stage and write your handoff.';
}
```

In `hooks/agent-end.js`, in `main`, replace `const refused = overCap(payload);` with:

```js
    let refused = null;
    try {
        refused = pendingShell(payload, root, mine);
    } catch (e) {
        process.stderr.write('fankeel agent-end: ' + e.message + '\n');
    }
    refused = refused || overCap(payload);
```

- [ ] **Step 4: 跑測試，確認通過；同 hook 的既有測試不變**

```
node --test tests/agent-end.test.js tests/return-cap.test.js
```

- [ ] **Step 5: Commit**

```
git add hooks/agent-end.js tests/agent-end.test.js
git commit -m "feat: agent-end refuses a brain's stop while its background shell runs"
```

## Task 5: 關閉 await-23

**Files:**
- Modify: `docs/90-agent/todo/await-23.md` — 由 `todo.js done` 改，不手改
- Read: `tests/await-parked.test.js` — 完成條件之一
- Read: `tests/agent-end.test.js` — 完成條件之二

**Interfaces:**
- Consumes: Task 1–4 已 commit
- Produces: await-23 條目標為 done

**Dispatch:** implementer, sonnet — 只跑指令。

- [ ] **Step 1: 跑兩個完成條件測試與周邊測試**

```
node --test tests/await-parked.test.js tests/agent-end.test.js tests/handoff-parked.test.js tests/shells-all.test.js tests/source.test.js
```

- [ ] **Step 2: 父層跑 fast suite**（implementer 不跑；由派出它的 session 在這一步之前執行）

```
node scripts/suite.js --session <id> --fast
```

- [ ] **Step 3: 關閉 TODO**

```
node F:/ymlab/fankeel-dist/scripts/todo.js done await-23 --sha "$(git rev-parse HEAD)" --disposition done --record "await.js parked 與 agent-end 攔截重寫回 main，附 tests/await-parked.test.js、tests/agent-end.test.js"
node F:/ymlab/fankeel-dist/scripts/todo-check.js
```

版號由 session 依 fankeel-release-every-change 的規則另用 `scripts/version.js` 動，不在本任務。

## Coverage

| promise | task |
|---|---|
| e7ad5a323 的 scripts/await.js parked（--park 300 秒）main 上沒有，要重寫 | Task 3（`--park`、`parked`），靠 Task 1、2 的 `allShellsOf`／`markFiles`／`awaitState` |
| hooks/agent-end.js 在 brain 還有背景 shell 且未寫 handoff 時攔一次 SubagentStop，要重寫 | Task 4 |
| 要重寫這兩段並附測試（tests/await-parked.test.js、tests/agent-end.test.js） | Task 3、Task 4（另 Task 1、2 各有自己的測試） |
| 完成條件：兩個測試通過 | Task 5 Step 1 |
| suite --wait 已由 d43e5f106 補上 | struck — 已在 main，本計畫不動 |
