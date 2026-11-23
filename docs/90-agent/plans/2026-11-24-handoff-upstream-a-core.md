---
status: design-intent
task: task-20261123T160542
---

# 換手對回上游 A：上游清單、否定句比對、冷讀 brief 與計數 Implementation Plan

**Goal:** 新增 `lib/upstream.js`（`sources`、`negations`、`tally`、`brief`、`judgementNumber`）與它的 CLI `scripts/upstream.js`（`sources`、`negations`、`brief`、`tally` 四個子命令），並存下 ask-4 第一版草稿當 fixture，讓 B、C、D 三組照 index `## 共用介面` 的形狀使用。
**Architecture:** 邏輯全在 `lib/upstream.js`，是純函式加讀檔：TODO 資料夾由 `lib/todo.js` 的 `folderOf` 給，`path:行` 的形狀用 `lib/refs.js` 的 `PATHISH` 解析（tally 對回覆的引用）。`scripts/upstream.js` 只解析參數、讀檔、印行、決定 exit code，`--session` 經 `lib/registry.js` 的 `readSession`／`todosOf` 取 entry 的 `todo` 欄。測試一個新檔 `tests/upstream.test.js`，以 repo 裡真的判決 107、108、`docs/90-agent/todo/ask-4.md` 和 fixture 為材料。
**Tech Stack:** Node >=22.13（`package.json:8`），`node:test`、`node:assert/strict`、`node:util` 的 `parseArgs`、`node:child_process` 的 `spawnSync`；不加任何依賴。
**Spec:** [2026-11-24-handoff-upstream-design.md](2026-11-24-handoff-upstream-design.md)
**Planned at:** 3694bbd92

## Global Constraints

- 形狀照 index（`2026-11-24-handoff-upstream-index.md`）`## 共用介面` 的 A 組各列，一字不改：`sources(root, todoIds) → { index: [{ id, file }], judgements: [{ file, number }], words: [{ file, from, to }] }`；`negations(upstream, productText) → [{ file, line, keyword }]`，`upstream` 是 `[{ file, text, number }]`（本組另加可省的 `from`、`to`：只看那段行）；`tally(replyText, upstream) → { missing, changed, badCite: [<原行>] }`；`--upstream` 每個值是 `<file>` 或 `<file>:<from>-<to>`，後者只把該檔第 from 到 to 行當上游，`tally` 對範圍外的行號也記 `bad cite`（index「`--upstream` 的範圍寫法」列）；CLI 印的行：`judgement <path> <n>`、`words <path>:<from>-<to>`、`index <path>`、`upstream: none`、`MISSING: <path>:<line> 「<keyword>」`、`negations: clean`、`brief: <path>`、`bad cite: <原行>`、`cold read: <n> MISSING, <m> CHANGED, <k> bad cite`。
- 只改本組 owns：`lib/upstream.js`、`scripts/upstream.js`、`tests/upstream.test.js`、`tests/fixtures/upstream/`（index 第 34 行）。鄰居 session `ac20971e` 在改 `lib/stages.js`、`hooks/gate.js`、`lib/stagegate.js`、`docs/90-agent/reference/enforcement.md`，不碰。
- `lib/` 不 require `scripts/` 或 `hooks/`（`CONTRIBUTING.md:21`）；`scripts/*.js` 是 `lib/` 的薄殼（`CONTRIBUTING.md:22`）。
- 每個 export 的名字都要有人 import（`tests/source.test.js:142` 的 `every exported name is imported by something`）；新檔要先 `git add` 才看得到（`CONTRIBUTING.md:25`）。`scripts/upstream.js` 不 export 任何名字。
- 帶 `require.main === module` 的 `scripts/*.js` 必須有某個測試用 `process.execPath` 真的把它當程序啟動（`tests/cli-contract.test.js:58-66`），寫法是 `const SCRIPT = path.join(__dirname, '..', 'scripts', 'upstream.js');` 再 `spawnSync(process.execPath, [SCRIPT, ...])`；不加進 `UNSPAWNED`。
- 縮排：`lib/`、`scripts/` 四格，測試檔兩格（`tests/todo-check.test.js`）；每檔 `'use strict';` 開頭；暫存目錄一律用 `tests/tmp.js`（`tmp(prefix)`）。
- 換行：`.gitattributes` 是 `* text=auto eol=lf`，fixture 在工作樹是 LF；`lib/upstream.js` 讀行一律 `split(/\r?\n/)`。
- 判決 H1 的形狀是 `# <n> — <標題>`（`docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md:11` 是 `# 108 — 截圖留存重問…`）。
- TODO 資料夾是 `docs.json` 的 `role: todo` bucket，`lib/todo.js` 的 `folderOf(root)` 回相對路徑或 null（`lib/todo.js:338-346`）；id 是 `todo.ID`（`lib/todo.js:319`）。
- commit 訊息符合 `.fankeel/profile.json:24` 的 `^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`，結尾 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。
- 共用 checkout：commit 前跑 `git diff --cached --name-only`，只能出現本 task 的檔；多了別人的檔就停下來回報，不 `git reset`、不 `git stash`。

## Risks

