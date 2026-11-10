---
status: current
last_verified: 2026-11-10
---

# why.js 與 ask 分支外追問 Implementation Plan

**Goal:** 查「當初為什麼」不必再花一次判官；判官問題的回答落在分支外時，由使用者按選項決定要不要重問，主控自己跑第二輪。
**Architecture:** `scripts/why.js` 沿用 `lib/docsearch.js` 的頁面清單（角色改由呼叫端傳入），掃現行與歷史文件、ask 的 brief 與 `git log`，最新在前一筆一行、帶上下文。`lib/askhuman.js` 新增兩題追問與 `## 追問` 段，`scripts/judge.js` 的 `answered` 在分支外時印追問、新 verb `followup` 寫回答；`pendingFor` 認得「等追問」的判決，所以 `hooks/gate.js:417` 的原文檢查不改就涵蓋追問。
**Tech Stack:** Node >=22.13（`package.json` engines），只用標準庫（`node:fs`、`node:path`、`node:child_process`、`node:util`），測試用 `node:test` 與 `node:assert/strict`。
**Spec:** ../../../.fankeel/build/task-20261110T021506/design.md

## Global Constraints

- `package.json` 沒有任何 `dependencies`；不新增依賴。
- 每個檔案開頭 `'use strict';`，四格縮排，單引號（照 `lib/askhuman.js`、`lib/docsearch.js`、`scripts/judge.js`）。
- 腳本的旗標表必須是字面物件 `const OPTIONS = { name: { type: 'string' } }`：`lib/skills.js` 的 `acceptedFlags()` 從原始碼讀這個形狀，skill 裡寫到該腳本的旗標不在表裡就會讓 skill 測試失敗（`scripts/judge.js:24-40` 的註解）。
- 測試的暫存目錄一律用 `tests/tmp.js` 的 `tmp(prefix)`。
- 腳本失敗時印一行到 stdout 並 `process.exit(1)`（照 `scripts/judge.js` 的 `fail`）。
- `lib/docsearch.js` 的 `search()` 與 station 的 `GET /station/search` 行為不變：`docs/90-agent/reference/station.md:1456` 寫明只開 reference 與 decision。
- commit 訊息第一行要符合 profile 的 `commit.format`：`^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`。
- 實作者只跑自己的測試檔；主控在提交一組前跑 `suite.js --fast`。

## Risks

- 掃現行文件後常見詞（例如 `guard.js`）的前 20 筆被現行頁佔滿 — Task 1 — 測試只驗排序規則；實測留給 verify 的四詞重放。
- 已經答過、decision 是舊字串「分支外 — 第二次 /fankeel-ask 帶 --record …」的判決，若被 `pendingFor` 當成等追問，同一 session 之後的每個 AskUserQuestion 都會被 gate 擋 — Task 2 — `pendingFor` 只認新字串 `OUTSIDE_DECISION` 完全相等，測試含舊字串回 null 一例。
- 追問的選項描述若帶絕對路徑，`judge.js answered` 與 `pendingFor` 算出的路徑大小寫或斜線不同，gate 的原文比對會失敗 — Task 2 — 描述只放判決檔的 basename，兩邊都用 `path.basename`。
- `fankeel-ask`／`fankeel-survey` 的 SKILL.md 有大小與旗標測試（`tests/skill-size.test.js`、`tests/skills.test.js`） — Task 3 — 只加三句，跑這兩個測試檔。

## Task 1: why.js

**Files:**
- Modify: `lib/docsearch.js` — `pagesOf(dir, roles)` 角色改由參數傳入（預設 `SEARCHED`），匯出 `pagesOf`、`titleOf`
- Modify: `scripts/why.js` — 新檔，指令本體
- Read: `lib/docs.js` — `read(root).tree.buckets` 的形狀，找 records 目錄
- Read: `tests/tmp.js` — 暫存目錄
- Test: `tests/why.test.js`

**Interfaces:**
- Consumes: none
- Produces: `node scripts/why.js <詞或路徑>... [--limit 20] [--project <dir>]`，第一行 `why: <詞> — 最新在前；現行以外都是當時的紀錄`，每筆 `<YYYY-MM-DD>  <種類>  <path:line|sha>  <命中行>[  → <連結>]`，上下文行以四格空白開頭，結尾 `還有 N 筆沒列`（N>0）與 `沒掃的：聊天裡的決定`；`require('../scripts/why.js')` 匯出 `why(dir, terms) → rows`、`format(terms, rows, limit) → string`；`lib/docsearch.js` 匯出 `pagesOf(dir, roles?) → [{ rel, role }]`、`titleOf(text, rel) → string`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. 在 `tests/why.test.js` 寫：

In `tests/why.test.js`, write the whole file:

```js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const docsearch = require('../lib/docsearch.js');
const { why, format } = require('../scripts/why.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'why.js');
const TASK = 'task-20260105T010101';

function put(dir, rel, text) {
    const file = path.join(dir, ...rel.split('/'));
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
}

function git(dir, args) {
    return execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: dir, encoding: 'utf8' });
}

// One page per kind, a TODO hit only by its file name, an ask brief, and a
// commit carrying Fankeel-Task with its records directory present.
function seed() {
    const dir = tmp('fankeel-why-');
    put(dir, '.fankeel/docs.json', JSON.stringify({ buckets: [
        { path: 'docs/reference', role: 'reference' },
        { path: 'docs/decisions', role: 'decision' },
        { path: 'docs/archive', role: 'archive' },
        { path: 'docs/todo', role: 'todo' },
        { path: 'docs/judgements', role: 'report' },
        { path: 'docs/records', role: 'report' },
    ] }));
    put(dir, 'docs/decisions/2026-01-02-pick-colour.md', '# Pick colour\n\nWe chose warm.\nBecause of the pane-12 complaint.\nIt was cheaper.\n');
    put(dir, 'docs/archive/2026-01-05-pane-plan.md', '# Pane plan\n\npane-12 is dropped.\n');
    put(dir, 'docs/todo/pane-12.md', '---\nlabel: pane\ndone:\n  at: 2026-01-06\n  sha: abc1234\n---\n\n# Pane web button\n\nNot doing it.\n');
    put(dir, 'docs/reference/pane.md', '# Pane\n\nSee pane-12 for history.\n');
    put(dir, 'docs/judgements/2026-01-03-pane.md', '---\njudged: 2026-01-03T00:00:00.000Z\n---\n\n# Pane judgement\n\nKeep pane-12 out.\n');
    put(dir, 'docs/records/' + TASK + '/survey.md', '# survey\n\nnothing here\n');
    put(dir, '.fankeel/build/ask/3-pane-brief.md', '# brief\n\nWhy was pane-12 dropped?\n');
    git(dir, ['init', '-q']);
    git(dir, ['add', '-A']);
    git(dir, ['commit', '-q', '-m', 'docs: drop pane-12\n\nFankeel-Task: ' + TASK]);
    return dir;
}

const row = (rows, where) => rows.find((r) => r.where.startsWith(where));

test('every term must appear in the page: two terms keep only the page holding both', () => {
    const dir = seed();
    const rows = why(dir, ['pane-12', 'cheaper']);
    assert.deepEqual(rows.map((r) => r.where), ['docs/decisions/2026-01-02-pick-colour.md:4']);
});

test('a hit line carries the line above and the line below, and a page kind for each bucket', () => {
    const dir = seed();
    const rows = why(dir, ['pane-12']);
    const decision = row(rows, 'docs/decisions/');
    assert.equal(decision.kind, '決策');
    assert.equal(decision.text, 'Because of the pane-12 complaint.');
    assert.deepEqual(decision.around, ['We chose warm.', 'It was cheaper.']);
    assert.equal(row(rows, 'docs/archive/').kind, '封存');
    assert.equal(row(rows, 'docs/judgements/').kind, '判決');
    assert.equal(row(rows, 'docs/reference/').kind, '現行');
    assert.equal(row(rows, '.fankeel/build/ask/').kind, 'brief');
});

test('a page matched only by its path shows line 1 and its title, no context, and a TODO links its done sha', () => {
    const dir = seed();
    const todo = row(why(dir, ['pane-12']), 'docs/todo/');
    assert.equal(todo.where, 'docs/todo/pane-12.md:1');
    assert.equal(todo.text, 'Pane web button');
    assert.deepEqual(todo.around, []);
    assert.equal(todo.link, '→ abc1234');
});

test('a commit whose message holds the term is a row, linked to its records directory', () => {
    const dir = seed();
    const commit = why(dir, ['pane-12']).find((r) => r.kind === 'commit');
    assert.ok(commit, 'no commit row');
    assert.equal(commit.text, 'docs: drop pane-12');
    assert.equal(commit.link, '→ docs/records/' + TASK + '/');
});

test('rows run newest first, and a term that is a tracked path reads its git log', () => {
    const dir = seed();
    const rows = why(dir, ['pane-12']);
    const at = (where) => rows.findIndex((r) => r.where.startsWith(where));
    assert.ok(at('docs/archive/') < at('docs/judgements/'));
    assert.ok(at('docs/judgements/') < at('docs/decisions/'));
    const byPath = why(dir, ['docs/archive/2026-01-05-pane-plan.md']);
    assert.ok(byPath.some((r) => r.kind === 'commit' && r.text === 'docs: drop pane-12'));
});

test('format prints the head, the rows with indented context, how many were left out, and what was not read', () => {
    const dir = seed();
    const rows = why(dir, ['pane-12']);
    const out = format(['pane-12'], rows, 2).split('\n');
    assert.equal(out[0], 'why: pane-12 — 最新在前；現行以外都是當時的紀錄');
    assert.ok(out.includes('還有 ' + (rows.length - 2) + ' 筆沒列'));
    assert.equal(out[out.length - 1], '沒掃的：聊天裡的決定');
    const full = format(['pane-12'], rows, 20);
    assert.match(full, /\n {4}We chose warm\.\n/);
    assert.ok(!full.includes('筆沒列'));
});

test('the station default still searches reference and decision pages only', () => {
    const dir = seed();
    const rels = docsearch.pagesOf(dir).map((p) => p.rel).sort();
    assert.deepEqual(rels, ['docs/decisions/2026-01-02-pick-colour.md', 'docs/reference/pane.md']);
});

test('the command prints the rows for --project and refuses no terms', () => {
    const dir = seed();
    const out = execFileSync(process.execPath, [SCRIPT, 'pane-12', '--project', dir], { encoding: 'utf8' });
    assert.match(out, /^why: pane-12 /);
    assert.match(out, /決策 {2}docs\/decisions\/2026-01-02-pick-colour\.md:4 {2}Because of the pane-12 complaint\./);
    let code = 0;
    try { execFileSync(process.execPath, [SCRIPT, '--project', dir], { encoding: 'utf8' }); } catch (e) { code = e.status; }
    assert.equal(code, 1);
});
```

2. Run it and watch it fail:

```
node --test tests/why.test.js
```

Expected: `Cannot find module '../scripts/why.js'`.

3. Write the minimal implementation. In `lib/docsearch.js`, replace `function pagesOf(dir) {` through its closing brace (lines 72-93) with:

In `lib/docsearch.js`, replace `pagesOf` with:

```js
// Each searchable page once, with the label the page shows: a reference page
// written for people (`audience: 'human'`) is a guide. `roles` defaults to the
// station's two; `scripts/why.js` passes the pages that record a moment too.
function pagesOf(dir, roles = SEARCHED) {
    const tree = treeOf(dir);
    if (!tree) return [];
    const seen = new Set();
    const out = [];
    for (const b of tree.buckets) {
        if (!roles.includes(b.role)) continue;
        const found = [];
        mdUnder(dir, b.path, found);
        for (const rel of found) {
            if (seen.has(rel)) continue;
            seen.add(rel);
            const role = docs.roleOf(tree, rel);
            if (!roles.includes(role)) continue;
            const bucket = docs.bucketOf(tree, rel);
            out.push({ rel, role: role === 'reference' && bucket && bucket.audience === 'human' ? 'guide' : role });
        }
    }
    return out;
}
```

In `lib/docsearch.js`, change the last line to:

```js
module.exports = { search, searchDirs, pagesOf, titleOf };
```

In `scripts/why.js`, write the whole file:

```js
#!/usr/bin/env node
'use strict';

// "Why is it like this": every page that records a moment — decisions, the
// archive, plans, reports, judgements, records, TODO — plus the current pages,
// the uncommitted ask briefs and git log, newest first, one row per hit with
// the line above and below it. No model is dispatched; the station's search
// (lib/docsearch.js) keeps to current pages, this command is the way into the rest.

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { parseArgs } = require('node:util');
const docs = require('../lib/docs.js');
const docsearch = require('../lib/docsearch.js');

const OPTIONS = {
    limit: { type: 'string' },
    project: { type: 'string' },
};

const ROLES = ['reference', 'decision', 'archive', 'plan', 'report', 'todo'];
const KIND = { reference: '現行', guide: '現行', decision: '決策', archive: '封存', plan: '計畫', todo: 'TODO' };
const REPORT_KIND = { judgements: '判決', records: '紀錄' };
const LIMIT = 20;
const CUT = 120;
const MAX_BYTES = 512 * 1024;

function fail(msg) {
    process.stdout.write(msg + '\n');
    process.exit(1);
}

function git(dir, args) {
    try {
        return execFileSync('git', args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 });
    } catch (e) {
        return '';
    }
}

const cut = (s) => {
    const t = String(s).trim();
    return t.length > CUT ? t.slice(0, CUT) + '…' : t;
};

function frontmatterOf(text) {
    const m = /^﻿?---\r?\n([\s\S]*?)\r?\n---/.exec(text);
    return m ? m[1] : '';
}

function kindOf(p) {
    if (p.role !== 'report') return KIND[p.role] || p.role;
    const parts = p.rel.split('/');
    for (const [dir, kind] of Object.entries(REPORT_KIND)) if (parts.includes(dir)) return kind;
    return '報告';
}

// The file name's date, a task id's, a frontmatter date, else the file's
// mtime — no git per file, so a hundred hits stay inside five seconds.
function dateOf(dir, rel, text) {
    let m = /(\d{4}-\d{2}-\d{2})/.exec(rel);
    if (m) return m[1];
    m = /task-(\d{4})(\d{2})(\d{2})T/.exec(rel);
    if (m) return m[1] + '-' + m[2] + '-' + m[3];
    m = /^\s*(?:judged|date|at|last_verified):\s*["']?(\d{4}-\d{2}-\d{2})/m.exec(frontmatterOf(text));
    if (m) return m[1];
    try {
        return fs.statSync(path.join(dir, rel)).mtime.toISOString().slice(0, 10);
    } catch (e) {
        return '';
    }
}

function todoSha(text) {
    const m = /^done:[ \t]*\r?\n(?:[ \t]+.*\r?\n)*?[ \t]+sha:[ \t]*([0-9a-f]{7,40})/m.exec(frontmatterOf(text) + '\n');
    return m ? '→ ' + m[1] : null;
}

function pageRow(dir, rel, kind, terms) {
    const file = path.join(dir, ...rel.split('/'));
    let text;
    try {
        if (fs.statSync(file).size > MAX_BYTES) return null;
        text = fs.readFileSync(file, 'utf8');
    } catch (e) {
        return null;
    }
    const hay = (rel + '\n' + text).toLowerCase();
    if (!terms.every((t) => hay.includes(t))) return null;
    const lines = text.split(/\r?\n/);
    const at = lines.findIndex((l) => l.toLowerCase().includes(terms[0]));
    const near = at < 0 ? [] : [lines[at - 1], lines[at + 1]].filter((l) => l !== undefined && l.trim() !== '').map(cut);
    return {
        date: dateOf(dir, rel, text),
        kind,
        where: rel + ':' + (at < 0 ? 1 : at + 1),
        text: at < 0 ? docsearch.titleOf(text, rel) : cut(lines[at]),
        around: near,
        link: kind === 'TODO' ? todoSha(text) : null,
        page: true,
    };
}

function briefs(dir) {
    let names;
    try {
        names = fs.readdirSync(path.join(dir, '.fankeel', 'build', 'ask'));
    } catch (e) {
        return [];
    }
    return names.filter((n) => n.endsWith('-brief.md')).sort().map((n) => '.fankeel/build/ask/' + n);
}

function recordsDir(dir) {
    const { tree } = docs.read(dir);
    const bucket = tree && tree.buckets.find((b) => /(^|\/)records$/.test(b.path));
    return bucket ? bucket.path : null;
}

// A first term that is a tracked path reads that path's history, the other
// terms narrowing it; otherwise every term must be in the commit message.
function commitRows(dir, raw) {
    const tracked = git(dir, ['ls-files', '--', raw[0]]).trim() !== '';
    const greps = (tracked ? raw.slice(1) : raw).map((t) => '--grep=' + t);
    const args = ['log', '-i', '--fixed-strings', '--all-match', ...greps, '--format=%x1e%cs %h %s%x1f%(trailers:key=Fankeel-Task,valueonly)'];
    if (tracked) args.push('--follow', '--', raw[0]);
    const records = recordsDir(dir);
    const rows = [];
    for (const chunk of git(dir, args).split('\x1e')) {
        if (!chunk.trim()) continue;
        const [head, trailer = ''] = chunk.split('\x1f');
        const m = /^(\S+) (\S+) ?(.*)$/.exec(head.trim());
        if (!m) continue;
        const task = trailer.trim().split(/\r?\n/)[0];
        const linked = records && task && fs.existsSync(path.join(dir, ...records.split('/'), task));
        rows.push({ date: m[1], kind: 'commit', where: m[2], text: cut(m[3]), around: [], link: linked ? '→ ' + records + '/' + task + '/' : null, page: false });
    }
    return rows;
}

function why(dir, raw) {
    const terms = raw.map((t) => String(t).toLowerCase());
    const rows = [];
    for (const p of docsearch.pagesOf(dir, ROLES)) {
        const r = pageRow(dir, p.rel, kindOf(p), terms);
        if (r) rows.push(r);
    }
    for (const rel of briefs(dir)) {
        const r = pageRow(dir, rel, 'brief', terms);
        if (r) rows.push(r);
    }
    rows.push(...commitRows(dir, raw));
    rows.sort((a, b) => (a.date === b.date ? Number(b.page) - Number(a.page) : a.date < b.date ? 1 : -1));
    return rows;
}

function format(raw, rows, limit) {
    const lines = ['why: ' + raw.join(' ') + ' — 最新在前；現行以外都是當時的紀錄'];
    if (!rows.length) lines.push('沒有命中');
    for (const r of rows.slice(0, limit)) {
        lines.push([r.date || '----------', r.kind, r.where, r.text].join('  ') + (r.link ? '  ' + r.link : ''));
        for (const a of r.around) lines.push('    ' + a);
    }
    if (rows.length > limit) lines.push('還有 ' + (rows.length - limit) + ' 筆沒列');
    lines.push('沒掃的：聊天裡的決定');
    return lines.join('\n');
}

function main(argv) {
    const { values, positionals } = parseArgs({ args: argv, strict: false, allowPositionals: true, options: OPTIONS });
    for (const f of Object.keys(OPTIONS)) if (values[f] !== undefined && typeof values[f] !== 'string') fail('--' + f + ' needs a value.');
    if (!positionals.length) fail('why.js <詞或路徑>... [--limit 20] [--project <dir>]');
    const limit = values.limit === undefined ? LIMIT : Number(values.limit);
    if (!Number.isInteger(limit) || limit < 1) fail('--limit needs a whole number above 0.');
    const dir = path.resolve(values.project || process.cwd());
    process.stdout.write(format(positionals, why(dir, positionals), limit) + '\n');
}

if (require.main === module) main(process.argv.slice(2));

module.exports = { why, format };
```

