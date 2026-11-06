---
status: design-intent
last_verified: 2026-11-06
---

# await 那批 Implementation Plan

**Goal:** 主控者不再收到 already awaiting 的空喚醒，await 印出的 `questions:` 一定是 brain 交回後、hooks/gate.js 會收的那個 gate。
**Architecture:** guard 在 PreToolUse 擋掉同一 agent 已有存活等待者時的第二個 `await.js`，背景 Bash 不起跑就沒有完成通知。`awaitState` 在 handoff 已寫但 brain 的 transcript 還沒有成功的 `SubagentHandback` 時繼續等（閒置滿 idleMs 照舊放行）；`questions:` 改用與 hooks/gate.js 同一組規則的 `stageGate`。
**Tech Stack:** Node >=22.13（package.json `engines`），無 dependencies，`node:test`。
**Spec:** [../records/task-20261106T043643/design.md](../records/task-20261106T043643/design.md)

## Global Constraints

- 無 dependencies、無 devDependencies（package.json）——只用 node 內建模組。
- 每支 hook 每條路徑都 exit 0，沒有 active 任務的 session 什麼都不輸出（hooks/agent-end.js 開頭註解、hooks/guard.js 的寫法）。
- 測試用 `tests/tmp.js` 取暫存目錄；hook 測試以 `execFileSync(process.execPath, [HOOK])` 餵 JSON payload，`CLAUDE_PROJECT_DIR` 指向暫存 root（tests/guard-monitor.test.js）。
- 舊呼叫形式保持可用：`awaitState` 不帶 `handedBack` 時行為不變；`questionsLine({ handoff })` 不帶 root／session 時照舊用不帶規則的 `readGate`（tests/await.test.js:683-694）。
- 註解只寫程式說不出的理由，並標 TODO 標題（專案慣例，見 scripts/await.js 的 `await-13:`、`controller-1:` 寫法）。
- 發版：功能變更升 minor（0.170.2 → 0.171.0），由 land 處理。

## Risks

- `SubagentHandback` 的 tool_result 行若沒有 `timestamp`，`handedBack` 永遠 false，只剩閒置後備 — Task 2 — 先 grep 一個真實 brain transcript（`~/.claude/projects/F--ymlab-fankeel/98589126-41c1-4771-a662-b1652bb9f3fc/subagents/agent-a9ceb28359ad19d84.jsonl`）確認該行帶 `timestamp`，已在 design 階段看過一次。
- lib/handoff.js 引入 lib/suitelock.js 造成循環 require — Task 1 — 先 `grep -n "require(" lib/suitelock.js` 確認它不 require handoff.js。

## Task 1: guard 擋同一 agent 的第二個 await

**Files:**
- Modify: `lib/handoff.js` — 新增 `holder`、`liveAwait`，加進 exports
- Modify: `hooks/guard.js` — shell 分支裡、`writesFiles` 檢查之前，擋第二個 await
- Test: `tests/guard-await.test.js`

**Interfaces:**
- Consumes: none
- Produces: `holder(file: string, agentId: string|null) → {pid, agentId}|null`；`liveAwait(root: string, data: object, agentId: string|null) → {pid, agentId}|null`（lib/handoff.js）

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test `tests/guard-await.test.js`:

