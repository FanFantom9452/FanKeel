---
status: design-intent
last_verified: 2026-11-29
---

# 任務卡改版（F2 card）Implementation Plan

**Goal:** card.md 卡頭先寫 `狀態：`、停下原因與最後一題，決定節補進 design 站的回答，各站表下印設計重來次數；新增 `## 做到了沒`、`## 還欠` 兩節，Commit 節改摺疊，schema 頁與 users.md 的 Jobs 一起改。
**Architecture:** 全部在 `lib/taskcard.js`：`cardInputs` 多讀三樣——registry entry 的 `land`／`stage`／`downReason`（F1 的 `--reason`）、`data.transcript` 經 `lib/gates.js` `gatesFrom` 算出的逐題回答、F3 的 `redoCount`——再加上 build 目錄 design.md 的 `R` 列（`lib/plantasks.js` `reqsOf`）與 `lib/thread.js` `threadOf` 已接好的 commit／證據。`cardMd` 照索引 `## 共用介面` 的精確形狀印出。對帳邏輯做成三個純函式 `promiseRows`、`owedOf`、`owedLink`，測試不必造 git 與 ledger。
**Tech Stack:** Node >=22.13（package.json `engines`），CommonJS，`node:test` + `node:assert/strict`，沒有任何 npm 依賴。
**Spec:** [2026-11-29-handoff-sweep-design.md](2026-11-29-handoff-sweep-design.md)
**Planned at:** 8c5cc0390

## Global Constraints

- package.json 沒有 `dependencies`／`devDependencies`；CONTRIBUTING.md:41「no new dependency」：只用 node 內建模組與 `lib/` 既有檔案。
- `engines.node` 是 `>=22.13`；測試用 `node:test` 與 `node:assert/strict`（tests/task-card-schema.test.js:6-7 的寫法）。
- 每個 lib／tests 檔第一行 `'use strict';`，CommonJS `require`／`module.exports`，四格縮排（lib/taskcard.js）。
- 測試要暫存目錄一律用 `tests/tmp.js` 的 `tmp(prefix)`，不自己 `mkdtempSync`。
- 實作者只跑自己的 `node --test <本任務測試檔>`，不跑全套；parent 在 commit 一組前跑 `node scripts/suite.js --fast`。
- 卡上不得出現時刻：`cardMd` 最後把兩個數字之間的 ASCII 冒號換成 `∶`（lib/taskcard.js:509，docs/03-decisions/2026-10-30-weekly-facets.md:23）。新加的字與連結（`[關卡](#/work/<id8>/gate)`）不得依賴 `數字:數字`。
- `SECTIONS`（lib/taskcard.js:473）、docs/90-agent/reference/task-card.md 的表、`cardMd` 印出的 `## ` 標題三者逐列一致，tests/task-card-schema.test.js:30-54 釘著；`by`／`when` 欄不得含 `|`（同檔 :47）。
- 舊卡不回寫；`lib/gatepage.js` `parseCardMd` 略過第一個 `##` 之前的行（docs/90-agent/reference/task-card.md:42；共用介面 `parseCardMd` 列，I 不改這點），所以卡頭可以改，但 `# 任務卡：<task>` 與 `總耗時：<span>　拆出任務：<n> 個` 兩行字不動（lib/gatepage.js:176、:184 與 tests/card-md.test.js:66、:73 靠它們）。
- 介面形狀照索引 `## 共用介面`，字一個不改：
  - 卡頭：標題下第一行 `狀態：已收尾` | `狀態：停在 <stage>` | `狀態：收尾沒記錄`；不是已收尾時下一行 `停下原因：<downReason 或 沒寫原因>`，再下一行 `最後一題：<header>→<picked>`。
  - `## 做到了沒`：每列 `- R<n>｜<有實跑|只有 commit|沒做|劃掉>｜<承諾原文>｜<證據路徑或 sha 或劃掉原因>`；證據路徑一律 repo 相對（例 `docs/90-agent/records/task-<stamp>/verify.md`），sha 是 9 碼，從 `Covers:` 推得的加 ` (Covers)`；沒有 R 時整節一行 `這個任務沒有列出承諾`。
  - `## 還欠`：每列 `- <你|agent>｜<內容>｜<連結>`，連結只用四種——TODO id、`gate`（或以「關卡」結尾的字）、`[字](#/…)`、repo 相對檔案路徑——沒有就寫 `無`；沒有時一行 `沒有還欠`。
  - 設計重來：各站表下、收尾距離旁一行 `設計重來：<n> 次（<停留|退回>）`；`redoCount` 回 null 時不印。
- 取用他組，全部是共用介面表上的列：`downReason`、`downAt`、`record.js` 寫卡時機（F1）；`lib/redocount.js` `redoCount`（F3）；`dirFor`、`answeredOf`、`handoffPath`（N）；`reqsOf`（B）；`threadOf`（J2）；`parseCardMd`（I）；`tests/down-card.test.js 卡頭斷言`（F1，兩種卡頭都收）。F1、F3 還沒落地時本組照樣能跑：`downReason` 沒有就印「沒寫原因」，`require('./redocount.js')` 失敗就當 null。
- R10「只有 commit」：設計寫 commit 的 `Fankeel-Req:` 有它。`threadOf` 另把沒有 trailer 的 commit 依任務 `**Covers:**` 歸給 R（lib/thread.js:242-244、:276）。本計畫**保留** Covers 歸屬，但在證據欄標明：trailer 點名的 commit 印 `<sha9>`，只靠 Covers 歸來的印 `<sha9> (Covers)`，卡上分得出是誰點名的。
- 本組不 `todo.js done` 任何條目（索引開頭：留到 land）；commit 由 `scripts/commit.js` 走，帶 `--req` 寫 `Fankeel-Req`。

## Risks

- `lib/thread.js` `threadOf` 在 git 跑不起來時丟例外（lib/thread.js:210）— Task 2 — `promisesOf` 包 try，丟了就把整節寫成 `- 讀不到承諾的證據：<訊息>`，不寫成「沒做」；`trailedOf` 的 git 呼叫在同一個 try 裡。
- `threadOf` 的 commit 列不帶 trailer（lib/thread.js:278 只存 sha／subject／why／files），分不出 trailer 與 Covers — Task 2 — `trailedOf` 對候選 sha 跑一次 `git show -s`，格式與 lib/thread.js:179 `FORMAT` 的 trailer 段相同；沒有候選 sha 時不呼叫 git。
- build 目錄的 design.md 可能是第 2 圈以後的 `design-2.md` — Task 2 — `newestReport` 照 lib/thread.js:33-49 `handoffOf` 的規則取最大 lap。
- 對話紀錄檔可能已被刪（F3 計畫 Risks 第 2 條：task-20261129T022603 的 transcript 已不在）— Task 1 — `askedOf` 在 `usage.entriesOf` 回 null 時回 `[]`，決定節退回現有的 answer 檔＋`d.gates`。
- `handoffPath(root, d, 'land')` 對沒有 `started` 的 entry 回 null — Task 1 — `statusOf` 包 try，讀不到就當 land.md 不存在。
- 有實跑的證據路徑指向 records 目錄（`docs.bucketFor(gitDir, 'records').rel` + `/task-<stamp>/`，與 scripts/record.js:172-174 `recordsRel`、:776 `slug` 同一套），但 `fileClosing` 現在只把 land.md、land 的回答、context.md、card.md 複製進去（scripts/record.js:774），verify 報告不在那裡 — Task 2 — 本組照共用介面寫 records 的 repo 相對路徑，不改 scripts/record.js（不在本組 owns）；verify 報告要不要一起歸檔留給 land 時決定，在那之前這個路徑可能點不開。

## Task 1: 卡頭狀態、design 的回答、設計重來

R9 的卡頭、R14 的「決定節補進 design 站的回答」、以及 F3 數字上卡的那一行。

