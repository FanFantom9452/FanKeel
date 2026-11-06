---
status: design-intent
last_verified: 2026-11-06
---

# 主控機器輪瘦身 Implementation Plan

**Goal:** 在 `stage.agents` 受控的一站，主 session 由 subagent hand-back 或背景 task notification 觸發的 UserPromptSubmit 只收機器輪用得到的 controller 規則（build 在參考 root 下量得 1,279 字元，survey 992、verify 1,141），其餘照舊給全文。
**Architecture:** `lib/context.js` 從 transcript 尾端讀出最後一筆帶 `origin.kind` 的 user 列，並以 `payload.prompt` 的前綴再核對一次，`machineState` 依上次記下的狀態決定這輪給短版或全文。`lib/render.js` 的 `renderMachine` 從同一份 controller 規則濾掉只在真人 prompt 才用得到的四條。`hooks/inject.js` 接起兩者，狀態經 `registry.touch` 寫進 entry 的 `machine` 欄。
**Tech Stack:** Node >=22.13（package.json `engines`），無 dependencies，`node:test`。
**Spec:** [../records/task-20261106T085350/design.md](../records/task-20261106T085350/design.md)

## Global Constraints

- 無 dependencies、無 devDependencies（package.json）——只用 node 內建模組。
- 每支 hook 每條路徑都 exit 0；讀寫失敗只能少一行，不能少注入（hooks/inject.js:303-306 的註解：「Output first, side effects after」）。
- 判斷不出來一律給全文：錯只會多送，不會漏規則（design §1）。
- 測試用 `tests/tmp.js` 取暫存目錄；hook 測試以 `execFileSync(process.execPath, [HOOK])` 餵 JSON payload，`CLAUDE_CONFIG_DIR` 指向暫存目錄、`FANKEEL_SERVE: 'off'`（tests/inject.test.js:59-66）。
- 受控 build 全文區塊在參考 root 下要低於 2400（tests/cjk-control.test.js:31-38，`sizeAtReference`）；本計畫不動 `controlRules`，全文大小不變。
- `controlRules` 不改字（lib/stages.js:757-778）；短版只從它濾條，不另寫規則文字（`docs/03-decisions/2026-10-16-stage-prints-rules.md:23`）。
- `hooks/resume.js` 不改：gate 答完仍給全文（design §1 最後一條）。
- 註解只寫程式說不出的理由，並指向本計畫或 design（專案慣例）。
- 發版：功能變更升 minor（0.173.1 → 0.174.0），由 land 處理（memory：release on every change）。
- `.fankeel/map.md:52` 寫 inject.js 是「the block on every prompt」，land 重寫地圖時要跟著改（design 的 against the map）；`skills/fankeel/SKILL.md:132`、`:504` 與 `lib/render.js:3` 的「every prompt」字樣交給 verify 的「本次改動讓哪些文件變假」一併處理。

## Risks

- hand-back 的 `payload.prompt` 不含 `<agent-message` 也不含 `[Subagent hand-back]` — Task 1 — 若真如此 `lastPrompt` 回 `kind: 'other'`、永遠給全文，功能失效但不漏規則；verify 站要從一個新 session 的 transcript 量 `hook_additional_context` 長度確認短版真的出現過。transcript 裡 peer 列的 `message.content` 是 `Another Claude session sent a message:\n<agent-message from=…>\n[Subagent hand-back] …`（session 38b2fdf8 實測），prompt 應同源。
- 觸發的那筆 user 列在 hook 跑時還沒寫進 transcript — Task 1、Task 3 — 最後一筆會是上一輪的列，它的 uuid 上一輪已記下，`machineState` 見到同 uuid 給全文；`payload.prompt` 前綴核對擋掉「真人 prompt 配到舊 peer 列」。
- `registry.touch` 多一個參數改到既有呼叫 — Task 3 — 第四個參數省略時行為不變，`hooks/resume.js:125` 與 inject.js 既有呼叫不動語意。

## Task 1: 從 transcript 判斷這輪是不是機器事件

