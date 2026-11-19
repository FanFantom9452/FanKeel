---
status: design-intent
task: task-20261119T094337
---

# design 畫面入口關卡 — A guard Implementation Plan

**Goal:** hooks/guard.js 對 `fankeel:fankeel-mockup` 派工多一道關：讀 design.md 最後一個 `## Situation` 的 `mockup:` 與 `direction:` 兩行，沒寫、`none`、草圖階段派完整圖、`phone no` 卻要手機框，一律拒絕。
**Architecture:** `lib/situation.js` 改成讀最後一個 `## Situation`，新增純函式 `entryLines`（解析兩行，形狀照 index `## 共用介面`）與 `entryProblem`（回拒絕訊息或 `null`）；`hooks/guard.js` `mockupSituationReason` 在 `situationProblem` 通過後再呼叫 `entryProblem`。guard 只看字，不驗「真的問過」（spec §10）。
**Tech Stack:** Node ≥22.13, CommonJS, `node:test`, no dependencies.
**Spec:** [2026-11-19-design-entry-gate-design.md](2026-11-19-design-entry-gate-design.md)
**Planned at:** e2d4bfa37

## Global Constraints

From `node scripts/map.js` (map at HEAD e2d4bfa37), `CONTRIBUTING.md` (the repo has no `CLAUDE.md`; `CONTRIBUTING.md:8` says so), `package.json` and the tests:

- Node `>=22.13` (`package.json:8`); no `dependencies` block exists and none may be added (`CONTRIBUTING.md:41`: "no new dependency, no new file under `hooks/`").
- `lib/*.js` are pure functions, tested directly; nothing in `lib/` reaches into `scripts/` or `hooks/` (`CONTRIBUTING.md:20`). `entryLines`/`entryProblem` take text, never a path.
- Every hook exits `0` on every path, including its own errors (`CONTRIBUTING.md:22`); `hooks/guard.js:443` keeps the `require('../lib/situation.js')` inside a `try` so a missing module lets the dispatch through.
- Every exported name needs an importer, and a new test file has to be `git add`ed before `tests/source.test.js` sees it (`CONTRIBUTING.md:24`).
- Tests: `node --test tests/<file>.test.js`; the suite is `npm test` (`package.json:11`). Files open with `'use strict';`, 4-space indent, `require('node:test')` / `require('node:assert/strict')`, temp dirs through `tests/tmp.js`.
- Every refusal reason starts `fankeel: ` and names `fankeel-mockup` (`tests/guard-situation.test.js:51`); refusals deny, never rewrite the input (`hooks/guard.js:356`); `Agent` and `Task` are both checked (`hooks/guard.js:351`).
- The exported name `situationProblem` stays — `skills/fankeel-design/SKILL.md:55` and `tests/situation.test.js:79` name it.
- Line formats are exactly the index's `## 共用介面` rows: `mockup: <none|one|sketches 4 <layout|detail>> · phone <no|<寬度數字>> — 使用者：「<原話>」`, `direction: <字母> <名字>[，加 <字母> 的<哪一塊>] — 使用者：「…」（<草圖檔名>）`, sketch prompt first line `direction sketch: <字母> <名字> — <繞著什麼組織>`, phone phrase `also draw a phone frame` (case-insensitive, `agents/fankeel-mockup.md:121`).
- Out of scope (spec §10): `lib/stages.js` rule rows, verifying that the gate was really asked.
- Commit subjects use the repo's prefix style (`feat:`, `fix:`, `docs:`, `chore:` — `git log`).

## Risks

