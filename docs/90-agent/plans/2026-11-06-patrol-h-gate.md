---
status: design-intent
last_verified: 2026-11-06
---

# hooks 與 gate 檢查（group H）Implementation Plan

**Goal:** gate 檢查一次列出全部機械性錯誤，gate-write 對 Edit 也生效，active 被釋放留一行，await 不再在背景 suite 還在跑時報 lost，verify 報告必須有一行寫出 adversary。
**Architecture:** `lib/handoff.js` 新增 `gateProblems()` 回傳陣列，`gateProblem()` 取第一個、行為不變；`readGate` 多帶 `problems`，`gate-check.js` 與 `gate-write.js` 一次印出全部。await 只加一個「自己背景 shell 還沒回報」的判斷與較長的等待上限，其他維持原樣。
**Tech Stack:** Node >=22.13（`package.json` engines），`node:test`，無新相依。
**Spec:** [../records/task-20261106T132155/survey.md](../records/task-20261106T132155/survey.md)

## Global Constraints

- `package.json`：`"engines": { "node": ">=22.13" }`；`"private": true`，沒有 `dependencies`，不得新增。
- 測試指令：`node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js <file>`；implementer 只跑自己的測試檔，不跑整套（`ledger.js` brief footer）。
- 程式碼縮排四格（`lib/`、`hooks/`、`scripts/`），測試檔兩格（`tests/gate-write.test.js`、`tests/gate-header-move.test.js`）；`'use strict'`，CommonJS。
- hook 規則（`hooks/gate-write.js`、`hooks/leave.js` 檔頭）：每條路徑 exit 0，出錯只靜默；`leave.js` 不寫 stdout，也絕不寫 `active`（不變式 2）。
- `lib/plantasks.js`：`READ_CAP = 1500`、`FILE_CAP = 3`；`lib/handoff.js` 現 996 行，不需行範圍。
- `.claude-plugin/plugin.json` 的 gate-write 條目必須保持 `hooks.length === 1`、`timeout === 5`（`tests/resume.test.js:255-259`）；該測試現斷言 `matcher === 'Write'`，要跟著改。
- 既有斷言不得破壞：`tests/gate-header-move.test.js` 第 4 案斷言 `formatProblem(...)` 的 `.at === 'questions[0].question'`（`formatProblem` 仍回第一個，順序 question、header、option one、option two）；`tests/gate-check.test.js:40` 比對 `invalid at questions[0].options: the first question has 2 options, 3 at least`；`tests/gate-check-review.test.js` 的 adversary 行案例。
- `gate-check.js` 的 verify 判斷不用 regex 抓「沒派」字樣（使用者 11-06 改判，`docs/90-agent/todo/verify-6.md`）：只要求有一行 `adversary:`。
- 發版：bug fix 升 patch、功能升 minor，由 land 處理，本 plan 不改 `package.json` 版本。
- 繁體中文散文，程式與 commit 訊息用英文；commit 結尾附 `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`。

## Risks

- 把「回第一個」改成「收集全部」，若 `ruleProblem` 在結構不全時索引 `gate.questions[0].options` 會丟例外 — Task 1 — 結構問題（欄位缺失、選項數）仍沿用原本的提前回傳，只在結構通過後才收集 format 與 rule 問題，並先跑 `tests/gate-format.test.js`、`tests/gate-header-move.test.js` 確認 `formatProblem` 單一回傳沒變。
- 同一個欄位會被「option one 名稱」與 format 檢查各報一次 — Task 1 — 以 `at` 去重，保留先出現的那條。
- `hooks/gate.js:432` 仍只印第一個錯（它不在 group H 的 files 欄，也不屬於任何一組）— Task 1 — 不改；它讀的 `gate.invalid`/`gate.detail` 欄位仍存在。
- 背景 shell 的 `<task-notification>` 格式沒有實測（`lib/handoff.js` await-17 註解同樣承認）— Task 4 — 測試用合成 transcript；用 `run_in_background === true` 的 tool_use 判斷，不靠結果文字；上限 45 分鐘，超過仍報 lost，避免死 agent 永遠掛著。
- `awaitHandoff` 的重查計時用 `BUSY_MS` 算等待，上限延長後會變成 1 ms 空轉 — Task 4 — 計時與判斷共用同一個 `busyFor()`。
- leave-1 的 brain 無交接那半要改 `hooks/agent-end.js`，它不在 group H 的 files 欄，也不在任何別組的 files 欄 — Task 6 — SubagentStop 也可能發生在 brain 寫 `waiting` 結束一輪時，所以只在「有這個 agent 的 in-flight 標記、且 handoff 檔沒有比標記新」時留線，SubagentStart 再把它清掉；先跑 `tests/agent-end.test.js` 確認原本兩案不變。
- verify 範本（`lib/stages.js:355`）寫的是 `- adversary: <the claim it defeated → build, or "nothing">`，不在 group H 的檔案內 — Task 5 — 不改範本；缺行時的錯誤訊息自帶格式說明。
- `scripts/gate-check.js` 被 Task 1 與 Task 5 修改、`lib/handoff.js` 被 Task 1 與 Task 4 修改、`tests/gate-write.test.js` 被 Task 1 與 Task 2 修改，皆在本組內，由 `ledger.js ready` 排成先後；沒有改到別組 files 欄的檔。

