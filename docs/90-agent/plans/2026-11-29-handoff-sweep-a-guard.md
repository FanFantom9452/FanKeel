---
status: design-intent
last_verified: 2026-11-29
---

# 盤點後交棒 A guard — mockup 前要讀過 mockup.md Implementation Plan

**Goal:** `hooks/guard.js` 在 design.md 最後一個 `## Situation` 的 `mockup:` 不是 `none` 時，派 `fankeel:fankeel-mockup` 前查本 session 的對話紀錄有沒有 Read `skills/fankeel-design/mockup.md`，沒有就拒絕並點名該檔。
**Architecture:** 現有 `mockupSituationReason`（hooks/guard.js:486）在 `entryProblem` 回 null 之後多問一關 `mockupGuideReason(payload)`；它掃 `payload.transcript_path` 與（在 subagent 裡時）`agentTranscript(payload.transcript_path, payload.agent_id)` 的 JSONL，找 `tool_use` 名為 `Read`、`file_path` 結尾是 `skills/fankeel-design/mockup.md` 的一筆。`mockup: none` 早已被 `entryProblem` 拒絕（lib/situation.js:153），所以走不到這關，不查。
**Tech Stack:** Node >=22.13（package.json `engines`），CommonJS，`node:test`。
**Spec:** [2026-11-29-handoff-sweep-design.md](2026-11-29-handoff-sweep-design.md)
**Planned at:** 8c5cc0390

## Global Constraints

- `'use strict'`、CommonJS、四格縮排，照 hooks/guard.js 與 tests/guard-entry-lines.test.js 現狀；不加任何 npm 依賴。
- hooks/guard.js 每條路徑都 exit 0，只在要拒絕時印一個 `hookSpecificOutput`（hooks/guard.js:4-12，`refuse` 來自 lib/hook.js）。讀不到的檔一律當「判不出」，放行，不丟例外。
- 拒絕訊息以 `fankeel: no fankeel-mockup` 開頭——tests/guard-entry-lines.test.js:53 的 `denied` 斷言這個前綴，新訊息照用。
- 測試的暫存目錄一律從 `tests/tmp.js` 拿（tests/tmp.js:3-7），不直接用 `os.tmpdir()`。
- 測試以子行程跑 hook，env 帶 `CLAUDE_PROJECT_DIR` 與一個暫存的 `CLAUDE_CONFIG_DIR`（tests/guard-entry-lines.test.js:39）。
- 現有測試 tests/guard-entry-lines.test.js、tests/guard-situation.test.js 不帶 `transcript_path`，必須照舊通過：沒有可讀的對話紀錄時這關放行。
- implementer 只跑自己的測試檔；全套由 parent 以 `suite.js --fast` 跑。

## Risks

- 宿主對 subagent 的 PreToolUse payload 帶的是父 session 的 `transcript_path` 加 `agent_id`（lib/handoff.js:1486-1492 的註解），若 design 由 stage brain 在 subagent 裡跑，Read 記在 subagent 自己的紀錄 — Task 1 — 兩份都掃，任一份有 Read 就放行；測試有一案只在 agent 紀錄裡放 Read。
- 沒有 `transcript_path`（或檔不存在）時放行，等於這關可被繞過；設計句「沒有就拒絕」指的是讀得到紀錄而沒讀過 — Task 1 — 測試有一案「讀得到、沒讀」拒絕，另一案「沒給紀錄」放行，兩者都斷言。
- 主 session 紀錄可能數 MB，每次 mockup 派遣讀一次 — Task 1 — 先用 `text.includes('mockup.md')` 擋掉，只 JSON.parse 同時含 `mockup.md` 與 `"Read"` 的行。

## Task 1: mockup 派遣前查 Read mockup.md

**Covers:** R1
**Components:** none

**Files:**
- Modify: `hooks/guard.js` — 新增 `MOCKUP_GUIDE`、`readsMockupGuide`、`mockupGuideReason`；`mockupSituationReason` 結尾改呼叫它
- Read: `lib/situation.js` — `entryProblem` 對 `mockup: none` 已回拒絕（:153），不改
- Read: `tests/guard-entry-lines.test.js` — 測試骨架照抄（project / dispatch / denied）
- Read: `tests/tmp.js` — 暫存目錄
- Test: `tests/mockup-read-guard.test.js`

**Interfaces:**
- Consumes: `agentTranscript(transcriptPath: string, agentId: string) → string | null`——hooks/guard.js:22 已 import，形狀不變；它的檔屬 N 組，本組不讀不改
- Produces: none（hook 內部函式，不匯出）