- Moving `situationLines` from the first to the last `## Situation` changes `situationProblem` and `situationQuestions` for every caller — Task 1 — first run `grep -rn "situationProblem\|situationQuestions" lib hooks scripts agents skills`; at e2d4bfa37 the only code caller is `hooks/guard.js:453`, and `situationQuestions` has no caller outside `tests/situation.test.js`.
- Every in-flight task whose design.md has a confirmed Situation but no `mockup:` line will have its next mockup refused, including tune-stage redraws — Task 2 — this is §5's intent; the refusal itself prints the three gate-A headers and the line to write, which Task 2's test asserts.
- The middle dot in `mockup: … · phone …` is U+00B7; a session may type U+30FB `・` — Task 1 — the regex accepts both, and the test feeds both.
- `tests/guard-situation.test.js:56` asserts a confirmed Situation alone lets the mockup go; after Task 2 that is false — Task 2 — the test is rewritten in the same task, not left red.

## Task 1: `lib/situation.js` reads the last Situation and parses `mockup:` / `direction:`

**Files:**
- Modify: `lib/situation.js` — `situationLines` takes the last `## Situation`; add `entryLines`, `entryProblem`; export both.
- Test: `tests/situation.test.js`

**Interfaces:**
- Consumes: none
- Produces: `entryLines(text) → { mockup: { kind: 'none'|'one'|'sketches', count: number|null, grain: 'layout'|'detail'|null, phone: 'no'|number } | null, direction: string | null }` (index `## 共用介面` row); `entryProblem(designText, prompt) → string | null` — a reason starting `fankeel: `, or `null` when the dispatch may go.

**Dispatch:** implementer, opus, high — the floor `dispatchFor` resolves for this architectural task; the plan carries the code.

1. Write the failing tests. In `tests/situation.test.js`, change the require on line 12 to:

```js
const { situationProblem, situationQuestions, entryLines, entryProblem } = require('../lib/situation.js');
```

   and, in `tests/situation.test.js` after the `situationQuestions lists the Q<n> lines in order` test (line 71), add:

```js
// design §2 and §5 (task-20261119T094337): the entry gate's two lines sit in
// the last `## Situation`, after `confirmed:`; entryLines reads them and
// entryProblem is what hooks/guard.js refuses a mockup with.
const ENTRY = (lines) => CONFIRMED.replace('confirmed: 首頁依急迫程度回答三題', ['confirmed: 首頁依急迫程度回答三題'].concat(lines).join('\n'));

test('entryLines reads the mockup: line in each of its kinds', () => {
    assert.deepEqual(entryLines(ENTRY(['mockup: one · phone no — 使用者：「直接畫一張」'])).mockup,
        { kind: 'one', count: null, grain: null, phone: 'no' });
    assert.deepEqual(entryLines(ENTRY(['mockup: sketches 4 layout · phone 412 — 使用者：「先看四個方向」 離開中，照建議'])).mockup,
        { kind: 'sketches', count: 4, grain: 'layout', phone: 412 });
    assert.deepEqual(entryLines(ENTRY(['mockup: sketches 4 detail ・ phone no — 使用者：「多一個主要操作畫面」'])).mockup,
        { kind: 'sketches', count: 4, grain: 'detail', phone: 'no' });
    assert.deepEqual(entryLines(ENTRY(['mockup: none · phone no — 使用者：「這次不畫」'])).mockup,
        { kind: 'none', count: null, grain: null, phone: 'no' });
    assert.deepEqual(entryLines(ENTRY(['mockup: none — 使用者：「這次不畫」'])).mockup,
        { kind: 'none', count: null, grain: null, phone: 'no' });
});

test('no mockup: line, a malformed one, or one outside the Situation reads as null', () => {
    assert.deepEqual(entryLines(CONFIRMED), { mockup: null, direction: null });
    assert.equal(entryLines(ENTRY(['mockup: one — 使用者：「直接畫一張」'])).mockup, null);
    assert.equal(entryLines(ENTRY(['mockup: sketches layout · phone no'])).mockup, null);
    assert.equal(entryLines(ENTRY(['mockup: maybe · phone no'])).mockup, null);
    assert.equal(entryLines(CONFIRMED + '\nmockup: one · phone no\n').mockup, null);
    assert.deepEqual(entryLines(''), { mockup: null, direction: null });
    assert.deepEqual(entryLines(undefined), { mockup: null, direction: null });
});

