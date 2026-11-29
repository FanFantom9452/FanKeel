---
status: design-intent
last_verified: 2026-11-29
---

# 設計重來次數（F3 redo）Implementation Plan

**Goal:** 新增 `lib/redocount.js` 的 `redoCount(root, data)`，從對話紀錄的逐題回答數出 design 站選 `Stay in Design` 的次數，數不出時退回數 registry `moves` 回到 design 的次數，並把 2026-11-25 判決的驗收句改成寫明來源。
**Architecture:** 逐題回答的來源是 registry entry 的 `gates`——hooks/leave.js:161-163 在 SessionEnd 用 `gates.gatesFrom(entries, d.moves, replay.answerOf)` 從對話紀錄寫入，每列帶 `stage` 與 `outcome`（`lib/gates.js:47` 把 `Stay in …` 標成 `stay`）。entry 還沒有 `gates`（session 還活著）時，讀 `data.transcript` 用同一個 `gatesFrom` 現算；兩者都沒有 design 列時，數 `moves` 裡重新進入 design 的次數（同 `returnsTo` 的相鄰比對法，lib/registry.js:759-768）。答案檔不當來源（R23 之後雖會逐題追加，三個來源已夠）。
**Tech Stack:** Node >=22.13（package.json `engines`），CommonJS，`node:test` + `node:assert/strict`，沒有任何 npm 依賴。
**Spec:** [2026-11-29-handoff-sweep-design.md](2026-11-29-handoff-sweep-design.md)
**Planned at:** 8c5cc0390

## Global Constraints

- package.json 沒有 `dependencies`／`devDependencies`：不加任何套件，只用 node 內建模組與 `lib/` 既有檔案。
- `engines.node` 是 `>=22.13`；測試用 `node:test` 與 `node:assert/strict`（tests/gates-outcome.test.js:1-5 的寫法）。
- 每個 lib／tests 檔第一行 `'use strict';`，CommonJS `require`／`module.exports`，四格縮排（lib/gates.js、lib/registry.js）。
- 測試要暫存目錄一律用 `tests/tmp.js` 的 `tmp(prefix)`（tests/tmp.js:27），不自己 `mkdtempSync`。
- 測試檔放 `tests/*.test.js`，`npm test` 以 `"tests/*.test.js"` 收；實作者只跑自己的 `node --test tests/redocount.test.js`，不跑全套。
- 介面形狀照索引 `## 共用介面`：`redoCount(root, data) → { n: number, by: 'stays' | 'moves' } | null`；路線沒有 design 回 `null`。F2（lib/taskcard.js）與 M 會照這個形狀呼叫，名字與欄位不得改。
- `docs/90-agent/judgements` 歸為 report（.fankeel/map.md filing）：只改驗收那一句並補試數結果，不動判決其餘段落。
- commit 由 `scripts/commit.js` 走（fankeel 慣例）；本組不 `todo.js done` 任何條目（索引開頭：留到 land）。

## Risks

- `gates` 列的 `stage` 是 `stageWhen(moves, at)` 算出的；`moves` 時間戳錯就會把 design 題標到別站 — Task 1 — 測試用 task-20261129T022603 的真實 `moves` 與 `gates` 形狀（7 列 design、0 次 stay）釘住，先跑確認數得出 `{ n: 0, by: 'stays' }`。
- 試數對象 task-20261129T022603 的對話紀錄檔已不在磁碟（entry 的 `transcript` 指向已刪的 worktree 專案目錄，`usage.entriesOf` 回 null），只剩 registry 存下的 `gates` — Task 1 — `gateRows` 先讀 `data.gates`，讀不到 transcript 時回 null 而不是丟例外，測試有一案 `transcript` 指向不存在的檔。
- 舊 entry 可能沒有 `route` 欄 — Task 1 — `hasDesign` 同時看 `route` 與 `moves`。
- 判決檔被別組同時改 — Task 2 — 索引裡只有 F3 擁有該檔，先確認 :201 仍是「驗證：假紀錄裡有兩次「留在 Design」的回答」那句再改。

## Task 1: `lib/redocount.js` 與測試

