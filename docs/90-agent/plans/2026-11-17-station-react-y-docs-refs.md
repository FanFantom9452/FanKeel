---
status: design-intent
last_verified: 2026-11-17
---

# Station React docs references (group Y) Implementation Plan

**Goal:** before group X deletes the old station page, no page Y owns and no `.fankeel/render.json` target cites a file X's Task 3 deletes, so `node scripts/docs-check.js` adds no finding when the files go.
**Architecture:** Three tasks with no shared file except `docs/90-agent/reference/station.md`, which is split at its `### Filtering, and the two views` heading because it is over `READ_CAP`. Each docs task first runs a one-off check that is docs-check with X's `Delete:` paths read as gone, then repoints the citations, mechanically for the 136 in the reference station page and by hand for the rest, and runs the check again. Task 1 rewrites the render targets' `src` lists and the test that reads them. Task 2 also moves the `source_of_truth` of the gate layout page and the UI guide to the v2 files, with the two tests that pin those lines.
**Tech Stack:** Node `>=22.13` (`package.json` `engines`), `node:test`, no runtime dependencies. `scripts/docs-check.js` and `lib/refs.js` as they are at e9a7cd3e7, unchanged here.
**Spec:** [2026-11-17-station-react-design.md](2026-11-17-station-react-design.md)
**Planned at:** e9a7cd3e7

Index: [2026-11-17-station-react-index.md](2026-11-17-station-react-index.md), row `Y docs-refs`. Y runs after W, so every page component of the 共用介面 頁元件 row is in the tree, after S2, which repoints `docs/01-guide/profile.md` itself, and before X, so every old file is still there.

## Global Constraints

- docs-check reads a page by its role (`.fankeel/docs.json`, `.fankeel/map.md` filing). `docs/01-guide`, `docs/90-agent/reference` and `skills` are all `reference`. For a reference page it reports a backticked path that does not resolve when its first segment is a directory this tree has (`scripts/docs-check.js:356`). It reports a backticked `path:N` whose line does not hold the quote beside it (`scripts/docs-check.js:370-385`), and a backticked `name()` that no tracked code file declares (`scripts/docs-check.js:418-427`). Only backticked spans and markdown links are read (`scripts/docs-check.js:38-39`). Frontmatter and bare prose are not checked.
- `resolveRef` decides existence with `fs.existsSync` (`lib/refs.js:41`), and `declaredSymbols` reads through `readText`, which returns `null` on a failed read (`lib/json.js:33`). Both read `node:fs` at call time, so a check can stand a missing file in by stubbing those two functions, and that is what the Task 2 and 3 check does.
- `docs/01-guide` pages are read by people: keep every sentence whole and swap only the path (index row Y, CONTRIBUTING.md Documentation row: `docs/01-guide` is reference for humans).
- Every route `scripts/station.js` answers as `url.pathname === '<route>'`, every flag and every `localStorage` key the old `station.js` stores stays on `docs/90-agent/reference/station.md` (`tests/station-doc.test.js:30`). No edit here removes `/m`, `/sw.js`, `/v2`, `station.lang` or `station.theme` from that page.
- `tests/gate-layout-doc.test.js:26` pins `source_of_truth: assets/station/gate-frame.css` and `tests/ui-guide-page.test.js:13` pins `assets/station/mobile.css` in a `source_of_truth` line. Both tests are Y's (index row Y lists them by name, so they are not X's `tests/`). Task 2 changes each page's `source_of_truth` and the test that pins it in one step, test first. The new lines name the page components of the 共用介面 頁元件 row, `GatePage.tsx` (L1) and `Mobile.tsx` (K1). Each page's own `.css` is not in 共用介面, so neither line names it.
- `docs/01-guide/profile.md` is S2's (index row S2): S2 regenerates its profile table with `node scripts/profile-table.js` and repoints its two `settings-page.js` citations (:83, :118). No task here edits it, and Task 1 step 1 checks that S2 has.
- `READ_CAP` 1500 lines and `FILE_CAP` 3 `Modify:` files per task (`lib/plantasks.js`). `docs/90-agent/reference/station.md` is 1792 lines, so it is modified by range: lines 1-904 in Task 2, the rest in Task 3.
- Tests: `node --test tests/<file>`. An implementer runs only its own test command, never the full suite.
- One-off scripts go in the scratch directory the dispatch names, `.fankeel/build/task-20261116T163417/scratch/`, under `y/`. They are never committed. Write them with the Write tool, not a shell heredoc. A heredoc through this host's Git Bash dropped `\\` from regular expressions in the dry run.
- Version moves through `scripts/version.js` only, at land, not in any task here.

## Risks

