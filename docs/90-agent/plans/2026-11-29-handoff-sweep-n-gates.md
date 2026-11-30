---
status: design-intent
last_verified: 2026-11-29
---

# 盤點後交棒 N gates — 關卡留存 Implementation Plan

**Goal:** 同一站每答一題就在 `<stage>-answer.md` 追加一段（題目、選項、選了什麼、答題時間、誰答的），讀答案的人照舊拿到最新一次；gate 頁在目前這題下方列出本任務過去所有關卡，新的在上。
**Architecture:** `writeAnswer`（lib/handoff.js:961）只對檔名結尾 `-answer.md` 的檔改成「讀出既有各次寫入、補上這次、整檔重寫」；每次寫入是一組 `## <ISO> <header>` 段加一個 `~~~json answer` 原文區塊，原文就是呼叫者傳進來的字串，所以 `readAnswer(file)` 取最後一個原文區塊 parse，就是改版前整檔 parse 的同一個物件。`answersSince`、`answeredOf`、`handedOffSince` 從 `readObject` 換成 `readAnswer`；新函式 `gateHistory(root, data)` 把路線上每一站每一輪的段攤平、依時間由新到舊，交給 station 的 detail（`history`：lib/station.js 的 focusOf 與 gather 的列都帶，`serializeDetail` 放進 detail 腳本），GatePage 讀 `detail.history` 畫「過去的關卡」；lib/station-v3-card.js 的 `lastAnswerOf` 也改讀 `readAnswer`。其他檔名（`-pending.json`、`-answer.miss.json`、`-answer.by.json`、asked 標記）照舊覆寫。
**Tech Stack:** Node >=22.13（package.json `engines`），CommonJS，`node:test`；station-ui 是 React 19.3.1、TypeScript 7.0.2、vitest 5.1.0、@testing-library/react。
**Spec:** [2026-11-29-handoff-sweep-design.md](2026-11-29-handoff-sweep-design.md)
**Planned at:** 8c5cc0390

## Global Constraints

- lib/ 與 tests/：`'use strict'`、CommonJS、四格縮排，照 lib/handoff.js 與 tests/handoff.test.js 現狀；tests/resume.test.js 是兩格縮排，照它現狀。不加任何 npm 依賴（package.json 沒有 runtime dependencies 可以加）。
- station-ui：兩格縮排、單引號、`@/` 路徑別名，照 station-ui/src/components/GatePage.tsx 與 GatePage.test.tsx 現狀；畫面文字用繁體中文。
- lib/handoff.js 有 1520 行、lib/station.js 有 1617 行，超過 `READ_CAP`（1500，lib/plantasks.js）：Modify 只寫 `lib/handoff.js:200-1520`、`lib/station.js:800-1617` 這兩段。
- 測試暫存目錄一律從 `tests/tmp.js` 拿（tests/handoff.test.js:8），不直接用 `os.tmpdir()`。
- `agentTranscript(transcriptPath, agentId)`（lib/handoff.js:1489-1492）簽名與行為不動：A 組的 hooks/guard.js:22 import 它。
- 共用介面 `readAnswer(file)`、`gateHistory(root, data)` 的形狀照索引 `## 共用介面` 字面：`gateHistory` 每列只有 `{ at, stage, header, question, picked, by, report }`，不多帶鍵。
- 共用介面 `<stage>-answer.md` 追加格式（索引 `## 共用介面`）是本組對 F3 與 land 的承諾，段的五行照字面：`## <ISO 時間> <header>`、`question: `、`options: <label>｜<label>…`（全形 `｜`）、`picked: `、`by: user|handover|away|preanswer`；舊的單段（整檔 JSON）檔照舊讀得出。
- implementer 只跑自己的測試檔；全套由 parent 以 `suite.js --fast` 跑。

## Risks

- 答案檔不再是整檔 JSON，直接讀檔者會讀成 null 或對不上：tests/station-remote.test.js:170 與 tests/resume.test.js:414 的 `JSON.parse(fs.readFileSync(<answer>))` 在 Task 1 一起改成 `readAnswer`；tests/resume-board-changes.test.js:96-97、:106-107 讀 survey-answer.md 斷言整檔以白板改動結尾，新格式整檔以 `~~~` 收尾、白板改動在原文區塊裡，Task 1 改成取最後一個原文區塊再斷言；lib/station-v3-card.js:262 `lastAnswerOf` 在 Task 3 改；lib/gatepage.js:200 `recordAnswer` 歸 I 組（I 依賴 N） — Task 1、Task 3 — Task 1 步驟 4 grep `answer.md`／`answerPath(`，lib、scripts、hooks、tests 裡除上述與 lib/handoff.js 外若有別處，在該任務的 handback 回報（沒有 notes 檔）。
- station 收下網頁的答案時寫一次 `{ answers }`（scripts/station.js:1715），hooks/resume.js 接著把工具回應 `{ questions, answers }` 再寫一次，一題會變兩段 — Task 1 — 上一次寫入沒有 `questions`、這次有、且 `answers` 相同時，這次取代上一次；同一題真的被答兩次（各有 `questions`）照樣是兩段，測試兩案都斷言。
- hooks/resume.js 在 JSON 後面接白板改動（`\n\n` + boardNote，hooks/resume.js:196/217），改版前這種檔 `readObject` 讀不出、answeredOf 丟掉它；`objectOf` 改成整段 parse 不成再取第一個空行前那塊，這種答案從此讀得出；白板改動留在原文區塊尾，不再是整檔結尾 — Task 1 — 這是行為改變，tests/gate-history.test.js 有一案斷言它讀得出，tests/resume-board-changes.test.js 的兩案改讀原文區塊；全套若還有測試靠「讀不出」或「整檔結尾」，parent 在 suite 會看到。
- `by` 從旁邊的 `-answer.by.json` 來（hooks/gate.js:335-358 `markAnswered`，在 PreToolUse 寫、比 resume 早），沒有那一題的條目就是 `user` — Task 1 — 測試有一案放 `answeredBy: 'handover'` 的 by.json。
- GatePage 的 `detail.history` 要 lib/station.js 送：gather 的列帶 `history`、`serializeDetail` 只在它是陣列時放進 detail、focusOf 的 detail 帶它且 memo 命中時重讀（答案檔不在 focusKey 的 stat 裡）— Task 3 — 新測試斷言 focusOf 的 detail 有 `history`、答完一題後 memo 命中仍讀到新的一列、serializeDetail 沒有 history 時不加鍵（舊的 detail 斷言不受影響）。`history` 不是陣列時 GatePage 整節不畫。
- scripts/station.js:1157（沒有 transcript 的 session 走 focusOf 退路）呼叫 `serializeDetail` 時要帶 `history`；這行歸 G2 Task 1（`history: d.history`），本組不改 scripts/station.js — Task 3 — 不另做；G2 沒落地前這條路上的 gate 頁不畫過去的關卡。
- `mainRed(root)` 在 G2 的 lib/mainred.js，G2 還沒落地時模組不存在 — Task 3 — `mainRedOf` 把 require 與呼叫包在 try 裡，沒模組或丟錯都回 `null`；測試用注入的 loader，不靠 G2 的檔。station-data.js 的 `projects[]` 每列多一個 `mainRed` 鍵；tests 裡沒有對 `projects[i]` 整列 deepEqual 的斷言（grep 過）。
- gather 的列多讀一次路線上的答案檔 — Task 3 — 只在 `got`（被要 detail 的那一列）有值時讀，量級是幾個小檔。
- 報告連結用 `#/files?path=<相對路徑>&mode=content`（GatePage.test.tsx:321 md-ref 的同一種），檔案頁能不能開 `.fankeel/build/` 底下的檔沒驗過 — Task 2 — 元件測試只斷言 href；能不能打開留給 verify 在真站點一次。
- 這是一個新畫面區塊，使用者要先看新舊並排才改畫面（記憶「Visual first」）— Task 2 — 區塊放在右欄回答卡正下方、沿用 `gp-sec`／`gp-ch-list` 既有樣式，不新增 CSS；並排截圖留給 verify。

