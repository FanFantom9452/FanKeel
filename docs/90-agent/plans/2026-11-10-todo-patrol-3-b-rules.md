---
status: design-intent
---

# TODO patrol 3, group B (rules) Implementation Plan

**Goal:** close or advance six TODO entries: judge-7, record-3, test-22, test-23, todo-8 and spend-6, each ending in a test that goes red-to-green or a report that names its result.
**Architecture:** every entry gets its own small module or script and its own test file. Pure logic goes in `lib/` (`lib/gatepage.js` `routeOf`, `lib/migrate-pack.js`, `lib/spend-verdict.js`, `lib/act.js` `expect`), `scripts/` only parse arguments and print. test-22 builds a sampler and then runs it through the repository's `fankeel-mutator` agent, producing a report and deleting no test.
**Tech Stack:** Node 24.21.0 on the machine, `engines.node >=22.13`; `node --test` (no framework); zero dependencies; Windows native; browser tests drive Chrome over DevTools through `scripts/render.js --act`.
**Spec:** ../records/task-20261109T165529/survey.md

The route has no design stage. The survey and each `docs/90-agent/todo/<id>.md` are the spec; "promise" below is a TODO id and its "done" condition.

## Global Constraints

Generated 2026-11-10 from `node F:/ymlab/fankeel-dist/scripts/map.js` (HEAD 4ab431358), `CONTRIBUTING.md` (this repository has no `CLAUDE.md` and no `AGENTS.md`), `package.json` and the tests.