**Covers:** R12
**Components:** none
**Flows:** none
**Files:**
- Create: `lib/redocount.js` — 新檔：`redoCount(root, data)`
- Test: `tests/redocount.test.js`
- Read: `lib/gates.js` — `gatesFrom(entries, moves, answerOf)` 與 `outcomeOf` 把 `Stay in …` 標成 `'stay'`
- Read: `lib/replay.js` — `answerOf`，hooks/leave.js:162 傳給 `gatesFrom` 的同一個
- Read: `lib/usage.js` — `entriesOf(file)`：讀不到回 null
- Read: `lib/registry.js` — `returnsTo`（:759-768）的相鄰比對法，照抄邏輯不呼叫
- Read: `hooks/leave.js` — :161-163 寫入 `d.gates` 的地方，確認來源
- Read: `tests/tmp.js` — `tmp(prefix)`

**Interfaces:**
- Consumes: `gates.gatesFrom(entries, moves, answerOf) → Array<{ at, stage, header, question, labels, descriptions, picked, outcome, reason? }>`；`replay.answerOf(a) → string | null`；`usage.entriesOf(file) → object[] | null`
- Produces: `redoCount(root, data) → { n: number, by: 'stays' | 'moves' } | null`（`module.exports = { redoCount }`）

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. In `tests/redocount.test.js`, write:

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const { redoCount } = require('../lib/redocount.js');

const T0 = Date.parse('2026-11-29T00:00:00.000Z');
const row = (stage, outcome) => ({ at: T0, stage, header: 'h', question: 'q', labels: [], descriptions: [], picked: 'x', outcome });

test('a route with no design gives null', () => {
    const data = { route: ['survey', 'build'], moves: [['survey', T0, 0], ['build', T0 + 1, 0]], gates: [row('survey', 'go')] };
    assert.equal(redoCount('/r', data), null);
});

test('two Stay in Design answers in gates count 2 (judgement 2026-11-25 :201)', () => {
    const data = {
        route: ['design', 'build'],
        moves: [['design', T0, 0], ['build', T0 + 9, 0]],
        gates: [row('design', 'other'), row('design', 'stay'), row('design', 'stay'), row('design', 'go'), row('build', 'stay')],
    };
    assert.deepEqual(redoCount('/r', data), { n: 2, by: 'stays' });
});

test('task-20261129T022603 shape: seven design rows, no stay, counts 0 by stays', () => {
    const moves = [['survey', 1795919163424, 76968], ['design', 1795919551103, 104596], ['build', 1795920635867, 166136],
        ['verify', 1795922847790, 236891], ['build', 1795922992813, 252710], ['verify', 1795923706441, 276851], ['land', 1795923824812, 290290]];
    const gates = [row('survey', 'go'), row('design', 'other'), row('design', 'other'), row('design', 'other'), row('design', 'other'),
        row('design', 'other'), row('design', null), row('design', 'go'), row('build', 'go'), row('verify', 'back'), row('land', 'other')];
    const data = { route: ['survey', 'design', 'build', 'verify', 'land'], moves, gates, transcript: 'C:/gone/7f59036c.jsonl' };
    assert.deepEqual(redoCount('/r', data), { n: 0, by: 'stays' });
});

test('no gates and no readable transcript falls back to moves back into design', () => {
    const data = {
        route: ['design', 'build', 'verify'],
        moves: [['design', T0, 0], ['build', T0 + 1, 0], ['design', T0 + 2, 0], ['design', T0 + 3, 0], ['verify', T0 + 4, 0], ['design', T0 + 5, 0]],
        transcript: path.join(tmp('fankeel-redo-none-'), 'missing.jsonl'),
    };
    assert.deepEqual(redoCount('/r', data), { n: 2, by: 'moves' });
});

test('gates with no design row (design ran in another session) falls back to moves', () => {
    const data = { moves: [['design', T0, 0], ['build', T0 + 1, 0]], gates: [row('build', 'go')] };
    assert.deepEqual(redoCount('/r', data), { n: 0, by: 'moves' });
});