## Task 1: gate 檢查一次回報全部錯（gate-23）

**Files:**
- Modify: `lib/handoff.js` — `formatProblem`、`gateProblem`、`ruleProblem`、`readGate` 改成收集全部
- Modify: `scripts/gate-check.js` — 印出全部問題
- Modify: `hooks/gate-write.js` — additionalContext 列出全部問題
- Read: `lib/plain.js` — `proseProblem(gate, ids)` 回單一 `{at, detail}` 或 null
- Test: `tests/gate-problems.test.js`
- Test: `tests/gate-write.test.js`

**Interfaces:**
- Consumes: `proseProblem(gate, ids) → {at, detail} | null`（`lib/plain.js`）
- Produces: `formatProblems(gate, next, route) → [{at, detail}]`、`ruleProblems(gate, rules) → [{at, detail}]`、`gateProblems(gate, next, route, rules) → [{at, detail}]`（空陣列即通過；結構問題時只有一條）；`formatProblem`、`gateProblem`、`ruleProblem` 仍回第一條或 null；`readGate` 失敗時回 `{ invalid, detail, problems, next }`，`problems` 為完整陣列。

**Dispatch:** implementer, sonnet — 程式碼在 plan 裡，是搬動與逐條收集，加上測試。

1. Write the failing test. Create `tests/gate-problems.test.js` with:

```js
'use strict';

// gate-23: formatProblem returned at the first mistake, so a gate wrong in two
// places was refused twice (SBIR, 2026-11-05). gateProblems lists them all.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { gateProblems, gateProblem, formatProblems, formatProblem, readGate } = require('../lib/handoff.js');
const { main } = require('../scripts/gate-check.js');
const tmp = require('./tmp.js');

const SESSION = 'aaaaaaaa-0000-4000-8000-000000000001';
const TICKS = '```';
const ROUTE = ['survey', 'plan', 'build', 'verify', 'land'];

const gate = (one, two) => ({
    questions: [{ header: 'Plan→Build', question: 'Plan -> Build | fankeel : t　要進 build 嗎？', multiSelect: false,
        options: [{ label: one, description: 'a' }, { label: two, description: 'b' }, { label: '暫停', description: 'c' }] }],
    next: 'pause here',
});

test('option one and option two both wrong: two problems, in field order', () => {
    const all = gateProblems(gate('Go to BUILD', 'Stay in PLAN'), 'build', ROUTE);
    assert.deepEqual(all.map((p) => p.at), ['questions[0].options[0].label', 'questions[0].options[1].label']);
});

test('a sound gate has none; the single-problem helpers still return the first', () => {
    assert.deepEqual(gateProblems(gate('Go to Build', 'Stay in Plan'), 'build', ROUTE), []);
    assert.equal(gateProblem(gate('Go to Build', 'Stay in Plan'), 'build', ROUTE), null);
    const bad = gate('Go to BUILD', 'Stay in PLAN');
    assert.equal(formatProblem(bad, 'build', ROUTE).at, 'questions[0].options[0].label');
    assert.equal(formatProblems(bad, 'build', ROUTE).length, 2);
    assert.equal(gateProblem(bad, 'build', ROUTE).at, 'questions[0].options[0].label');
});

test('a malformed question still reports option two beside it', () => {
    const bad = gate('Go to Build', 'Stay in PLAN');
    bad.questions[0].question = '要進 build 嗎？';
    assert.deepEqual(formatProblems(bad, 'build', ROUTE).map((p) => p.at), ['questions[0].question', 'questions[0].options[1].label']);
});

test('a structural fault is the only problem reported', () => {
    const bad = gate('Go to Build', 'Stay in Plan');
    bad.questions[0].options = [bad.questions[0].options[0]];
    const all = gateProblems(bad, 'build', ROUTE);
    assert.equal(all.length, 1);
    assert.equal(all[0].at, 'questions[0].options');
});

function project() {
    const root = tmp('fankeel-gate-problems-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SESSION + '.json'), JSON.stringify({
        task: 't', claims: [], stage: 'plan', active: true, route: ROUTE,
        started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(),
    }));
    return root;
}