**Files:**
- Modify: `lib/context.js` — 新增 `lastPrompt`、`machineState`、`MACHINE_EVERY`，加進 exports
- Read: `tests/tmp.js` — the temp-directory helper the test requires
- Test: `tests/context-machine.test.js`

**Interfaces:**
- Consumes: none（同檔既有的 `readTail(file, bytes)`、`rowOf(line)`、`TAIL`）
- Produces:
  - `lastPrompt(transcriptPath: string, prompt: string) → { uuid: string, kind: 'peer' | 'task-notification' | 'human' | 'other' } | null`——最後一筆帶 `origin.kind` 的 `type: 'user'` 列；機器 kind 的 prompt 對不上前綴時 kind 為 `'other'`；讀不到檔或沒有這種列回 `null`。
  - `machineState(prev: object | undefined, last: object | null, stage: string, dropped: number | null) → { short: boolean, state: { n: number, uuid: string | null, dropped: number, stage: string } }`
  - `MACHINE_EVERY = 10`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. In `tests/context-machine.test.js`, write:

```js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const tmp = require('./tmp.js');
const { lastPrompt, machineState, MACHINE_EVERY } = require('../lib/context.js');

const PEER = 'Another Claude session sent a message:\n<agent-message from="a1">\n[Subagent hand-back] The report follows:\n  /r/build-g1.md\n</agent-message>';
const NOTICE = '<task-notification>\n<task-id>b1</task-id>\n</task-notification>';

const row = (uuid, kind, content, extra) => JSON.stringify(Object.assign({
    type: 'user', uuid, origin: { kind }, message: { role: 'user', content },
}, extra)) + '\n';

function transcript(...rows) {
    const file = path.join(tmp('fankeel-machine-'), 's.jsonl');
    fs.writeFileSync(file, rows.join(''));
    return file;
}

test('lastPrompt reads the newest user row that carries an origin', () => {
    const file = transcript(
        row('h0', 'human', 'go on'),
        row('p1', 'peer', PEER, { isMeta: true }),
        JSON.stringify({ type: 'user', uuid: 't1', message: { role: 'user', content: [{ type: 'tool_result', content: 'ok' }] } }) + '\n',
    );
    assert.deepEqual(lastPrompt(file, PEER), { uuid: 'p1', kind: 'peer' });
});

test('a machine row whose prompt carries no sign of it reads as other', () => {
    const file = transcript(row('p1', 'peer', PEER, { isMeta: true }));
    assert.deepEqual(lastPrompt(file, 'please carry on'), { uuid: 'p1', kind: 'other' });
    assert.deepEqual(lastPrompt(file, undefined), { uuid: 'p1', kind: 'other' });
});

test('a task notification is recognised by its row and its prompt', () => {
    const file = transcript(row('n1', 'task-notification', NOTICE));
    assert.deepEqual(lastPrompt(file, NOTICE), { uuid: 'n1', kind: 'task-notification' });
});

test('a human row stays human whatever the prompt says', () => {
    const file = transcript(row('h1', 'human', 'hello'));
    assert.deepEqual(lastPrompt(file, 'hello'), { uuid: 'h1', kind: 'human' });
});

test('no file, no path and no origin row all read as null', () => {
    assert.equal(lastPrompt(path.join(tmp('fankeel-machine-'), 'none.jsonl'), PEER), null);
    assert.equal(lastPrompt('', PEER), null);
    assert.equal(lastPrompt(transcript(JSON.stringify({ type: 'assistant', message: {} }) + '\n'), PEER), null);
});

test('machineState gives the short block to a new machine turn at the same stage and compaction', () => {
    const after = machineState(undefined, { uuid: 'h0', kind: 'human' }, 'build', 0);
    assert.deepEqual(after, { short: false, state: { n: 0, uuid: 'h0', dropped: 0, stage: 'build' } });
    const turn = machineState(after.state, { uuid: 'p1', kind: 'peer' }, 'build', 0);
    assert.deepEqual(turn, { short: true, state: { n: 1, uuid: 'p1', dropped: 0, stage: 'build' } });
    assert.equal(machineState(turn.state, { uuid: 'n1', kind: 'task-notification' }, 'build', null).short, true);
});

test('machineState gives the full block for everything it cannot vouch for', () => {
    const prev = { n: 3, uuid: 'p1', dropped: 0, stage: 'build' };
    assert.equal(machineState(prev, null, 'build', 0).short, false, 'unreadable');
    assert.equal(machineState(prev, { uuid: 'x', kind: 'other' }, 'build', 0).short, false, 'other');
    assert.equal(machineState(prev, { uuid: 'h1', kind: 'human' }, 'build', 0).short, false, 'human');
    assert.equal(machineState(prev, { uuid: 'p1', kind: 'peer' }, 'build', 0).short, false, 'same uuid');
    assert.equal(machineState(prev, { uuid: 'p2', kind: 'peer' }, 'verify', 0).short, false, 'stage moved');
    assert.equal(machineState(prev, { uuid: 'p2', kind: 'peer' }, 'build', 5000).short, false, 'compacted');
    assert.equal(machineState(undefined, { uuid: 'p2', kind: 'peer' }, 'build', 0).short, false, 'no state yet');
});

test('every MACHINE_EVERY-th machine turn in a row gets the full block and restarts the count', () => {
    let state = machineState(undefined, { uuid: 'h0', kind: 'human' }, 'build', 0).state;
    const shorts = [];
    for (let i = 1; i <= MACHINE_EVERY; i++) {
        const turn = machineState(state, { uuid: 'p' + i, kind: 'peer' }, 'build', 0);
        shorts.push(turn.short);
        state = turn.state;
    }
    assert.equal(MACHINE_EVERY, 10);
    assert.deepEqual(shorts, [true, true, true, true, true, true, true, true, true, false]);
    assert.equal(state.n, 0);
    assert.equal(state.uuid, 'p10');
});
```

