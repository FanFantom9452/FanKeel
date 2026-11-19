---
status: design-intent
task: task-20261119T071043
---

# 派工量測 B gates Implementation Plan

**Goal:** 每筆 gate 紀錄多帶 `outcome`（go／back／stay／other／typed／null）與 `reason`，讓「退回＋理由」數得出來。
**Architecture:** `lib/gates.js` 新增並匯出 `outcomeOf(labels, descriptions, picked)`，`gatesFrom` 在組好 `labels`、`descriptions`、`picked` 之後把它的結果展開進同一筆紀錄。比對前用與 `lib/station.js:1013` `bareLabel` 同一條 regex 去掉結尾的 `(Recommended)`／`(建議)`；`lib/station.js` 不 require `lib/gates.js`，所以複製 regex 而不是跨檔引用。
**Tech Stack:** Node >=22.13（`package.json` `engines`），`node:test` + `node:assert/strict`，不加依賴。
**Spec:** [2026-11-19-dispatch-measures-design.md](2026-11-19-dispatch-measures-design.md)
**Planned at:** c6588d8

## Global Constraints

- `'use strict';` 開頭，四格縮排，單引號，CommonJS `require`／`module.exports`（`lib/gates.js:1`、`tests/leave.test.js:1-11` 的寫法）。
- 不加依賴：`package.json` 沒有 `dependencies`，`engines.node` 是 `>=22.13`。
- 既有上限照舊：`MAX_GATES = 60`、`PICK_LEN = 120`、`QUESTION_LEN = 200`、`DESCRIPTION_LEN = 200`（`lib/gates.js:21-24`）。`reason` 不另設上限：typed 時取已 clip 到 `PICK_LEN` 的 `picked`，back／stay 時取已 clip 到 `DESCRIPTION_LEN` 的 description。
- 沒回答的 gate 的 `picked` 仍是 `null`，不能變成 `''`（`lib/gates.js:66-71`、`tests/leave.test.js:395`）。
- 既有鍵的意思與順序不變；只加 `outcome`，條件成立時再加 `reason`（共用介面：`outcome: 'go'|'back'|'stay'|'other'|'typed'|null`；`reason?: string`）。
- 舊紀錄不遷移；`lib/station.js`、`lib/taskcard.js` 不改。
- 被派出的實作者只跑自己的測試檔：`node --test tests/gates-outcome.test.js tests/leave.test.js`；整套由派工的 session 在 commit 前跑 `node scripts/suite.js --fast`。
- commit 風格：`<type>(<scope>): <summary>`，如 `docs: task-20261119T071043 design conclusion`。

## Risks

- `tests/leave.test.js:301` 對整筆 `d.gates` 做 `deepEqual`，期望值沒有 `outcome`；加鍵後那筆會變紅（`picked: '進 design'` 等於 label、不是 Go/Back/Stay 開頭，所以會多出 `outcome: 'other'`）——Task 1——`tests/leave.test.js` 已列在 B 的 owns；Task 1 第 6 步在那一行的期望值補上 `outcome: 'other'`，第 7 步跑 `node --test tests/leave.test.js` 全綠。
- 多選題的 `picked` 是以 `, ` 串起來的多個 label，不等於任何單一 label，會判成 `typed`——Task 1——fankeel 的 stage gate 都是單選，接受；測試不涵蓋多選。
- `back`／`stay` 的被選選項 description 是空字串時，`reason` 不寫（不寫空字串）——Task 1——設計說「寫被選選項的 description」，空的 description 沒有理由可記，寫 `''` 只會讓 D 組的文件與分析多一種情形；`tests/gates-outcome.test.js` 有一筆固定這個行為。

## Task 1: `outcome` 與 `reason` 寫進每筆 gate

**Files:**
- Modify: `lib/gates.js` — 新增 `RECOMMENDED`、`bare`、`outcomeOf`，`gatesFrom` 的 `out.push` 展開 `outcomeOf` 的結果，`module.exports` 多匯出 `outcomeOf`
- Read: `lib/station.js` — `bareLabel`（:1013）的 regex，照抄、不 require
- Read: `lib/replay.js` — `answerOf`，測試傳它，與 `hooks/leave.js:156` 傳的一樣
- Test: `tests/gates-outcome.test.js`
- Test: `tests/leave.test.js` — :301 的整筆 `deepEqual` 期望值補 `outcome: 'other'`（見 Risks）

**Interfaces:**
- Consumes: none
- Produces: `outcomeOf(labels: string[], descriptions: string[], picked: string|null) → { outcome: 'go'|'back'|'stay'|'other'|'typed'|null, reason?: string }`；`gatesFrom(...)` 每筆多 `outcome`，條件成立時多 `reason`（共用介面 `gates[].outcome` / `gates[].reason`，D 組讀）

**Dispatch:** implementer, opus, high — architectural floor (dispatchFor)

1. Write the failing test. Create `tests/gates-outcome.test.js` with:

In `tests/gates-outcome.test.js`, the whole file:

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const gates = require('../lib/gates.js');
const replay = require('../lib/replay.js');

// One AskUserQuestion with the stage-gate options, answered with `answer`;
// `undefined` leaves the answers object empty, the way an unanswered gate
// arrives. `replay.answerOf` is what `hooks/leave.js:156` passes.
const OPTIONS = [
    { label: 'Go to Design (Recommended)', description: 'the survey answered it' },
    { label: 'Back to Survey', description: 'two callers were never read' },
    { label: 'Stay in Survey', description: 'one more reader' },
    { label: 'Wrap up here', description: 'stop at survey' },
    { label: 'Pause', description: 'hand over' },
];

function asked(answer, options) {
    return [
        {
            type: 'assistant', timestamp: '2026-11-19T00:00:00.000Z',
            message: { content: [{
                type: 'tool_use', id: 'a1', name: 'AskUserQuestion',
                input: { questions: [{ question: 'Which way?', header: 'Survey→Design', options: options || OPTIONS }] },
            }] },
        },
        {
            type: 'user', timestamp: '2026-11-19T00:00:01.000Z',
            message: { content: [{ type: 'tool_result', tool_use_id: 'a1' }] },
            toolUseResult: { answers: answer === undefined ? {} : { 'Which way?': answer } },
        },
    ];
}

const gate = (answer, options) => gates.gatesFrom(asked(answer, options), [], replay.answerOf)[0];

test('Go to … with its (Recommended) suffix is go, and carries no reason', () => {
    const g = gate('Go to Design (Recommended)');
    assert.equal(g.outcome, 'go');
    assert.equal('reason' in g, false);
});

test('a picked label without the (Recommended) its option carries is still go, not typed', () => {
    assert.equal(gate('Go to Design').outcome, 'go');
});

test('Wrap up … is go', () => {
    assert.equal(gate('Wrap up here').outcome, 'go');
});

test('Back to … is back, and its reason is that option\'s description', () => {
    const g = gate('Back to Survey');
    assert.equal(g.outcome, 'back');
    assert.equal(g.reason, 'two callers were never read');
});

test('Stay in … is stay, and its reason is that option\'s description', () => {
    const g = gate('Stay in Survey');
    assert.equal(g.outcome, 'stay');
    assert.equal(g.reason, 'one more reader');
});

test('any other listed option is other, with no reason', () => {
    const g = gate('Pause');
    assert.equal(g.outcome, 'other');
    assert.equal('reason' in g, false);
});

test('an answer matching no label is typed, and its reason is the typed text', () => {
    const g = gate('read the two callers first, then come back');
    assert.equal(g.outcome, 'typed');
    assert.equal(g.reason, 'read the two callers first, then come back');
});

test('an unanswered gate has outcome null, no reason, and picked stays null', () => {
    const g = gate(undefined);
    assert.equal(g.outcome, null);
    assert.equal(g.picked, null);
    assert.equal('reason' in g, false);
});

test('back with an empty description writes no reason rather than an empty one', () => {
    const g = gate('Back to Survey', [{ label: 'Go to Design' }, { label: 'Back to Survey' }]);
    assert.equal(g.outcome, 'back');
    assert.equal('reason' in g, false);
});

test('the whole row keeps every old key in order and adds outcome after picked', () => {
    assert.deepEqual(Object.keys(gate('Back to Survey')),
        ['at', 'stage', 'header', 'question', 'labels', 'descriptions', 'picked', 'outcome', 'reason']);
});

// design §成功條件 檢查產出: back rows equal the rows whose picked starts with `Back to`.
test('the back count equals the count of picked values that begin Back to', () => {
    const rows = ['Go to Design (Recommended)', 'Back to Survey', 'Stay in Survey', 'Back to Survey', 'Pause', 'typed', undefined]
        .map((a) => gate(a));
    assert.equal(rows.filter((g) => g.outcome === 'back').length,
        rows.filter((g) => typeof g.picked === 'string' && g.picked.startsWith('Back to')).length);
});

test('outcomeOf is exported and answers on its own', () => {
    assert.deepEqual(gates.outcomeOf(['Go to Plan', 'Back to Design'], ['', 'why'], 'Back to Design'), { outcome: 'back', reason: 'why' });
    assert.deepEqual(gates.outcomeOf(['Go to Plan'], [''], null), { outcome: null });
    assert.deepEqual(gates.outcomeOf(['Go to Plan（建議）'], [''], 'Go to Plan'), { outcome: 'go' });
});
```

2. Run it and watch it fail:

```
node --test tests/gates-outcome.test.js
```

Expected: every case fails — `outcome` is `undefined` on every row and `gates.outcomeOf` is not a function.

3. Write the implementation. In `lib/gates.js`, after the line `const DESCRIPTION_LEN = 200;`, add:

In `lib/gates.js`, after `DESCRIPTION_LEN`:

```js
// design 2026-11-19 dispatch-measures §2: a gate row says how it went. The
// option's own `(Recommended)` suffix is dropped on both sides before the
// labels are compared — the same regex as `bareLabel` in `lib/station.js`,
// copied rather than required because `lib/station.js` never requires this
// file and this file should not start requiring that one.
const RECOMMENDED = /\s*[(（]\s*(?:Recommended|建議)\s*[)）]\s*$/i;
const bare = (l) => (typeof l === 'string' ? l.replace(RECOMMENDED, '') : l);