4. Run it and watch it pass:

```
node --test tests/why.test.js
```

Expected: `# pass 8`, `# fail 0`.

5. Commit: `feat: why.js lists the pages and commits behind a term, newest first`.

## Task 2: ask 分支外的追問與 judge.js followup

**Files:**
- Modify: `lib/askhuman.js` — 新 `OUTSIDE_DECISION`、`followupOf`、`followupSectionOf`、`hasFollowup`；`parseAnswered` 的列多一個 `outside`；`pendingFor` 認得等追問
- Modify: `scripts/judge.js` — `answered` 分支外時印 `questions:`；新 verb `followup`
- Read: `tests/tmp.js` — 暫存目錄
- Read: `lib/registry.js` — 測試的 `ensureLayout`、`writeSession`
- Test: `tests/askhuman.test.js`
- Test: `tests/judge-followup.test.js`

**Interfaces:**
- Consumes: none
- Produces: `askhuman.OUTSIDE_DECISION === '分支外 — 照 questions: 追問'`；`askhuman.followupOf(rows, name) → [question, question]`（AskUserQuestion 的 questions 形狀，headers `判官 追問`、`判官 補充`）；`askhuman.followupSectionOf(asked, answers, iso) → { section, decision, supplement } | { missing }`；`askhuman.hasFollowup(text) → boolean`；`node scripts/judge.js followup --session <id> --record <judgement.md> --answers <path|->` 印 `decision: 重問 — 寫第二份 brief` 或 `decision: 照 pick:` 或 `decision: 先不做` 或 `decision: 追問也在分支外 — 照回答處理`，有補充時再印 `supplement: <text>`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing tests. In `tests/askhuman.test.js`, change line 177's expected decision and add tests at the end of the file.

In `tests/askhuman.test.js`, replace `assert.equal(r.decision, '分支外 — 第二次 /fankeel-ask 帶 --record <path>');` with:

```js
    assert.equal(r.decision, '分支外 — 照 questions: 追問');
```

In `tests/askhuman.test.js`, append at the end of the file:

```js
const { followupOf, followupSectionOf, hasFollowup, OUTSIDE_DECISION } = askhuman;

test('followupOf asks what to do with the outside answers and what to add, naming the record by its file name', () => {
    const rows = [{ q: '要不要留舊路徑？', assumed: '拿掉', answer: '看情況', branch: null, off: true, outside: true }];
    const asked = followupOf(rows, '2026-10-30-new.md');
    assert.deepEqual(asked.map((q) => q.header), ['判官 追問', '判官 補充']);
    assert.equal(asked[0].question, '你的回答「看情況」不在判官給的選項裡，要怎麼辦？');
    assert.deepEqual(asked[0].options.map((o) => o.label), ['帶我的回答重問判官 (Recommended)', '照原 pick 做', '先不做']);
    assert.ok(asked[0].options[0].description.includes('record: 2026-10-30-new.md'));
    assert.deepEqual(asked[1].options.map((o) => o.label), ['沒有要補充 (Recommended)', '我要補充（寫在 Other）']);
    assert.ok(asked.every((q) => q.multiSelect === false));
});

test('followupSectionOf files the choice and the supplement, and names what is missing', () => {
    const asked = followupOf([{ answer: '看情況', outside: true }], 'x.md');
    const reask = followupSectionOf(asked, { [asked[0].question]: '帶我的回答重問判官 (Recommended)', [asked[1].question]: '也看一下舊版的頁' }, '2026-11-10T00:00:00.000Z');
    assert.equal(reask.decision, '重問 — 寫第二份 brief');
    assert.equal(reask.supplement, '也看一下舊版的頁');
    assert.match(reask.section, /^## 追問\n\nfollowup: 2026-11-10T00:00:00.000Z\nchoice: 帶我的回答重問判官 \(Recommended\)\nsupplement: 也看一下舊版的頁\ndecision: 重問 — 寫第二份 brief\n$/);
    const keep = followupSectionOf(asked, { [asked[0].question]: '照原 pick 做', [asked[1].question]: '沒有要補充 (Recommended)' }, 'T');
    assert.deepEqual([keep.decision, keep.supplement], ['照 pick:', '']);
    assert.match(keep.section, /^supplement: 無$/m);
    assert.equal(followupSectionOf(asked, { [asked[0].question]: '先不做' }, 'T').decision, '先不做');
    assert.equal(followupSectionOf(asked, { [asked[0].question]: '我自己來' }, 'T').decision, '追問也在分支外 — 照回答處理');
    assert.deepEqual(followupSectionOf(asked, {}, 'T'), { missing: asked[0].question });
});

test('pendingFor returns the follow-up for an answer outside every option, and nothing once followed up or under the old wording', () => {
    const root = tmp('fankeel-askhuman-followup-');
    const A = 'aaaaaaaa-1111-2222-3333-444444444444';
    const file = judgement(root, '2026-10-30-new.md', { judged: '2026-10-30T10:00:00.000Z', session: A });
    const p = parse(fs.readFileSync(file, 'utf8'));
    const { rows, decision } = answersOf(p, { [ANSWER_KEY_2]: '看情況' });
    assert.equal(decision, OUTSIDE_DECISION);
    fs.appendFileSync(file, '\n' + sectionOf(rows, decision, '2026-10-30T11:00:00.000Z'));
    const pending = pendingFor(root, A);
    assert.equal(pending.file, file);
    assert.deepEqual(pending.questions, followupOf(rows, '2026-10-30-new.md'));
    assert.equal(hasFollowup(fs.readFileSync(file, 'utf8')), false);
    const asked = pending.questions;
    fs.appendFileSync(file, '\n' + followupSectionOf(asked, { [asked[0].question]: '先不做' }, 'T').section);
    assert.equal(hasFollowup(fs.readFileSync(file, 'utf8')), true);
    assert.equal(pendingFor(root, A), null);

    const old = judgement(root, '2026-10-31-old-wording.md', { judged: '2026-10-31T10:00:00.000Z', session: A });
    fs.appendFileSync(old, '\n' + sectionOf(rows, '分支外 — 第二次 /fankeel-ask 帶 --record ' + old, '2026-10-31T11:00:00.000Z'));
    assert.equal(pendingFor(root, A), null);
});
```

In `tests/judge-followup.test.js`, write the whole file:

```js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'judge.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';

const ONE_QUESTION = [
    'pick: b',
    'why: fewer stops',
    'ask human:',
    '  - q: 用哪個坡度？',
    '    option: 緩 → 走平路線',
    '      pro: 好走',
    '      con: 慢',
    '    option: 陡 (assumed)',
    '      pro: 快',
    '      con: 累',
    '    reason: 檔案沒有坡度資料',
    '',
].join('\n');

function seed() {
    const root = tmp('fankeel-judge-followup-');
    registry.ensureLayout(root);
    registry.writeSession(root, A, { task: 'pick a ramp', stage: 'design', route: ['survey', 'design'], active: true, claims: [],
        started: new Date().toISOString(), updated: new Date().toISOString() });
    fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
    fs.writeFileSync(path.join(root, 'docs', 'README.md'), '# docs\n\n## Judgements\n\n| question | record |\n|---|---|\n\n## Roles\n');
    fs.writeFileSync(path.join(root, 'brief.md'), '# Which ramp?\n\noptions: a, b\n');
    fs.writeFileSync(path.join(root, 'answer.md'), ONE_QUESTION);
    return root;
}

function run(root, args) {
    try {
        return { out: execFileSync(process.execPath, [SCRIPT, ...args, '--root', root], { encoding: 'utf8' }), code: 0 };
    } catch (e) {
        return { out: String(e.stdout || ''), code: e.status };
    }
}

function questionsIn(out) {
    const line = out.split('\n').find((l) => l.startsWith('questions: '));
    return line ? JSON.parse(line.slice('questions: '.length)) : null;
}

function recorded(root) {
    const rec = run(root, ['record', '--session', A, '--brief', path.join(root, 'brief.md'), '--answer', path.join(root, 'answer.md'), '--slug', 'ramp']);
    assert.equal(rec.code, 0, rec.out);
    const dir = path.join(root, 'docs', 'judgements');
    return { file: path.join(dir, fs.readdirSync(dir).find((f) => f.endsWith('.md'))), asked: questionsIn(rec.out) };
}

function answers(root, name, map) {
    const file = path.join(root, name);
    fs.writeFileSync(file, JSON.stringify(map));
    return file;
}

test('answered prints the follow-up questions for an answer outside every option, and none for an option', () => {
    const root = seed();
    const { file, asked } = recorded(root);
    const out = run(root, ['answered', '--session', A, '--record', file, '--answers', answers(root, 'a.json', { [asked[0].question]: '看情況' })]);
    assert.equal(out.code, 0, out.out);
    assert.match(out.out, /^decision: 分支外 — 照 questions: 追問$/m);
    const follow = questionsIn(out.out);
    assert.deepEqual(follow.map((q) => q.header), ['判官 追問', '判官 補充']);
    assert.ok(follow[0].options[0].description.includes('record: ' + path.basename(file)));

    const other = seed();
    const second = recorded(other);
    const plain = run(other, ['answered', '--session', A, '--record', second.file, '--answers', answers(other, 'a.json', { [second.asked[0].question]: '陡' })]);
    assert.equal(plain.code, 0, plain.out);
    assert.equal(questionsIn(plain.out), null);
});

test('followup files ## 追問 once, prints the decision and the supplement, and refuses a record with no outside answer', () => {
    const root = seed();
    const { file, asked } = recorded(root);
    const out = run(root, ['answered', '--session', A, '--record', file, '--answers', answers(root, 'a.json', { [asked[0].question]: '看情況' })]);
    const follow = questionsIn(out.out);
    const picked = answers(root, 'f.json', { [follow[0].question]: '帶我的回答重問判官 (Recommended)', [follow[1].question]: '也看坡度圖' });
    const first = run(root, ['followup', '--session', A, '--record', file, '--answers', picked]);
    assert.equal(first.code, 0, first.out);
    assert.match(first.out, /^decision: 重問 — 寫第二份 brief$/m);
    assert.match(first.out, /^supplement: 也看坡度圖$/m);
    const text = fs.readFileSync(file, 'utf8');
    assert.equal(text.split('## 追問').length - 1, 1);
    const again = run(root, ['followup', '--session', A, '--record', file, '--answers', picked]);
    assert.equal(again.code, 1);
    assert.match(again.out, /追問/);

    const other = seed();
    const second = recorded(other);
    run(other, ['answered', '--session', A, '--record', second.file, '--answers', answers(other, 'a.json', { [second.asked[0].question]: '陡' })]);
    const none = run(other, ['followup', '--session', A, '--record', second.file, '--answers', picked]);
    assert.equal(none.code, 1);
    assert.match(none.out, /分支外/);
});
```