## Task 1: 答案檔逐題追加，讀者照舊拿最新

**Covers:** R23
**Components:** none

**Files:**
- Modify: `lib/handoff.js:200-1520` — `writeAnswer` 對 `-answer.md` 改追加；新增 `objectOf`、`byOf`、`sectionsOf`、`blockText`、`answerBlocks`、`readAnswer`、`answerEntries`、`gateHistory`；`answersSince`、`answeredOf`、`handedOffSince` 改用 `readAnswer`；exports 加三個名字
- Modify: `tests/station-remote.test.js:170` — 改讀 `readAnswer`（就地 require，不動 import 行，讓這檔的讀取量只有一行）
- Modify: `tests/resume.test.js:414` — 改讀 `readAnswer`（同上）
- Test: `tests/resume-board-changes.test.js:96-97, 106-107` — 白板改動的斷言改看最後一個原文區塊
- Read: `lib/json.js` — `readObject`、`readText`（:13、:32），不改
- Read: `lib/plain.js` — `stripPlain`（:283），不改
- Read: `hooks/gate.js` — `markAnswered` 寫的 `-answer.by.json` 形狀（:335-358），不改
- Read: `tests/tmp.js` — 暫存目錄
- Test: `tests/gate-history.test.js`

**Interfaces:**
- Consumes: `readText(file) → string | null`、`readObject(file) → object | null`（lib/json.js）；`stripPlain(text) → string`（lib/plain.js）
- Produces: `readAnswer(file: string) → object | null` — 最新一次寫入的原文 parse 成的物件，舊單段檔就是整檔，沒有檔回 `null`；`answerEntries(file: string) → { at: string, header: string, question: string, options: string[], picked: string, by: string }[]`，舊到新；`gateHistory(root: string, data: object) → { at: string, stage: string, header: string, question: string, picked: string, by: string, report: string | null }[]`（共用介面的形狀），`at` 新到舊，`report` 是相對 `root` 的 posix 路徑或 null；`writeAnswer(file, text)` 簽名不變；`agentTranscript` unchanged
- I 組把 `lib/gatepage.js:200` 換成 `readAnswer`（I 依賴 N）。
- Produces: `<stage>-answer.md` 追加格式（共用介面）——每題一段，接著該次寫入的原文：

  ```text
  ## 2026-11-29T14:22:48.123Z Design -> Plan
  question: Design -> Plan | fankeel : t，要進嗎？
  options: Go to Plan (Recommended)｜Stay in Design
  picked: Go to Plan (Recommended)
  by: user

  ~~~json answer
  { "questions": [...], "answers": {...} }
  ~~~
  ```

  沒有 `answers` 的寫入（`{ "handoff": "terminal" }`）只有原文區塊、沒有段。

Steps:

1. Write the failing test. 新檔 `tests/gate-history.test.js`：

In `tests/gate-history.test.js`, the whole file:

```js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const tmp = require('./tmp.js');
const { answerPath, handoffPath, writeAnswer, readAnswer, answerEntries, answeredOf, answersSince, handedOffSince, gateHistory, agentTranscript } = require('../lib/handoff.js');

const Q = 'Design -> Plan | fankeel : t，要進嗎？';
const QS = [{ question: Q, header: 'Design -> Plan', multiSelect: false, options: [{ label: 'Go to Plan (Recommended)', description: 'a' }, { label: 'Stay in Design', description: 'b' }] }];
const json = (o) => JSON.stringify(o, null, 2) + '\n';
const fixture = () => {
    const root = tmp('fankeel-gate-history-');
    const data = { started: '2026-09-19T09:30:12.345Z', route: ['survey', 'design', 'plan'], stage: 'plan', moves: [['survey', 1], ['design', 2], ['plan', 3]] };
    return { root, data, file: answerPath(root, data, 'design') };
};
const heads = (text) => text.split('\n').filter((l) => l.startsWith('## '));

test('two answers in one stage are two sections, and every reader gets the latest', () => {
    const { root, data, file } = fixture();
    writeAnswer(file, json({ questions: QS, answers: { [Q]: 'Stay in Design' } }));
    writeAnswer(file, json({ questions: QS, answers: { [Q]: 'Go to Plan (Recommended)' } }));
    const text = fs.readFileSync(file, 'utf8');
    assert.equal(heads(text).length, 2);
    for (const h of heads(text)) assert.match(h, /^## \d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z Design -> Plan$/);
    assert.match(text, /^question: Design -> Plan \| fankeel : t，要進嗎？$/m);
    assert.match(text, /^options: Go to Plan \(Recommended\)｜Stay in Design$/m);
    assert.match(text, /^picked: Stay in Design$/m);
    assert.match(text, /^picked: Go to Plan \(Recommended\)$/m);
    assert.equal(text.split('\n').filter((l) => l === 'by: user').length, 2);
    assert.deepEqual(readAnswer(file).answers, { [Q]: 'Go to Plan (Recommended)' });
    assert.deepEqual(answersSince(file, 0), { [Q]: 'Go to Plan (Recommended)' });
    const got = answeredOf(root, data).filter((a) => a.stage === 'design');
    assert.deepEqual(got.map((a) => a.answer), ['Go to Plan (Recommended)']);
    assert.deepEqual(answerEntries(file).map((e) => e.picked), ['Stay in Design', 'Go to Plan (Recommended)']);
});

test('an old single-section file still reads, and the next write keeps it as the first section', () => {
    const { root, data, file } = fixture();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, json({ questions: QS, answers: { [Q]: 'Stay in Design' } }));
    assert.deepEqual(readAnswer(file).answers, { [Q]: 'Stay in Design' });
    assert.deepEqual(answeredOf(root, data).filter((a) => a.stage === 'design').map((a) => a.answer), ['Stay in Design']);
    assert.deepEqual(answerEntries(file).map((e) => [e.header, e.picked, e.by]), [['Design -> Plan', 'Stay in Design', 'user']]);
    writeAnswer(file, json({ questions: QS, answers: { [Q]: 'Go to Plan (Recommended)' } }));
    assert.deepEqual(answerEntries(file).map((e) => e.picked), ['Stay in Design', 'Go to Plan (Recommended)']);
});

test('no answer file reads as null', () => {
    const { file } = fixture();
    assert.equal(readAnswer(file), null);
    assert.deepEqual(answerEntries(file), []);
});

test('the station write and the resume write of one answer are one section', () => {
    const { file } = fixture();
    writeAnswer(file, json({ answers: { [Q]: 'Stay in Design' } }));
    writeAnswer(file, json({ questions: QS, answers: { [Q]: 'Stay in Design' } }));
    assert.equal(heads(fs.readFileSync(file, 'utf8')).length, 1);
    assert.deepEqual(answerEntries(file)[0].options, ['Go to Plan (Recommended)', 'Stay in Design']);
});

test('a question the hook answered on handover is marked by handover', () => {
    const { file } = fixture();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file.replace(/-answer\.md$/, '-answer.by.json'), JSON.stringify({ answers: [{ question: Q, answer: 'Go to Plan (Recommended)', answeredBy: 'handover', at: 1 }] }));
    writeAnswer(file, json({ questions: QS, answers: { [Q]: 'Go to Plan (Recommended)' } }));
    assert.match(fs.readFileSync(file, 'utf8'), /^by: handover$/m);
});

test('a terminal handoff is the latest write: handedOffSince sees it, answersSince does not', () => {
    const { file } = fixture();
    writeAnswer(file, json({ questions: QS, answers: { [Q]: 'Stay in Design' } }));
    writeAnswer(file, JSON.stringify({ handoff: 'terminal' }) + '\n');
    assert.equal(handedOffSince(file, 0), true);
    assert.equal(answersSince(file, 0), null);
    assert.equal(answerEntries(file).length, 1);
});

test('an answer with a board note after its JSON reads', () => {
    const { file } = fixture();
    writeAnswer(file, JSON.stringify({ questions: QS, answers: { [Q]: 'Stay in Design' } }, null, 2) + '\n\n白板改動：pane 標記\n');
    assert.deepEqual(readAnswer(file).answers, { [Q]: 'Stay in Design' });
    assert.match(fs.readFileSync(file, 'utf8'), /白板改動：pane 標記/);
});

test('files that are not an answer file are still overwritten', () => {
    const { root, data } = fixture();
    const pending = answerPath(root, data, 'design').replace(/-answer\.md$/, '-pending.json');
    writeAnswer(pending, '{"a":1}\n');
    writeAnswer(pending, '{"a":2}\n');
    assert.equal(fs.readFileSync(pending, 'utf8'), '{"a":2}\n');
});

test('gateHistory lists every answered gate on the route, newest first, with its report', () => {
    const { root, data } = fixture();
    const survey = answerPath(root, data, 'survey');
    const design = answerPath(root, data, 'design');
    fs.mkdirSync(path.dirname(survey), { recursive: true });
    const block = (at, header, picked) => '## ' + at + ' ' + header + '\nquestion: ' + header + ' ?\noptions: a｜b\npicked: ' + picked + '\nby: user\n\n~~~json answer\n{}\n~~~\n';
    fs.writeFileSync(survey, block('2026-11-29T01:00:00.000Z', 'Survey -> Design', 'a'));
    fs.writeFileSync(design, block('2026-11-29T02:00:00.000Z', 'Design -> Plan', 'b') + '\n' + block('2026-11-29T03:00:00.000Z', 'Design -> Plan', 'a'));
    fs.writeFileSync(handoffPath(root, data, 'survey'), '# survey\n');
    const got = gateHistory(root, data);
    assert.deepEqual(got.map((r) => [r.stage, r.at, r.picked]), [
        ['design', '2026-11-29T03:00:00.000Z', 'a'],
        ['design', '2026-11-29T02:00:00.000Z', 'b'],
        ['survey', '2026-11-29T01:00:00.000Z', 'a'],
    ]);
    assert.deepEqual(Object.keys(got[0]).sort(), ['at', 'by', 'header', 'picked', 'question', 'report', 'stage']);
    assert.equal(got[2].report, '.fankeel/build/task-20260919T093012/survey.md');
    assert.equal(got[0].report, null);
});

test('agentTranscript is unchanged', () => {
    assert.equal(agentTranscript('/c/s.jsonl', 'ab'), path.join('/c/s', 'subagents', 'agent-ab.jsonl'));
    assert.equal(agentTranscript('/c/s.txt', 'ab'), null);
});
```