test('readGate carries every problem; gate-check prints them all, first one as before', () => {
    const root = project();
    const file = path.join(root, 'plan.md');
    fs.writeFileSync(file, '# plan\n\n' + TICKS + 'json gate\n' + JSON.stringify(gate('Go to BUILD', 'Stay in PLAN')) + '\n' + TICKS + '\n');
    const read = readGate(file, 'build', ROUTE, null);
    assert.equal(read.problems.length, 2);
    assert.equal(read.invalid, read.problems[0].at);
    const out = main(['--session', SESSION, '--root', root, file]);
    assert.equal(out.code, 1);
    assert.match(out.text, /invalid at questions\[0\]\.options\[0\]\.label: /);
    assert.match(out.text, /also at questions\[0\]\.options\[1\]\.label: /);
});
```

2. Run `node --test tests/gate-problems.test.js` and watch it fail (`gateProblems` is not exported).
3. In `lib/handoff.js`, replace `formatProblem` (the whole function) with a collecting version plus a one-line wrapper:

```js
function formatProblems(gate, next, route) {
    const q = gate.questions[0];
    const at = 'questions[0].';
    const out = [];
    const header = String(q.header || '').trim();
    const options = Array.isArray(q.options) ? q.options : [];
    const two = String((options[1] && options[1].label) || '');
    const twoBad = /^(Stay in|Back to) [A-Z][a-z]+\b/.test(two) ? null
        : { at: at + 'options[1].label', detail: 'option two "' + two + '" must open "Stay in <Stage>" or "Back to <Stage>"' };
    const m = /^([A-Z][a-z]+) -> ([A-Z][a-z]+|收工) \| [^:]+ : \S/.exec(String(q.question || ''));
    if (!m || !STAGE_WORDS.includes(m[1])) {
        out.push({ at: at + 'question', detail: 'question must open "<This> -> <Next> | <project> : <task>", <This> the finished stage with only its first letter capital — one of ' + STAGE_WORDS.join(', ') });
        if (twoBad) out.push(twoBad);
        return out;
    }
    const from = m[1];
    const want = gateHeader(from, m[2]);
    if (header !== want) {
        out.push({ at: at + 'header', detail: 'header "' + q.header + '" must be "' + want + '": the question\'s move with ' + ARROW + ' between its stages, or ' + ARROW + '<Next> alone past ' + MAX_HEADER_WIDTH + ' columns' });
    }
    // A gate the main session typed comes here unchecked for shape (hooks/gate.js),
    // where a throw is caught and lets the gate out.
    const label = String((options[0] && options[0].label) || '');
    const stages = Array.isArray(route) ? route.map(stageWord) : [];
    const earlier = stages.slice(0, Math.max(stages.indexOf(from), 0));
    const forward = next === null ? label.startsWith(WRAP_UP) : label.startsWith('Go to ' + stageWord(next));
    const one = forward || earlier.some((s) => label.startsWith('Back to ' + s));
    if (!one) {
        out.push({ at: at + 'options[0].label', detail: 'option one "' + label + '" must read "' + (next ? 'Go to ' + stageWord(next) : WRAP_UP) + '" or "Back to <a stage earlier than ' + from + '>"' });
    }
    if (twoBad) out.push(twoBad);
    return out;
}

function formatProblem(gate, next, route) {
    return formatProblems(gate, next, route)[0] || null;
}
```

4. In `lib/handoff.js`, replace `ruleProblem` with a collecting version and a wrapper:

```js
function ruleProblems(gate, rules) {
    const out = [];
    if (rules.pause && !gate.questions.some((q) => q.options.some((o) => PAUSE.test(o.label)))) {
        out.push({ at: 'questions', detail: 'no option says pause (暫停, pause, 停下 or 先停), so the user cannot stop at this gate' });
    }
    const first = gate.questions[0].options.length;
    if (first < MIN_FIRST_OPTIONS) {
        out.push({ at: 'questions[0].options', detail: 'the first question has ' + first + ' options, ' + MIN_FIRST_OPTIONS + ' at least: the approval, the open decision or none, and the pause' });
    }
    const floorAt = rules.floor ? CLASS_ORDER.indexOf(String(rules.floor).toLowerCase()) : -1;
    const lighter = floorAt > 0 ? CLASS_ORDER.slice(0, floorAt) : [];
    for (const [i, q] of gate.questions.entries()) {
        for (const [j, o] of q.options.entries()) {
            const hit = lighter.find((c) => new RegExp('(^|[^a-z])' + c + '([^a-z]|$)', 'i').test(o.label));
            if (hit) {
                out.push({
                    at: 'questions[' + i + '].options[' + j + '].label',
                    detail: 'option "' + o.label + '" names ' + hit + ', below this task\'s floor ' + rules.floor + ' — a lighter route is a new task the user starts',
                });
            }
        }
    }
    const prose = require('./plain.js').proseProblem(gate, rules.ids || []);
    if (prose) out.push(prose);
    return out;
}