- spec §2 寫「涵蓋該行的 `<編號>:<起>-<迄>`」也算寫到，但草稿裡有 `108:127-144`，照字面 138 會被算成有寫到，§8 的測試就不成立 — Task 1 — 本計畫把範圍引用收窄成「起點就是該行」才算（ask-4 第 38 行的 `108:138-143` 仍算），寫在 notes 檔請 plan 站確認；Task 1 第 1 步的測試同時鎖住 `9:1-5` 不算、`9:3-5` 算。
- 否定詞「別」「不要」「不能」會撞到「特別」「要不要」「能不能」，在 B 組的 `todo.js new --from` 變成拒收的雜訊 — Task 1 — `NEGATION` 用 lookbehind 排掉這幾種，第 1 步有一例專測。
- 測試讀的是 repo 裡現行的 `docs/90-agent/todo/ask-4.md`，鄰居或之後的 land 改了它（例如第 38 行改寫、條目關掉）會讓 `sources`／`negations` 的斷言漂掉 — Task 1、Task 2 — 斷言只對兩份判決的路徑與編號、`使用者原話` 起始行、「一題多選」那一筆，不寫死 `words` 的行號；第 1 步先跑 `grep -n 一題多選 docs/90-agent/todo/ask-4.md` 確認第 38 行還在。
- transcript 在 repo 外（`C:/Users/user/.claude/projects/F--ymlab-fankeel/31f404f6-1d89-42e4-8f84-33d1d475c46f.jsonl`），換台電腦或被清就抽不到 — Task 1 — 第 1 步的抽取命令先印長度與「一題多選」次數，不是 `3437 0` 就停下來回報，不手打草稿。

## Task 1: fixture 與 `lib/upstream.js`

**Files:**
- Modify: `tests/fixtures/upstream/ask-4-draft.md` — 新檔，transcript 第 391 行 Write 的 `input.content`，一字不改
- Modify: `lib/upstream.js` — 新檔：`sources`、`negations`、`tally`、`brief`、`judgementNumber`
- Test: `tests/upstream.test.js`
- Read: `lib/todo.js` — `folderOf(root)`（:338）、`ID`（:319）
- Read: `lib/refs.js` — `PATHISH`（:25），`path:N` 與 `path:N-M` 的解析
- Read: `docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md` — 判決 108，第 138 行是「不採用「一題多選、每張圖一個選項」的理由都有行號：」
- Read: `docs/90-agent/judgements/2026-11-23-ask-image-retention.md` — 判決 107
- Read: `docs/90-agent/todo/ask-4.md` — 第 9、10 行連到兩份判決，第 12 行起是「使用者原話（2026-11-23）：」，第 38 行寫了「一題多選」並引 `108:138-143`

**Interfaces:**
- Consumes: `folderOf(root) → string | null`、`ID: RegExp`（`lib/todo.js`）；`PATHISH: RegExp`，群組 1 是路徑、2 是起行、3 是迄行（`lib/refs.js`）
- Produces: `sources(root, todoIds) → { index: [{ id, file }], judgements: [{ file, number }], words: [{ file, from, to }] }`；`negations(upstream, productText) → [{ file, line, keyword }]`（`upstream` 的每筆可帶 `from`、`to`，只看那段行）；`tally(replyText, upstream) → { missing, changed, badCite: [<原行>] }`；`brief(upstreamFiles: string[], productFile: string) → string`；`judgementNumber(text) → number | null`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 抽 fixture（先印長度與次數，必須是 `3437 0`）：

```sh
mkdir -p tests/fixtures/upstream
node -e "const fs=require('fs');const l=fs.readFileSync('C:/Users/user/.claude/projects/F--ymlab-fankeel/31f404f6-1d89-42e4-8f84-33d1d475c46f.jsonl','utf8').split('\n');const c=JSON.parse(l[390]).message.content.find(c=>c.type==='tool_use').input.content;console.log(c.length,(c.match(/一題多選/g)||[]).length);fs.writeFileSync('tests/fixtures/upstream/ask-4-draft.md',c)"
git add tests/fixtures/upstream/ask-4-draft.md
grep -n 一題多選 docs/90-agent/todo/ask-4.md
```

印出不是 `3437 0`，或 ask-4 第 38 行沒有「一題多選」，就停下來回報。

2. 寫失敗的測試。在 `tests/upstream.test.js`（新檔）寫：

