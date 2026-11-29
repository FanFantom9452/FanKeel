---
status: design-intent
task: task-20261129T020731
date: 2026-11-29
---

# TODO 全表盤點 — group I holes Implementation Plan

**Goal:** close render-17, test-31 and todo-12 from §10 of the patrol design: an image's alt can no longer inject attributes, the design-sources filters are tested by running them, and `todo.js done` no longer accepts a forged transcript.
**Architecture:** Three independent fixes, one task each. First, lib/mdhtml.js writes `[`, `]` and `*` inside an image's src and alt as character references, so the link and bold passes that run after the image pass cannot start or end a match inside the img tag. Second, tests/design-sources.test.js reads `page()` instead of the committed html, and runs the page's own client script on a minimal fake DOM, so removing any part of the filter turns a test red. Third, lib/detail.js gains `harnessTranscriptOf`: `transcriptOf` plus two checks, the file's own `sessionId` and whether the calling session wrote the file itself. scripts/todo.js hands that function to `done` in place of `transcriptOf`.
**Tech Stack:** Node >=22.13 (`package.json` engines), `node:test`, `node:vm`, CommonJS, no dependencies.
**Spec:** [2026-11-29-todo-patrol-design.md](2026-11-29-todo-patrol-design.md)
**Planned at:** a6c1576db

## Global Constraints

- No new dependencies. The root `package.json` has no `dependencies`, so test-31 uses a fake DOM under `node:vm`, not jsdom.
- lib/mdhtml.js has no dependency (its header comment, lib/mdhtml.js:5). lib/judgepage.js draws through it and is not touched: render-17's 不算完成 has `touch: lib/judgepage.js`.
- lib/todo.js must not require lib/detail.js or lib/conversation.js. That closes an import cycle through lib/handoff.js (lib/todo.js:876-878, tests/map-reading-order.test.js). The transcript lookup is handed in by scripts/todo.js:270.
- Indentation: 4 spaces in lib/ and in tests/mdhtml.test.js. 2 spaces in tests/design-sources.test.js, tests/todo-done-verify.test.js and the new tests/todo-done-forged.test.js.
- Test scratch directories come from `tests/tmp.js`; nothing is written under the system temp by hand.
- A test that reads the live docs tree carries `@docs` in its name, so `suite.js --fast` skips it (tests/sources-doc.test.js:6-7).
- A test that runs `todo.js done` deletes `NODE_TEST_CONTEXT` first, because `done` runs `node --test` for the entry's `run:` line (tests/todo-done-verify.test.js:6).
- Implementers run only their own test file; the parent runs `suite.js --fast` before committing the group.
- Commit subjects follow `<type>: <subject>` (`fix:`, `test:`).
- TODO entries are closed by `record.js write` at land, not by editing the entry files (index, line 46).

## Risks

- `owns` names `tests/mdhtml-alt.test.js`, but render-17's acceptance is `measure: count-matches onerror tests/mdhtml.test.js >= 1` and its 不算完成 has `skip: tests/mdhtml.test.js`. — Task 1 — the test goes into tests/mdhtml.test.js, the real path. The notes file says so; no other row owns it.
- todo-12 cannot be closed from lib/detail.js alone. scripts/todo.js:270 must hand in the new function, and tests/todo-done-verify.test.js:462-469 runs `todo.js done` on a fixture with no `sessionId`. — Task 3 — both are changed. No row owns them, and the notes file names them.
- A transcript whose last 1 MiB holds no `sessionId` falls back to reading the whole file. One with no `sessionId` at all is refused. 191 of 191 real transcripts in one projects/ directory passed the tail rule on 2026-11-29, 2 of them forks whose first lines carry the parent's id. — Task 3 — the fork case is a test of its own.
- The caller check matches a Bash or PowerShell command that only *names* `<id>.jsonl`, for example a `cat`. That would refuse a real close. — Task 3 — it refuses, it never wrongly closes; this is listed in the notes as a known limit.
- The caller check trusts `CLAUDE_CODE_SESSION_ID`. A forger who clears it in its own shell, or builds the file name at run time, still passes the caller check. The `sessionId` check still applies. — Task 3 — not fixable inside this row's files; the notes file says so.
- The new `@docs` test pins the committed index.html to `page(rows)`. It held at a6c1576db. — Task 2 — the implementer runs it before anything else; if it is red, the committed page is stale, and that is reported rather than fixed here.