- W not finished: the files the citations now point at (`station-ui/src/components/Session.tsx` and the other page files of the 共用介面 頁元件 row) are missing. Task 1's new test then fails on them, and a later docs-check reports them as gone. This hits all three tasks. Task 1 step 1 lists them first and stops if one is missing.
- S2 not finished: `docs/01-guide/profile.md` still cites `assets/station/settings-page.js` at :83 and :118, and after X those are two `gone` findings in a page Y does not own. This hits X's Task 3, which runs `node scripts/docs-check.js`. Task 1 step 1 stops when the page still names `assets/station/`. Task 3 step 7's check leaves the page out, since it is S2's.
- `tests/gate-layout-doc.test.js` reads the gate layout page's L1-L4 table (`.gt-q`, `.gt-l`, `.gt-d`, `.gq-cd`), which are the old page's class names. The table and that check stay. The new `source_of_truth` names `GatePage.tsx`, which the line 9 sentence says has not been matched to the table yet. This hits Task 2 only as wording. Matching the v2 gate page to the table is not Y's.
- `docs/90-agent/reference/station.md` cites `lib/station.js`, `scripts/station.js` and `lib/mobile.js` by line 18 times. X edits those three files after Y, so the line numbers move under the quotes. This hits X's Task 3, which runs `node scripts/docs-check.js` (its own Risks). Y cannot know the new numbers.
- Repointing swaps paths, and drops a `path:N` quote only where it follows the path after a comma. A quote in its own parentheses on the next line stays beside the new path, for example `(VIEWS.now = …)` under `station-ui/src/App.tsx`. Paragraphs that describe the old page's behaviour stay as written, apart from the five rewritten in Task 3 (the served files, `/`, `/m`, `/sw.js`, the language). This hits Task 3's review. The reference page needs a separate prose pass against v2, which Y does not do. The index records it as a gap with no group (「與 mockup 和舊頁不一致、目前沒有組的功能」, Y 回報).
- `.fankeel/render.json` urls, `ready` and `act` selectors still describe the old DOM (`#/days`, `/f/<id>/gate`, `#/settings/detail/archive`, `#dq`, `.cr-x`). Only `src` is in Y's brief. This hits the render reviewer after X, not a task here. The index records it as a gap with no group (same list, Y 回報).
- `skills/fankeel-design/design-guide.md:63` writes `assets/station/` bare, and that directory stays (`station.css`, `quota-share.js`, `flows.json`, `vendor/`). `docs/90-agent/reference/sources.md:90` names `assets/station/*.css` as a glob in a dated record row. Neither is a citation of a deleted file. Both stay unchanged. This hits no task.
- `station-ui/src/App.tsx` (W) and `station-ui/src/components/GateDrawer.tsx` (owned by no row) are cited in the docs but are not in 共用介面. They are cited by path only and no task reads or consumes them. This hits no task.

## Task 1: Render targets name the v2 sources

**Files:**
- Modify: `.fankeel/render.json` — `assets/station/**` in a `src` list becomes `station-ui/src/**`. Every old file X deletes becomes the v2 file that replaced it, `station.css` and `i18n.js` go, and `assets/station/flows.json` stays. Every target that named an old file also names `assets/station-v2/**`. Urls, viewports, `ready` and `act` are unchanged.
- Modify: `docs/01-guide/station.md` — the `source_of_truth` line (:4)
- Modify: `docs/01-guide/tailscale-setup.md` — the `source_of_truth` line (:4)
- Read: `lib/shots.js` — `parseTargets`, `pagesReached` (`:221`), `pagesTouched` (`:149`, `path.posix.matchesGlob`)
- Read: `docs/90-agent/plans/2026-11-17-station-react-x-cutover.md` — Task 3's `Delete:` list, the old files that go
- Read: `docs/01-guide/profile.md` — S2 已改掉對舊頁的引用（前置檢查），不改
- Read: `station-ui/src/components/*.tsx`、`station-ui/src/lib/detail.ts` — W 之後存在（前置檢查），不改
- Test: `tests/render-json-repo.test.js`

**Interfaces:**
- Consumes: `station-ui/src/components/Session.tsx` and the other page files of the 共用介面 頁元件 row, which exist once W has run
- Produces: none. The render reviewer reads `.fankeel/render.json` as before.

**Flows:** none — documentation and render targets; no screen changes.

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Check that W has run. This prints nothing:

```
cd F:/ymlab/fankeel && for f in Session GatePage Live Sessions List Spend Projects Project Docs Weekly Settings Mobile Board SessionTabs Shell Palette GateDrawer; do test -f station-ui/src/components/$f.tsx || echo "missing $f.tsx"; done; test -f station-ui/src/lib/detail.ts || echo "missing detail.ts"; grep -q "assets/station/" docs/01-guide/profile.md && echo "profile.md still cites the old page"
```

If it prints a line, stop and report it. Y depends on W and S2.

2. Write the failing test. In `tests/render-json-repo.test.js`, the whole file:

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { parseTargets, pagesReached } = require('../lib/shots.js');

const root = path.join(__dirname, '..');
const targets = () => JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'render.json'), 'utf8'));

test('the repo render.json parses', () => {
    const t = parseTargets(fs.readFileSync(path.join(root, '.fankeel', 'render.json'), 'utf8'));
    assert.ok(t.pages.size >= 8);
    assert.ok(t.roles.some((r) => r.name === 'guest'));
});

test('a station v2 change reaches the station pages, in its source and in its build', () => {
    const src = pagesReached([path.join(root, 'station-ui', 'src', 'App.tsx')], root);
    assert.ok(!src.refusal, src.refusal);
    assert.ok(src.pages.includes('home'), src.pages.join(', '));
    const built = pagesReached([path.join(root, 'assets', 'station-v2', 'app.js')], root);
    assert.ok(!built.refusal, built.refusal);
    for (const name of ['home', 'v2-home', 'm-home']) assert.ok(built.pages.includes(name), name + ' is not in ' + built.pages.join(', '));
});

// The old vanilla page went when station v2 took `/` (docs/03-decisions/2026-11-17-station-react-cutover.md).
// What stays under assets/station/ is what serve still answers or nothing loads: flows.json, the
// vendored decoders, station.css and quota-share.js.
const KEPT = ['assets/station/flows.json', 'assets/station/station.css', 'assets/station/quota-share.js'];
test('no render target names a file of the old station page', () => {
    for (const p of targets().pages) {
        for (const s of p.src) {
            if (!s.startsWith('assets/station/') || KEPT.includes(s) || s.startsWith('assets/station/vendor/')) continue;
            assert.fail(p.name + ' names ' + s + ', a file of the old page');
        }
    }
});

test('every file a render target names by path is in the tree', () => {
    for (const p of targets().pages) {
        for (const s of p.src) {
            if (s.includes('*')) continue;
            assert.ok(fs.existsSync(path.join(root, s)), p.name + ' names ' + s + ', which is not there');
        }
    }
});