- Indentation: `lib/` and `scripts/` use four spaces, and `'use strict';` first line; the tests in this plan use four spaces too (the judge and render-act tests do; the todo-check and migrate-plan tests use two, so edits inside those two files keep two).
- `package.json`: `"engines": { "node": ">=22.13" }`, `"version": "0.189.1"`, `"license": "MIT"`, `"private": true`; scripts `"test": "node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js"` and `"test:fast"` = the same with `--test-skip-pattern=@slow`. No `dependencies` key. `CONTRIBUTING.md:36` forbids a new dependency, a new file under `hooks/` and a new generated name.
- `CONTRIBUTING.md` Scope table: `lib/*.js` is "Pure functions, tested directly. Nothing in `lib/` reaches into `scripts/` or `hooks/`"; `scripts/*.js` are "Thin wrappers over `lib/`"; "Every exported name needs an importer, and a new file has to be staged (`git add`) before `tests/source.test.js` can see it."; a new flag on the station CLI needs a row on `docs/90-agent/reference/station.md` (this plan adds none to the station CLI).
- Tests: a test that needs a scratch directory takes it from `tests/tmp.js` (`const tmp = require('./tmp.js'); tmp('prefix-')`). A browser test is tagged `@slow` in its name and skips with `{ skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }` (`tests/render-act.test.js:75`), `findBrowser` from `lib/browser.js`.
- Browser suite: `FANKEEL_BROWSER` must be set to chrome.exe's full path and `--session` passed, or the suite fails or silently runs nothing (memory: fankeel-browser-chrome-path).
- `lib/act.js` messages: `step N: ` prefix and the kind names listed with `KINDS.join(', ')`; `tests/render-act.test.js` pins `/^step 1: names none/`, `/^step 2: names more than one of/` and the other refusals, which must stay green.
- `lib/todo.js:33`: `MIN_BODY_CHARS = 200` (an open entry's body floor) stays; only `MAX_ENTRY_CHARS = 200` (`lib/todo.js:27`) goes. `MAX_TITLE_WIDTH = 28` stays (`lib/todo.js:106`).
- `lib/zip.js`: `write(entries, when)` takes `[{ name, data }]` and refuses a name that is absolute or climbs with `..`; `read(buf)` returns `[{ name, data }]`; no ZIP64 (65534 entries, 4 GB).
- Registry entries are written only through `registry.writeSession(root, id, data)` (`lib/registry.js:302`, temp file then rename); `handoff.dirFor(root, data)` is `<root>/.fankeel/build/task-<started stamp>` (`lib/handoff.js:44`).
- `lib/gatepage.js:22-25` `within(base, file)` refuses `''`, `..`, `../x` and absolute results; the station serves `/station/page/<session>/<rel>` from the registry root (`scripts/station.js:846-849`, `pageFile(reg.root, pageOf.rel)`).
- A mutation run uses the `fankeel:fankeel-mutator` agent (file pins `model: sonnet`, `effort: low`): one mutation at `path:line`, one `node --test` command, the file restored, `git diff --stat` as proof. Run in the main checkout: `verify-7` records that `node --test` may not start in a worktree.
- Commits: `<type>: <summary>` as in `git log` (`docs:`, `chore:`, `fix:`, `feat:`), ending with the attribution line the session gives. Each land bumps the version per the repository's release rule, which the landing session applies, not these tasks.
- Plan lint (`skills/fankeel-plan`): `READ_CAP` 1500 lines per `Modify:` file, `FILE_CAP` 3 `Modify:` entries per task, a file written by three or more tasks is a finding.

## Risks

- `docs.projectRootsFor` (`lib/docs.js:286`) drops any project path that is absolute or contains `..`, so a project root outside the registry root is not how `path.relative` reaches `..` — Task 1 — it first writes the failing case through a docs bucket whose path climbs out (`../outside/judgements` in `.fankeel/docs.json`) and, if `docs.read` refuses such a bucket, pins the behaviour on `routeOf` alone and says so in the test name.
- Task 1 does not change `pageFile`: `lib/gatepage.js` already returns `null` for a route that climbs out, and the registry root is the base the station serves from, so the fix is to stop printing an address the station cannot serve, not to widen what it serves.
- The pack format is new, so the field names `Task 2` writes (`manifest.json`, `sessions/`, `build/`, `transcripts/`, `memory/`, `fankeel/`) are what Task 3 reads — Task 3 — it imports the constants from `lib/migrate-pack.js` rather than retyping them.
- The judgement says `unpack` takes "the newest ZIP for this slug", but the slug is built from the absolute project path, which differs on machine B — Task 3 — it names the drop file after the project folder's basename instead and records that in the entry.
- `claude --resume <id>` after a copied transcript is not documented by Anthropic (record-3 "未驗") — Task 3 — the criterion stays a `user` step on a second machine and is not claimed by a test.
- The station's floating gate may be hidden (`#fkp` has `hidden`) until a poll draws it — Task 7 — its first step waits for `[data-gop="0"]` with `expect` before clicking.
- The mutation sample picks the first `===` in a module; a module whose first `===` is in dead code survives for the wrong reason — Task 5 — the report lists each survivor with its line so the user can see which are real.
- Editing `skills/fankeel/SKILL.md` can break a test that pins its text — Task 9 — it runs `tests/skill-*.test.js` and `tests/docs-*.test.js` that mention the changed sentence before committing.
- spend-6's baseline week (10-13..10-19) may be gone from `~/.claude/projects` if `cleanupPeriodDays` deleted it — Task 11 — `verdict` answers `cannot be measured` for an empty range and the task says so.

## Task 1: judge-7 — a judgement page address that cannot climb out of the registry root

**Files:**
- Modify: `lib/gatepage.js` — add `routeOf(root, file)`, export it
- Modify: `scripts/judge.js` — `stationUrl` uses `routeOf` and returns `''` when the page is outside the root; `record` prints the `station:` line only for a non-empty address
- Test: `tests/judge-station-roots.test.js`

**Interfaces:**
- Consumes: `gatepage.pagePath(id, rel)` (`lib/gatepage.js:54`), `gatepage.pageFile(root, rel)`; `docs.read(projectRoot)` buckets (`lib/docs.js`)
- Produces: `routeOf(root, file) → string | null` in `lib/gatepage.js`: the posix path of `file` relative to `root`, or `null` when `file` is `root` itself, outside it, or on another drive. `scripts/judge.js` `stationUrl(root, session, configDir, htmlFile) → string` is `''` when `routeOf` is `null`.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

Done when (judge-7): the test below goes red to green, the existing judge-station and judge-page tests (equal roots) stay unchanged and green, and the full suite passes.

- [ ] **Step 1: Write the failing test.**

Write `tests/judge-station-roots.test.js`:

```js
'use strict';
// judge-7: a judgement page whose file sits outside the registry root used to
// print `station: …/station/page/<id>/../outside/…`, which the station (it
// serves from the registry root) can never serve. No address is printed then.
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

test('routeOf is the posix route inside the root and null for anything outside it', () => {
    const root = path.resolve(tmp('fankeel-route-'));
    assert.equal(gatepage.routeOf(root, path.join(root, 'docs', 'judgements', 'a.html')), 'docs/judgements/a.html');
    assert.equal(gatepage.routeOf(root, root), null);
    assert.equal(gatepage.routeOf(root, path.join(root, '..', 'outside', 'a.html')), null);
    assert.equal(gatepage.routeOf(root, path.join(root, '..', path.basename(root) + '-sibling', 'a.html')), null);
});

test('a route routeOf returns is one the station serves; one it refuses is not asked for', () => {
    const root = path.resolve(tmp('fankeel-route-'));
    const dir = path.join(root, 'docs', 'judgements');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'a.html'), '<p>x</p>');
    const rel = gatepage.routeOf(root, path.join(dir, 'a.html'));
    assert.ok(gatepage.pageFile(root, rel), 'the station serves it');
    assert.equal(gatepage.pageFile(root, '../a.html'), null, 'pageFile already refuses a route that climbs out');
    assert.equal(gatepage.routeOf(root, path.join(root, '..', 'a.html')), null);
});

test('record with a judgements bucket outside the registry root prints no station line', () => {
    const base = path.resolve(tmp('fankeel-judge-roots-'));
    const root = path.join(base, 'reg');
    const cfg = path.join(base, 'cfg');
    registry.ensureLayout(root);
    registry.writeSession(root, A, { task: 'pick', stage: 'design', route: ['survey', 'design'], active: true, claims: [],
        started: new Date().toISOString(), updated: new Date().toISOString(), configDir: cfg });
    fs.mkdirSync(path.join(root, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'docs.json'), JSON.stringify({ preset: 'none', buckets: [{ path: '../outside/judgements', role: 'report' }] }));
    fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
    fs.writeFileSync(path.join(root, 'docs', 'README.md'), '# docs\n\n## Judgements\n\n| question | record |\n|---|---|\n');
    fs.writeFileSync(path.join(root, 'brief.md'), '# Which ramp?\n\noptions: a, b\n');
    fs.writeFileSync(path.join(root, 'answer.md'), 'pick: b\nwhy: fewer stops\n');
    const out = execFileSync(process.execPath, [SCRIPT, 'record', '--session', A, '--brief', path.join(root, 'brief.md'),
        '--answer', path.join(root, 'answer.md'), '--slug', 'ramp', '--root', root], { encoding: 'utf8' });
    assert.ok(!/^station: .*\.\./m.test(out), out);
    const inside = /outside/.test(fs.readdirSync(base).join(' ')) ? 'bucket honoured' : 'bucket refused by docs.read';
    assert.ok(inside === 'bucket honoured' ? !/^station:/m.test(out) : /^station: .*\/docs\/judgements\//m.test(out), inside + '\n' + out);
});
```

- [ ] **Step 2: Run it and watch it fail.**

```
node --test tests/judge-station-roots.test.js
```

Expected: the first two tests fail with `gatepage.routeOf is not a function`.

- [ ] **Step 3: Write `routeOf`.**

In `lib/gatepage.js`, directly after `pagePath` (line 54-56), add:

```js
// The route a file is served at, relative to the root the station serves from,
// or null where the file is the root itself, outside it or on another drive:
// a route that climbs out is one `pageFile` refuses, so none is printed.
function routeOf(root, file) {
    const r = path.relative(path.resolve(root), path.resolve(file));
    if (!within(path.resolve(root), path.resolve(file))) return null;
    return r.split(path.sep).join('/');
}
```

and change the export line (`lib/gatepage.js:89`) to:

```js
module.exports = { CSP, pageFile, pagePath, parseRoute, rewriteLinks, mockupHref, routeOf };
```

- [ ] **Step 4: Use it in `scripts/judge.js`.**

In `scripts/judge.js`, replace `stationUrl` (lines 120-127) with:

```js
// The page's fixed address on the station: its origin from serve.json when a
// station is recorded, else the route alone. The route is relative to the
// registry root, the base lib/gatepage.js serves from; a page outside that
// root has no address the station can serve, so the answer is ''.
function stationUrl(root, session, configDir, htmlFile) {
    const rel = gatepage.routeOf(root, htmlFile);
    if (rel === null) return '';
    const rec = serve.readServeRecord(configDir || profile.configDirOf());
    const origin = rec && typeof rec.url === 'string' ? rec.url.replace(/\/+$/, '') : '';
    return origin + gatepage.pagePath(session, rel);
}
```

and replace the line `lines.push('station: ' + stationUrl(root, opts.session, mine.configDir, out));` (`scripts/judge.js:196`) with:

```js
        const where = stationUrl(root, opts.session, mine.configDir, out);
        if (where) lines.push('station: ' + where);
```

- [ ] **Step 5: Run it and watch it pass; run the neighbours.**

```
node --test tests/judge-station-roots.test.js tests/judge-station.test.js tests/judge-page.test.js tests/judge.test.js
```

Expected: all pass. Then `git add lib/gatepage.js scripts/judge.js tests/judge-station-roots.test.js` and commit `fix: judge page address stays inside the registry root (judge-7)`.

## Task 2: record-3 — the pack and unpack core

**Files:**
- Modify: `lib/migrate-pack.js` — new file: `collect`, `pack`, `unpack`, `synologyRoot`, `NAMES`
- Read: `lib/zip.js` — `write` and `read` shapes, not changed
- Read: `lib/bundle.js` — `filesOf(configDir, sessionId)` gives `{ rel, file }`
- Read: `lib/handoff.js` — `dirFor`
- Read: `lib/slug.js` — `projectSlug`
- Test: `tests/migrate-pack.test.js`

**Interfaces:**
- Consumes: `zip.write(entries, when)`, `zip.read(buf)`, `registry.readAll(root).entries` (`[{ sessionId, data }]`), `registry.writeSession`, `filesOf`, `dirFor`, `projectSlug`
- Produces, all from `lib/migrate-pack.js`:
  - `NAMES = { manifest: 'manifest.json', sessions: 'sessions/', build: 'build/', transcripts: 'transcripts/', memory: 'memory/', fankeel: 'fankeel/' }`
  - `ARCHIVES = ['bundles', 'imports', 'cards', 'exports']`
  - `collect(root, configDir) → { entries: [{ name, data: Buffer }], payload: number }` where `payload` is the byte total of the `build/`, `transcripts/` and `memory/` entries
  - `pack(root, configDir, now) → Buffer` (a ZIP whose first entry is `manifest.json` = `{ format: 1, project, slug, created, files: [{ name, bytes, sha256 }] }`)
  - `unpack(buf, root, configDir, now) → { sessions: number, files: number, skipped: number }`, throws `Error` naming the entry on a sha256 mismatch and writing nothing
  - `synologyRoot(root) → string | null`, the nearest ancestor (or `root`) holding `.SynologyWorkingDirectory`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

Done when (record-3, criteria 1, 7 and 8 of the entry): `unpack` returns the right counts and the sha256 of every file matches; the ZIP holds none of `remote.json`, `peers.json`, `.credentials.json`, `serve.json`, `station/`, `tmp/`, `worktrees/`; the plan's total bytes and the ZIP's `payload` are within 10%. Criteria 2 to 6 are carried by Task 3's user step; the entry is not closed.

- [ ] **Step 1: Write the failing test.**

Write `tests/migrate-pack.test.js`:

```js
'use strict';
// lib/migrate-pack.js (record-3, docs/90-agent/judgements/2026-11-08-whole-project-migrate.md §三
// and 2026-11-08-synology-blacklist-migrate.md): the ZIP a project travels in.
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const zip = require('../lib/zip.js');
const registry = require('../lib/registry.js');
const { projectSlug } = require('../lib/slug.js');
const mp = require('../lib/migrate-pack.js');
const tmp = require('./tmp.js');

const ID = '11111111-2222-3333-4444-555555555555';

function put(base, rel, text) {
    const file = path.join(base, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
}

function fixture() {
    const base = path.resolve(tmp('fankeel-migrate-pack-'));
    const root = path.join(base, 'a', 'proj');
    const cfg = path.join(base, 'a', 'cfg');
    registry.ensureLayout(root);
    registry.writeSession(root, ID, { task: 't', stage: 'build', route: ['survey', 'build'], active: true, claims: [],
        started: '2026-11-01T10:20:30.000Z', updated: '2026-11-01T11:00:00.000Z', configDir: 'C:\\Users\\Owner\\.claude',
        host: 'OLD-PC', version: '0.100.0', worktree: 'D:\\wt' });
    put(root, '.fankeel/build/task-20261101T102030/plan.md', 'plan body');
    put(root, '.fankeel/bundles/b1.jsonl.gz', 'gz');
    put(root, '.fankeel/cards/c1.json', '{}');
    put(root, '.fankeel/remote.json', 'secret');
    put(root, '.fankeel/peers.json', 'secret');
    put(root, '.fankeel/serve.json', 'secret');
    put(root, '.fankeel/station/x.js', 'x');
    put(root, '.fankeel/tmp/y', 'y');
    put(root, '.fankeel/worktrees/w/z', 'z');
    put(cfg, '.credentials.json', 'secret');
    put(cfg, 'projects/some-other-slug/' + ID + '.jsonl', '{"a":1}\n');
    put(cfg, 'projects/some-other-slug/' + ID + '/subagents/agent-1.jsonl', '{"b":2}\n');
    put(cfg, 'projects/' + projectSlug(root) + '/memory/MEMORY.md', '- note');
    return { base, root, cfg };
}

test('collect carries sessions, build, transcripts, memory and the archives, and nothing machine-bound', () => {
    const f = fixture();
    const names = mp.collect(f.root, f.cfg).entries.map((e) => e.name).sort();
    assert.deepEqual(names, [
        'build/task-20261101T102030/plan.md', 'fankeel/bundles/b1.jsonl.gz', 'fankeel/cards/c1.json', 'memory/MEMORY.md',
        'sessions/' + ID + '.json', 'transcripts/' + ID + '.jsonl', 'transcripts/' + ID + '/subagents/agent-1.jsonl',
    ]);
    const zipNames = zip.read(mp.pack(f.root, f.cfg, new Date('2026-11-09T00:00:00Z'))).map((e) => e.name);
    assert.equal(zipNames[0], 'manifest.json');
    for (const bad of ['remote.json', 'peers.json', '.credentials.json', 'serve.json', 'station/', 'tmp/', 'worktrees/']) {
        assert.ok(!zipNames.some((n) => n.includes(bad)), bad);
    }
});

test('the session entry travels without configDir, host, version or worktree', () => {
    const f = fixture();
    const e = mp.collect(f.root, f.cfg).entries.find((x) => x.name === 'sessions/' + ID + '.json');
    const data = JSON.parse(e.data.toString('utf8'));
    for (const k of ['configDir', 'host', 'version', 'worktree']) assert.ok(!(k in data), k);
    assert.equal(data.task, 't');
});

test('unpack on another machine: counts, sha256, inactive entries, transcripts under the new slug', () => {
    const a = fixture();
    const buf = mp.pack(a.root, a.cfg, new Date('2026-11-09T00:00:00Z'));
    const manifest = JSON.parse(zip.read(buf).find((e) => e.name === 'manifest.json').data.toString('utf8'));
    for (const row of manifest.files) {
        const data = zip.read(buf).find((e) => e.name === row.name).data;
        assert.equal(crypto.createHash('sha256').update(data).digest('hex'), row.sha256, row.name);
    }
    const base = path.resolve(tmp('fankeel-migrate-b-'));
    const root = path.join(base, 'elsewhere', 'proj');
    const cfg = path.join(base, 'cfgB');
    fs.mkdirSync(root, { recursive: true });
    const r = mp.unpack(buf, root, cfg, new Date('2026-11-09T01:00:00Z'));
    assert.deepEqual(r, { sessions: 1, files: manifest.files.length, skipped: 0 });
    const moved = registry.readSession(root, ID);
    assert.equal(moved.active, false);
    assert.equal(moved.ended.reason, 'migrated');
    assert.equal(moved.configDir, cfg);
    assert.equal(fs.readFileSync(path.join(cfg, 'projects', projectSlug(root), ID + '.jsonl'), 'utf8'), '{"a":1}\n');
    assert.equal(fs.readFileSync(path.join(cfg, 'projects', projectSlug(root), 'memory', 'MEMORY.md'), 'utf8'), '- note');
    assert.equal(fs.readFileSync(path.join(root, '.fankeel', 'build', 'task-20261101T102030', 'plan.md'), 'utf8'), 'plan body');
    assert.equal(fs.readFileSync(path.join(root, '.fankeel', 'bundles', 'b1.jsonl.gz'), 'utf8'), 'gz');
    assert.equal(mp.unpack(buf, root, cfg, new Date('2026-11-09T02:00:00Z')).skipped, manifest.files.length, 'a second unpack skips what is there');
});

test('a damaged entry stops unpack before anything is written', () => {
    const a = fixture();
    const entries = zip.read(mp.pack(a.root, a.cfg, new Date('2026-11-09T00:00:00Z')));
    const i = entries.findIndex((e) => e.name === 'memory/MEMORY.md');
    entries[i] = { name: entries[i].name, data: Buffer.from('tampered') };
    const root = path.resolve(tmp('fankeel-migrate-bad-'));
    assert.throws(() => mp.unpack(zip.write(entries), root, path.join(root, 'cfg'), new Date()), /memory\/MEMORY\.md.*sha256/);
    assert.equal(fs.existsSync(path.join(root, '.fankeel')), false);
});

test('criterion 8: the ZIP payload is within 10% of what plan counts', () => {
    const f = fixture();
    const { spawnSync } = require('node:child_process');
    const out = spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'migrate.js'), 'plan', '--root', f.root, '--config-dir', f.cfg], { encoding: 'utf8' });
    const planned = Number(/^total \d+ files (\d+) bytes$/m.exec(out.stdout)[1]);
    const { payload } = mp.collect(f.root, f.cfg);
    assert.ok(Math.abs(payload - planned) / planned < 0.1, planned + ' vs ' + payload);
});

test('synologyRoot finds the nearest ancestor holding .SynologyWorkingDirectory', () => {
    const base = path.resolve(tmp('fankeel-syn-'));
    fs.mkdirSync(path.join(base, 'sync', 'a', 'proj'), { recursive: true });
    assert.equal(mp.synologyRoot(path.join(base, 'sync', 'a', 'proj')), null);
    fs.writeFileSync(path.join(base, 'sync', '.SynologyWorkingDirectory'), '');
    assert.equal(mp.synologyRoot(path.join(base, 'sync', 'a', 'proj')), path.join(base, 'sync'));
});
```

- [ ] **Step 2: Run it and watch it fail.**

```
node --test tests/migrate-pack.test.js
```

Expected: `Cannot find module '../lib/migrate-pack.js'`.

- [ ] **Step 3: Write the module.**

Write `lib/migrate-pack.js`:

```js
'use strict';
// record-3: the ZIP a project travels in between machines
// (docs/90-agent/judgements/2026-11-08-whole-project-migrate.md §三 and
// 2026-11-08-synology-blacklist-migrate.md). Layout:
//   manifest.json                 { format, project, slug, created, files: [{ name, bytes, sha256 }] }
//   sessions/<id>.json            the registry entry, without what binds it to a machine
//   build/<task-dir>/<rel>        that entry's .fankeel/build directory
//   transcripts/<rel>             <id>.jsonl and <id>/subagents/*.jsonl, whatever slug they sat under
//   memory/<rel>                  the project's memory directory
//   fankeel/<dir>/<rel>           .fankeel/{bundles,imports,cards,exports}
// Nothing else is ever listed, so remote.json, peers.json, .credentials.json,
// serve.json, station/, tmp/ and worktrees/ cannot travel.
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const zip = require('./zip.js');
const registry = require('./registry.js');
const { dirFor } = require('./handoff.js');
const { filesOf } = require('./bundle.js');
const { projectSlug } = require('./slug.js');

const NAMES = { manifest: 'manifest.json', sessions: 'sessions/', build: 'build/', transcripts: 'transcripts/', memory: 'memory/', fankeel: 'fankeel/' };
const ARCHIVES = ['bundles', 'imports', 'cards', 'exports'];
const DROP = ['configDir', 'host', 'version', 'worktree', 'checkout'];

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

// Every file under `dir` as a posix path relative to it; a missing directory is none.
function walk(dir) {
    const out = [];
    (function go(at, rel) {
        let names;
        try {
            names = fs.readdirSync(at, { withFileTypes: true });
        } catch (e) {
            if (e.code === 'ENOENT') return;
            throw e;
        }
        for (const n of names) {
            if (n.isDirectory()) go(path.join(at, n.name), rel + n.name + '/');
            else if (n.isFile()) out.push(rel + n.name);
        }
    })(dir, '');
    return out;
}

function collect(root, configDir) {
    const found = new Map();
    let payload = 0;
    const add = (name, data, counted) => {
        if (found.has(name)) return;
        found.set(name, { name, data });
        if (counted) payload += data.length;
    };
    for (const { sessionId, data } of registry.readAll(root).entries) {
        const kept = Object.assign({}, data);
        for (const k of DROP) delete kept[k];
        add(NAMES.sessions + sessionId + '.json', Buffer.from(JSON.stringify(kept, null, 2) + '\n'), false);
        const dir = dirFor(root, data);
        if (dir) for (const rel of walk(dir)) add(NAMES.build + path.basename(dir) + '/' + rel, fs.readFileSync(path.join(dir, rel)), true);
        const ids = Array.isArray(data.sessions) && data.sessions.length ? data.sessions : [sessionId];
        for (const id of ids) for (const f of filesOf(configDir, id)) add(NAMES.transcripts + f.rel, fs.readFileSync(f.file), true);
    }
    const memory = path.join(configDir, 'projects', projectSlug(root), 'memory');
    for (const rel of walk(memory)) add(NAMES.memory + rel, fs.readFileSync(path.join(memory, rel)), true);
    for (const dir of ARCHIVES) {
        const at = path.join(root, '.fankeel', dir);
        for (const rel of walk(at)) add(NAMES.fankeel + dir + '/' + rel, fs.readFileSync(path.join(at, rel)), false);
    }
    return { entries: [...found.values()], payload };
}

function pack(root, configDir, now) {
    const when = now || new Date();
    const { entries } = collect(root, configDir);
    const manifest = {
        format: 1,
        project: path.basename(path.resolve(root)),
        slug: projectSlug(root),
        created: when.toISOString(),
        files: entries.map((e) => ({ name: e.name, bytes: e.data.length, sha256: sha256(e.data) })),
    };
    return zip.write([{ name: NAMES.manifest, data: Buffer.from(JSON.stringify(manifest, null, 2) + '\n') }, ...entries], when);
}

// Where one ZIP entry lands on this machine, or null for a name that is not ours.
function target(name, root, configDir) {
    const slugDir = path.join(configDir, 'projects', projectSlug(root));
    if (name.startsWith(NAMES.build)) return path.join(root, '.fankeel', 'build', name.slice(NAMES.build.length));
    if (name.startsWith(NAMES.transcripts)) return path.join(slugDir, name.slice(NAMES.transcripts.length));
    if (name.startsWith(NAMES.memory)) return path.join(slugDir, 'memory', name.slice(NAMES.memory.length));
    if (name.startsWith(NAMES.fankeel)) return path.join(root, '.fankeel', name.slice(NAMES.fankeel.length));
    return null;
}

function unpack(buf, root, configDir, now) {
    const entries = zip.read(buf);
    const head = entries.find((e) => e.name === NAMES.manifest);
    if (!head) throw new Error('no manifest.json: this is not a migrate ZIP');
    const manifest = JSON.parse(head.data.toString('utf8'));
    const byName = new Map(entries.map((e) => [e.name, e]));
    for (const row of manifest.files) {
        const e = byName.get(row.name);
        if (!e) throw new Error(row.name + ' is in the manifest and not in the ZIP');
        if (sha256(e.data) !== row.sha256) throw new Error(row.name + ' does not match its sha256 in the manifest');
    }
    let sessions = 0;
    let files = 0;
    let skipped = 0;
    for (const row of manifest.files) {
        const data = byName.get(row.name).data;
        if (row.name.startsWith(NAMES.sessions)) {
            const id = path.basename(row.name, '.json');
            if (registry.readSession(root, id)) { skipped += 1; continue; }
            const entry = JSON.parse(data.toString('utf8'));
            entry.configDir = configDir;
            entry.active = false;
            entry.ended = { reason: 'migrated', at: (now || new Date()).toISOString() };
            registry.writeSession(root, id, entry);
            sessions += 1;
            files += 1;
            continue;
        }
        const to = target(row.name, root, configDir);
        if (!to) continue;
        if (fs.existsSync(to)) { skipped += 1; continue; }
        fs.mkdirSync(path.dirname(to), { recursive: true });
        fs.writeFileSync(to, data);
        files += 1;
    }
    return { sessions, files, skipped };
}

// The nearest directory at or above `root` that Synology Drive Client syncs.
function synologyRoot(root) {
    let at = path.resolve(root);
    for (;;) {
        if (fs.existsSync(path.join(at, '.SynologyWorkingDirectory'))) return at;
        const up = path.dirname(at);
        if (up === at) return null;
        at = up;
    }
}

module.exports = { NAMES, ARCHIVES, collect, pack, unpack, synologyRoot };
```

- [ ] **Step 4: Run it and watch it pass.**

```
node --test tests/migrate-pack.test.js tests/migrate-plan.test.js tests/source.test.js
```

Expected: all pass (`source.test.js` needs the new files staged: `git add lib/migrate-pack.js tests/migrate-pack.test.js` first). If the second `unpack` assertion counts the session entry differently, set the expectation from `manifest.files.length`, which is what the code returns.

- [ ] **Step 5: Commit.** `feat: migrate pack and unpack core (record-3)`.

## Task 3: record-3 — `migrate.js pack`, `unpack` and the Synology preflight

**Files:**
- Modify: `scripts/migrate.js` — `pack --to`, `unpack --from`, the plan warning for live-synced `.fankeel`
- Modify: `docs/90-agent/todo/record-3.md` — Step 5 appends one dated paragraph
- Test: `tests/migrate-cli.test.js`

**Interfaces:**
- Consumes: `pack(root, configDir, now) → Buffer`, `unpack(buf, root, configDir, now) → { sessions, files, skipped }`, `synologyRoot(root) → string | null`
- Produces: commands, none called from code:
  - `node scripts/migrate.js pack --root <r> [--config-dir <c>] [--to <dir>]` prints `packed: <file>` then `files <n> bytes <b>`; the file is `migrate-<basename>-<yyyymmddThhmmss>-<hostname>.zip`, written as `.zip.tmp` and renamed. Without `--to` the directory is `<synology root>/_fankeel-migrate/<basename>/`; with neither, exit 2 and `pack needs --to <dir>: no .SynologyWorkingDirectory above <root>`.
  - `node scripts/migrate.js unpack --root <r> [--config-dir <c>] --from <zip|dir>` prints `unpacked: <sessions> sessions <files> files <skipped> skipped`; a directory means the newest `migrate-<basename>-*.zip` in it.
  - `plan` adds `warn: .fankeel is being synced live by Synology Drive: add ".fankeel" to [Directory] black_name` when a Synology root exists and no `blacklist.filter` under `%LOCALAPPDATA%\SynologyDrive\data\session\*\conf\` lists it.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

Done when (record-3, criteria 1, 7, 9 and the plan warning of the Synology revision): the test below passes; the commands exist. Criteria 2 to 5 and 6 need a second machine: Step 5 is left to the user and the entry stays open.

- [ ] **Step 1: Write the failing test.**

Write `tests/migrate-cli.test.js`:

```js
'use strict';
// scripts/migrate.js pack / unpack and the plan's Synology warning.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const zip = require('../lib/zip.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'migrate.js');
const ID = '11111111-2222-3333-4444-555555555555';
const run = (args, env) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8', env: Object.assign({}, process.env, env) });

function project(base, name) {
    const root = path.join(base, name);
    registry.ensureLayout(root);
    registry.writeSession(root, ID, { task: 't', stage: 'build', route: ['survey', 'build'], active: true, claims: [],
        started: '2026-11-01T10:20:30.000Z', updated: '2026-11-01T11:00:00.000Z', configDir: 'C:\\old' });
    fs.mkdirSync(path.join(root, '.fankeel', 'build', 'task-20261101T102030'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'build', 'task-20261101T102030', 'plan.md'), 'plan');
    return root;
}

test('pack without --to and without a synced ancestor refuses', () => {
    const base = path.resolve(tmp('fankeel-mig-cli-'));
    const root = project(base, 'proj');
    const r = run(['pack', '--root', root, '--config-dir', path.join(base, 'cfg')]);
    assert.equal(r.status, 2);
    assert.match(r.stderr, /pack needs --to <dir>: no \.SynologyWorkingDirectory above /);
});

test('pack under a synced folder lands in _fankeel-migrate/<name>/, atomically, and unpack reads it back', () => {
    const base = path.resolve(tmp('fankeel-mig-cli-'));
    fs.writeFileSync(path.join(base, '.SynologyWorkingDirectory'), '');
    const root = project(base, 'proj');
    const cfg = path.join(base, 'cfg');
    const out = run(['pack', '--root', root, '--config-dir', cfg]);
    assert.equal(out.status, 0, out.stderr);
    const drop = path.join(base, '_fankeel-migrate', 'proj');
    const names = fs.readdirSync(drop);
    assert.equal(names.length, 1);
    assert.match(names[0], /^migrate-proj-\d{8}T\d{6}-.+\.zip$/);
    assert.match(out.stdout, /^packed: /m);
    assert.ok(zip.read(fs.readFileSync(path.join(drop, names[0]))).some((e) => e.name === 'sessions/' + ID + '.json'));

    const base2 = path.resolve(tmp('fankeel-mig-cli-b-'));
    const root2 = path.join(base2, 'proj');
    fs.mkdirSync(root2, { recursive: true });
    const un = run(['unpack', '--root', root2, '--config-dir', path.join(base2, 'cfg'), '--from', drop]);
    assert.equal(un.status, 0, un.stderr);
    assert.match(un.stdout, /^unpacked: 1 sessions 2 files 0 skipped$/m);
    assert.equal(registry.readSession(root2, ID).ended.reason, 'migrated');
});

test('unpack of a ZIP with a changed byte exits 1 and writes nothing', () => {
    const base = path.resolve(tmp('fankeel-mig-cli-'));
    const root = project(base, 'proj');
    const to = path.join(base, 'drop');
    assert.equal(run(['pack', '--root', root, '--config-dir', path.join(base, 'cfg'), '--to', to]).status, 0);
    const file = path.join(to, fs.readdirSync(to)[0]);
    const entries = zip.read(fs.readFileSync(file)).map((e) => (e.name === 'build/task-20261101T102030/plan.md' ? { name: e.name, data: Buffer.from('changed') } : e));
    fs.writeFileSync(file, zip.write(entries));
    const root2 = path.join(base, 'elsewhere');
    fs.mkdirSync(root2);
    const un = run(['unpack', '--root', root2, '--config-dir', path.join(base, 'cfg2'), '--from', file]);
    assert.equal(un.status, 1);
    assert.match(un.stderr, /plan\.md does not match its sha256/);
    assert.equal(fs.existsSync(path.join(root2, '.fankeel')), false);
});

test('plan warns when Synology syncs .fankeel live, and stays quiet once the blacklist names it', () => {
    const base = path.resolve(tmp('fankeel-mig-cli-'));
    fs.writeFileSync(path.join(base, '.SynologyWorkingDirectory'), '');
    const root = project(base, 'proj');
    const local = path.join(base, 'local');
    const filter = path.join(local, 'SynologyDrive', 'data', 'session', '1', 'conf', 'blacklist.filter');
    fs.mkdirSync(path.dirname(filter), { recursive: true });
    fs.writeFileSync(filter, '[Common]\nblack_ext = "tmp"\n[Directory]\nblack_name = ""\n');
    const env = { LOCALAPPDATA: local };
    const args = ['plan', '--root', root, '--config-dir', path.join(base, 'cfg')];
    assert.match(run(args, env).stdout, /^warn: \.fankeel is being synced live by Synology Drive/m);
    fs.writeFileSync(filter, '[Common]\nblack_ext = "tmp"\n[Directory]\nblack_name = ".git,.fankeel"\n');
    assert.doesNotMatch(run(args, env).stdout, /^warn:/m);
});
```

- [ ] **Step 2: Run it and watch it fail.**

```
node --test tests/migrate-cli.test.js
```

Expected: `pack` and `unpack` are refused with the usage line, so the first test fails on its message.

- [ ] **Step 3: Wire the commands.**

In `scripts/migrate.js`, after the `projectSlug` require (line 18), add:

```js
const os = require('node:os');
const mp = require('../lib/migrate-pack.js');
```

In `scripts/migrate.js`, replace `const USAGE = ...` with:

```js
const USAGE = 'usage: migrate.js plan|pack|unpack --root <r> [--config-dir <c>] [--to <dir>] [--from <zip|dir>]';
```

In `scripts/migrate.js`, before `function main`, add:

```js
// The warning the Synology revision asks `plan` for: a synced folder whose
// blacklist does not name `.fankeel` is uploading it file by file.
function syncWarning(root) {
    if (!mp.synologyRoot(root)) return null;
    const local = process.env.LOCALAPPDATA;
    if (!local) return null;
    const sessions = path.join(local, 'SynologyDrive', 'data', 'session');
    let names = [];
    try { names = fs.readdirSync(sessions); } catch (e) { return null; }
    const filters = names.map((n) => path.join(sessions, n, 'conf', 'blacklist.filter')).filter((f) => fs.existsSync(f));
    const blocks = filters.map((f) => {
        const m = /\[Directory\][^[]*?black_name\s*=\s*"([^"]*)"/.exec(fs.readFileSync(f, 'utf8'));
        return m ? m[1].split(',').map((s) => s.trim()) : [];
    });
    if (blocks.length && blocks.every((b) => b.includes('.fankeel'))) return null;
    return 'warn: .fankeel is being synced live by Synology Drive: add ".fankeel" to [Directory] black_name';
}