**Dispatch:** implementer, sonnet — 計畫帶了全部程式碼，照抄加測試。

1. Write the failing test.

In `tests/mockup-read-guard.test.js`, create:

```js
'use strict';

// R1 (task-20261129T142248, docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §1):
// past the entry gate, a fankeel:fankeel-mockup dispatch is refused until this
// session's transcript shows a Read of skills/fankeel-design/mockup.md.
// `mockup: none` is refused earlier by lib/situation.js entryProblem, so this
// check never runs there.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'guard.js');
const SID = 'aaaaaaaa-0000-4000-8000-0000000000a1';
const AGENT = 'a1b2c3d4e5f6';
const STARTED = '2026-11-29T14:22:48.000Z';
const MOCKUP = 'fankeel:fankeel-mockup';
const GUIDE = /skills\/fankeel-design\/mockup\.md/;

const situation = (line) => ['## Situation', '', '誰：PM，任務之間抽空看 30 秒。', 'Q1. 有沒有事卡在我身上？',
    'volume: now 12 · year 40 · payload 30 KB — fixture', 'confirmed: 對，照這樣', line].join('\n');
const design = (line) => ['# design', '', situation(line), '', '## Approach', '', '照情境做。'].join('\n');
const ONE = 'mockup: one · phone no — 使用者：「直接畫一張」';
const NONE = 'mockup: none · phone no — 使用者：「這次不畫」';

function project(text) {
    const root = tmp('fankeel-mockup-read-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify({
        task: 'x', claims: [], stage: 'design', active: true, started: STARTED, updated: STARTED,
    }));
    const dir = path.join(root, '.fankeel', 'build', 'task-20261129T142248');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'design.md'), text);
    return root;
}

const read = (file) => JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [
    { type: 'tool_use', id: 'toolu_' + file.length, name: 'Read', input: { file_path: file } },
] } });
const said = (text) => JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'text', text }] } });

// Writes the main transcript (and, given `agentLines`, the subagent's) and returns its path.
function transcripts(mainLines, agentLines) {
    const dir = tmp('fankeel-mockup-read-tx-');
    const main = path.join(dir, SID + '.jsonl');
    fs.writeFileSync(main, mainLines.join('\n') + '\n');
    if (agentLines) {
        const sub = path.join(dir, SID, 'subagents');
        fs.mkdirSync(sub, { recursive: true });
        fs.writeFileSync(path.join(sub, 'agent-' + AGENT + '.jsonl'), agentLines.join('\n') + '\n');
    }
    return main;
}

function dispatch(text, extra) {
    const root = project(text);
    const out = execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify(Object.assign({
            session_id: SID, cwd: root, tool_name: 'Agent',
            tool_input: { subagent_type: MOCKUP, description: 'mockup', prompt: 'draw the now page' },
        }, extra)),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-mockup-read-cfg-') }),
    });
    return out ? JSON.parse(out).hookSpecificOutput : null;
}

test('mockup: one with a transcript that never read mockup.md is refused, naming the file', () => {
    const tx = transcripts([said('先畫一張'), read('F:/p/skills/fankeel-design/design-guide.md')]);
    const h = dispatch(design(ONE), { transcript_path: tx });
    assert.ok(h && h.permissionDecision === 'deny', 'expected a deny');
    assert.match(h.permissionDecisionReason, /^fankeel: no fankeel-mockup/);
    assert.match(h.permissionDecisionReason, GUIDE);
});

test('mockup: one with a Read of mockup.md in the transcript lets the dispatch go (Windows path too)', () => {
    assert.equal(dispatch(design(ONE), { transcript_path: transcripts([read('/home/u/fankeel-dist/skills/fankeel-design/mockup.md')]) }), null);
    assert.equal(dispatch(design(ONE), { transcript_path: transcripts([read('F:\\ymlab\\fankeel-dist\\skills\\fankeel-design\\mockup.md')]) }), null);
});

test('a subagent dispatch passes on a Read in its own transcript', () => {
    const tx = transcripts([said('design brain 在跑')], [read('F:/ymlab/fankeel-dist/skills/fankeel-design/mockup.md')]);
    assert.equal(dispatch(design(ONE), { transcript_path: tx, agent_id: AGENT, agent_type: 'fankeel:fankeel-brain' }), null);
    const none = transcripts([said('design brain 在跑')], [said('沒讀')]);
    const h = dispatch(design(ONE), { transcript_path: none, agent_id: AGENT, agent_type: 'fankeel:fankeel-brain' });
    assert.ok(h && h.permissionDecision === 'deny');
    assert.match(h.permissionDecisionReason, GUIDE);
});

test('mockup: none is refused by the entry gate, never by the read check', () => {
    const h = dispatch(design(NONE), { transcript_path: transcripts([said('沒讀')]) });
    assert.ok(h && h.permissionDecision === 'deny');
    assert.match(h.permissionDecisionReason, /`mockup: none`/);
    assert.doesNotMatch(h.permissionDecisionReason, GUIDE);
});

test('no transcript to read lets the dispatch go, as before', () => {
    assert.equal(dispatch(design(ONE), {}), null);
    assert.equal(dispatch(design(ONE), { transcript_path: path.join(tmp('fankeel-mockup-read-gone-'), 'gone.jsonl') }), null);
});
```

