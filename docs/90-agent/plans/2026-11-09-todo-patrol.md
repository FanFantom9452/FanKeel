---
status: design-intent
---

# TODO 全表盤點 Implementation Plan

**Goal:** 把 2026-11-09 盤點挑中的 9 條 do now 做完或依證據結案。
**Architecture:** 九條互不相干，各自成 task，靠 Files 不重疊並行；需要瀏覽器的在 session 內做。
**Tech Stack:** Node >=22.13，CommonJS，`node --test`；不加新依賴。
**Spec:** [survey.md](../records/task-20261108T222758/survey.md)

## Global Constraints

- Node `>=22.13`（`package.json` engines）；測試只用 `node --test`，implementer 只跑自己的測試檔。
- 不加新依賴（`CONTRIBUTING.md`）。
- 不手改 station 產物：`lib/station.js` 的 `EMITTED` 清單（`CONTRIBUTING.md:21`）。
- 瀏覽器測試要把 `FANKEEL_BROWSER` 設成 chrome.exe 完整路徑。
- 文件依 `.fankeel/docs.json`：計畫在 `docs/90-agent/plans`、TODO 在 `docs/90-agent/todo`、人讀手冊在 `docs/01-guide`，新頁要進 `docs/README.md`。
- TODO 只透過 `scripts/todo.js` 關閉，不手改狀態。

## Risks
- `docs/README.md` 工作區已有未提交改動 — Task 6 — 先 `git diff docs/README.md`，只提交自己新增的列。
- Synology 判決修訂了搬移設計，pack／unpack／preflight 不在本計畫 — Task 5、Task 6 — Task 5 只做 slug 與 plan；Task 6 把剩餘寫進 `migrate.js 跨機搬移專案` 條目，該條目不關。
- 手機 gate 的結案證據只有讀 CSS — Task 4 — 先在 390x680 實測。

## Task 1: Every judgement gets a station URL and a page (ask step)

Gap verified on 2026-11-09: `scripts/judge.js:180` returns before `writePage` unless the brief said `html: yes` or the answer asks a human, and `lib/gatepage.js` `pageFile` serves `.html` only under `.fankeel/build/`, so a filed judgement page at `docs/**/judgements/*.html` is 404 on `/station/page/<session>/...`. `/station/doc` does not help either: `docs-health.readDoc` refuses untracked files, and a just-filed judgement is untracked. This task covers the ask step only; the other stages are the entry's second step and are not planned here.

**Files:**
- Modify: `lib/gatepage.js` — `pageFile` also serves an `.html` whose parent directory is `judgements`
- Modify: `scripts/judge.js` — `record` always writes the page and prints a `station:` line
- Modify: `tests/judge.test.js` — three existing tests read `readdirSync(dir)` and must now ignore the `.html` sidecar
- Read: `lib/serve.js` — `readServeRecord(configDir)` returns `{ url, port, ... }` or null
- Read: `lib/profile.js` — `configDirOf()` fallback when the session entry has no `configDir`
- Test: `tests/judge-station.test.js`

**Interfaces:**
- Consumes: `gatepage.pagePath(id, rel)` (`lib/gatepage.js`) returns `/station/page/<id>/<rel>`; `serve.readServeRecord(configDir)`; `profile.configDirOf()`; `posix()` from `lib/tracked.js` (already imported in `scripts/judge.js`).
- Produces: `stationUrl(root, session, configDir, htmlFile)` in `scripts/judge.js` (module-private, string) and a `station: <url>` line in `record`'s output on every successful record, whether or not `html: yes` was asked.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing tests. Create `tests/judge-station.test.js`:

```js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const gatepage = require('../lib/gatepage.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'judge.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';

function seed(withStation) {
    const root = tmp('fankeel-judge-station-');
    const cfg = path.join(root, 'cfg');
    registry.ensureLayout(root);
    registry.writeSession(root, A, { task: 'pick', stage: 'design', route: ['survey', 'design'], active: true, claims: [],
        started: new Date().toISOString(), updated: new Date().toISOString(), configDir: cfg });
    if (withStation) {
        fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
        fs.writeFileSync(path.join(cfg, 'fankeel', 'serve.json'), JSON.stringify({ pid: 1, port: 28888, url: 'http://127.0.0.1:28888/', started: 'x' }));
    }
    fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
    fs.writeFileSync(path.join(root, 'docs', 'README.md'), '# docs\n\n## Judgements\n\n| question | record |\n|---|---|\n');
    fs.writeFileSync(path.join(root, 'brief.md'), '# Which ramp?\n\noptions: a, b\n');
    fs.writeFileSync(path.join(root, 'answer.md'), 'pick: b\nwhy: fewer stops\n');
    return root;
}

function record(root) {
    return execFileSync(process.execPath, [SCRIPT, 'record', '--session', A, '--brief', path.join(root, 'brief.md'),
        '--answer', path.join(root, 'answer.md'), '--slug', 'ramp', '--root', root], { encoding: 'utf8' });
}

test('record without html: yes still writes the page and prints the station url', () => {
    const root = seed(true);
    const out = record(root);
    const html = fs.readdirSync(path.join(root, 'docs', 'judgements')).find((f) => f.endsWith('-ramp.html'));
    assert.ok(html, 'the page sits beside the record');
    assert.ok(!/^html:/m.test(out), 'html: is still only for a brief that asked');
    const want = 'http://127.0.0.1:28888' + gatepage.pagePath(A, 'docs/judgements/' + html);
    assert.ok(out.split('\n').includes('station: ' + want), out);
});

test('with no station recorded the line carries the route alone', () => {
    const root = seed(false);
    const out = record(root);
    assert.match(out, /^station: \/station\/page\/aaaaaaaa-1111-2222-3333-444444444444\/docs\/judgements\/.+-ramp\.html$/m);
});

test('pageFile serves an .html in a judgements directory and nothing else outside build', () => {
    const root = seed(false);
    record(root);
    const html = fs.readdirSync(path.join(root, 'docs', 'judgements')).find((f) => f.endsWith('.html'));
    assert.ok(gatepage.pageFile(root, 'docs/judgements/' + html), 'the judgement page');
    fs.writeFileSync(path.join(root, 'docs', 'other.html'), '<p>x</p>');
    assert.equal(gatepage.pageFile(root, 'docs/other.html'), null);
    assert.equal(gatepage.pageFile(root, 'docs/judgements/' + html.replace(/\.html$/, '.md')), null);
    fs.mkdirSync(path.join(root, '.git', 'judgements'), { recursive: true });
    fs.writeFileSync(path.join(root, '.git', 'judgements', 'x.html'), '<p>x</p>');
    assert.equal(gatepage.pageFile(root, '.git/judgements/x.html'), null);
});
```