function ruleProblem(gate, rules) {
    return ruleProblems(gate, rules)[0] || null;
}
```

5. In `lib/handoff.js`, rename the existing `gateProblem` to `shapeProblem` and cut it down to the structural part: delete from `if (next !== undefined) {` through `return rules ? ruleProblem(gate, rules) : null;` and end the function with `return null;` after the `next` pause-option check. Then, directly below it, add:

```js
function gateProblems(gate, next, route, rules) {
    const shape = shapeProblem(gate);
    if (shape) return [shape];
    const found = [];
    const add = (p) => { if (p && !found.some((f) => f.at === p.at)) found.push(p); };
    if (next !== undefined) {
        const label = gate.questions[0].options[0].label;
        const want = next ? [String(next).toLowerCase()] : ['down', '收工'];
        // A route-back: option one may name any stage on this task's own route,
        // verify sending the work back to build, but never a stage the route
        // does not have. 2026-09-23's "退回 build" was refused without this.
        const back = Array.isArray(route) ? route.map((s) => String(s).toLowerCase()) : [];
        const ok = [...want, ...back.filter((s) => !want.includes(s))];
        if (!ok.some((w) => label.toLowerCase().includes(w))) {
            add({ at: 'questions[0].options[0].label', detail: 'option one "' + label + '" names none of: ' + ok.join(', ') });
        }
        for (const p of formatProblems(gate, next, route)) add(p);
    }
    if (rules) for (const p of ruleProblems(gate, rules)) add(p);
    return found;
}

function gateProblem(gate, next, route, rules) {
    return gateProblems(gate, next, route, rules)[0] || null;
}
```

6. In `lib/handoff.js`, in `readGate`, replace the `const bad = ...; if (bad) return {...}` pair with:

```js
    const problems = gateProblems(gate, next, route, rules);
    if (!problems.length && rules && Array.isArray(rules.patrol) && rules.patrol.length) {
        const owed = patrolProblem(text.slice(0, lastAt), rules.patrol);
        if (owed) problems.push(owed);
    }
    if (problems.length) return { invalid: problems[0].at, detail: problems[0].detail, problems, next: gate.next };
```

7. In `lib/handoff.js`, in the `module.exports` line, add `formatProblems, gateProblems, ruleProblems,` after `formatProblem,`.
8. In `scripts/gate-check.js`, replace the `if (gate.invalid) return ...` line with:

```js
    if (gate.invalid) {
        const rest = (gate.problems || []).slice(1).map((p) => '\nalso at ' + p.at + ': ' + p.detail).join('');
        return { text: 'gate-check.js: invalid at ' + gate.invalid + ': ' + gate.detail + rest + warn, code: 1 };
    }
```

9. In `hooks/gate-write.js`, in the `additionalContext` string, replace `+ result.invalid + ': ' + result.detail + ' — rewrite the block before returning this path.',` with:

```js
                + result.invalid + ': ' + result.detail
                + (result.problems || []).slice(1).map((p) => '; also invalid at ' + p.at + ': ' + p.detail).join('')
                + ' — rewrite the block before returning this path.',
```

10. In `tests/gate-write.test.js`, after the "invalid gate written to that same path" test, add:

```js
test('a gate wrong in two places lists both in one additionalContext', () => {
  const root = tmp('fankeel-gate-write-');
  const data = seed(root, MINE, { inflight: MARK });
  const file = handoffPath(root, data, 'survey');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const questions = JSON.parse(JSON.stringify(QUESTIONS));
  questions[0].options[0].label = 'Go to DESIGN';
  questions[0].options[1].label = 'Stay in SURVEY';
  fs.writeFileSync(file, '# report\n\n' + TICKS + 'json gate\n' + JSON.stringify({ questions, next: 'design' }) + '\n' + TICKS + '\n');

  const out = JSON.parse(run(root, { agent_id: AGENT, tool_input: { file_path: file } }));
  assert.match(out.hookSpecificOutput.additionalContext, /questions\[0\]\.options\[0\]\.label/);
  assert.match(out.hookSpecificOutput.additionalContext, /also invalid at questions\[0\]\.options\[1\]\.label/);
});
```

11. Run `node --test tests/gate-problems.test.js tests/gate-write.test.js tests/gate-format.test.js tests/gate-header-move.test.js tests/gate-check.test.js tests/handoff.test.js` and confirm all pass.
12. Commit `fix: gate checks list every mechanical problem at once`.
13. Close the entry:

```
node F:/ymlab/fankeel-dist/scripts/todo.js done gate-23 --sha $(git rev-parse HEAD)
```

## Task 2: gate-write 也檢查 Edit（gate-24）

**Files:**
- Modify: `.claude-plugin/plugin.json` — gate-write 的 PostToolUse matcher
- Read: `hooks/gate-write.js` — 經 `targetOf` 取 `file_path`，不改
- Test: `tests/gate-write.test.js`
- Test: `tests/resume.test.js`

**Interfaces:**
- Consumes: `targetOf(payload)`（`lib/guard.js:81`）讀 `tool_input.file_path`，Edit 的輸入也帶它
- Produces: gate-write hook 在 `Write|Edit` 觸發

**Dispatch:** implementer, sonnet — 一行 matcher 加兩個測試。

1. In `tests/resume.test.js`, in the test that checks `gateWrite` (line 257), replace `assert.equal(gateWrite[0].matcher, 'Write');` with:

```js
  assert.equal(gateWrite[0].matcher, 'Write|Edit');
```

2. In `tests/gate-write.test.js`, after the multi-problem test from Task 1, add:

```js
test('an Edit that leaves option one in lower case is refused the same way a Write is', () => {
  const root = tmp('fankeel-gate-write-');
  const data = seed(root, MINE, { inflight: MARK });
  const file = handoffPath(root, data, 'survey');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, gateBlock('go to design'));

  const out = JSON.parse(run(root, { agent_id: AGENT, tool_name: 'Edit', tool_input: { file_path: file, old_string: 'Go to Design', new_string: 'go to design' } }));
  assert.equal(out.hookSpecificOutput.hookEventName, 'PostToolUse');
  assert.match(out.hookSpecificOutput.additionalContext, /questions\[0\]\.options\[0\]\.label/);
});
```

3. Run `node --test tests/resume.test.js tests/gate-write.test.js`; the `resume` case fails first (matcher still `Write`).
4. In `.claude-plugin/plugin.json`, in the PostToolUse entry that runs `hooks/gate-write.js` (line 61), change:

```json
        "matcher": "Write|Edit",