2. Run it and watch it fail:

```sh
node --test tests/gate-history.test.js
```

Expected: `readAnswer is not a function` 一類的失敗（新名字還沒匯出）。

3. Write the minimal implementation.

In `lib/handoff.js`, replace `writeAnswer` (:961-964) with this block, the helpers above it:

```js
// R23: `<stage>-answer.md` keeps every answer a stage's gate got. Each write
// is a set of sections, one per question answered — its time, header,
// question, options, the label picked and who picked it — then the text the
// caller passed, verbatim, in a `~~~json answer` block. The latest block's
// text is what the whole file used to be, so `readAnswer` returns what
// `readObject` did. A file with no such block is the old single write.
const ANSWER_FILE = /-answer\.md$/;
const RAW_OPEN = '~~~json answer';
const RAW_CLOSE = '~~~';
const BY = new Set(['handover', 'away', 'preanswer']);
const oneLine = (s) => String(s == null ? '' : s).replace(/\s*\r?\n\s*/g, ' ').trim();

// The JSON object a write holds: the whole text, else the part before its
// first blank line — hooks/resume.js puts a board note after the JSON.
function objectOf(raw) {
    const text = String(raw == null ? '' : raw).replace(/^\uFEFF/, '');
    for (const chunk of [text, text.split(/\r?\n\r?\n/)[0]]) {
        try {
            const v = JSON.parse(chunk);
            if (v && typeof v === 'object' && !Array.isArray(v)) return v;
        } catch (e) { /* the next reading */ }
    }
    return null;
}

// Who answered each question, from the `-answer.by.json` hooks/gate.js
// markAnswered writes before hooks/resume.js files the answer; a question with
// no entry there is the user's.
function byOf(file) {
    const got = readObject(String(file).replace(ANSWER_FILE, '-answer.by.json'));
    const out = {};
    for (const a of got && Array.isArray(got.answers) ? got.answers : []) {
        if (a && typeof a.question === 'string' && BY.has(a.answeredBy)) out[a.question] = a.answeredBy;
    }
    return out;
}

// One section per answered question of a write's text, at `at` (ISO).
function sectionsOf(raw, by, at) {
    const { stripPlain } = require('./plain.js');
    const got = objectOf(raw);
    const answers = got && got.answers;
    if (!answers || typeof answers !== 'object' || Array.isArray(answers)) return [];
    const qs = Array.isArray(got.questions) ? got.questions : [];
    return Object.entries(answers).map(([key, value]) => {
        const q = qs.find((x) => x && x.question === key) || null;
        const question = oneLine(stripPlain(key));
        return {
            at,
            header: oneLine(q && typeof q.header === 'string' && q.header ? q.header : question.slice(0, 40)),
            question,
            options: (q && Array.isArray(q.options) ? q.options : []).map((o) => oneLine(o && o.label)).filter(Boolean),
            picked: oneLine(Array.isArray(value) ? value.join(', ') : value),
            by: by[question] || 'user',
        };
    });
}

function blockText(block) {
    const lines = [];
    for (const s of block.sections) {
        lines.push('## ' + s.at + ' ' + s.header, 'question: ' + s.question, 'options: ' + s.options.join('｜'), 'picked: ' + s.picked, 'by: ' + s.by, '');
    }
    lines.push(RAW_OPEN, String(block.raw).replace(/\r?\n$/, ''), RAW_CLOSE, '');
    return lines.join('\n');
}

// The writes in an answer file, oldest first, each `{ sections, raw }`. An old
// single-write file is one block, its sections at the file's mtime. Nothing
// to read is no blocks.
function answerBlocks(file) {
    const { readText } = require('./json.js');
    const text = file ? readText(file) : null;
    if (text === null) return [];
    const lines = text.split(/\r?\n/);
    if (!lines.includes(RAW_OPEN)) {
        const at = mtimeOf(file);
        return [{ sections: sectionsOf(text, byOf(file), at === null ? '' : new Date(at).toISOString()), raw: text }];
    }
    const out = [];
    let sections = [];
    let cur = null;
    let raw = null;
    for (const line of lines) {
        if (raw !== null) {
            if (line === RAW_CLOSE) {
                out.push({ sections, raw: raw.join('\n') });
                sections = [];
                raw = null;
            } else raw.push(line);
            continue;
        }
        if (line === RAW_OPEN) {
            cur = null;
            raw = [];
            continue;
        }
        const h = /^## (\S+) ?(.*)$/.exec(line);
        if (h) {
            cur = { at: h[1], header: h[2], question: '', options: [], picked: '', by: 'user' };
            sections.push(cur);
            continue;
        }
        const f = cur ? /^(question|options|picked|by): ?(.*)$/.exec(line) : null;
        if (!f) continue;
        if (f[1] === 'options') cur.options = f[2] ? f[2].split('｜') : [];
        else cur[f[1]] = f[2];
    }
    return out;
}

// What the latest write held, parsed: the object every reader of the file
// used to get from `readObject(file)`. Null as readObject was.
function readAnswer(file) {
    const blocks = answerBlocks(file);
    return blocks.length ? objectOf(blocks[blocks.length - 1].raw) : null;
}

// Every answered question in the file, oldest first.
function answerEntries(file) {
    return answerBlocks(file).flatMap((b) => b.sections);
}

// Every gate this task's route has answered: each stage, each lap, each
// section, newest first, as `{ at, stage, header, question, picked, by,
// report }`. `report` is that lap's handoff relative to `root`, null when it
// is not on disk. The station's detail carries it as `history` (station-ui
// GatePage 過去的關卡).
function gateHistory(root, data) {
    const route = data && Array.isArray(data.route) ? data.route.filter((s) => typeof s === 'string') : [];
    const out = [];
    for (const stage of [...new Set(route)]) {
        for (let lap = 1; lap <= lapOf(data, stage); lap++) {
            const file = answerPath(root, data, stage, lap);
            if (!file) continue;
            const report = handoffPath(root, data, stage, lap);
            const rel = report && fs.existsSync(report) ? path.relative(root, report).replace(/\\/g, '/') : null;
            for (const s of answerEntries(file)) out.push({ at: s.at, stage, header: s.header, question: s.question, picked: s.picked, by: s.by, report: rel });
        }
    }
    return out.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
}

// An answer file gains this write's block; every other file is overwritten as
// before. The station files a web answer as `{ answers }` and hooks/resume.js
// then files the tool's `{ questions, answers }` for the same answer: that
// second write replaces the first rather than adding a section.
function writeAnswer(file, text) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    if (!ANSWER_FILE.test(String(file))) {
        fs.writeFileSync(file, String(text));
        return;
    }
    const raw = String(text);
    const blocks = answerBlocks(file);
    const fresh = objectOf(raw);
    const last = blocks.length ? objectOf(blocks[blocks.length - 1].raw) : null;
    if (last && fresh && last.answers && !Array.isArray(last.questions) && Array.isArray(fresh.questions) && isDeepStrictEqual(last.answers, fresh.answers)) blocks.pop();
    blocks.push({ sections: sectionsOf(raw, byOf(file), new Date().toISOString()), raw });
    fs.writeFileSync(file, blocks.map(blockText).join('\n'));
}
```

In `lib/handoff.js`, `answersSince` (:243-249), replace `const got = readObject(file);` with:

```js
    const got = readAnswer(file);