2. Run them and watch them fail:

```
node --test tests/askhuman.test.js tests/judge-followup.test.js
```

Expected: the line-177 test fails on the old decision string; `followupOf is not a function`; `judge-followup` fails on `questionsIn(...)` being `null` and on the unknown verb.

3. Write the minimal implementation. In `lib/askhuman.js`, replace line 18 with the new constants:

In `lib/askhuman.js`, replace `const OUTSIDE_DECISION = '分支外 — 第二次 /fankeel-ask 帶 --record <path>';` with:

```js
const OUTSIDE_DECISION = '分支外 — 照 questions: 追問';
const FOLLOWUP = /^## 追問[ \t]*$/m;
const REASK = '帶我的回答重問判官 (Recommended)';
const KEEP = '照原 pick 做';
const DROP = '先不做';
const NOTHING = '沒有要補充 (Recommended)';
const MORE = '我要補充（寫在 Other）';
```

In `lib/askhuman.js`, in `parseAnswered`, replace the `rows.push(...)` line with:

```js
        rows.push({ q, assumed, answer, branch: branch === PICK || branch === OUTSIDE ? null : branch, off: branch !== PICK, outside: branch === OUTSIDE });
```

In `lib/askhuman.js`, after `parseAnswered`, add:

```js
// The two questions an answer outside every option leads to: what to do with
// it, and what the person wants a second judge told. `name` is the record's
// file name, not its path, so judge.js answered and pendingFor build the same
// text and hooks/gate.js can hold the controller to it word for word.
function followupOf(rows, name) {
    const said = rows.filter((r) => r.outside).map((r) => r.answer);
    return [
        {
            header: '判官 追問',
            question: '你的回答「' + said.join('」「') + '」不在判官給的選項裡，要怎麼辦？',
            options: [
                { label: REASK, description: '主控寫第二份 brief（record: ' + name + '），自己呼叫 fankeel-ask，再派一位判官' },
                { label: KEEP, description: '把你的回答當成判官假設的選項，stage 照 pick: 繼續' },
                { label: DROP, description: '判決留在檔裡，stage 不照它改' },
            ],
            multiSelect: false,
        },
        {
            header: '判官 補充',
            question: '若重問，還要補充什麼給判官？',
            options: [
                { label: NOTHING, description: '第二份 brief 只帶你剛才的回答' },
                { label: MORE, description: '你寫的字原樣進第二份 brief 的 Question 段' },
            ],
            multiSelect: false,
        },
    ];
}

function followupSectionOf(asked, answers, iso) {
    const map = answers && answers.answers && typeof answers.answers === 'object' ? answers.answers : answers || {};
    const choice = map[asked[0].question];
    if (choice === undefined || choice === null || choice === '') return { missing: asked[0].question };
    const extra = map[asked[1].question];
    const supplement = !extra || extra === NOTHING || extra === MORE ? '' : String(extra).trim();
    const decision = choice === REASK ? '重問 — 寫第二份 brief' : choice === KEEP ? PICK : choice === DROP ? DROP : '追問也在分支外 — 照回答處理';
    const section = ['## 追問', '', 'followup: ' + iso, 'choice: ' + choice, 'supplement: ' + (supplement || '無'), 'decision: ' + decision].join('\n') + '\n';
    return { section, decision, supplement };
}

const hasFollowup = (text) => FOLLOWUP.test(String(text || ''));
```

In `lib/askhuman.js`, replace the body of `pendingFor`'s loop with:

```js
    for (const name of names) {
        if (!name.endsWith('.md')) continue;
        const file = path.join(dir, name);
        const text = fs.readFileSync(file, 'utf8');
        const fm = docs.frontmatter(text) || {};
        if (fm.session !== session || fm.human !== 'yes') continue;
        let questions;
        if (!SECTION.test(text)) {
            questions = questionsOf(parse(text));
        } else {
            // Answered outside every option and not yet followed up: the
            // follow-up is what waits on the person. Only the current wording —
            // a record answered under the old one is not held open by this.
            const done = parseAnswered(text);
            if (!done || done.decision !== OUTSIDE_DECISION || hasFollowup(text)) continue;
            questions = followupOf(done.rows, name);
        }
        const judged = Date.parse(fm.judged) || 0;
        if (!best || judged > best.judged) best = { file, judged, questions };
    }
    return best && { file: best.file, questions: best.questions };
```

In `lib/askhuman.js`, change the exports line to:

```js
module.exports = { parse, problem, questionsOf, answersOf, sectionOf, parseAnswered, pendingFor, followupOf, followupSectionOf, hasFollowup, OUTSIDE_DECISION };
```

In `scripts/judge.js`, in `answered`, replace `const lines = ['decision: ' + decision];` with:

```js
    const lines = ['decision: ' + decision];
    if (decision === askhuman.OUTSIDE_DECISION) lines.push('questions: ' + JSON.stringify(askhuman.followupOf(rows, path.basename(file))));
```

In `scripts/judge.js`, after the `answered` function, add:

```js
// The person's answer to the follow-up `answered` printed for an answer outside
// every option, appended once under `## 追問`. `decision:` tells the controller
// whether to write a second brief; `supplement:` is what goes into it.
function followup(opts) {
    if (!opts.session) fail('--session <id> is required: the record names the session that asked.');
    if (!opts.record || !opts.answers) fail('followup needs --record <judgement.md> and --answers <path|->.');
    const file = path.resolve(opts.record);
    if (!fs.existsSync(file)) fail('followup: no record at ' + file);
    const text = fs.readFileSync(file, 'utf8');
    const fm = docs.frontmatter(text) || {};
    if (fm.session !== opts.session) fail('This record belongs to session ' + (fm.session || 'unknown') + ', not ' + opts.session + '.');
    const done = askhuman.parseAnswered(text);
    if (!done || done.decision !== askhuman.OUTSIDE_DECISION) fail('This record has no 分支外 answer, so there is nothing to follow up.');
    if (askhuman.hasFollowup(text)) fail('This record already has ## 追問; it is followed up once.');
    let answers;
    try {
        answers = JSON.parse(readAnswer(opts.answers));
    } catch (e) {
        fail('--answers is not JSON: ' + e.message);
    }
    const out = askhuman.followupSectionOf(askhuman.followupOf(done.rows, path.basename(file)), answers, new Date().toISOString());
    if (out.missing) fail('No answer for: 「' + out.missing + '」. Nothing was filed.');
    fs.writeFileSync(file, text.trimEnd() + '\n\n' + out.section + '\n');
    const lines = ['decision: ' + out.decision];
    if (out.supplement) lines.push('supplement: ' + out.supplement);
    const sidecar = file.replace(/\.md$/, '') + '.html';
    if (!fs.existsSync(sidecar)) return lines.join('\n');
    return writePage(file).then((page) => lines.concat('page: ' + page).join('\n'));
}
```

In `scripts/judge.js`, in `main`, replace `if (verb === 'answered') return answered(opts);` and the usage `fail(...)` line after it with:

```js
    if (verb === 'answered') return answered(opts);
    if (verb === 'followup') return followup(opts);
    if (verb !== 'record') fail('judge.js record --session <id> --brief <path> (--answer <path|-> | --transcript <jsonl>) --slug <slug> [--model <m>] [--root <dir>] [--project <dir>]\njudge.js answered --session <id> --record <judgement.md> --answers <path|->\njudge.js followup --session <id> --record <judgement.md> --answers <path|->\njudge.js html <judgement.md>');
```

4. Run them and watch them pass:

```
node --test tests/askhuman.test.js tests/judge-followup.test.js tests/judge.test.js tests/gate-askhuman.test.js
```

Expected: `# fail 0`.

5. Commit: `feat: an answer outside the judge's options gets a follow-up the gate holds verbatim`.

## Task 3: skills 用上 why.js 與 followup

**Files:**
- Modify: `skills/fankeel-ask/SKILL.md` — Not a defect 表第三列、第 1 步加先跑 why.js、第 3b 步改追問流程
- Modify: `skills/fankeel-survey/SKILL.md` — history lens 的 reader 也跑 why.js
- Test: `tests/why-skills.test.js`

**Interfaces:**
- Consumes: `node <plugin>/scripts/why.js <詞或路徑>...`（Task 1）；`node <plugin>/scripts/judge.js followup --session <id> --record <path> --answers -` 與它印的 `decision:`／`supplement:`（Task 2）
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the text; transcription plus one test.

1. Write the failing test.

In `tests/why-skills.test.js`, write the whole file:

```js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (rel) => fs.readFileSync(path.join(__dirname, '..', ...rel.split('/')), 'utf8');

test('fankeel-ask runs why.js before the brief and hands an outside answer to judge.js followup', () => {
    const skill = read('skills/fankeel-ask/SKILL.md');
    assert.match(skill, /scripts\/why\.js <詞或路徑>/);
    assert.match(skill, /judge\.js followup --session <id>/);
    assert.match(skill, /or picked by the user at the follow-up/);
    assert.ok(!skill.includes('only a free-text or\n   off-branch answer earns a second `/fankeel-ask`'), 'step 3b still asks the user to type the second ask');
});

test('the survey history lens runs why.js over the scanned terms', () => {
    assert.match(read('skills/fankeel-survey/SKILL.md'), /also runs `node <plugin>\/scripts\/why\.js/);
});
```

2. Run it and watch it fail:

```
node --test tests/why-skills.test.js
```

Expected: `# fail 2`.