2. Run it and watch it fail:

```
node --test tests/context-machine.test.js
```

Expected: fails with `lastPrompt is not a function`.

3. Write the implementation. In `lib/context.js`, directly above the `module.exports` line, add:

```js
// docs/90-agent/plans/2026-11-06-controller-machine-turns.md: which kind of
// turn fired UserPromptSubmit, read off the newest user row that carries an
// `origin`. The prompt is checked against the kind as a second signal, so a
// typed prompt that fires before its own row is written can never be taken
// for the hand-back row before it.
const MACHINE_SIGNS = {
    peer: /<agent-message\b|\[Subagent hand-back\]/,
    'task-notification': /^\s*<task-notification>/,
};

function lastPrompt(transcriptPath, prompt) {
    if (typeof transcriptPath !== 'string' || !transcriptPath.trim()) return null;
    const text = readTail(transcriptPath, TAIL);
    if (text === null) return null;
    const lines = text.split('\n');
    for (let i = lines.length - 1; i >= 0; i--) {
        if (!lines[i].includes('"origin"')) continue;
        const row = rowOf(lines[i]);
        const kind = row && row.type === 'user' && row.origin && typeof row.origin.kind === 'string' ? row.origin.kind : null;
        if (!kind || typeof row.uuid !== 'string') continue;
        const sign = MACHINE_SIGNS[kind];
        if (!sign) return { uuid: row.uuid, kind: kind === 'human' ? 'human' : 'other' };
        return { uuid: row.uuid, kind: sign.test(String(prompt || '')) ? kind : 'other' };
    }
    return null;
}

// The full block every MACHINE_EVERY-th machine turn in a row, so a long run
// of hand-backs still sees the whole controller block now and then.
const MACHINE_EVERY = 10;

// Short only for a machine turn this hook has not answered before, at the
// stage and compaction count the last answer saw. Anything else — a human,
// an unreadable transcript, a row already answered, a new stage, a compaction,
// no state yet — is the full block, and restarts the count.
function machineState(prev, last, stage, dropped) {
    const p = prev && typeof prev === 'object' ? prev : {};
    const d = Number.isFinite(dropped) ? dropped : 0;
    const uuid = last ? last.uuid : null;
    const fresh = !!last && MACHINE_SIGNS[last.kind] !== undefined && last.uuid !== p.uuid;
    const n = (Number.isFinite(p.n) ? p.n : 0) + 1;
    const short = fresh && p.stage === stage && p.dropped === d && n < MACHINE_EVERY;
    return { short, state: { n: short ? n : 0, uuid: uuid || (p.uuid === undefined ? null : p.uuid), dropped: d, stage } };
}
```