```

5. Re-run both test files and `node --test tests/plugin-validate.test.js tests/plugin-path.test.js`; all pass.
6. Commit `fix: gate-write hook also runs on Edit`.
7. Close the entry:

```
node F:/ymlab/fankeel-dist/scripts/todo.js done gate-24 --sha $(git rev-parse HEAD)
```

## Task 3: active 被釋放留一行紀錄（leave-1 上半）

**Files:**
- Modify: `hooks/leave.js` — 在 `ended` 上寫一行 `line`
- Read: `lib/registry.js` — `stoppedOf(data)` 回 `stopped` 陣列
- Read: `lib/gates.js` — `gatesFrom` 的列含 `header`、`question`、`picked`
- Test: `tests/leave.test.js`

**Interfaces:**
- Consumes: `registry.stoppedOf(data) → [{kind, command, at}]`；`d.gates` 的最後一列 `{header, question, picked}`
- Produces: session 紀錄的 `ended.line`（字串）：`released while active — stage <stage>; last gate: <header> → <picked|unanswered|none>; stopped: <n>`；只在釋放時 `active === true` 才有

**Dispatch:** implementer, sonnet — 一個小函式與兩個測試。

1. In `tests/leave.test.js`, after the first test, add:

```js
test('released while still active: ended carries one line with the stage, the last gate and the stopped count', () => {
    const f = fixture();
    registry.update(f.root, SID, (d) => { d.stopped = [{ kind: 'delete', command: 'rm x', at: 1 }]; return true; });
    run({ session_id: SID, transcript_path: f.transcript, cwd: f.root, reason: 'other', hook_event_name: 'SessionEnd' }, f.cfg);
    const d = registry.readSession(f.root, SID);
    assert.equal(d.active, true, 'leave never writes active');
    assert.equal(d.ended.line, 'released while active — stage build; last gate: none; stopped: 1');
});

test('an entry already stood down gets no line', () => {
    const f = fixture();
    registry.update(f.root, SID, (d) => { d.active = false; return true; });
    run({ session_id: SID, transcript_path: f.transcript, cwd: f.root, reason: 'other', hook_event_name: 'SessionEnd' }, f.cfg);
    assert.equal('line' in registry.readSession(f.root, SID).ended, false);
});
```

2. Run `node --test tests/leave.test.js` and watch the first new case fail.
3. In `hooks/leave.js`, above `function main(raw)`, add:

```js
// leave-1 (docs/90-agent/judgements/2026-11-05-slim-quality-away-stops-review.md):
// a session released while its task is still active used to leave `ended` and
// nothing else, so nobody could tell where the work stopped. One line, on the
// entry the station already reads.
function leftLine(d) {
    const gates = Array.isArray(d.gates) ? d.gates : [];
    const last = gates[gates.length - 1];
    const gate = last ? (last.header || last.question || '?') + ' → ' + (last.picked == null ? 'unanswered' : last.picked) : 'none';
    return 'released while active — stage ' + (d.stage || '?') + '; last gate: ' + gate + '; stopped: ' + registry.stoppedOf(d).length;
}
```

4. In `hooks/leave.js`, in `main`, at the top of the `registry.update` callback change `d.ended = { at: new Date().toISOString(), reason };` and, as the last statement of the same callback (after the `if (entries) { ... }` block), add:

```js
                if (d.active === true) d.ended.line = leftLine(d);
```

5. Run `node --test tests/leave.test.js tests/away-leave.test.js`; all pass.
6. Commit `feat: a session released while active leaves a one-line record`.
7. leave-1 stays open: its second half (a brain returning with no hand-off) is Task 6, which closes the entry.

## Task 4: 等背景 suite 時 await 不報 lost（await-19）

**Files:**
- Modify: `lib/handoff.js` — 新增 `backgroundRun`、`busyFor`、`SHELL_BUSY_MS`，`awaitState` 與 `awaitHandoff` 改用
- Read: `scripts/await.js` — 呼叫 `awaitHandoff`，印出 lost／timeout 行，不改
- Test: `tests/await-bgrun.test.js`

**Interfaces:**
- Consumes: `tailEntries(file)`、`notifiedIds(entries)`、`BUSY_MS`（同檔 `lib/handoff.js`）
- Produces: `backgroundRun(file) → boolean`（transcript 裡有 `run_in_background: true` 的 Bash／PowerShell 呼叫且尚無 `<task-notification>`）；`busyFor(activity, busyMs) → ms`（有背景 shell 時至少 `SHELL_BUSY_MS`）；`SHELL_BUSY_MS = 45 * 60 * 1000`

**Dispatch:** implementer, sonnet — 判斷式與常數都寫在計畫裡，測試用合成 transcript。

1. Write the failing test. Create `tests/await-bgrun.test.js` with:

```js
'use strict';

// await-19: a stage agent ends its turn waiting on the suite it started with
// run_in_background; the node process runs on, but awaitState read the agent
// `lost` once the transcript had been quiet for busyMs (11 minutes) and told
// the controller to dispatch a second agent onto the same ledger.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { awaitState, backgroundRun, busyFor, SHELL_BUSY_MS } = require('../lib/handoff.js');
const tmp = require('./tmp.js');

