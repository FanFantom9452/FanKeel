---
status: current
---

# TODO patrol 4 Implementation Plan

**Goal:** close the five entries the survey marked `do now` (guard-16, worktree-2, station-93, station-94, build-17) and the three the user ruled on at the survey gate (away-8, preanswer-1, flaky-5), each ending in a test that goes red to green, except build-17, which ends in a re-measurement written into its entry.
**Architecture:** every fix is a small edit in the file that already owns the behaviour, with its own test file: `lib/guard.js` for the pre-answer file stop, `scripts/task.js` for the worktree choice, `assets/station/station.css` and `assets/station/settings-detail.css` for the two layouts, `lib/registry.js` plus `hooks/gate.js` for the two pre-answer rulings, `tests/serve.test.js` for the flaky test. Tasks 6 and 7 both touch `lib/registry.js` on disjoint lines and run one after the other.
**Tech Stack:** Node >=22.13, zero dependencies, `node --test`; station pages are ES5 IIFEs and plain CSS with no build step; browser tests carry `@slow` and skip without a Chromium-family browser.
**Spec:** ../records/task-20261110T211738/survey.md

The route has no design stage: the survey report and each `docs/90-agent/todo/<id>.md` are the spec, and "promise" below is a TODO id with its 完成條件.

User rulings at the survey gate (registry notes):

- away-8: `awayAnswers` also answers the stages a `Back to` brings the task into again.
- preanswer-1: a gate whose first option is `Back to <Stage>` is pre-answered, at most once per stage; the second one is asked.
- flaky-5: chase it in this plan.

## Global Constraints

Generated 2026-11-11 from `node F:/ymlab/fankeel-dist/scripts/map.js` (HEAD d6e8a0107), `CONTRIBUTING.md`, `package.json` and the tests named beside each line.

- There is no `CLAUDE.md` and no `AGENTS.md` in this repository; `CONTRIBUTING.md` holds the conventions.
- `package.json`: `"engines": {"node": ">=22.13"}`, version `0.205.0`, no `dependencies` and no `devDependencies`. Add none.
- `npm test` is `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`; `npm run test:fast` adds `--test-skip-pattern=@slow`. An implementer runs only its own test file with `node --test <file>`; the whole suite runs at verify.
- Browser tests carry `@slow` in the name and `{ skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }`; on this machine they only run with `FANKEEL_BROWSER` set to chrome.exe's full path.
- `CONTRIBUTING.md`: every exported name needs an importer, and a new file has to be staged (`git add`) before `tests/source.test.js` sees it. `scripts/version.js` moves the version at land, never in a task.
- `lib/plantasks.js`: `READ_CAP = 1500`, `FILE_CAP = 3`. Over 1500 lines today: `assets/station/station.css` (2347) and `scripts/task.js` (1992), so a `Modify:` of either carries a line range.
- Indentation: `lib/`, `hooks/`, `scripts/` and most tests use four spaces; `tests/away-leave.test.js` and `tests/task-worktree.test.js` use two, and edits inside them keep two.
- `lib/` is pure and never reaches into `scripts/` or `hooks/` (`CONTRIBUTING.md` Scope table).

## Risks

- `awayAnswers` answering every stage (Task 6) removes "no answer" as a brake on a verify → build loop — Task 7 — Task 7's counter is the brake, and Task 7 runs after Task 6 so its test sees the widened answers.
- Another test may assert the old `awayAnswers` slice — Task 6 — first step greps `tests/` for `awayAnswers(` and updates each assertion that encodes the slice.
- The station-94 culprit is inferred from CSS, not measured — Task 4 — its first step runs the probe with a measuring function before any CSS changes.
- The station-93 wrap changes the mast's fixed 76px height (`assets/station/station.css:1372`) — Task 3 — `grep -n 76px` showed no other rule depends on it; the real-page 305px test must stay green.
- flaky-5's cause is inferred (the tap holds only the assertion diff) — Task 8 — the fix makes the test wait on the listener answering its own probe, and the proof is 24 parallel runs.

## Task 1: Pre-answer stop covers the session record (guard-16)