**Covers:** R9, R14
**Components:** none
**Flows:** none
**Files:**
- Modify: `lib/taskcard.js` — 新增 `askedOf`、`statusOf`、`redoOf`；`decisionsOf` 多收 `asked`；`cardInputs` 用 `status`／`redo`／`session` 取代 `landed`，各站表終點沒有 land 時取 `downAt`；`cardMd` 卡頭與設計重來行
- Test: `tests/task-card-schema.test.js` — 換掉 `landed` 兩案，加卡頭、design 回答、設計重來各案
- Test: `tests/card-route-e2e.test.js` — :119 的 `/land: not recorded/` 改成兩種卡頭都收（同共用介面 `tests/down-card.test.js 卡頭斷言` 的寫法）
- Read: `lib/gates.js` — `gatesFrom(entries, moves, answerOf)` 每列 `{ at, stage, header, question, labels, descriptions, picked, outcome }`（:63-118）
- Read: `lib/usage.js` — `entriesOf(file)` 讀不到回 null（:449-466）
- Read: `lib/replay.js` — `answerOf(a)`（:68-71）

**Interfaces:**
- Consumes: 共用介面 `task.js down --reason`（entry 鍵 `downReason`，string | 無）、`downAt`（ISO string）、`tests/down-card.test.js 卡頭斷言`（F1）；`lib/redocount.js` `redoCount(root, data) → { n: number, by: 'stays' | 'moves' } | null`（F3）；`handoffPath(root, data, stage)`、`answeredOf(root, data) → [{ stage, question, answer }]`（N，形狀不變；lib/handoff.js:162、:262）；`parseCardMd(text)` 略過第一個 `##` 之前的行（I；lib/gatepage.js:172-195，測試拿它比對新舊卡）；down-card 的 :54、:84 由 F1 改成兩種卡頭都收，本任務只跑不改
- Produces: `cardInputs(...)` 回傳多了 `status: { state: 'landed' | 'stopped' | 'unrecorded', stage: string, reason: string | null, last: { header: string, picked: string | null } | null }`、`redo: { n: number, by: 'stays' | 'moves' } | null`、`session: string`；拿掉 `landed`。`cardMd(c)` 在 `c.status` 存在時印卡頭三行（共用介面 `card.md 卡頭`），`c.redo` 存在時印設計重來行（共用介面 `card.md 設計重來`）。

**Dispatch:** implementer, sonnet — 計畫帶了全部程式碼，照抄加測試。

1. 寫會紅的測試。在 `tests/task-card-schema.test.js`，把開頭的 require 改成：

```js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const handoff = require('../lib/handoff.js');
const { SECTIONS, cardMd, cardInputs } = require('../lib/taskcard.js');
const { parseCardMd } = require('../lib/gatepage.js');
```

2. 在 `tests/task-card-schema.test.js`，把 :56-70 的兩案（`landed false prints ...`、`a card marked land: not recorded parses ...`）整段換成：

```js
const STOPPED = { state: 'stopped', stage: 'verify', reason: '等使用者實機驗收', last: { header: 'verify', picked: 'Stay in Verify' } };

test('R9: the head says 狀態 first; a task that did not land says why it stopped and its last gate', () => {
    const text = cardMd(Object.assign({}, INPUT, { status: STOPPED }));
    assert.match(text, /^# 任務卡：卡片格式\n\n狀態：停在 verify\n停下原因：等使用者實機驗收\n最後一題：verify→Stay in Verify\n\n總耗時：\S+　拆出任務：2 個\n/);
    assert.doesNotMatch(text, /land: not recorded/);
});

test('R9: 已收尾 prints no reason; 收尾沒記錄 with no reason and no gate says so', () => {
    const landed = cardMd(Object.assign({}, INPUT, { status: { state: 'landed', stage: 'land', reason: null, last: null } }));
    assert.match(landed, /^狀態：已收尾\n\n總耗時/m);
    assert.doesNotMatch(landed, /停下原因|最後一題/);
    const unrec = cardMd(Object.assign({}, INPUT, { status: { state: 'unrecorded', stage: 'land', reason: null, last: null } }));
    assert.match(unrec, /^狀態：收尾沒記錄\n停下原因：沒寫原因\n最後一題：無$/m);
    const unanswered = cardMd(Object.assign({}, INPUT, { status: { state: 'stopped', stage: 'build', reason: null, last: { header: 'build', picked: null } } }));
    assert.match(unanswered, /^最後一題：build→未回$/m);
});

test('a card with the status head parses the same as an old card', () => {
    const old = parseCardMd(cardMd(INPUT));
    const headed = parseCardMd(cardMd(Object.assign({}, INPUT, { status: STOPPED })));
    assert.deepEqual(headed, old);
    assert.equal(headed.title, '卡片格式');
    assert.equal(headed.ask, '照 schema 寫');
    assert.equal(headed.split, 2);
});

const BASE = { task: '卡頭', started: '2026-11-29T01:00:00.000Z', route: ['build', 'verify', 'land'], moves: [] };

test('R9: cardInputs reads the state from d.land, land.md and d.stage, and the reason from downReason', () => {
    const dir = tmp('fankeel-card-head-');
    const at = (over) => cardInputs(dir, dir, 'aaaaaaaa-1111', Object.assign({}, BASE, over), () => '').status;
    assert.deepEqual(at({ stage: 'verify' }), { state: 'stopped', stage: 'verify', reason: null, last: null });
    assert.equal(at({ stage: 'land' }).state, 'unrecorded');
    const land = { integration: 'keep', at: '2026-11-29T02:00:00.000Z' };
    assert.equal(at({ stage: 'land', land }).state, 'stopped', 'a land record without land.md has not closed');
    const file = handoff.handoffPath(dir, Object.assign({}, BASE, { stage: 'land', land }), 'land');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, '# land\n');
    assert.equal(at({ stage: 'land', land }).state, 'landed');
    assert.equal(at({ stage: 'verify', downReason: '等回覆' }).reason, '等回覆');
    assert.equal(at({ stage: 'verify', downReason: '  ' }).reason, null);
    assert.deepEqual(at({ stage: 'verify', gates: [{ stage: 'build', header: 'build', picked: 'Go to Verify (Recommended)' }] }).last, { header: 'build', picked: 'Go to Verify (Recommended)' });
    assert.equal(cardInputs(dir, dir, 'aaaaaaaa-1111', Object.assign({}, BASE, { stage: 'verify' }), () => '').landed, undefined, 'landed is gone');
});

test('with no land record the last stage row ends at downAt, so a second write is the same card', () => {
    const dir = tmp('fankeel-card-head-');
    const t0 = Date.parse('2026-11-29T01:00:00.000Z');
    const data = Object.assign({}, BASE, { stage: 'verify', moves: [['build', t0], ['verify', t0 + 20 * 60e3]], downAt: new Date(t0 + 30 * 60e3).toISOString() });
    const got = cardInputs(dir, dir, 'aaaaaaaa-1111', data, () => '');
    assert.deepEqual(got.rows.map((r) => r.minutes), [20, 10]);
    assert.equal(cardMd(got), cardMd(cardInputs(dir, dir, 'aaaaaaaa-1111', data, () => '')));
});

// One AskUserQuestion and its answer, as a main transcript holds them (lib/gates.js gatesFrom).
const ask = (id, at, header, question, label) => [
    { type: 'assistant', timestamp: new Date(at).toISOString(), message: { content: [{ type: 'tool_use', id, name: 'AskUserQuestion', input: { questions: [{ header, question, options: [{ label }, { label: 'Other' }] }] } }] } },
    { type: 'user', timestamp: new Date(at + 1000).toISOString(), message: { content: [{ type: 'tool_result', tool_use_id: id }] }, toolUseResult: { answers: { [question]: label } } },
];

test('R14: design answers come from the transcript; its last gate is the head\'s 最後一題', () => {
    const dir = tmp('fankeel-card-head-');
    const t0 = Date.parse('2026-11-29T01:00:00.000Z');
    const file = path.join(dir, 'transcript.jsonl');
    const lines = [
        ...ask('a1', t0 + 60e3, 'design', '照這個方向嗎？', 'Stay in Design'),
        ...ask('a2', t0 + 120e3, 'design', '照這樣進 plan？', 'Go to Plan (Recommended)'),
        ...ask('a3', t0 + 300e3, 'verify', '停在這裡嗎？', 'Stay in Verify'),
    ];
    fs.writeFileSync(file, lines.map((e) => JSON.stringify(e)).join('\n') + '\n');
    const data = Object.assign({}, BASE, { route: ['design', 'plan', 'verify'], stage: 'verify', moves: [['design', t0], ['plan', t0 + 200e3], ['verify', t0 + 250e3]], transcript: file });
    const got = cardInputs(dir, dir, 'aaaaaaaa-1111', data, () => '');
    assert.deepEqual(got.decisions.filter((x) => x.stage === 'design'), [
        { stage: 'design', question: '照這個方向嗎？', answer: 'Stay in Design' },
        { stage: 'design', question: '照這樣進 plan？', answer: 'Go to Plan (Recommended)' },
    ]);
    assert.deepEqual(got.status.last, { header: 'verify', picked: 'Stay in Verify' });
    assert.match(cardMd(got), /^- design：照這個方向嗎？ → Stay in Design$/m);
    const gone = cardInputs(dir, dir, 'aaaaaaaa-1111', Object.assign({}, data, { transcript: path.join(dir, 'missing.jsonl') }), () => '');
    assert.deepEqual(gone.decisions, [], 'a transcript that is gone gives no rows and no throw');
});

test('設計重來 prints under the 各站 table only when redo is set', () => {
    const rows = [{ stage: 'design', date: '2026-11-29', minutes: 5, cost: '—', report: 'design.md', filed: true }];
    const text = cardMd(Object.assign({}, INPUT, { rows, redo: { n: 2, by: 'stays' } }));
    assert.match(text, /\| \[design\.md\]\(design\.md\) \|\n\n設計重來：2 次（停留）\n\n## 攔截/);
    assert.match(cardMd(Object.assign({}, INPUT, { redo: { n: 1, by: 'moves' } })), /^設計重來：1 次（退回）$/m);
    assert.doesNotMatch(cardMd(INPUT), /設計重來/);
    assert.doesNotMatch(cardMd(Object.assign({}, INPUT, { redo: null })), /設計重來/);
});
```