test('entryLines reads the direction: line after mockup:, and the last of each wins', () => {
    const text = ENTRY([
        'mockup: sketches 4 layout · phone no — 使用者：「先看四個方向」',
        'direction: B 待辦清單，加 D 的頂欄 — 使用者：「B 加 D 的頂欄」（sketch-b.html）',
    ]);
    assert.equal(entryLines(text).direction, 'B 待辦清單，加 D 的頂欄 — 使用者：「B 加 D 的頂欄」（sketch-b.html）');
    assert.equal(entryLines(ENTRY(['direction:   '])).direction, null);
    const twice = ENTRY(['mockup: one · phone no', 'mockup: sketches 4 layout · phone no']);
    assert.equal(entryLines(twice).mockup.kind, 'sketches');
});

test('with two ## Situation sections, the last one is read', () => {
    const first = ENTRY(['mockup: one · phone no — 使用者：「直接畫一張」']);
    const second = first + '\n\n## Situation\n\n誰：同一位 PM，重新確認。\nQ1. 現在卡在哪？\nconfirmed: 重新確認\nmockup: sketches 4 layout · phone no — 使用者：「先看四個方向」\n';
    assert.equal(entryLines(second).mockup.kind, 'sketches');
    assert.deepEqual(situationQuestions(second), ['Q1. 現在卡在哪？']);
    assert.match(situationProblem(first + '\n\n## Situation\n\n誰：同一位 PM。\n'), /no `confirmed:` line/);
});