```js
'use strict';

// TODO 已有 await 時別再開一個: a second await.js for an agent that already
// has a live waiter is refused before it starts, so no background shell ends
// and wakes the controller for nothing.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'guard.js');
const SID = 'aaaaaaaa-0000-4000-8000-000000000020';
const STARTED = '2026-11-06T04:36:43.000Z';
const AGENT = 'a1b2c3d4e5f6a7b8c';

function project(marker) {
    const root = tmp('fankeel-guard-await-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify({
        task: 'x', claims: [], stage: 'survey', active: true, started: STARTED, updated: STARTED,
        inflight: { stage: 'survey', agentId: AGENT, at: Date.now() },
    }));
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'survey,build,verify' }));
    const dir = path.join(root, '.fankeel', 'build', 'task-20261106T043643');
    fs.mkdirSync(dir, { recursive: true });
    if (marker) fs.writeFileSync(path.join(dir, 'survey.md.await'), JSON.stringify(marker));
    return root;
}

function run(root, command, extra) {
    return execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify(Object.assign({ session_id: SID, cwd: root, tool_name: 'Bash', tool_input: { command, run_in_background: true } }, extra)),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-guard-await-config-') }),
    });
}

const AWAIT = 'node F:/ymlab/fankeel-dist/scripts/await.js --session ' + SID;
const decisionOf = (out) => (out ? JSON.parse(out).hookSpecificOutput.permissionDecision : null);

test('a second await for an agent with a live waiter is denied', () => {
    const root = project({ pid: process.pid, agentId: AGENT });
    const out = run(root, AWAIT);
    assert.equal(decisionOf(out), 'deny');
    assert.match(JSON.parse(out).hookSpecificOutput.permissionDecisionReason, /already awaiting a1b2c3d4e5f6a7b8c/);
});

test('an await is let through when the waiter is gone, for another agent, or absent', () => {
    assert.equal(decisionOf(run(project({ pid: 999999999, agentId: AGENT }), AWAIT)), null);
    assert.equal(decisionOf(run(project({ pid: process.pid, agentId: 'zzzzzzzzzzzzzzzzz' }), AWAIT)), null);
    assert.equal(decisionOf(run(project(null), AWAIT)), null);
});

test('--agent names the agent the waiter is checked for', () => {
    const root = project({ pid: process.pid, agentId: 'zzzzzzzzzzzzzzzzz' });
    assert.equal(decisionOf(run(root, AWAIT + ' --agent zzzzzzzzzzzzzzzzz')), 'deny');
});

test('a subagent running await.js is not the controller and is left alone', () => {
    const root = project({ pid: process.pid, agentId: AGENT });
    assert.equal(decisionOf(run(root, AWAIT, { agent_id: 'b'.repeat(17), agent_type: 'fankeel:fankeel-brain' })), null);
});
```

2. Run `node --test tests/guard-await.test.js` — the first and third tests fail (no deny is written).

3. In `lib/handoff.js`, near `awaitState`, add the code below; move its first line up beside the file's other requires:

```js
const { alive } = require('./suitelock.js');

// controller-1 / await-5: a waiter is the pid in `<handoff>.await`, alive,
// and on this agent — a marker for another agent is no waiter for this one,
// and either side with no agentId reads as a match. Moved here from
// scripts/await.js so hooks/guard.js asks the same question.
function holder(file, agentId) {
    const m = readObject(file);
    if (!m || !alive(m.pid)) return null;
    return m.agentId && agentId && m.agentId !== agentId ? null : m;
}

// TODO 已有 await 時別再開一個: any live waiter on this agent among the task's
// `.await` markers — survey.md.await, build-g2.md.await, a lap's — so the
// guard need not work out which handoff the await would pick.
function liveAwait(root, data, agentId) {
    const dir = dirFor(root, data);
    if (!dir) return null;
    let names;
    try { names = fs.readdirSync(dir).filter((n) => n.endsWith('.await')); } catch (e) { return null; }
    for (const n of names) {
        const m = holder(path.join(dir, n), agentId);
        if (m) return m;
    }
    return null;
}
```

   and add `holder, liveAwait` to `module.exports`.

4. In `hooks/guard.js`, add `liveAwait` to the destructure of its lib/handoff.js require (or add that require if the file has none), and define near `SHELL_TOOLS`:

```js
// TODO 已有 await 時別再開一個: the controller's await.js, the only command
// whose second copy is refused. `--agent <id>` names the agent; without it
// the await waits on the newest mark at this stage, as scripts/await.js picks.
const AWAIT_CMD = /\bawait\.js\b[^\n]*--session\b/;
function awaitAgent(data, command) {
    const named = /--agent[=\s]+([0-9a-z]+)/.exec(command);
    if (named) return named[1];
    const marks = registry.inflights(data).filter((m) => m.stage === data.stage);
    const newest = marks.reduce((best, m) => (!best || (m.at || 0) >= (best.at || 0) ? m : best), null);
    return newest && newest.agentId ? newest.agentId : null;
}
```

   then in `hooks/guard.js`, inside `if (shell) {` of the active-session branch, before the `if (!payload.agent_id && writesFiles(command))` block:

```js
        if (!payload.agent_id && AWAIT_CMD.test(command)) {
            let live = null;
            try {
                const data = withCheckout(root, mine, registry.launchRoot(payload));
                live = liveAwait(root, data, awaitAgent(data, command));
            } catch (e) { /* housekeeping: the await runs and checks for itself */ }
            if (live) {
                refuse('fankeel: already awaiting ' + (live.agentId || '?') + ' — another await is '
                    + 'waiting on this agent and its line will come: end your turn, start no second one.');
                return;
            }
        }
```