在 `tests/card-route-e2e.test.js`，把 :119 換成——第 6 步拿掉 `land: not recorded` 行，沒 land 的卡改印 `狀態：收尾沒記錄`：

```js
    assert.match(fs.readFileSync(path.join(dir, 'docs', 'records', stamp, 'card.md'), 'utf8'), /^(land: not recorded|狀態：收尾沒記錄)$/m);
```

3. 跑它，看它紅。

```sh
node --test tests/task-card-schema.test.js
```

Expected: 新的六案紅（`狀態：` 不存在、`status` 是 undefined、design 回答沒有、`設計重來` 沒有），原本三案綠。

4. 寫實作。在 `lib/taskcard.js`，`decisionsOf`（:263-273）整段換成：

```js
// card-1: every gate the task stopped at. The answer files give question and answer; a gate the registry
// recorded (d.gates) at a stage with no answer file still gets a row: its header and what was picked.
// R14: design is answered in the terminal, so no answer file holds it, and hooks/leave.js writes d.gates only at
// SessionEnd, after the card; the transcript's own gates (askedOf) give design's rows first.
function decisionsOf(root, d, asked = []) {
    const out = handoff.answeredOf(root, d).map((a) => ({ stage: a.stage, question: a.question, answer: a.answer }));
    const have = new Set(out.map((a) => a.stage));
    if (!have.has('design')) {
        for (const g of asked) {
            if (!g || g.stage !== 'design') continue;
            out.push({ stage: 'design', question: String(g.question || g.header || ''), answer: g.picked == null ? '未回' : String(g.picked) });
        }
        if (out.some((a) => a.stage === 'design')) have.add('design');
    }
    for (const g of Array.isArray(d.gates) ? d.gates : []) {
        if (!g || typeof g !== 'object' || typeof g.stage !== 'string' || have.has(g.stage)) continue;
        out.push({ stage: g.stage, question: String(g.header || ''), answer: g.picked == null ? '未回' : String(g.picked) });
    }
    return out;
}

// R14: the gates the session's transcript carries, as hooks/leave.js:162 reads them. [] with no transcript,
// one that is gone, or one that does not parse — the card never waits on it.
function askedOf(d) {
    if (!d || typeof d.transcript !== 'string' || !d.transcript) return [];
    try {
        const entries = require('./usage.js').entriesOf(d.transcript);
        if (!Array.isArray(entries)) return [];
        return require('./gates.js').gatesFrom(entries, d.moves, require('./replay.js').answerOf);
    } catch (e) { return []; }
}

// R9: what the task is now. landed: a land record and land.md on disk; unrecorded: at land with no land record;
// else stopped at d.stage. reason is downReason (task.js down --reason), null when not given; last is the
// newest gate, from the transcript when it has any, else from d.gates.
function statusOf(root, d, asked = []) {
    let filed = false;
    try {
        const f = handoff.handoffPath(root, d, 'land');
        filed = Boolean(f && fs.existsSync(f));
    } catch (e) { filed = false; }
    const state = d.land && filed ? 'landed' : d.stage === 'land' && !d.land ? 'unrecorded' : 'stopped';
    const kept = (Array.isArray(d.gates) ? d.gates : []).filter((g) => g && typeof g === 'object');
    const g = asked.length ? asked[asked.length - 1] : kept[kept.length - 1];
    return {
        state,
        stage: typeof d.stage === 'string' ? d.stage : '',
        reason: typeof d.downReason === 'string' && d.downReason.trim() ? d.downReason : null,
        last: g ? { header: String(g.header || ''), picked: g.picked == null ? null : String(g.picked) } : null,
    };
}

// R12's number on the card (lib/redocount.js, group F3): null when the route has no design, the module is not
// there yet, or it throws.
function redoOf(root, d) {
    try {
        const got = require('./redocount.js').redoCount(root, d);
        return got && Number.isInteger(got.n) && got.n >= 0 && (got.by === 'stays' || got.by === 'moves') ? { n: got.n, by: got.by } : null;
    } catch (e) { return null; }
}
```

5. 在 `lib/taskcard.js` `cardInputs`（:431-465）：把 `const fields = d.record && d.record.fields;` 換成下面四行——加上對話紀錄的題目，以及各站表的終點：沒有 land 紀錄時用 F1 寫的 `downAt`（索引 `## 共用介面`），兩次寫卡因此一樣

```js
    const fields = d.record && d.record.fields;
    const asked = askedOf(d);
    const downAt = typeof d.downAt === 'string' ? Date.parse(d.downAt) : NaN;
    const end = Number.isFinite(landAt) ? landAt : Number.isFinite(downAt) ? downAt : Date.now();
```

在 `lib/taskcard.js` 的回傳物件裡，把 `rows: filedRows(root, d, stageRows(d, Number.isFinite(landAt) ? landAt : Date.now())),` 換成 `rows: filedRows(root, d, stageRows(d, end)),`，把 `decisions: decisionsOf(root, d),` 換成 `decisions: decisionsOf(root, d, asked),`，再把 `lib/taskcard.js` 回傳物件的最後兩行

```js
        // land-23: false for a card written before task.js land recorded the land (task.js down, land.js clean).
        landed: Boolean(d.land),
```

在 `lib/taskcard.js` 換成