Then, in `lib/context.js`, replace the `module.exports` line with:

```js
module.exports = { inspect, contextLine, tokens: k, awayLine, AWAY, AWAY_QUESTION, AWAY_AUTO, TAIL, BUSY, SOFT, HARD, readTail, lastPrompt, machineState, MACHINE_EVERY };
```

4. Run it and watch it pass:

```
node --test tests/context-machine.test.js
```

Expected: 8 pass, 0 fail.

5. Commit: `feat: context reads whether a prompt is a machine turn`.

## Task 2: 機器輪的短版 controller 區塊

**Files:**
- Modify: `lib/render.js` — 新增 `renderMachine`、`HUMAN_ONLY`，加進 exports
- Read: `lib/stages.js` — `controlRules`（:757-778）的條文開頭，`HUMAN_ONLY` 要對得上
- Test: `tests/render-machine.test.js`

**Interfaces:**
- Consumes: none（同檔既有的 `controlRulesFor`、`whereLines`、`contextLine`、`inspectContext`、`tierOf`、`PLUGIN_MARK`、`PLUGIN_ROOT`）
- Produces: `renderMachine({ mine: { sessionId, data }, profile, transcript, root }) → string | null`——受控段回短版字串；非受控段、沒有 entry 或沒有 handoff 路徑回 `null`。

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. In `tests/render-machine.test.js`, write:

```js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { render, renderMachine, sizeAtReference } = require('../lib/render.js');

const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';
const NOW = Date.parse('2026-11-06T12:00:00.000Z');
const ON = { values: { 'stage.agents': ['survey', 'build', 'verify'] }, sources: {}, unreadable: [] };
const entry = (over) => ({ sessionId: MINE, data: Object.assign({
    task: 'rework the colour ramp', claims: ['a.js', 'b.js'], stage: 'build',
    route: ['survey', 'design', 'plan', 'build', 'verify', 'land'], active: true,
    started: '2026-11-06T09:30:12.345Z', updated: new Date(NOW - 60e3).toISOString(),
    notes: ['a note the machine turn does not need'],
}, over) });
const OTHER = { sessionId: 'bbbbbbbb-0000-4000-8000-000000000002', data: {
    task: 'a neighbour', stage: 'build', active: true, claims: ['c.js'],
    started: '2026-11-06T08:00:00.000Z', updated: new Date(NOW - 60e3).toISOString(),
} };

test('the machine block keeps the rules a hand-back or a notification can use', () => {
    const out = renderMachine({ mine: entry(), profile: ON, root: '/r' });
    assert.match(out, /^FANKEEL ACTIVE — rework the colour ramp @ build {2}\(4 of 6\)\nroute: /);
    for (const kept of ['You are the controller for build.', 'One Agent per ready', 'On `commit <file>`', 'After the dispatch, each SendMessage', 'Print a returned path']) {
        assert.ok(out.includes(kept), 'missing: ' + kept + '\n' + out);
    }
    assert.match(out, /output shape:\n {2}<the path the agent returned>\n {2}then AskUserQuestion$/);
});

test('the machine block leaves out what only a typed prompt or an answered gate needs', () => {
    const out = renderMachine({ mine: entry(), profile: ON, root: '/r' });
    for (const gone of ['TODO wanted', 'Dispatch one Agent:', ' stage <word> ', 'Any other answer:', 'touched:', 'so far:', 'class:']) {
        assert.equal(out.includes(gone), false, 'still there: ' + gone + '\n' + out);
    }
});

test('the machine block is under 1400 at the reference root and well under the full block', () => {
    const mine = entry();
    const full = render({ mine, others: [OTHER], now: NOW, root: '/r', profile: ON });
    const out = renderMachine({ mine, profile: ON, root: '/r' });
    assert.ok(full.includes('also in progress:'), full);
    assert.ok(sizeAtReference(out) < 1400, 'machine block is ' + sizeAtReference(out));
    assert.ok(sizeAtReference(out) * 10 < sizeAtReference(full) * 7, sizeAtReference(out) + ' vs ' + sizeAtReference(full));
});

test('a stage no stage agent runs has no machine block', () => {
    assert.equal(renderMachine({ mine: entry({ stage: 'design' }), profile: ON, root: '/r' }), null);
    assert.equal(renderMachine({ mine: entry(), profile: { values: {}, sources: {}, unreadable: [] }, root: '/r' }), null);
    assert.equal(renderMachine({ mine: { sessionId: MINE, data: null }, profile: ON, root: '/r' }), null);
});
```