test('the three rule files say no render.json is not a reason to skip, and name no skip ruling', () => {
    for (const f of ['skills/fankeel-build/SKILL.md', 'skills/fankeel-verify/SKILL.md', 'agents/fankeel-brain.md']) {
        const t = fs.readFileSync(path.join(root, f), 'utf8');
        assert.ok(t.includes('is not a reason to skip the render reviewer'), f);
        assert.ok(!t.includes('render skipped'), f);
    }
    for (const f of ['skills/fankeel-build/SKILL.md', 'skills/fankeel-verify/SKILL.md']) {
        assert.ok(fs.readFileSync(path.join(root, f), 'utf8').includes('no way past'), f);
    }
});
```

The old `a station css change reaches pages` test goes. Station v2 does not load `assets/station/station.css`, so no target names it after this task.

3. Run it and watch it fail:

```
node --test tests/render-json-repo.test.js
```

Two tests fail. `a station v2 change reaches the station pages…` fails because `home` names `assets/station/**`, which `station-ui/src/App.tsx` does not match. `no render target names a file of the old station page` fails on `home names assets/station/**`.

4. Write the rewrite. This script is a tool for this step, not a file of the repository. Write it to `.fankeel/build/task-20261116T163417/scratch/y/render.js`:

```text
'use strict';
// Rewrites .fankeel/render.json's src lists off the old station page. node render.js <repo root>
const fs = require('node:fs');
const path = require('node:path');
const file = path.join(process.argv[2], '.fankeel', 'render.json');
const C = 'station-ui/src/components/';
const TO = {
    'board-edit.css': C + 'Board.tsx', 'board-edit.js': C + 'Board.tsx',
    'diagram.css': C + 'Docs.tsx', 'diagram.js': C + 'Docs.tsx', 'docs-page.js': C + 'Docs.tsx',
    'focus-page.js': C + 'GatePage.tsx', 'gate-frame.css': C + 'GatePage.tsx', 'gate-frame.js': C + 'GatePage.tsx', 'gate-tab.js': C + 'GatePage.tsx',
    'mobile.css': C + 'Mobile.tsx', 'mobile.js': C + 'Mobile.tsx',
    'session-page.css': C + 'Session.tsx', 'session-page.js': C + 'Session.tsx',
    'settings-detail.css': C + 'Settings.tsx', 'settings-detail.js': C + 'Settings.tsx', 'settings-page.css': C + 'Settings.tsx',
    'station.js': 'station-ui/src/App.tsx', 'station.css': null, 'i18n.js': null, 'flows.json': 'assets/station/flows.json',
};
const lines = fs.readFileSync(file, 'utf8').split('\n').map((line) => {
    const m = /^(.*"src": )(\[[^\]]*\])(.*)$/.exec(line);
    if (!m) return line;
    const next = [];
    let old = false;
    for (const s of JSON.parse(m[2])) {
        let to = s;
        if (s === 'assets/station/**') { old = true; to = 'station-ui/src/**'; }
        else if (s.startsWith('assets/station/')) {
            const name = s.slice('assets/station/'.length);
            if (!Object.prototype.hasOwnProperty.call(TO, name)) throw new Error('no mapping for ' + s);
            to = TO[name];
            if (to !== s) old = true;
        }
        if (to && !next.includes(to)) next.push(to);
    }
    if (old && !next.includes('assets/station-v2/**')) next.push('assets/station-v2/**');
    return m[1] + JSON.stringify(next).replace(/","/g, '", "') + m[3];
});
fs.writeFileSync(file, lines.join('\n'));
```

Run it:

```
node .fankeel/build/task-20261116T163417/scratch/y/render.js F:/ymlab/fankeel && git diff --stat .fankeel/render.json
```

The diff is `1 file changed, 48 insertions(+), 48 deletions(-)`: the 48 targets that named a file under assets/station/. Every line keeps its shape.

In `.fankeel/render.json`, line 3 (the `home` target) now reads:

```json
    { "name": "home", "url": "http://127.0.0.1:28888/#/", "src": ["station-ui/src/**", "lib/station.js", "scripts/station.js", "assets/station-v2/**"] },
```

In `.fankeel/render.json`, line 45 (the `f-board` target) now reads:

```json
    { "name": "f-board","url": "http://127.0.0.1:28890/f/f0c05000-0000-4000-8000-000000000004/gate", "src": ["lib/station.js", "scripts/station.js", "lib/board.js", "lib/board-look.js", "station-ui/src/components/Board.tsx", "station-ui/src/components/GatePage.tsx", "tests/fixtures/focus-station.js", "assets/station-v2/**"], "ready": "[data-block=\"board-pane\"] svg", "act": [{ "wait": 400 }, { "wait": 300 }] },
```

This prints `3`, the three docs-flow targets' `assets/station/flows.json`:

```
grep -o '"assets/station/[^"]*"' .fankeel/render.json | sort | uniq -c
```

5. The two guide pages' frontmatter. Only the path changes.

In `docs/01-guide/station.md`, line 4 becomes:

```md
source_of_truth: docs/90-agent/reference/station.md, station-ui/src/App.tsx, lib/station.js, lib/desktop.js
```

In `docs/01-guide/tailscale-setup.md`, line 4 becomes:

```md
source_of_truth: lib/tailscale.js, lib/remote.js, lib/peers.js, scripts/station.js, station-ui/src/components/Mobile.tsx, docs/01-guide/station.md, docs/01-guide/profile.md
```

6. Run it and watch it pass, with the tests that read the two guide pages:

```
node --test tests/render-json-repo.test.js tests/phone-docs.test.js tests/weekly-skill.test.js tests/notify-gone-guide.test.js tests/phone-cli.test.js tests/profile-confirm.test.js tests/tailscale.test.js
```

All pass. `grep -n "assets/station/" docs/01-guide/station.md docs/01-guide/tailscale-setup.md` prints nothing.

7. Commit: `git add .fankeel/render.json tests/render-json-repo.test.js docs/01-guide/station.md docs/01-guide/tailscale-setup.md`. Message: `docs(station): render targets and guide sources name station v2`.

## Task 2: The reference station page's first half, the gate layout page and the UI guide

**Files:**
- Modify: `docs/90-agent/reference/station.md:1-904` — every citation of an old file above the `### Filtering, and the two views` heading (:905) is repointed. 66 citations, among them the `source_of_truth` line.
- Modify: `docs/90-agent/reference/gate-layout.md:1-10` — the `source_of_truth` line (:4) and the sentence at :9 that names `gate-frame.css` and `tests/station-gate-layout.test.js`
- Modify: `docs/90-agent/reference/ui-guide.md:1-5` — the `source_of_truth` line (:4)
- Test: `tests/gate-layout-doc.test.js` — the `source_of_truth` match at :26
- Test: `tests/ui-guide-page.test.js` — the `source_of_truth` match at :13
- Read: `scripts/docs-check.js` — `scan` and the checks at `:356`, `:370-385`, `:418-427`
- Read: `lib/refs.js` — `resolveRef` (`:30-45`)
- Read: `docs/90-agent/plans/2026-11-17-station-react-x-cutover.md` — Task 3's `Delete:` list, which the check reads

**Interfaces:**
- Consumes: `station-ui/src/components/Session.tsx` and the other page files of the 共用介面 頁元件 row; `station-ui/src/lib/detail.ts` (B2); `station-ui/src/components/Shell.tsx` (A); `station-ui/src/components/Palette.tsx` (H1); `station-ui/src/lib/model.js` (A); `station-ui/src/components/GatePage.tsx` (L1) and `station-ui/src/components/Mobile.tsx` (K1) in the two `source_of_truth` lines. The citations name these by path only.
- Produces: `.fankeel/build/task-20261116T163417/scratch/y/sim.js` and `repoint.js`, which Task 3 runs again. They are scratch files. If Task 3 runs in a fresh checkout, it writes them from its own steps.

**Flows:** none — documentation and render targets; no screen changes.

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Write the check. This script is a tool for this step, not a file of the repository. Write it to `.fankeel/build/task-20261116T163417/scratch/y/sim.js`:

```text
'use strict';
// docs-check as it will read once group X has run: every `Delete:` path of X's plan reads as gone.
// Prints only the findings the deletions add in the pages named; exit 1 when there is one.
//   node sim.js <repo root> <x plan> <page>...
const fs = require('node:fs');
const path = require('node:path');
const [root, plan, ...pages] = process.argv.slice(2);
const gone = new Set(fs.readFileSync(plan, 'utf8').split('\n')
    .map((l) => /^- Delete: `([^`]+)`/.exec(l)).filter(Boolean).map((m) => m[1]));
const relOf = (p) => path.relative(root, path.resolve(String(p))).split(path.sep).join('/');
let deleting = false;
const isGone = (p) => deleting && gone.has(relOf(p));
const exists = fs.existsSync;
const read = fs.readFileSync;
fs.existsSync = (p) => (isGone(p) ? false : exists(p));
fs.readFileSync = function (p, ...rest) {
    if (typeof p === 'string' && isGone(p)) throw Object.assign(new Error('ENOENT: ' + p), { code: 'ENOENT' });
    return read.call(this, p, ...rest);
};
const { scan } = require(path.join(root, 'scripts', 'docs-check.js'));
const key = (f) => f.file + ' ' + f.tag + ' ' + f.what;
const mine = (r) => r.findings.filter((f) => pages.includes(f.file));
const before = new Set(mine(scan(root)).map(key));
deleting = true;
const added = mine(scan(root)).filter((f) => !before.has(key(f)));
for (const f of added) console.log(f.file + ':' + f.line + '  ' + f.tag + '  ' + f.what);
console.log(added.length + ' finding(s) the ' + gone.size + ' deletions add in ' + pages.length + ' page(s)');
process.exitCode = added.length ? 1 : 0;
```

2. Run it and watch it fail:

```
cd F:/ymlab/fankeel && node .fankeel/build/task-20261116T163417/scratch/y/sim.js F:/ymlab/fankeel docs/90-agent/plans/2026-11-17-station-react-x-cutover.md docs/90-agent/reference/station.md docs/90-agent/reference/gate-layout.md docs/90-agent/reference/ui-guide.md
```

The last line is `138 finding(s) the 279 deletions add in 3 page(s)`: 136 in `station.md` (`gone` for each old path, plus `orphan` for `goneNote()`, `registryNote()`, `stored()`, `modelKey()`, `homeRows()`, `drawDetail()` and `openSections()`, which only the old page declared) and 2 in `gate-layout.md`. `ui-guide.md` has none: its only old paths are in the frontmatter, which docs-check does not read. The exit code is 1. The 13 findings these pages already had at e9a7cd3e7 (`moved` lines into `lib/`) are in both runs, so the check does not print them.

3. Write the repointer. This script is a tool for this step, not a file of the repository. Write it to `.fankeel/build/task-20261116T163417/scratch/y/repoint.js`:

```text
'use strict';
// Repoints every `assets/station/<old file>` citation in one page at the station v2 file that
// replaced it (the 頁元件 row of docs/90-agent/plans/2026-11-17-station-react-index.md).
//   node repoint.js <page> before|from <anchor line>
// `before` rewrites the lines above the anchor line, `from` the anchor line and everything below it.
const fs = require('node:fs');
const [page, part, anchor] = process.argv.slice(2);
const C = 'station-ui/src/components/';
const TO = {
    'board-edit.css': C + 'Board.tsx', 'board-edit.js': C + 'Board.tsx',
    'chart.js': C + 'Spend.tsx', 'days-page.css': C + 'Spend.tsx', 'days-page.js': C + 'Spend.tsx',
    'spend-kinds.js': C + 'Spend.tsx', 'spend-panel.js': C + 'Spend.tsx', 'spend-range.js': C + 'Spend.tsx', 'spend-talk.js': C + 'Spend.tsx',
    'detail-html.js': 'station-ui/src/lib/detail.ts',
    'diagram.css': C + 'Docs.tsx', 'diagram.js': C + 'Docs.tsx', 'docs-page.css': C + 'Docs.tsx', 'docs-page.js': C + 'Docs.tsx',
    'dispatch-table.js': C + 'SessionTabs.tsx', 'session-dispatch.css': C + 'SessionTabs.tsx', 'session-dispatch.js': C + 'SessionTabs.tsx',
    'session-talk.css': C + 'SessionTabs.tsx', 'session-talk.js': C + 'SessionTabs.tsx', 'talk-acts.js': C + 'SessionTabs.tsx',
    'session-body.js': C + 'Session.tsx', 'session-page.css': C + 'Session.tsx', 'session-page.js': C + 'Session.tsx',
    'float.js': C + 'GateDrawer.tsx',
    'focus-page.js': C + 'GatePage.tsx', 'gate-frame.css': C + 'GatePage.tsx', 'gate-frame.js': C + 'GatePage.tsx', 'gate-tab.js': C + 'GatePage.tsx',
    'fmt.js': 'station-ui/src/lib/model.js',
    'index.html': 'assets/station-v2/index.html',
    'list-page.js': C + 'List.tsx', 'list-state.js': C + 'List.tsx',
    'live-page.css': C + 'Live.tsx', 'live-page.js': C + 'Live.tsx',
    'mobile.css': C + 'Mobile.tsx', 'mobile.js': C + 'Mobile.tsx',
    'nav.js': C + 'Shell.tsx', 'search.js': C + 'Palette.tsx',
    'project-page.css': C + 'Project.tsx', 'project-page.js': C + 'Project.tsx',
    'projects-page.css': C + 'Projects.tsx', 'projects-page.js': C + 'Projects.tsx',
    'remote-card.js': C + 'Settings.tsx',
    'sessions-page.css': C + 'Sessions.tsx', 'sessions-page.js': C + 'Sessions.tsx',
    'settings-detail.css': C + 'Settings.tsx', 'settings-detail.js': C + 'Settings.tsx', 'settings-page.css': C + 'Settings.tsx',
    'settings-page.js': C + 'Settings.tsx', 'settings-steps.css': C + 'Settings.tsx', 'settings-steps.js': C + 'Settings.tsx',
    'station.js': 'station-ui/src/App.tsx', 'sw.js': 'scripts/station.js',
    'weekly-page.css': C + 'Weekly.tsx', 'weekly-page.js': C + 'Weekly.tsx',
    'dash.js': null, 'i18n.js': null, 'tip.css': null, 'tip.js': null,
};
const has = (name) => Object.prototype.hasOwnProperty.call(TO, name);
const PATHISH = /^(?:\.\/)?[\w.-]+\/[\w./-]+(?::\d+(?:[-–]\d+)?)?$/;
// `assets/station/<old>[:N[-M]]`, then, after a comma, the span that quoted the old line.
const CITE = /`assets\/station\/([\w.-]+)(:\d+(?:[-–]\d+)?)?`(,\s*`([^`\n]{2,120})`)?/g;

function repoint(text) {
    // Looped: a citation right after another is first read as that one's quote, and kept.
    let before;
    do {
        before = text;
        text = text.replace(CITE, (all, name, line, quote, inner) => {
            if (!has(name)) return all;
            const dropQuote = Boolean(quote && line && !PATHISH.test(inner.trim()));
            return (TO[name] ? '`' + TO[name] + '`' : '') + (quote && !dropQuote ? quote : '');
        });
    } while (text !== before);
    // The frontmatter's source_of_truth names files bare, comma-separated.
    text = text.replace(/^(source_of_truth: )(.*)$/m, (all, head, list) => {
        const kept = [];
        for (const item of list.split(/,\s*/)) {
            const m = /^assets\/station\/([\w.-]+)$/.exec(item);
            const to = m && has(m[1]) ? TO[m[1]] : item;
            if (to && !kept.includes(to)) kept.push(to);
        }
        return head + kept.join(', ');
    });
    // Two citations of one file side by side (`a`; `a` or `a`, `a` or `a` and `a`) read as one.
    do {
        before = text;
        text = text.replace(/`([\w./-]+)`(?:;|,| and)(\s*)`\1`/g, '`$1`');
    } while (text !== before);
    // A citation dropped whole leaves a separator, or an empty pair of parentheses after a space.
    text = text.replace(/\(; /g, '(').replace(/; \)/g, ')').replace(/ \(\)/g, '');
    // Names only the old page declared keep their name and lose the `()` docs-check reads as a claim.
    return text.replace(/`(drawDetail|openSections|goneNote|registryNote|stored|modelKey|homeRows)\(\)`/g, '`$1`');
}