```js
        // R9: the head's 狀態, 停下原因 and 最後一題; R12: the design-redo count; the session, for 還欠's gate link.
        status: statusOf(root, d, asked),
        redo: redoOf(root, d),
        session: sessionId,
```

6. 在 `lib/taskcard.js` `cardMd`（:484-510）：把開頭

```js
    const out = ['# 任務卡：' + flat(c.task), '', '總耗時：' + span(total) + '　拆出任務：' + tasks, ''];
    // land-23: a card written with no land record says so once, above the first section.
    if (c.landed === false) out.push('land: not recorded', '');
```

在 `lib/taskcard.js` 換成

```js
    const out = ['# 任務卡：' + flat(c.task), ''];
    // R9: what the task is now, first. A task that did not land says why it stopped and its last gate.
    const s = c.status;
    if (s) {
        out.push('狀態：' + (s.state === 'landed' ? '已收尾' : s.state === 'unrecorded' ? '收尾沒記錄' : '停在 ' + (flat(s.stage) || none)));
        if (s.state !== 'landed') {
            out.push('停下原因：' + (s.reason ? flat(s.reason) : '沒寫原因'));
            out.push('最後一題：' + (s.last ? flat(s.last.header) + '→' + (s.last.picked == null ? '未回' : flat(s.last.picked)) : none));
        }
        out.push('');
    }
    out.push('總耗時：' + span(total) + '　拆出任務：' + tasks, '');
```

並在 `lib/taskcard.js` `if (c.gap) out.push(...收尾距離...);` 那行之後加：

```js
    // R12: beside 收尾距離, only for a route with design (redoCount gives null otherwise).
    if (c.redo) out.push('', '設計重來：' + c.redo.n + ' 次（' + (c.redo.by === 'stays' ? '停留' : '退回') + '）');
```

7. 跑它，看它綠；tests/down-card.test.js 由 F1 改成兩種卡頭都收（共用介面 `tests/down-card.test.js 卡頭斷言`），一起跑。

```sh
node --test tests/task-card-schema.test.js tests/card-md.test.js tests/taskcard-gap.test.js tests/taskcard-worktree.test.js tests/down-card.test.js tests/card-route-e2e.test.js
```

Expected: 六檔全綠。down-card 的 :54、:84 若還是只收 `land: not recorded`，是 F1 還沒落地：停下回報，不改那個檔。

8. Commit（含 `lib/taskcard.js`、`tests/task-card-schema.test.js`、`tests/card-route-e2e.test.js`）。

```sh
node scripts/commit.js --req R9,R14 -m "feat: card head says 狀態, 停下原因 and 最後一題; design answers and 設計重來 on the card"
```

## Task 2: `## 做到了沒`、`## 還欠`、schema 頁與 users.md

R10、R11，以及 R14 的 SECTIONS／schema 頁／users.md 三處，與 tests/card-md.test.js:68 的標題列。「只有 commit」的證據：trailer 點名印 `<sha9>`，只靠任務 `**Covers:**` 歸來印 `<sha9> (Covers)`（Global Constraints）。

**Covers:** R10, R11, R14
**Components:** none
**Flows:** none
**Files:**
- Modify: `lib/taskcard.js` — 新增 `newestReport`、`trailedOf`、`promiseRows`、`evidencePath`、`promisesOf`、`owedLink`、`owedOf`；`SECTIONS` 加兩列、Commit 改 folded、`WHEN` 改；`cardInputs` 加 `promises`、`todos`；`cardMd` 印兩節；`module.exports` 加 `promiseRows`、`evidencePath`、`owedOf`、`owedLink`
- Modify: `docs/90-agent/reference/task-card.md` — 表加兩列、Commit 改 folded、when 欄、卡頭段、刪「在等 land-23」
- Modify: `docs/02-architecture/users.md` — `## Jobs` 加第四件「事後確認」，`## Success` 加一列
- Test: `tests/task-card-promises.test.js`
- Test: `tests/card-md.test.js` — :68 的標題列加兩節
- Read: `tests/users-doc-scale.test.js` — :25-26 要 `## Jobs` 恰好三個 `^\d+\. ` 列，所以第四件寫成清單項，不編號
- Read: `lib/docs.js` — `bucketFor(projectRoot, 'records') → { rel, declared, row }`（:274-280），scripts/record.js:172-174 `recordsRel` 用它定 records 目錄
- Read: `scripts/record.js` — `fileClosing` 以 `handoff.dirFor` 的目錄名 `task-<stamp>` 當 records 下的 slug（:769、:776），`cardInputs` 的 `gitDir` 就是它的 `projectRoot`（:773）
- Read: `lib/registry.js` — `todosOf(data)` 回 entry `todo` 裡的字串陣列，沒有回 `[]`（:1462-1464、:1069-1072）；`todo` 是 `task.js start --todo` 記下這個任務要關的 TODO id（scripts/task.js:227-235、:706）

**Interfaces:**
- Consumes: Task 1 的 `c.status: { state, stage, reason, last }`、`c.session: string`；共用介面 `dirFor(root, data)`（N；回 `<base>/.fankeel/build/task-<stamp>`，lib/handoff.js:85-91）；`reqsOf(specText) → [{ id, text, section, struck }]`（B；lib/plantasks.js:715-740，只讀 `## N.` 段落下的 `- R<n>`／`- ~~R<n> …~~`）；`threadOf(root, stamp) → { state, reqs: [{ id, text, commits: [{ sha, subject }], evidence: [{ claim, proof }] }] }`（J2，形狀不變；lib/thread.js:246-308，劃掉的 R 不在裡面，commit 依 trailer、否則依 Covers 歸屬 :276，trailer 格式 `FORMAT` :179，git 跑不起來時丟 :210）；`record.js` 寫卡時機（F1，schema 頁的 `## When a card is written` 照它寫）
- Produces: `promiseRows(reqs, why, byId, verify, trailed) → [{ id: string, state: '有實跑' | '只有 commit' | '沒做' | '劃掉', text: string, proof: string }]`（`verify`：verify 報告的 repo 相對路徑或 null；`trailed`：有 `Fankeel-Req` trailer 的 sha 的 Set）；`evidencePath(gitDir, data, report) → '<records>/task-<stamp>/<report>' | null`；`owedLink(s) → s | '無'`；`owedOf(c) → [{ who: '你' | 'agent', what: string, link: string }]`（`c.todos` 第一個 owedLink 收的 TODO id 當沒有關卡連結的列的連結）；`cardInputs(...)` 回傳多了 `promises: Array<上面那列> | { error: string }`、`todos: string[]`；card.md 多 `## 做到了沒`、`## 還欠` 兩節，形狀見共用介面 `card.md ## 做到了沒`、`card.md ## 還欠`。

**Dispatch:** implementer, sonnet — 計畫帶了全部程式碼，照抄加測試。

1. 寫會紅的測試。新檔 `tests/task-card-promises.test.js`：

```js
'use strict';
// R10, R11, R14 (docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §3): the card answers, per promise,
// whether it was run, only committed, not done or struck, and lists what is still owed and by whom.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const { dirFor } = require('../lib/handoff.js');
const { SECTIONS, cardMd, cardInputs, promiseRows, evidencePath, owedOf, owedLink } = require('../lib/taskcard.js');

const REQS = [
    { id: 'R1', text: '推播失敗要重試三次', struck: false },
    { id: 'R2', text: '失敗寫進紀錄', struck: false },
    { id: 'R3', text: '改用英文表頭', struck: true },
    { id: 'R4', text: '手機也看得到', struck: false },
];
const BY_ID = new Map([
    ['R1', { evidence: [{ claim: '重試三次', proof: 'tests/push.test.js 3 pass' }], commits: [{ sha: 'abc1234def5678' }] }],
    ['R2', { evidence: [], commits: [{ sha: 'fed9876abc5432' }] }],
]);
const WHY = new Map([['R3', '使用者在 design 關卡選了保留中文']]);
const TRAILED = new Set(['fed9876abc5432']);
const BASE = { task: '對帳', ask: '照做', tasks: 1, decisions: [], rows: [], intercepts: { total: 0, byRule: [] }, commits: [], files: [] };
// 共用介面 `card.md ## 做到了沒`: the proof of 有實跑 is repo-relative, under the records directory of the task.
const VERIFY = 'docs/90-agent/records/task-20261129T010000/verify-2.md';