```

In `lib/handoff.js`, `answeredOf` (:273), replace `const got = readObject(file);` with:

```js
            const got = readAnswer(file);
```

In `lib/handoff.js`, `handedOffSince` (:298), replace `const got = readObject(file);` with:

```js
    const got = readAnswer(file);
```

In `lib/handoff.js`, the `module.exports` line (:1520), after `answeredOf, ` add `readAnswer, answerEntries, gateHistory, ` so the line reads `... readPending, answersSince, answeredOf, readAnswer, answerEntries, gateHistory, handedOffSince, ...`; nothing else on the line changes (`agentTranscript` stays where it is).

`readAnswer` and `answerEntries` are function declarations, hoisted, so `answersSince` at :243 may call them though they are defined below it.

In `tests/station-remote.test.js`, replace line 170 with:

```js
        assert.deepEqual(require('../lib/handoff.js').readAnswer(answerPath(f.r1, f.data, 'build')), { answers: { [Q[0].question]: '暫停' } });
```

In `tests/resume.test.js`, replace line 414 with:

```js
  const filed = require('../lib/handoff.js').readAnswer(path.join(SURVEY_DIR(root), 'survey-answer.md'));
```

In `tests/resume-board-changes.test.js`, replace lines 96-97 and, the same way, lines 106-107 (both read survey-answer.md; hooks/resume.js's board note now sits at the end of the last `~~~json answer` block, and the file ends with the `~~~` close line) with:

```js
    const written = fs.readFileSync(path.join(dir, 'survey-answer.md'), 'utf8');
    const raw = written.slice(written.lastIndexOf('~~~json answer\n') + '~~~json answer\n'.length, written.lastIndexOf('\n~~~'));
    assert.ok(raw.trimEnd().endsWith('- arch: 標記 a：拆成兩個？'), written);
```

4. Run it and watch it pass:

```sh
node --test tests/gate-history.test.js tests/station-remote.test.js tests/resume.test.js tests/resume-board-changes.test.js
```

Then check no other direct reader was missed (Risks, first line); a hit outside lib/handoff.js, lib/station-v3-card.js, lib/gatepage.js and the three test files above is reported in the task's handback (no notes file exists):

```sh
grep -rn "answer\.md\|answerPath(" lib scripts hooks tests | grep -v "lib/handoff.js"
```

5. Commit `lib/handoff.js`, `tests/gate-history.test.js`, `tests/station-remote.test.js`, `tests/resume.test.js` and `tests/resume-board-changes.test.js`.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus its own test file, two one-line test fixes and two board-note assertions.

## Task 2: gate 頁列出過去的關卡

**Covers:** R23
**Components:** none
**Flows:** none — design §6 has no flow table row; the block sits on the existing gate page.

**Files:**
- Modify: `station-ui/src/components/GatePage.tsx` — `GateDetail` 加 `history?`；新增 `GateHistoryRow`、`historyOf`、`reportHref`、`GateHistory`；`GateScreen` 右欄回答卡下方畫它
- Read: `station-ui/src/components/GatePage.test.tsx` — mock 的寫法（sonner、worktabs、Board、fetch）照抄
- Read: `station-ui/src/lib/route.ts` — `parseRoute`、`PageProps`
- Test: `station-ui/src/components/GatePage-history.test.tsx`

**Interfaces:**
- Consumes: `gateHistory(root, data)` 的列 `{ at, stage, header, question, picked, by, report }`，經 station detail 的 `history` 鍵送到（Task 3 接線）；`detailFrom(text, id) → GateDetail | null`（本檔 :75）
- Produces: `export type GateHistoryRow`、`export function historyOf(detail: GateDetail | null | undefined): GateHistoryRow[] | null`、`export const reportHref(path: string) → string`、`export function GateHistory({ rows }: { rows: GateHistoryRow[] })`

Steps:

1. Write the failing test.

In `station-ui/src/components/GatePage-history.test.tsx`, the whole file:

```tsx
// station-ui/src/components/GatePage-history.test.tsx — R23 過去的關卡：三筆列三列、新的在上，代答標明，報告有連結；
// 經 GatePage 時資料從 /station/detail/<id>.js 的 history 來，沒有 history 就不畫。
import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/lib/model.js';
import { parseRoute } from '@/lib/route';
import { GateHistory, GatePage, historyOf, reportHref } from './GatePage';
import type { GateHistoryRow } from './GatePage';