// `{ outcome }`, plus `reason` where there is one: `typed` (no label matches)
// keeps what was typed; `back` and `stay` keep the picked option's
// description, already clipped at `DESCRIPTION_LEN`, and an empty one is left
// off rather than written as ''. An unanswered gate is `outcome: null`.
function outcomeOf(labels, descriptions, picked) {
    if (picked === null || picked === undefined) return { outcome: null };
    const list = Array.isArray(labels) ? labels : [];
    const want = bare(picked);
    const i = list.findIndex((l) => bare(l) === want);
    if (i < 0) return { outcome: 'typed', reason: picked };
    let outcome = 'other';
    if (/^(?:Go to|Wrap up)\b/.test(want)) outcome = 'go';
    else if (/^Back to\b/.test(want)) outcome = 'back';
    else if (/^Stay in\b/.test(want)) outcome = 'stay';
    if (outcome !== 'back' && outcome !== 'stay') return { outcome };
    const d = Array.isArray(descriptions) ? descriptions[i] : '';
    return typeof d === 'string' && d !== '' ? { outcome, reason: d } : { outcome };
}
```

4. In `lib/gates.js`, replace the `out.push({ ... });` inside `gatesFrom` (the block that today runs from `out.push({` through `picked: answer === null ? null : clip(answer, PICK_LEN),` and `});`) with:

In `lib/gates.js`, inside `gatesFrom`, replacing that `out.push`:

```js
                const options = Array.isArray(q.options) ? q.options : [];
                const labels = options.map((o) => clip(o && o.label, PICK_LEN));
                const descriptions = options.map((o) => clip(o && o.description, DESCRIPTION_LEN));
                const picked = answer === null ? null : clip(answer, PICK_LEN);
                out.push({
                    at: ask.at,
                    stage: stageWhen(moves, ask.at),
                    header: typeof q.header === 'string' ? q.header : '',
                    question: typeof q.question === 'string' ? clip(stripPlain(q.question), QUESTION_LEN) : '',
                    labels,
                    descriptions,
                    picked,
                    ...outcomeOf(labels, descriptions, picked),
                });
```

5. In `lib/gates.js`, change the last line to export `outcomeOf`:

In `lib/gates.js`, the `module.exports` line:

```js
module.exports = { MAX_GATES, stageWhen, outcomeOf, gatesFrom };
```

Also update the comment above `gatesFrom` from `{ at, stage, header, labels, picked }` to `{ at, stage, header, question, labels, descriptions, picked, outcome, reason? }`.

6. Update the existing gates row expectation. In `tests/leave.test.js:301`, append `outcome: 'other'` after `picked: '進 design'` (`進 design` is a listed label that starts with none of Go to/Wrap up, Back to, Stay in, and `other` writes no `reason`):

In `tests/leave.test.js`, line 301, replacing that `assert.deepEqual`:

```js
    assert.deepEqual(d.gates, [{ at: askedAt, stage: 'design', header: 'survey', question: 'Which way?', labels: ['進 design', '留在 survey'], descriptions: ['', ''], picked: '進 design', outcome: 'other' }]);
```

7. Run it and watch it pass:

```
node --test tests/gates-outcome.test.js
node --test tests/leave.test.js tests/plain-stem.test.js
```

Expected: every case in all three files passes, including the `leave writes gates from the transcript's AskUserQuestion calls…` case at `tests/leave.test.js:294`.

8. Commit:

```
git add lib/gates.js tests/gates-outcome.test.js tests/leave.test.js
git commit -m "feat(gates): outcome and reason on every gate row"
```

## Coverage

| promise | task |
|---|---|
| `lib/gates.js` 的 `gatesFrom` 在每筆 gate 加 `outcome`，取值如下： | Task 1 |
| 比對 label 前，先去掉結尾的 ` (Recommended)`。 | Task 1 |
| 每筆也加 `reason`： | Task 1 |
| 舊紀錄不遷移。`lib/station.js`、`lib/taskcard.js` 只讀既有的鍵，多出的鍵不影響它們。 | Task 1 |
| `tests/gates-outcome.test.js`：五種 `outcome` 各一筆；`typed` 的 `reason` 等於打的字；`back` 的 `reason` 等於該選項的 description；`Go to Design (Recommended)` 判成 `go`。 | Task 1 |
| 檢查產出：同一份 registry 紀錄裡，`gates[].outcome` 的 `back` 數要等於 `picked` 以 `Back to` 開頭的筆數。 | Task 1 |
