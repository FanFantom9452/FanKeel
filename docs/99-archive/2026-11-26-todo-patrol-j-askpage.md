---
status: current
task: task-20261126T085711
date: 2026-11-26
---

# TODO 全表盤點 11-26 — J askpage Implementation Plan

**Goal:** one HTML comparison page per /fankeel-ask batch, a card per judgement — question, `pick:` verbatim, the plain words, ask-human — each linking its own judgement page, printed by `judge.js record` as `batch: <path>`.
**Architecture:** `lib/judgepage.js` gains `cardOf` (one judgement file to one card) and `batchPageOf` (cards to one self-contained page in the station's look). `scripts/judge.js record` groups a batch by frontmatter — every judgement in the bucket with this record's `session` and `task` — and from the second judgement on redraws `<bucket>/batches/<first judgement's basename>.html`, so the page is whole once the batch's last judgement is recorded. ask-5's batch shape (`skills/fankeel-ask/SKILL.md:48`, `tests/judge-batch.test.js`) is one session, one `open`, one `record` per brief, so session plus task is the batch.
**Tech Stack:** Node >=22.13 (`package.json:8`), CommonJS, `node:test`; no dependencies.
**Spec:** [2026-11-26-todo-patrol-design.md](2026-11-26-todo-patrol-design.md)
**Planned at:** eb7009bb5

## Global Constraints

- Node `>=22.13` (`package.json:8`); the package has no `dependencies` and this adds none (`lib/judgepage.js:7` "No new dependency").
- Every module opens `'use strict';`, 4-space indent, CommonJS `require`/`module.exports`, as `lib/judgepage.js` and `scripts/judge.js` are.
- Tests are `node:test` + `node:assert/strict` in `tests/*.test.js`, every scratch directory from `tests/tmp.js` (`.fankeel/map.md:89`); `npm test` runs `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js "tests/*.test.js"` (`package.json:11`).
- A judgement page opens from disk: no script, no link, no remote src (`lib/judgepage.js:306`); the batch page keeps that.
- A record is never overwritten (`scripts/judge.js:7`); the batch page is the only file this group rewrites.
- `record` commits nothing (`tests/judge-batch.test.js:68`), and three records leave exactly three `.md` and three `.html` directly in the bucket (`tests/judge-batch.test.js:63-64`) — so the batch page lives in a `batches/` subdirectory.
- The stop hook copies every `judged|model|filed|html|station:` line after `reply:` (`lib/askreply.js:68-69`); the new `batch:` line goes above `reply:`, among `html:` and `station:`, so the reply block is unchanged.
- `PLAIN_MAX` stays 600 (`lib/judgepage.js:14`).

## Risks

- Two separate /fankeel-ask runs in one session on one task fall into one batch page — Task 2 — accepted: ask-5 gives a batch no id of its own, `judge.js open` must leave an active task's entry exactly as it is (`scripts/judge.js:378`), and the skill (`skills/fankeel-ask/SKILL.md`, Task 2) only gains the `batch:` sentence, no batch id; the page lists every one, in `judged` order, so nothing is hidden.
- `record` now reads every `.md` in the bucket's frontmatter on each call — Task 2 — the repo bucket holds a few hundred files; the read is frontmatter only through `docs.frontmatter` and the test runs in a tmp bucket. Checks first: `docs.frontmatter` lowercases keys and strips one pair of quotes (`lib/docs.js:424-433`), so `task: ""` reads as `''` and is compared against `JSON.stringify(task).slice(1, -1)`.
- Task 2's shot test writes `.fankeel/build/judge-batch/index.html` inside the repo, as `tests/pane-todo-press.test.js:224` writes the pane page — Task 2 — `.fankeel/.gitignore:3` ignores `build/` (checked), so nothing lands in git; `tests/pane-todo-press.test.js:245-264` asserts only the `pane-todo` entries, so two new pages leave it green.
- Existing judge tests record twice in one session (`tests/judge.test.js:60-64`) and now get a `batches/` directory beside them — Task 2 — every such test filters `readdirSync` by `.md`/`.html` suffix (checked: `tests/judge*.test.js`), so a directory entry matches none of them.

## Task 1: card and batch page in `lib/judgepage.js`

**Flows:** F2

**Files:**
- Modify: `lib/judgepage.js` — add `PICK`, `BATCH_CSS`, `cardOf`, `humanOf`, `batchPageOf`; export `cardOf`, `batchPageOf`
- Read: `lib/askhuman.js` — `parse(md).questions` counts the ask-human questions
- Read: `lib/weekly-render.js` — `tokens(stationCss)` gives the station tokens (`:220`)
- Test: `tests/judge-batch-page.test.js`

**Interfaces:**
- Consumes: `askhuman.parse(md) → { questions: [] }`, `tokens(stationCss) → string`, and this file's own `esc`, `inline`, `plainOf`, `CSS`
- Produces: `cardOf(text: string, href: string) → { question: string, pick: string, plain: string, human: number, href: string }` and `batchPageOf(cards: Card[], opts?: { title?: string, stationCss?: string }) → string` (one `<tr data-block="card">` per card, the pick as `data-pick="<escaped pick>"`)

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. Create `tests/judge-batch-page.test.js` with:

In `tests/judge-batch-page.test.js`, the whole file for now:

```js
'use strict';

// ask-6 (docs/90-agent/todo/ask-6.md; judgement
// 2026-11-25-orca-parallel-agents.md:159, :210): the judgements one session
// files for one task get one comparison page — a card per judgement with its
// question, its pick: verbatim, its plain words and whether it asks a person —
// each linking its own page.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');
const { cardOf, batchPageOf } = require('../lib/judgepage.js');

const ENT = { '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&amp;': '&' };
const unesc = (s) => s.replace(/&lt;|&gt;|&quot;|&#39;|&amp;/g, (e) => ENT[e]);
const cardsIn = (html) => (html.match(/data-block="card"/g) || []).length;
const picksIn = (html) => [...html.matchAll(/data-pick="([^"]*)"/g)].map((m) => unesc(m[1]));
const RECORD = '---\njudged: 2026-11-26T01:00:00.000Z\nagent: fankeel-judge\nsession: s\n---\n\n# Is a worth it?\n\n## Question\n\npick: quoted in the brief\n\n## Answer\n\npick: take a & keep <b>\nwhy: x\n\n## 白話\n\n選 a。\n\n第二段。\n';

test('cardOf reads the pick after ## Answer verbatim, the first plain paragraph and the ask-human count', () => {
    const c = cardOf(RECORD, '../2026-11-26-a.html');
    assert.equal(c.question, 'Is a worth it?');
    assert.equal(c.pick, 'take a & keep <b>');
    assert.equal(c.plain, '選 a。');
    assert.equal(c.human, 0);
    assert.equal(c.href, '../2026-11-26-a.html');
});

test('cardOf with no 白話 leaves plain empty', () => {
    const c = cardOf(RECORD.replace(/## 白話[\s\S]*$/, ''), '../x.html');
    assert.equal(c.plain, '');
    assert.equal(c.pick, 'take a & keep <b>');
});

test('batchPageOf draws one card per judgement, each pick escaped and equal once unescaped, each linking its page', () => {
    const cards = [cardOf(RECORD, '../a.html'), cardOf(RECORD.replace('take a & keep <b>', 'no b'), '../b.html')];
    const html = batchPageOf(cards, { title: '這批判決' });
    assert.equal(cardsIn(html), 2);
    assert.deepEqual(picksIn(html), ['take a & keep <b>', 'no b']);
    assert.match(html, /<a href="\.\.\/a\.html">Is a worth it\?<\/a>/);
    assert.match(html, /<a href="\.\.\/b\.html">/);
    assert.match(html, /<title>這批判決<\/title>/);
    assert.doesNotMatch(html, /<script|<link |src="http/);
});
```

2. Run it and watch it fail:

```
node --test tests/judge-batch-page.test.js
```

Expected: `cardOf is not a function`.

3. Write the implementation. In `lib/judgepage.js`, directly above the `// One page that opens from disk` comment before `async function pageOf` (`:306`), add:

In `lib/judgepage.js`, above `pageOf`:

```js
// ask-6 (judgement 2026-11-25-orca-parallel-agents.md:159, :210): one page per
// /fankeel-ask batch, the judgements side by side. A card is read off the
// filed record: the pick: line after `## Answer` exactly as the judge wrote
// it, the first paragraph of the answer's 白話, how many questions it asks a
// person, and the record's own page.
const PICK = /^pick:[ \t]*(.+)$/m;

function cardOf(text, href) {
    const all = String(text).replace(/\r\n/g, '\n');
    const fm = /^---\n([\s\S]*?)\n---\n/.exec(all);
    const md = fm ? all.slice(fm[0].length) : all;
    const at = md.search(/^## Answer[ \t]*$/m);
    const answer = at < 0 ? md : md.slice(at);
    const pick = PICK.exec(answer);
    const plain = plainOf(answer);
    return {
        question: (/^# (.+)$/m.exec(md) || [])[1] || href,
        pick: pick ? pick[1].trim() : '',
        plain: plain ? plain.split(/\n[ \t]*\n/)[0].trim() : '',
        human: askhuman.parse(answer).questions.length,
        href,
    };
}

const BATCH_CSS = [
    '.batch td.q a{font-weight:600}',
    '.batch td.pick{font-family:var(--f-mono,ui-monospace,monospace);font-size:13px}',
    '.batch .n{color:var(--muted,#6b6f76);font-size:13px}',
    '@media (max-width:600px){',
    '.batch table,.batch tbody,.batch tr,.batch td{display:block;width:auto}',
    '.batch thead{display:none}',
    '.batch table{background:transparent}',
    '.batch tr{margin-bottom:10px;border:1px solid var(--line,#d8d6cf);border-radius:var(--r-sm,6px);background:var(--card,#fff);overflow:hidden}',
    '.batch td{border:0;border-top:1px solid var(--rule,#d8d6cf);padding:6px 12px}.batch td:first-child{border-top:0}',
    '.batch td::before{content:attr(data-label);display:block;font-size:12px;color:var(--muted,#6b6f76)}',
    '}',
].join('\n');

const humanOf = (c) => (c.human ? '要問你 ' + c.human + ' 題' : '沒有');

// The comparison table: one row per judgement, which the narrow screen turns
// into one card per judgement. Opens from disk like pageOf: no script, no link.
function batchPageOf(cards, opts) {
    const o = opts || {};
    const title = o.title || '這批判決：' + cards.length + ' 題';
    const rows = cards.map((c) => '<tr data-block="card">'
        + '<td class="q" data-label="題目"><a href="' + esc(c.href) + '">' + esc(c.question) + '</a></td>'
        + '<td class="pick" data-label="pick:" data-pick="' + esc(c.pick) + '">' + esc(c.pick) + '</td>'
        + '<td data-label="白話">' + (c.plain ? inline(c.plain).replace(/\n/g, '<br>') : '<span class="n">沒有白話</span>') + '</td>'
        + '<td data-label="問你">' + esc(humanOf(c)) + '</td></tr>').join('');
    return '<!doctype html>\n<html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
        + '<title>' + esc(title) + '</title><style>\n' + tokens(o.stationCss) + '\n' + CSS + '\n' + BATCH_CSS + '\n</style></head><body>'
        + '<main class="batch">\n<h1>' + esc(title) + '</h1>\n'
        + '<table data-block="batch"><thead><tr><th>題目</th><th><code>pick:</code></th><th>白話</th><th>問你</th></tr></thead><tbody>'
        + rows + '</tbody></table>\n</main></body></html>\n';
}

```

Then replace the export line (`:341`):

In `lib/judgepage.js`, the last line becomes:

```js
module.exports = { PLAIN_MAX, plainOf, mdToHtml, pageOf, cardOf, batchPageOf };
```

4. Run it and watch it pass:

```
node --test tests/judge-batch-page.test.js tests/judge-page.test.js
```

5. Commit:

```
git add lib/judgepage.js tests/judge-batch-page.test.js
git commit -m "feat(judgepage): batch comparison card and page (ask-6)"
```

## Task 2: `judge.js record` writes and prints the batch page; render.json and the skill name it

**Flows:** F2

**Files:**
- Modify: `scripts/judge.js` — add `batchOf`, `writeBatch`; `record` prints `batch: <path>` above `reply:`; export both
- Read: `lib/docs.js` — `frontmatter(text)` (`:424`) reads each judgement's `session`, `task`, `agent`, `judged`
- Read: `lib/tracked.js` — `posix(p)` for the card's relative href
- Read: `lib/askreply.js` — the `reply:` block the new line must stay outside (`:68-69`)
- Read: `tests/judge-batch.test.js` — its three-records seed this test copies, and its `.md`/`.html` counts the `batches/` directory must not change
- Modify: `.fankeel/render.json` — add the `judge-batch` and `judge-batch-412` pages (F2's entry screen `new:judge-batch`)
- Modify: `skills/fankeel-ask/SKILL.md` — step 3 names the `batch: <path>` line and says to open it after a batch's last record
- Read: `tests/pane-todo-press.test.js` — `:214-264`, the pattern steps 6-11 copy: a test writes the static page render.json names under `.fankeel/build/`, and `lib/shots.js` `cells()` turns both entries into cells
- Read: `lib/shots.js` — `parseTargets(json)`, `cells(targets, dir)`; a url that is not http(s) resolves against the render.json directory
- Read: `lib/askhuman.js` — `parse` (`:58`): `ask human:` then `- q:` and indented `option:` lines, the card's ask-human count
- Test: `tests/judge-batch-page.test.js`

**Interfaces:**
- Consumes: `cardOf(text: string, href: string) → Card` and `batchPageOf(cards: Card[], opts?: { title?: string, stationCss?: string }) → string` from Task 1; `docs.frontmatter(text) → object | null`; `posix(p) → string`
- Produces: `batchOf(dir: string, session: string, task: string) → string[]` (judgement `.md` paths, `judged` order) and `writeBatch(dir: string, session: string, task: string) → string | null` (the page path, or `null` under two judgements); `record` prints `batch: <absolute path>` once the batch holds two or more; render.json pages `judge-batch` (url `build/judge-batch/index.html`, ready `[data-block="batch"] [data-block="card"]`) and `judge-batch-412` (same url and ready, viewport `412,900`), the cells group B's shots can reach

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. Append to `tests/judge-batch-page.test.js`:

In `tests/judge-batch-page.test.js`, at the end of the file:

```js
const SCRIPT = path.join(__dirname, '..', 'scripts', 'judge.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';
const B = 'bbbbbbbb-1111-2222-3333-444444444444';
const TOPICS = ['repo-a', 'article-b', 'video-c'];

function seed() {
    const root = tmp('fankeel-judge-batch-page-');
    registry.ensureLayout(root);
    fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
    fs.writeFileSync(path.join(root, 'docs', 'README.md'), '# docs\n\n## Judgements\n\n| question | record |\n|---|---|\n');
    for (const s of [A, B]) {
        registry.writeSession(root, s, { task: '', stage: 'ask', route: ['ask'], active: true, claims: [],
            started: new Date().toISOString(), updated: new Date().toISOString() });
    }
    TOPICS.forEach((slug, i) => {
        fs.writeFileSync(path.join(root, (i + 1) + '-' + slug + '-brief.md'), '# Is ' + slug + ' worth borrowing?\n');
        fs.writeFileSync(path.join(root, (i + 1) + '-' + slug + '-answer.md'), 'pick: no ' + slug + ' & keep `x`\nwhy: x\n\n## 白話\n\n不借 ' + slug + '。\n');
    });
    return root;
}

function run(root, args) {
    const env = { ...process.env, CLAUDE_CONFIG_DIR: tmp('fankeel-judge-batch-page-cfg-') };
    try {
        return { out: execFileSync(process.execPath, [SCRIPT, ...args, '--root', root], { encoding: 'utf8', cwd: root, env }), code: 0 };
    } catch (e) {
        return { out: String(e.stdout || '') + String(e.stderr || ''), code: e.status };
    }
}

const record = (root, session, i) => run(root, ['record', '--session', session,
    '--brief', path.join(root, (i + 1) + '-' + TOPICS[i] + '-brief.md'),
    '--answer', path.join(root, (i + 1) + '-' + TOPICS[i] + '-answer.md'), '--slug', TOPICS[i]]);
const batchLine = (out) => (/^batch: (.+)$/m.exec(out) || [])[1];

test('three records in one session print a batch page whose three picks equal each judgement file\'s pick: line verbatim', () => {
    const root = seed();
    const first = record(root, A, 0);
    assert.equal(first.code, 0, first.out);
    assert.equal(batchLine(first.out), undefined, 'one judgement is not a batch');
    assert.equal(record(root, A, 1).code, 0);
    const last = record(root, A, 2);
    assert.equal(last.code, 0, last.out);
    const page = batchLine(last.out);
    assert.ok(page && fs.existsSync(page), last.out);
    assert.equal(path.basename(path.dirname(page)), 'batches');
    assert.ok(last.out.indexOf('batch: ') < last.out.indexOf('\nreply:'), 'batch: sits above the reply block');
    const html = fs.readFileSync(page, 'utf8');
    assert.equal(cardsIn(html), 3);
    const dir = path.join(root, 'docs', 'judgements');
    const want = TOPICS.map((slug) => {
        const md = fs.readFileSync(path.join(dir, fs.readdirSync(dir).find((f) => f.endsWith('-' + slug + '.md'))), 'utf8');
        return PICK_LINE.exec(md.slice(md.search(/^## Answer/m)))[1].trim();
    });
    assert.deepEqual(picksIn(html), want);
    for (const [, href] of html.matchAll(/<a href="([^"]+)"/g)) assert.ok(fs.existsSync(path.join(path.dirname(page), href)), href);
    assert.equal(fs.readdirSync(dir).filter((f) => f.endsWith('.html')).length, 3, 'the bucket still holds one page per judgement');
});

test('a judgement another session filed stays off this session\'s batch page', () => {
    const root = seed();
    record(root, A, 0);
    const other = record(root, B, 1);
    assert.equal(batchLine(other.out), undefined, other.out);
    const mine = record(root, A, 2);
    const html = fs.readFileSync(batchLine(mine.out), 'utf8');
    assert.equal(cardsIn(html), 2);
    assert.doesNotMatch(html, /article-b/);
});
```

And add, beside `RECORD` near the top of the file:

In `tests/judge-batch-page.test.js`, under the `RECORD` constant:

```js
const PICK_LINE = /^pick:[ \t]*(.+)$/m;
```

2. Run it and watch it fail:

```
node --test tests/judge-batch-page.test.js
```

Expected: the two new tests fail on `batchLine(last.out)` being `undefined`.

3. Write the implementation. In `scripts/judge.js`, directly below `writePage` (`:175-181`), add:

In `scripts/judge.js`, below `writePage`:

```js
// ask-6 (judgement 2026-11-25-orca-parallel-agents.md:210): a batch is every
// judgement in this bucket that one session filed for one task, read off each
// file's frontmatter — ask-5's batch is one session, one open, one record per
// brief. From the second on, record redraws one page listing them all, so it
// is whole once the batch's last judgement is recorded. It sits in batches/
// under the bucket, named after the batch's first judgement, so the bucket
// itself still holds one .md and one .html per judgement.
function batchOf(dir, session, task) {
    return fs.readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => {
        const file = path.join(dir, f);
        return { file, fm: docs.frontmatter(fs.readFileSync(file, 'utf8')) || {} };
    }).filter((j) => j.fm.agent === 'fankeel-judge' && j.fm.session === session && (j.fm.task || '') === task)
        .sort((a, b) => String(a.fm.judged || '').localeCompare(String(b.fm.judged || '')) || a.file.localeCompare(b.file))
        .map((j) => j.file);
}

function writeBatch(dir, session, task) {
    const files = batchOf(dir, session, task);
    if (files.length < 2) return null;
    const out = path.join(dir, 'batches', path.basename(files[0], '.md') + '.html');
    const cards = files.map((f) => page.cardOf(fs.readFileSync(f, 'utf8'),
        posix(path.relative(path.dirname(out), f.replace(/\.md$/, '.html')))));
    const title = '這批判決：' + cards.length + ' 題（' + path.basename(files[0]).slice(0, 10) + '）';
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, page.batchPageOf(cards, { title, stationCss: fs.readFileSync(STATION_CSS, 'utf8') }));
    return out;
}
```

Then in `record`, inside `writePage(file).then((out) => {` (`:356-365`), replace:

In `scripts/judge.js`, in `record`:

```js
        if (where) lines.push('station: ' + where);
        lines.push('');
```

with:

In `scripts/judge.js`, in `record`, the same spot:

```js
        if (where) lines.push('station: ' + where);
        // ask-6: the frontmatter wrote task as JSON.stringify; docs.frontmatter strips its quotes.
        const batch = writeBatch(dir, opts.session, JSON.stringify(mine.task || '').slice(1, -1));
        if (batch) lines.push('batch: ' + batch);
        lines.push('');
```

And the export line (`:467`):

In `scripts/judge.js`, the last line becomes:

```js
module.exports = { firstLine, freePath, indexRow, answerFromTranscript, sourcesOf, supersede, supersedeProblem, batchOf, writeBatch };
```

4. Run it and watch it pass, with the neighbouring judge tests that record into the same bucket:

```
node --test tests/judge-batch-page.test.js tests/judge-batch.test.js tests/judge.test.js tests/judge-reply.test.js tests/judge-page.test.js
```

5. Commit:

```
git add scripts/judge.js tests/judge-batch-page.test.js
git commit -m "feat(judge): record writes the batch comparison page (ask-6)"
```

6. Write the failing test for F2's entry screen and the skill line. Append to `tests/judge-batch-page.test.js`:

In `tests/judge-batch-page.test.js`, at the end of the file:

```js
// F2's entry screen `new:judge-batch`: the batch page is a file under the
// judgements bucket and served nowhere, so this writes one batchPageOf draws —
// a card that asks a person, one with no 白話, one long pick — where
// .fankeel/render.json shoots it as `judge-batch` and `judge-batch-412`
// (the same pattern as pane-todo, tests/pane-todo-press.test.js:214).
test('writes the judge-batch page render.json names, at desktop width and at 412', () => {
    const root = path.join(__dirname, '..');
    const conf = JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'render.json'), 'utf8'));
    const page = conf.pages.find((x) => x.name === 'judge-batch');
    const twin = conf.pages.find((x) => x.name === 'judge-batch-412');
    assert.ok(page && twin, 'render.json has judge-batch and its 412 twin');
    assert.equal(page.url, 'build/judge-batch/index.html');
    assert.deepEqual([twin.url, twin.viewport, twin.ready], [page.url, '412,900', page.ready]);
    assert.deepEqual(twin.src, page.src);
    const human = RECORD.replace('why: x\n', 'why: x\nask human:\n  - q: 要不要先問 a 的作者？\n    option: 要 (assumed)\n    option: 不要\n');
    const cards = [
        cardOf(human, '../2026-11-26-repo-a.html'),
        cardOf(RECORD.replace(/## 白話[\s\S]*$/, ''), '../2026-11-26-article-b.html'),
        cardOf(RECORD.replace('take a & keep <b>', 'no video-c, keep scripts/judge.js record as it is and draw the page from lib/judgepage.js batchPageOf'), '../2026-11-26-video-c.html'),
    ];
    assert.equal(cards[0].human, 1);
    const css = fs.readFileSync(path.join(root, 'assets', 'station', 'station.css'), 'utf8');
    const html = batchPageOf(cards, { title: '這批判決：3 題（2026-11-26）', stationCss: css });
    const file = path.resolve(path.join(root, '.fankeel'), page.url);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, html);
    assert.equal(cardsIn(fs.readFileSync(file, 'utf8')), 3);
    assert.match(html, /要問你 1 題/);
    assert.match(html, /沒有白話/);
    const { parseTargets, cells } = require('../lib/shots.js');
    const got = cells(parseTargets(JSON.stringify(conf)), path.join(root, '.fankeel')).map((c) => c.page);
    for (const name of ['judge-batch', 'judge-batch-412']) assert.ok(got.includes(name), name + ' is a cell');
});

test('the ask skill names the batch: line record prints', () => {
    const skill = fs.readFileSync(path.join(__dirname, '..', 'skills', 'fankeel-ask', 'SKILL.md'), 'utf8');
    assert.match(skill, /`batch: <path>`/);
});
```

7. Run it and watch it fail:

```
node --test tests/judge-batch-page.test.js
```

Expected: `render.json has judge-batch and its 412 twin` and the skill test fail.

8. Register the pages. In `.fankeel/render.json`, directly below the `pane-todo-412` line (`:31`), add:

In `.fankeel/render.json`, below the `pane-todo-412` page:

```json
    { "name": "judge-batch", "url": "build/judge-batch/index.html", "src": ["lib/judgepage.js", "lib/weekly-render.js", "assets/station/station.css", "scripts/judge.js", "tests/judge-batch-page.test.js"],  "ready": "[data-block=\"batch\"] [data-block=\"card\"]" },
    { "name": "judge-batch-412", "url": "build/judge-batch/index.html", "src": ["lib/judgepage.js", "lib/weekly-render.js", "assets/station/station.css", "scripts/judge.js", "tests/judge-batch-page.test.js"],  "viewport": "412,900", "ready": "[data-block=\"batch\"] [data-block=\"card\"]" },
```

9. Name the line in the skill. In `skills/fankeel-ask/SKILL.md` step 3 (`:170-171`), replace:

In `skills/fankeel-ask/SKILL.md`, step 3:

```markdown
   `plain: none — …` when the answer has none. It prints `html: <path>` for every record; `node <plugin>/scripts/judge.js html
   <judgement.md>` draws that page again for a record already filed.
```

with:

In `skills/fankeel-ask/SKILL.md`, the same spot:

```markdown
   `plain: none — …` when the answer has none. It prints `html: <path>` for every record; `node <plugin>/scripts/judge.js html
   <judgement.md>` draws that page again for a record already filed.
   From a batch's second record on it also prints `batch: <path>`, above
   `reply:`: one page, a card per judgement this session filed for this
   task — question, `pick:`, 白話, ask-human — each linking its own page.
   After the batch's last record, open that path in the browser pane.
```

10. Run it and watch it pass, with the pane-todo test that reads the same render.json:

```
node --test tests/judge-batch-page.test.js tests/pane-todo-press.test.js
```

11. Commit:

```
git add .fankeel/render.json skills/fankeel-ask/SKILL.md tests/judge-batch-page.test.js
git commit -m "feat(ask): register judge-batch shots, name batch: in the skill (ask-6)"
```

## Coverage

| promise | task |
|---|---|
| ask-6 「ask｜一批判決沒有對照頁」: one HTML page per /fankeel-ask batch listing its judgements side by side — question, conclusion, ask-human — each linking its own judgement page (F2), built by `lib/judgepage.js` and written by `scripts/judge.js` once the last judgement of the batch is recorded. | Task 1 (page, cards), Task 2 (written and printed by `record`) |
| a batch has one comparison page — the judgepage test in §10 | Task 1, Task 2 (`tests/judge-batch-page.test.js`) |
| F2 user compare a batch of judgements from one /fankeel-ask run — done when one page lists every judgement of the batch side by side | Task 1, Task 2 (entry screen `new:judge-batch` registered in `.fankeel/render.json`) |
| `record`'s new `batch: <path>` line named in the ask skill's step 3 | Task 2 |
| ask-6 完成條件: 3 題批次後 judge.js 印出一條批次頁路徑，頁上 3 張卡的 pick 與各判決檔的 pick: 行逐字相同；一支 node --test 鎖住 | Task 2, first integration test |