test('entryProblem: no line asks gate A, none refuses, sketches wait for direction:, phone no refuses a phone frame', () => {
    const missing = entryProblem(CONFIRMED, 'draw the now page');
    assert.match(missing, /^fankeel: /);
    for (const s of ['`畫面草圖`', '`手機版`', '`草圖粗細`', '`mockup: <none|one|sketches 4 <layout|detail>> · phone <no|<width>>']) {
        assert.ok(missing.includes(s), s);
    }
    assert.match(entryProblem(ENTRY(['mockup: none · phone no']), 'draw'), /`mockup: none`/);
    const sketches = ENTRY(['mockup: sketches 4 layout · phone no']);
    assert.match(entryProblem(sketches, 'draw the full page'), /`direction sketch:/);
    assert.equal(entryProblem(sketches, '  direction sketch: A 時間軸 — 繞著時刻組織\n## Situation …'), null);
    const picked = ENTRY(['mockup: sketches 4 layout · phone no', 'direction: A 時間軸 — 使用者：「A」（sketch-a.html）']);
    assert.equal(entryProblem(picked, 'draw the full page'), null);
    const desktop = ENTRY(['mockup: one · phone no']);
    assert.match(entryProblem(desktop, 'Draw it. Also Draw A Phone Frame at 390.'), /`phone no`/);
    assert.equal(entryProblem(desktop, 'draw it'), null);
    assert.equal(entryProblem(desktop, undefined), null);
    assert.equal(entryProblem(ENTRY(['mockup: one · phone 390']), 'Draw it. Also draw a phone frame at 390.'), null);
});
```

2. Run it and watch it fail:

```
node --test tests/situation.test.js
```

   Expected: the five new tests fail with `entryLines is not a function` / `entryProblem is not a function`; the older tests pass.

3. Write the implementation. In `lib/situation.js`, replace `situationLines` (lines 15-22) with:

```js
// design §2 (task-20261119T094337): the LAST `## Situation` is the one in
// force — after gate B's 都不對 the session confirms the situation again under
// a new heading, and the entry-gate lines under it are the current answer.
function situationLines(designText) {
    const lines = String(designText || '').split(/\r?\n/);
    let at = -1;
    lines.forEach((l, i) => { if (HEADING.test(l.trim())) at = i; });
    if (at === -1) return null;
    const rest = lines.slice(at + 1);
    const end = rest.findIndex((l) => END.test(l.trim()));
    return end === -1 ? rest : rest.slice(0, end);
}
```

   In `lib/situation.js`, below `situationQuestions` (after line 34), add:

```js
// design §2 and §5 (task-20261119T094337): gate A's answer is one line,
// `mockup: <none|one|sketches 4 <layout|detail>> · phone <no|<width>> — 使用者：「…」`,
// and gate B's is `direction: …`, both in the last `## Situation`. The middle
// dot is U+00B7; U+30FB is accepted as the same mark. `none` may omit the phone.
const MOCKUP = /^mockup:\s*(none|one|sketches\s+(\d+)\s+(layout|detail))(?:\s*[·・]\s*phone\s+(no|\d+)(?![A-Za-z0-9]))?/;
const SKETCH = /^direction sketch:/;
const PHONE_FRAME = /also draw a phone frame/i;
const GATE_A = ' Before the mockup, ask gate A — one AskUserQuestion, three questions, the recommended option first:'
    + ' header `畫面草圖` (先看四個方向 / 直接畫一張 / 這次不畫), header `手機版` (只畫桌面 / 加畫手機版),'
    + ' header `草圖粗細` (只看排版 / 多一個主要操作畫面). Write the answer on the line after `confirmed:` in the last `## Situation`:'
    + ' `mockup: <none|one|sketches 4 <layout|detail>> · phone <no|<width>> — 使用者：「<the option or their words>」`. Then dispatch.';

function mockupOf(line) {
    const m = MOCKUP.exec(line);
    if (!m) return null;
    const kind = m[1].startsWith('sketches') ? 'sketches' : m[1];
    if (!m[4] && kind !== 'none') return null;
    return {
        kind,
        count: kind === 'sketches' ? Number(m[2]) : null,
        grain: kind === 'sketches' ? m[3] : null,
        phone: !m[4] || m[4] === 'no' ? 'no' : Number(m[4]),
    };
}

function entryLines(designText) {
    const lines = (situationLines(designText) || []).map((l) => l.trim());
    const mockup = lines.filter((l) => l.startsWith('mockup:')).pop();
    const direction = lines.filter((l) => l.startsWith('direction:')).pop();
    const said = direction ? direction.slice('direction:'.length).trim() : '';
    return { mockup: mockup ? mockupOf(mockup) : null, direction: said || null };
}

function entryProblem(designText, prompt) {
    const { mockup, direction } = entryLines(designText);
    const text = String(prompt || '');
    const first = text.trimStart().split(/\r?\n/)[0].trim();
    if (!mockup) {
        return 'fankeel: design.md\'s last `## Situation` has no well-formed `mockup:` line, so the user has not said whether to draw, how much, or for a phone.' + GATE_A;
    }
    if (mockup.kind === 'none') {
        return 'fankeel: design.md says `mockup: none` — the user chose 這次不畫, so no mockup is dispatched. Write the approach in words; if the user changes their mind, ask `畫面草圖` again and rewrite the line.';
    }
    if (mockup.kind === 'sketches' && !SKETCH.test(first) && !direction) {
        return 'fankeel: design.md says `mockup: sketches ' + mockup.count + ' ' + mockup.grain + '` and has no `direction:` line yet.'
            + ' Dispatch each sketch with a prompt whose first line is `direction sketch: <letter> <name> — <what it is organised around>`;'
            + ' the full mockup waits for gate B (header `挑方向`) and its line `direction: <letter> <name> — 使用者：「…」（<sketch file>）`.';
    }
    if (mockup.phone === 'no' && PHONE_FRAME.test(text)) {
        return 'fankeel: design.md says `phone no` — the user chose 只畫桌面 — and this prompt asks to "also draw a phone frame". Take that sentence out, or ask `手機版` again and rewrite the `mockup:` line.';
    }
    return null;
}
```

   In `lib/situation.js`, replace the export (line 36) with:

```js
module.exports = { situationProblem, situationQuestions, entryLines, entryProblem };
```

4. Run it and watch it pass:

```
node --test tests/situation.test.js
```

   Expected: every test passes, the eight older ones unchanged.

5. Commit: `feat: situation.js reads the last Situation and the entry-gate lines`.

## Task 2: guard refuses a mockup past the entry gate

**Files:**
- Modify: `hooks/guard.js:439-458` — `mockupSituationReason` calls `entryProblem` once `situationProblem` passes.
- Read: `lib/situation.js` — `situationProblem(text)`, `entryProblem(designText, prompt)` from Task 1.
- Read: `tests/tmp.js` — the temp-dir helper the hook tests use.
- Test: `tests/guard-situation.test.js`
- Test: `tests/guard-entry-lines.test.js`

**Interfaces:**
- Consumes: `entryProblem(designText, prompt) → string | null` and `situationProblem(designText) → string | null` from Task 1.
- Produces: none — the hook's deny output (`permissionDecision: 'deny'`, reason starting `fankeel: no fankeel-mockup`).

**Dispatch:** implementer, opus, high — the floor `dispatchFor` resolves for this architectural task; the plan carries the code.

1. Write the failing tests. In `tests/guard-situation.test.js`, replace line 45 (`const CONFIRMED = …`) with:

```js
const CONFIRMED = '# design\n\n## Situation\n\n誰：PM，任務之間抽空看 30 秒。\n首頁要回答：有沒有事卡在我身上。\nconfirmed: 有沒有事卡在我身上\nmockup: one · phone no — 使用者：「直接畫一張」\n\n## Use\n';
const NO_ENTRY = CONFIRMED.replace('mockup: one · phone no — 使用者：「直接畫一張」\n', '');
```

   and, in `tests/guard-situation.test.js`, replace the test at lines 56-58 with:

```js
test('a confirmed ## Situation with its mockup: line lets the mockup go', () => {
    assert.equal(dispatch(project(CONFIRMED), MOCKUP), null);
});

test('a confirmed ## Situation with no mockup: line is refused, and the refusal names gate A', () => {
    const h = dispatch(project(NO_ENTRY), MOCKUP);
    assert.equal(h.permissionDecision, 'deny');
    assert.match(h.permissionDecisionReason, /^fankeel: no fankeel-mockup/);
    assert.match(h.permissionDecisionReason, /`mockup:/);
});
```

   Create `tests/guard-entry-lines.test.js`:

```js
'use strict';

// design §5 and Success criteria 1 (task-20261119T094337): past a confirmed
// `## Situation`, hooks/guard.js reads the entry gate's `mockup:` and
// `direction:` lines from the LAST Situation (lib/situation.js entryProblem)
// before it lets a fankeel:fankeel-mockup dispatch go.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'guard.js');
const SID = 'aaaaaaaa-0000-4000-8000-0000000000f7';
const STARTED = '2026-11-19T09:43:37.000Z';
const MOCKUP = 'fankeel:fankeel-mockup';

function project(design) {
    const root = tmp('fankeel-guard-entry-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify({
        task: 'x', claims: [], stage: 'design', active: true, started: STARTED, updated: STARTED,
    }));
    const dir = path.join(root, '.fankeel', 'build', 'task-20261119T094337');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'design.md'), design);
    return root;
}

function dispatch(design, prompt) {
    const root = project(design);
    const out = execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify({
            session_id: SID, cwd: root, tool_name: 'Agent',
            tool_input: { subagent_type: MOCKUP, description: 'mockup', prompt },
        }),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-guard-entry-cfg-') }),
    });
    return out ? JSON.parse(out).hookSpecificOutput : null;
}