2. Run it and watch it fail: `node --test tests/judge-station.test.js` (all three fail: no `station:` line, `pageFile` returns null).

3. In `lib/gatepage.js`, in `pageFile()`, replace the line `if (!build && (type !== TYPES['.css'] || parts.some((p) => p.startsWith('.') || p === 'node_modules'))) return null;` with:

```js
    const hidden = parts.some((p) => p.startsWith('.') || p === 'node_modules');
    // A judgement's page (scripts/judge.js record) sits beside its record in a
    // directory named judgements, wherever the project's docs bucket puts it.
    const judged = type === TYPES['.html'] && parts.length > 1 && parts[parts.length - 2] === 'judgements' && !hidden;
    if (!build && !judged && (type !== TYPES['.css'] || hidden)) return null;
```

4. In `scripts/judge.js`, below the `const askhuman = ...` require line, add:

```js
const serve = require('../lib/serve.js');
const profile = require('../lib/profile.js');
const gatepage = require('../lib/gatepage.js');
```

5. In `scripts/judge.js`, above `function record(opts)`, add:

```js
// The page's fixed address on the station: its origin from serve.json when a
// station is recorded, else the route alone. The route is relative to the
// registry root, the base lib/gatepage.js serves from.
function stationUrl(root, session, configDir, htmlFile) {
    const rec = serve.readServeRecord(configDir || profile.configDirOf());
    const origin = rec && typeof rec.url === 'string' ? rec.url.replace(/\/+$/, '') : '';
    return origin + gatepage.pagePath(session, posix(path.relative(root, htmlFile)));
}
```

6. In `scripts/judge.js`, in `record()`, replace the last two lines (`if (!human && !page.wantsHtml(brief)) return lines.join('\n');` and the `return writePage(file).then(...)` after it) with:

```js
    return writePage(file).then((out) => {
        // html: only where the brief asked; the station line is for every record.
        if (human) lines.push('page: ' + out);
        else if (page.wantsHtml(brief)) lines.push('html: ' + out);
        lines.push('station: ' + stationUrl(root, opts.session, mine.configDir, out));
        return lines.join('\n');
    });
```

7. In `tests/judge.test.js`, three tests read the judgements directory unfiltered and now also see the `.html`. At line 39 replace `const files = fs.readdirSync(path.join(root, 'docs', 'judgements'));` with:

```js
    const files = fs.readdirSync(path.join(root, 'docs', 'judgements')).filter((f) => f.endsWith('.md'));
```

In `tests/judge.test.js`, at line 59 replace `const first = fs.readdirSync(dir)[0];` with:

```js
    const first = fs.readdirSync(dir).find((f) => f.endsWith('-ramp.md'));
```

Lines 63 and 113 already match on `.md` endings and need no change.

8. Run `node --test tests/judge-station.test.js` and watch it pass, then `node --test tests/judge.test.js` and `node --test tests/station-page-route.test.js` and watch both stay green.

9. Commit: `git add lib/gatepage.js scripts/judge.js tests/judge.test.js tests/judge-station.test.js` then `git commit -m "feat: every filed judgement gets a page and a station url"`. The parent runs `suite.js --fast` before landing the group.

The skill text for the new `station:` line is Task 9.

## Task 2: withTrailers skips trailers the message already carries

**Files:**
- Modify: `scripts/commit.js:250-255` — `withTrailers` drops any trailer line whose key the message already has
- Test: `tests/commit-trailer.test.js`

**Interfaces:** none. `withTrailers(message, trailers)` keeps its signature and stays unexported; the test reaches it through `commit.main`.

**Dispatch:** implementer, sonnet — one function of five lines and one test that copies the file's own helpers.

Gap verified 2026-11-09: `scripts/commit.js:251-255` appends `trailers` unconditionally, and `tests/commit-trailer.test.js` has no case for a message that already holds `Fankeel-Task`.

- [ ] **Step 1: write the failing test**

In `tests/commit-trailer.test.js`, after the test `a message already ending in trailers keeps one trailer block` (ends line 69), add:

```js
test('a message that already carries Fankeel-Task and Fankeel-Session is not given a second pair', () => {
    const dir = repo(true);
    const had = 'Fankeel-Task: task-20261109T010203\nFankeel-Session: ' + ID;
    commit.main([request('a.txt\n\nfix: change a\n\n' + had + '\n')], dir);
    const text = body(dir);
    assert.equal(text.match(/^Fankeel-Task:/gm).length, 1);
    assert.equal(text.match(/^Fankeel-Session:/gm).length, 1);
});
```

- [ ] **Step 2: run it and watch it fail**

```
node --test tests/commit-trailer.test.js
```

Expected: the new test fails with `2 !== 1`; the other five pass.

- [ ] **Step 3: write the minimal fix**

In `scripts/commit.js`, replace `withTrailers` (lines 250-255) with:

```js
// A message that already ends in a trailer block is extended rather than given a second one,
// and a trailer whose key the message already carries (a commit file run again) is not added again.
function withTrailers(message, trailers) {
    const fresh = trailers.split('\n').filter((l) => !new RegExp('^' + l.split(':')[0] + ':', 'm').test(message)).join('\n');
    if (!fresh) return message;
    const last = message.split(/\r?\n\r?\n/).pop();
    const inBlock = message.includes('\n\n') && last.split(/\r?\n/).every((l) => /^[A-Za-z0-9-]+: \S/.test(l));
    return message + (inBlock ? '\n' : '\n\n') + fresh;
}
```