2. Run it and watch it fail:

```
node --test tests/render-machine.test.js
```

Expected: fails with `renderMachine is not a function`.

3. Write the implementation. In `lib/render.js`, directly below the `controlRulesFor` function, add:

```js
// docs/90-agent/plans/2026-11-06-controller-machine-turns.md: the controller
// rules a subagent hand-back or a background notification can act on. These
// four are left out — a TODO and a deep-thought ask come from a typed prompt,
// and the stage move and the answer relay follow an answered gate, which
// hooks/resume.js sends the full block for. Matched on each rule's opening
// after substitution, so lib/stages.js keeps the one copy of the words.
const HUMAN_ONLY = [/^TODO wanted:/, /^Dispatch one Agent:/, /^`node \S+ stage <word> /, /^Any other answer:/];

function renderMachine({ mine, profile, transcript, root }) {
    const data = mine && mine.data;
    if (!data) return null;
    const block = controlRulesFor(data, profile, { root, sessionId: mine.sessionId });
    if (!block) return null;
    const lines = whereLines(data, profile && profile.values).slice(0, 2);
    const ctx = contextLine(inspectContext(transcript), mine.sessionId, process.env, tierOf(profile));
    if (ctx) lines.push(ctx);
    const rules = block.rules.filter((rule) => !HUMAN_ONLY.some((re) => re.test(rule)));
    lines.push('');
    if (rules.some((rule) => rule.includes(PLUGIN_MARK))) lines.push(PLUGIN_MARK + ' = ' + PLUGIN_ROOT);
    lines.push('stage rules:');
    for (const rule of rules) lines.push('  - ' + rule);
    lines.push('', 'output shape:');
    for (const line of block.template.split('\n')) lines.push(line ? '  ' + line : '');
    return lines.join('\n');
}
```

Then, in `lib/render.js`, in the `module.exports` line, add `renderMachine, HUMAN_ONLY, ` directly after `renderResume, `.

4. Run it and watch it pass:

```
node --test tests/render-machine.test.js tests/cjk-control.test.js
```

Expected: every test passes, 0 fail.

5. Commit: `feat: render a machine-turn controller block`.

## Task 3: inject.js 在機器輪送短版，狀態記進 entry

**Files:**
- Modify: `hooks/inject.js:20-350` — 受控段的分流與 `touch` 的第四個參數
- Modify: `lib/registry.js:460-470` — `touch` 收 `machine` 並寫進 entry
- Modify: `docs/90-agent/reference/registry.md:690-790` — `## While the mode is on` 第一段與欄位說明加 `machine`
- Read: `lib/context.js` — `lastPrompt`、`machineState`（Task 1）
- Read: `lib/render.js` — `renderMachine`（Task 2）
- Read: `lib/stages.js` — `controlling(stage, values)`
- Read: `tests/tmp.js` — the temp-directory helper the test requires
- Test: `tests/inject-machine.test.js`