```js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const upstream = require('../lib/upstream.js');

const ROOT = path.join(__dirname, '..');
const J108 = 'docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md';
const J107 = 'docs/90-agent/judgements/2026-11-23-ask-image-retention.md';
const ASK4 = 'docs/90-agent/todo/ask-4.md';
const DRAFT = path.join(__dirname, 'fixtures', 'upstream', 'ask-4-draft.md');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const judgement = (rel) => {
  const text = read(rel);
  return { file: rel, text, number: upstream.judgementNumber(text) };
};

test('the ask-4 draft fixture is the transcript Write, unchanged', () => {
  const draft = fs.readFileSync(DRAFT, 'utf8');
  assert.equal(draft.length, 3437);
  assert.equal((draft.match(/一題多選/g) || []).length, 0);
});

test('negations: the ask-4 draft never says 一題多選, so 108:138 is MISSING', () => {
  const found = upstream.negations([judgement(J108)], fs.readFileSync(DRAFT, 'utf8'));
  assert.ok(found.some((f) => f.file === J108 && f.line === 138 && f.keyword === '一題多選'), JSON.stringify(found));
});

test('negations: ask-4 as filed writes 一題多選 and cites 108:138-143, so 108:138 is not MISSING', () => {
  const found = upstream.negations([judgement(J108)], read(ASK4));
  assert.ok(!found.some((f) => f.line === 138), JSON.stringify(found));
});

test('negations: a citation counts when it starts at the line, a keyword counts anywhere', () => {
  const up = [{ file: 'docs/j.md', text: '# 9 — t\n\n不要用「舊做法」\n', number: 9 }];
  assert.deepEqual(upstream.negations(up, '見 9:1-5'), [{ file: 'docs/j.md', line: 3, keyword: '舊做法' }]);
  assert.equal(upstream.negations(up, '見 9:3-5').length, 0);
  assert.equal(upstream.negations(up, '見 9:3').length, 0);
  assert.equal(upstream.negations(up, '見 `docs/j.md:3`').length, 0);
  assert.equal(upstream.negations(up, '別再用舊做法').length, 0);
});

test('negations: 特別、要不要、能不能 are not prohibitions; no quote takes the fragment after the word', () => {
  assert.equal(upstream.negations([{ file: 'a.md', text: '這裡特別說明\n要不要都可以\n能不能送出查不到\n', number: null }], '').length, 0);
  const found = upstream.negations([{ file: 'a.md', text: '禁止內嵌圖檔，改用連結\n', number: null }], '');
  assert.deepEqual(found, [{ file: 'a.md', line: 1, keyword: '內嵌圖檔' }]);
});

test('sources: ask-4 names judgements 107 and 108, its 使用者原話, and itself as the index', () => {
  const s = upstream.sources(ROOT, ['ask-4']);
  assert.deepEqual(s.index, [{ id: 'ask-4', file: ASK4 }]);
  assert.deepEqual(s.judgements.map((j) => j.file).sort(), [J107, J108].sort());
  assert.deepEqual(s.judgements.map((j) => j.number).sort(), [107, 108]);
  assert.ok(s.words.length >= 1);
  const lines = read(ASK4).split(/\r?\n/);
  for (const w of s.words) {
    assert.equal(w.file, ASK4);
    assert.match(lines[w.from - 1], /使用者原話/);
    assert.ok(w.to >= w.from);
  }
});

test('sources: an id with no entry file gives three empty lists', () => {
  assert.deepEqual(upstream.sources(ROOT, ['no-such-entry']), { index: [], judgements: [], words: [] });
  assert.deepEqual(upstream.sources(ROOT, []), { index: [], judgements: [], words: [] });
});

test('tally: a cite past the end of its upstream file, or into no upstream file, is a bad cite', () => {
  const up = [{ file: 'docs/j.md', text: 'a\nb\nc\n' }];
  const reply = [
    '前言一行不算',
    'MISSING: docs/j.md:2 — b 沒寫',
    'MISSING: `docs/j.md:99` — 沒有這行',
    'CHANGED: docs/j.md:1-3 → out.md:4 — 走樣',
    'CHANGED: docs/other.md:1 → out.md:1 — 不是上游',
  ].join('\n');
  const t = upstream.tally(reply, up);
  assert.equal(t.missing, 2);
  assert.equal(t.changed, 2);
  assert.deepEqual(t.badCite, ['MISSING: `docs/j.md:99` — 沒有這行', 'CHANGED: docs/other.md:1 → out.md:1 — 不是上游']);
  assert.deepEqual(upstream.tally('clean\n', up), { missing: 0, changed: 0, badCite: [] });
});

test('an upstream span limits negations and tally to its lines', () => {
  const up = [{ file: 'docs/w.md', text: '不要甲\n使用者原話：不要乙\n不要丙\n', number: null, from: 2, to: 2 }];
  assert.deepEqual(upstream.negations(up, '').map((f) => f.line), [2]);
  const t = upstream.tally('MISSING: docs/w.md:2 — 乙\nMISSING: docs/w.md:3 — 丙在範圍外\n', up);
  assert.deepEqual(t.badCite, ['MISSING: docs/w.md:3 — 丙在範圍外']);
});

test('brief: names only the paths and the three reply forms', () => {
  const draft = 'tests/fixtures/upstream/ask-4-draft.md';
  const text = upstream.brief([J108, J107], draft);
  for (const p of [J108, J107, draft]) assert.ok(text.includes(p), p);
  for (const form of ['MISSING: <上游 path:行> — ', 'CHANGED: <上游 path:行> → <產出 path:行> — ', '`clean`']) {
    assert.ok(text.includes(form), form);
  }
});
```

3. 跑測試，看它失敗（`Cannot find module '../lib/upstream.js'`）：

```sh
node --test tests/upstream.test.js
```

4. 寫實作。在 `lib/upstream.js`（新檔）寫：