const text = fs.readFileSync(page, 'utf8');
const lines = text.split('\n');
const at = lines.indexOf(anchor);
if (at < 0) throw new Error('no line reads ' + JSON.stringify(anchor) + ' in ' + page);
const head = lines.slice(0, at).join('\n');
const tail = lines.slice(at).join('\n');
const next = part === 'before' ? repoint(head) + '\n' + tail : head + '\n' + repoint(tail);
fs.writeFileSync(page, next);
console.log((text.split('`assets/station/').length - next.split('`assets/station/').length) + ' citation(s) repointed or dropped in ' + page);
```

Run it on the first half:

```
node .fankeel/build/task-20261116T163417/scratch/y/repoint.js docs/90-agent/reference/station.md before "### Filtering, and the two views"
```

It prints `66 citation(s) repointed or dropped in docs/90-agent/reference/station.md`. The heading moves from :905 to :893, because joined citations take 12 lines out. `git diff --word-diff docs/90-agent/reference/station.md` shows only backticked spans changing above :893, plus the `source_of_truth` line. That line now reads `…, lib/replay.js, station-ui/src/App.tsx, lib/docsearch.js, …`.

4. The gate layout page: its test first, then the frontmatter and line 9.

In `tests/gate-layout-doc.test.js`, line 26 becomes:

```js
    assert.match(doc, /source_of_truth: station-ui\/src\/components\/GatePage\.tsx/);