const situation = (lines) => ['## Situation', '', '誰：PM，任務之間抽空看 30 秒。', 'Q1. 有沒有事卡在我身上？', 'confirmed: 對，照這樣'].concat(lines).join('\n');
const design = (...sections) => ['# design', ''].concat(sections.map((s) => s + '\n'), ['## Approach', '', '照情境做。']).join('\n');
const denied = (h, re) => {
    assert.ok(h && h.permissionDecision === 'deny', 'expected a deny');
    assert.match(h.permissionDecisionReason, /^fankeel: no fankeel-mockup/);
    if (re) assert.match(h.permissionDecisionReason, re);
};

test('a confirmed Situation with no mockup: line is refused, naming gate A and the line to write', () => {
    const h = dispatch(design(situation([])), 'draw the now page');
    denied(h, /`畫面草圖`/);
    assert.match(h.permissionDecisionReason, /`手機版`/);
    assert.match(h.permissionDecisionReason, /`草圖粗細`/);
    assert.match(h.permissionDecisionReason, /`mockup: <none\|one\|sketches 4/);
});

test('mockup: one · phone no lets a plain prompt go', () => {
    assert.equal(dispatch(design(situation(['mockup: one · phone no — 使用者：「直接畫一張」'])), 'draw the now page'), null);
});

test('mockup: none refuses every mockup', () => {
    denied(dispatch(design(situation(['mockup: none · phone no — 使用者：「這次不畫」'])), 'draw the now page'), /`mockup: none`/);
    denied(dispatch(design(situation(['mockup: none · phone no'])), 'direction sketch: A 時間軸 — 繞著時刻組織'));
});

test('mockup: sketches refuses a plain prompt until direction:, and lets a direction sketch: prompt go', () => {
    const sketches = situation(['mockup: sketches 4 layout · phone no — 使用者：「先看四個方向」']);
    denied(dispatch(design(sketches), 'draw the now page'), /`direction sketch:/);
    assert.equal(dispatch(design(sketches), 'direction sketch: A 時間軸 — 繞著時刻組織\nQ1. 有沒有事卡在我身上？'), null);
    const picked = situation(['mockup: sketches 4 layout · phone no — 使用者：「先看四個方向」', 'direction: A 時間軸 — 使用者：「A」（sketch-a.html）']);
    assert.equal(dispatch(design(picked), 'draw the now page from sketch-a.html'), null);
});