```js
'use strict';
// lib/upstream.js: what a handoff is checked against (TODO handoff-5; spec
// docs/90-agent/plans/2026-11-24-handoff-upstream-design.md §1-§3). A TODO is
// only an index: `sources` follows it to the judgements it links and to its
// 使用者原話 section. `negations` lists the prohibitions in those that a
// product never mentions — the one kind of loss a script can see. `brief` is
// the prompt for a cold reader who sees paths and nothing of the writer's
// conclusions, and `tally` counts that reader's reply and checks its cites.
const fs = require('node:fs');
const path = require('node:path');
const todo = require('./todo.js');
const { PATHISH } = require('./refs.js');

// 別 only as an imperative — 特別、分別、個別… are not a prohibition — and
// 要不要／能不能 ask a question rather than forbid one.
const NEGATION = /(?<!要)不要|不用|不准|不得|(?<!能)不能|不可|(?<![特個分區類性識差告級辨派])別|禁止|不採用|走不通|never|do not|don't/i;
const CUT = /[、，。；：]/;
const WORDS = /使用者原話(?:（[^）]*）)?：/;
const LINK = /\]\(([^)\s#]*judgements\/[^)\s#]+\.md)(?:#[^)]*)?\)/g;
const REPLY = /^\s*(?:[-*]\s+)?(MISSING|CHANGED):\s*`?([^\s`]+?)`?(?=\s|$)/;

function linesOf(text) {
    const lines = String(text == null ? '' : text).split(/\r?\n/);
    if (lines.length && lines[lines.length - 1] === '') lines.pop();
    return lines;
}

// Past a frontmatter block, so a description is never read as the body.
function bodyStart(lines) {
    if (lines[0] !== '---') return 0;
    const end = lines.indexOf('---', 1);
    return end === -1 ? 0 : end + 1;
}

function read(file) {
    try {
        return fs.readFileSync(file, 'utf8');
    } catch (e) {
        return null;
    }
}

// The n of a judgement's `# <n> — <title>` H1, or null.
function judgementNumber(text) {
    const m = /^# (\d+) — /m.exec(String(text || ''));
    return m ? Number(m[1]) : null;
}

// A 使用者原話 section runs from the line that opens it to the last line
// before the next blank one; 1-based and inclusive.
function wordsOf(lines) {
    const out = [];
    for (let i = bodyStart(lines); i < lines.length; i++) {
        if (!WORDS.test(lines[i])) continue;
        let j = i;
        while (j + 1 < lines.length && lines[j + 1].trim() !== '') j++;
        out.push({ from: i + 1, to: j + 1 });
        i = j;
    }
    return out;
}

function sources(root, todoIds) {
    const out = { index: [], judgements: [], words: [] };
    const folder = todo.folderOf(root);
    if (!folder) return out;
    for (const id of todoIds || []) {
        if (typeof id !== 'string' || !todo.ID.test(id)) continue;
        const file = folder + '/' + id + '.md';
        const text = read(path.join(root, file));
        if (text === null) continue;
        out.index.push({ id, file });
        for (const w of wordsOf(linesOf(text))) out.words.push({ file, from: w.from, to: w.to });
        for (const m of text.matchAll(LINK)) {
            const rel = path.posix.normalize(path.posix.join(path.posix.dirname(file), m[1]));
            if (rel.startsWith('..') || out.judgements.some((j) => j.file === rel)) continue;
            const body = read(path.join(root, rel));
            if (body === null) continue;
            out.judgements.push({ file: rel, number: judgementNumber(body) });
        }
    }
    return out;
}

const trim = (s) => String(s || '').replace(/^[\s*`_#>-]+|[\s*`_>]+$/g, '');

// The words a product would have to repeat: the first 「…」 on the line, else
// the fragment after the negation word (before it when nothing follows),
// either cut at the first 、，。；：.
function keywordOf(line) {
    const quoted = /「([^」]+)」/.exec(line);
    let k;
    if (quoted) k = quoted[1];
    else {
        const neg = NEGATION.exec(line);
        k = trim(line.slice(neg.index + neg[0].length).split(CUT)[0])
            || trim(line.slice(0, neg.index).split(CUT).pop());
    }
    return trim(k.split(CUT)[0]) || trim(line).slice(0, 20);
}

// Whether the product points at upstream line `ref.line`: `<n>:<line>`,
// `<path>:<line>` with the same file name, or a range of either that starts
// at that line. A wide range that merely spans it is not counted — the ask-4
// draft cited 108:127-144 and still dropped 108:138.
function cited(product, ref) {
    if (ref.number != null) {
        for (const m of product.matchAll(/(?<![\w./-])(\d+):(\d+)(?:[-–]\d+)?/g)) {
            if (Number(m[1]) === ref.number && Number(m[2]) === ref.line) return true;
        }
    }
    const base = path.posix.basename(ref.file);
    for (const m of product.matchAll(/([\w./-]+\.md):(\d+)(?:[-–]\d+)?/g)) {
        if (path.posix.basename(m[1]) === base && Number(m[2]) === ref.line) return true;
    }
    return false;
}

// The 1-based inclusive span of an upstream entry: its `from`–`to` when the
// caller passed `<file>:<from>-<to>`, else the whole file.
function spanOf(u, lines) {
    const lo = Number.isInteger(u.from) && u.from >= 1 ? u.from : 1;
    const hi = Number.isInteger(u.to) ? Math.min(u.to, lines.length) : lines.length;
    return [lo, hi];
}

function negations(upstream, productText) {
    const product = String(productText || '');
    const out = [];
    for (const u of upstream || []) {
        const file = String(u.file).replace(/\\/g, '/');
        const number = u.number == null ? null : Number(u.number);
        const lines = linesOf(u.text);
        const [lo, hi] = spanOf(u, lines);
        for (let i = Math.max(bodyStart(lines), lo - 1); i < hi; i++) {
            if (!NEGATION.test(lines[i])) continue;
            const keyword = keywordOf(lines[i]);
            if (product.includes(keyword) || cited(product, { file, line: i + 1, number })) continue;
            out.push({ file, line: i + 1, keyword });
        }
    }
    return out;
}

// A reply's cite holds when it names one of the upstream files by path (or a
// path ending in it) and every line it names is inside that file — inside its
// `<from>-<to>` span when one was given.
function holds(token, files) {
    const m = PATHISH.exec(token.replace(/[,，。;；:：)）]+$/, ''));
    if (!m || !m[2]) return false;
    const p = path.posix.normalize(m[1]);
    const hit = files.find((f) => f.file === p || f.file.endsWith('/' + p) || p.endsWith('/' + f.file));
    if (!hit) return false;
    const from = Number(m[2]);
    const to = m[3] ? Number(m[3]) : from;
    return from >= hit.lo && to >= from && to <= hit.hi;
}

function tally(replyText, upstream) {
    const files = (upstream || []).map((u) => {
        const [lo, hi] = spanOf(u, linesOf(u.text));
        return { file: String(u.file).replace(/\\/g, '/'), lo, hi };
    });
    let missing = 0;
    let changed = 0;
    const badCite = [];
    for (const line of linesOf(replyText)) {
        const m = REPLY.exec(line);
        if (!m) continue;
        if (m[1] === 'MISSING') missing++;
        else changed++;
        if (!holds(m[2], files)) badCite.push(line);
    }
    return { missing, changed, badCite };
}

// The cold reader's prompt: paths only, none of the writer's conclusions.
function brief(upstreamFiles, productFile) {
    return [
        '# 冷讀對照',
        '',
        '你沒看過寫這份產出的人怎麼想，也不要猜。只讀下面列的檔，每份整份讀完。',
        '',
        '上游原文（判決與使用者原話）：',
        ...upstreamFiles.map((f) => '- ' + f),
        '',
        '產出：',
        '- ' + productFile,
        '',
        '逐條列出上游的每一條規定、條件、數字與禁止事項（「不要」「不採用」這類句子一條都不能略過），再到產出裡找它。每條只回下面一種行：',
        '',
        '- 產出沒寫到：`MISSING: <上游 path:行> — <缺什麼>`',
        '- 產出寫了但走樣：`CHANGED: <上游 path:行> → <產出 path:行> — <怎麼走樣>`；上游裡被後來的判決取代的舊句，產出照舊句寫也算 CHANGED。',
        '- 每一條都寫到且沒走樣：只回一行 `clean`。',
        '',
        'path 照上面列的路徑原樣寫，行號是該檔的行號。不寫摘要、不寫理由段落、不寫其他種類的行。',
        '',
    ].join('\n');
}

module.exports = { sources, negations, tally, brief, judgementNumber };
```

5. 跑測試，看它通過：

```sh
node --test tests/upstream.test.js
```

6. Commit：

```sh
git add lib/upstream.js tests/upstream.test.js tests/fixtures/upstream/ask-4-draft.md
git diff --cached --name-only
git commit -m "feat(upstream): sources, negations, tally and the cold-read brief" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Task 2: `scripts/upstream.js` CLI

**Files:**
- Modify: `scripts/upstream.js` — 新檔：`sources`、`negations`、`brief`、`tally` 四個子命令，`--upstream` 認 `<file>:<from>-<to>`
- Test: `tests/upstream.test.js` — 檔尾加 CLI 的測試
- Read: `lib/upstream.js` — Task 1 的五個名字
- Read: `lib/registry.js` — `resolveRoot(value)`（:135）、`readSession(root, id)`（:213）、`todosOf(data)`（:1462）
- Read: `tests/tmp.js` — `tmp(prefix)` 給暫存目錄
- Read: `tests/cli-contract.test.js` — `spawns()`（:27）認得的啟動寫法

**Interfaces:**
- Consumes: `sources`、`negations`、`tally`、`brief`、`judgementNumber`（Task 1 `Produces:`）；`resolveRoot(value) → string`、`readSession(root, sessionId) → object | null`、`todosOf(data) → string[]`（`lib/registry.js`）
- Produces: `node scripts/upstream.js sources (--todo <id>... | --session <id>) [--root <dir>]`；`node scripts/upstream.js negations --upstream <file>[:<from>-<to>]... --product <file>`；`node scripts/upstream.js brief --upstream <file>[:<from>-<to>]... --product <file> --out <path>`；`node scripts/upstream.js tally <reply-file> --upstream <file>[:<from>-<to>]...`；`<file>:<from>-<to>` 只把那段行當上游，`tally` 對範圍外的引用記 `bad cite`；印行與 exit code 照 index `## 共用介面`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 寫失敗的測試。在 `tests/upstream.test.js` 的 `require` 區塊下加兩行：

```js
const { spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');
```

在 `tests/upstream.test.js` 檔尾加：

```js
const SCRIPT = path.join(__dirname, '..', 'scripts', 'upstream.js');
const run = (args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });

test('upstream.js sources --todo ask-4 prints the judgements, the words, then the index', () => {
  const r = run(['sources', '--todo', 'ask-4', '--root', ROOT]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const lines = r.stdout.trim().split('\n');
  assert.ok(lines.includes('judgement ' + J108 + ' 108'), r.stdout);
  assert.ok(lines.includes('judgement ' + J107 + ' 107'), r.stdout);
  assert.ok(lines.some((l) => /^words docs\/90-agent\/todo\/ask-4\.md:\d+-\d+$/.test(l)), r.stdout);
  assert.equal(lines[lines.length - 1], 'index ' + ASK4);
});

test('upstream.js sources prints upstream: none for no entry and for a session with no todo', () => {
  const none = run(['sources', '--todo', 'no-such-entry', '--root', ROOT]);
  assert.equal(none.status, 0);
  assert.equal(none.stdout.trim(), 'upstream: none');
  const root = tmp('fankeel-upstream-');
  const r = run(['sources', '--session', '00000000-0000-0000-0000-000000000000', '--root', root]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(r.stdout.trim(), 'upstream: none');
});

test('upstream.js negations prints the 一題多選 MISSING for the ask-4 draft and exits 1', () => {
  const r = run(['negations', '--upstream', J108, '--product', 'tests/fixtures/upstream/ask-4-draft.md', '--root', ROOT]);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.ok(r.stdout.split('\n').includes('MISSING: ' + J108 + ':138 「一題多選」'), r.stdout);
});

test('upstream.js negations prints negations: clean when every prohibition is carried', () => {
  const root = tmp('fankeel-upstream-');
  fs.writeFileSync(path.join(root, 'j.md'), '# 3 — t\n不採用「甲案」\n');
  fs.writeFileSync(path.join(root, 'p.md'), '甲案不做\n');
  const r = run(['negations', '--upstream', 'j.md', '--product', 'p.md', '--root', root]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(r.stdout.trim(), 'negations: clean');
});

test('upstream.js brief writes the prompt, and tally counts the reply with its bad cites', () => {
  const root = tmp('fankeel-upstream-');
  fs.mkdirSync(path.join(root, 'up'));
  fs.writeFileSync(path.join(root, 'up', 'j.md'), 'a\nb\nc\n');
  fs.writeFileSync(path.join(root, 'p.md'), 'x\n');
  const b = run(['brief', '--upstream', 'up/j.md', '--product', 'p.md', '--out', 'out/brief.md', '--root', root]);
  assert.equal(b.status, 0, b.stdout + b.stderr);
  assert.equal(b.stdout.trim(), 'brief: out/brief.md');
  const prompt = fs.readFileSync(path.join(root, 'out', 'brief.md'), 'utf8');
  assert.ok(prompt.includes('- up/j.md') && prompt.includes('- p.md'), prompt);
  fs.writeFileSync(path.join(root, 'reply.md'), 'MISSING: up/j.md:2 — b\nMISSING: up/j.md:7 — 沒這行\n');
  const t = run(['tally', 'reply.md', '--upstream', 'up/j.md', '--root', root]);
  assert.equal(t.status, 1, t.stdout + t.stderr);
  assert.deepEqual(t.stdout.trim().split('\n'), ['bad cite: MISSING: up/j.md:7 — 沒這行', 'cold read: 2 MISSING, 0 CHANGED, 1 bad cite']);
  fs.writeFileSync(path.join(root, 'reply.md'), 'clean\n');
  const c = run(['tally', 'reply.md', '--upstream', 'up/j.md', '--root', root]);
  assert.equal(c.status, 0, c.stdout + c.stderr);
  assert.equal(c.stdout.trim(), 'cold read: 0 MISSING, 0 CHANGED, 0 bad cite');
});

test('upstream.js takes --upstream <file>:<from>-<to> as only those lines', () => {
  const root = tmp('fankeel-upstream-');
  fs.mkdirSync(path.join(root, 'todo'));
  fs.writeFileSync(path.join(root, 'todo', 'x.md'), '不要甲\n使用者原話：不要乙\n不要丙\n');
  fs.writeFileSync(path.join(root, 'p.md'), '甲\n');
  const n = run(['negations', '--upstream', 'todo/x.md:2-2', '--product', 'p.md', '--root', root]);
  assert.equal(n.status, 1, n.stdout + n.stderr);
  assert.deepEqual(n.stdout.trim().split('\n'), ['MISSING: todo/x.md:2 「乙」']);
  const b = run(['brief', '--upstream', 'todo/x.md:2-2', '--product', 'p.md', '--out', 'b.md', '--root', root]);
  assert.equal(b.status, 0, b.stdout + b.stderr);
  assert.ok(fs.readFileSync(path.join(root, 'b.md'), 'utf8').includes('- todo/x.md:2-2'));
  fs.writeFileSync(path.join(root, 'reply.md'), 'MISSING: todo/x.md:3 — 範圍外\n');
  const t = run(['tally', 'reply.md', '--upstream', 'todo/x.md:2-2', '--root', root]);
  assert.equal(t.status, 1);
  assert.deepEqual(t.stdout.trim().split('\n'), ['bad cite: MISSING: todo/x.md:3 — 範圍外', 'cold read: 1 MISSING, 0 CHANGED, 1 bad cite']);
  const bad = run(['negations', '--upstream', 'todo/x.md:3-2', '--product', 'p.md', '--root', root]);
  assert.equal(bad.status, 1);
  assert.match(bad.stdout, /the span needs 1 <= from <= to/);
});

test('upstream.js with no subcommand prints its usage and exits 1', () => {
  const r = run([]);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /^usage: upstream\.js sources/);
});
```

2. 跑測試，看新加的七個失敗（`Cannot find module` 由子程序印在 stderr，status 1）：

```sh
node --test tests/upstream.test.js
```

3. 寫實作。在 `scripts/upstream.js`（新檔）寫：

```js
#!/usr/bin/env node
'use strict';
// scripts/upstream.js: the CLI over lib/upstream.js (TODO handoff-5).
//   sources    the judgements and 使用者原話 a task's TODO points at
//   negations  the prohibitions upstream that a product never mentions
//   brief      the cold reader's prompt, written to --out
//   tally      the count of that reader's reply, and the cites that miss
// Every printed line is the shape docs/90-agent/plans/2026-11-24-handoff-upstream-index.md
// lists under 共用介面; stages and skills read them as they are.
const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const registry = require('../lib/registry.js');
const upstream = require('../lib/upstream.js');

const USAGE = [
    'usage: upstream.js sources (--todo <id>... | --session <id>) [--root <dir>]',
    '       | negations --upstream <file>[:<from>-<to>]... --product <file> [--root <dir>]',
    '       | brief --upstream <file>[:<from>-<to>]... --product <file> --out <path> [--root <dir>]',
    '       | tally <reply-file> --upstream <file>[:<from>-<to>]... [--root <dir>]',
].join('\n');

const OPTIONS = {
    root: { type: 'string' },
    todo: { type: 'string', multiple: true },
    session: { type: 'string' },
    upstream: { type: 'string', multiple: true },
    product: { type: 'string' },
    out: { type: 'string' },
};

// The path as it is printed: relative to the root when inside it, posix.
function relOf(root, f) {
    const abs = path.resolve(root, f);
    const rel = path.relative(root, abs);
    return (rel && !rel.startsWith('..') && !path.isAbsolute(rel) ? rel : abs).split(path.sep).join('/');
}

// `<file>` or `<file>:<from>-<to>` — the second is the `words` span
// `sources` prints, so a TODO's 使用者原話 goes in without the rest of it.
// Only a trailing `:<digits>-<digits>` is a span, so `C:/…` stays a path.
function argOf(value) {
    const m = /^(.+):(\d+)-(\d+)$/.exec(value);
    if (!m) return { path: value, from: null, to: null };
    const from = Number(m[2]);
    const to = Number(m[3]);
    if (from < 1 || to < from) throw new Error(value + ': the span needs 1 <= from <= to');
    return { path: m[1], from, to };
}

const shown = (root, a) => relOf(root, a.path) + (a.from == null ? '' : ':' + a.from + '-' + a.to);

function loaded(root, args) {
    return args.map((a) => {
        const text = fs.readFileSync(path.resolve(root, a.path), 'utf8');
        const u = { file: relOf(root, a.path), text, number: upstream.judgementNumber(text) };
        if (a.from != null) Object.assign(u, { from: a.from, to: a.to });
        return u;
    });
}

function main(argv) {
    let parsed;
    try {
        parsed = parseArgs({ args: argv, allowPositionals: true, options: OPTIONS });
    } catch (e) {
        return { text: 'fankeel upstream: ' + e.message + '\n' + USAGE, code: 1 };
    }
    const { values, positionals } = parsed;
    const root = registry.resolveRoot(values.root);
    const [cmd, arg] = positionals;
    const usage = { text: USAGE, code: 1 };
    try {
        const ups = (values.upstream || []).map(argOf);
        if (cmd === 'sources') {
            let ids = values.todo || [];
            if (!ids.length) {
                if (!values.session) return usage;
                const data = registry.readSession(root, values.session);
                ids = data ? registry.todosOf(data) : [];
            }
            const s = upstream.sources(root, ids);
            // A TODO is an index, not upstream: with no judgement and no
            // 使用者原話 there is nothing to check against.
            if (!s.judgements.length && !s.words.length) return { text: 'upstream: none', code: 0 };
            const lines = s.judgements.map((j) => 'judgement ' + j.file + ' ' + (j.number == null ? '-' : j.number))
                .concat(s.words.map((w) => 'words ' + w.file + ':' + w.from + '-' + w.to))
                .concat(s.index.map((t) => 'index ' + t.file));
            return { text: lines.join('\n'), code: 0 };
        }
        if (cmd === 'negations') {
            if (!ups.length || !values.product) return usage;
            const product = fs.readFileSync(path.resolve(root, values.product), 'utf8');
            const found = upstream.negations(loaded(root, ups), product);
            if (!found.length) return { text: 'negations: clean', code: 0 };
            return { text: found.map((f) => 'MISSING: ' + f.file + ':' + f.line + ' 「' + f.keyword + '」').join('\n'), code: 1 };
        }
        if (cmd === 'brief') {
            if (!ups.length || !values.product || !values.out) return usage;
            for (const f of ups.map((a) => a.path).concat(values.product)) {
                if (!fs.existsSync(path.resolve(root, f))) return { text: 'fankeel upstream: ' + f + ' not found', code: 1 };
            }
            const out = path.resolve(root, values.out);
            fs.mkdirSync(path.dirname(out), { recursive: true });
            fs.writeFileSync(out, upstream.brief(ups.map((a) => shown(root, a)), relOf(root, values.product)));
            return { text: 'brief: ' + values.out, code: 0 };
        }
        if (cmd === 'tally') {
            if (!arg || !ups.length) return usage;
            const t = upstream.tally(fs.readFileSync(path.resolve(root, arg), 'utf8'), loaded(root, ups));
            const lines = t.badCite.map((l) => 'bad cite: ' + l.trim());
            lines.push('cold read: ' + t.missing + ' MISSING, ' + t.changed + ' CHANGED, ' + t.badCite.length + ' bad cite');
            return { text: lines.join('\n'), code: t.missing || t.changed || t.badCite.length ? 1 : 0 };
        }
    } catch (e) {
        return { text: 'fankeel upstream: ' + e.message, code: 1 };
    }
    return usage;
}

if (require.main === module) {
    const { text, code } = main(process.argv.slice(2));
    process.stdout.write(text + '\n');
    process.exit(code);
}
```

4. 跑本檔與 CLI 合約測試，看它通過：

```sh
git add scripts/upstream.js
node --test tests/upstream.test.js tests/cli-contract.test.js
```

5. 拿 ask-4 案例手跑一次 CLI，確認印出的就是 §8 那一筆：

```sh
node scripts/upstream.js negations --upstream docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md --product tests/fixtures/upstream/ask-4-draft.md
node scripts/upstream.js sources --todo ask-4
```

第一個命令的輸出要有 `MISSING: docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md:138 「一題多選」`、exit 1；第二個要有 `judgement … 107`、`judgement … 108` 與最後一行 `index docs/90-agent/todo/ask-4.md`。

6. Commit：

```sh
git add scripts/upstream.js tests/upstream.test.js
git diff --cached --name-only
git commit -m "feat(upstream): scripts/upstream.js sources, negations, brief, tally" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Coverage

| promise | task |
|---|---|
| `lib/upstream.js` 的 `sources(root, todoIds)` 回傳每個 TODO 檔的路徑（標成索引）、TODO 正文裡用 markdown 連結指到 `judgements/` 的每份判決路徑與判決 H1 的編號 | Task 1 |
| `scripts/upstream.js sources --todo <id>...` 或 `--session <id>`（取 entry 的 `todo` 欄）把 `sources` 一行一個印出 | Task 2 |
| `lib/upstream.js` 的 `negations(upstreamFiles, productText)` 從上游每份檔抽出含「不要／不用／不准／不得／不能／不可／別／禁止／不採用／走不通／never／do not／don't」的行 | Task 1 |
| 產出裡出現該關鍵詞，或出現該行的引用（`<判決編號>:<行>`、從該行起頭的 `<編號>:<行>-<迄>`（起點在別行的寬範圍不算：草稿引 `108:127-144` 卻漏了 138 行，寬引用正是漏寫藏身的地方）、或 `<path>:<行>`），就算有寫到 | Task 1 |
| `scripts/upstream.js negations --upstream <file>... --product <file>` 印出每筆 MISSING，有任何一筆 exit 1 | Task 2 |
| `scripts/upstream.js brief --upstream <file>... --product <file> --out <path>` 寫一份給 `fankeel:fankeel-reader` 的 prompt | Task 1（`brief` 內文）、Task 2（CLI） |
| `scripts/upstream.js tally <reply-file> --upstream <file>...` 檢查每筆引用的上游 path:行號存在於該檔行數內 | Task 1（`tally`）、Task 2（CLI） |
| index 共用介面「`--upstream` 的範圍寫法」：`<file>:<from>-<to>` 只把該檔第 from 到 to 行當上游，`tally` 對範圍外的行號也算 `bad cite` | Task 1（`from`／`to`）、Task 2（參數解析與 CLI 測試） |
| `tests/fixtures/upstream/ask-4-draft.md` 存案例的第一版草稿原文（從 transcript 第 391 行抽出，一字不改） | Task 1 |
| `tests/upstream.test.js`：`negations` 拿判決 108 與該草稿（草稿裡「一題多選」出現 0 次），結果含 `2026-11-23-ask-image-retention-rejudge.md:138 「一題多選」` 這筆 MISSING；拿同一份判決與現行 `docs/90-agent/todo/ask-4.md`，這一筆不出現 | Task 1、Task 2 |
| `tests/upstream.test.js`：`sources` 對 ask-4 回傳兩份判決路徑與編號 107、108，並標 ask-4 本身是索引；`tally` 對一份含不存在行號的回覆回報 `bad cite` | Task 1、Task 2 |