**Interfaces:**
- Consumes: `lastPrompt(transcriptPath, prompt)`、`machineState(prev, last, stage, dropped)`（Task 1）；`renderMachine({ mine, profile, transcript, root })`（Task 2）
- Produces: `registry.touch(projectRoot, sessionId, used, machine?)`——`machine` 是物件時寫成 `data.machine`；省略時不碰這欄。

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. In `tests/inject-machine.test.js`, write:

```js
'use strict';

// docs/90-agent/plans/2026-11-06-controller-machine-turns.md: the real hook,
// a controlled build, and a transcript growing one prompt row at a time.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const tmp = require('./tmp.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'inject.js');
const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';
const PEER = 'Another Claude session sent a message:\n<agent-message from="a1">\n[Subagent hand-back] The report follows:\n  /r/build-g1.md\n</agent-message>';
const NOTICE = '<task-notification>\n<task-id>b1</task-id>\n</task-notification>';

process.env.FANKEEL_GIT_TIMEOUT = '30000';

function seed(stage) {
    const root = tmp('fankeel-machine-root-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'survey,build,verify' }) + '\n');
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', MINE + '.json'), JSON.stringify({
        task: 'rework the colour ramp', stage, route: ['survey', 'design', 'plan', 'build', 'verify', 'land'], active: true,
        started: '2026-11-06T09:30:12.345Z', updated: new Date().toISOString(),
    }, null, 2) + '\n');
    const jsonl = path.join(tmp('fankeel-machine-tx-'), 's.jsonl');
    fs.writeFileSync(jsonl, '');
    return { root, jsonl };
}

const row = (uuid, kind, content) => JSON.stringify({ type: 'user', uuid, origin: { kind }, message: { role: 'user', content } }) + '\n';

function say(t, uuid, kind, prompt) {
    if (uuid) fs.appendFileSync(t.jsonl, row(uuid, kind, prompt));
    const out = execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify({ session_id: MINE, cwd: t.root, transcript_path: t.jsonl, prompt }),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-'), FANKEEL_SERVE: 'off' }),
    });
    return JSON.parse(out).hookSpecificOutput.additionalContext;
}

const isShort = (ctx) => ctx.length < 1600 && ctx.includes('Print a returned path') && !ctx.includes('TODO wanted');
const isFull = (ctx) => ctx.includes('TODO wanted') && ctx.includes('Print a returned path');

test('a hand-back after a typed prompt gets the short block, the typed prompt the full one', () => {
    const t = seed('build');
    assert.ok(isFull(say(t, 'h0', 'human', 'build it')));
    const ctx = say(t, 'p1', 'peer', PEER);
    assert.ok(isShort(ctx), ctx.length + '\n' + ctx);
    assert.ok(isShort(say(t, 'n1', 'task-notification', NOTICE)));
    assert.ok(isFull(say(t, 'h1', 'human', 'and the tests?')));
});

test('a row the hook already answered gets the full block', () => {
    const t = seed('build');
    say(t, 'h0', 'human', 'build it');
    assert.ok(isShort(say(t, 'p1', 'peer', PEER)));
    assert.ok(isFull(say(t, null, null, PEER)), 'the same uuid twice');
});

test('the tenth machine turn in a row gets the full block', () => {
    const t = seed('build');
    say(t, 'h0', 'human', 'build it');
    const got = [];
    for (let i = 1; i <= 10; i++) got.push(isShort(say(t, 'p' + i, 'peer', PEER)));
    assert.deepEqual(got, [true, true, true, true, true, true, true, true, true, false]);
});

test('the first machine turn after a compaction gets the full block', () => {
    const t = seed('build');
    say(t, 'h0', 'human', 'build it');
    fs.appendFileSync(t.jsonl, JSON.stringify({ type: 'system', subtype: 'compact_boundary', compactMetadata: { cumulativeDroppedTokens: 5000 } }) + '\n');
    assert.ok(isFull(say(t, 'p1', 'peer', PEER)));
    assert.ok(isShort(say(t, 'p2', 'peer', PEER)));
});

test('a stage no stage agent runs keeps the full block on a hand-back', () => {
    const t = seed('design');
    say(t, 'h0', 'human', 'design it');
    const ctx = say(t, 'p1', 'peer', PEER);
    assert.ok(ctx.includes('Never end a stage silently'), ctx);
});

test('the entry records the machine count the hook keeps', () => {
    const t = seed('build');
    say(t, 'h0', 'human', 'build it');
    say(t, 'p1', 'peer', PEER);
    const data = JSON.parse(fs.readFileSync(path.join(t.root, '.fankeel', 'sessions', MINE + '.json'), 'utf8'));
    assert.deepEqual(data.machine, { n: 1, uuid: 'p1', dropped: 0, stage: 'build' });
});
```