test('a live session with no gates yet is counted from its transcript', () => {
    const dir = tmp('fankeel-redo-live-');
    const file = path.join(dir, 's.jsonl');
    const options = [{ label: 'Go to Build (Recommended)', description: 'ok' }, { label: 'Stay in Design', description: 'redraw' }];
    const lines = [
        { type: 'assistant', timestamp: '2026-11-29T00:01:00.000Z',
            message: { content: [{ type: 'tool_use', id: 'a1', name: 'AskUserQuestion',
                input: { questions: [{ question: 'Which way?', header: 'Design→Build', options }] } }] } },
        { type: 'user', timestamp: '2026-11-29T00:01:05.000Z',
            message: { content: [{ type: 'tool_result', tool_use_id: 'a1' }] },
            toolUseResult: { answers: { 'Which way?': 'Stay in Design' } } },
    ];
    fs.writeFileSync(file, lines.map((l) => JSON.stringify(l)).join('\n') + '\n');
    const data = { route: ['design', 'build'], moves: [['design', T0, 0]], transcript: file };
    assert.deepEqual(redoCount(dir, data), { n: 1, by: 'stays' });
});

test('a relative transcript path resolves against root', () => {
    const dir = tmp('fankeel-redo-rel-');
    fs.writeFileSync(path.join(dir, 's.jsonl'), '');
    const data = { route: ['design'], moves: [['design', T0, 0], ['build', T0 + 1, 0], ['design', T0 + 2, 0]], transcript: 's.jsonl' };
    assert.deepEqual(redoCount(dir, data), { n: 1, by: 'moves' });
});

test('null and non-object data give null', () => {
    assert.equal(redoCount('/r', null), null);
    assert.equal(redoCount('/r', 'x'), null);
});
```

2. Run it and watch it fail.

```sh
node --test tests/redocount.test.js
```

Expected: every test fails with `Cannot find module '../lib/redocount.js'`.

3. Write the minimal implementation. In `lib/redocount.js`, write:

```js
'use strict';
// 設計重來次數（docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §3 R12）。
// 來源依序：
// 1. registry entry 的 `gates`：hooks/leave.js:161-163 在 SessionEnd 用
//    `gates.gatesFrom` 從對話紀錄寫入，每題一列；數 `stage: 'design'` 且
//    `outcome: 'stay'`（選了 `Stay in Design`，lib/gates.js:47）的列。
// 2. entry 還沒有 `gates`（session 還活著）時，讀 `data.transcript` 用同一個
//    `gatesFrom` 現算。
// 3. 上面兩者都沒有 design 列時，數 `moves` 裡重新進入 design 的次數——
//    和 lib/registry.js `returnsTo` 一樣比相鄰兩格，只是前一格可以是任何站。
// 答案檔不當來源：gates、對話紀錄、moves 三者已夠。
// 2026-11-29 試數 task-20261129T022603：`gates` 有 7 列 design、0 次 stay，數得出。

const path = require('node:path');
const gates = require('./gates.js');
const replay = require('./replay.js');
const usage = require('./usage.js');

const STAGE = 'design';

const stageOf = (m) => (Array.isArray(m) && typeof m[0] === 'string' ? m[0] : null);
const movesOf = (data) => (Array.isArray(data.moves) ? data.moves : []);

function hasDesign(data) {
    const route = Array.isArray(data.route) ? data.route : [];
    return route.includes(STAGE) || movesOf(data).some((m) => stageOf(m) === STAGE);
}

// The per-question rows: the stored ones, else the live transcript's; null
// when neither can be had.
function gateRows(root, data) {
    if (Array.isArray(data.gates)) return data.gates;
    if (typeof data.transcript !== 'string' || !data.transcript) return null;
    const file = path.isAbsolute(data.transcript) ? data.transcript : path.join(String(root || ''), data.transcript);
    const entries = usage.entriesOf(file);
    return entries ? gates.gatesFrom(entries, movesOf(data), replay.answerOf) : null;
}