const T = 1800000000000;
const line = (o) => JSON.stringify(o) + '\n';
const asst = (id, blocks) => line({ type: 'assistant', message: { id, content: blocks } });
const user = (blocks) => line({ type: 'user', message: { content: blocks } });
const use = (id, input) => ({ type: 'tool_use', id, name: 'Bash', input });
const result = (id, text) => ({ type: 'tool_result', tool_use_id: id, content: text });
const say = (text) => ({ type: 'text', text });

const STARTED = 'Command running in background with ID: b9. Output is being written to: out.txt';
const BG = asst('m1', [use('t1', { command: 'node scripts/suite.js', run_in_background: true })]) + user([result('t1', STARTED)]) + asst('m2', [say('waiting for the suite')]);
const FG = asst('m1', [use('t1', { command: 'node scripts/suite.js' })]) + user([result('t1', 'ok')]) + asst('m2', [say('done')]);
const NOTIFIED = BG + user([say('<task-notification><tool-use-id>t1</tool-use-id><status>completed</status></task-notification>')]) + asst('m3', [say('it finished')]);

function transcript(body, ms) {
    const file = path.join(tmp('fankeel-await-bgrun-'), 'agent-a1.jsonl');
    fs.writeFileSync(file, body);
    if (ms) fs.utimesSync(file, ms / 1000, ms / 1000);
    return file;
}

test('backgroundRun: a run_in_background shell with no notification counts; others do not', () => {
    assert.equal(backgroundRun(transcript(BG)), true);
    assert.equal(backgroundRun(transcript(FG)), false);
    assert.equal(backgroundRun(transcript(NOTIFIED)), false);
    assert.equal(backgroundRun(path.join(tmp('fankeel-await-bgrun-'), 'none.jsonl')), false);
});

test('busyFor: the shell cap only when a background shell is out', () => {
    assert.equal(busyFor([transcript(FG)], 660000), 660000);
    assert.equal(busyFor([transcript(BG)], 660000), SHELL_BUSY_MS);
    assert.equal(busyFor([], undefined), 660000);
});

test('awaitState: a background suite still running is not lost past busyMs, but is past the shell cap', () => {
    const dir = tmp('fankeel-await-bgrun-');
    const base = { handoff: path.join(dir, 'build.md'), commit: path.join(dir, 'build-commit.md'), since: T, idleMs: 180000, busyMs: 660000, started: T - 7200000 };
    assert.equal(awaitState({ ...base, activity: [transcript(BG, T - 1200000)], now: T }), null, '20 minutes quiet, the suite is still out');
    assert.equal(awaitState({ ...base, activity: [transcript(BG, T - 3000000)], now: T }), 'lost', '50 minutes is past the cap');
    assert.equal(awaitState({ ...base, activity: [transcript(NOTIFIED, T - 1200000)], now: T }), 'lost', 'the suite reported back and the agent went quiet');
    assert.equal(awaitState({ ...base, activity: [transcript(FG, T - 1200000)], now: T }), 'lost', 'an ordinary finish is lost as before');
});
```

2. Run `node --test tests/await-bgrun.test.js` and watch it fail (`backgroundRun` is not exported).
3. In `lib/handoff.js`, directly below `const BUSY_MS = 11 * 60 * 1000;`, add:

```js
// await-19: a shell the agent started with run_in_background keeps running
// after the agent ends its turn to wait for it, and a suite takes longer than
// BUSY_MS. While such a shell has no <task-notification>, `lost` waits this
// long; its notification wakes the agent, which writes the transcript again.
const SHELL_BUSY_MS = 45 * 60 * 1000;
```

4. In `lib/handoff.js`, directly below `backgroundedShell`, add:

```js
function backgroundRun(file) {
    const entries = tailEntries(file) || [];
    const blocks = (e) => (e && e.message && Array.isArray(e.message.content) ? e.message.content : []);
    const started = entries.filter((e) => e && e.type === 'assistant').flatMap(blocks)
        .filter((b) => b && b.type === 'tool_use' && b.id && (b.name === 'Bash' || b.name === 'PowerShell') && b.input && b.input.run_in_background === true)
        .map((b) => b.id);
    if (!started.length) return false;
    const done = notifiedIds(entries);
    return started.some((id) => !done.has(id));
}

// The hold `awaitState` and the re-check timer in `awaitHandoff` share, so the
// timer never asks for a wake-up in the past.
function busyFor(activity, busyMs) {
    const base = Number.isFinite(busyMs) ? busyMs : BUSY_MS;
    return (activity || []).some((f) => backgroundRun(f)) ? Math.max(base, SHELL_BUSY_MS) : base;
}
```

5. In `lib/handoff.js`, in `awaitState`, replace the two lines

```js
    const busyMs = Number.isFinite(o.busyMs) ? o.busyMs : BUSY_MS;
    if (idle < busyMs && activity.some((f) => pendingTool(f) || owesReply(f) || backgroundedShell(f))) return null;