vi.mock('sonner', () => ({ Toaster: () => null, toast: { custom: vi.fn(), success: vi.fn(), error: vi.fn(), info: vi.fn(), dismiss: vi.fn() } }));
vi.mock('@/lib/worktabs', () => ({ registerWorkTab: () => {} }));
vi.mock('@/components/Board', () => ({ Board: () => <div data-block="board-pane" /> }));

const ID = '1f5af144-0c0f-4025-9cec-3eaa2275ed4f';
const NOW = Date.parse('2026-11-29T05:00:00Z');
const ROWS: GateHistoryRow[] = [
  { at: '2026-11-29T01:00:00.000Z', stage: 'survey', header: 'Survey -> Design', question: '要接受這份盤點進 design 嗎？', picked: 'Go to Design (Recommended)', by: 'user', report: '.fankeel/build/task-20261129T142248/survey.md' },
  { at: '2026-11-29T03:00:00.000Z', stage: 'design', header: 'Design -> Plan', question: '照這份設計進 plan？', picked: 'Go to Plan (Recommended)', by: 'handover', report: '.fankeel/build/task-20261129T142248/design.md' },
  { at: '2026-11-29T02:00:00.000Z', stage: 'design', header: 'Design -> Plan', question: '照這份設計進 plan？', picked: 'Stay in Design', by: 'user', report: null },
];
const rows = () => Array.from(document.querySelectorAll('[data-row="gate-history"]')) as HTMLElement[];

describe('GateHistory', () => {
  it('lists three past gates as three rows, newest first', () => {
    render(<GateHistory rows={ROWS} />);
    expect(rows()).toHaveLength(3);
    expect(rows().map((r) => r.getAttribute('data-at'))).toEqual(['2026-11-29T03:00:00.000Z', '2026-11-29T02:00:00.000Z', '2026-11-29T01:00:00.000Z']);
    expect(rows()[0].textContent).toContain('design');
    expect(rows()[0].textContent).toContain('照這份設計進 plan？');
    expect(rows()[0].textContent).toContain('Go to Plan (Recommended)');
  });
  it('marks a handover or away answer 代答 and leaves the user\'s unmarked', () => {
    render(<GateHistory rows={ROWS} />);
    expect(rows()[0].querySelector('[data-by="handover"]')!.textContent).toBe('代答');
    expect(rows()[1].querySelector('[data-by]')).toBeNull();
  });
  it('links each row to its stage report, and says so when there is none', () => {
    render(<GateHistory rows={ROWS} />);
    const a = rows()[0].querySelector('a[data-action="history-report"]')!;
    expect(a.getAttribute('href')).toBe(reportHref('.fankeel/build/task-20261129T142248/design.md'));
    expect(a.getAttribute('href')).toBe('#/files?path=.fankeel%2Fbuild%2Ftask-20261129T142248%2Fdesign.md&mode=content');
    expect(rows()[1].querySelector('a')).toBeNull();
    expect(rows()[1].textContent).toContain('沒有報告檔');
  });
  it('shows an empty state with no rows', () => {
    render(<GateHistory rows={[]} />);
    expect(document.querySelector('[data-block="gate-history"]')!.getAttribute('data-state')).toBe('empty');
  });
  it('historyOf reads only an array, else null', () => {
    expect(historyOf({ history: ROWS })).toHaveLength(3);
    expect(historyOf({})).toBeNull();
    expect(historyOf(null)).toBeNull();
  });
});

describe('GatePage 過去的關卡', () => {
  const SESSION: Session = { id: ID, root: 'F:\\ymlab\\fankeel', project: 'fankeel', task: '盤點', state: 'live', stage: 'plan' };
  const detail = (d: unknown) => 'window.STATION_DETAIL = window.STATION_DETAIL || {};\nwindow.STATION_DETAIL[' + JSON.stringify(ID) + '] = ' + JSON.stringify(d) + ';\n';
  let body = '';
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ status: 200, ok: true, text: async () => body })));
  });
  afterEach(() => vi.unstubAllGlobals());
  const page = () => render(<GatePage data={{ sessions: [SESSION], nonce: 'n1' }} load={{ loading: false, hasData: true, error: null, readAt: NOW }} now={NOW}
    route={parseRoute('#/s/' + ID + '/gate')} go={() => {}} reload={() => {}} openGate={() => {}} />);

  it('draws the history the station detail carries, below the answer card', async () => {
    body = detail({ gate: null, shells: [], history: ROWS });
    page();
    await waitFor(() => expect(rows()).toHaveLength(3));
    const rail = document.querySelector('aside.gp-rail')!;
    const kids = Array.from(rail.children).map((c) => c.getAttribute('data-block'));
    expect(kids.indexOf('gate-history')).toBe(kids.indexOf('gate-card') + 1);
    expect(screen.getByRole('heading', { name: /過去的關卡/ })).toBeTruthy();
  });
  it('draws nothing when the station sends no history', async () => {
    body = detail({ gate: null, shells: [] });
    page();
    await waitFor(() => expect(document.querySelector('[data-block="gate-shells"]')).not.toBeNull());
    expect(document.querySelector('[data-block="gate-history"]')).toBeNull();
  });
});
```

2. Run it and watch it fail:

```sh
cd station-ui && npx vitest run src/components/GatePage-history.test.tsx
```

Expected: `GateHistory` / `historyOf` / `reportHref` are not exported.

3. Write the minimal implementation.

In `station-ui/src/components/GatePage.tsx`, replace the `GateDetail` type line (:70) with:

```tsx
export type GateDetail = { gate?: GateReportData | null; shells?: ShellRow[]; history?: GateHistoryRow[] };
```

In `station-ui/src/components/GatePage.tsx`, after `const SHOWN = 5;` (:238), add:

```tsx
/** lib/handoff.js gateHistory 的一列：station detail 的 history（R23）。by 是 user、handover、away 或 preanswer。 */
export type GateHistoryRow = { at: string; stage: string; header: string; question: string; picked: string; by: string; report: string | null };

/** detail 裡的 history：是陣列才算（station 還沒送這個鍵時是 null，整節不畫）。 */
export function historyOf(detail: GateDetail | null | undefined): GateHistoryRow[] | null {
  const h = detail?.history;
  return Array.isArray(h) ? h : null;
}