5. Run `node --test tests/guard-await.test.js tests/await.test.js tests/guard.test.js tests/guard-monitor.test.js` — all pass.

6. Commit `fix: guard refuses a second await on the same agent`.

## Task 2: await 等 brain 交回才報 handoff

**Files:**
- Modify: `lib/handoff.js` — 新增 `handedBack`；`awaitState` 讀 `handedBack`、`workflow`；`awaitHandoff` 在已寫未交回時每 2 秒再看
- Modify: `scripts/await.js` — `waitFor` 傳 `handedBack`、`workflow` 給 `awaitHandoff`；刪掉本地的 `holder`，改用 lib 的
- Test: `tests/await-handback.test.js`

**Interfaces:**
- Consumes: `holder(file, agentId)` from lib/handoff.js (Task 1)
- Produces: `handedBack(file: string, since: number) → boolean`（lib/handoff.js）；`awaitState(o)` 多讀 `o.handedBack: boolean|undefined` 與 `o.workflow: boolean`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test `tests/await-handback.test.js`:

```js
'use strict';

// TODO await 等 gate 過檢查才交接: a handoff written while its brain is still
// working is not the hand-over — the brain's SubagentHandback is.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const { awaitState, handedBack } = require('../lib/handoff.js');

const T = 2000000000000;

function file(dir, name, text, ms) {
    const f = path.join(dir, name);
    fs.writeFileSync(f, text);
    fs.utimesSync(f, ms / 1000, ms / 1000);
    return f;
}

const use = (id) => JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id, name: 'SubagentHandback', input: { message: 'x.md' } }] } });
const result = (id, ms, ok) => JSON.stringify({ type: 'user', timestamp: new Date(ms).toISOString(), message: { role: 'user', content: [{ tool_use_id: id, type: 'tool_result', content: [{ type: 'text', text: ok ? '{"success":true,"message":"Report delivered to your caller."}' : 'refused' }], is_error: !ok }] } });

test('handedBack reads a successful SubagentHandback after since, and nothing else', () => {
    const dir = tmp('fankeel-await-handback-');
    assert.equal(handedBack(file(dir, 'a.jsonl', use('t1') + '\n' + result('t1', T, true) + '\n', T), T - 1000), true);
    assert.equal(handedBack(file(dir, 'b.jsonl', use('t1') + '\n' + result('t1', T, true) + '\n', T), T + 1000), false, 'an earlier turn\'s hand-back is not this one');
    assert.equal(handedBack(file(dir, 'c.jsonl', use('t1') + '\n' + result('t1', T, false) + '\n', T), T - 1000), false, 'a refused hand-back is not one');
    assert.equal(handedBack(path.join(dir, 'missing.jsonl'), 0), false);
});

test('a handoff written before the hand-back waits while the agent is active', () => {
    const dir = tmp('fankeel-await-handback-');
    const handoff = file(dir, 'survey.md', 'report', T);
    const activity = [file(dir, 'agent.jsonl', '{}\n', T)];
    const base = { handoff, commit: [], since: T - 5000, activity, idleMs: 180000, started: T - 10000, now: T + 1000 };
    assert.equal(awaitState({ ...base, handedBack: false }), null, 'written, not handed back, agent active');
    assert.equal(awaitState({ ...base, handedBack: true }), 'handoff');
    assert.equal(awaitState({ ...base, handedBack: false, now: T + 181000 }), 'handoff', 'quiet past idleMs: the old fallback');
    assert.equal(awaitState({ ...base, handedBack: false, workflow: true }), 'handoff', 'a workflow hand-over never hands back');
    assert.equal(awaitState(base), 'handoff', 'no handedBack given: as before');
});
```

2. Run `node --test tests/await-handback.test.js` — fails: `handedBack` is not a function, and the first `awaitState` returns `'handoff'`.

3. In `lib/handoff.js`, after `launched`, add:

```js
// TODO await 等 gate 過檢查才交接: the brain's own hand-back — a
// SubagentHandback whose tool_result says success, stamped after `since` (a
// SendMessage resumes the same transcript, so an earlier turn's does not count).
// SubagentStop is not the signal: whether it fires on a `waiting` turn end was
// never measured (docs/90-agent/reference/subagents.md).
function handedBack(file, since) {
    const entries = tailEntries(file) || [];
    const blocks = (e) => (e && e.message && Array.isArray(e.message.content) ? e.message.content : []);
    const ids = new Set(entries.filter((e) => e && e.type === 'assistant').flatMap(blocks)
        .filter((b) => b && b.type === 'tool_use' && b.name === 'SubagentHandback').map((b) => b.id));
    if (!ids.size) return false;
    return entries.some((e) => e && e.type === 'user' && Date.parse(e.timestamp) > (since || 0)
        && blocks(e).some((b) => b && b.type === 'tool_result' && ids.has(b.tool_use_id) && b.is_error !== true
            && /"success"\s*:\s*true/.test(Array.isArray(b.content) ? b.content.map((c) => (c && c.text) || '').join('\n') : String(b.content || ''))));
}
```

4. In `lib/handoff.js` `awaitState`, replace

```js
    const handoff = mtimeOf(o.handoff);
    if (handoff !== null && handoff > since) return 'handoff';
    const activity = o.activity || [];
```

   with, in `lib/handoff.js`:

```js
    const handoff = mtimeOf(o.handoff);
    const activity = o.activity || [];
    if (handoff !== null && handoff > since) {
        // Written is not handed back: the brain may still run gate-check and
        // rewrite its gate. Quiet past idleMs, or no transcript to read, is the
        // old reading, so a brain that never hands back still reaches the user.
        if (o.handedBack !== false || o.workflow) return 'handoff';
        if (!activity.length || o.now - lastActivity(activity, o.started) >= o.idleMs) return 'handoff';
        return null;
    }
```

   and add `handedBack` to `module.exports`.

5. In `lib/handoff.js` `awaitHandoff`, pass the two fields into the `awaitState({ … })` call — `handedBack: o.handedBack ? o.handedBack() : undefined, workflow: Boolean(o.workflow && o.workflow())` — and, right after `if (state) return finish(state);`, add:

```js
            // A transcript write does not wake fs.watch on the handoff's
            // directory: a handoff waiting on its hand-back is looked at again soon.
            if (o.handedBack && (mtimeOf(o.handoff) || 0) > (o.since || 0)) {
                clearTimeout(idle);
                idle = setTimeout(check, HANDBACK_POLL_MS);
                return;
            }
```

   with `const HANDBACK_POLL_MS = 2000;` beside `BUSY_MS`.

6. In `scripts/await.js`, delete the local `function holder(file, agentId) { … }` and shorten its comment to `// controller-1 / await-5: one waiter per in-flight mark — holder() lives in lib/handoff.js.`; drop `alive` from the suitelock.js require if `grep -n "alive(" scripts/await.js` finds no other use; add `holder` and `handedBack` to the destructure of its lib/handoff.js require; and add to the object `waitFor` returns, in `scripts/await.js`:

```js
        handedBack: own ? () => handedBack(own, since) : null,
        workflow: () => Boolean(workflowOf(handoff)),
```

7. Run `node --test tests/await-handback.test.js tests/await.test.js tests/await-backgrounded.test.js tests/await-pending.test.js tests/await-stalled.test.js tests/await-timeout.test.js tests/await-stale.test.js tests/await-stale-group.test.js tests/await-main-stale.test.js` — all pass.

8. Commit `fix: await reports a handoff once its brain has handed back`.

## Task 3: await 用 hook 同一套規則讀 gate

**Files:**
- Modify: `lib/stagegate.js` — 新檔（本專案 plan 新檔也列 Modify）：`stageGate`。不放 lib/handoff.js，因為它要 require stages.js 與 plain.js，而 plain.js 已 require handoff.js，放進去會循環
- Modify: `scripts/await.js` — `questionsLine` 用 `stageGate`；:222 `QUESTIONS_SAID` 的文字
- Modify: `scripts/gate-check.js` — 改呼叫 `stageGate`
- Test: `tests/await-gate-rules.test.js`
- Test: `tests/await.test.js` — :664 的斷言改成新的 `QUESTIONS_SAID` 文字

**Interfaces:**
- Consumes: none
- Produces: `stageGate(root: string, mine: object, file: string) → { gate: object|null, warning: string|null }`（lib/stagegate.js）

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test `tests/await-gate-rules.test.js`:

```js
'use strict';

// TODO 照檔案最後的 gate 問而非副本 / await 等 gate 過檢查才交接: await's
// `questions:` is a gate hooks/gate.js accepts, or it says why not.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');
const { questionsLine } = require('../scripts/await.js');
const { stageGate } = require('../lib/stagegate.js');

const SID = 'aaaaaaaa-0000-4000-8000-000000000022';
const TICKS = '```';

function setup(options) {
    const root = tmp('fankeel-await-gate-rules-');
    registry.writeSession(root, SID, { task: 't', stage: 'survey', route: 'survey,design', active: true, started: '2026-11-06T04:36:43.000Z' });
    const handoff = path.join(root, 'survey.md');
    const gate = { questions: [{ header: '→Design', question: 'Survey -> Design | fankeel : t', options, multiSelect: false }] };
    fs.writeFileSync(handoff, 'report\n\n' + TICKS + 'json gate\n' + JSON.stringify(gate) + '\n' + TICKS + '\n');
    return { root, handoff };
}

const NO_PAUSE = [
    { label: 'Go to Design (Recommended)', description: 'a' },
    { label: 'Stay in Survey', description: 'b' },
    { label: 'Something else', description: 'c' },
];

test('a gate the hook refuses prints no questions, with the reason', async () => {
    const { root, handoff } = setup(NO_PAUSE);
    assert.equal(stageGate(root, registry.readSession(root, SID), handoff).gate.invalid !== undefined, true);
    const got = await questionsLine({ handoff, root, session: SID }, 10);
    assert.ok(got.startsWith('\nno questions: its gate fails'), got);
});

test('a gate the hook accepts prints its questions', async () => {
    const { root, handoff } = setup([...NO_PAUSE.slice(0, 2), { label: '暫停', description: 'c' }]);
    const got = await questionsLine({ handoff, root, session: SID }, 10);
    assert.ok(got.startsWith('\nquestions: '), got);
});

test('no root or session: the plain read, as before', async () => {
    const { handoff } = setup(NO_PAUSE);
    assert.ok((await questionsLine({ handoff }, 10)).startsWith('\nquestions: '));
});
```

2. Run `node --test tests/await-gate-rules.test.js` — fails: `lib/stagegate.js` does not exist.

3. Create `lib/stagegate.js`:

```js
'use strict';

// The gate as hooks/gate.js reads it (:347): readGate with the next stage, the
// route and the pause, floor, TODO-id and patrol rules. scripts/await.js and
// scripts/gate-check.js read it here, so neither passes a gate the hook then
// refuses (TODO await 等 gate 過檢查才交接).
const { nextStage, normaliseRoute, FULL_ROUTE } = require('./stages.js');
const { readGate, patrolEntries } = require('./handoff.js');

function stageGate(root, mine, file) {
    const todo = require('./plain.js').todoIds(root);
    const gate = readGate(file, nextStage(mine.stage, mine.route), normaliseRoute(mine.route) || FULL_ROUTE,
        { pause: true, floor: mine.floor, ids: todo.ids, patrol: patrolEntries(root, mine) });
    return { gate, warning: todo.warning || null };
}

module.exports = { stageGate };
```

4. In `scripts/gate-check.js`, replace

```js
    const todo = require('../lib/plain.js').todoIds(at);
    const gate = readGate(files[0], nextStage(mine.stage, mine.route), normaliseRoute(mine.route) || FULL_ROUTE, { pause: true, floor: mine.floor, ids: todo.ids, patrol: patrolEntries(at, mine) });
    const warn = todo.warning ? '\nwarning: ' + todo.warning : '';
```

   with, in `scripts/gate-check.js`:

```js
    const { gate, warning } = stageGate(at, mine, files[0]);
    const warn = warning ? '\nwarning: ' + warning : '';