- [ ] **Step 4: run it and watch it pass**

```
node --test tests/commit-trailer.test.js
```

Expected: all six tests pass.

- [ ] **Step 5: commit**

Write the commit file with `scripts/commit.js` and `tests/commit-trailer.test.js`, message `fix: commit.js withTrailers skips trailers already in the message`.

## Task 3: Close commit-8 (mergeOf malformed started) with the caller search

The search the entry asks for as its first step found no real caller that can reach the gap, so this task does not build a fix. It records the evidence in the entry and closes it.

Evidence (grep, 2026-11-09):
- `mergeOf` has one caller, `cardOf` at `lib/taskcard.js:65`, which reads whatever the registry holds.
- The only writers of `started` into the registry are `scripts/task.js:664` (`started: stamp`, `stamp = now()` at :631) and `scripts/task.js:1449` (`source.started || stamp`, adopt, which copies an earlier `now()` value). `now` is `new Date().toISOString()` (`scripts/task.js:302`), which always yields `YYYY-MM-DDTHH:MM:SS...`, so stripping `-` and `:` and slicing 15 always gives `\d{8}T\d{6}`.
- The trailer writer is `scripts/commit.js:244-248` (`taskTrailers`), not `scripts/land.js`; it drops `Fankeel-Task` only when that regex fails, and it always keeps `Fankeel-Session`. `mergeOf`'s second grep key (`Fankeel-Task: <sessionId>`) is the designed path for merges from before commit-6, and a task that has not landed correctly gets `merge: null`.
- Other `started:` hits in `lib/` (`render.js:791`, `stage-registry.js:36`) are fixtures built from `new Date(...).toISOString()` or `ago()`; `lib/shelf.js`, `lib/station.js`, `lib/detail.js` and `lib/mobile.js` only read it.
- Only a hand-edited registry file can hold a malformed `started`, and no tool in the tree does that.

**Files:**
- Modify: `docs/90-agent/todo/commit-8.md`
- Read: `lib/taskcard.js:18-27`, `scripts/commit.js:242-248`, `scripts/task.js:302`

**Interfaces:** none. No code, test or schema changes.

**Dispatch:** implementer, sonnet — a single `todo.js done` command, no code.

1. Re-run the caller search so the closing record is current, and confirm it still shows one caller and ISO-only writers.

```
node scripts/todo.js list
```

Expected: `commit-8` is listed as `ready`. Then in a shell run `rg -n "mergeOf\(" lib scripts` (one hit, `lib/taskcard.js:65` plus the definition) and `rg -n "started: (stamp|source.started)" scripts/task.js` (lines 664 and 1449). If either differs, stop and report instead of closing.

2. Close the entry with the evidence as its disposition.

```
node scripts/todo.js done commit-8 --disposition "mergeOf has one caller (cardOf); registry started is only written from new Date().toISOString() (scripts/task.js:631,664,1449), so it always matches \d{8}T\d{6}; commit.js taskTrailers (not land.js) drops Fankeel-Task only on a hand-edited registry. No real caller reaches the gap, nothing built." --session <this task's session id>
```

Expected: `fankeel todo: closed <file>`. Check `docs/90-agent/todo/commit-8.md` is moved or marked done per `todo.close`, then run `node scripts/todo-check.js` (docs-only change, per the release rule: also `node scripts/version.js`) and expect exit 0.

## Task 4: Measure the phone gate at 680 high, then close or keep
Reading `assets/station/mobile.css` says the send button `.cta` is sticky inside the scroller `.qsh-f` and no fixed send bar exists, so the overlap should not occur. That is a reading, not a measurement; this task measures first.

**Files:**
- Modify: `docs/90-agent/todo/station-83.md` — closed through `scripts/todo.js done`, or left open with the measurement appended
- Read: `assets/station/mobile.css:769-786` — the sheet `.qsh` and its scroller `.qsh-f`
- Read: `assets/station/mobile.css:896` — `.qsh-f .cta{position:sticky;bottom:0}`

**Interfaces:** none.

**Dispatch:** in-session — needs the Playwright MCP browser tools, which an implementer does not have.

- [ ] **Step 1: Open the sheet at 390x680.** With a gate pending on this session, browser_resize to 390x680 and navigate to `http://127.0.0.1:28888/m#/s/79968ebf-23a9-4ec7-ad95-96b60564201b/gate`. If the sheet `[data-block="m-ask-sheet"]` does not render, stop: leave the entry open and append why.
- [ ] **Step 2: Measure at the end of the scroll.** browser_evaluate:

```text
() => { const f=document.querySelector('.qsh-f'); f.scrollTop=f.scrollHeight;
  const c=f.querySelector('.cta').getBoundingClientRect();
  const o=[...f.querySelectorAll('button,label')].filter(e=>!e.closest('.cta')).pop().getBoundingClientRect();
  return {ctaTop:c.top,lastOptionBottom:o.bottom,overlap:o.bottom>c.top}; }
```

- [ ] **Step 3: Decide.** `overlap:false` closes it:

```
node scripts/todo.js done station-83 --sha 131af6f3b --disposition measured-no-change --record "measured at 390x680: last option bottom above .cta top at end of .qsh-f scroll; sticky inside scroller, no fixed send bar"
```

`overlap:true` keeps the entry open: append the two numbers to it, and stop to report; a fix is a new task.

## Task 5: migrate.js plan, the read-only first slice, and lib/slug.js

The first cut of `docs/90-agent/todo/record-3.md`: pull the slug rule out of `scripts/memory-check.js`, then add `scripts/migrate.js plan`, which lists what a move would carry and writes nothing. `pack` and `unpack` are later tasks; nothing here calls them.