```

It replaces this text, which occurs once:

```text
    assert.match(doc, /source_of_truth: assets\/station\/gate-frame\.css/);
```

Run it and watch it fail:

```
node --test tests/gate-layout-doc.test.js
```

`the doc is a current reference page with the four-level table` fails on the `source_of_truth` match. The other two pass.

In `docs/90-agent/reference/gate-layout.md`, line 4 becomes:

```md
source_of_truth: station-ui/src/components/GatePage.tsx, lib/handoff.js, lib/stages.js
```

It replaces this text, which occurs once:

```text
source_of_truth: assets/station/gate-frame.css, assets/station/gate-frame.js, lib/handoff.js, lib/stages.js
```

In `docs/90-agent/reference/gate-layout.md`, line 9 becomes:

```md
station 的 gate 頁（`/#/s/<id>/gate`）與 AskUserQuestion 的題目共用同一套層次：人先看到題目，再看到有哪些選項，再讀每個選項的說明。下表是唯一的數字來源；舊頁的 gate 框照它排，那一頁在 station 換成 React 時刪除，`station-ui/src/components/GatePage.tsx` 還沒有照這張表對過。
```

It replaces this text, which occurs once:

```text
station 的 gate 頁（`/f/<id>/gate`）與 AskUserQuestion 的題目共用同一套層次：人先看到題目，再看到有哪些選項，再讀每個選項的說明。下表是唯一的數字來源；`assets/station/gate-frame.css` 照它排，`tests/station-gate-layout.test.js` 讀它比對。
```

The L1 plan names none of `.gt-q`, `.gt-l`, `.gq-cd`, which is why the sentence says the v2 page has not been matched to the table yet.

5. The UI guide: its test first, then the frontmatter. The page body names no old file.

In `tests/ui-guide-page.test.js`, line 13 becomes:

```js
    assert.match(text, /^---\nstatus: current\nlast_verified: \d{4}-\d{2}-\d{2}\nsource_of_truth: [^\n]*station-ui\/src\/components\/Mobile\.tsx/);