## Task 1: an image's src and alt cannot carry link or bold markup

**Files:**
- Modify: `lib/mdhtml.js` — `image()` writes `[`, `]` and `*` in src and alt as character references
- Read: `lib/judgepage.js` — draws through `mdToHtml`; must not change
- Test: `tests/mdhtml.test.js`

**Interfaces:**
- Consumes: none
- Produces: `mdToHtml(md, svgs)` and `inline(s)` keep their signatures. An img they draw has exactly the attributes `src`, `alt` and `loading`, and its src and alt hold no literal `[`, `]` or `*`.

**Components:** none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. At the end of `tests/mdhtml.test.js`, append:

```js
// render-17 (docs/90-agent/todo/render-17.md): images are drawn before links, and a [x](..) in an
// image's alt or src used to be rewritten by the link pass. That put an a href, and with it a quote,
// into the img tag: `![[x](y.png)](x/onerror=alert//)` drew an img whose onerror ran when y.png failed
// to load. Attribute names are read with the quoted values blanked, the way a browser splits them.
const attrs = (tag) => [...tag.replace(/"[^"]*"/g, '""').matchAll(/[\s/]([a-z-]+)=/g)].map((m) => m[1]);
test('an image whose alt or src holds [x](..) keeps src, alt and loading only: no a href, no onerror attribute', () => {
    for (const md of ['![[x](y.png)](x/onerror=alert//)', '![a](x[y) ](q/onerror=alert//)']) {
        const out = mdhtml.mdToHtml(md);
        const tag = out.match(/<img[^>]*>/)[0];
        assert.deepEqual(attrs(tag), ['src', 'alt', 'loading'], md + ' drew ' + out);
        assert.doesNotMatch(out, /<a\s/, md + ' drew ' + out);
    }
    assert.equal(mdhtml.mdToHtml('![[x](y.png)](x/onerror=alert//)'),
        '<p><img src="y.png" alt="&#91;x" loading="lazy">](x/onerror=alert//)</p>');
    assert.equal(mdhtml.mdToHtml('![**a](b.png) x**'), '<p><img src="b.png" alt="&#42;&#42;a" loading="lazy"> x**</p>');
});

test('an image beside a link, and an image inside a link label, draw as before', () => {
    assert.equal(mdhtml.mdToHtml('![a](b.png) and [t](docs/a.md)'),
        '<p><img src="b.png" alt="a" loading="lazy"> and <a href="docs/a.md">t</a></p>');
    assert.equal(mdhtml.mdToHtml('[![a](b.png)](docs/x.md)'),
        '<p><a href="docs/x.md"><img src="b.png" alt="a" loading="lazy"></a></p>');
});
```

2. Run it and watch the first new test fail. Today the first input draws `<img src="y.png" alt="<a href="x/onerror=alert//">x" loading="lazy"></a>`, whose attribute names read `src,alt,onerror`. The second new test passes already; it guards the fix.

```
node --test tests/mdhtml.test.js
```

3. Write the fix. In `lib/mdhtml.js`, replace line 23, the one-line `const image = ...`, with:

```js
// render-17: `[`, `]` and `*` inside an image's src or alt are written as character
// references, so neither the LINK pass nor the bold pass after it can start or end a
// match inside the img tag and put a quote into its attributes. A browser decodes
// them back, so the src still loads the same file.
const ATTR = (s) => s.replace(/[[\]*]/g, (c) => '&#' + c.charCodeAt(0) + ';');
const image = (all, alt, src) => (SCHEME.test(src) ? all : '<img src="' + ATTR(src) + '" alt="' + ATTR(alt) + '" loading="lazy">');
```

4. Run the tests and watch all 16 pass. Check the acceptance line too:

```
node --test tests/mdhtml.test.js
grep -c onerror tests/mdhtml.test.js
```

The grep prints a number of 1 or more.

5. Commit: `fix: render-17 image src and alt cannot carry link markup`.

## Task 2: design-sources tests run the filter itself

**Files:**
- Modify: `tests/design-sources.test.js:88-108` — the two html tests read `page(rows)`; a fake-DOM runner and five tests over the client filter are added
- Read: `docs/90-agent/reference/design-sources/html.js` — `page(rows)` and the `CLIENT` script; not changed
- Test: `tests/design-sources.test.js`

**Interfaces:**
- Consumes: none
- Produces: none

**Components:** none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Check the committed page first:

```
node -e "const fs=require('fs');const d='docs/90-agent/reference/design-sources';const rows=fs.readFileSync(d+'/rows.jsonl','utf8').trim().split(/\r?\n/).map(JSON.parse);console.log(require('./'+d+'/html.js').page(rows)===fs.readFileSync(d+'/index.html','utf8'))"
```

It prints `true`. If it prints `false`, stop and report it: the committed page is stale, which is not this task's fix.

2. Write the new tests. In `tests/design-sources.test.js`, replace lines 88-108 — from the `// docs/90-agent/todo/design-23.md 完成條件：HTML 能依來源、層、狀態篩選。` comment through the end of the test `'it filters by source, layer and state, offering every value'` — with:

```js
// docs/90-agent/todo/design-23.md 完成條件：HTML 能依來源、層、狀態篩選。
// test-31：下面讀 page() 的輸出，不讀已提交的 index.html；篩選在假 DOM 上真的跑
// CLIENT 的 draw()。拿掉 every 子句、搜尋 q 分支或選項排序，各有一條轉紅。
const vm = require('node:vm');
const { page } = require('../docs/90-agent/reference/design-sources/html.js');
const html = page(rows);

function embedded(text) {
  const m = text.match(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/);
  assert.ok(m, 'no embedded data');
  return JSON.parse(m[1]);
}

// 頁面第二個 <script> 跑在 draw() 用到的那幾個 DOM 介面上：getElementById、
// querySelectorAll('[data-key]')、createElement、append、replaceChildren、
// addEventListener('input')。set(key, value) 等於使用者改一個篩選，回傳畫出的 id。
function client(text) {
  const data = text.match(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/)[1];
  const code = text.match(/<script>([\s\S]*?)<\/script>/)[1];
  const controls = [...text.matchAll(/data-key="(\w+)"/g)].map((m) => ({
    dataset: { key: m[1] }, value: '', heard: [],
    addEventListener(type, f) { if (type === 'input') this.heard.push(f); },
  }));
  const body = { rows: [], replaceChildren(...kids) { this.rows = kids; } };
  const count = { textContent: '' };
  const byId = { data: { textContent: data }, rows: body, count };
  const make = (tag) => ({ tag, className: '', textContent: '', dataset: {}, kids: [], append(k) { this.kids.push(k); } });
  vm.runInNewContext(code, { document: {
    getElementById: (id) => byId[id],
    querySelectorAll: (sel) => (sel === '[data-key]' ? controls : []),
    createElement: make,
  } });
  const shown = () => body.rows.map((tr) => tr.kids[0].textContent);
  const set = (key, value) => {
    const c = controls.find((x) => x.dataset.key === key);
    c.value = value;
    for (const f of c.heard) f();
    return shown();
  };
  return { shown, set, count };
}

// 四列，來源第一次出現的順序（zeta、alpha、mid）和排序後不同，狀態也是。
const FIX = [
  { id: 'r1', source: 'zeta', kind: 'rule', text: '卡片要有標題', state: '已收進', where: 'a.md:1', layer: '參考', trigger: '—', note: '' },
  { id: 'r2', source: 'alpha', kind: 'rule', text: '按鈕放右下', state: '排除', where: 'b.md:2', layer: '規則', trigger: '—', note: 'Needle here' },
  { id: 'r3', source: 'zeta', kind: 'rule', text: '表格可捲', state: '待決', where: 'c.md:3', layer: '規則', trigger: '—', note: '' },
  { id: 'r4', source: 'mid', kind: 'source', text: '來源本身', state: '已收進', where: 'd.md', layer: '參考', trigger: '—', note: '' },
];

test('index.html carries every row of rows.jsonl', () => {
  assert.equal(embedded(html).length, rows.length);
});

test('it filters by source, layer and state, offering every value', () => {
  for (const key of ['source', 'layer', 'state']) {
    const sel = html.match(new RegExp('<select data-key="' + key + '">([\\s\\S]*?)</select>'));
    assert.ok(sel, 'no ' + key + ' filter');
    for (const v of new Set(rows.map((r) => r[key]))) assert.ok(sel[1].includes('<option>' + v + '</option>'), key + ' lacks ' + v);
  }
});

test('the committed index.html is what page() draws from rows.jsonl @docs', () => {
  assert.equal(fs.readFileSync(path.join(DIR, 'index.html'), 'utf8'), page(rows));
});

test('draw() shows every row until a filter is set', () => {
  assert.deepEqual(client(page(FIX)).shown(), ['r1', 'r2', 'r3', 'r4']);
});

test('each of source, layer and state narrows the rows, and two of them combine', () => {
  const c = client(page(FIX));
  assert.deepEqual(c.set('source', 'zeta'), ['r1', 'r3']);
  assert.deepEqual(c.set('layer', '規則'), ['r3']);
  c.set('source', '');
  assert.deepEqual(c.set('layer', ''), ['r1', 'r2', 'r3', 'r4']);
  assert.deepEqual(c.set('layer', '規則'), ['r2', 'r3']);
  c.set('layer', '');
  assert.deepEqual(c.set('state', '已收進'), ['r1', 'r4']);
  assert.equal(c.count.textContent, '2 列　已收進 2');
});

test('the search box matches any column, ignoring case', () => {
  const c = client(page(FIX));
  assert.deepEqual(c.set('q', 'NEEDLE'), ['r2']);
  assert.deepEqual(c.set('q', 'c.md'), ['r3']);
  assert.deepEqual(c.set('q', ''), ['r1', 'r2', 'r3', 'r4']);
});

test('each filter offers its values sorted, not in the order the rows first use them', () => {
  const out = page(FIX);
  const offered = (key) => [...out.match(new RegExp('<select data-key="' + key + '">([\\s\\S]*?)</select>'))[1]
    .matchAll(/<option>([^<]*)<\/option>/g)].map((m) => m[1]);
  assert.deepEqual(offered('source'), ['alpha', 'mid', 'zeta']);
  assert.deepEqual(offered('state'), ['已收進', '待決', '排除']);
});
```

The two tests after it, `'text from a corpus cannot close the data block'` and `'design-sources.md links the page'`, stay as they are.

3. Run it and watch all 18 tests pass:

```
node --test tests/design-sources.test.js
```

4. Do not edit html.js to check the mutations: it is a `Read:` file here. The plan stage checked them on scratch copies at a6c1576db, and each turned its own test red. A reviewer who wants to see it again does the same on a copy:
   - line 47: `['source', 'layer', 'state'].every((k) => !want[k] || r[k] === want[k])` replaced with `true` turns `each of source, layer and state narrows the rows…` red
   - line 48: `&& (!q || COLS.some((k) => String(r[k]).toLowerCase().includes(q)))` deleted turns `the search box matches any column…` red
   - line 12: `.sort()` deleted turns `each filter offers its values sorted…` red

   Each one also turns the `@docs` test red, because the page it draws no longer matches the committed one.

5. Commit: `test: test-31 design-sources filters run on page() through a fake DOM`.

## Task 3: todo.js done refuses a transcript Claude Code did not write

**Files:**
- Modify: `lib/detail.js:840-851` — `harnessTranscriptOf(configDir, sessionId, opts)` after `transcriptOf`, and exported beside it (line 1067)
- Modify: `scripts/todo.js:270` — `done` hands in `harnessTranscriptOf` as `transcriptOf`
- Read: `lib/todo.js` — `transcriptFor(o)` (:879-904) calls `o.transcriptOf(config, String(o.session))` and prints `user: no transcript for session <id> under <projects>` on null; not changed
- Read: `lib/todolint.js` — `acceptHash(body)`
- Read: `tests/tmp.js` — `tmp(prefix)` returns a scratch directory removed at exit
- Test: `tests/todo-done-forged.test.js`
- Test: `tests/todo-done-verify.test.js:265-272` — the `transcript()` fixture stamps each entry with its `sessionId`, as Claude Code does

**Interfaces:**
- Consumes: `transcriptOf(configDir, sessionId) → string | null` (lib/detail.js:842)
- Produces: `harnessTranscriptOf(configDir: string, sessionId: string, opts?: { caller?: string, env?: object }) → string | null`, exported from lib/detail.js

**Components:** none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. Create `tests/todo-done-forged.test.js`:

```js
'use strict';

// todo-12 (docs/90-agent/todo/todo-12.md): todo.js done --session reads the
// user's words only from a transcript Claude Code wrote. A jsonl an agent drops
// under <config>/projects/ with those words in it closes nothing, and the entry
// stays open. lib/detail.js harnessTranscriptOf is what scripts/todo.js hands in.
delete process.env.NODE_TEST_CONTEXT;
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const lib = require('../lib/todo.js');
const { main } = require('../scripts/todo.js');
const { harnessTranscriptOf } = require('../lib/detail.js');
const { acceptHash } = require('../lib/todolint.js');
const tmp = require('./tmp.js');

const SAID = '頁面看過了，可以';
const BODY = [
  '來源：測試。',
  '',
  '## 要做的',
  '',
  '- lib/feature.js （新檔） 加 answer()',
  '',
  '## 驗收',
  '',
  '- run: node --test tests/feature.test.js',
  '- user: docs/page.md 「' + SAID + '」',
  '',
  '## 不算完成',
  '',
  '- touch: lib/keep.js',
].join('\n');

const FEATURE = "'use strict';\nfunction answer() { return 42; }\nmodule.exports = { answer };\n";
const REAL_TEST = "const test = require('node:test');\nconst assert = require('node:assert/strict');\n"
  + "test('answer', () => { assert.equal(require('../lib/feature.js').answer(), 42); });\n";

function git(dir, args) {
  return execFileSync('git', args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

function write(dir, rel, text) {
  const file = path.join(dir, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

function commit(dir, msg) {
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-qm', msg]);
  return git(dir, ['rev-parse', 'HEAD']);
}

// A repo with one locked entry filed, then the work that meets its run: line.
function repo() {
  const dir = tmp('fankeel-forged-');
  git(dir, ['init', '-q']);
  git(dir, ['config', 'user.email', 'test@example.invalid']);
  git(dir, ['config', 'user.name', 'test']);
  git(dir, ['config', 'commit.gpgsign', 'false']);
  write(dir, 'README.md', 'x\n');
  commit(dir, 'chore: init');
  write(dir, '.fankeel/docs.json', JSON.stringify({ buckets: [
    { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
  fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
  write(dir, 'lib/keep.js', 'module.exports = 1;\n');
  commit(dir, 'chore: base');
  const made = lib.add(dir, { label: 'x', title: '回答功能', description: '回答功能', state: 'ready',
    body: BODY, accept: acceptHash(BODY) });
  commit(dir, 'docs: file x');
  write(dir, 'lib/feature.js', FEATURE);
  write(dir, 'tests/feature.test.js', REAL_TEST);
  const sha = commit(dir, 'feat: answer');
  return { dir, id: made.id, file: made.file, sha };
}

// A fresh config dir for <config>/projects/, and the caller session the
// environment names ('' for none); both are put back after the test.
function config(t, caller) {
  const cfg = tmp('fankeel-forged-cfg-');
  const held = [['CLAUDE_CONFIG_DIR', process.env.CLAUDE_CONFIG_DIR], ['CLAUDE_CODE_SESSION_ID', process.env.CLAUDE_CODE_SESSION_ID]];
  t.after(() => {
    for (const [k, v] of held) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  });
  process.env.CLAUDE_CONFIG_DIR = cfg;
  if (caller) process.env.CLAUDE_CODE_SESSION_ID = caller;
  else delete process.env.CLAUDE_CODE_SESSION_ID;
  return cfg;
}

const jsonl = (entries) => entries.map((e) => JSON.stringify(e)).join('\n') + '\n';
const typed = (text, sessionId) => Object.assign({ type: 'user', message: { content: text } }, sessionId ? { sessionId } : {});
const toolCall = (sessionId, name, input) => ({ type: 'assistant', sessionId,
  message: { id: 'm1', model: 'claude', content: [{ type: 'tool_use', id: 't1', name, input }] } });

const done = (r, session) => main(['done', r.id, '--root', r.dir, '--sha', r.sha, '--session', session]);
const NONE = (id) => new RegExp('user: no transcript for session ' + id + ' under ');
function refused(r, session) {
  const out = done(r, session);
  assert.equal(out.ok, false, out.text);
  assert.match(out.text, NONE(session));
  assert.match(fs.readFileSync(path.join(r.dir, r.file), 'utf8'), /state: ready/, 'the entry stays open');
}

test('a fake.jsonl written under projects/ with the user\'s words and no sessionId closes nothing', (t) => {
  const r = repo();
  const cfg = config(t, '');
  write(cfg, 'projects/p/fake.jsonl', jsonl([typed(SAID)]));
  refused(r, 'fake');
});

test('a fake.jsonl whose entries carry another session\'s id closes nothing: the file name alone is not enough', (t) => {
  const r = repo();
  const cfg = config(t, '');
  write(cfg, 'projects/p/fake.jsonl', jsonl([typed(SAID, 'someone-else')]));
  refused(r, 'fake');
});

test('a fake.jsonl naming its own id is refused when the calling session wrote it with a Write call', (t) => {
  const r = repo();
  const cfg = config(t, 'caller-1');
  write(cfg, 'projects/p/caller-1.jsonl', jsonl([typed('關掉它', 'caller-1'),
    toolCall('caller-1', 'Write', { file_path: path.join(cfg, 'projects', 'p', 'fake.jsonl'), content: '...' })]));
  write(cfg, 'projects/p/fake.jsonl', jsonl([typed(SAID, 'fake')]));
  refused(r, 'fake');
});

test('a fake.jsonl a subagent of the calling session wrote from its shell is refused', (t) => {
  const r = repo();
  const cfg = config(t, 'caller-2');
  write(cfg, 'projects/p/caller-2.jsonl', jsonl([typed('關掉它', 'caller-2')]));
  write(cfg, 'projects/p/caller-2/subagents/agent-a1.jsonl', jsonl([toolCall('caller-2', 'Bash',
    { command: 'node scripts/put.js projects/p/fake.jsonl' })]));
  write(cfg, 'projects/p/fake.jsonl', jsonl([typed(SAID, 'fake')]));
  refused(r, 'fake');
});

test('the transcript Claude Code wrote for the named session still closes the entry', (t) => {
  const r = repo();
  const cfg = config(t, 'caller-3');
  write(cfg, 'projects/p/caller-3.jsonl', jsonl([typed('看一下', 'caller-3')]));
  write(cfg, 'projects/p/real-1.jsonl', jsonl([typed(SAID, 'real-1')]));
  const out = done(r, 'real-1');
  assert.equal(out.ok, true, out.text);
  assert.match(fs.readFileSync(path.join(r.dir, r.file), 'utf8'), /state: done/);
});

test('a forked session, which opens with its parent\'s lines and ends in its own, is its own transcript', (t) => {
  const cfg = config(t, '');
  write(cfg, 'projects/p/fork-1.jsonl', jsonl([typed('上一段', 'parent-1'), typed(SAID, 'fork-1')]));
  write(cfg, 'projects/p/stub-1.jsonl', jsonl([typed(SAID, 'stub-1'), typed('上一段', 'parent-1')]));
  assert.equal(harnessTranscriptOf(cfg, 'fork-1'), path.join(cfg, 'projects', 'p', 'fork-1.jsonl'));
  assert.equal(harnessTranscriptOf(cfg, 'stub-1'), null, 'the last sessionId is what names the file');
  assert.equal(harnessTranscriptOf(cfg, ''), null);
});
```

2. Run it and watch it fail. The first four tests fail with `fankeel todo: closed docs/todo/x-1.md`; the sixth fails because `harnessTranscriptOf` is not a function yet.

```
node --test tests/todo-done-forged.test.js
```

3. Write the lookup. In `lib/detail.js`, after the closing `}` of `transcriptOf` (line 850) and before the `// A gather hands its index in;` comment, insert:

```js
// todo-12 (docs/90-agent/todo/todo-12.md): the transcript `todo.js done --session`
// reads the user's words from has to be one Claude Code wrote, not a jsonl an
// agent dropped under projects/. On top of `transcriptOf`'s file-name match:
// - the last entry carrying a `sessionId` names this id. A forked session opens
//   with its parent's lines and ends in its own: 191 of 191 transcripts in one
//   projects/ directory passed this on 2026-11-29, 2 of them forks. The file's
//   last TAIL_BYTES are read first, the whole file only when they hold none;
// - when the caller names a session (`opts.caller`, else the environment's
//   CLAUDE_CODE_SESSION_ID) other than this one, neither that session's
//   transcript nor any of its subagents' holds a Write, Edit, MultiEdit or
//   NotebookEdit of `<id>.jsonl`, or a Bash or PowerShell command naming it.
// Null on any miss; lib/todo.js then says there is no transcript for it.
const TAIL_BYTES = 1 << 20;
const lastSessionIdIn = (text) => {
    let last = null;
    for (const line of text.split('\n')) {
        let e;
        try {
            e = JSON.parse(line);
        } catch (err) { continue; }
        if (e && typeof e.sessionId === 'string') last = e.sessionId;
    }
    return last;
};
function lastSessionId(file) {
    let fd;
    try {
        fd = fs.openSync(file, 'r');
        const size = fs.fstatSync(fd).size;
        const want = Math.min(size, TAIL_BYTES);
        const buf = Buffer.alloc(want);
        fs.readSync(fd, buf, 0, want, size - want);
        const last = lastSessionIdIn(buf.toString('utf8'));
        return last !== null || want === size ? last : lastSessionIdIn(fs.readFileSync(file, 'utf8'));
    } catch (e) {
        return null;
    } finally {
        if (fd !== undefined) fs.closeSync(fd);
    }
}

const WRITERS = new Set(['Write', 'Edit', 'MultiEdit', 'NotebookEdit']);
const SHELLS = new Set(['Bash', 'PowerShell']);
function wroteIn(file, name) {
    let text;
    try {
        text = fs.readFileSync(file, 'utf8');
    } catch (e) {
        return false;
    }
    for (const line of text.split('\n')) {
        let e;
        try {
            e = JSON.parse(line);
        } catch (err) { continue; }
        const content = e && e.message && Array.isArray(e.message.content) ? e.message.content : [];
        for (const c of content) {
            if (!c || c.type !== 'tool_use' || !c.input) continue;
            const target = c.input.file_path || c.input.notebook_path;
            if (WRITERS.has(c.name) && typeof target === 'string' && target.split(/[\\/]/).pop() === name) return true;
            if (SHELLS.has(c.name) && typeof c.input.command === 'string' && c.input.command.includes(name)) return true;
        }
    }
    return false;
}

function callerWrote(configDir, caller, name) {
    const own = transcriptOf(configDir, caller);
    if (!own) return false;
    const files = [own];
    const subs = path.join(path.dirname(own), caller, 'subagents');
    try {
        for (const f of fs.readdirSync(subs)) if (f.endsWith('.jsonl')) files.push(path.join(subs, f));
    } catch (e) { /* no subagents */ }
    return files.some((f) => wroteIn(f, name));
}

function harnessTranscriptOf(configDir, sessionId, opts) {
    const id = String(sessionId == null ? '' : sessionId);
    const file = id ? transcriptOf(configDir, id) : null;
    if (!file || path.basename(file) !== id + '.jsonl') return null;
    if (lastSessionId(file) !== id) return null;
    const env = (opts && opts.env) || process.env;
    const caller = opts && typeof opts.caller === 'string' ? opts.caller : String(env.CLAUDE_CODE_SESSION_ID || '');
    if (caller && caller !== id && callerWrote(configDir, caller, id + '.jsonl')) return null;
    return file;
}
```

4. Export it. In `lib/detail.js`, the second line of `module.exports` (line 1067) becomes:

```js
    contextPoints, arrivals, risesOf, tasksOf, waitsOf, cachePath, transcriptOf, harnessTranscriptOf, transcriptIndex, keyOf, detailOf, dayOf,
```

5. Hand it to `done`. In `scripts/todo.js`, line 270 becomes:

```js
                    transcriptOf: require('../lib/detail.js').harnessTranscriptOf, turnsOf: require('../lib/conversation.js').turnsOf,
```

6. Keep the old fixture honest. `tests/todo-done-verify.test.js:462-469` runs `todo.js done` on a transcript whose entries carry no `sessionId`, which a real one always has. In `tests/todo-done-verify.test.js`, replace the `transcript()` helper (lines 265-272) with:

```js
// A transcript where Claude Code keeps one: <CLAUDE_CONFIG_DIR>/projects/<p>/<session>.jsonl,
// every entry stamped with its session, as Claude Code writes it (todo-12, lib/detail.js harnessTranscriptOf).
function transcript(lines) {
  const cfg = tmp('fankeel-donever-cfg-');
  process.env.CLAUDE_CONFIG_DIR = cfg;
  const session = 'sess-' + path.basename(cfg).replace(/[^a-z0-9]/gi, '').toLowerCase();
  write(cfg, 'projects/p/' + session + '.jsonl', lines.map((l) => JSON.stringify({ sessionId: session, ...l })).join('\n') + '\n');
  return session;
}
```

7. Run all three and watch them pass:

```
node --test tests/todo-done-forged.test.js tests/todo-done-verify.test.js tests/todo-files.test.js
```

This was checked on a scratch copy at a6c1576db, with `transcriptOf` swapped at run time. All six forged tests passed with the lookup in place. Without it, the first four failed and the fifth passed.

8. Commit: `fix: todo-12 todo.js done reads only a transcript Claude Code wrote`.

## Coverage

| promise | task |
|---|---|
| render-17 「圖片 alt｜可注入屬性」: lib/mdhtml.js:12-31 handles images before links, so the link pass rewrites the alt. Escape the alt so no attribute can be injected, and add a test with an `onerror` example. | Task 1 |
| test-31 「設計來源測試｜篩選拿掉仍綠」: tests/design-sources.test.js:100-113 reads only committed html. Make it fail when the filter is removed. | Task 2 |
| todo-12 「todo done｜認不出偽造對話」: lib/detail.js:788 is still the old code. Add tests/todo-done-forged.test.js and the fix it demands. | Task 3 |
| entries closed — every entry in §6–§12 is closed by `record.js write` at land, or names why it stays open | land — render-17, test-31 and todo-12 close through `record.js write` (index, line 46) |