// Entries into design after the first one.
function movesBack(data) {
    const moves = movesOf(data);
    let entered = 0;
    for (let i = 0; i < moves.length; i++) {
        if (stageOf(moves[i]) === STAGE && (i === 0 || stageOf(moves[i - 1]) !== STAGE)) entered++;
    }
    return Math.max(0, entered - 1);
}

function redoCount(root, data) {
    if (!data || typeof data !== 'object' || !hasDesign(data)) return null;
    const rows = gateRows(root, data);
    const design = Array.isArray(rows) ? rows.filter((g) => g && g.stage === STAGE) : [];
    if (design.length) return { n: design.filter((g) => g.outcome === 'stay').length, by: 'stays' };
    return { n: movesBack(data), by: 'moves' };
}

module.exports = { redoCount };
```

4. Run it and watch it pass.

```sh
node --test tests/redocount.test.js
```

Expected: `# pass 8`, `# fail 0`.

5. Commit `lib/redocount.js` and `tests/redocount.test.js` through `scripts/commit.js`, message `feat: redoCount counts design redos from gates, moves as fallback`, trailer `Fankeel-Req: R12`.

## Task 2: 判決驗收句寫明來源與試數結果

**Covers:** R12
**Components:** none
**Flows:** none
**Files:**
- Modify: `docs/90-agent/judgements/2026-11-25-design-skill-next-and-task-cards.md:201-201` — 驗收句改寫
- Read: `lib/redocount.js` — Task 1 的來源順序，句子照它寫

**Interfaces:**
- Consumes: `redoCount(root, data) → { n: number, by: 'stays' | 'moves' } | null`（Task 1）
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the text; a one-line docs replacement.

1. Confirm line 201 still reads the old acceptance sentence.

```sh
node -e "console.log(require('fs').readFileSync('docs/90-agent/judgements/2026-11-25-design-skill-next-and-task-cards.md','utf8').split(/\r?\n/)[200])"
```

Expected: `- 驗證：假紀錄裡有兩次「留在 Design」的回答，卡上要寫 2；沒有 design 站的任務不出現這一行。`

2. Write the replacement. In `docs/90-agent/judgements/2026-11-25-design-skill-next-and-task-cards.md`, replace line 201 with these two lines:

```md
- 驗證：假紀錄裡有兩次「留在 Design」的回答（registry entry `gates` 裡 `stage: design`、`outcome: stay` 的列——hooks/leave.js:161-163 用 `gates.gatesFrom` 從對話紀錄寫入；session 還活著時從 `transcript` 現算），卡上要寫 2（停留）；`gates` 沒有 design 列時改數 `moves` 重新進入 design 的次數，卡上註明（退回）；沒有 design 站的任務不出現這一行。數法在 lib/redocount.js 的 `redoCount`，測試 tests/redocount.test.js。
- 試數（2026-11-29，task-20261129T022603）：對話紀錄檔已不在磁碟，registry 存下的 `gates` 有 7 列 design、0 次留下，數得出，所以主來源用回答、`moves` 只當退路。答案檔不當來源。
```

3. Check the two lines landed and Task 1's test still passes.

```sh
node -e "const l=require('fs').readFileSync('docs/90-agent/judgements/2026-11-25-design-skill-next-and-task-cards.md','utf8').split(/\r?\n/);console.log(l[200].startsWith('- 驗證：假紀錄裡有兩次') && l[201].startsWith('- 試數（2026-11-29'))"
node --test tests/redocount.test.js
```

Expected: `true`, then `# fail 0`.

4. Commit the judgement through `scripts/commit.js`, message `docs: 2026-11-25 judgement names the redo count source`, trailer `Fankeel-Req: R12`.

## Coverage

| R | promise | task |
|---|---|---|
| R12 | 設計重來次數：先用 task-20261129T022603（有 design 站）試數「design 站裡選留下的回答」（`lib/gates.js` 的 `gatesFrom` 讀對話紀錄）；試數得出就用它，數不出就改數 registry `moves` 裡退回 design 的次數，並把 2026-11-25 判決的驗收句跟著改。只有路線有 design 才印。 | Task 1（`redoCount`，路線沒有 design 回 null；印在卡上是 F2）, Task 2（判決驗收句） |