```

It replaces this text, which occurs once:

```text
    assert.match(text, /^---\nstatus: current\nlast_verified: \d{4}-\d{2}-\d{2}\nsource_of_truth: [^\n]*assets\/station\/mobile\.css/);
```

Run it and watch it fail:

```
node --test tests/ui-guide-page.test.js
```

`ui-guide: frontmatter names its status, date and sources` fails. The other two pass.

In `docs/90-agent/reference/ui-guide.md`, line 4 becomes:

```md
source_of_truth: station-ui/src/components/Mobile.tsx
```

It replaces this text, which occurs once:

```text
source_of_truth: assets/station/mobile.css, assets/station/mobile.js
```

`last_verified` stays: the guide's content was not checked again, only the files it describes moved.

6. Run the check and watch the two small pages pass. The station page's second half is Task 3's:

```
node .fankeel/build/task-20261116T163417/scratch/y/sim.js F:/ymlab/fankeel docs/90-agent/plans/2026-11-17-station-react-x-cutover.md docs/90-agent/reference/station.md docs/90-agent/reference/gate-layout.md docs/90-agent/reference/ui-guide.md
```

The last line is `69 finding(s) the 279 deletions add in 3 page(s)`, and every finding line is `docs/90-agent/reference/station.md:<n>` with `<n>` ≥ 893. None is in `gate-layout.md` or `ui-guide.md`. Then run the tests that read these three pages:

```
node --test tests/station-doc.test.js tests/station-phone.test.js tests/station-token-docs.test.js tests/station-board.test.js tests/gatereport.test.js tests/notify-gone-reference.test.js tests/record-docs.test.js tests/gate-layout-doc.test.js tests/ui-guide-page.test.js tests/idle-compaction-doc.test.js tests/localdir.test.js tests/archive-cited.test.js
```

All pass.

7. Commit: `git add docs/90-agent/reference/station.md docs/90-agent/reference/gate-layout.md docs/90-agent/reference/ui-guide.md tests/gate-layout-doc.test.js tests/ui-guide-page.test.js`. Message: `docs(station): repoint old-page citations, first half`.

## Task 3: The reference station page's second half, the improvement brief and the subagents reference

**Files:**
- Modify: `docs/90-agent/reference/station.md:893-1780` — the lines from `### Filtering, and the two views` to the end, as Task 2 leaves them (905-1792 at e9a7cd3e7). 66 citations are repointed, and five paragraphs are rewritten by hand: the `labels` fixtures, the served files, `/` and `/f` under v2, `/m` and `/sw.js`, the language.
- Modify: `docs/90-agent/reference/improvement-brief.md:705-740` — the two old-page spans at :708 and :738 lose their backticks, and the 補記 at :712-716 gets one line
- Modify: `docs/90-agent/reference/subagents.md:775-775` — the `live-page.js` citation at :775
- Read: `scripts/docs-check.js` — `scan`
- Read: `docs/90-agent/plans/2026-11-17-station-react-x-cutover.md` — Task 1's `SERVED`, `v2Phone`, `SW` and `/f/<id>/<tab>` redirect, which the rewritten paragraphs describe; Task 3's `Delete:` list, which the check reads
- Read: `hooks/pane-lang.ts` — `:3`, the Pane reads `ui.lang`
- Read: `lib/mobile.js` — `shell()`, which X Task 2 deletes, and `manifest()`, `icon()`, which stay
- Read: `scripts/station.js` — `SERVED`, `TYPES`, the `/m` and `/sw.js` routes the rewritten paragraphs name; X changes them after Y

**Interfaces:**
- Consumes: Task 2's `docs/90-agent/reference/station.md` with the first half repointed and `### Filtering, and the two views` at :893; the 共用介面 row 「JSON 端點與 `/`、`/m`」 (X) for what `/`, `/m` and `/f/<id>/<tab>` answer; the 共用介面 row `/station/vendor/jsqr.js` (X) for `SERVED`
- Produces: none