```

   replace its two require lines for stages.js and handoff.js with one requiring `stageGate` from lib/stagegate.js, and confirm with `grep -n "nextStage\|normaliseRoute\|FULL_ROUTE\|readGate\|patrolEntries" scripts/gate-check.js` that nothing else used them.

5. In `scripts/await.js`, add `const { stageGate } = require('../lib/stagegate.js');`, and replace `questionsLine` with:

```js
// await-22 / TODO 照檔案最後的 gate 問而非副本: with a session to read, the
// gate is read by the rules hooks/gate.js applies, so `questions:` is never a
// gate the hook then refuses. No session (an older caller): the plain read.
function gateOf(o) {
    const mine = o.root && o.session ? registry.readSession(o.root, o.session) : null;
    return mine && mine.stage ? stageGate(o.root, mine, o.handoff).gate : readGate(o.handoff);
}
function questionsLine(o, settleMs = GATE_SETTLE_MS) {
    if (Number.isInteger(o.group) || workflowOf(o.handoff)) return Promise.resolve('');
    const first = gateOf(o);
    if (first && !first.invalid) return Promise.resolve(questionsSaid(first));
    return new Promise((resolve) => setTimeout(() => resolve(questionsSaid(gateOf(o))), settleMs));
}
```

   and change the `QUESTIONS_SAID` constant's text (scripts/await.js:222) from `that gate's questions` to `the gate in that file now`, so it reads ` Its \`questions:\` line below is the gate in that file now, as AskUserQuestion takes them.`

6. In `tests/await.test.js` at :664, change the asserted text `line below is that gate's questions` to `line below is the gate in that file now`.

7. Run `node --test tests/await-gate-rules.test.js tests/await.test.js tests/gate-check.test.js tests/gate-check-patrol.test.js tests/gate-check-review.test.js` — all pass.

8. Commit `fix: await reads the gate by the hook's rules`.

## Task 4: hooks/gate.js 也走 stageGate

**Files:**
- Modify: `hooks/gate.js` — :347 改呼叫 `stageGate`，行為不變

**Interfaces:**
- Consumes: `stageGate(root, mine, file) → { gate, warning }` from lib/stagegate.js (Task 3)
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the code; one replace, the gate suites are its test.

1. In `hooks/gate.js`, add `const { stageGate } = require('../lib/stagegate.js');` beside its other requires, and replace the line at :347

```js
        if (controlled) { const todo = require('../lib/plain.js').todoIds(root); idsWarning = todo.warning; gate = readGate(file, nextStage(mine.stage, mine.route), normaliseRoute(mine.route) || FULL_ROUTE, { pause: true, floor: mine.floor, ids: todo.ids, patrol: patrolEntries(root, mine) }); }
```

   with, in `hooks/gate.js`:

```js
        if (controlled) { const read = stageGate(root, mine, file); idsWarning = read.warning; gate = read.gate; }
```

2. `grep -n "readGate\|nextStage\|normaliseRoute\|FULL_ROUTE\|patrolEntries" hooks/gate.js` — drop from the requires only the names no other line uses.

3. Run `node --test tests/gate.test.js tests/gate-patrol.test.js tests/gate-preanswer.test.js tests/gate-askhuman.test.js tests/gate-report.test.js tests/gate-links.test.js` — all pass, unchanged.

4. Commit `refactor: gate hook reads the gate through stageGate`.

## Coverage

| design promise | task |
|---|---|
| §1 同一 agent 已有存活的 await 時，第二個 await.js 在 PreToolUse 就被擋 | Task 1 |
| §1 await.js 自己的 already awaiting 檢查留著當後備 | Task 1 |
| await 只在 brain 的 SubagentHandback 成功後才印 handoff；brain 寫檔後又改 gate，改完才交回，所以 await 印的就是最後版。 | Task 2 |
| 沒有 handback 但 agent 閒置滿 idleMs，照舊報 handoff，不讓 stage 卡住；workflow 交接（brain 仍活著等結果）照舊不等交回。 | Task 2 |
| §2 `questions:` 用 gate.js 同一套規則；hook 不收的 gate 印 `no questions:` | Task 3 |
| hooks/gate.js、scripts/gate-check.js 改呼叫 `stageGate`，行為不變 | Task 3（gate-check.js）、Task 4（gate.js） |
| guard 測試：存活的同 agent `.await` 在時，`await.js --session S` 被拒——現在放行，所以會失敗。 | Task 1 |
| await 測試：handoff 已寫、transcript 無 handback、agent 仍活躍時 `awaitState` 回 null，加上 handback 行後回 `handoff`——現在第一步就回 `handoff`。 | Task 2 |
| await 測試：gate 含裸 TODO id 時印 `no questions:`——現在印 `questions:`。 | Task 3（以缺暫停選項的 gate 測同一條規則路徑） |