**Files:**
- Modify: `lib/slug.js` — new; `projectSlug(abs)` moved out of `scripts/memory-check.js`
- Modify: `scripts/memory-check.js:88-95` — drop the local `projectSlug`, require it from `lib/slug.js`, keep it in `module.exports`
- Modify: `scripts/migrate.js` — new; the `plan` verb
- Read: `lib/registry.js` — `readAll(root)` returns `{ entries: [{ sessionId, data }], unreadable }`
- Read: `lib/handoff.js` — `dirFor(root, data)` gives the build directory from `data.started`
- Read: `lib/bundle.js` — `filesOf(configDir, id)` gives `[{ rel, file }]`, scanning every slug directory
- Read: `lib/live.js` — `liveConfigDir()` is the default for `--config-dir`
- Test: `tests/migrate-plan.test.js`

**Interfaces:**
- Consumes: `readAll`, `dirFor`, `filesOf` and `liveConfigDir` with the signatures above.
- Produces: `projectSlug(abs: string): string` from `lib/slug.js`, same output as the old function for every path the old tests use. Produces the command line `node scripts/migrate.js plan --root <r> [--config-dir <c>]` (documented to users as `node <plugin>/scripts/migrate.js plan --root <r> [--config-dir <c>]`), exit 0, stdout lines in this exact shape, paths relative to `--root` or `--config-dir` with `/` separators, never absolute:
  - `plan: slug <slug>`
  - `session <id> configDir: rewrite`
  - `build task-<stamp> <n> files <bytes> bytes`
  - `transcript <id> projects/<slug>/<id>.jsonl` (one per file `filesOf` returns, subagents included)
  - `memory projects/<slug>/memory <n> files`
  - `total <n> files <bytes> bytes`

  Exit 2 with `usage: migrate.js plan --root <r> [--config-dir <c>]` on any other verb or a missing `--root`. Task 6 quotes this command and these line shapes.

**Dispatch:** implementer, sonnet — one new lib file, one new script and one test, every line spelled out below; no judgement left to the model.

- [ ] **Step 1: write the failing slug test**

In `tests/migrate-plan.test.js`, create the file with the slug assertions first:

```js
'use strict';
// scripts/migrate.js plan and lib/slug.js
// (docs/90-agent/judgements/2026-11-08-whole-project-migrate.md §三).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { projectSlug } = require('../lib/slug.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'migrate.js');
const ID = '11111111-2222-3333-4444-555555555555';

test('projectSlug turns every non-alphanumeric character into -', () => {
  assert.equal(projectSlug('F:\\ymlab\\fankeel'), 'F--ymlab-fankeel');
  assert.equal(projectSlug('/home/u/a.b_c'), '-home-u-a-b-c');
});
```

- [ ] **Step 2: run it and watch it fail**

```sh
node --test tests/migrate-plan.test.js
```

Expected: fails with `Cannot find module '../lib/slug.js'`.

- [ ] **Step 3: write `lib/slug.js` and point memory-check at it**

In `lib/slug.js`, create:

```js
'use strict';
// Claude Code's own directory name for a project: every character that is not
// a letter or a digit becomes `-` (read off ~/.claude/projects on 2026-09-24,
// where `_` and `.` are replaced too). An absolute path of either OS is taken
// as written, so a Windows path gives the same slug on a Linux machine.
const path = require('node:path');

function projectSlug(abs) {
    const given = String(abs);
    const absolute = /^([A-Za-z]:[\\/]|[\\/])/.test(given) ? given : path.resolve(given);
    return absolute.replace(/[^A-Za-z0-9]/g, '-');
}

module.exports = { projectSlug };
```

In `scripts/memory-check.js`, replace the comment and function at lines 88-95 (from the `// \`F:\ymlab\EMU3000_Web\` -> ...` comment through the closing brace of `projectSlug`) with:

```js
const { projectSlug } = require('../lib/slug.js');
```

`projectSlug` stays in the file's `module.exports` (line 292), because `tests/memory-check.test.js` imports it from there.

- [ ] **Step 4: run the slug test and memory-check's own test**

```sh
node --test tests/migrate-plan.test.js
```

Expected: the slug test passes. Then:

```sh
node --test tests/memory-check.test.js
```

Expected: all pass, unchanged.

- [ ] **Step 5: write the failing plan tests**

In `tests/migrate-plan.test.js`, append:

```js
function put(base, rel, text) {
  const file = path.join(base, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

function listing(base) {
  const out = [];
  (function walk(dir) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full); else out.push(path.relative(base, full) + ':' + fs.statSync(full).size);
    }
  })(base);
  return out.sort();
}

function fixture() {
  const root = tmp('fankeel-migrate-root-');
  const cfg = tmp('fankeel-migrate-cfg-');
  put(root, '.fankeel/sessions/' + ID + '.json', JSON.stringify({
    task: 't', active: false, configDir: 'X:\\nope\\.claude', started: '2026-01-01T00:00:00Z', sessions: [ID],
  }));
  put(root, '.fankeel/build/task-20260101T000000/handoff.md', 'handoff\n');
  put(root, '.fankeel/station/x.js', 'x\n');
  put(root, '.fankeel/tmp/x', 'x\n');
  put(cfg, 'projects/other-slug/' + ID + '.jsonl', '{"type":"user"}\n');
  put(cfg, 'projects/' + projectSlug(root) + '/memory/MEMORY.md', '- note\n');
  return { root, cfg };
}

function plan(root, cfg) {
  return spawnSync(process.execPath, [SCRIPT, 'plan', '--root', root, '--config-dir', cfg], { encoding: 'utf8' });
}

test('plan lists the entry, its build directory, its transcript under another slug and the memory', () => {
  const { root, cfg } = fixture();
  const r = plan(root, cfg);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, new RegExp('^plan: slug ' + projectSlug(root) + '$', 'm'));
  assert.match(r.stdout, new RegExp('^session ' + ID + ' configDir: rewrite$', 'm'));
  assert.match(r.stdout, /^build task-20260101T000000 1 files 8 bytes$/m);
  assert.match(r.stdout, new RegExp('^transcript ' + ID + ' projects/other-slug/' + ID + '\\.jsonl$', 'm'));
  assert.match(r.stdout, new RegExp('^memory projects/' + projectSlug(root) + '/memory 1 files$', 'm'));
  assert.match(r.stdout, /^total 3 files \d+ bytes$/m);
});

test('plan never lists station/ or tmp/ and writes nothing', () => {
  const { root, cfg } = fixture();
  const before = [listing(root), listing(cfg)];
  const r = plan(root, cfg);
  assert.equal(r.status, 0, r.stderr);
  assert.doesNotMatch(r.stdout, /station\//);
  assert.doesNotMatch(r.stdout, /(^|[ /])tmp(\/|$)/m);
  assert.deepEqual([listing(root), listing(cfg)], before);
});

test('plan without --root, or any other verb, exits 2 with the usage line', () => {
  const none = spawnSync(process.execPath, [SCRIPT, 'plan'], { encoding: 'utf8' });
  assert.equal(none.status, 2);
  assert.match(none.stderr, /usage: migrate\.js plan --root <r> \[--config-dir <c>\]/);
  const other = spawnSync(process.execPath, [SCRIPT, 'pack', '--root', '.'], { encoding: 'utf8' });
  assert.equal(other.status, 2);
});
```