**Flows:** none — documentation and render targets; no screen changes.

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Check that the scratch check is there. Task 2 wrote it. If `.fankeel/build/task-20261116T163417/scratch/y/sim.js` is missing, write it again. In it, the `Delete:` paths of X's plan read as gone, the findings the deletions add are printed, and the exit code is 1 when there is one:

```text
'use strict';
// docs-check as it will read once group X has run: every `Delete:` path of X's plan reads as gone.
// Prints only the findings the deletions add in the pages named; exit 1 when there is one.
//   node sim.js <repo root> <x plan> <page>...
const fs = require('node:fs');
const path = require('node:path');
const [root, plan, ...pages] = process.argv.slice(2);
const gone = new Set(fs.readFileSync(plan, 'utf8').split('\n')
    .map((l) => /^- Delete: `([^`]+)`/.exec(l)).filter(Boolean).map((m) => m[1]));
const relOf = (p) => path.relative(root, path.resolve(String(p))).split(path.sep).join('/');
let deleting = false;
const isGone = (p) => deleting && gone.has(relOf(p));
const exists = fs.existsSync;
const read = fs.readFileSync;
fs.existsSync = (p) => (isGone(p) ? false : exists(p));
fs.readFileSync = function (p, ...rest) {
    if (typeof p === 'string' && isGone(p)) throw Object.assign(new Error('ENOENT: ' + p), { code: 'ENOENT' });
    return read.call(this, p, ...rest);
};
const { scan } = require(path.join(root, 'scripts', 'docs-check.js'));
const key = (f) => f.file + ' ' + f.tag + ' ' + f.what;
const mine = (r) => r.findings.filter((f) => pages.includes(f.file));
const before = new Set(mine(scan(root)).map(key));
deleting = true;
const added = mine(scan(root)).filter((f) => !before.has(key(f)));
for (const f of added) console.log(f.file + ':' + f.line + '  ' + f.tag + '  ' + f.what);
console.log(added.length + ' finding(s) the ' + gone.size + ' deletions add in ' + pages.length + ' page(s)');
process.exitCode = added.length ? 1 : 0;
```

2. Run it and watch it fail:

```
cd F:/ymlab/fankeel && node .fankeel/build/task-20261116T163417/scratch/y/sim.js F:/ymlab/fankeel docs/90-agent/plans/2026-11-17-station-react-x-cutover.md docs/90-agent/reference/station.md docs/90-agent/reference/improvement-brief.md docs/90-agent/reference/subagents.md
```

The last line is `73 finding(s) the 279 deletions add in 3 page(s)`. 69 are in `station.md` at :893 and below: 66 old paths, plus `tests/station-view.test.js`, `tests/station-diagram.test.js` and `tests/station-i18n.test.js`, which X also deletes. 3 are in `improvement-brief.md` and 1 is in `subagents.md`.

3. Repoint the second half. Use `.fankeel/build/task-20261116T163417/scratch/y/repoint.js` from Task 2 step 3. If it is missing, write it again from that step's fence, byte for byte (the mapping is the 頁元件 row's). Then:

```
node .fankeel/build/task-20261116T163417/scratch/y/repoint.js docs/90-agent/reference/station.md from "### Filtering, and the two views"
```

It prints `66 citation(s) repointed or dropped in docs/90-agent/reference/station.md`. The two `quota-share.js` citations and the `station.css` ones stay, because those files stay.

4. Five paragraphs by hand, in `docs/90-agent/reference/station.md` below :893. Each `md` fence is the new text, and the `text` fence after it is the text it replaces.

The `labels` paragraph (the fixtures' test goes with X):

In `docs/90-agent/reference/station.md`, it becomes:

```md
`labels` folds those into one card before it computes a tail, because they
are one directory spelled two ways. A nested root separates on its own and
always did.
```

It replaces this text, which occurs once:

```text
`labels` folds those into one card before it computes a tail, because they
are one directory spelled two ways; `tests/station-view.test.js` carries both
fixtures, the one that must merge and the nested root that must not. A nested
root separates on its own and always did.
```

The served files. X Task 1 makes `SERVED` the decoder and `flows.json` only.

In `docs/90-agent/reference/station.md`, the 15 lines from the two shown after this fence down to and including the line `reachable by url.` become:

```md
`serve` answers two files from `assets/station/` by name — `SERVED` in
`scripts/station.js`: `vendor/jsqr.js`, the QR decoder the phone's scanner loads, and
`flows.json`, served as `application/json; charset=utf-8` (`TYPES` in
`scripts/station.js`). `scripts/flows.js` generates `flows.json`, and `EMITTED` in `lib/station.js` also
writes it under `station/`; until it exists, it holds the empty shape
`{"version":1,"route":"","stages":{}}`.
The old page's scripts and stylesheets went when station v2 took `/`. Any other name under the
station path is a 404, so nothing else in the plugin directory is reachable by url.
```

The first two of the 15 lines it replaces:

```text
`serve` answers a fixed list of files from `assets/station/` — `STATIC` in
`scripts/station.js`: `station.js`, `station.css`, `i18n.js`, the five spend modules
```

The v2 paragraph's last sentence:

In `docs/90-agent/reference/station.md`, it becomes:

```md
read on `/v2` (the station-v2 plan defers the switch). `/` answers what `/v2` answers, `/m` is the
same page with `app.css` and `app.js` inlined, and `/f/<id>/<tab>` is a 303 to `/#/s/<id>/<tab>`,
the v2 session page on that tab.
```

It replaces this text, which occurs once:

```text
read on `/v2` (the station-v2 plan defers the switch). `/`, `/m` and `/f/<id>/*` are unchanged by v2.
```

The phone page and its worker (X Task 1 `v2Phone` and `SW`; X Task 2 deletes `lib/mobile.js` `shell()`):

In `docs/90-agent/reference/station.md`, it becomes (the trailing space stays, the sentence goes on with `/m/manifest.webmanifest`):

```md
`/m` is its page: station v2 with
`app.css` and `app.js` inlined, so a phone that has not paired can still load it,
and `App` draws `Mobile` on that path; 
```

It replaces this text, which occurs once:

```text
`/m` is its page, the shell
`lib/mobile.js` builds (`shell()`), which loads `station.css`, `mobile.css` and
`mobile.js`; 
```

In `docs/90-agent/reference/station.md`, it becomes:

```md
`/sw.js` is `SW` in `scripts/station.js`, served from the root with
`service-worker-allowed: /` so it can cache `/m`, its manifest and its icon; and
```

It replaces this text, which occurs once:

```text
`/sw.js` is `scripts/station.js`, served from the root with
`service-worker-allowed: /` so it can cache the shell; and
```

The language paragraph.

In `docs/90-agent/reference/station.md`, the 19 lines from the one shown after this fence down to and including `bar, the crumbs and the masthead carry no CJK character.` become:

```md
The page speaks 繁中 only. Station v2's strings are zh-TW and its top bar shows a fixed 繁中
label; it does not read `ui.lang`. The machine profile's `ui.lang` is still the key the Pane
reads (`hooks/pane-lang.ts`).
```

The first of the 19 lines it replaces, as step 3 leaves it:

```text
The page speaks 繁中 or English. Every string
```

`station.lang` is still on the page (the `localStorage` paragraph names it), so the station doc test (tests/station-doc.test.js) keeps finding it.

5. The improvement brief records one day in September 2026. Its sentences stay, and the two old-page spans lose their backticks, so they stay as a record and stop being claims. In `docs/90-agent/reference/improvement-brief.md`, line 708 becomes:

```md
**今天的樣子**：station 是靜態 shell（assets/station/index.html + station.js）讀
```

It replaces this text, which occurs once:

```text
**今天的樣子**：station 是靜態 shell（`assets/station/index.html` + `station.js`）讀
```

Line 738 lists the files that section expected to touch.
The two old ones lose their backticks the same way.

In `docs/90-agent/reference/improvement-brief.md`, line 738 becomes:

```md
**會碰的檔**：assets/station/station.js、assets/station/index.html、
```

It replaces this text, which occurs once:

```text
**會碰的檔**：`assets/station/station.js`、`assets/station/index.html`、
```

The 補記 that already explains why the file names were kept resolvable
gets one line saying why they are no longer code spans.

In `docs/90-agent/reference/improvement-brief.md`, after the line `> 不動，它記的是那個時點。` (:716), add:

```md
>
> **補記（2026-11-17）**：舊頁在 station 換成 React 時刪除，上面兩個舊頁檔名因此拿掉程式碼標記，
> 只留作當天的紀錄。
```

6. The subagents reference.

In `docs/90-agent/reference/subagents.md`, line 775, it becomes:

```md
`#/live` page in `station-ui/src/components/Live.tsx`).
```

It replaces this text, which occurs once:

```text
`#/live` page in `assets/station/live-page.js`).
```

C's `agentsOf` draws the running subagents of a live row (C plan, Task 1), so the sentence still holds.

7. Run it and watch it pass, over every page Y owns:

```
node .fankeel/build/task-20261116T163417/scratch/y/sim.js F:/ymlab/fankeel docs/90-agent/plans/2026-11-17-station-react-x-cutover.md docs/01-guide/station.md docs/01-guide/tailscale-setup.md docs/90-agent/reference/station.md docs/90-agent/reference/gate-layout.md docs/90-agent/reference/improvement-brief.md docs/90-agent/reference/sources.md docs/90-agent/reference/subagents.md docs/90-agent/reference/ui-guide.md skills/fankeel-design/design-guide.md
```

It prints `0 finding(s) the 279 deletions add in 9 page(s)` and exits 0. `docs/01-guide/profile.md` is S2's and is not in the list. This command lists only `station.css` (9 spans, one bare and eight with a line), `quota-share.js` (2) and the bare directory (1), all of which stay:

```
grep -o '`assets/station/[^`]*`' docs/90-agent/reference/station.md | sort | uniq -c
```

```
node --test tests/station-doc.test.js tests/station-phone.test.js tests/station-token-docs.test.js tests/station-board.test.js tests/gatereport.test.js tests/notify-gone-reference.test.js tests/record-docs.test.js tests/docs-check.test.js tests/skills.test.js tests/cjk-docs.test.js tests/agents.test.js tests/away-reference.test.js tests/inflight-text.test.js tests/surface-threshold-subagents.test.js
```

All pass.

8. Commit: `git add docs/90-agent/reference/station.md docs/90-agent/reference/improvement-brief.md docs/90-agent/reference/subagents.md`. Message: `docs(station): repoint old-page citations, second half`.

## Coverage

| promise | task |
|---|---|
| against the map: 取代 `2026-11-12-station-react-v2.md` 的「舊頁留在 `/` 直到追上」——追上了，`/` 換 React | Task 3 (the reference page's v2 paragraph says `/` answers what `/v2` answers); the decision page itself is X's |
| 取代 `2026-10-12-fankeel-panel.md` 的「輸入框上方兩行」與 `2026-10-15-pane-svg.md` 的 band 條 | struck — the Band is P2's; no page Y owns cites a Band file X deletes |
| index row Y: 文件與 render.json 不再指向要刪的舊頁 | Task 1 (render.json, guide frontmatter), Task 2 and Task 3 (every reference citation; the check over all nine pages in Task 3 step 7) |
| index build order: Y 把兩個釘住舊路徑的測試改成 v2 | Task 2 steps 4 and 5 (`tests/gate-layout-doc.test.js:26`, `tests/ui-guide-page.test.js:13`, and the two pages' `source_of_truth`) |