2. Run it and watch it fail.

```sh
node --test tests/mockup-read-guard.test.js
```

Expected: the first test and the second half of the subagent test fail (no deny); the rest pass.

3. Write the implementation.

In `hooks/guard.js`, directly after the closing brace of `mockupSituationReason`, add:

```js
// R1 (task-20261129T142248, docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §1):
// past the entry gate — so `mockup:` is `one` or `sketches`, never `none` —
// the mockup is dispatched only after this session Read the drawing rules.
// Both transcripts are asked: a subagent's payload carries its parent's
// transcript_path plus its own agent_id (lib/handoff.js agentTranscript).
// No transcript that can be read is no evidence either way, and lets it go.
const MOCKUP_GUIDE = 'skills/fankeel-design/mockup.md';

// true: a Read of MOCKUP_GUIDE is in the file; false: the file read and has
// none; null: the file could not be read.
function readsMockupGuide(file) {
    let text;
    try { text = fs.readFileSync(file, 'utf8'); } catch (e) { return null; }
    if (!text.includes('mockup.md')) return false;
    for (const line of text.split('\n')) {
        if (!line.includes('mockup.md') || !line.includes('"Read"')) continue;
        let entry;
        try { entry = JSON.parse(line); } catch (e) { continue; }
        const content = entry && entry.message && Array.isArray(entry.message.content) ? entry.message.content : [];
        for (const b of content) {
            if (!b || b.type !== 'tool_use' || b.name !== 'Read') continue;
            const p = String((b.input && b.input.file_path) || '').replace(/\\/g, '/');
            if (p === MOCKUP_GUIDE || p.endsWith('/' + MOCKUP_GUIDE)) return true;
        }
    }
    return false;
}

function mockupGuideReason(payload) {
    const files = [payload.transcript_path, agentTranscript(payload.transcript_path, payload.agent_id)]
        .filter((f) => typeof f === 'string' && f);
    let readable = false;
    for (const f of files) {
        const r = readsMockupGuide(f);
        if (r === true) return null;
        if (r === false) readable = true;
    }
    if (!readable) return null;
    return 'fankeel: no fankeel-mockup before ' + MOCKUP_GUIDE + ' is read in this session. '
        + 'design.md\'s `mockup:` line asks for a drawing, and the rules for drawing it are in that file: '
        + 'Read `' + MOCKUP_GUIDE + '` (the copy under the plugin root), then dispatch again.';
}
```

In `hooks/guard.js`, in `mockupSituationReason`, replace the line after the `try … catch` block:

```js
    if (!problem) return mockupGuideReason(payload);
```

(it was `if (!problem) return null;`; the `return 'fankeel: no fankeel-mockup past the entry gate in ' …` lines below it stay.)

4. Run it and watch it pass, with the two neighbouring guard tests kept green.

```sh
node --test tests/mockup-read-guard.test.js tests/guard-entry-lines.test.js tests/guard-situation.test.js
```

Expected: every test passes.

5. Commit.

```sh
git add hooks/guard.js tests/mockup-read-guard.test.js
git commit -m "guard: refuse fankeel-mockup until skills/fankeel-design/mockup.md is read (R1)" -m "Fankeel-Req: R1"
```

## Coverage

| R | promise | task |
|---|---|---|
| R1 | design.md 最後一個 `## Situation` 的 `mockup:` 行不是 `none` 時（`lib/situation.js` 已讀這行），`hooks/guard.js` 在派 `fankeel:fankeel-mockup` 前查本 session 的對話紀錄有沒有 Read `skills/fankeel-design/mockup.md`；沒有就拒絕，拒絕訊息點名該檔。 | Task 1 |