const stamp = (d) => d.toISOString().replace(/[-:]/g, '').slice(0, 15);

function doPack(root, configDir, to) {
    let dir = to ? path.resolve(to) : null;
    if (!dir) {
        const syn = mp.synologyRoot(root);
        if (!syn) return fail('pack needs --to <dir>: no .SynologyWorkingDirectory above ' + root);
        dir = path.join(syn, '_fankeel-migrate', path.basename(root));
    }
    const now = new Date();
    const buf = mp.pack(root, configDir, now);
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, 'migrate-' + path.basename(root) + '-' + stamp(now) + '-' + os.hostname() + '.zip');
    fs.writeFileSync(file + '.tmp', buf);
    fs.renameSync(file + '.tmp', file);
    console.log('packed: ' + file);
    console.log('files ' + require('../lib/zip.js').read(buf).length + ' bytes ' + buf.length);
    return 0;
}

function doUnpack(root, configDir, from) {
    if (!from) return fail('unpack needs --from <zip|dir>');
    let file = path.resolve(from);
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
        const prefix = 'migrate-' + path.basename(root) + '-';
        const zips = fs.readdirSync(file).filter((n) => n.startsWith(prefix) && n.endsWith('.zip')).sort();
        if (!zips.length) return fail('no ' + prefix + '*.zip in ' + file);
        file = path.join(file, zips[zips.length - 1]);
    }
    let r;
    try {
        r = mp.unpack(fs.readFileSync(file), root, configDir, new Date());
    } catch (err) {
        console.error(err.message);
        return 1;
    }
    console.log('unpacked: ' + r.sessions + ' sessions ' + r.files + ' files ' + r.skipped + ' skipped');
    return 0;
}
```

In `scripts/migrate.js`, replace the body of `main` after `parseArgs` (from `const { values, positionals } = parsed;` to the final `return 0;`) with:

```js
    const { values, positionals } = parsed;
    const verb = positionals[0];
    if (!['plan', 'pack', 'unpack'].includes(verb) || !values.root) return fail(USAGE);
    const root = path.resolve(values.root);
    const configDir = values['config-dir'] ? path.resolve(values['config-dir']) : liveConfigDir();
    if (verb === 'pack') return doPack(root, configDir, values.to);
    if (verb === 'unpack') return doUnpack(root, configDir, values.from);
    const lines = plan(root, configDir);
    const warning = syncWarning(root);
    if (warning) lines.splice(lines.length - 1, 0, warning);
    console.log(lines.join('\n'));
    return 0;