/** 報告在檔案頁打開：md-ref 連結的同一種網址。 */
export const reportHref = (p: string) => '#/files?path=' + encodeURIComponent(p) + '&mode=content';

const BY_WORD: Record<string, string> = { handover: '代答', away: '代答', preanswer: '預答' };
const whenOf = (at: string) => {
  const t = Date.parse(at);
  return Number.isFinite(t) ? new Date(t).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }) : '';
};

/** 過去的關卡（design §6 R23）：本任務每一題答過的關卡，新的在上；每列站、題目、選了什麼（交棒或離開時代答的標明）、該站報告。 */
export function GateHistory({ rows }: { rows: GateHistoryRow[] }) {
  const list = [...rows].sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
  return (
    <section data-block="gate-history" data-state={list.length ? undefined : 'empty'} aria-labelledby="gh-h" className="gp-sec">
      <h2 id="gh-h" className="text-base font-semibold">
        過去的關卡 <span className="text-muted-foreground tabular-nums">{list.length}</span>
      </h2>
      {list.length === 0 ? (
        <p className="gp-help">這個任務還沒有答過的關卡。每答一題，站、題目和選了什麼會列在這裡，新的在上。</p>
      ) : (
        <ol className="gp-ch-list">
          {list.map((r, i) => (
            <li key={r.at + '@' + i} data-row="gate-history" data-at={r.at} data-stage={r.stage} className="flex min-w-0 flex-col gap-1">
              <span className="text-xs text-muted-foreground">
                {r.stage}
                {whenOf(r.at) && <> · <time dateTime={r.at}>{whenOf(r.at)}</time></>}
              </span>
              <span dir="auto" className="gp-wrap text-sm">{r.question}</span>
              <span dir="auto" className="gp-wrap text-sm font-medium">
                選了：{r.picked}
                {BY_WORD[r.by] && <span data-by={r.by} className="gp-many">{BY_WORD[r.by]}</span>}
              </span>
              {r.report ? (
                <a href={reportHref(r.report)} data-action="history-report" className="inline-flex min-h-6 items-center self-start text-sm text-primary underline-offset-4 hover:underline pointer-coarse:min-h-11">
                  看 {r.stage} 報告
                </a>
              ) : (
                <span className="text-xs text-muted-foreground">這一站沒有報告檔</span>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
```

In `station-ui/src/components/GatePage.tsx`, in `GateScreen`, below `const todos = …` (:555), add:

```tsx
  const history = historyOf(got.detail);
```

In `station-ui/src/components/GatePage.tsx`, in `GateScreen`'s `<aside className="gp-rail">` (:702-708), right after the gate-card section closes and before the ChangeList element, add:

```tsx
          {history && <GateHistory rows={history} />}
```

4. Run it and watch it pass, and keep the existing gate page test green:

```sh
cd station-ui && npx vitest run src/components/GatePage-history.test.tsx src/components/GatePage.test.tsx
```

5. Commit `station-ui/src/components/GatePage.tsx` and `station-ui/src/components/GatePage-history.test.tsx`.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus its own test file.

## Task 3: station 把過去的關卡送進 gate detail，並帶 main 紅燈

**Covers:** R23
**Components:** none

**Files:**
- Modify: `lib/station.js:800-1617` — gather 的列加 `history`（:819 旁）；新增 `mainRedOf`（:1225 前），`serialize` 的 `projects[]`（:1248-1254）每列加 `mainRed`；`serializeDetail`（:1365）在 `history` 是陣列時放進 detail；focusOf（:1446-1463）detail 加 `history`、memo 命中時重讀；exports（:1617）加 `mainRedOf`
- Modify: `lib/station-v3-card.js:17-270` — `lastAnswerOf`（:262）改讀 `handoff.readAnswer`，拿掉不再用的 `readObject` import（:17）
- Read: `tests/station-focus-pending.test.js` — focusOf 測試的 fixture 寫法
- Read: `scripts/station.js` — `/station/detail/<id>.js` 怎麼呼叫 `serializeDetail`（:1147-1159），不改
- Test: `tests/gate-history.test.js`

**Interfaces:**
- Consumes: Task 1 的 `gateHistory(root, data)`、`readAnswer(file)`、`writeAnswer`、`answerPath`；`station.focusOf(root, id, opts) → { row, detail } | null`、`station.serializeDetail(s) → string`（lib/station.js exports :1617）；共用介面 `mainRed(root) → { red, tests, at }`（G2 的 lib/mainred.js，可能還不存在）
- Produces: station detail 腳本與 focusOf 的 `detail.history`（gateHistory 的列，Task 2 的 GatePage 讀它）；gather 的列多一個 `history: object[] | null` 鍵；station-data.js `projects[i].mainRed: { red, tests, at } | null`；`mainRedOf(root: string, load?: () => { mainRed(root) }) → { red, tests, at } | null`（exported）；`focusOf`、`serializeDetail`、`serialize` 簽名不變

Steps:

1. Write the failing test. Append to the end of `tests/gate-history.test.js`:

```js
const registry = require('../lib/registry.js');
const station = require('../lib/station.js');

const SID = 'cdcdcdcd-3434-4434-8434-343434343434';
const focusFixture = () => {
    const root = tmp('fankeel-gate-history-focus-');
    registry.ensureLayout(root);
    const data = { active: true, task: 'history fixture', stage: 'plan', route: ['survey', 'design', 'plan'],
        started: '2026-09-19T09:30:12.345Z', claims: [], configDir: path.join(root, 'no-config') };
    registry.writeSession(root, SID, data);
    return { root, data };
};

test('the gate detail carries history, and a held focus re-reads it after a new answer', () => {
    const { root, data } = focusFixture();
    const memo = new Map();
    assert.deepEqual(station.focusOf(root, SID, { memo }).detail.history, []);
    writeAnswer(answerPath(root, data, 'survey'), json({ questions: QS, answers: { [Q]: 'Stay in Design' } }));
    const got = station.focusOf(root, SID, { memo }).detail.history;
    assert.deepEqual(got.map((r) => [r.stage, r.picked, r.by]), [['survey', 'Stay in Design', 'user']]);
});

test('the served detail script carries history when the row has it, and no key when it does not', () => {
    const rows = [{ at: '2026-11-29T01:00:00.000Z', stage: 'survey', header: 'Survey -> Design', question: 'q', picked: 'a', by: 'user', report: null }];
    const read = (s) => {
        const win = {};
        new Function('window', station.serializeDetail(s))(win);
        return win.STATION_DETAIL[SID];
    };
    assert.deepEqual(read({ sessionId: SID, detail: {}, history: rows }).history, rows);
    assert.equal('history' in read({ sessionId: SID, detail: {} }), false);
});

test('mainRedOf hands back what lib/mainred.js says, and null when it is missing or throws', () => {
    const root = tmp('fankeel-gate-history-mainred-');
    const red = { red: true, tests: ['tests/a.test.js'], at: '2026-11-29T01:00:00.000Z' };
    const seen = [];
    assert.deepEqual(station.mainRedOf(root, () => ({ mainRed: (r) => { seen.push(r); return red; } })), red);
    assert.deepEqual(seen, [root]);
    assert.equal(station.mainRedOf(root, () => { throw new Error('Cannot find module'); }), null);
    assert.equal(station.mainRedOf(root, () => ({ mainRed: () => { throw new Error('boom'); } })), null);
    assert.equal(station.mainRedOf(root, () => ({ mainRed: () => undefined })), null);
});
```

2. Run it and watch it fail:

```sh
node --test tests/gate-history.test.js
```

Expected: the three new tests fail — `detail.history` is `undefined`, the detail script has no `history`, and `station.mainRedOf is not a function`.

3. Write the minimal implementation.

In `lib/station.js`, gather's row, after the `gate: got ? gatereport.read(root, data) : null,` line (:819) add:

```js
                // R23: every gate this task has answered, newest first
                // (lib/handoff.js gateHistory); serializeDetail puts it in the detail.
                history: got ? handoff.gateHistory(root, data) : null,
```

In `lib/station.js`, above the comment that opens `serialize` (:1226, `// The one generated file.`), add:

```js
// Index 共用介面 mainRed(root), G2's lib/mainred.js: `{ red, tests, at }` for
// this root's main. Null when the module is not there yet, when it throws, or
// when it has nothing to say — the page draws no red light then. `load` is
// for tests/gate-history.test.js.
function mainRedOf(root, load) {
    try {
        const got = (load || (() => require('./mainred')))().mainRed(root);
        return got && typeof got === 'object' ? got : null;
    } catch (e) {
        return null;
    }
}

```

In `lib/station.js`, `serialize`'s `projects:` map, after the `gates: gatesOf(flat, r.root, nowMs),` line (:1253) add:

```js
            mainRed: r.gone ? null : mainRedOf(r.root),
```

In `lib/station.js`, the `module.exports` line (:1617), replace `awayFieldsOf };` at its end with:

```js
awayFieldsOf, mainRedOf };
```

In `lib/station.js`, `serializeDetail`, replace the `const body = …` line (:1365) with:

```js
    // R23: the answered gates ride along when the row has them; no key otherwise.
    const body = Object.assign({}, s.detail, { tasks: s.tasks || [], states: s.states || {}, since: s.since || null, gate: s.gate || null, shells: s.shells || [] },
        Array.isArray(s.history) ? { history: s.history } : {});
```

In `lib/station.js`, `focusOf`, replace the `withPending` line (:1448) with:

```js
    const withPending = (o, d) => { o.row.pending = pendingFor(d); return o; };
    // R23: an answer moves no file focusKey stats, so a held answer re-reads the gates too.
    const withFresh = (o, d) => { o.detail.history = handoff.gateHistory(root, d); return withPending(o, d); };
```

In `lib/station.js`, `focusOf`, the two memo-hit returns (:1451 and :1453): replace each `return withPending(hit.out, hit.data);` with the same call through `withFresh`, keeping each line's indentation:

```js
        return withFresh(hit.out, hit.data);
```

In `lib/station.js`, `focusOf`, replace the `detail:` line (:1463) with:

```js
        detail: { tasks: detail.tasksOf(root, data, []), gate, states: {}, since: null, shells: shellsFor(data), history: handoff.gateHistory(root, data) },
```

In `lib/station-v3-card.js`, delete line 17:

```js
const { readObject } = require('./json.js');
```

In `lib/station-v3-card.js`, `lastAnswerOf`, replace `const got = readObject(file);` (:262) with:

```js
            const got = handoff.readAnswer(file);
```

4. Run it and watch it pass, with the station tests that read these paths:

```sh
node --test tests/gate-history.test.js tests/station-focus.test.js tests/station-focus-pending.test.js tests/station-detail.test.js tests/station-v3-card.test.js
```

5. Commit `lib/station.js`, `lib/station-v3-card.js` and `tests/gate-history.test.js`.

**Dispatch:** implementer, sonnet — the plan carries the code; line edits plus three appended tests.

## Coverage

| R | promise | task |
|---|---|---|
| R23 | 每一題關卡都留著給使用者看：`lib/handoff.js` 的 `writeAnswer`（:961）改成同一站每答一題就追加一段（題目、選項、選了什麼、答題時間、誰答的），不再覆寫；land 時 records 收到的 `<stage>-answer.md` 因此有該站每一題。gate 頁（`/f/<id>/gate` 導到的 `station-ui/src/components/GatePage.tsx`）在目前這題下方列出本任務過去所有關卡，依時間由新到舊，每列：站、題目、你選的選項（交棒代答標明）、該站報告連結。驗收：新測試同一站答兩題後答案檔有兩段；元件測試有三筆過去關卡時列出三列且最新在上。 | Task 1（追加與讀回，tests/gate-history.test.js）、Task 2（gate 頁列表，GatePage-history.test.tsx）、Task 3（station detail 帶 `history`，tests/gate-history.test.js；另帶共用介面 `mainRed` 進 station-data.js） |