- [ ] **Step 6: run it and watch the plan tests fail**

```sh
node --test tests/migrate-plan.test.js
```

Expected: the three new tests fail, `scripts/migrate.js` does not exist.

- [ ] **Step 7: write `scripts/migrate.js`**

In `scripts/migrate.js`, create:

```js
#!/usr/bin/env node
'use strict';
// node scripts/migrate.js plan --root <r> [--config-dir <c>]
//
// What moving this project to another machine would carry, read-only: the
// registry entries (their configDir is rewritten on arrival), each entry's
// build directory, each session's transcript and subagents wherever under
// <configDir>/projects/ they sit, and the project's memory directory.
// station/, tmp/ and worktrees/ are never listed: the new machine regenerates
// them (docs/90-agent/judgements/2026-11-08-whole-project-migrate.md §三).
const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const registry = require('../lib/registry.js');
const { dirFor } = require('../lib/handoff.js');
const { filesOf } = require('../lib/bundle.js');
const { liveConfigDir } = require('../lib/live.js');
const { projectSlug } = require('../lib/slug.js');

const USAGE = 'usage: migrate.js plan --root <r> [--config-dir <c>]';

function fail(msg) {
    console.error(msg);
    return 2;
}

function sizeOf(at) {
    let st;
    try {
        st = fs.statSync(at);
    } catch (e) {
        if (e.code === 'ENOENT') return { files: 0, bytes: 0 };
        throw e;
    }
    if (!st.isDirectory()) return { files: 1, bytes: st.size };
    let files = 0;
    let bytes = 0;
    for (const name of fs.readdirSync(at)) {
        const sub = sizeOf(path.join(at, name));
        files += sub.files;
        bytes += sub.bytes;
    }
    return { files, bytes };
}

function rel(base, file) {
    return path.relative(base, file).replace(/\\/g, '/');
}

function plan(root, configDir) {
    const lines = ['plan: slug ' + projectSlug(root)];
    let files = 0;
    let bytes = 0;
    const add = (s) => { files += s.files; bytes += s.bytes; };
    for (const { sessionId, data } of registry.readAll(root).entries) {
        lines.push('session ' + sessionId + ' configDir: rewrite');
        const dir = dirFor(root, data);
        if (dir && fs.existsSync(dir)) {
            const s = sizeOf(dir);
            lines.push('build ' + path.basename(dir) + ' ' + s.files + ' files ' + s.bytes + ' bytes');
            add(s);
        }
        const ids = Array.isArray(data.sessions) && data.sessions.length ? data.sessions : [sessionId];
        for (const id of ids) {
            for (const f of filesOf(configDir, id)) {
                lines.push('transcript ' + id + ' ' + rel(configDir, f.file));
                add(sizeOf(f.file));
            }
        }
    }
    const memory = path.join(configDir, 'projects', projectSlug(root), 'memory');
    const m = sizeOf(memory);
    if (m.files) {
        lines.push('memory ' + rel(configDir, memory) + ' ' + m.files + ' files');
        add(m);
    }
    lines.push('total ' + files + ' files ' + bytes + ' bytes');
    return lines;
}

function main(argv) {
    let parsed;
    try {
        parsed = parseArgs({ args: argv, allowPositionals: true, options: { root: { type: 'string' }, 'config-dir': { type: 'string' } } });
    } catch (err) {
        return fail(err.message);
    }
    const { values, positionals } = parsed;
    if (positionals[0] !== 'plan' || !values.root) return fail(USAGE);
    const configDir = values['config-dir'] ? path.resolve(values['config-dir']) : liveConfigDir();
    console.log(plan(path.resolve(values.root), configDir).join('\n'));
    return 0;
}

process.exitCode = main(process.argv.slice(2));
```

- [ ] **Step 8: run the file and watch it pass**

```sh
node --test tests/migrate-plan.test.js
```

Expected: all four tests pass. The three files counted by `total` are the build `handoff.md`, the transcript and `MEMORY.md`; if the number differs, read `plan()` before touching the test.

- [ ] **Step 9: commit**

Stage the four paths by name and commit `feat: migrate.js plan and lib/slug.js (record-3 first slice)`. The parent runs `suite.js --fast` before the commit.

## Task 6: the cross-machine move manual

The human-facing page of `docs/90-agent/todo/record-4.md`: for every kind of fankeel project state, whether it travels by git, by the migrate ZIP, or is rebuilt on the new machine. It is a guide page for a person, in Traditional Chinese like its neighbours `docs/01-guide/profile.md` and `docs/01-guide/station.md`.