```

with, in `lib/handoff.js`:

```js
    const busyMs = busyFor(activity, o.busyMs);
    if (idle < busyMs && activity.some((f) => pendingTool(f) || owesReply(f) || backgroundedShell(f) || backgroundRun(f))) return null;
```

6. In `lib/handoff.js`, in `awaitHandoff`'s `check`, replace `const busy = Number.isFinite(o.busyMs) ? o.busyMs : BUSY_MS;` with:

```js
                    const busy = busyFor(activity, o.busyMs);
```

7. In `lib/handoff.js`, add `backgroundRun, busyFor, SHELL_BUSY_MS,` to `module.exports` after `backgroundedShell,`.
8. Run `node --test tests/await-bgrun.test.js tests/await-backgrounded.test.js tests/await.test.js tests/await-stalled.test.js tests/await-timeout.test.js tests/handoff.test.js`; all pass.
9. Commit `fix: await does not read an agent waiting on its background suite as lost`.
10. Close the entry:

```
node F:/ymlab/fankeel-dist/scripts/todo.js done await-19 --sha $(git rev-parse HEAD)
```

## Task 5: verify 報告必須有一行 adversary（verify-6）

**Files:**
- Modify: `scripts/gate-check.js` — verify 階段缺 `adversary:` 行就擋
- Read: `lib/stages.js` — verify 範本的 `- adversary: ...` 行（第 355 行），不改
- Test: `tests/gate-check-review.test.js`

**Interfaces:**
- Consumes: `ADVERSARY` regex（同檔），`stageGate`
- Produces: `gate-check.js` 在 `stage === 'verify'` 且報告沒有非空的 `adversary:` 行時回 `code: 1`；有行即過（不用 regex 抓「沒派」字樣），原有「未回傳」檢查不變

**Dispatch:** implementer, sonnet — 一個函式與一個分支，測試加在既有檔。

1. In `tests/gate-check-review.test.js`, before the `only a verify gate is held to it` test, add:

```js
test('a verify report with no adversary line is refused, with the format to add', () => {
    const root = project('verify');
    for (const line of ['', '- adversary:', '- claim two — held']) {
        const out = check(root, handoff(root, line));
        assert.equal(out.code, 1, JSON.stringify(line));
        assert.match(out.text, /^gate-check\.js: the verify report has no `- adversary: \.\.\.` line/);
        assert.match(out.text, /what it returned/);
    }
});

test('one line saying none was dispatched, and why, is an answer', () => {
    const root = project('verify');
    assert.deepEqual(check(root, handoff(root, '- adversary: none dispatched — the evidence is the suite and docs-check only')), { text: 'gate ok', code: 0 });
});
```

2. Run `node --test tests/gate-check-review.test.js` and watch the first new case fail.
3. In `scripts/gate-check.js`, below `unreturned`, add:

```js
// verify-6 (user ruling 2026-11-06): no regex over "not dispatched". The
// report owes one `- adversary: ...` line saying which adversary went out and
// what it returned (or that none did, and why); a missing line blocks.
function adversaryLine(file) {
    let text;
    try { text = fs.readFileSync(file, 'utf8'); } catch (e) { return ''; }
    const m = ADVERSARY.exec(text);
    return m ? m[1].trim() : '';
}
```

4. In `scripts/gate-check.js`, in `main`, directly above `const pending = ...`, add:

```js
    if (mine.stage === 'verify' && !adversaryLine(files[0])) {
        return { text: 'gate-check.js: the verify report has no `- adversary: ...` line. Add one line naming the adversary you dispatched and what it returned'
            + ' (the claim it defeated → build, or "nothing"); if you dispatched none, say so and why on that line. Then run this again.' + warn, code: 1 };
    }
```

5. Run `node --test tests/gate-check-review.test.js tests/gate-check.test.js tests/gate-check-patrol.test.js tests/gate-problems.test.js`; all pass.
6. Commit `fix: gate-check refuses a verify report with no adversary line`.
7. Close the entry:

```
node F:/ymlab/fankeel-dist/scripts/todo.js done verify-6 --sha $(git rev-parse HEAD)
```

## Task 6: brain 沒交接就返回留一行紀錄（leave-1 下半）

**Files:**
- Modify: `hooks/agent-end.js` — SubagentStop 在 brain 沒交接時寫 `brainEnded`，SubagentStart 清除
- Read: `lib/registry.js` — `inflights(data)`、`stoppedOf(data)`、`update`
- Test: `tests/agent-end.test.js`

**Interfaces:**
- Consumes: `registry.inflights(mine) → [{stage, at, agentId, lap?, group?}]`；`handoffPath(...)`；`registry.stoppedOf(d)`
- Produces: session 紀錄的 `brainEnded = { at, agent, line }`，`line` 為 `brain returned with no hand-off — stage <stage>; last gate: <header> → <picked|unanswered|none>; stopped: <n>`；該 agent 再次 SubagentStart 時移除

**Dispatch:** implementer, sonnet — 兩個小函式與三個測試，程式碼已寫在計畫裡。

1. In `tests/agent-end.test.js`, append:

```js
const { handoffPath } = require('../lib/handoff.js');
const registry = require('../lib/registry.js');