3. Write the text.

In `skills/fankeel-ask/SKILL.md`, in the Not a defect table, replace the row beginning `| One question, then the stage carries on with others unanswered |` with:

```md
| One question, then the stage carries on with others unanswered | One-shot means one. A second question in the same stage is a second `/fankeel-ask`, typed by the user, or picked by the user at the follow-up `judge.js answered` prints for an answer outside every option — never a follow-up message to the same judge. |
```

In `skills/fankeel-ask/SKILL.md`, in step 1, after the sentence ending `what counts as an answer, and the answer's shape.`, add:

```md
   Where the question turns on why something is the way it is, run
   `node <plugin>/scripts/why.js <詞或路徑>...` first and paste its rows into
   the background: they are the pages and commits the judge would otherwise
   send readers to find.
```

In `skills/fankeel-ask/SKILL.md`, in step 3b, replace from `Pipe the` to the end of that paragraph (`off-branch answer earns a second `/fankeel-ask`, with `--record <path>`.`) with:

```md
   Pipe the
   `answers` map to `node <plugin>/scripts/judge.js answered --session <id>
   --record <path> --answers -` and follow its `decision:` line: the assumed
   option means `pick:`, another its `→` branch. An answer outside every
   option prints `decision: 分支外 — 照 questions: 追問` and a second
   `questions:` line: ask those verbatim too, the gate holds them like the
   first, and pipe the answers to `node <plugin>/scripts/judge.js followup
   --session <id> --record <path> --answers -`. Its `decision: 重問 — 寫第二份
   brief` means you write the second brief yourself — its first line
   `record: <path>`, the person's answer and any `supplement:` line in its
   Question — and run this skill again; `照 pick:` carries on with the pick;
   `先不做` leaves the stage as it was.
```

In `skills/fankeel-survey/SKILL.md`, in the history lens paragraph, replace the two lines `Its brief: run `git log -S<term>` and `git blame -L` over them and read` / `the commit text, then return per finding the commit, the `path:line`, and` with these three, leaving the rest of the paragraph (`one tier — Direct …`) as it is:

```md
Its brief: run `git log -S<term>` and `git blame -L` over them and read
the commit text; it also runs `node <plugin>/scripts/why.js <term>` per term,
which lists the decisions, archived designs, judgements and TODO behind it,
then return per finding the commit, the `path:line`, and
```

4. Run it and watch it pass, with the two skill checks:

```
node --test tests/why-skills.test.js tests/skills.test.js tests/skill-size.test.js
```

Expected: `# fail 0`.

5. Commit: `docs: fankeel-ask and survey run why.js; an outside answer goes to judge.js followup`.

## Coverage

| promise | task |
|---|---|
| 用法 `node scripts/why.js <詞或路徑>... [--limit 20] [--project <dir>]`，不派模型。 | Task 1 |
| 頁面：`docsearch.pagesOf(dir, ['reference','decision','archive','plan','report','todo'])`；station 呼叫不帶第二參數 | Task 1 |
| 命中：每個詞都出現在該頁的路徑或內文（不分大小寫）才算；多詞取交集。 | Task 1 |
| 命中行：內文第一個含第一個詞的行，`path:line` 加該行（截 120 字），下面縮排印上一行與下一行 | Task 1 |
| 日期：檔名的 `YYYY-MM-DD` 或 `task-YYYYMMDD`，否則 frontmatter 的 | Task 1 |
| 種類：reference→現行、decision→決策、archive→封存、plan→計畫、todo→TODO、brief→brief | Task 1 |
| 任務紀錄連結：commit 訊息帶 `Fankeel-Task: <id>` 且 `docs/90-agent/records/task-<id>/` 存在時 | Task 1 |
| git：詞是已追蹤的路徑時跑 `git log --follow --format='%cs %h %s%n%(trailers:key=Fankeel-Task,valueonly)' -- <路徑>` | Task 1 |
| 排序：頁、brief 與 commit 混在一起，日期新到舊；同日頁在前。 | Task 1 |
| 不做：監控站畫面（使用者選「叫 session 查就好」）。 | struck — 不做的事，沒有 task；Task 1 不碰 `lib/station.js` 與 `assets/station/` |
| `lib/askhuman.js`：`OUTSIDE_DECISION` 改為 `分支外 — 照 questions: 追問`；新增 `followupOf(rows, file)`，回兩題： | Task 2 |
| `scripts/judge.js answered`：分支外時在 `decision:` 後多印 `questions: <JSON>`；其餘情況輸出不變。 | Task 2 |
| 新 verb `judge.js followup --session <id> --record <judgement.md> --answers <path|->`：只收分支外且還沒有 `## 追問` 的判決 | Task 2 |
| `askhuman.pendingFor`：除了尚未回答的判決，也回「`## 人類的回答` 的 decision 是分支外、還沒有 `## 追問`」的判決 | Task 2 |
| `skills/fankeel-ask/SKILL.md`：第 3b 步改為「分支外時原文問 answered 印的 questions，答案交給 `judge.js followup`； | Task 3 |
| `skills/fankeel-survey/SKILL.md:330-339` history lens：reader 多跑 `why.js`。兩處都不是每輪注入。 | Task 3 |
| `tests/why.test.js`：暫存 git repo 夾具，驗交集、只路徑命中顯示標題、前後文各一行、日期排序 | Task 1 |
| `tests/askhuman.test.js:177` 跟著新字串改（judge-page 測試只釘徽章文字，不受影響）；新增：answered 分支外印 `questions:` | Task 2 |
| 驗收（verify 站實跑）：在本 repo 跑 `why.js pane-12`、`update_plan`、`pstack`、`karpathy`，答案頁或 commit | struck — verify 站實跑，不是 build 的 task |