test('phone no refuses a prompt that asks to also draw a phone frame; a phone width lets it go', () => {
    denied(dispatch(design(situation(['mockup: one · phone no'])), 'Draw the now page. Also draw a phone frame at 390.'), /`phone no`/);
    assert.equal(dispatch(design(situation(['mockup: one · phone 390'])), 'Draw the now page. Also draw a phone frame at 390.'), null);
});

test('with two ## Situation sections the last one is read', () => {
    const old = situation(['mockup: one · phone no — 使用者：「直接畫一張」']);
    const now = situation(['mockup: none · phone no — 使用者：「這次不畫」']);
    denied(dispatch(design(old, now), 'draw the now page'), /`mockup: none`/);
    assert.equal(dispatch(design(now, old), 'draw the now page'), null);
    denied(dispatch(design(old, '## Situation\n\n誰：重新確認中。'), 'draw the now page'), /situation/i);
});

test('the Task tool name is checked the same way', () => {
    const root = project(design(situation(['mockup: none · phone no'])));
    const out = execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify({ session_id: SID, cwd: root, tool_name: 'Task', tool_input: { subagent_type: MOCKUP, prompt: 'draw' } }),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-guard-entry-cfg-') }),
    });
    assert.equal(JSON.parse(out).hookSpecificOutput.permissionDecision, 'deny');
});
```

2. Run them and watch them fail:

```
node --test tests/guard-situation.test.js tests/guard-entry-lines.test.js
```

   Expected: the gate-A refusal, `mockup: none`, sketches, phone-frame and two-Situation cases return `null` (no deny) today; the pass-through cases already pass.

3. Write the implementation. In `hooks/guard.js`, replace the comment and `mockupSituationReason` (lines 439-458) with:

```js
// Design §6 (task-20261118T051205): a fankeel:fankeel-mockup is dispatched only once
// this task's design.md has a `## Situation` with its `confirmed:` line, as
// hooks/gate.js holds a stage gate to its report. Design §5 (task-20261119T094337):
// then the entry gate's `mockup:` / `direction:` lines in the last Situation
// decide it — lib/situation.js entryProblem. A design.md that cannot be read is
// one with no section. The module is required here, not at the top, so a
// missing one lets the dispatch through.
function mockupSituationReason(root, mine, payload) {
    let file = null;
    let text = '';
    try {
        file = handoffPath(root, withCheckout(root, mine, registry.launchRoot(payload)), 'design');
        text = file ? fs.readFileSync(file, 'utf8') : '';
    } catch (e) { text = ''; }
    const where = file || 'design.md';
    let problem = null;
    try {
        const situation = require('../lib/situation.js');
        problem = situation.situationProblem(text);
        if (problem) {
            return 'fankeel: no fankeel-mockup before the situation is confirmed in ' + where + '. '
                + problem.replace(/^fankeel: /, '');
        }
        problem = situation.entryProblem(text, (payload.tool_input || {}).prompt);
    } catch (e) { return null; }
    if (!problem) return null;
    return 'fankeel: no fankeel-mockup past the entry gate in ' + where + '. '
        + problem.replace(/^fankeel: /, '');
}
```

4. Run them and watch them pass:

```
node --test tests/guard-situation.test.js tests/guard-entry-lines.test.js tests/situation.test.js
```

   Expected: all pass.

5. `git add tests/guard-entry-lines.test.js` (so `tests/source.test.js` sees it), then commit: `feat: guard refuses a mockup past the entry gate`.

## Coverage

| promise | task |
|---|---|
| 寫在 `## Situation` 的 `confirmed:` 下一行：`mockup: <none\|one\|sketches 4 <layout\|detail>> · phone <no\|寬度> — 使用者：「<選的選項或原話>」`。 | Task 1 (`entryLines` parses it; the refusal prints it) |
| 選發散、挑完方向後再一行：`direction: <字母> <名字>[，加 <字母> 的<哪一塊>] — 使用者：「…」（<草圖檔名>）`。 | Task 1 (`entryLines(...).direction`), Task 2 (a sketches design with `direction:` lets the full mockup go) |
| 寬度取 render.json 裡最窄且不超過 480 的頁，沒有就 390。 | Task 1 accepts any `phone <number>`; choosing the number is the session's, from `mobileDeclared` (group B) per the skill (group D) |
| 讀的是 design.md 最後一個 `## Situation`（現在 `situationLines` 讀第一個）。 | Task 1 |
| 情境已確認、沒有 `mockup:` 一行：拒絕任何 `fankeel:fankeel-mockup`，訊息寫出關卡 A 三題與要寫的那一行。 | Task 1 (message), Task 2 (hook) |
| `mockup: none`：拒絕任何 mockup 派工。 | Task 1, Task 2 |
| `mockup: sketches …`、prompt 不以 `direction sketch:` 開頭、又沒有 `direction:`：拒絕。 | Task 1, Task 2 |
| `phone no`、prompt 寫了 `also draw a phone frame`：拒絕。 | Task 1, Task 2 |
| 兩行都從最後一個 `## Situation` 讀。 | Task 1, Task 2 |
| 測試（今天會失敗）：情境已確認、沒有 `mockup:` 的 design.md，派 `fankeel:fankeel-mockup` 被拒；`mockup: one · phone no` 放行；`mockup: none` 被拒；`mockup: sketches 4 layout` 加一般 prompt、沒有 `direction:` 被拒，`direction sketch:` prompt 放行；`phone no` 加 `also draw a phone frame` 被拒；design.md 有兩個 `## Situation` 時讀最後一個。 | Task 2 (`tests/guard-entry-lines.test.js`), Task 1 (unit) |
| guard 不驗「真的問過」（`mockup:` 由 AI 寫）；留給成功判準 4 決定要不要改由 hook 記錄。 | Task 1, Task 2 — honoured: `entryProblem` reads only the text of the two lines |
| 不改 `lib/stages.js` 的規則列（區塊約 2636/2640）。 | Task 1, Task 2 — honoured: neither touches `lib/stages.js` (Global Constraints) |