```

Also in `scripts/migrate.js`, widen the options in `parseArgs` to `options: { root: { type: 'string' }, 'config-dir': { type: 'string' }, to: { type: 'string' }, from: { type: 'string' } }`.

- [ ] **Step 4: Run it and watch it pass.**

```
node --test tests/migrate-cli.test.js tests/migrate-plan.test.js tests/migrate-pack.test.js
```

Expected: pass. Update the usage line at the top of `scripts/migrate.js` (line 2) to list `pack` and `unpack`. Commit `feat: migrate.js pack and unpack with the Synology drop folder (record-3)`.

- [ ] **Step 5: Hand the second-machine check to the user.** Append to `docs/90-agent/todo/record-3.md` (via `Edit`) one paragraph dated 2026-11-10: pack and unpack are built and pass `tests/migrate-pack.test.js` and `tests/migrate-cli.test.js` (criteria 1, 7, 8, 9 in part); criteria 2 to 6 and 10 need machine B and stay open; the drop file is named after the project folder's basename because the slug differs on B. The state stays `ready`. Then commit `docs: record-3 pack and unpack built, machine-B checks open`.

## Task 4: test-22 — the sampler and the report formatter

**Files:**
- Modify: `scripts/mutation-sample.js` — new file: `pick`, `mutationFor`, `summarise`, `format`, and the `pick` / `report` commands
- Read: `lib/suite.js` — how the suite is run (`testCommand`, `parseTap`), not changed
- Test: `tests/mutation-sample.test.js`

**Interfaces:**
- Consumes: the files under `tests/*.test.js`, the module each requires first from `../lib/` or `../scripts/`
- Produces, from `scripts/mutation-sample.js`:
  - `pick(testsDir, n, seed) → [{ test, target, line, from, to, kind: 'code' | 'text-pin', command }]`, deterministic for a seed; `command` is `node --test <test>`
  - `summarise(results) → { total, killed, survived, rate }` over `results: [{ test, target, line, killed: boolean, kind }]`
  - `format(picks, results) → string`, the markdown report body
  - `node scripts/mutation-sample.js pick [--n 30] [--seed 20261110]` prints the picks as JSON; `node scripts/mutation-sample.js report <results.json>` prints `format(...)`.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

Done when (test-22, first half): the sampler returns 30 distinct picks that each point at a real file and line, and `format` states the kill rate and lists every survivor.

- [ ] **Step 1: Write the failing test.**

Write `tests/mutation-sample.test.js`:

```js
'use strict';
// test-22: a deterministic sample of test files, one mutation each, and the
// report of how many of those mutations a test noticed.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ms = require('../scripts/mutation-sample.js');
const tmp = require('./tmp.js');

function tree() {
    const base = path.resolve(tmp('fankeel-mutsample-'));
    fs.mkdirSync(path.join(base, 'lib'));
    fs.mkdirSync(path.join(base, 'tests'));
    fs.mkdirSync(path.join(base, 'skills'));
    fs.writeFileSync(path.join(base, 'skills', 'S.md'), '# S\n\nthe rule is x\n');
    for (let i = 0; i < 12; i++) {
        fs.writeFileSync(path.join(base, 'lib', 'm' + i + '.js'), "'use strict';\nfunction f(a) {\n    return a === 1;\n}\nmodule.exports = { f };\n");
        fs.writeFileSync(path.join(base, 'tests', 'm' + i + '.test.js'), "const m = require('../lib/m" + i + ".js');\n");
    }
    fs.writeFileSync(path.join(base, 'tests', 'pin.test.js'), "const t = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'skills', 'S.md'), 'utf8');\n");
    fs.writeFileSync(path.join(base, 'tests', 'nothing.test.js'), "// requires nothing of ours\n");
    return base;
}

test('pick is deterministic for a seed, distinct, and skips a test with no target', () => {
    const base = tree();
    const a = ms.pick(path.join(base, 'tests'), 8, 7);
    assert.deepEqual(a, ms.pick(path.join(base, 'tests'), 8, 7));
    assert.equal(new Set(a.map((p) => p.test)).size, 8);
    assert.ok(!a.some((p) => p.test.endsWith('nothing.test.js')));
    assert.notDeepEqual(a.map((p) => p.test), ms.pick(path.join(base, 'tests'), 8, 8).map((p) => p.test));
});

test('a code pick flips the first === and a text pin deletes the first body line of the md', () => {
    const base = tree();
    const all = ms.pick(path.join(base, 'tests'), 13, 1);
    const code = all.find((p) => p.kind === 'code');
    assert.equal(code.from.trim(), 'return a === 1;');
    assert.equal(code.to.trim(), 'return a !== 1;');
    assert.equal(code.line, 3);
    assert.equal(code.command, 'node --test ' + code.test);
    const pin = all.find((p) => p.test.endsWith('pin.test.js'));
    assert.equal(pin.kind, 'text-pin');
    assert.equal(pin.from, 'the rule is x');
    assert.equal(pin.to, '');
    assert.equal(pin.line, 3);
});

test('asking for more than there are returns all of them', () => {
    const base = tree();
    assert.equal(ms.pick(path.join(base, 'tests'), 99, 1).length, 13);
});

test('summarise counts killed and survived; format names the rate and lists every survivor', () => {
    const results = [
        { test: 'tests/a.test.js', target: 'lib/a.js', line: 3, killed: true, kind: 'code' },
        { test: 'tests/b.test.js', target: 'lib/b.js', line: 9, killed: false, kind: 'code' },
        { test: 'tests/c.test.js', target: 'skills/C.md', line: 4, killed: false, kind: 'text-pin' },
        { test: 'tests/d.test.js', target: 'lib/d.js', line: 2, killed: true, kind: 'code' },
    ];
    assert.deepEqual(ms.summarise(results), { total: 4, killed: 2, survived: 2, rate: 0.5 });
    const text = ms.format([], results);
    assert.match(text, /kill rate: 2 of 4 \(50%\)/);
    assert.match(text, /survived: tests\/b\.test\.js — lib\/b\.js:9 \(code\)/);
    assert.match(text, /survived: tests\/c\.test\.js — skills\/C\.md:4 \(text-pin\)/);
    assert.doesNotMatch(text, /survived: tests\/a\.test\.js/);
    assert.match(text, /No test was deleted/);
});
```

- [ ] **Step 2: Run it and watch it fail.**

```
node --test tests/mutation-sample.test.js
```

Expected: `Cannot find module '../scripts/mutation-sample.js'`.

- [ ] **Step 3: Write the script.**

Write `scripts/mutation-sample.js`:

```js
#!/usr/bin/env node
'use strict';
// test-22: a deterministic sample of test files, one mutation each.
//   node scripts/mutation-sample.js pick [--n 30] [--seed 20261110]   -> JSON picks
//   node scripts/mutation-sample.js report <results.json>             -> markdown
// The mutations are applied by the fankeel-mutator agent, one pick at a time;
// this file only chooses them and writes the numbers down. It changes no file.
const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');

// mulberry32: a seed in, the same stream out.
function rng(seed) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const rel = (base, file) => path.relative(base, file).split(path.sep).join('/');

// The first module of ours a test requires, or a markdown file it reads.
function targetOf(testsDir, file) {
    const text = fs.readFileSync(file, 'utf8');
    const md = /['"]([\w./-]+\.md)['"]/.exec(text) || /join\([^)]*?['"](skills|docs|agents)['"][^)]*?['"]([\w./-]+\.md)['"]/.exec(text);
    const req = /require\(\s*['"]\.\.\/((?:lib|scripts)\/[\w./-]+\.js)['"]\s*\)/.exec(text);
    const root = path.dirname(testsDir);
    if (req && fs.existsSync(path.join(root, req[1]))) return { file: path.join(root, req[1]), kind: 'code' };
    const mdPath = /readFileSync\(\s*path\.join\(__dirname,\s*'\.\.',\s*((?:'[^']+',?\s*)+)\)/.exec(text);
    if (mdPath) {
        const parts = [...mdPath[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
        const full = path.join(root, ...parts);
        if (full.endsWith('.md') && fs.existsSync(full)) return { file: full, kind: 'text-pin' };
    }
    void md;
    return null;
}

// The one change for a target: `===` to `!==` on the first line holding one,
// or the first body line of a markdown file deleted.
function mutationFor(target) {
    const lines = fs.readFileSync(target.file, 'utf8').split(/\r?\n/);
    if (target.kind === 'code') {
        const i = lines.findIndex((l) => /===/.test(l) && !/^\s*\/\//.test(l));
        if (i < 0) return null;
        return { line: i + 1, from: lines[i], to: lines[i].replace('===', '!==') };
    }
    const i = lines.findIndex((l, k) => k > 0 && l.trim() && !/^(#|---|\||>|-\s*$)/.test(l));
    if (i < 0) return null;
    return { line: i + 1, from: lines[i], to: '' };
}

function pick(testsDir, n, seed) {
    const dir = path.resolve(testsDir);
    const root = path.dirname(dir);
    const files = fs.readdirSync(dir).filter((f) => f.endsWith('.test.js')).sort();
    const next = rng(seed);
    const order = files.map((f) => ({ f, k: next() })).sort((a, b) => a.k - b.k).map((x) => x.f);
    const out = [];
    for (const f of order) {
        if (out.length >= n) break;
        const test = path.join(dir, f);
        const target = targetOf(dir, test);
        const m = target && mutationFor(target);
        if (!m) continue;
        out.push({ test: rel(root, test), target: rel(root, target.file), line: m.line, from: m.from, to: m.to, kind: target.kind, command: 'node --test ' + rel(root, test) });
    }
    return out;
}

function summarise(results) {
    const killed = results.filter((r) => r.killed).length;
    return { total: results.length, killed, survived: results.length - killed, rate: results.length ? killed / results.length : 0 };
}

function format(picks, results) {
    const s = summarise(results);
    const lines = [
        '# Mutation sample of the test suite',
        '',
        'kill rate: ' + s.killed + ' of ' + s.total + ' (' + Math.round(s.rate * 100) + '%)',
        '',
        '| test | mutated | kind | result |',
        '|---|---|---|---|',
    ];
    for (const r of results) lines.push('| ' + r.test + ' | ' + r.target + ':' + r.line + ' | ' + r.kind + ' | ' + (r.killed ? 'killed' : 'survived') + ' |');
    lines.push('');
    for (const r of results) if (!r.killed) lines.push('survived: ' + r.test + ' — ' + r.target + ':' + r.line + ' (' + r.kind + ')');
    lines.push('', 'text-pin means the test reads a skill or doc and pins its wording; whether such a test stays, becomes a behaviour test or goes is the user\'s call. No test was deleted by this sample. Picks listed: ' + picks.length + '.');
    return lines.join('\n');
}

function main(argv) {
    const { values, positionals } = parseArgs({ args: argv, allowPositionals: true, options: { n: { type: 'string' }, seed: { type: 'string' } } });
    const root = path.join(__dirname, '..');
    if (positionals[0] === 'pick') {
        const n = Number(values.n || 30);
        const seed = Number(values.seed || 20261110);
        process.stdout.write(JSON.stringify(pick(path.join(root, 'tests'), n, seed), null, 2) + '\n');
        return 0;
    }
    if (positionals[0] === 'report' && positionals[1]) {
        const results = JSON.parse(fs.readFileSync(path.resolve(positionals[1]), 'utf8'));
        process.stdout.write(format(results, results) + '\n');
        return 0;
    }
    process.stderr.write('usage: mutation-sample.js pick [--n 30] [--seed 20261110] | report <results.json>\n');
    return 2;
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));

module.exports = { pick, summarise, format, mutationFor };
```

In `format(results, results)` the first argument is only counted; keep it so the signature matches the test.

- [ ] **Step 4: Run it and watch it pass.**

```
node --test tests/mutation-sample.test.js
node scripts/mutation-sample.js pick --n 30 | node -e "const p=JSON.parse(require('fs').readFileSync(0,'utf8'));console.log(p.length, p.filter(x=>x.kind==='text-pin').length)"
```

Expected: tests pass; the second command prints `30` and a text-pin count. If fewer than 30 come back, raise the shuffle depth (the loop already walks every file), and report the number it did find. Commit `feat: sampler for the test-22 mutation sample`.

## Task 5: test-22 — run the 30 mutations and file the report

**Files:**
- Modify: `docs/90-agent/reports/2026-11-10-test-mutation-sample.md` — new file: the numbers, the 30 rows, the survivors, the three-way classification of text-pin tests
- Modify: `docs/90-agent/todo/test-22.md` — one dated paragraph pointing at the report
- Read: `agents/fankeel-mutator.md` — what the agent returns

**Interfaces:**
- Consumes: `pick(testsDir, 30, 20261110)` and `format(picks, results)` from Task 4
- Produces: `docs/90-agent/reports/2026-11-10-test-mutation-sample.md`, the file the user reads to decide which tests go

**Dispatch:** in-session — the session has to send 30 `fankeel:fankeel-mutator` agents (one mutation each, the agent file pins `sonnet`), read their four-line returns and classify the survivors by reading the tests; the numbers and the judgement meet in one place, and a dispatched implementer would have none of the agents to send.

Done when (test-22): the report holds the kill rate, one row per mutation, every surviving mutation, and each text-pin test classified as kept on purpose, replaceable by a behaviour test, or deletable; no test file was deleted or changed (`git status` shows only the two paths above).

- [ ] **Step 1: Take the picks.** In the main checkout, not a worktree:

```
node scripts/mutation-sample.js pick --n 30 --seed 20261110 > .fankeel/tmp/mutation-picks.json
git status --short
```

Expected: the second command lists no change under `tests/`, `lib/` or `scripts/` apart from files the user already had modified.

- [ ] **Step 2: Send the mutators.** One response, up to 30 `fankeel:fankeel-mutator` calls (batches of 10 are fine); each prompt holds one pick: its `target`, `line`, `from`, `to`, and the `command`. A mutator refuses a second mutation, so one pick per agent. Each returns `before:`, `mutated:`, a `git diff --stat` proving the restore. A pick is `killed` when `mutated:` shows `fail` greater than `before:`.

- [ ] **Step 3: Verify the restore.** After the last agent returns, run `git status --short` and `git diff --stat`; any file under `lib/`, `scripts/`, `skills/`, `docs/` or `agents/` that differs from before Step 2 is restored with `git checkout -- <path>` only after reading what differs, and noted in the report.

- [ ] **Step 4: Write the results file and the report.** Save the agents' verdicts as `.fankeel/tmp/mutation-results.json`, an array of `{ test, target, line, killed, kind }`, then:

```
node scripts/mutation-sample.js report .fankeel/tmp/mutation-results.json > docs/90-agent/reports/2026-11-10-test-mutation-sample.md
```

Open the report and under the generated text add a `## Text-pin tests` section with one line per `text-pin` row: the test, the sentence it pins, and one of `kept on purpose` (an audit relies on it), `replace with a behaviour test` or `can go`, each with the reason read from the test. Add front matter `status: current` and a first line saying the sample is 30 files of the suite's test files with seed 20261110 and that the numbers describe the sample, not the suite.

- [ ] **Step 5: Point the entry at it and commit.** Append to `docs/90-agent/todo/test-22.md`: a paragraph dated 2026-11-10 naming the report path, the kill rate and the number of survivors, and saying deletion waits for the user. Commit `docs: test-22 mutation sample report`.

## Task 6: test-23 — a deterministic `expect` step in `--act`

**Files:**
- Modify: `lib/act.js` — the `expect` kind, `expectProbe`, `expectMet`
- Modify: `scripts/render.js` — line 65 (import `expectProbe`, `expectMet`) and an `expect` branch inserted after line 424, before the click path
- Read: `tests/render-act.test.js` — the existing pins, not changed
- Test: `tests/render-expect.test.js`

**Interfaces:**
- Consumes: `centre`, `sleep`, `cdp.send('Runtime.evaluate', …)` already in `scripts/render.js`
- Produces, from `lib/act.js`:
  - step `{ "expect": "<css selector>", "text": "<substring>", "absent": true, "count": 2, "within": 3000 }`; only `expect` is required; `within` is 0 to 30000 ms and defaults to 2000
  - `parseSteps` returns `{ kind: 'expect', sel, text: string | null, absent: boolean, count: number | null, within: number }`
  - `expectProbe(step) → string`, a JS expression whose value is `{ count, text }`
  - `expectMet(step, got) → string | null`, `null` when met, else the failure message
  - `render.js` throws `step N (expect <sel>): <message>` after `within` ms, so the process exits 1

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

Done when (test-23, first half): a failing `expect` makes `render.js --act` exit non-zero with the step in the message, a met one does not, and the kinds list in every `parseSteps` error now names `expect`.

- [ ] **Step 1: Write the failing test.**

Write `tests/render-expect.test.js`:

```js
'use strict';
// test-23: an --act step that asserts, so a drive through a page can fail.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { parseSteps, expectProbe, expectMet } = require('../lib/act.js');
const { findBrowser } = require('../lib/browser.js');
const tmp = require('./tmp.js');

const RENDER = path.join(__dirname, '..', 'scripts', 'render.js');
const run = (args) => spawnSync(process.execPath, [RENDER, ...args], { encoding: 'utf8', windowsHide: true, timeout: 90000 });

test('parseSteps reads expect with its defaults and its options', () => {
    assert.deepEqual(parseSteps('[{"expect":"#a"}]'), [{ kind: 'expect', sel: '#a', text: null, absent: false, count: null, within: 2000 }]);
    assert.deepEqual(parseSteps('[{"expect":"#a","text":"ok","count":2,"within":500},{"expect":".x","absent":true}]'), [
        { kind: 'expect', sel: '#a', text: 'ok', absent: false, count: 2, within: 500 },
        { kind: 'expect', sel: '.x', text: null, absent: true, count: null, within: 2000 },
    ]);
});

test('parseSteps refuses a bad expect, naming the step', () => {
    for (const [text, said] of [
        ['[{"expect":""}]', /^step 1: expect is a CSS selector/], ['[{"expect":"#a","text":5}]', /^step 1: expect text is a string/],
        ['[{"expect":"#a","count":-1}]', /^step 1: expect count/], ['[{"expect":"#a","count":1.5}]', /^step 1: expect count/],
        ['[{"expect":"#a","within":30001}]', /^step 1: expect within is 0 to 30000/], ['[{"expect":"#a","absent":"yes"}]', /^step 1: expect absent is true or false/],
        ['[{"expect":"#a","absent":true,"text":"x"}]', /^step 1: expect absent cannot be combined with text or count/],
        ['[{"hover":"#a"}]', /names none of click, drag, type, wait, shot, expect/],
    ]) assert.throws(() => parseSteps(text), { message: said }, text);
});

test('expectMet is null when the page agrees and a message when it does not', () => {
    const base = { kind: 'expect', sel: '#a', text: null, absent: false, count: null, within: 0 };
    assert.equal(expectMet(base, { count: 1, text: 'hello' }), null);
    assert.match(expectMet(base, { count: 0, text: '' }), /no element matches #a/);
    assert.equal(expectMet(Object.assign({}, base, { text: 'ell' }), { count: 1, text: 'hello' }), null);
    assert.match(expectMet(Object.assign({}, base, { text: 'xyz' }), { count: 1, text: 'hello' }), /text does not contain "xyz": "hello"/);
    assert.equal(expectMet(Object.assign({}, base, { count: 2 }), { count: 2, text: '' }), null);
    assert.match(expectMet(Object.assign({}, base, { count: 2 }), { count: 3, text: '' }), /expected 2 elements matching #a, found 3/);
    assert.equal(expectMet(Object.assign({}, base, { absent: true }), { count: 0, text: '' }), null);
    assert.match(expectMet(Object.assign({}, base, { absent: true }), { count: 1, text: '' }), /expected no element matching #a, found 1/);
});

test('expectProbe names the selector once, quoted', () => {
    const e = expectProbe({ sel: 'a[href="x"]' });
    assert.ok(e.includes(JSON.stringify('a[href="x"]')));
    assert.match(e, /querySelectorAll/);
});

const page = '<!doctype html><meta charset="utf-8"><body><button id="b" onclick="setTimeout(() => { document.getElementById(\'r\').textContent = \'done\'; }, 300)">go</button><p id="r"></p>';

test('a met expect lets the run finish; a failed one exits 1 with its step @slow', { skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }, () => {
    const dir = tmp('fankeel-render-expect-');
    const html = path.join(dir, 'page.html');
    fs.writeFileSync(html, page);
    const good = path.join(dir, 'good.json');
    fs.writeFileSync(good, JSON.stringify([{ click: '#b' }, { expect: '#r', text: 'done' }, { expect: '#nope', absent: true }]));
    const ok = run([html, '--act', good, '--out', path.join(dir, 'out1'), '--size', '600,400']);
    assert.equal(ok.status, 0, ok.stderr);
    const bad = path.join(dir, 'bad.json');
    fs.writeFileSync(bad, JSON.stringify([{ click: '#b' }, { expect: '#r', text: 'never', within: 800 }]));
    const no = run([html, '--act', bad, '--out', path.join(dir, 'out2'), '--size', '600,400']);
    assert.equal(no.status, 1);
    assert.match(no.stderr, /^render: step 2 \(expect #r\): text does not contain "never": "done"/);
});
```

- [ ] **Step 2: Run it and watch it fail.**

```
node --test tests/render-expect.test.js
```

Expected: `expectProbe is not a function` and the parse tests failing.

- [ ] **Step 3: Teach `lib/act.js` the kind.**

In `lib/act.js`, change line 2-6's list and the constant:

```js
// scripts/render.js `--act <file>` (entry-4): the steps a page is driven
// through before it is shot — click, drag, type, wait, shot, expect — read from a
// JSON array and checked here, so a bad file is refused before a browser is
// looked for. One key names each step's kind; the error names the step.
const KINDS = ['click', 'drag', 'type', 'wait', 'shot', 'expect'];
```

In `lib/act.js`, in `parseSteps`, directly after the `if (kind === 'shot') { … }` block, add:

```js
        if (kind === 'expect') {
            if (typeof v !== 'string' || !v.trim()) throw new Error(at + 'expect is a CSS selector');
            if (has(s, 'text') && typeof s.text !== 'string') throw new Error(at + 'expect text is a string');
            if (has(s, 'count') && (!Number.isInteger(s.count) || s.count < 0)) throw new Error(at + 'expect count is a whole number, 0 or more');
            if (has(s, 'absent') && typeof s.absent !== 'boolean') throw new Error(at + 'expect absent is true or false');
            if (has(s, 'within') && (!Number.isInteger(s.within) || s.within < 0 || s.within > 30000)) throw new Error(at + 'expect within is 0 to 30000 milliseconds');
            if (s.absent && (has(s, 'text') || has(s, 'count'))) throw new Error(at + 'expect absent cannot be combined with text or count');
            return { kind, sel: v, text: has(s, 'text') ? s.text : null, absent: s.absent === true, count: has(s, 'count') ? s.count : null, within: has(s, 'within') ? s.within : 2000 };
        }
```

In `lib/act.js`, before `module.exports`, add:

```js
// The expression render.js evaluates in the page: how many elements match and
// the text they hold together.
function expectProbe(step) {
    return '(() => { const n = [...document.querySelectorAll(' + JSON.stringify(step.sel) + ')]; return { count: n.length, text: n.map((e) => e.textContent).join("\\n") }; })()';
}

// null when the page agrees with the step, else why not.
function expectMet(step, got) {
    if (step.absent) return got.count === 0 ? null : 'expected no element matching ' + step.sel + ', found ' + got.count;
    if (step.count !== null) {
        if (got.count !== step.count) return 'expected ' + step.count + ' elements matching ' + step.sel + ', found ' + got.count;
    } else if (got.count === 0) {
        return 'no element matches ' + step.sel;
    }
    if (step.text !== null && !got.text.includes(step.text)) return 'text does not contain ' + JSON.stringify(step.text) + ': ' + JSON.stringify(got.text.trim());
    return null;
}

module.exports = { parseSteps, expectProbe, expectMet };
```

and delete the old `module.exports = { parseSteps };` line of `lib/act.js`.

- [ ] **Step 4: Run the step in `scripts/render.js`.**

Change the import at `scripts/render.js:65` to `const { parseSteps, expectProbe, expectMet } = require('../lib/act.js');`. In `runAct`, immediately after the `if (step.kind === 'shot') { … continue; }` line (`scripts/render.js:424`), add:

```js
            if (step.kind === 'expect') {
                const until = Date.now() + step.within;
                let why;
                for (;;) {
                    const r = await cdp.send('Runtime.evaluate', { expression: expectProbe(step), returnByValue: true });
                    if (r.exceptionDetails) throw new Error(label + ': bad selector ' + step.sel);
                    why = expectMet(step, r.result.value);
                    if (why === null || Date.now() >= until) break;
                    await sleep(100);
                }
                if (why !== null) throw new Error(label + ': ' + why);
                continue;
            }
```

(`label` is `step N (expect #r)` because `step.sel` is set.) Also update the comment at `scripts/render.js:10-12` area only if it lists kinds; leave other lines.

- [ ] **Step 5: Run it and watch it pass, with the neighbours.**

```
node --test tests/render-expect.test.js tests/render-act.test.js tests/render-cli.test.js
```

Expected: all pass (the `@slow` ones need `FANKEEL_BROWSER` set to chrome.exe's full path). Commit `feat: --act expect step that fails the run (test-23)`.

## Task 7: test-23 — three station flows in a real browser

**Files:**
- Modify: `tests/helpers/station-flow.js` — new file: `fixture`, `drive`
- Read: `lib/handoff.js` — `pendingPath`, `answerPath`
- Read: `scripts/station.js` — `serve` and `POST /answer` (`scripts/station.js:1267`), not changed
- Test: `tests/station-flow-expect.test.js`

**Interfaces:**
- Consumes: `serve({ configDir, roots, port: 0, idleMs, open: false })` from `scripts/station.js`; step `{ expect }` from Task 6; `pendingPath(root, data, stage)` and `answerPath(root, data, stage)`
- Produces, from `tests/helpers/station-flow.js`: `fixture(until) → { cfg, r1, data, SID, Q }` and `drive(url, steps, dir) → { status, stdout, stderr }` (runs `scripts/render.js <url> --act <file> --out <dir> --size 1000,800`)

**Dispatch:** implementer, sonnet, high — the three flows depend on how the floating gate draws and what disk state `POST /answer` leaves, which the implementer has to read in `assets/station/float.js` and `scripts/station.js` and settle against a live page; sonnet at high effort is cheaper than opus for it.

Done when (test-23, second half): three flows drive a real station with a browser and check the end state, without a new tool: answering the held gate leaves the answer file naming the option; handing the gate to the terminal leaves the hand-off file; a gate whose wait is over is not on the page. Windows native, no dependency added.

- [ ] **Step 1: Write the helper.**

Write `tests/helpers/station-flow.js`:

```js
'use strict';
// A station with one held gate, and the browser drive of a page of it
// (test-23). Fixture shape follows tests/station-answer.test.js.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const registry = require('../../lib/registry.js');
const { pendingPath } = require('../../lib/handoff.js');
const tmp = require('../tmp.js');

const SID = 'eeeeeeee-7777-4777-8777-777777777777';
const Q = [{ question: '進 verify 嗎？', header: 'build', multiSelect: false, options: [{ label: '進 verify', description: 'a' }, { label: '暫停', description: 'b' }] }];
const RENDER = path.join(__dirname, '..', '..', 'scripts', 'render.js');

function fixture(until) {
    const base = tmp('fankeel-station-flow-');
    const cfg = path.join(base, 'cfg');
    const r1 = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(r1);
    const data = { task: 't', stage: 'build', route: ['survey', 'build'], active: true, claims: [],
        started: '2026-09-11T10:00:00.000Z', updated: new Date().toISOString(), configDir: cfg };
    registry.writeSession(r1, SID, data);
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(r1)]: '2026-09-11T10:00:00.000Z' }) + '\n');
    const file = pendingPath(r1, data, 'build');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify({ questions: Q, at: Date.now(), until }));
    return { cfg, r1, data, SID, Q };
}

function drive(url, steps, dir) {
    const file = path.join(dir, 'steps.json');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(file, JSON.stringify(steps));
    return spawnSync(process.execPath, [RENDER, url, '--act', file, '--out', path.join(dir, 'out'), '--size', '1000,800'],
        { encoding: 'utf8', windowsHide: true, timeout: 120000 });
}

module.exports = { fixture, drive, SID, Q };
```

- [ ] **Step 2: Write the three flows.**

Write `tests/station-flow-expect.test.js`:

```js
'use strict';
// test-23: station flows a person walks, driven in a real browser and checked
// at the end on disk. Skipped where no Chromium-family browser is found.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { serve } = require('../scripts/station.js');
const { answerPath } = require('../lib/handoff.js');
const { findBrowser } = require('../lib/browser.js');
const { fixture, drive } = require('./helpers/station-flow.js');
const tmp = require('./tmp.js');

const skip = findBrowser() ? false : 'no Chromium-family browser on this machine';

async function served(until, fn) {
    const f = fixture(until);
    const s = await serve({ configDir: f.cfg, roots: [f.r1], port: 0, idleMs: 120e3, open: false });
    try {
        await fn(s, f);
    } finally {
        s.close();
    }
}

test('flow 1: pressing an option of the held gate writes the answer the hook is waiting for @slow', { skip }, () => served(Date.now() + 90e3, (s, f) => {
    const r = drive(s.url, [
        { expect: '[data-gop="0"]', within: 8000 },
        { click: '[data-gop="0"]' },
        { expect: '.gend', text: '已送出', within: 8000 },
    ], tmp('fankeel-flow1-'));
    assert.equal(r.status, 0, r.stderr);
    const text = fs.readFileSync(answerPath(f.r1, f.data, 'build'), 'utf8');
    assert.ok(text.includes('進 verify'), text);
}));

test('flow 2: handing the gate to the terminal writes the hand-off, not an answer @slow', { skip }, () => served(Date.now() + 90e3, (s, f) => {
    const r = drive(s.url, [
        { expect: '[data-gho]', within: 8000 },
        { click: '[data-gho]' },
        { expect: '.gend', within: 8000 },
    ], tmp('fankeel-flow2-'));
    assert.equal(r.status, 0, r.stderr);
    assert.match(fs.readFileSync(answerPath(f.r1, f.data, 'build'), 'utf8'), /"handoff":\s*"terminal"/);
}));

test('flow 3: a gate whose wait is over is not offered, and a failed expect says so @slow', { skip }, () => served(Date.now() - 1000, (s) => {
    const r = drive(s.url, [{ expect: '[data-gop]', absent: true, within: 4000 }], tmp('fankeel-flow3-'));
    assert.equal(r.status, 0, r.stderr);
    const bad = drive(s.url, [{ expect: '[data-gop]', within: 1000 }], tmp('fankeel-flow3b-'));
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /no element matches \[data-gop\]/);
}));
```

- [ ] **Step 3: Run and settle the selectors.**

```
node --test tests/station-flow-expect.test.js
```

Expected on the first run: either green, or one of the flows red on an `expect` message that names what the page did draw. Read `assets/station/float.js:93-130` and `:316-372` and `assets/station/station.js` for the elements the held gate draws, and change only the selectors and `text` values in the test and the helper until the three flows pass for the right reason. Check each flow is not vacuous: in flow 1 change `'進 verify'` in the assertion to `'暫停'` and see it fail, then change it back. Check `s.url` is the base address the station answers on; if `serve` returns the address under another key, read the key at `scripts/station.js:355` and `:954` and use it.

- [ ] **Step 4: Run the neighbours.** `node --test tests/station-answer.test.js tests/station-gate-send-render.test.js tests/render-expect.test.js`. Commit `test: three station flows walked in a real browser (test-23)`.

## Task 8: todo-8 — drop the 200-character cap in the code and its tests

**Files:**
- Modify: `lib/todo.js:27` — remove `MAX_ENTRY_CHARS` and its comment, and its entry in the export list
- Modify: `scripts/todo-check.js` — remove the `too long` check (lines 403-407), the unused import (line 58) and the export (line 772)
- Test: `tests/todo-check-uncapped.test.js`
- Test: `tests/todo-check.test.js` — the three cap tests are rewritten (two-space indentation)
- Test: `tests/station-todo.test.js` — the 250-character refusal line is removed
- Test: `tests/station-todo-files.test.js` — the 250-character refusal line is removed

**Interfaces:**
- Consumes: `todo.check(file)` and `kinds(file)` as `tests/todo-check.test.js` uses them; `scripts/todo-check.js` CLI exit code
- Produces: `lib/todo.js` exports no `MAX_ENTRY_CHARS`; `todo-check` reports no `too long` for any length

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

Done when (todo-8): an entry longer than 200 characters no longer fails `todo-check` and no test refers to the removed constant. Existing tests that pinned the cap are rewritten here, in `tests/todo-check.test.js`, as part of this task.

- [ ] **Step 1: Write the failing test.**

Write `tests/todo-check-uncapped.test.js`:

```js
'use strict';
// todo-8: an entry's length is not a defect; how plainly it is written is a
// rule for the author (docs/90-agent/reference/todo.md), not a count here.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const todo = require('../lib/todo.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'todo-check.js');

function fixture(text) {
    const dir = tmp('fankeel-todo-uncapped-');
    const file = path.join(dir, 'TODO.md');
    fs.writeFileSync(file, text);
    return file;
}

test('the cap is gone from the module', () => {
    assert.equal(todo.MAX_ENTRY_CHARS, undefined);
    assert.equal(require('../scripts/todo-check.js').MAX_ENTRY_CHARS, undefined);
});

test('a 600-character entry passes todo-check', () => {
    const long = 'a plain account of the problem and why it matters. '.repeat(12);
    assert.ok(long.length > 500);
    const r = spawnSync(process.execPath, [SCRIPT, fixture('# TODO\n\n## Ready\n\n- ' + long + '\n')], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.doesNotMatch(r.stdout, /too long/);
});

test('an indented continuation does not make an entry too long', () => {
    const half = 'x'.repeat(150);
    const file = fixture('# TODO\n\n## Ready\n\n- ' + half + '\n  ' + half + '\n');
    assert.equal(todo.check(file).count, 1, 'the continuation is not a second entry');
    assert.deepEqual(todo.check(file).problems.map((p) => p.kind), []);
});
```

- [ ] **Step 2: Run it and watch it fail.**

```
node --test tests/todo-check-uncapped.test.js
```

Expected: the first test fails (the constant is `200`), the second fails with `too long`. If `todo.check` does not exist on `lib/todo.js` (the old test calls `todo.check`; check `tests/todo-check.test.js:1-30` for the import and the `kinds` helper) use the same import the old test uses.

- [ ] **Step 3: Remove the cap.**

In `lib/todo.js`, delete lines 24-27, the comment and the constant:

```js
// Long enough for a sentence and a link, short enough that a paragraph does not
// fit. Detail that will not compress to this belongs in the file being pointed
// at, which is the whole rule.
const MAX_ENTRY_CHARS = 200;
```

and in the export list (`lib/todo.js:700`) change `MAX_ENTRY_CHARS, MIN_BODY_CHARS, SECTIONS,` to `MIN_BODY_CHARS, SECTIONS,`.

In `scripts/todo-check.js`, change line 58 from `MAX_ENTRY_CHARS, SECTIONS, TIMED,` to `SECTIONS, TIMED,`; delete lines 403-407:

```js
        const len = entry.text.replace(/\s+/g, ' ').trim().length;
        if (len > MAX_ENTRY_CHARS) {
            add(entry.line, 'too long',
                len + ' characters, cap is ' + MAX_ENTRY_CHARS + '. Move the detail into the file this points at.');
        }
```

and in the export on line 772 change `{ reasonChars, trackedIn, MAX_ENTRY_CHARS, REREAD_DAYS,` to `{ reasonChars, trackedIn, REREAD_DAYS,`.

- [ ] **Step 4: Rewrite the tests that pinned the cap.**

In `tests/todo-check.test.js` (two-space indentation), replace the three tests at lines 88-106 (`an entry longer than the cap…`, `an entry exactly at the cap passes`, `an indented continuation counts toward…`) with one:

```js
test('an entry is not too long however long it is', () => {
  const file = fixture('# TODO\n\n## Ready\n\n- ' + 'x'.repeat(1000) + '\n');
  assert.deepEqual(kinds(file), []);
});
```

and in the test of `tests/todo-check.test.js` at line 141-144 change the last line and expectation to:

```js
test('every problem in a file is reported, not just the first', () => {
  const file = fixture('# TODO\n\n## Ready\n\n- [a](one.md)\n- [b](two.md)\n- ' + 'x'.repeat(1000) + '\n');
  assert.deepEqual(kinds(file), ['dead link', 'dead link']);
});
```

- [ ] **Step 4b: The station refusals.** The 400 `too long — …` of `POST /todo` is not station code: the station's `/todo` handler returns `p.kind + ' — ' + p.detail` (station.js lines 294 and 324) for the first problem `todo-check` finds, so removing the check removes the refusal and the station is not touched. Delete these two lines from `tests/station-todo.test.js` (lines 86-87):

```js
        const long = await post({ text: 'x'.repeat(250), link: 'docs/station.md' });
        assert.deepEqual([long.status, long.text.startsWith('too long — ')], [400, true]);
```

and these two from `tests/station-todo-files.test.js` (lines 81-82):

```js
        const long = await post({ text: 'x'.repeat(250), link: 'docs/station.md', body: BODY });
        assert.deepEqual([long.status, long.text.startsWith('too long — ')], [400, true]);
```

A long line is no longer refused anywhere; the acceptance is pinned by `tests/todo-check-uncapped.test.js`, which runs the same check the station calls.

- [ ] **Step 5: Run it and watch it pass.**

```
node --test tests/station-todo.test.js tests/station-todo-files.test.js tests/todo-check-uncapped.test.js tests/todo-check.test.js tests/todo-check-claims.test.js tests/todo-check-folder.test.js tests/source.test.js
```

Expected: pass. Commit `fix: remove the 200-character cap on TODO entries (todo-8)`.

## Task 9: todo-8 — the written rule says plain language, and the cap is gone from the docs

**Files:**
- Modify: `docs/90-agent/reference/todo.md` — lines 30 and 121-123; drop the 200-character description cap and the "a line over 200 characters" failure, add the plain-language rule
- Modify: `skills/fankeel/SKILL.md:300` — the deferred-work row says the body is plain language and that length is not a cost to save
- Read: `docs/90-agent/reference/plain-language.md` — the rules to point at, not changed
- Test: `tests/todo-plain-rule.test.js`

**Interfaces:**
- Consumes: nothing from earlier tasks (the code is Task 8's)
- Produces: the sentence "write it in plain language" in both pages, which `tests/todo-plain-rule.test.js` pins

**Dispatch:** implementer, sonnet — the plan carries the text; transcription plus tests.

Done when (todo-8): no page that describes the TODO rules still states a 200-character cap on an entry or description; the rule text says a TODO is written in plain language, what the problem is and why it matters, and that token use is not a reason to shorten it.

- [ ] **Step 1: Write the failing test.**

Write `tests/todo-plain-rule.test.js`:

```js
'use strict';
// todo-8: the rule an agent reads when it writes a TODO.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8');

test('the contract no longer states a 200-character cap on an entry or its description', () => {
    const page = read('docs', '90-agent', 'reference', 'todo.md');
    assert.doesNotMatch(page, /at most 200 characters/);
    assert.doesNotMatch(page, /a line over 200 characters/);
    assert.match(page, /at least 200 characters/, 'the body floor stays');
});

test('the contract and the skill both say a TODO is written in plain language', () => {
    for (const text of [read('docs', '90-agent', 'reference', 'todo.md'), read('skills', 'fankeel', 'SKILL.md')]) {
        assert.match(text, /plain language/);
    }
    assert.match(read('docs', '90-agent', 'reference', 'todo.md'), /token (use|count) is not a reason to shorten/);
    assert.match(read('docs', '90-agent', 'reference', 'todo.md'), /plain-language\.md/);
});
```

- [ ] **Step 2: Run it and watch it fail.**

```
node --test tests/todo-plain-rule.test.js
```

Expected: both tests fail.

- [ ] **Step 3: Edit the contract.**

In `docs/90-agent/reference/todo.md`:

- line 30, replace the `description` row's text with: `| \`description\` | the one line \`orient\`, \`todo.js list\` and the station show, written in plain language: what the problem is, in words the reader would use |`
- in the sentence at lines 121-123 delete `a line over 200 characters; ` so it reads `… a missing description; a \`blocked\` or \`watch\` entry …`
- in `docs/90-agent/reference/todo.md`, after the table that ends near line 34, add a paragraph:

```md
**Write it in plain language.** An entry says what the problem is and why it matters
in sentences a reader who was not there can follow, the way
[plain-language.md](plain-language.md) asks for a record. There is no length cap on an
entry: token use is not a reason to shorten it into text nobody can read. The body
still has a floor (at least 200 characters, `MIN_BODY_CHARS`), because a thin entry
cannot say why it is open.
```

- [ ] **Step 4: Edit the skill row.**

In `skills/fankeel/SKILL.md:300`, after `at least 200 characters` insert `, written in plain language (what the problem is and why it matters; no length cap, and token use is not a reason to shorten it)`, leaving the rest of the row as it is.

- [ ] **Step 5: Run it and the pages' neighbours.**

```
node --test tests/todo-plain-rule.test.js
node --test tests/skill-*.test.js tests/docs-*.test.js tests/source.test.js
```

Expected: pass. Any failing test that pins the changed sentence of `SKILL.md:300` is changed to the new wording in this task and named in the commit message. Commit `docs: TODO entries are written in plain language, no length cap (todo-8)`.

## Task 10: spend-6 — a verdict the comparison can print

**Files:**
- Modify: `lib/spend-verdict.js` — new file: `verdict(before, after)`, `format(v)`
- Modify: `scripts/usage-compare.js` — `--verdict` flag prints the verdict under the table
- Read: `lib/compare.js` — the summary fields `sessions`, `usd`, `agentShare`, `write1hShare`, `label`
- Test: `tests/spend-verdict.test.js`

**Interfaces:**
- Consumes: `compare.compare(configDir, a, b) → [before, after]` where each is `{ label, sessions, usd, agentShare, write1hShare, … }`
- Produces: `verdict(before, after) → { measurable: boolean, reasons: string[], dropPoints: number | null }` and `format(v, before, after) → string`. Rule, as constants `MAX_SESSION_RATIO = 2` and `MAX_AGENT_SHARE_GAP = 0.10`: an empty range or zero spend is not measurable; so is a session count ratio above 2, or a subagent-share gap above 10 points; otherwise it is measurable and `dropPoints` is `round((before.write1hShare - after.write1hShare) * 100)`. `--verdict` prints `verdict: measurable, 1h cache write share <b>% -> <a>% (<n> points)` or `verdict: cannot be measured — <reasons joined by "; ">`.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

Done when (spend-6, the code half): the three earlier measurements in the entry (sessions 4307 / 475 / 89, subagent share 33% / 57%) give `cannot be measured`, and a pair with similar denominators gives `measurable`.

- [ ] **Step 1: Write the failing test.**

Write `tests/spend-verdict.test.js`:

```js
'use strict';
// spend-6: when two weeks' 1h cache write shares can be compared at all.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const sv = require('../lib/spend-verdict.js');
const tmp = require('./tmp.js');

const week = (o) => Object.assign({ label: 'w', sessions: 100, usd: 1000, agentShare: 0.4, write1hShare: 0.28 }, o);

test('the entry\'s own three measurements are not comparable', () => {
    const w1 = week({ sessions: 4307, usd: 2705.11, agentShare: 0.33, write1hShare: 0.28 });
    const w2 = week({ sessions: 475, usd: 2739.29, agentShare: 0.57, write1hShare: 0.18 });
    const w3 = week({ sessions: 89, usd: 921.11, agentShare: 0.5, write1hShare: 0.15 });
    for (const [a, b] of [[w1, w2], [w1, w3], [w2, w3]]) {
        const v = sv.verdict(a, b);
        assert.equal(v.measurable, false);
        assert.ok(v.reasons.length >= 1);
        assert.equal(v.dropPoints, null);
    }
    assert.match(sv.verdict(w1, w2).reasons.join(';'), /sessions 4307 vs 475/);
});

test('similar denominators give a measurable drop in points', () => {
    const v = sv.verdict(week({ write1hShare: 0.28 }), week({ sessions: 140, agentShare: 0.45, write1hShare: 0.15 }));
    assert.deepEqual(v, { measurable: true, reasons: [], dropPoints: 13 });
    assert.equal(sv.format(v, week({ write1hShare: 0.28 }), week({ write1hShare: 0.15 })), 'verdict: measurable, 1h cache write share 28% -> 15% (13 points)');
});

test('an empty range or zero spend is not measurable', () => {
    assert.match(sv.verdict(week({ sessions: 0, usd: 0 }), week()).reasons.join(';'), /before range has no sessions/);
    assert.match(sv.verdict(week(), week({ usd: 0 })).reasons.join(';'), /after range has no spend/);
});

test('format of a refusal joins the reasons', () => {
    const v = sv.verdict(week({ sessions: 400 }), week({ sessions: 100 }));
    assert.match(sv.format(v, week(), week()), /^verdict: cannot be measured — sessions 400 vs 100 differ by more than 2x$/);
});

test('usage-compare --verdict prints the line under the table', () => {
    const cfg = tmp('fankeel-verdict-');
    const dir = path.join(cfg, 'projects', 'p');
    fs.mkdirSync(dir, { recursive: true });
    const line = (id, d) => JSON.stringify({ type: 'assistant', timestamp: d, message: { id, model: 'claude-sonnet-5', usage: { output_tokens: 1000 } }, requestId: id }) + '\n';
    fs.writeFileSync(path.join(dir, 'a1.jsonl'), line('r1', '2026-09-02T09:00:00.000Z'));
    fs.writeFileSync(path.join(dir, 'b1.jsonl'), line('r2', '2026-09-16T09:00:00.000Z'));
    const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'usage-compare.js'), '--before', '2026-09-01..2026-09-07',
        '--after', '2026-09-15..2026-09-21', '--config-dir', cfg, '--verdict'], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /^verdict: /m);
});
```

- [ ] **Step 2: Run it and watch it fail.**

```
node --test tests/spend-verdict.test.js
```

Expected: `Cannot find module '../lib/spend-verdict.js'`.

- [ ] **Step 3: Write the module.**

Write `lib/spend-verdict.js`:

```js
'use strict';
// spend-6: whether two weeks' 1h cache write shares can be compared. A share is
// a ratio over that week's total, so it only means something against another
// when the weeks did a similar amount of the same kind of work. 2026-10-27 and
// 2026-11-03 measured 28% -> 18% -> 15% over 4307 -> 475 -> 89 sessions and
// could attribute none of it.
const MAX_SESSION_RATIO = 2;
const MAX_AGENT_SHARE_GAP = 0.10;

function verdict(before, after) {
    const reasons = [];
    if (!before.sessions) reasons.push('before range has no sessions');
    if (!after.sessions) reasons.push('after range has no sessions');
    if (before.sessions && !before.usd) reasons.push('before range has no spend');
    if (after.sessions && !after.usd) reasons.push('after range has no spend');
    if (!reasons.length) {
        const hi = Math.max(before.sessions, after.sessions);
        const lo = Math.min(before.sessions, after.sessions);
        if (hi / lo > MAX_SESSION_RATIO) reasons.push('sessions ' + before.sessions + ' vs ' + after.sessions + ' differ by more than ' + MAX_SESSION_RATIO + 'x');
        if (Math.abs(before.agentShare - after.agentShare) > MAX_AGENT_SHARE_GAP) {
            reasons.push('subagent share ' + Math.round(before.agentShare * 100) + '% vs ' + Math.round(after.agentShare * 100) + '% differs by more than ' + Math.round(MAX_AGENT_SHARE_GAP * 100) + ' points');
        }
    }
    if (reasons.length) return { measurable: false, reasons, dropPoints: null };
    return { measurable: true, reasons: [], dropPoints: Math.round((before.write1hShare - after.write1hShare) * 100) };
}

const pct = (x) => Math.round(x * 100) + '%';

function format(v, before, after) {
    if (!v.measurable) return 'verdict: cannot be measured — ' + v.reasons.join('; ');
    return 'verdict: measurable, 1h cache write share ' + pct(before.write1hShare) + ' -> ' + pct(after.write1hShare) + ' (' + v.dropPoints + ' points)';
}

module.exports = { MAX_SESSION_RATIO, MAX_AGENT_SHARE_GAP, verdict, format };
```

- [ ] **Step 4: Add the flag.**

In `scripts/usage-compare.js`, add below the `liveConfigDir` require (line 11):

```js
const spend = require('../lib/spend-verdict.js');
```

In `scripts/usage-compare.js`, change the options line to `options: { before: { type: 'string' }, after: { type: 'string' }, 'config-dir': { type: 'string' }, verdict: { type: 'boolean' }, help: { type: 'boolean' } },`, add to the end of `HELP` before the closing `].join` a line `'  --verdict   print whether the two ranges can be compared (lib/spend-verdict.js).',`, and replace the `process.stdout.write(compare.format(...))` statement with:

```js
    const rows = compare.compare(values['config-dir'] || liveConfigDir(), a, b);
    process.stdout.write(compare.format(rows) + '\n');
    if (values.verdict) process.stdout.write(spend.format(spend.verdict(rows[0], rows[1]), rows[0], rows[1]) + '\n');
```

- [ ] **Step 5: Run it and watch it pass.**

```
node --test tests/spend-verdict.test.js tests/usage-compare.test.js
```

Expected: pass. If the fixture line shape in the last test is not read by `compare.transcripts` (compare `tests/usage-compare.test.js:1-30` for its `assistant()` helper) copy that helper's output instead. Commit `feat: usage-compare --verdict says when two weeks can be compared (spend-6)`.

## Task 11: spend-6 — measure 11-03..11-09 and record which it is

**Files:**
- Modify: `docs/90-agent/todo/spend-6.md` — one dated paragraph with the numbers and the verdict

**Interfaces:**
- Consumes: `node scripts/usage-compare.js --before <a> --after <b> --verdict`
- Produces: the paragraph in the entry; no code

**Dispatch:** in-session — the command reads the machine's live transcripts under `~/.claude/projects` (the config directory of this session), and the session has to read the result and say which of "measured" or "cannot be measured" it found; the entry stays open either way.

Done when (spend-6, due 11-10): the entry carries the week's table and a verdict line from `usage-compare --verdict`, and the closing message to the user says whether the drop was measured or could not be.

- [ ] **Step 1: Run the week.** In the main checkout, with this session's config directory (clear `CLAUDE_CODE_CHILD_SESSION` first if it is set, memory: child-session-marker):

```
node scripts/usage-compare.js --before 2026-10-13..2026-10-19 --after 2026-11-03..2026-11-09 --verdict
```

Expected: the table, then one `verdict:` line. Also run the nearer pair for the second reading:

```
node scripts/usage-compare.js --before 2026-10-27..2026-11-02 --after 2026-11-03..2026-11-09 --verdict
```

If `cleanupPeriodDays` removed the 10-13 week, the first command prints `before range has no sessions`; that is an answer, and the second command is then the only comparison.

- [ ] **Step 2: Write down what was found.** Append to `docs/90-agent/todo/spend-6.md` a paragraph in plain language dated 2026-11-10: the two command lines, the sessions, total spend, subagent share and 1h cache write share of each range, the two verdict lines copied as printed, and one sentence: either `量到了：…個百分點，仍不把下降歸因於 10-20 的措施` when a pair is measurable, or `量不出來：分母不同（原因照 verdict 行）` and what would make it measurable (a week with a session count within 2x of the baseline and a subagent share within 10 points). Leave `state: blocked` and the `timing:` line as they are; a measured drop is the user's call to close on, and an unmeasurable week is re-queued by the user with a new `on:` date.

- [ ] **Step 3: Check and commit.**

```
node scripts/todo-check.js
```

Expected: no problem for `spend-6` (the entry's body floor and links are unchanged). Commit `docs: spend-6 week of 11-03 measured, verdict recorded`.

## Coverage

| promise | task |
|---|---|
| judge-7: `scripts/judge.js:123-126`, `path.relative` can start with `..`; settle whether `lib/gatepage.js` needs the same fix; test with two different roots turns red to green, equal-root cases unchanged, full suite passes | Task 1 |
| record-3: `scripts/migrate.js:3` and `scripts/memory-check.js:89`; `memory-check.js` already uses `projectSlug` from `lib/slug.js`, the first cut is built; `pack` and `unpack` are the remaining work (default archives, `pack --to` atomic rename, `unpack --from`, Synology preflight, criteria 1, 7, 8, 9) | Task 2, Task 3 |
| record-3: criteria 2 to 6 and 10 (machine B, `claude --resume`, no live neighbours, daemon.log) | Task 3 (Step 5 leaves them to the user; the entry stays open) |
| test-22: sample 30 test files, measure the kill rate, list the results, delete no test | Task 4, Task 5 |
| test-22: classify the text-pinning tests as kept on purpose, replaceable by a behaviour test, or deletable | Task 5 |
| test-23: `lib/act.js:6` `KINDS` has no expect; `act` gets a deterministic `expect` step that fails the run with a non-zero exit | Task 6 |
| test-23: at least 2 or 3 station flows with a real browser that check the end state, zero dependencies, Windows native | Task 7 |
| todo-8: `lib/todo.js:27` `MAX_ENTRY_CHARS = 200` and `scripts/todo-check.js:404` removed; a TODO over 200 characters no longer fails `todo-check`; related tests updated | Task 8 |
| todo-8: the TODO-writing rule text says plain language and that token use is no reason to shorten; every other place that states the cap (`docs/90-agent/reference/todo.md:30,123`) updated | Task 9 |
| todo-8: the station wording of the old refusal at `assets/station/i18n.js:648` and `assets/station/dispatch-table.js:608` | struck — handed to group A (2026-11-10-todo-patrol-3-a-station.md); not listed in this plan |
| todo-8: `CONTRIBUTING.md:22` and `skills/fankeel-init/SKILL.md:183-184` name 200 characters | struck — read: both state the body floor (`MIN_BODY_CHARS`, at least 200), which stays; neither implies the cap, so neither is changed |
| spend-6: due 11-10, compare weight spend for 11-03..11-09 through `scripts/usage-compare.js`; denominators differ, so say whether it was measured or cannot be measured | Task 10, Task 11 |