**Files:**
- Modify: `docs/01-guide/migrate.md` — new; the manual
- Modify: `docs/README.md` — one index row and the page count in the intro
- Modify: `docs/90-agent/todo/record-3.md` — appended remainder; the entry stays open
- Read: `scripts/migrate.js` — the command line and the line shapes Task 5 produced
- Read: `docs/90-agent/judgements/2026-11-08-whole-project-migrate.md` — §一 table, §二 breakages, §三 manual-steps list
- Read: `docs/90-agent/judgements/2026-11-08-synology-blacklist-migrate.md` — §一 scope table, §三 rules, §四 record-4 items
- Test: `tests/migrate-docs.test.js`

**Interfaces:**
- Consumes: Task 5's command `node <plugin>/scripts/migrate.js plan --root <r> [--config-dir <c>]` and its output lines (`plan: slug`, `session <id> configDir: rewrite`, `build`, `transcript`, `memory`, `total`). Only `plan` exists after Task 5; the page says `pack` and `unpack` are planned in `docs/90-agent/todo/record-3.md` and gives no flags for them.
- Produces: the page `docs/01-guide/migrate.md` and its index row. Nothing later in this plan consumes it.

**Dispatch:** implementer, sonnet — note: this is a human-facing guide page, so the implementer sends the writing to `fankeel-writer` (sections of full sentences, each saying what, why and an example to copy) and writes the test and the index row itself.

- [ ] **Step 1: write the failing docs test**

In `tests/migrate-docs.test.js`, create:

```js
'use strict';
// The cross-machine move manual names every kind of state's way across and
// quotes the one command that exists.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');

test('migrate.md has front matter and the three ways across', () => {
    const doc = read('docs/01-guide/migrate.md');
    assert.match(doc, /^status: current$/m);
    assert.match(doc, /^last_verified: \d{4}-\d{2}-\d{2}$/m);
    assert.match(doc, /^## 靠 git$/m);
    assert.match(doc, /^## 靠 ZIP$/m);
    assert.match(doc, /^## 在新機重建$/m);
    assert.match(doc, /^## 絕不可搬$/m);
    assert.match(doc, /^## 搬完仍要手動做$/m);
});

test('migrate.md names the never-copy files and the plan command', () => {
    const doc = read('docs/01-guide/migrate.md');
    for (const name of ['remote.json', 'peers.json', '.credentials.json', 'serve.json', 'sensitive.txt']) {
        assert.ok(doc.includes('`' + name + '`'), name);
    }
    assert.ok(doc.includes('node <plugin>/scripts/migrate.js plan --root <r> [--config-dir <c>]'));
    assert.ok(doc.includes('2.1.223'));
});

test('docs/README.md indexes migrate.md', () => {
    assert.match(read('docs/README.md'), /\]\(01-guide\/migrate\.md\)/);
});
```

- [ ] **Step 2: run it and watch it fail**

```sh
node --test tests/migrate-docs.test.js
```

Expected: fails with `ENOENT` on `docs/01-guide/migrate.md`.

- [ ] **Step 3: write the page**

In `docs/01-guide/migrate.md`, create the page below. The writer keeps every fact and heading, turns the lists into full sentences where a section needs them, and gives each section an example to copy.

````md
---
status: current
last_verified: 2026-11-09
source_of_truth: scripts/migrate.js, docs/90-agent/judgements/2026-11-08-whole-project-migrate.md, docs/90-agent/judgements/2026-11-08-synology-blacklist-migrate.md
---

# 換電腦：專案狀態怎麼搬

fankeel 一個專案的狀態分三處放：git 帶得走的、要打成 ZIP 帶的、新機自己重建的。直接複製整個資料夾或用 NAS 同步會壞：registry 條目裡的 configDir 是絕對路徑，到新機會被當成一個永遠活著的鄰居；對話檔的目錄名由專案的絕對路徑算出來，路徑一變，fankeel 就找不到對話。

先看會搬什麼。舊機或新機都能跑，只印清單，不寫任何檔：

    node <plugin>/scripts/migrate.js plan --root <r> [--config-dir <c>]

輸出每行一件事：`session <id> configDir: rewrite` 是一筆會被改寫 configDir 的條目，`build`、`transcript`、`memory` 是各自的檔數與大小，最後一行 `total` 是總數。`pack` 和 `unpack` 還沒有，進度在 `docs/90-agent/todo/record-3.md`。

## 靠 git

程式碼、`docs/90-agent/`（judgements、todo、plans）、`.fankeel/` 裡 git 追蹤的檔：`audit.json`、`docs.json`、`profile.json`、`prose.md`、`render.json`、`suite.json`、`verify/`。換機前先 push，新機 clone 或 pull。每個專案都有遠端，所以 ZIP 不帶 git 歷史。

## 靠 ZIP

git 不載、對話與設計過程所在的狀態，由 `migrate.js pack` 裝成一個 ZIP（尚未實作）：`.fankeel/sessions/` 的條目（到新機後 `active:false`，等你接手）、`.fankeel/build/task-*/`（handoff、context.md、survey／design／plan）、`<configDir>/fankeel/shelf/` 裡這個專案的已結束 session、`<configDir>/projects/<slug>/` 的 transcript 與 subagents、`memory/`。用 Synology Drive 運送時只同步這個 ZIP，不同步 `.fankeel/` 本身。

## 在新機重建

`.fankeel/station/`、`.fankeel/tmp/`、`.fankeel/worktrees/`、`.claude/worktrees/`、`map.md`、`index.html`、`roots.json`。第一次 `/fankeel` 就會重生，不必搬。

## 絕不可搬

`remote.json`（配對碼與裝置 token）、`peers.json`（token）、`.credentials.json`、`serve.json`（pid 與 port）。搬了等於讓新機冒充舊機。機器 profile 裡的 `notify.topic` 與 `station.configDirs` 也不搬，到新機重設。

## 搬完仍要手動做