**Files:**
- Modify: `lib/guard.js:720-732` — `PROFILE_PATH` also matches `.fankeel/sessions/<id>.json`
- Read: `tests/guard-rules-file.test.js` — the harness copied
- Test: `tests/guard-rules-session.test.js`

**Interfaces:**
- Consumes: `preanswerFileStop(data, file)` and `STOP_PREFIX` from `lib/guard.js`, unchanged signatures.
- Produces: none.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. Create `tests/guard-rules-session.test.js`:

In `tests/guard-rules-session.test.js`, write:

```js
'use strict';
// guard-16: while pre-answered, an Edit or Write onto this task's own session record is the
// same `rules` stop as one onto profile.json — the record holds preanswer.rules.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { preanswerFileStop, STOP_PREFIX } = require('../lib/guard.js');
const GUARD = path.join(__dirname, '..', 'hooks', 'guard.js');
const MINE = 'aaaaaaaa-0000-4000-8000-000000000016';
const PRE = { preanswer: { answers: { build: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1, rules: [] } };
function seed(over) {
    const root = tmp('fankeel-guard-rules-session-');
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify(Object.assign({
        task: 't', stage: 'build', active: true, started: '2026-09-19T09:30:12.345Z',
        updated: new Date().toISOString(), configDir: tmp('fankeel-cfg-'),
    }, over)) + '\n');
    return root;
}
function tool(root, name, file) {
    const input = name === 'Write' ? { file_path: file, content: '{}\n' } : { file_path: file, old_string: '"rules":[]', new_string: '"rules":["allow push ."]' };
    const out = execFileSync(process.execPath, [GUARD], {
        input: JSON.stringify({ session_id: MINE, cwd: root, tool_name: name, tool_input: input }),
        encoding: 'utf8', windowsHide: true,
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
    }).trim();
    return out ? JSON.parse(out) : {};
}
test('pre-answered: Edit/Write onto the session record asks like the rules stop', () => {
    for (const name of ['Edit', 'Write']) {
        const root = seed(PRE);
        const out = tool(root, name, path.join(root, '.fankeel', 'sessions', MINE + '.json')).hookSpecificOutput;
        assert.ok(out, name + ' printed nothing');
        assert.equal(out.permissionDecision, 'ask', name);
        assert.ok(out.permissionDecisionReason.startsWith(STOP_PREFIX), name);
    }
});
test('relative path stops; no pre-answer or another file says nothing', () => {
    assert.equal(tool(seed(PRE), 'Edit', '.fankeel/sessions/' + MINE + '.json').hookSpecificOutput.permissionDecision, 'ask');
    assert.ok(preanswerFileStop(PRE, 'C:\\p\\.fankeel\\sessions\\x.json').startsWith(STOP_PREFIX));
    assert.deepEqual(tool(seed({}), 'Write', '.fankeel/sessions/' + MINE + '.json'), {});
    assert.equal(preanswerFileStop(PRE, '.fankeel/sessions/x.txt'), null);
    assert.equal(preanswerFileStop(PRE, 'docs/sessions/x.json'), null);
});
```

2. Run `node --test tests/guard-rules-session.test.js` and watch the first test fail (`printed nothing`).
3. Write the implementation. In `lib/guard.js`, replace the guard-14 comment and `PROFILE_PATH` (lines 724-728):

In `lib/guard.js`, the block above `function preanswerFileStop` becomes:

```js
// guard-14: an Edit or Write onto a profile file — the project's .fankeel/profile.json or the machine's
// <configDir>/fankeel/profile.json (lib/profile.js PROJECT_FILE, MACHINE_FILE) — is the shell's `rules`
// stop by another tool. A tool call names no key, so every such write while pre-answered stops, and no
// allow line excuses it, as for the shell.
// guard-16: the same holds for a session record, .fankeel/sessions/<id>.json, which carries
// preanswer.rules itself: rewriting it would change the rules the frozen snapshot was taken from.
const PROFILE_PATH = /(?:^|[\\/])\.?fankeel[\\/](?:profile\.json|sessions[\\/][^\\/]+\.json)$/i;
```

4. Run `node --test tests/guard-rules-session.test.js tests/guard-rules-file.test.js tests/guard-rules-snapshot.test.js` and watch all pass.
5. Commit: `fix(guard): pre-answer stop covers the session record`.