2. Run it and watch it fail:

```
node --test tests/inject-machine.test.js
```

Expected: the hand-back tests fail on `isShort` (every block is the full one today), and the last fails on `data.machine` being `undefined`.

3. Write `registry.touch`'s fourth parameter. In `lib/registry.js`, replace the line `function touch(projectRoot, sessionId, used) {` and the line after it with:

```js
function touch(projectRoot, sessionId, used, machine) {
    return update(projectRoot, sessionId, (data) => {
        // hooks/inject.js's count of machine turns in a controlled stage
        // (docs/90-agent/plans/2026-11-06-controller-machine-turns.md). Hook-owned,
        // like `updated`; left alone when the caller passes none.
        if (machine && typeof machine === 'object') data.machine = machine;
```

The next line, `data.updated = new Date().toISOString();`, stays where it is.

4. Wire the hook. In `hooks/inject.js`, replace the line `const { render, renderInit, PLUGIN_ROOT } = require('../lib/render.js');` with:

```js
const { render, renderInit, renderMachine, PLUGIN_ROOT } = require('../lib/render.js');
```

Then, in `hooks/inject.js`, replace the line `const { positionIn } = require('../lib/stages.js');` with:

```js
const { positionIn, controlling } = require('../lib/stages.js');
```

Then, in `hooks/inject.js`, directly above the comment line `// Output first, side effects after. A failure while refreshing a timestamp or`, add:

```js
    // docs/90-agent/plans/2026-11-06-controller-machine-turns.md: in a stage a
    // stage agent runs, a hand-back or a task notification this hook has not
    // answered before gets the machine-turn rules only. Any doubt — a read that
    // fails, a row already answered, a new stage, a compaction — is the full block.
    let machine = null;
    let short = false;
    try {
        if (controlling(mine.stage, profile && profile.values)) {
            const seen = context.inspect(payload.transcript_path);
            const turn = context.machineState(mine.machine, context.lastPrompt(payload.transcript_path, payload.prompt), mine.stage, seen && seen.dropped);
            machine = turn.state;
            short = turn.short;
        }
    } catch (e) { /* housekeeping: the full block */ }
    const block = (short && renderMachine({ mine: { sessionId, data: mine }, profile, transcript: payload.transcript_path, root }))
        || render({ mine: { sessionId, data: mine }, others: alive, now, root, launch, transcript: payload.transcript_path, unclaimed, profile, serve });
```

Then, in the `process.stdout.write` call below it, replace

```
additionalContext: render({ mine: { sessionId, data: mine }, others: alive, now, root, launch, transcript: payload.transcript_path, unclaimed, profile, serve }) + (back ? '\n' + BACK : '') + queued,
```

with

```
additionalContext: block + (back ? '\n' + BACK : '') + queued,
```

Then, in `hooks/inject.js`, replace the line `registry.touch(root, sessionId, info && info.used);` with:

```js
        registry.touch(root, sessionId, info && info.used, machine);
```

5. Run it and watch it pass:

```
node --test tests/inject-machine.test.js tests/inject.test.js tests/resume.test.js tests/cjk-control.test.js
```