- 新機裝 Claude Code（2.1.223 以上才能跨 projects `--resume`）與同版 fankeel plugin。
- `git clone` 或 `git pull` 到舊機交接時的 commit；該 commit 不在新機歷史裡，就先 pull。
- Tailscale、`station.remote`、手機與 peers 重新配對。
- `FANKEEL_BROWSER` 等機器 profile。
- `.fankeel/sensitive.txt`：每台各一份，內容不同。
- Synology Drive 的 `blacklist.filter`：每台每個同步工作階段都要套，在 `[Directory] black_name` 加 `.fankeel`、`worktrees`、`.worktrees`。
- `.claude.json` 的首次信任對話，與實際執行 `claude --resume <id>`。

## 一次只在一台做

同一個被 NAS 同步的專案，一次只在一台電腦上做，換機時才 pack。新機的 `git checkout` 會經同步改寫舊機還沒 commit 的檔。
````

- [ ] **Step 4: add the index row**

In `docs/README.md`, in the table right after the row for the profile page, add:

```md
| 換電腦時，專案的程式碼、對話與設計過程各靠什麼搬、哪些不能搬、搬完要手動做什麼 | [migrate.md](01-guide/migrate.md) |
```

and in the intro sentence raise "Thirty-three pages" by one, to "Thirty-four pages". `docs/README.md` carried an uncommitted edit by a neighbour when this plan was written; stage only your own hunk.

- [ ] **Step 5: run the docs test**

```sh
node --test tests/migrate-docs.test.js
```

Expected: all three pass. The parent then runs `node scripts/docs-check.js` and `node scripts/todo-check.js` (docs-only release rule).

- [ ] **Step 6: record what Task 5 left.** Append to the end of `docs/90-agent/todo/record-3.md`:

```md
2026-11-09 第一刀已做：lib/slug.js 與 migrate.js plan。剩 Synology 判決修訂的部分：預設打包 bundles/imports/cards/exports、pack --to 以 .zip.tmp 原子改名、unpack --from、plan 時的 Synology preflight、成功標準 9 與 10。條目不關。
```

- [ ] **Step 7: commit**

Stage the three paths by name and commit `docs: cross-machine move manual (record-4)`. Re-check the quoted command against `scripts/migrate.js` once Task 5 has landed.

## Task 7: Verify mutator runs in a worktree

Source: `docs/90-agent/todo/verify-7.md`. The first-cut check was run on 2026-11-09 and passed: in a throwaway `git worktree add --detach <os.tmpdir()>/fk-wt-check-<pid> HEAD`, `node --test tests/bench-roles.test.js` printed `ℹ pass 3 ℹ fail 0` and `node --test tests/ledger-ranges.test.js` printed `ℹ pass 19 ℹ fail 0`. The repo has no dependencies (`package.json` has none), so a missing `node_modules` does not matter. The worktree was removed afterwards (`git worktree list` no longer shows it).

What the entry names is not where the code is. `skills/fankeel-verify/SKILL.md` has no mutator dispatch template (grep finds `mutat` only at lines 58 and 292). The mutator is sent from the verify brain's brief, `lib/render.js:741`. `skills/fankeel-verify/SKILL.md:290-294` is the stale sentence. The mutator's `git diff --stat` restore proof stays: `tests/agents.test.js:529` asserts `git diff --stat` in `agents/fankeel-mutator.md`, and a worktree whose file was edited is kept rather than cleaned up, so the restore still matters. The entry's "simplify the restore proof" is left out on those two grounds.

**Files:**
- Modify: `lib/render.js:741`
- Modify: `skills/fankeel-verify/SKILL.md:290-294`
- Read: `skills/registry.json` — the verify byte budget
- Read: `tests/stage-registry.test.js` — what the budget test asserts
- Test: `tests/brief.test.js`

**Interfaces:** none. The verify brief's mutator line gains one sentence; no function signature changes.

**Dispatch:** implementer, sonnet — a one-sentence wording change in a template and a skill, with the exact strings given below.

**Byte budget:** `skills/registry.json` gives verify `prompt_bytes` 2354 against `prompt_byte_budget` 2500, so 146 bytes are free. The SKILL.md edit below nets about +75 bytes. Step 5 runs `tests/stage-registry.test.js`, which holds the budget.

- [ ] **Step 1: Write the failing test.** In `tests/brief.test.js`, replace line 911 (`assert.doesNotMatch(briefFor('verify'), /isolation: "worktree"/);`) with the two lines below. The test it sits in is at line 904.

```js
  assert.match(briefFor('verify'), /send `fankeel:fankeel-mutator` on model `sonnet`: it does all three, and you read what it returns\. Send it with `isolation: "worktree"`: it edits a copy of HEAD, so mutators run beside each other; commit what is under test first\./);
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'skills', 'fankeel-verify', 'SKILL.md'), 'utf8').replace(/\s+/g, ' '), /a mutation goes to `fankeel:fankeel-mutator` with `isolation: "worktree"`, so it runs beside the others/);
```

- [ ] **Step 2: Run it and watch it fail.**

```
node --test tests/brief.test.js
```

Expected: the build/verify worktree test fails on both new assertions; everything else stays green (83 tests before this change).

- [ ] **Step 3: Change the brief.** In `lib/render.js:741`, replace the string `: it does all three, and you read what it returns.'` with the text below, so the line ends the same way the existing tests (`tests/brief.test.js:542`, `:554`, `:555`) still match their prefix:

```js
: it does all three, and you read what it returns. Send it with `isolation: "worktree"`: it edits a copy of HEAD, so mutators run beside each other; commit what is under test first.'
```

- [ ] **Step 4: Rewrite the stale sentence.** In `skills/fankeel-verify/SKILL.md`, lines 291-293 read "Red-green belongs to this session / and is already in the table above, and an adversary that mutates the tree cannot / run beside anything else. Where the method ...". Replace the words from "and an adversary" through "anything else." so the paragraph reads:

```md
It **reads the method rather than probing it.** Red-green belongs to this session
and is already in the table above; a mutation goes to `fankeel:fankeel-mutator`
with `isolation: "worktree"`, so it runs beside the others. Where the method does not say whether a check could have
failed, that is itself the finding: say so rather than guess.
```