## Task 2: No fk worktree inside a Claude Desktop worktree (worktree-2)

**Files:**
- Modify: `scripts/task.js:685-700` — skip `openWorktree` when `data.checkout` is set
- Test: `tests/task-worktree.test.js`

**Interfaces:**
- Consumes: `registry.readSession(root, id)`; `data.checkout` as `scripts/task.js` sets it before this block.
- Produces: the line `worktree: not opened — already in <checkout>` on `task.js start`.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. Append to `tests/task-worktree.test.js` (two-space indent, the file's own `repo()`, `SCRIPT`, `A`):

In `tests/task-worktree.test.js`, append:

```js
test('a session in .claude/worktrees opens no fk worktree, so handoffs stay in its checkout @slow', () => {
  const dir = repo({ worktree: 'bounded' });
  const cfg = path.join(dir, 'cfg');
  const launch = path.join(dir, '.claude', 'worktrees', 'quirky-name');
  fs.mkdirSync(launch, { recursive: true });
  const out = execFileSync(process.execPath, [SCRIPT, 'start', '--session', A, '--task', 't', '--class', 'bounded', '--root', dir, '--claude-dir', cfg],
    { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg, CLAUDE_PROJECT_DIR: launch }) });
  const rec = registry.readSession(dir, A);
  assert.equal(rec.checkout, '.claude/worktrees/quirky-name', out);
  assert.equal(rec.worktree, undefined);
  assert.equal(fs.existsSync(path.join(dir, '.fankeel', 'worktrees')), false);
  assert.match(out, /worktree: not opened — already in \.claude\/worktrees\/quirky-name/);
});
```

2. Run `node --test tests/task-worktree.test.js` and watch it fail (`rec.worktree` is set). If `repo()` takes no options object, read its definition at the top of the file and pass the profile the way the neighbouring `worktree: 'bounded'` test does.
3. Write the implementation. In `scripts/task.js`, replace the `wantsWorktree` block (about lines 691-695):

In `scripts/task.js`, the block becomes:

```js
    if (profile.wantsWorktree(prof.values.worktree, cls || classForRoute(route))) {
        // worktree-2: already in a Claude Desktop worktree, handoffs live in data.checkout
        // (lib/handoff.js baseFor); a second fk/ tree would put survey.md where hooks/gate.js does not look.
        if (data.checkout) worktreeNote = 'worktree: not opened — already in ' + data.checkout;
        else {
            const made = openWorktree(root, projectRootFor(root, opts), id);
            if (made.worktree) data.worktree = made.worktree;
            else worktreeNote = 'worktree: not opened — ' + made.error;
        }
    }
```

4. Run `node --test tests/task-worktree.test.js tests/handoff-worktree.test.js` and watch both pass.
5. Commit: `fix(task): no fk worktree inside a .claude/worktrees checkout`.

## Task 3: Weekly title keeps its row at 305px (station-93)

**Files:**
- Modify: `assets/station/station.css:2014-2347` — a 480px mast-wrap rule after the 480px block, and the 599px `.appear` rule closes its own frame
- Test: `tests/station-header-css.test.js`

**Interfaces:**
- Consumes: none.
- Produces: none.

**Dispatch:** implementer, sonnet — the plan carries the CSS; transcription plus a source test and a real-page check.

1. Write the failing test. Append to `tests/station-header-css.test.js`:

In `tests/station-header-css.test.js`, append:

```js
test('at 305px the page title gets its own row and the language/theme frames close', () => {
    assert.match(CSS, /@media \(max-width:480px\)\{[^@]*:root\[data-style=keel\] \.mast \.crumbs\{order:7;flex:1 1 100%\}/);
    assert.match(CSS, /@media \(max-width:599px\)\{[^@]*header\.mast \.appear\{[^}]*border-radius:8px/);
    assert.match(CSS, /@media \(max-width:599px\)\{[^@]*header\.mast \.langsw\{border-radius:8px\}/);
});
```

2. Run `node --test tests/station-header-css.test.js` and watch it fail.
3. Write the implementation. In `assets/station/station.css`, directly after the 480px block that ends with the `#langcur` rule (about line 2023), add:

In `assets/station/station.css`, after the 480px block, add:

```css
/* station-93: at 305px the fixed 44px tap targets leave the title one glyph; below 480px it takes its own row */
@media (max-width:480px){
  :root[data-style=keel] .mast{height:auto;min-height:52px;flex-wrap:wrap;row-gap:2px;padding-top:6px;padding-bottom:6px}
  :root[data-style=keel] .mast .crumbs{order:7;flex:1 1 100%}
}
```

4. In `assets/station/station.css`, replace the last line (the station-92 599px rule) with:

In `assets/station/station.css`, the 599px rule becomes:

```css
@media (max-width:599px){:root[data-style=keel] header.mast .appear{margin-left:8px;margin-right:2px;border-radius:8px;box-shadow:inset 0 0 0 1px var(--rule)}
  :root[data-style=keel] header.mast .langsw{border-radius:8px}}
```

5. Run `node --test tests/station-header-css.test.js tests/station-css-dead.test.js` and watch both pass. Then, with `FANKEEL_BROWSER` set, `node --test tests/station-real-305.test.js` must stay green.
6. Render the weekly page at both widths and read the PNGs: `node tests/fixtures/focus-station.js --port 28893`, then `node scripts/render.js "http://127.0.0.1:28893/#/weekly" --layout --a11y --viewport 305,900 --out .fankeel/build/task-20261110T211738/scratch/w305` and the same with `--viewport 412,900` into `w412`. `render.layout.json` overflow, clipped and overlap are empty, `render.a11y.json` errors are empty, and the h1 reads 「週報」 in full. Report the two paths.
7. Commit: `fix(station): weekly title keeps its own row at 305px`.

## Task 4: English archive settings page does not overflow (station-94)

**Files:**
- Modify: `assets/station/settings-detail.css` — the rule the probe names; the expected one is `.v9-help .v9-tip` at line 93
- Read: `tests/station-probe.js` — `probe({ viewport, css, body, measure })`
- Read: `tests/station-settings-detail.test.js` — the `boot()` setup at lines 23-43, if `page()` refuses the options below
- Test: `tests/station-settings-detail-fit.test.js`

**Interfaces:**
- Consumes: `page()` from `tests/station-module.js`; `probe()` from `tests/station-probe.js`; `findBrowser()` from `scripts/render.js`.
- Produces: none.

**Dispatch:** implementer, sonnet, high — the culprit is inferred from CSS and unmeasured; the implementer has to measure and pick the element, not transcribe.

1. Write the failing test. Create `tests/station-settings-detail-fit.test.js`:

In `tests/station-settings-detail-fit.test.js`, write:

```js
'use strict';
// station-94: the English #/settings/detail/archive page must not scroll sideways past v9-page.
const test = require('node:test');
const assert = require('node:assert/strict');
const { page } = require('./station-module.js');
const { findBrowser } = require('../scripts/render.js');
const { probe } = require('./station-probe.js');
const skip = findBrowser() ? false : 'no Chromium-family browser on this machine';
const DIR = 'F:\\proj';
function html() {
    const p = page(['settings-page.js', 'settings-steps.js', 'settings-detail.js'], {
        profiles: { machine: { values: {}, sources: {}, unreadable: [] }, projects: { [DIR]: { values: {}, sources: {}, unreadable: [] } } },
        profileSpec: { keys: {}, efforts: [], agents: [], set: { machine: {}, projects: {} } }, nonce: 'n' });
    p.win.FK_I18N = { lang: 'en' };
    const D = p.M['settings-detail.js']; D.reset();
    return D.page(p.win.STATION, { hash: '#/settings/detail/archive', serve: true, configDir: 'C:\\cfg', redraw() {} });
}
for (const vp of ['1280,800', '900,800', '390,800']) {
    test('English #/settings/detail/archive does not overflow v9-page sideways at ' + vp + ' @slow', { skip }, () => {
        const got = probe({ viewport: vp, css: ['station.css', 'settings-page.css', 'settings-detail.css'], body: html() });
        assert.ok(!got.layout.overflow.includes('v9-page x'), JSON.stringify(got.layout.overflow));
    });
}
```

2. Run `FANKEEL_BROWSER=<chrome.exe full path> node --test tests/station-settings-detail-fit.test.js` and watch at least one viewport fail with `v9-page x`. If none fails, the fixture is not the real page: compare with `node scripts/render.js <served station>#/settings/detail/archive --layout --viewport 1280,800` (English) and fix the fixture until it fails the same way.
3. Find the culprit. Add `measure: 'function(){var r=document.querySelector("[data-block=v9-page]").getBoundingClientRect(),o=[];document.querySelectorAll("*").forEach(function(e){var b=e.getBoundingClientRect();if(b.width&&b.right>r.right+1)o.push(e.className+" "+Math.round(b.right-r.right))});return o}'` to one probe call temporarily and print `got.out`. Remove it afterwards.
4. Write the implementation. If `got.out` names `v9-tip`, in `assets/station/settings-detail.css` replace line 93:

In `assets/station/settings-detail.css`, the help-tip rule becomes:

```css
.v9-help .v9-tip{top:calc(100% + 8px);left:-12px;max-width:min(380px,calc(100vw - 48px))}
```

If it names another element (`.v9-wtip` at line 131, `.v9-cn` or `.v9-mtag` at lines 34-35), give that element the same treatment: a `max-width` bounded by the viewport for an absolute box, or `min-width:0;overflow-wrap:anywhere` for a nowrap text box. Write the rule you used and the `got.out` line it answered into the commit message.
5. Run the test again and watch all three viewports pass; run `node --test tests/station-settings-detail.test.js tests/station-css-dead.test.js` and watch both pass.
6. Commit: `fix(station): English archive settings page stays inside v9-page`.

## Task 5: Re-measure knip 6.45.0 (build-17)

**Files:**
- Modify: `docs/90-agent/todo/build-17.md` — description version and date, `stamp:`, one measurement sentence
- Read: `knip.json` — stays `"exclude": ["exports"]`

**Interfaces:**
- Consumes: none.
- Produces: none.

**Dispatch:** implementer, sonnet — a text edit the plan spells out.

1. The measurement is already taken (survey reader, 2026-11-11): `npx -y knip@6.45.0 --include exports --no-progress` printed `Unused exports (508)` and listed `clearBadge` at `lib/badge.js:216:75`. Nothing in `knip.json` changes.
2. In `docs/90-agent/todo/build-17.md`, in the `description:` line replace `6.44.2 仍認不得` with `6.45.0 仍認不得` and `11-08 重跑` with `11-11 重跑`; replace `stamp: 2026-11-08` with `stamp: 2026-11-11`; append to the end of the 來源 paragraph:

```text
2026-11-11 的盤點用 npx -y knip@6.45.0 --include exports --no-progress 重量，輸出 Unused exports (508)，clearBadge 仍列在 lib/badge.js:216:75（誤報，CJS namespace 取用仍追不到），比 6.39.0 的 196 個更多，因此仍關著。
```

3. Run `node F:/ymlab/fankeel-dist/scripts/todo-check.js --root .` and watch it report no finding for build-17.
4. Commit: `docs(todo): build-17 re-measured on knip 6.45.0`.

## Task 6: awayAnswers answers every stage on the route (away-8)

**Files:**
- Modify: `lib/registry.js:849-862` — `awayAnswers` drops the `slice(from)`
- Modify: `docs/03-decisions/2026-11-05-away-entrance.md` — one paragraph recording the ruling
- Test: `tests/away-leave.test.js`
- Test: `tests/task-away.test.js` — the `away with no stage` test asserts the old slice at lines 29 and 33
- Read: `tests/away-leaving.test.js` — checked for an assertion of the old slice
- Read: `tests/task-preanswer.test.js` — the same
- Read: `tests/gate.test.js` — the same

**Interfaces:**
- Consumes: none.
- Produces: `awayAnswers(route, stage) → { [stage]: 'Recommended' }` for every stage on `route` (the full list when `route` is empty); `stage` is kept for callers and unused.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. `grep -rn "awayAnswers(\|'away'" tests/` and `grep -ln "=Recommended" tests/`, and list every assertion that encodes the old slice (this stage and later only) — `tests/away-leaving.test.js`, `tests/task-preanswer.test.js` and `tests/gate.test.js` match `Recommended` and must be opened. One is known: in `tests/task-away.test.js`, the test `away with no stage pre-answers this stage and every later one, and marks leaving` (route `survey,build,verify,land`, at build). Rename it `away with no stage pre-answers every stage on the route, and marks leaving`, and change its two assertions:

In `tests/task-away.test.js`, the two assertions become:

```js
    assert.match(out, /^fankeel — away: survey=Recommended build=Recommended verify=Recommended land=Recommended$/m);
```

In `tests/task-away.test.js`, the `preanswer.answers` assertion:

```js
    assert.deepEqual(e.preanswer.answers, { survey: 'Recommended', build: 'Recommended', verify: 'Recommended', land: 'Recommended' });
```

Any other file step 1 lists that asserts the slice through `task.js away` is updated the same way and added to this task's Files in the report; one that asserts an explicit `away <stage>...` list is not the slice and stays.
2. Write the failing test. In `tests/away-leave.test.js`, replace the test `awayAnswers names this stage and every later one, each at Recommended` (lines 28-34) with:

In `tests/away-leave.test.js`, the first test becomes:

```js
const EVERY = { survey: 'Recommended', design: 'Recommended', plan: 'Recommended', build: 'Recommended', verify: 'Recommended', land: 'Recommended' };

test('awayAnswers names every stage on the route, so a stage re-entered after Back to has its answer', () => {
  assert.deepEqual(registry.awayAnswers(ROUTE, 'verify'), EVERY, 'verify -> Back to Build: build still answered');
  assert.deepEqual(registry.awayAnswers(ROUTE, 'build'), EVERY);
  assert.deepEqual(registry.awayAnswers(ROUTE, 'land'), EVERY);
  assert.deepEqual(registry.awayAnswers(ROUTE, 'nowhere'), EVERY);
  assert.deepEqual(Object.keys(registry.awayAnswers(null, 'audit')), ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land']);
  assert.equal(require('../lib/stages.js').PREANSWER_RECOMMENDED, 'Recommended', 'the word hooks/gate.js reads');
});
```

`ALL` at line 14 stays: `leave(root, SID, ALL)` still uses it.
3. Run `node --test tests/away-leave.test.js` and watch it fail.
4. Write the implementation. In `lib/registry.js`, replace the comment and body of `awayAnswers` (lines 851-861):

In `lib/registry.js`, `awayAnswers` becomes:

```js
// docs/03-decisions/2026-11-05-away-entrance.md: what `task.js away` writes as
// this task's pre-answer — every stage on the route, each at its (Recommended)
// option: the stages after this one, and the earlier ones a Back to can bring
// the task into again (away-8). No route: the full list. hooks/gate.js caps how
// often a Back to is pre-answered, so answering every stage cannot loop.
const FULL = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
function awayAnswers(route, stage) { // eslint-disable-line no-unused-vars
    const list = Array.isArray(route) && route.length ? route : FULL;
    return Object.fromEntries(list.map((s) => [s, 'Recommended']));
}
```

Keep the existing `FULL` constant if it is already declared on the line above; do not declare it twice.
5. In `docs/03-decisions/2026-11-05-away-entrance.md`, append a section:

In `docs/03-decisions/2026-11-05-away-entrance.md`, append:

```md
## 2026-11-11: re-entered stages are answered too

away-8, ruled at the survey gate of task-20261110T211738: `awayAnswers` names every stage on the route, not only this one and the later ones, so a verify that sends the task back to build finds build's gate answered. The brake on a loop is the Back-to cap in `hooks/gate.js` (preanswer-1), not a missing answer. `tests/away-leave.test.js` locks it.
```

6. Run `node --test tests/away-leave.test.js tests/task-away.test.js` and every file step 1 listed; watch all pass.
7. Commit: `feat(away): pre-answer every stage a Back to can re-enter`.

## Task 7: Pre-answer a Back to once per stage (preanswer-1)

**Files:**
- Modify: `hooks/gate.js:190-305` — `preanswerFor` accepts a `Back to <Stage>` first option and refuses a second one
- Modify: `lib/registry.js:836-847` — `markPreanswered` counts `backs`
- Test: `tests/gate-preanswer.test.js`

**Interfaces:**
- Consumes: `awayAnswers` from Task 6 (answers present for every stage); `normaliseRoute`, `FULL_ROUTE` from `lib/stages.js` (already imported at `hooks/gate.js:58`).
- Produces: `data.preanswered[stage] = { label, at, backs }`, `backs` an integer counting pre-answered Back-to labels at that stage.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. Append to `tests/gate-preanswer.test.js`, using the file's own `gateQ`, `seed`, `report`, `ask`, `entry` and `PRE`:

In `tests/gate-preanswer.test.js`, append:

```js
const BQ = [Object.assign({}, gateQ('Back to Build (Recommended)', 'Stay in Verify')[0], { question: 'Verify -> Build | fankeel : t　退回 build？' })];
const R5 = ['survey', 'plan', 'build', 'verify', 'land'];

test('first option Back to Build (Recommended) is pre-answered', () => {
    const root = seed(Object.assign({ route: R5 }, PRE));
    report(root, BQ);
    const out = ask(root, BQ).hookSpecificOutput;
    assert.equal(out.permissionDecision, 'allow');
    assert.deepEqual(out.updatedInput.answers, { [BQ[0].question]: 'Back to Build (Recommended)' });
    assert.equal(entry(root).preanswered.verify.backs, 1);
});

test('second Back-to at the same stage is asked', () => {
    const root = seed(Object.assign({ route: R5, preanswered: { verify: { label: 'Back to Build (Recommended)', at: 1, backs: 1 } } }, PRE));
    report(root, BQ);
    assert.equal(ask(root, BQ).hookSpecificOutput, undefined);
});
```

If `PRE` pre-answers only `verify`'s stage under another key, read its definition at the top of the file and use it unchanged; the seed's `stage` must be `verify`.
2. Run `node --test tests/gate-preanswer.test.js` and watch both new tests fail.
3. Write the implementation. In `hooks/gate.js`, add after `isGate` (after its closing brace, about line 301):

In `hooks/gate.js`, after `isGate`, add:

```js
// preanswer-1: a red verify's gate puts `Back to Build` first, which isGate does not
// take for a gate. A pre-answer takes it, once per stage (preanswerFor checks backs).
const BACK = /^\s*Back to\b/i;
function backGate(mine, questions) {
    const first = Array.isArray(questions) ? questions[0] : null;
    const options = first && Array.isArray(first.options) ? first.options : null;
    if (!options) return null;
    const m = /^\s*Back to\s+(\w+)/i.exec(String((options[0] && options[0].label) || ''));
    const steps = normaliseRoute(mine.route) || FULL_ROUTE;
    return m && steps.includes(m[1].toLowerCase()) ? options : null;
}
```

4. In `hooks/gate.js`, in `preanswerFor`, replace `const options = isGate(mine, questions);` with:

In `hooks/gate.js`, the options line becomes:

```js
    const options = isGate(mine, questions) || backGate(mine, questions);
```

and replace the last line `return marked.length === 1 ? answer(marked[0]) : null;` with:

In `hooks/gate.js`, the return becomes:

```js
    if (marked.length !== 1) return null;
    const done = mine.preanswered && mine.preanswered[mine.stage];
    if (BACK.test(marked[0]) && done && done.backs >= 1) return null;
    return answer(marked[0]);
```

`thinGate` and `emit` keep calling `isGate` alone; do not change them.
5. In `lib/registry.js`, in `markPreanswered`, replace `marks[stage] = { label, at: Date.now() };` with:

In `lib/registry.js`, the mark becomes:

```js
        const prev = isRecord(marks[stage]) && Number.isInteger(marks[stage].backs) ? marks[stage].backs : 0;
        marks[stage] = { label, at: Date.now(), backs: prev + (/^\s*Back to\b/i.test(String(label)) ? 1 : 0) };
```

6. Run `node --test tests/gate-preanswer.test.js tests/guard-preanswer.test.js tests/away-leave.test.js tests/task-away.test.js` and watch all pass. Check that `skills/fankeel-verify/SKILL.md`'s red-gate option order (Back to Build first) is the shape `backGate` reads; if the skill words it otherwise, say so in the report rather than editing the skill.
7. Commit: `feat(gate): pre-answer a Back to once per stage`.

## Task 8: serve test waits for its listener (flaky-5)

**Files:**
- Modify: `tests/serve.test.js` — an `answering()` helper after `writeRecord`, used by the two tests at lines 209-238
- Read: `lib/serve.js` — `probe(rec, ms)`, `ensureServe({ configDir, plugin, start, until })`
- Test: `tests/serve.test.js`

**Interfaces:**
- Consumes: `serve.probe(rec, ms) → Promise<boolean>`, as `lib/serve.js` exports it; if it is not exported, read `lib/serve.js` and use the exported health check `ensureServe` already calls.
- Produces: none.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus a load run.

1. Reproduce first. With about 28 busy loops running (`for i in $(seq 1 28); do node -e "for(;;);" & done`), run `for i in $(seq 1 24); do node --test tests/serve.test.js > .fankeel/build/task-20261110T211738/scratch/serve-$i.tap 2>&1 & done; wait; grep -l '^not ok' .fankeel/build/task-20261110T211738/scratch/serve-*.tap`, then kill the loops. Record how many files failed. Zero is a result too: say so.
2. Write the helper. In `tests/serve.test.js`, after `writeRecord`, add:

In `tests/serve.test.js`, after `writeRecord`, add:

```js
// flaky-5: under a full suite the listener had not answered its first probe when ensureServe
// ran, so a live station read as dead (3007 ms = ensureServe's default deadline). Wait for it.
async function answering(rec, ms) {
    const until = Date.now() + ms;
    while (!(await serve.probe(rec, 500))) {
        if (Date.now() >= until) throw new Error('listener never answered its own probe');
        await sleep(50);
    }
}
```

3. In `tests/serve.test.js`, in `a station that answers is running, and nothing is started`, replace the `writeRecord(...)` line and the `ensureServe` call:

In `tests/serve.test.js`, the first test's body becomes:

```js
    const rec = { pid: process.pid, port: 0, url: st.url, started: new Date().toISOString() };
    writeRecord(cfg, rec);
    const calls = [];
    try {
        await answering(rec, 10000);
        const got = await serve.ensureServe({ configDir: cfg, plugin: PLUGIN, start: (o) => { calls.push(o); }, until: Date.now() + 10000 });
```

4. In the next test, `a deadline already spent still gives a live station its probe, ...`, make the same `rec` and `await answering(rec, 10000);` change, and keep `until: Date.now() - 1000`: that test is about a spent deadline.
5. Run `node --test tests/serve.test.js` and watch it pass; rerun step 1's load loop and watch the grep come back empty, three rounds.
6. Commit: `test(serve): wait for the listener before ensureServe`.

## Coverage

| promise | task |
|---|---|
| guard-16 預答快照可被改 session 記錄 — 對 session 記錄 preanswer.rules 的寫入被 guard 拒絕，並有測試覆蓋 | Task 1 |
| worktree-2 兩層 worktree 時 gate 找錯檔 — 在 .claude/worktrees 裡起的 bounded task 走完 survey gate 不被擋，且有測試重現 | Task 2 |
| station-93 週報 305px 標題被蓋住 — 305px 與 412px 截圖標題完整、layout 與 a11y 探針通過 | Task 3 |
| station-94 英文設定封存頁橫向溢出 — overflow 不再列出 v9-page x，並有擋回歸的測試 | Task 4 |
| build-17 knip unused exports 未開 — 重量 6.45.0 並重蓋日期 | Task 5 |
| away-8 退回 build 的 gate 無預答 — 決定寫進 2026-11-05-away-entrance.md，測試照決定鎖住 | Task 6 |
| preanswer-1 預答不認 Back to Build 排首 — 測試先紅後綠，away 測試維持全綠 | Task 7 |
| flaky-5 serve 測試整套負載下偶發失敗 — 修好之後連跑數次不再失敗 | Task 8 |
| land-16, phone-qr-1, phone-qr-2, verify-8 | struck — the survey found each waiting on an outside event or a person with a phone; they stay open |