test('promiseRows: 有實跑 links the verify report, 只有 commit gives the sha, 劃掉 its reason, the rest 沒做', () => {
    assert.deepEqual(promiseRows(REQS, WHY, BY_ID, VERIFY, TRAILED), [
        { id: 'R1', state: '有實跑', text: '推播失敗要重試三次', proof: VERIFY },
        { id: 'R2', state: '只有 commit', text: '失敗寫進紀錄', proof: 'fed9876ab' },
        { id: 'R3', state: '劃掉', text: '改用英文表頭', proof: '使用者在 design 關卡選了保留中文' },
        { id: 'R4', state: '沒做', text: '手機也看得到', proof: '無' },
    ]);
    assert.equal(promiseRows(REQS, WHY, BY_ID, null, TRAILED)[0].proof, 'tests/push.test.js 3 pass', 'no verify report: the evidence row itself');
    assert.equal(promiseRows([{ id: 'R9', text: 'x', struck: true }], new Map(), new Map(), null, new Set())[0].proof, '沒寫原因');
});

test('R10: evidencePath names the verify report under the records bucket\'s task-<stamp>, repo-relative', () => {
    const dir = tmp('fankeel-card-promises-');
    const data = { started: '2026-11-29T01:00:00.000Z' };
    assert.match(evidencePath(dir, data, 'verify-2.md'), /^docs\/(?:90-agent\/)?records\/task-20261129T010000\/verify-2\.md$/);
    assert.equal(evidencePath(dir, data, null), null, 'no verify report filed');
    assert.equal(evidencePath(dir, {}, 'verify.md'), null, 'no started: no stamp');
});

test('R10: a commit that reached the promise only by its task\'s Covers line says so', () => {
    assert.equal(promiseRows(REQS, WHY, BY_ID, null, new Set())[1].proof, 'fed9876ab (Covers)');
    const both = new Map([['R2', { evidence: [], commits: [{ sha: '1111111aaaa' }, { sha: 'fed9876abc5432' }] }]]);
    assert.equal(promiseRows([REQS[1]], WHY, both, null, TRAILED)[0].proof, 'fed9876ab', 'a trailer-named commit is preferred');
});