- [ ] **Step 5: Run the tests and watch them pass.** Each as its own command.

```
node --test tests/brief.test.js
```

```
node --test tests/stage-registry.test.js
```

Expected: both `ℹ fail 0`. If `stage-registry` reports verify over 2500 bytes, shorten the Step 4 sentence rather than raising the budget.

- [ ] **Step 6: Commit.** `git add lib/render.js skills/fankeel-verify/SKILL.md tests/brief.test.js`, then commit "fix: verify's mutator runs in a worktree".

## Task 8: test-19 re-blocked until an idle machine

Source: `docs/90-agent/todo/test-19.md`. Not buildable now. `tests/bench-projects.test.js` is still there, but it is already split and fast (12 tests, `ℹ duration_ms 5598` run singly today). What the entry's last record leaves open is not code:

1. The wall-clock measurement (under 4 minutes, three green runs in a row) needs a main-directory checkout and a machine with no other sessions. Today there are 20 `node.exe` processes, and the last three measurements were taken with 39, 63 and 86 others.
2. The `tests/brief.test.js` reds (1086, 1107, 1136) came from running under `.claude/worktrees/agent-…`. In the main directory today `node --test tests/brief.test.js` prints `ℹ pass 83 ℹ fail 0`, so there is nothing to fix. The only live choice is whether `BRIEF_MAX` (`lib/render.js:840`, 9500) should subtract the path length, and that is a decision, not a build.

An implementer running in a worktree cannot produce either result, so the entry goes back to `blocked`, waiting on the idle machine, with the evidence written into it.

**Files:**
- Read: `lib/todo.js` — the stamp rule at line 287
- Modify: `docs/90-agent/todo/test-19.md`

**Interfaces:** none.

**Dispatch:** implementer, sonnet — one front-matter edit and one appended dated line, both given below.

- [ ] **Step 1: Re-block the entry.** In `docs/90-agent/todo/test-19.md`, change the front matter `state: ready` to `state: blocked`, replace the `timing:` line, and add a `stamp:` line directly under it (a blocked entry needs an ISO stamp, `lib/todo.js:287`). The front matter then carries:

```md
state: blocked
link: tests/bench-projects.test.js
group: 整套變快
timing: after: 機器上沒有其他 session 在跑 node（工作管理員 node.exe 數量為個位數），在主目錄 F:/ymlab/fankeel 重量整套三次
stamp: 2026-11-09
```

Then append one line at the end of `docs/90-agent/todo/test-19.md`:

```md
2026-11-09 重新擋住：bench-projects 仍在，單跑 5.6 秒（12 條）；tests/brief.test.js 在主目錄單跑 83 條全綠，三條紅只在 .claude/worktrees 路徑下出現，BRIEF_MAX（lib/render.js:840）要不要扣路徑長度是待決定，不是待實作；整套牆鐘 4 分鐘以下與連續三次全綠都要在無其他 session 的機器上量，今天機器上有 20 個 node 行程，上三次是 39、63、86 個。等機器閒了在主目錄跑 npm test 三次記牆鐘再結案。
```

Then run `node --test tests/todo-check.test.js` to confirm the index and the entry agree.

## Task 9: fankeel-ask names the new station line
**Files:**
- Modify: `skills/fankeel-ask/SKILL.md` — the Output block gains the `station:` line beside `html:`
- Read: `scripts/judge.js` — the `station:` line Task 1 prints

**Interfaces:**
- Consumes: Task 1's `record` stdout line `station: <url>`

**Dispatch:** implementer, sonnet — one line of text.

- [ ] **Step 1: Add the line.** In `skills/fankeel-ask/SKILL.md`, directly after the Output line beginning `html: <the page record wrote`, add:

```md
station: <the page's station url — record prints it whenever a station is served>
```

- [ ] **Step 2: Check it.** `grep -c "^station: <the page" skills/fankeel-ask/SKILL.md` prints 1.

## Task 10: Re-block the Chartroom upstream entry

The user decided on 2026-11-09 not to touch the external repo: fankeel's own `lib/chartroom` is made good first, and is pulled out into its own repository only if it proves useful. Nothing under `F:/ymlab/Latex/production/Chartroom` is touched. The entry goes back to `blocked` with the comparison written into it.

**Files:**
- Modify: `docs/90-agent/todo/chartroom-1.md`

**Interfaces:** none.

**Dispatch:** implementer, sonnet — one front-matter edit and one appended line.

- [ ] **Step 1: Re-block the entry.** In `docs/90-agent/todo/chartroom-1.md`, replace the front-matter `timing:` and `stamp:` lines with:

```text
timing: after: fankeel 這份 chartroom 用下來確認好用，要獨立拉出去時
stamp: 2026-11-09
```

- [ ] **Step 2: Append the record.** Append to the end of that file:

```text
2026-11-09 使用者決定：外部 repo 不動，先把 fankeel 這份做好，好用才獨立拉出去。盤點時比對過：lib/chartroom 是上游 77bef70 的超集，要帶回 12 個檔（10 改、新增 core/util.js 與 geometry/lanes.js），上游測試要改 12 處預期並加 test/lane-fork.test.js。
```

- [ ] **Step 3: Check.** Run `node --test tests/todo-check.test.js`.

## Coverage

| promise | task |
|---|---|
| ask 判決即時顯示在 station | Task 1, Task 9 |
| commit 重跑會重複 trailer | Task 2 |
| mergeOf 異常 started 失敗 | Task 3 |
| 手機 gate 送出列蓋選項 | Task 4 |
| migrate.js 跨機搬移專案 | Task 5（第一刀） |
| 跨機搬移手冊 | Task 6 |
| verify 變異者用 worktree | Task 7 |
| 整套：拆最長檔，再量並行數 | Task 8（改回 Blocked） |
| chartroom 改動補回上游 | Task 10（使用者決定不動外部 repo，改回 Blocked） |