function brainProject(mark) {
  const root = project(true);
  const file = path.join(root, '.fankeel', 'sessions', SESSION + '.json');
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  data.inflight = mark;
  fs.writeFileSync(file, JSON.stringify(data));
  return { root, data };
}

test('a stage agent stopping with no hand-off leaves one line; its restart takes it away', () => {
  const { root } = brainProject({ stage: 'build', at: Date.now() - 1000, agentId: 'b1' });
  fire(root, 'SubagentStop', 'b1');
  const got = registry.readSession(root, SESSION).brainEnded;
  assert.equal(got.agent, 'b1');
  assert.equal(got.line, 'brain returned with no hand-off — stage build; last gate: none; stopped: 0');
  fire(root, 'SubagentStart', 'b1');
  assert.equal('brainEnded' in registry.readSession(root, SESSION), false);
});

test('a hand-off written after the dispatch leaves no line', () => {
  const { root, data } = brainProject({ stage: 'build', at: Date.now() - 60000, agentId: 'b1' });
  const file = handoffPath(root, data, 'build');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, '# build
');
  fire(root, 'SubagentStop', 'b1');
  assert.equal('brainEnded' in registry.readSession(root, SESSION), false);
});

test('an agent with no in-flight mark (a reader) leaves no line', () => {
  const { root } = brainProject({ stage: 'build', at: Date.now() - 1000, agentId: 'b1' });
  fire(root, 'SubagentStop', 'r9');
  assert.equal('brainEnded' in registry.readSession(root, SESSION), false);
});
```

2. Run `node --test tests/agent-end.test.js` and watch the first new case fail.
3. In `hooks/agent-end.js`, add to the requires at the top:

```js
const fs = require('node:fs');
const { handoffPath, withCheckout } = require('../lib/handoff.js');
```

4. In `hooks/agent-end.js`, above `function main(raw)`, add:

```js
// leave-1 (docs/90-agent/judgements/2026-11-05-slim-quality-away-stops-review.md):
// a stage agent that stops without writing its hand-off ended the task with no
// trace. The line is only for an agent the session marked in flight at its
// current stage, whose hand-off file is not newer than that mark.
function strandedLine(root, mine, agentId) {
    const mark = registry.inflights(mine).find((m) => m && m.stage === mine.stage && m.agentId === agentId);
    if (!mark) return null;
    const lap = Number.isInteger(mark.lap) && mark.lap > 0 ? mark.lap : undefined;
    const group = mine.stage === 'build' && Number.isInteger(mark.group) ? mark.group : undefined;
    const file = handoffPath(root, mine, mine.stage, lap, group);
    if (!file) return null;
    try {
        if (fs.statSync(file).mtimeMs > (Number.isFinite(mark.at) ? mark.at : 0)) return null;
    } catch (e) { /* no hand-off written yet */ }
    const gates = Array.isArray(mine.gates) ? mine.gates : [];
    const last = gates[gates.length - 1];
    const gate = last ? (last.header || last.question || '?') + ' → ' + (last.picked == null ? 'unanswered' : last.picked) : 'none';
    return 'brain returned with no hand-off — stage ' + mine.stage + '; last gate: ' + gate + '; stopped: ' + registry.stoppedOf(mine).length;
}
```

5. In `hooks/agent-end.js`, in `main`, replace the `try { ... } catch` block with:

```js
    try {
        if (payload.hook_event_name === 'SubagentStop') {
            markEnded(root, payload.session_id, payload.agent_id, Date.now());
            const line = strandedLine(root, withCheckout(root, mine, registry.launchRoot(payload)) || mine, payload.agent_id);
            if (line) registry.update(root, payload.session_id, (d) => { d.brainEnded = { at: Date.now(), agent: payload.agent_id, line }; return true; });
        } else if (payload.hook_event_name === 'SubagentStart') {
            clearEnded(root, payload.session_id, payload.agent_id);
            registry.update(root, payload.session_id, (d) => {
                if (!d.brainEnded || d.brainEnded.agent !== payload.agent_id) return false;
                delete d.brainEnded;
                return true;
            });
        }
    } catch (e) {
        process.stderr.write('fankeel agent-end: ' + e.message + '
');
    }
```

6. Run `node --test tests/agent-end.test.js tests/leave.test.js`; all pass.
7. Commit `feat: a stage agent returning with no hand-off leaves a one-line record`.
8. Both halves of leave-1 are in (Task 3 and this one); close the entry:

```
node F:/ymlab/fankeel-dist/scripts/todo.js done leave-1 --sha $(git rev-parse HEAD)
```

## Coverage

| promise | task |
|---|---|
| gate-23 — lib/handoff.js:286-292 只回第一個錯 — do now | Task 1 |
| gate-24 — .claude-plugin/plugin.json:61 matcher 仍只有 Write — do now | Task 2 |
| leave-1 — hooks/leave.js:88-89 只寫 ended 與 reason — do now | Task 3 (leave.js 上半), Task 6 (agent-end.js 下半，關條目) |
| await-19 — scripts/await.js:169,194 仍有 lost 判定，近期 git log 無修正 — do now | Task 4 |
| verify-6 — SKILL.md 無每輪派 adversary 句，使用者 11-06 改判為報告需一行寫出 — do now（改 gate-check.js） | Task 5 |