test('cardMd: 做到了沒 rows in the 共用介面 shape, then 還欠 by who', () => {
    const c = Object.assign({}, BASE, {
        promises: promiseRows(REQS, WHY, BY_ID, VERIFY, TRAILED),
        status: { state: 'stopped', stage: 'verify', reason: '等實機驗收', last: { header: 'verify', picked: 'Stay in Verify' } },
        session: 'aaaaaaaa-1111-2222',
        rows: [{ stage: 'verify', date: '2026-11-29', minutes: 3, cost: '—', report: 'verify.md', filed: false }],
    });
    const text = cardMd(c);
    assert.match(text, /^## 做到了沒\n\n- R1｜有實跑｜推播失敗要重試三次｜docs\/90-agent\/records\/task-20261129T010000\/verify-2\.md\n- R2｜只有 commit｜失敗寫進紀錄｜fed9876ab\n- R3｜劃掉｜改用英文表頭｜使用者在 design 關卡選了保留中文\n- R4｜沒做｜手機也看得到｜無\n\n## 還欠\n/m);
    const owed = text.split('\n## 還欠\n\n')[1].split('\n\n')[0].split('\n');
    assert.deepEqual(owed, [
        '- agent｜R2 只有 commit，補一次實跑：失敗寫進紀錄｜無',
        '- 你｜R4 沒做，決定要做還是劃掉：手機也看得到｜[關卡](#/work/aaaaaaaa/gate)',
        '- agent｜verify.md 還沒寫｜無',
        '- 你｜停在 verify：等實機驗收｜[關卡](#/work/aaaaaaaa/gate)',
    ]);
});

test('R11: owedLink keeps the four link forms and turns anything else into 無', () => {
    for (const ok of ['inject-8', 'pane-38', 'gate', 'design 關卡', '[關卡](#/work/aaaaaaaa/gate)', 'docs/90-agent/todo/inject-8.md', 'lib/taskcard.js']) {
        assert.equal(owedLink(ok), ok, ok);
    }
    for (const bad of ['#/work/aaaaaaaa/gate', 'https://example.com/x', '/abs/path.md', 'F:/ymlab/x.md', '[關卡](https://x)', 'fed9876ab', '', null, undefined]) {
        assert.equal(owedLink(bad), '無', String(bad));
    }
});

test('R11: every link owedOf gives is one of the four forms or 無', () => {
    const c = Object.assign({}, BASE, {
        promises: promiseRows(REQS, WHY, BY_ID, null, new Set()),
        status: { state: 'unrecorded', stage: 'land', reason: null, last: null },
        session: 'bbbbbbbb-2222',
        rows: [{ stage: 'land', date: '2026-11-29', minutes: 1, cost: '—', report: 'land.md', filed: false }],
    });
    const links = owedOf(c).map((o) => o.link);
    assert.ok(links.length >= 3);
    for (const l of links) assert.ok(l === '無' || owedLink(l) === l, l);
    assert.equal(owedOf(Object.assign({}, c, { session: '' })).filter((o) => o.who === '你').every((o) => o.link === '無'), true, 'no session: no gate link');
});

test('R11: a task that closes a TODO links it on every row no gate link covers', () => {
    const c = Object.assign({}, BASE, {
        promises: promiseRows(REQS, WHY, BY_ID, null, TRAILED),
        status: { state: 'landed', stage: 'land', reason: null, last: null }, session: 'aaaaaaaa-1111',
        todos: ['not an id', 'inject-8', 'pane-38'],
        rows: [{ stage: 'verify', date: '2026-11-29', minutes: 3, cost: '—', report: 'verify.md', filed: false }],
    });
    assert.deepEqual(owedOf(c).map((o) => o.who + '｜' + o.link), ['agent｜inject-8', '你｜inject-8', 'agent｜inject-8'], 'landed: no gate, the first TODO id');
    const open = Object.assign({}, c, { status: { state: 'stopped', stage: 'verify', reason: null, last: null } });
    assert.deepEqual(owedOf(open).map((o) => o.link), ['inject-8', '[關卡](#/work/aaaaaaaa/gate)', 'inject-8', '[關卡](#/work/aaaaaaaa/gate)'], 'open: 你 goes to the gate, agent to the TODO');
    assert.ok(cardMd(open).includes('- agent｜R2 只有 commit，補一次實跑：失敗寫進紀錄｜inject-8'));
    assert.equal(owedOf(Object.assign({}, c, { todos: ['not an id'] })).every((o) => o.link === '無'), true, 'no id that owedLink keeps: 無');
});

test('owedOf: a landed task owes nothing for its stop, and gives no gate link', () => {
    const c = Object.assign({}, BASE, {
        promises: [{ id: 'R4', state: '沒做', text: '手機也看得到', proof: '無' }],
        status: { state: 'landed', stage: 'land', reason: null, last: null }, session: 'aaaaaaaa-1111',
    });
    assert.deepEqual(owedOf(c), [{ who: '你', what: 'R4 沒做，決定要做還是劃掉：手機也看得到', link: '無' }]);
});

test('no R bullets: one line 這個任務沒有列出承諾; nothing owed: one line 沒有還欠', () => {
    const text = cardMd(Object.assign({}, BASE, { promises: [], status: { state: 'landed', stage: 'land', reason: null, last: null } }));
    assert.match(text, /^## 做到了沒\n\n這個任務沒有列出承諾\n\n## 還欠\n\n沒有還欠\n\n## 決定$/m);
    assert.match(cardMd(BASE), /^## 做到了沒\n\n這個任務沒有列出承諾$/m, 'a caller that never set promises');
    assert.match(cardMd(Object.assign({}, BASE, { promises: { error: 'git log failed' } })), /^- 讀不到承諾的證據：git log failed$/m);
});

test('a long promise is clipped in 還欠, never in 做到了沒', () => {
    const long = '把站規則、ALWAYS 與表頭三處的模糊原則句全部改寫成可檢查的規則並附上測試行號，再寫進 verify 的 R 表';
    const c = Object.assign({}, BASE, { promises: [{ id: 'R21', state: '只有 commit', text: long, proof: 'abc123456' }] });
    assert.ok(cardMd(c).includes('- R21｜只有 commit｜' + long + '｜abc123456'));
    assert.equal(owedOf(c)[0].what, 'R21 只有 commit，補一次實跑：' + long.slice(0, 40) + '…');
});

test('cardInputs: design.md in the build directory gives the rows; a struck one keeps its reason', () => {
    const dir = tmp('fankeel-card-promises-');
    const data = { task: '對帳', started: '2026-11-29T01:00:00.000Z', route: ['design', 'build'], stage: 'build', moves: [] };
    const hand = dirFor(dir, data);
    fs.mkdirSync(hand, { recursive: true });
    fs.writeFileSync(path.join(hand, 'design.md'), '# d\n\n## 1. 推播\n\n- R1 推播失敗要重試三次\n- ~~R2 改用英文表頭~~ — 使用者說不做\n');
    fs.writeFileSync(path.join(hand, 'design-2.md'), '# d\n\n## 1. 推播\n\n- R1 推播失敗要重試三次\n- R2 失敗寫進紀錄\n- ~~R3 改用英文表頭~~ — 使用者說不做\n');
    const got = cardInputs(dir, dir, 'aaaaaaaa-1111', data, () => '');
    assert.deepEqual(got.promises, [
        { id: 'R1', state: '沒做', text: '推播失敗要重試三次', proof: '無' },
        { id: 'R2', state: '沒做', text: '失敗寫進紀錄', proof: '無' },
        { id: 'R3', state: '劃掉', text: '改用英文表頭', proof: '使用者說不做' },
    ], 'the newest lap, design-2.md');
    assert.deepEqual(cardInputs(tmp('fankeel-card-promises-'), dir, 'aaaaaaaa-1111', data, () => '').promises, [], 'no design.md: no rows');
    assert.deepEqual(got.todos, [], 'no todo on the entry');
    assert.deepEqual(cardInputs(dir, dir, 'aaaaaaaa-1111', Object.assign({}, data, { todo: ['inject-8', ' '] }), () => '').todos, ['inject-8'], 'registry.todosOf');
});

test('R14: SECTIONS puts 做到了沒 and 還欠 after 要求, both default; Commit is folded', () => {
    assert.deepEqual(SECTIONS.map((s) => s.heading), ['要求', '做到了沒', '還欠', '決定', '各站', '攔截', 'Commit', '檔案']);
    const shown = Object.fromEntries(SECTIONS.map((s) => [s.heading, s.shown]));
    assert.equal(shown['做到了沒'], 'default');
    assert.equal(shown['還欠'], 'default');
    assert.equal(shown.Commit, 'folded');
    assert.deepEqual(cardMd(BASE).split('\n').filter((l) => l.startsWith('## ')).map((l) => l.slice(3)), SECTIONS.map((s) => s.heading));
});

test('R14: users.md names the fourth job, confirming after a task ends, unnumbered beside the three', () => {
    const text = fs.readFileSync(path.join(__dirname, '..', 'docs', '02-architecture', 'users.md'), 'utf8').replace(/\r\n/g, '\n');
    const jobs = text.split('\n## Jobs\n')[1].split('\n## ')[0];
    assert.match(jobs, /^- Confirm — /m);
    assert.match(text.split('\n## Success\n')[1].split('\n## ')[0], /^\| 4 confirm \| /m);
    assert.doesNotMatch(fs.readFileSync(path.join(__dirname, '..', 'docs', '90-agent', 'reference', 'task-card.md'), 'utf8'), /land-23/);
});
```

2. 改 `tests/card-md.test.js`:68，標題列加上兩節：

```js
    assert.deepEqual(heads, ['## 要求', '## 做到了沒', '## 還欠', '## 決定', '## 各站', '## 攔截', '## Commit', '## 檔案']);
```

3. 跑它，看它紅。

```sh
node --test tests/task-card-promises.test.js tests/card-md.test.js
```

Expected: 全紅或大半紅——`promiseRows`／`owedOf`／`owedLink` 不是函式、SECTIONS 只有六列、users.md 沒有 `- Confirm — `、card-md 的標題列少兩節。

4. 寫實作。在 `lib/taskcard.js`，把 :467-480（`// land-23: the card's sections ...` 到 `];`）換成：

```js
// land-23, R14: the card's sections, one row each, in the order cardMd prints them.
// docs/90-agent/reference/task-card.md carries the same rows and
// tests/task-card-schema.test.js holds the two together. `shown` is what a
// reader puts on the first screen (`default`) or behind a fold (`folded`);
// every section is always written, 無 where it has nothing.
const WHEN = 'task.js land; land.js clean; task.js down';
const SECTIONS = [
    { heading: '要求', by: 'record.fields.ask (record.js write), else the task name', when: WHEN, required: true, shown: 'default' },
    { heading: '做到了沒', by: 'promisesOf: the R bullets of design.md, lib/thread.js commits and evidence', when: WHEN, required: true, shown: 'default' },
    { heading: '還欠', by: 'owedOf: promises neither run nor struck, reports not written, the stop', when: WHEN, required: true, shown: 'default' },
    { heading: '決定', by: 'handoff.answeredOf, the transcript design gates, then d.gates', when: WHEN, required: true, shown: 'default' },
    { heading: '各站', by: 'stageRows: registry moves, spend and burn', when: WHEN, required: true, shown: 'folded' },
    { heading: '攔截', by: 'intercepts.summary for task-<stamp>', when: WHEN, required: true, shown: 'folded' },
    { heading: 'Commit', by: 'git log by the Fankeel-Task trailer', when: WHEN, required: true, shown: 'folded' },
    { heading: '檔案', by: 'git log --name-only by the same trailer', when: WHEN, required: true, shown: 'folded' },
];
```

5. 在 `lib/taskcard.js`，`filedRows`（:278-285）之後加：

```js
// The newest lap of a stage's report in the task's build directory — `design.md` is lap 1, `design-2.md`
// lap 2 — as lib/thread.js handoffOf reads it. null when there is none.
function newestReport(dir, stage) {
    const re = new RegExp('^' + stage + '(?:-(\\d+))?\\.md$');
    let names;
    try { names = fs.readdirSync(dir); } catch (e) { return null; }
    let best = null;
    let lap = 0;
    for (const name of names) {
        const m = re.exec(name);
        const n = m ? Number(m[1] || 1) : 0;
        if (n > lap) { lap = n; best = name; }
    }
    if (!best) return null;
    try { return fs.readFileSync(path.join(dir, best), 'utf8'); } catch (e) { return null; }
}

// R10: which of these commits carry a Fankeel-Req trailer. lib/thread.js gives a commit to the ids its trailer
// names, else to its task's Covers ids, and keeps no trailer in the row; a commit with any trailer was named by it.
// Same trailer format as lib/thread.js FORMAT. Throws when git does not run (promisesOf catches it).
function trailedOf(root, shas) {
    const out = new Set();
    if (!shas.length) return out;
    const raw = require('node:child_process').execFileSync('git', ['-C', root, 'show', '-s', '--no-color', '--format=%x1e%H%x1f%(trailers:key=Fankeel-Req,valueonly,separator=%x2C)', ...shas], {
        windowsHide: true, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, LC_ALL: 'C' },
    });
    for (const chunk of raw.split('\x1e').slice(1)) {
        const [sha, req] = chunk.split('\x1f');
        if (sha && String(req || '').trim()) out.add(sha.trim());
    }
    return out;
}

// R10: one row per promise of design.md, in its order. reqs: plantasks.reqsOf; why: id → the reason a struck
// line gives after its `~~`; byId: lib/thread.js threadOf's reqs by id; verify: the newest verify report the
// card has filed, or null; trailed: the shas with a Fankeel-Req trailer. Evidence in verify's
// `| R | 主張 | 證據 |` table is 有實跑, a commit alone 只有 commit — `<sha9>` when its trailer names the id,
// `<sha9> (Covers)` when it reached the id only through its task's Covers line.
function promiseRows(reqs, why, byId, verify, trailed) {
    return reqs.map((r) => {
        const text = flat(r.text);
        if (r.struck) return { id: r.id, state: '劃掉', text, proof: flat(why.get(r.id)) || '沒寫原因' };
        const t = byId.get(r.id);
        if (t && Array.isArray(t.evidence) && t.evidence.length) return { id: r.id, state: '有實跑', text, proof: verify || flat(t.evidence[0].proof) || '證據表' };
        if (t && Array.isArray(t.commits) && t.commits.length) {
            const named = t.commits.find((c) => trailed.has(c.sha));
            const sha = (c) => String(c.sha || '').slice(0, 9);
            return { id: r.id, state: '只有 commit', text, proof: named ? sha(named) : sha(t.commits[0]) + ' (Covers)' };
        }
        return { id: r.id, state: '沒做', text, proof: '無' };
    });
}

// `- ~~R3 改用英文表頭~~ — 使用者說不做`: the id and what follows the dash.
const STRUCK_WHY = /^-\s+~~(R\d+)\s.*?~~\s*[—-]+\s*(\S.*)$/;

// R10 (共用介面 `card.md ## 做到了沒`): the verify report as a repo-relative path, where the card files it —
// the records bucket (scripts/record.js recordsRel: docs.bucketFor(projectRoot, 'records').rel) and the
// task-<stamp> slug fileClosing gives it. gitDir is fileClosing's projectRoot. null with no report or no stamp.
function evidencePath(gitDir, d, report) {
    const stamp = stampOf(d);
    if (!stamp || !report) return null;
    let rel;
    try { rel = docs.bucketFor(gitDir, 'records').rel; } catch (e) { return null; }
    return String(rel).replace(/\\/g, '/').replace(/\/+$/, '') + '/task-' + stamp + '/' + report;
}

// R10's input: design.md's R bullets from the task's build directory, joined to lib/thread.js. [] when there is
// no design.md or it has no R bullet; { error } when the thread cannot be read (git did not run), so a promise is
// never printed 沒做 for want of a git call.
function promisesOf(root, gitDir, d, rows) {
    let dir = null;
    try { dir = handoff.dirFor(root, d); } catch (e) { dir = null; }
    const text = dir ? newestReport(dir, 'design') : null;
    if (text === null) return [];
    const reqs = require('./plantasks.js').reqsOf(text);
    if (!reqs.length) return [];
    const why = new Map();
    for (const raw of text.split(/\r?\n/)) {
        const m = STRUCK_WHY.exec(raw.trim());
        if (m) why.set(m[1], m[2].trim());
    }
    const byId = new Map();
    let trailed;
    try {
        const base = path.resolve(dir, '..', '..', '..');
        const thread = require('./thread.js').threadOf(base, path.basename(dir).slice('task-'.length));
        for (const r of thread.reqs) if (/^R\d+$/.test(r.id)) byId.set(r.id, r);
        const shas = [...new Set([...byId.values()].flatMap((r) => (r.commits || []).map((c) => c.sha)).filter(Boolean))];
        trailed = trailedOf(base, shas);
    } catch (e) { return { error: flat(e && e.message) || 'thread unreadable' }; }
    const report = rows.filter((r) => r.stage === 'verify' && r.filed === true).map((r) => r.report).pop() || null;
    return promiseRows(reqs, why, byId, evidencePath(gitDir, d, report), trailed);
}

// R11: a 還欠 link is one of four forms (索引 共用介面): a TODO id, `gate` or words ending 關卡,
// `[字](#/…)`, or a repo-relative file path. Anything else is 無.
const OWED_LINKS = [
    /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*-\d+$/,
    /^gate$|關卡$/,
    /^\[[^\]\n]+\]\(#\/[^)\s]*\)$/,
    /^(?![A-Za-z]:)(?!\/)[\w.-]+(?:\/[\w.-]+)*\.[A-Za-z0-9]+$/,
];
function owedLink(s) {
    return typeof s === 'string' && OWED_LINKS.some((re) => re.test(s)) ? s : '無';
}

// R11: what is still owed, and who moves next. A promise only committed: agent runs it. One not done: you
// decide to do it or strike it. A report not written: agent. A task that did not land: you, at its gate.
// R11's TODO link: c.todos is the registry's `todo` (task.js start --todo), the entries this task closes, so what
// it still owes is theirs; the first id owedLink keeps goes on every row with no gate link, else 無.
const OWED_TEXT = 40;
const clipped = (s) => (s.length > OWED_TEXT ? s.slice(0, OWED_TEXT) + '…' : s);
function owedOf(c) {
    const s = c.status || null;
    const open = Boolean(s && s.state !== 'landed');
    const gate = owedLink(open && typeof c.session === 'string' && c.session ? '[關卡](#/work/' + c.session.slice(0, 8) + '/gate)' : null);
    const todo = owedLink((Array.isArray(c.todos) ? c.todos : []).find((t) => owedLink(t) === t) || null);
    const mine = gate !== '無' ? gate : todo;
    const out = [];
    for (const p of Array.isArray(c.promises) ? c.promises : []) {
        if (p.state === '只有 commit') out.push({ who: 'agent', what: p.id + ' 只有 commit，補一次實跑：' + clipped(flat(p.text)), link: todo });
        else if (p.state === '沒做') out.push({ who: '你', what: p.id + ' 沒做，決定要做還是劃掉：' + clipped(flat(p.text)), link: mine });
    }
    for (const r of Array.isArray(c.rows) ? c.rows : []) {
        if (r.filed === false && !r.pathError) out.push({ who: 'agent', what: r.report + ' 還沒寫', link: todo });
    }
    if (open) {
        const where = s.state === 'unrecorded' ? '收尾沒記錄' : '停在 ' + (flat(s.stage) || '無');
        out.push({ who: '你', what: where + '：' + (s.reason ? flat(s.reason) : '沒寫原因'), link: gate });
    }
    return out;
}
```

6. 在 `lib/taskcard.js` `cardInputs`：把 Task 1 留下的 `rows: filedRows(root, d, stageRows(d, end)),` 這一列移到回傳之前算成變數。在 `const end = ...` 下一行加：

```js
    const rows = filedRows(root, d, stageRows(d, end));
```

並把 `lib/taskcard.js` 回傳物件裡那一列換成 `rows,`，再在 `rows,` 下一行加（`registry` 已在檔頭 require，lib/taskcard.js:8）：

```js
        promises: promisesOf(root, gitDir, d, rows),
        // R11: the TODO ids the task closes, for 還欠's links.
        todos: registry.todosOf(d),
```

7. 在 `lib/taskcard.js` `cardMd`：把 `out.push('## 要求', '', flat(c.ask) || none, '', '## 決定', '');` 換成：

```js
    out.push('## 要求', '', flat(c.ask) || none, '', '## 做到了沒', '');
    // R10: one row per promise; a task with none says so on one line.
    if (c.promises && !Array.isArray(c.promises) && c.promises.error) out.push('- 讀不到承諾的證據：' + flat(c.promises.error));
    else if (Array.isArray(c.promises) && c.promises.length) for (const p of c.promises) out.push('- ' + p.id + '｜' + p.state + '｜' + flat(p.text) + '｜' + flat(p.proof));
    else out.push('這個任務沒有列出承諾');
    // R11: who moves next on each thing still owed; the link is owedLink's, one of four forms or 無.
    out.push('', '## 還欠', '');
    const owed = owedOf(c);
    if (owed.length) for (const o of owed) out.push('- ' + o.who + '｜' + flat(o.what) + '｜' + owedLink(o.link));
    else out.push('沒有還欠');
    out.push('', '## 決定', '');
```

並把 `lib/taskcard.js` 最末的 `module.exports` 換成：

```js
module.exports = { cardOf, linesOf, find, cardFor, settled, persist, stageRows, cardInputs, cardMd, blocksFor, SECTIONS, promiseRows, evidencePath, owedOf, owedLink };
```

8. 改 schema 頁。在 `docs/90-agent/reference/task-card.md`，把 `## When a card is written` 到檔尾（:15-46）整段換成：

```md
## When a card is written

- `task.js land` — the land is recorded, then the card is written and committed.
- `land.js clean` — written again, so a land report written after `task.js land` is filed too; only what changed is said.
- `task.js down` — every stand-down, at any stage, writes the card again and files the `land.md` that exists at that moment beside it. A second write of the same card is `unchanged`.

## Above the sections

- `# 任務卡：<task>` — the task name.
- `狀態：已收尾` | `狀態：停在 <stage>` | `狀態：收尾沒記錄` — 已收尾 when the registry has a land record and `land.md` exists; 收尾沒記錄 at land with no land record; else the stage the task stopped at. It replaces the old `land: not recorded` line.
- `停下原因：<reason>` — only when not 已收尾: what `task.js down --reason` was given, else `沒寫原因`.
- `最後一題：<header>→<picked>` — only when not 已收尾: the newest gate, from the transcript, else from the registry's `gates`; `未回` when it was never answered, `無` with no gate.
- `總耗時：<span>　拆出任務：<n> 個` — the sum of the stage rows, and the task count from the plan report (`無` with no plan stage, `讀不到` when the report cannot be read).

Under the `## 各站` table, beside `收尾距離`, `設計重來：<n> 次（停留|退回）` when the route has design: `lib/redocount.js` `redoCount`, the `Stay in Design` answers (停留) or the returns to design in `moves` (退回).

## Sections

`shown` is what a reader of the card puts on the first screen (`default`) or behind a fold (`folded`). Every section is always written; one with nothing in it says `無`, except the two below that say it in words.

| section | produced by | when | required | shown |
|---|---|---|---|---|
| `## 要求` | record.fields.ask (record.js write), else the task name | task.js land; land.js clean; task.js down | yes | default |
| `## 做到了沒` | promisesOf: the R bullets of design.md, lib/thread.js commits and evidence | task.js land; land.js clean; task.js down | yes | default |
| `## 還欠` | owedOf: promises neither run nor struck, reports not written, the stop | task.js land; land.js clean; task.js down | yes | default |
| `## 決定` | handoff.answeredOf, the transcript design gates, then d.gates | task.js land; land.js clean; task.js down | yes | default |
| `## 各站` | stageRows: registry moves, spend and burn | task.js land; land.js clean; task.js down | yes | folded |
| `## 攔截` | intercepts.summary for task-<stamp> | task.js land; land.js clean; task.js down | yes | folded |
| `## Commit` | git log by the Fankeel-Task trailer | task.js land; land.js clean; task.js down | yes | folded |
| `## 檔案` | git log --name-only by the same trailer | task.js land; land.js clean; task.js down | yes | folded |

`## 做到了沒` has one row per `- R<n>` of the task's design.md, `- R<n>｜<state>｜<promise>｜<proof>`. The state is 有實跑 when a verify evidence table (`| R | 主張 | 證據 |`) names the id, and the proof is that verify report's repo-relative path in the records directory, `<records>/task-<stamp>/verify-<n>.md`; 只有 commit when only a commit reaches it, and the proof is its sha — `<sha9>` when the commit's `Fankeel-Req` trailer names the id, `<sha9> (Covers)` when the commit has no trailer and reached the id through its task's `**Covers:**` line; 劃掉 for `- ~~R<n> …~~ — <why>`, with the why; else 沒做. A design with no `R` bullet prints `這個任務沒有列出承諾`. Commit moved behind the fold: a commit shows the code changed, not that the promise was met.

`## 還欠` has one row per thing still owed, `- <你|agent>｜<what>｜<link>`: a promise only committed (agent), one not done (你, to do or strike), a stage report not written (agent), and the stop of a task that did not land (你, linked to `[關卡](#/work/<id8>/gate)`). A row with no gate link takes the first TODO id the task closes (the registry's `todo`, from `task.js start --todo`). A link is one of four forms — a TODO id, `gate` or words ending in 關卡, `[text](#/…)`, a repo-relative file path — else `無`. With none it prints `沒有還欠`.

## Old cards

Cards written before this page are not rewritten. `parseCardMd` (lib/gatepage.js) reads any card by its `##` headings and ignores the lines above the first one, so an old card and one with the `狀態：` head read the same, and an old card reads the two new sections as empty.
```

9. 改 users.md。在 `docs/02-architecture/users.md` 的 `## Jobs`，`3. Answer — ...` 那一列之後加一個空行和：

```md
Once a task has ended, a fourth, not every time:

- Confirm — open the task's card and see, on its first screen, whether it landed or where it stopped and why, each promise as 有實跑, 只有 commit, 沒做 or 劃掉, and what is still owed and by whom (`docs/90-agent/reference/task-card.md`).
```

並在 `## Success` 表的 `| 3 answer | ... |` 列之後加：

```md
| 4 confirm | the card's first screen holds 狀態, every `R` promise with its state and the 還欠 list, at 0 scrolls at 1440×900 for a task of up to 6 promises; a task with no `R` says 這個任務沒有列出承諾 |
```

10. 跑它，看它綠。

```sh
node --test tests/task-card-promises.test.js tests/card-md.test.js tests/task-card-schema.test.js tests/taskcard-gap.test.js tests/taskcard-worktree.test.js tests/users-doc-scale.test.js tests/users-doc.test.js tests/down-card.test.js
```

Expected: 全綠。

11. Commit。

```sh
node scripts/commit.js --req R10,R11,R14 -m "feat: card says 做到了沒 per promise and 還欠 by who; Commit folds; users.md adds 事後確認"
```

## Coverage

| R | promise | task |
|---|---|---|
| R9 | 卡頭第一行 `狀態：已收尾｜停在 <stage>｜收尾沒記錄`。已收尾＝registry 有 `land` 紀錄且 land.md 存在 | Task 1（卡頭；`--reason` 旗標是 F1） |
| R10 | `## 做到了沒` 節：每個 design.md 裡的 `- R<n>` 一列，狀態四種——有實跑（verify 證據表的 R 欄有它） | Task 2 |
| R11 | `## 還欠` 節：R10 裡不是「有實跑」也不是「劃掉」的項、還沒寫的站報告、停下原因 | Task 2 |
| R14 | 決定節補進 design 站的回答（現在 records 的卡沒有任何 `- design：` 列）。`## 做到了沒`、`## 還欠` 加進 SECTIONS | Task 1（design 的回答）, Task 2（SECTIONS、schema 頁、users.md、card-md 標題列） |