Expected: every test passes, 0 fail.

6. Write the docs. In `docs/90-agent/reference/registry.md`, replace the paragraph under `## While the mode is on` that begins `The hook injects the task, its notes, the other live sessions,` with:

```md
The hook injects the task, its notes, the other live sessions, the current
stage's rules and the shape its report takes, before every prompt. A second hook
sends the stage and its rules back after every answered question, because that is
the other half of how this pipeline moves and no prompt is typed there. Follow
them; they are not advisory.

In a stage `stage.agents` hands to a stage agent, a prompt that is a subagent
hand-back or a background task notification gets a shorter block: the
controller rules that turn can act on, without `TODO wanted`, the dispatch
rule, the stage move, the answer relay or the neighbour lines (`renderMachine`,
`lib/render.js`). The full block comes back on the next typed prompt, on a
hand-back already answered once, at a change of stage, after a compaction and
on every tenth machine turn in a row (`machineState`, `lib/context.js`).
```

Then, in `docs/90-agent/reference/registry.md`, in the paragraph under `## The registry, field by field` that ends `that refreshes \`updated\`.`, replace `that refreshes \`updated\`.` with:

```md
that refreshes `updated`. `machine` is that hook's count of machine turns in a
controlled stage — `{n, uuid, dropped, stage}`, the last prompt row it answered
and what it saw then — and nothing else writes it.
```

7. Check the docs edit added no broken reference:

```
node scripts/docs-check.js
```

Expected: no finding naming `docs/90-agent/reference/registry.md`.

8. Commit: `feat: inject sends the machine-turn block in controlled stages`.

## Coverage

| promise | task |
|---|---|
| brain 是 subagent，不觸發 UserPromptSubmit；它在派出時一次拿齊 stage 規則 | none needed — no change; Task 3 touches only the UserPromptSubmit path |
| 主 session 每句收到的是 controller 區塊（`lib/stages.js:757`），不是 stage 規則；本設計只減它在機器事件時的重送。 | Task 2, Task 3 |
| 來源判斷只讀 transcript，不猜 prompt 前綴；`<task-notification>` 前綴（`inject.js:272` 既有）當第二個訊號。 | Task 1 — the transcript decides the kind; the prompt's prefix is the second signal for both kinds |
| 判斷不出來、或最後一筆 user 的 uuid 等於上次注入記下的 uuid（survey 量到的「一筆訊息觸發兩次注入」反例），給全文。錯了只會多送，不會漏規則。 | Task 1, Task 3 |
| stub 的條目從 `controlRules` 同一個陣列抽出，不另寫文字（`2026-10-16-stage-prints-rules.md:23`）：peer → 「Print a returned path…」那條與 stage/down 那條 | Task 2 — filtered from `controlRulesFor`; the stage/down rule is left out too, since an answered gate goes through resume.js |
| 狀態存在 registry entry：`machine: { n, uuid, dropped }`，經 `registry.touch` 寫入。 | Task 3 — `stage` added to the state for the change-of-stage rule |
| `resume.js`（gate 答完）不改，仍給全文。 | Task 3 — not modified; tests/resume.test.js stays green |
| `skills/fankeel/SKILL.md` 的 `### Dispatch by default, never the filtering` → `docs/90-agent/reference/subagents.md` | struck — the user dropped D at plan, 2026-11-06 (the design's `Struck:` line) |
| `skills/fankeel-build/SKILL.md` 的 `## Common rationalizations` 加上 `## What delegation costs` 的理由段 | struck — the user dropped D at plan, 2026-11-06 |
| `tests/skills.test.js:493,517,531,1372-1379` 的斷言改成指向新位置。 | struck — the user dropped D at plan, 2026-11-06 |
| 新的 `tests/inject-machine.test.js`。受控 build 的 entry 配上一份假 transcript | Task 3 — threshold 1600 on a temp root (1400 at the reference root in Task 2), not 900: the rules a machine turn uses measure 1,279 at build |
