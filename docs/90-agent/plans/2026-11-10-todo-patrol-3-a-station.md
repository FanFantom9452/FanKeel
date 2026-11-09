---
status: design-intent
---

# TODO patrol 3, group A (station) Implementation Plan

**Goal:** close the ten station entries the survey marked `do now`: gate-28, station-83 to station-87, station-a11y-1, station-a11y-3, station-layout-1 and station-layout-2.
**Architecture:** every fix is a small edit in a file that already owns the behaviour (`lib/handoff.js` for the gate rule, one `assets/station/*.js` or `*.css` file for each screen), each with its own test file. The four layout and reflow entries share one new test helper, `tests/station-probe.js`, which lays a page built from the real stylesheets out in the machine's Chromium through `scripts/render.js --layout --viewport` and reads one measurement back; the rest are string and CSS-source tests in the style the neighbouring tests already use.
**Tech Stack:** Node >=22.13, no dependencies; station pages are ES5 IIFEs under `assets/station/` with no build step; tests are `node --test`; browser tests carry `@slow` and skip when no Chromium-family browser is found.
**Spec:** ../records/task-20261109T165529/survey.md

The route has no design stage: the survey report and each `docs/90-agent/todo/<id>.md` are the spec. The index is `2026-11-10-todo-patrol-3-index.md`, row "A station"; this group exposes no interface to group B.

## Global Constraints

Generated on 2026-11-10 from `node F:/ymlab/fankeel-dist/scripts/map.js` (HEAD 4ab431358), `CONTRIBUTING.md`, `package.json` and the tests named beside each line.

- There is no `CLAUDE.md` and no `AGENTS.md` in this repository; `CONTRIBUTING.md:3-4` says so and holds the conventions instead.
- `package.json`: `"engines": { "node": ">=22.13" }`, version `0.189.1`, and no `dependencies` key at all (`scripts/render.js:2`: "Zero dependencies"). Add none.
- Test commands, exact: `npm test` is `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`; `npm run test:fast` adds `--test-skip-pattern=@slow`. A task's implementer runs only its own test file with `node --test <file>`; the whole suite runs at verify.
- A test whose name carries `@slow` is skipped by `test:fast` (`docs/01-guide/development.md:27`). Browser tests here carry it and use `{ skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }` as `tests/render-a11y.test.js:46` does. On this machine the browser tests only run with `FANKEEL_BROWSER` set to chrome.exe's full path.
- `CONTRIBUTING.md` row Tests: "Every exported name needs an importer, and a new file has to be staged (`git add`) before `tests/source.test.js` can see it." Row Generated station output: never hand-edit a file `station.js serve` writes. Row Version numbers: `scripts/version.js` moves the number, at land, not in a task.
- `lib/plantasks.js:387-388`: `READ_CAP = 1500`, `FILE_CAP = 3`. Over 1500 lines today: `assets/station/station.css` (2337), `assets/station/mobile.js` (2413), `assets/station/station.js` (1968). A `Modify:` of the first or last carries a line range.
- `tests/station-shell-size.test.js:13`: `const CAP = 2000;` for `assets/station/station.js`, which is 1968 lines now. Task 5 replaces strings and adds no line.
- Station scripts are ES5 inside an IIFE: `var`, `function`, no arrows, no template literals (`assets/station/nav.js:4-6`). Every Chinese literal in a `loc(key, '中文')` call has an English entry under the same key with no CJK, and every English entry is used (`tests/station-module.js` header, enforced by `tests/station-i18n.test.js`).
- Indentation follows the file: `lib/*.js` and `assets/station/*.js` use 4 spaces, `tests/station-*.test.js` use 4, `tests/gate-check-patrol.test.js` uses 2.
- Colour tokens live in `assets/station/station.css`: the active palette is `:root[data-style=keel]` (line 1325, light) and its dark twins (lines 1341 and 1354); `index.html` sets `data-style="keel"`. `lib/probes/a11y.js` judges contrast at 4.5:1 (3:1 large text), tap targets at `TAP = 44` and spacing at `GAP = 8`; the entries' own done lines say 24px, see Risks.
- The survey gate rule lives in one function pair: `patrolProblem` and `reportProblem` in `lib/handoff.js:417-462`, reached from `readGate` (`lib/handoff.js:548`), `hooks/gate.js:388`, `hooks/gate-write.js` and `scripts/gate-check.js`. `tests/skills.test.js:1321` pins the survey skill's wording of the three groups; add to that skill, do not reword it.
- Plan filing: `docs/90-agent/plans` is role `plan` (`.fankeel/map.md`, filing); this file is `status: design-intent` until the work lands.

## Risks

- A browser test for a layout cause that reading alone suggested may already be green on this tree, which means the reading was wrong — Tasks 8, 9, 10 and 17 — each says what to measure when that happens and does not edit CSS until the measurement names the element.
- The render probe's own tap-target line is 44x44 (`lib/probes/a11y.js` `TAP = 44`) but station-a11y-1's done line says "至少 24px"; this plan follows the entry (WCAG 2.5.8, 24px) — Task 13 — so a render re-run still lists controls between 24 and 44px (`a.hm-lv` 89x26 among them). The spacing finding `a.hm-lv|a.hm-lv` (0px apart) is fixed in Task 9 with an 8px gap, so it should leave the list. The user should know before verify reads that run as "not clean".
- `i.seg` bars (10px high, about 25 of the findings) are data marks that carry `tabindex` for their tooltip, not controls; no task resizes them — Task 13 — verify should expect them to stay in the probe list.
- Four findings could not be tied to an element by reading: the `settings` `small` at 4.22:1, the `weekly-report` `a` at 88x20, the `sessions` `input` and `button` with no focus indicator, and `a.pt-l2` with none; Tasks 12, 13 and 15 apply the nearest rule the code supports and each names what a render re-run must still show — an unmoved count is the signal to measure with `.fankeel/build/render-head/index.json`.
- The phone gate shows the controller's printed report folded to six lines (`assets/station/mobile.css:340`); Task 2 puts the `- do now：` line above the first `## ` heading, which keeps it near the top, but no phone was used to confirm the fold shows it — Task 3 — phone-qr verification is deferred by the user, so this stays unconfirmed.
- station-a11y-3 says the phone cells m-home, m-offline and m-rc have 11, 6 and 6 a11y problems; the render-head and render-base index files list 8, 4 and 4 for them, all focus-visible on `a`, `a.down` and `a.err`, and the cells' layout JSON lists no overflow or clipping — Task 14 — the other 3, 2 and 2 are in no file on disk, so no task can be written for them; Task 14 states the check a re-run must make, and Coverage strikes them.
- Task 12 moves colour on `.dg .perseg button`, which has no rule in the stylesheets the focus page loads (`projects-page.css` carries the only `.perseg button` rule) — the two buttons read 3.46:1 as unstyled native buttons; Task 12 gives them their own colours rather than loading another sheet.

## Task 1: Browser probe helper for the layout tests

**Files:**
- Test: `tests/station-probe.js` — new file (test infrastructure the layout tests call): `probe({ body, css, viewport, measure, bodyClass, theme })` builds a page from the station's real stylesheets, lays it out through `scripts/render.js --layout --viewport` and returns `{ layout, out }`
- Read: `scripts/render.js` — the CLI it drives, and `findBrowser`
- Read: `tests/tmp.js` — scratch directories
- Test: `tests/station-probe.test.js`

**Interfaces:**
- Consumes: `node scripts/render.js <file> --layout --viewport W,H --out <dir>`, which writes `render.html` (the DOM after the page's script ran) and `render.layout.json` (`{ overflow, clipped, overlap, largest, firstScreen }`, `lib/layout.js`); `tmp(prefix)` from `tests/tmp.js`.
- Produces: `probe(o) → { layout: <render.layout.json parsed>, out: <the value of o.measure's function, JSON-round-tripped, or null> }`. `o.body` is an HTML string, `o.css` an array of file names under `assets/station/`, `o.viewport` a `'W,H'` string (default `'1600,1000'`), `o.measure` the source text of a function run once at the end of `<body>`, `o.bodyClass` and `o.theme` optional. Tasks 8, 9, 10 and 17 call it.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] **Step 1: Write the failing test.** Create `tests/station-probe.test.js` (the helper does not exist yet, so the require fails):

In `tests/station-probe.test.js`, the whole file:

```js
'use strict';
// tests/station-probe.js: a page built from the station's real stylesheets,
// laid out by scripts/render.js at a viewport, with one function run inside it.
const test = require('node:test');
const assert = require('node:assert/strict');
const { findBrowser } = require('../scripts/render.js');
const { probe } = require('./station-probe.js');

const skip = findBrowser() ? false : 'no Chromium-family browser on this machine';

test('probe lays a block out at the viewport and reads a measurement back out of the page @slow', { skip }, () => {
    const got = probe({
        viewport: '600,400',
        body: '<div data-block="b" style="width:300px;height:20px"></div>',
        measure: 'function () { return { w: document.querySelector("[data-block=b]").getBoundingClientRect().width, iw: innerWidth }; }',
    });
    assert.equal(got.out.w, 300);
    assert.equal(got.out.iw, 600);
    assert.deepEqual(got.layout.overflow, []);
});

test('probe reports a block wider than its box in layout.overflow, and a stylesheet from assets/station applies @slow', { skip }, () => {
    const wide = probe({
        viewport: '600,400',
        body: '<div data-block="w" style="width:100px;white-space:nowrap">' + 'x'.repeat(80) + '</div>',
    });
    assert.ok(wide.layout.overflow.includes('w x'), JSON.stringify(wide.layout));
    const styled = probe({
        viewport: '600,400',
        css: ['station.css'],
        body: '<p id="p" style="margin:0">hello</p>',
        measure: 'function () { return getComputedStyle(document.body).minWidth; }',
    });
    assert.equal(styled.out, '1000px', 'body{min-width:1000px} comes from station.css line 77');
});
```

- [ ] **Step 2: Run it and watch it fail.**

```sh
node --test tests/station-probe.test.js
```

Expected: `Cannot find module './station-probe.js'`.

- [ ] **Step 3: Write the helper.** Create `tests/station-probe.js`:

In `tests/station-probe.js`, the whole file:

```js
'use strict';
// A page built from the station's real stylesheets, laid out by scripts/render.js
// at a viewport, with one function run inside it. The station's rendered pages
// need a server and fixtures; a layout question about one block does not, so a
// test hands this its markup and reads back what the page measured.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const tmp = require('./tmp.js');

const ASSETS = path.join(__dirname, '..', 'assets', 'station');
const RENDER = path.join(__dirname, '..', 'scripts', 'render.js');

// o.measure is the source text of a function. It runs once, synchronously, at
// the end of <body>: stylesheets in <head> block scripts, so layout is current.
// Its result is stored URI-encoded in a <script id="probe-out"> that render.js's
// DOM dump (render.html) carries back.
function probe(o) {
    const dir = tmp('fankeel-probe-');
    const sheets = (o.css || []).map((f) => '<link rel="stylesheet" href="' + pathToFileURL(path.join(ASSETS, f)).href + '">').join('');
    const run = '<script>(function () { var out; try { out = (' + (o.measure || 'function () { return null; }') + ')(); }'
        + ' catch (e) { out = { error: String(e) }; }'
        + ' var s = document.createElement("script"); s.type = "application/json"; s.id = "probe-out";'
        + ' s.textContent = encodeURIComponent(JSON.stringify(out === undefined ? null : out));'
        + ' document.body.appendChild(s); })();</script>';
    const html = '<!doctype html><html lang="zh-Hant" data-style="keel"' + (o.theme ? ' data-theme="' + o.theme + '"' : '') + '><head><meta charset="utf-8">'
        + sheets + '</head><body' + (o.bodyClass ? ' class="' + o.bodyClass + '"' : '') + '>' + o.body + run + '</body></html>';
    const file = path.join(dir, 'page.html');
    fs.writeFileSync(file, html);
    const r = spawnSync(process.execPath, [RENDER, file, '--layout', '--viewport', o.viewport || '1600,1000', '--out', dir],
        { encoding: 'utf8', windowsHide: true, timeout: 120000 });
    if (r.status !== 0) throw new Error('render.js exited ' + r.status + ': ' + r.stderr + r.stdout);
    const dom = fs.readFileSync(path.join(dir, 'render.html'), 'utf8');
    const m = /<script[^>]*id="probe-out"[^>]*>([\s\S]*?)<\/script>/.exec(dom);
    return {
        layout: JSON.parse(fs.readFileSync(path.join(dir, 'render.layout.json'), 'utf8')),
        out: m ? JSON.parse(decodeURIComponent(m[1])) : null,
    };
}

module.exports = { probe };
```

- [ ] **Step 4: Run it and watch it pass** (set `FANKEEL_BROWSER` to chrome.exe's full path first; without a browser both tests report `skipped`, which is not a pass).

```sh
node --test tests/station-probe.test.js
```

If `got.out` is `null`, render.js's DOM dump was taken before the script ran or without it: read `render.html` in the temp directory the test prints on failure and move the `<script>` ahead of `</body>` only if it is not already there; do not change `scripts/render.js`.

- [ ] **Step 5: Commit.**

```sh
git add tests/station-probe.js tests/station-probe.test.js
git commit -m "test: browser probe helper for station layout tests"
```

## Task 2: A patrol survey report must list its do-now titles above its entries (gate-28, gate half)

**Files:**
- Modify: `lib/handoff.js:410-1131` — `doNowProblem(report, entries)` beside `patrolProblem`, called wherever `patrolProblem` is, exported
- Modify: `skills/fankeel-survey/SKILL.md` — one paragraph after the "A script holds this now." paragraph (lines 387-396)
- Test: `tests/handoff-patrol-donow.test.js`

**Interfaces:**
- Consumes: `patrolProblem(report, entries)` and `plain(line)` in `lib/handoff.js` (`entries` is `[{ id, title }]`, `id` null for a hand-written TODO.md).
- Produces: `doNowProblem(report, entries) → { at: 'report', detail } | null`, exported from `lib/handoff.js`. The line it demands is `- do now：<title>；<title>` (ASCII `:` and `;` also accepted), above the first `## ` heading and the first entry bullet. `lib/gatereport.js` `patrolOf` already parses that exact line into `patrol.groups` (`{ name: 'do now', text }`), which Task 3 draws.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

Settled by reading: the report parser's `patrolOf` (gatereport.js, lines 183-205) builds `patrol.groups` from the report's own `- do now：…` lines, so nothing in `lib/handoff.js` builds groups; `readGate` only checks that every open entry has a line (`patrolProblem`), which is why a survey could name no do-now title and still go out. The chat gate needs no code: the controller prints the report as written above its gate block (`skills/fankeel-survey/SKILL.md:392-394`), so a rule on the report reaches chat, the station page (Task 3) and the phone together. Entries are recognised as do now the way the station counts them: the text after the entry line's last colon starts with `do now` (`patrolOf`), so a line with no colon is not counted by either.

- [ ] **Step 1: Write the failing test.**

In `tests/handoff-patrol-donow.test.js`, the whole file:

```js
'use strict';
const PLAIN = require('./plain-fixture.js');
// gate-28: a patrol's survey gate has to show which entries it caught as do now
// without anyone opening the report, so the report carries one group line naming
// each of them by title, above its first heading and its first entry.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const { readGate, doNowProblem } = require('../lib/handoff.js');

const TICKS = '`'.repeat(3);
const ROUTE = ['survey', 'plan', 'build', 'verify', 'land'];
const GATE = { plain: PLAIN, questions: [{ header: 'Survey→Plan', question: 'Survey -> Plan | fankeel : t，要進 plan 嗎？', multiSelect: false, options: [{ label: 'Go to Plan (Recommended)', description: 'a' }, { label: 'Stay in Survey', description: 'b' }, { label: 'pause', description: 'c' }] }], next: 'plan' };
const ENTRIES = [
    { id: 'gate-28', title: '盤點 gate 列出抓到的條目' },
    { id: 'todo-8', title: '拿掉 200 字上限' },
    { id: 'audit-1', title: '換機器再做' },
];
const LINES = [
    '- gate-28 — 查了 gate-tab.js：do now',
    '- todo-8 — 查了 todo.js：do now',
    '- audit-1 — 查了 docs-move.js：waiting on 新機器',
];

test('do-now entries with no group line are refused, naming them', () => {
    const got = doNowProblem(['結論先說', '', '## Ready'].concat(LINES).join('\n'), ENTRIES);
    assert.equal(got.at, 'report');
    assert.match(got.detail, /gate-28, todo-8/);
    assert.doesNotMatch(got.detail, /audit-1/);
    assert.match(got.detail, /do now：/);
});

test('a group line naming every do-now title above the first heading passes', () => {
    const report = ['結論先說', '- do now：盤點 gate 列出抓到的條目；拿掉 200 字上限', '- waiting on：換機器再做', '', '## Ready'].concat(LINES).join('\n');
    assert.equal(doNowProblem(report, ENTRIES), null);
});

test('a group line that leaves a do-now title out says which', () => {
    const report = ['結論先說', '- do now：盤點 gate 列出抓到的條目', '', '## Ready'].concat(LINES).join('\n');
    const got = doNowProblem(report, ENTRIES);
    assert.match(got.detail, /todo-8/);
    assert.doesNotMatch(got.detail, /gate-28/);
});

test('a group line below the first heading, or below an entry line, is too late', () => {
    const late = ['結論先說', '', '## Ready'].concat(LINES, ['- do now：盤點 gate 列出抓到的條目；拿掉 200 字上限']).join('\n');
    assert.match(doNowProblem(late, ENTRIES).detail, /above/);
    const bullets = LINES.concat(['- do now：盤點 gate 列出抓到的條目；拿掉 200 字上限']).join('\n');
    assert.match(doNowProblem(bullets, ENTRIES).detail, /above/);
});

test('nothing do now owes no group line', () => {
    assert.equal(doNowProblem(['- audit-1 — x：waiting on 新機器', '- gate-28 — y：keep'].join('\n'), ENTRIES), null);
});

test('a hand-written TODO.md entry (no id) is matched by its title', () => {
    const entries = [{ id: null, title: '認可上限' }];
    assert.ok(doNowProblem('- 認可上限 — 查了 x：do now', entries));
    assert.equal(doNowProblem('- do now：認可上限\n- 認可上限 — 查了 x：do now', entries), null);
});

test('readGate refuses a patrol gate whose report has no do-now line, and lets it go once it has one', () => {
    const f = path.join(tmp('fankeel-donow-'), 'survey.md');
    const write = (head) => fs.writeFileSync(f, head + LINES.join('\n') + '\n\n' + TICKS + 'json gate\n' + JSON.stringify(GATE) + '\n' + TICKS + '\n');
    write('結論先說\n\n## Ready\n');
    const bad = readGate(f, 'plan', ROUTE, { patrol: ENTRIES });
    assert.equal(bad.invalid, 'report');
    assert.match(bad.detail, /gate-28, todo-8/);
    write('結論先說\n- do now：盤點 gate 列出抓到的條目；拿掉 200 字上限\n\n## Ready\n');
    const good = readGate(f, 'plan', ROUTE, { patrol: ENTRIES });
    assert.equal(good.invalid, undefined, JSON.stringify(good));
});
```

- [ ] **Step 2: Run it and watch it fail.**

```sh
node --test tests/handoff-patrol-donow.test.js
```

Expected: `doNowProblem is not a function` in every test.

- [ ] **Step 3: Write `doNowProblem`.**

In `lib/handoff.js`, directly after the closing brace of `patrolProblem` (the line before the comment `// A patrol survey run in session has no stage agent`), add:

```js
// The group lines a patrol's report carries (`patrolOf`, lib/gatereport.js,
// reads the same ones): `- do now：<title>；<title>` and its two siblings.
const DO_NOW_GROUP = /^\s*-\s*do now\s*[：:]\s*(.*)$/i;
const OTHER_GROUP = /^\s*-\s*(?:needs the user|waiting on)\s*[：:]/i;

// gate-28: the survey gate has to show which entries were caught as do now
// without anyone opening the report. An entry is do now when the words after
// its line's last colon start with `do now` — how `patrolOf` counts it, so the
// station's count and this list agree. Each such entry's title (its id when it
// has none) must be in a `- do now：` line above the first `## ` heading and
// the first entry bullet. Null when nothing is do now, or the line is complete.
function doNowProblem(report, entries) {
    const lines = String(report).split(/\r?\n/);
    const isGroup = (l) => DO_NOW_GROUP.test(l) || OTHER_GROUP.test(l);
    const isBullet = (l) => /^\s*-\s/.test(l) && !isGroup(l);
    const tail = (l) => {
        const at = Math.max(l.lastIndexOf('：'), l.lastIndexOf(':'));
        return at >= 0 ? l.slice(at + 1).trim().toLowerCase() : '';
    };
    const idIn = (id) => new RegExp('(^|[^A-Za-z0-9_-])' + id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^A-Za-z0-9_-]|$)');
    const owed = entries.filter((e) => lines.some((l) => isBullet(l) && tail(l).startsWith('do now')
        && (e.id ? idIn(e.id).test(l) : !!e.title && plain(l).includes(e.title))));
    if (!owed.length) return null;
    const name = (e) => e.id || e.title;
    const at = lines.findIndex((l) => DO_NOW_GROUP.test(l));
    const top = lines.findIndex((l) => isBullet(l) || /^##\s/.test(l));
    const shape = ' — write one "- do now：<title>；<title>" line above the first "## " heading and the first entry line, one title per do-now entry (do now 的標題要列在報告上方，不用展開就看得到)';
    if (at < 0 || (top >= 0 && at > top)) {
        return { at: 'report', detail: owed.length + ' do-now entries (' + owed.map(name).join(', ') + ') have no title on a do-now line above the entries' + shape };
    }
    const group = plain(DO_NOW_GROUP.exec(lines[at])[1]);
    const missing = owed.filter((e) => !group.includes(e.title ? plain(e.title) : e.id));
    if (!missing.length) return null;
    return { at: 'report', detail: 'the do-now line leaves out ' + missing.map(name).join(', ') + shape };
}
```

In `lib/handoff.js`, in `reportProblem`, replace the last line `return patrolProblem(at < 0 ? text : text.slice(0, at), entries);` with:

```js
    const body = at < 0 ? text : text.slice(0, at);
    return patrolProblem(body, entries) || doNowProblem(body, entries);
```

In `lib/handoff.js`, in `readGate`, replace `const owed = patrolProblem(text.slice(0, lastAt), rules.patrol);` with:

```js
        const body = text.slice(0, lastAt);
        const owed = patrolProblem(body, rules.patrol) || doNowProblem(body, rules.patrol);
```

In `lib/handoff.js`, on the `module.exports` line, add `doNowProblem` right after `patrolProblem,`.

- [ ] **Step 4: Run it and the neighbours, and watch them pass.** The existing patrol tests use lines like `- <id> — do now` with no colon, which neither this rule nor `patrolOf` counts, so they are unchanged.

```sh
node --test tests/handoff-patrol-donow.test.js tests/handoff-patrol.test.js tests/handoff-patrol-split.test.js tests/gate-check-patrol.test.js tests/gate-patrol.test.js tests/gate-write-patrol.test.js
```

- [ ] **Step 5: Document the rule in the survey skill.** In `skills/fankeel-survey/SKILL.md`, directly after the sentence ending `and refuses the gate while the file is missing or skips an entry.` (the end of the "A script holds this now." paragraph), add this paragraph, a blank line before and after:

```md
The same refusal reads one thing more. When any entry's line ends in `do now`,
the report carries a `- do now：<title>；<title>` line above its first `## `
heading and its first entry line, naming every such entry by title
(`doNowProblem`, `lib/handoff.js`). The controller prints the report in chat
as written, and the station's gate page draws that line open above the
TODO-patrol fold, so the user sees which entries were caught without opening
anything.
```

Then run `node --test tests/skills.test.js` and confirm it still passes.

- [ ] **Step 6: Commit.**

```sh
git add lib/handoff.js skills/fankeel-survey/SKILL.md tests/handoff-patrol-donow.test.js
git commit -m "feat: a patrol survey report lists its do-now titles above its entries"
```

## Task 3: The station gate page shows the do-now titles without opening the fold (gate-28, page half)

**Files:**
- Modify: `assets/station/gate-tab.js:61-92` — `gateDoNow(t)` before `gatePatrol`, `gatePatrol` stops repeating the do-now group, `gateSurvey` draws the new block under the lead
- Read: `lib/gatereport.js` — `patrolOf` produces `patrol.groups`
- Test: `tests/station-gate-donow.test.js`

**Interfaces:**
- Consumes: `derive('survey', parseReport('survey', text)).patrol.groups` as `[{ name: 'do now', text }]` (`lib/gatereport.js:183-205`), where `text` is the titles joined by `；`.
- Produces: `<div class="gv-donow" data-block="gate-donow"><b>do now N</b><ul class="gv-open"><li>title</li>…</ul></div>` in `gateSurvey`'s body, outside every `<details>`; `FK_GATEVIEW.gateDoNow` is internal to the module and not exported.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

The label is the disposition word `do now` as written, not a `loc()` string: the existing count line (`do now 1 · waiting on 8`) already prints it unlocalised, and a new key would make the i18n table a third writer for Tasks 4 and 5. The phone's gate card shows the controller's report text, folded, not this tab; see Risks.

- [ ] **Step 1: Write the failing test.**

In `tests/station-gate-donow.test.js`, the whole file:

```js
'use strict';
// gate-28: the gate page names the entries a patrol caught as do now where the
// reader sees them, not inside the folded TODO-patrol block.
const test = require('node:test');
const assert = require('node:assert/strict');

global.window = { STATION: { serve: false, pricesVerified: '2026-09-04' } };
const V = require('../assets/station/station.js');
const { parseReport, derive } = require('../lib/gatereport.js');

const report = (text) => ({ stage: 'survey', path: '.fankeel/build/t/survey.md', text, gate: null, parts: derive('survey', parseReport('survey', text)) });
const TEXT = [
    '結論先說：兩件事現在就能做。',
    '',
    'entries: 4 listed, 4 in TODO',
    '- do now：盤點 gate 列出抓到的條目；拿掉 <200> 字上限',
    '- waiting on：audit-1',
    '',
    '## Ready',
    '- gate-28 — 查了 gate-tab.js：do now',
    '- todo-8 — 查了 todo.js：do now',
    '- audit-1 — 查了 docs-move.js：waiting on 新機器',
    '- keep-1 — 查了 x：keep',
].join('\n');

test('the do-now titles are listed open, one per line, escaped, above the patrol fold', () => {
    const html = V.gateTabHtml({ stage: 'survey' }, report(TEXT), []);
    assert.match(html, /<div class="gv-donow" data-block="gate-donow"><b>do now 2<\/b><ul class="gv-open"><li>盤點 gate 列出抓到的條目<\/li><li>拿掉 &lt;200&gt; 字上限<\/li><\/ul><\/div>/);
    assert.ok(html.indexOf('data-block="gate-donow"') < html.indexOf('data-gv="patrol"'), 'before the fold');
});

test('the block is outside every <details>, so it shows without a click', () => {
    const html = V.gateTabHtml({ stage: 'survey' }, report(TEXT), []);
    const before = html.slice(0, html.indexOf('data-block="gate-donow"'));
    assert.equal((before.match(/<details/g) || []).length, (before.match(/<\/details>/g) || []).length);
});

test('the fold keeps the other groups and no longer repeats do now', () => {
    const html = V.gateTabHtml({ stage: 'survey' }, report(TEXT), []);
    const fold = html.slice(html.indexOf('data-gv="patrol"'));
    assert.match(fold, /<dt>waiting on<\/dt>/);
    assert.doesNotMatch(fold, /<dt>do now<\/dt>/);
});

test('a report with no do-now line draws no block', () => {
    const html = V.gateTabHtml({ stage: 'survey' }, report('結論先說。\n\nentries: 1 listed\n- keep-1 — x：keep\n'), []);
    assert.doesNotMatch(html, /gate-donow/);
});
```

- [ ] **Step 2: Run it and watch it fail.**

```sh
node --test tests/station-gate-donow.test.js
```

Expected: the first test fails (no `gate-donow` in the html), the second throws on `-1` slicing or passes vacuously only if the first fails first.

- [ ] **Step 3: Draw the block.**

In `assets/station/gate-tab.js`, directly above `function gatePatrol(t) {`, add:

```js
        // The entries a patrol caught as do now, by title, drawn open: the survey gate's report carries
        // them on a `- do now：<title>；<title>` line (lib/handoff.js doNowProblem), and this is the
        // one thing the reader must see without opening the fold below.
        function gateDoNow(t) {
            var g = ((t && t.groups) || []).filter(function (x) { return x.name === 'do now'; })[0];
            var titles = g ? g.text.split(/\s*[；;]\s*/).filter(Boolean) : [];
            if (!titles.length) return '';
            return '<div class="gv-donow" data-block="gate-donow"><b>do now ' + titles.length + '</b><ul class="gv-open">'
                + titles.map(function (x) { return '<li>' + gateText(x) + '</li>'; }).join('') + '</ul></div>';
        }
```

In `assets/station/gate-tab.js`, in `gatePatrol`, replace `+ gateKv((t.groups || []).map(function (x) { return [esc(x.name), gateText(x.text)]; })) + '</details>';` with:

```js
                + gateKv((t.groups || []).filter(function (x) { return x.name !== 'do now'; }).map(function (x) { return [esc(x.name), gateText(x.text)]; })) + '</details>';
```

In `assets/station/gate-tab.js`, in `gateSurvey`, replace `var body = lead` with:

```js
            var body = lead + gateDoNow(p.patrol)
```

(the following `+ '<div class="gv-cols">'…` lines stay as they are).

- [ ] **Step 4: Run it and the gate-tab neighbours, and watch them pass.**

```sh
node --test tests/station-gate-donow.test.js tests/station-gate-tab.test.js
```

`tests/station-gate-tab.test.js:206` asserts the fold's summary and its `waiting on` row only, so it is unchanged. If `derive` leaves `groups` empty for the fixture (the `- do now：` line has to land in `parts.rest`), read `lib/gatereport.js` `parseReport` for survey and adjust the fixture's line order, not the production code.

- [ ] **Step 5: Commit.**

```sh
git add assets/station/gate-tab.js tests/station-gate-donow.test.js
git commit -m "feat: the gate page lists a patrol's do-now titles open"
```

## Task 4: Unreadable-file copy says why and what to do next (station-84)

**Files:**
- Modify: `assets/station/focus-page.js:28-182` — zh and en `focus.planUnreadable`
- Modify: `assets/station/gate-tab.js:190` — zh `det.gateRunUnreadable`
- Modify: `assets/station/i18n.js:448` — en `det.gateRunUnreadable`
- Test: `tests/station-unreadable-copy.test.js`

**Interfaces:**
- Consumes: `F.page(st, details, focus)` from `FK_FOCUS` and `V.gateTabHtml(session, report, tasks)`, as `tests/station-focus-page.test.js` and `tests/station-gate-tab.test.js` call them.
- Produces: nothing a later task calls. The wording copies `det.planUnreadable` (`assets/station/detail-html.js:400`), which already says the next step: "檢查檔案權限或有沒有被其他程式鎖住，再重新整理頁面。"

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] **Step 1: Write the failing test.**

In `tests/station-unreadable-copy.test.js`, the whole file:

```js
'use strict';
// station-84: "讀不到 {p}：檔案在，但打不開。" named neither a cause nor a next step.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

global.window = { STATION: { serve: false, pricesVerified: '2026-09-04' } };
const V = require('../assets/station/station.js');
const { page } = require('./station-module.js');
const { parseReport, derive } = require('../lib/gatereport.js');

const F = page(['focus-page.js'], {}).M['focus-page.js'];
const ASSETS = path.join(__dirname, '..', 'assets', 'station');
const SID = 'efefefef-9999-4999-8999-999999999999';
const ROW = { id: SID, task: 'focus page', stage: 'plan', route: ['survey', 'plan', 'build', 'verify', 'land'], state: 'live', step: 2, steps: 5 };
const NEXT = '檢查檔案權限或有沒有被其他程式鎖住，再重新整理頁面。';
const NEXT_EN = 'Check its permissions or whether another program has it locked, then reload the page.';

test('the focus plan tab names the cause and the next step when the plan will not open', () => {
    const tasks = [{ plan: 'docs/plans/x.md', error: 'unreadable', ledgerLines: 0, tasks: [], groups: [], unmatched: [] }];
    const html = F.page({ sessions: [ROW] }, { [SID]: { tasks, gate: null } }, { id: SID, tab: 'plan' });
    assert.ok(html.includes('讀不到 <code>docs/plans/x.md</code>：檔案在，但打不開。' + NEXT), html);
});

test('the land gate names the cause and the next step when suite.json will not open', () => {
    const land = 'a23fcfd chore: x\nshipped:\n  - one\nsuite: suite.js: 3 pass, 0 fail\ncost: $1\nopen: none\n';
    const rep = { stage: 'land', path: '.fankeel/build/t/land.md', text: land, gate: null, parts: Object.assign(derive('land', parseReport('land', land)), { runUnreadable: 'F:/r/s.json' }) };
    const html = V.gateTabHtml({ stage: 'land' }, rep, []);
    assert.ok(html.includes('讀不到 <code>F:/r/s.json</code>：檔案在，但打不開。' + NEXT), html);
});

test('both English strings carry the same next step', () => {
    const focus = fs.readFileSync(path.join(ASSETS, 'focus-page.js'), 'utf8');
    const i18n = fs.readFileSync(path.join(ASSETS, 'i18n.js'), 'utf8');
    assert.ok(focus.includes("'focus.planUnreadable': 'Cannot read {p}: the file is there but will not open. " + NEXT_EN + "'"));
    assert.ok(i18n.includes("'det.gateRunUnreadable': 'Cannot read {path}: it is there, but will not open. " + NEXT_EN + "'"));
});
```

- [ ] **Step 2: Run it and watch it fail.**

```sh
node --test tests/station-unreadable-copy.test.js
```

- [ ] **Step 3: Change the four strings.**

In `assets/station/focus-page.js`, line 28, replace the English entry with:

```js
        'focus.planUnreadable': 'Cannot read {p}: the file is there but will not open. Check its permissions or whether another program has it locked, then reload the page.',
```

In `assets/station/focus-page.js`, line 182, replace the `loc('focus.planUnreadable', …)` call's Chinese with:

```js
        if (p.error === 'unreadable') return empty(' err', loc('focus.planUnreadable', '讀不到 {p}：檔案在，但打不開。檢查檔案權限或有沒有被其他程式鎖住，再重新整理頁面。', { p: code(p.plan) }));
```

In `assets/station/gate-tab.js`, line 190, replace the `loc('det.gateRunUnreadable', …)` call with:

```js
            if (p.runUnreadable) badge += '<p class="gv-red">' + loc('det.gateRunUnreadable', '讀不到 {path}：檔案在，但打不開。檢查檔案權限或有沒有被其他程式鎖住，再重新整理頁面。', { path: '<code>' + esc(p.runUnreadable) + '</code>' }) + '</p>';
```

In `assets/station/i18n.js`, line 448, replace the English entry with:

```js
            'det.gateRunUnreadable': 'Cannot read {path}: it is there, but will not open. Check its permissions or whether another program has it locked, then reload the page.',
```

- [ ] **Step 4: Run it and its neighbours, and watch them pass.** `tests/station-gate-tab.test.js:270` matches only the `讀不到 <code>…` prefix, so it holds.

```sh
node --test tests/station-unreadable-copy.test.js tests/station-gate-tab.test.js tests/station-i18n.test.js tests/station-focus-page.test.js
```

- [ ] **Step 5: Commit.**

```sh
git add assets/station/focus-page.js assets/station/gate-tab.js assets/station/i18n.js tests/station-unreadable-copy.test.js
git commit -m "fix: the unreadable-file messages say why and what to do next"
```

## Task 5: Station wording that is wrong: the compare page's send failure (station-87) and the TODO entry cap (todo-8, station half)

**Files:**
- Modify: `assets/station/station.js:1440-1470` — the two `loc('cmp.couldNotSendServeRunning', …)` calls (lines 1445 and 1468)
- Modify: `assets/station/dispatch-table.js:608` — the zh `todo.checkedBeforeSubmit` help line stops stating an entry cap
- Modify: `assets/station/i18n.js:648-657` — en `todo.checkedBeforeSubmit` (no entry cap) and en `cmp.couldNotSendServeRunning`
- Test: `tests/station-todo-cap-copy.test.js`
- Test: `tests/station-gate-send.test.js`
- Test: `tests/station-hdl-i.test.js`
- Test: `tests/station-hdl-k.test.js`

**Interfaces:**
- Consumes: `poll.couldNotSendServeRunning` in `assets/station/float.js:372` and `assets/station/i18n.js:671`, the wording to match.
- Produces: nothing a later task calls.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

The station half of todo-8 lives here because the i18n table already has two writers (Task 4 and this one) and a task of its own would make a third, which is a lint finding. Group B removes the cap in the todo library and the todo-check script; this task changes neither. The 200-character floor for a body stays in the string, as the check keeps it.

The entry names two assertions (`tests/station-hdl-i.test.js:251`, `tests/station-hdl-k.test.js:260`); `tests/station-gate-send.test.js:161` asserts the same old string and goes red with them. `answerPost` appends `可以再按一次` to the failed text (`float.js:360`), the todo POST at `station.js:1468` does not, so three of the four assertions carry the suffix.

- [ ] **Step 1: Make the tests ask for the new text (red).**

In `tests/station-hdl-i.test.js`, line 251, replace the assertion with:

```js
    assert.equal(box.said.textContent, '送不出去：連不到 serve。到 fankeel 資料夾執行 node scripts/station.js serve --open 重開。');
```

In `tests/station-hdl-k.test.js`, line 260, replace the test title with `test('answer: a rejected fetch writes the poll\'s four-part send failure and 可以再按一次', async () => {`, and line 263 with:

```js
    assert.equal((await answered(p, pgBox([0, 1]))).pgr.textContent, '送不出去：連不到 serve。到 fankeel 資料夾執行 node scripts/station.js serve --open 重開。可以再按一次');
```

In `tests/station-gate-send.test.js`, line 161, replace the assertion with:

```js
    assert.equal(box.pgr.textContent, '送不出去：連不到 serve。到 fankeel 資料夾執行 node scripts/station.js serve --open 重開。可以再按一次');
```

In `tests/station-gate-send.test.js`, at the end of the file, add:

```js
test('cmp.couldNotSendServeRunning says what poll.couldNotSendServeRunning says', () => {
    const zh = (file, key) => new RegExp("loc\\('" + key.replace('.', '\\.') + "', '([^']*)'").exec(fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', file), 'utf8'))[1];
    assert.equal(zh('station.js', 'cmp.couldNotSendServeRunning'), zh('float.js', 'poll.couldNotSendServeRunning'));
});
```

In `tests/station-todo-cap-copy.test.js`, the whole file:

```js
'use strict';
// todo-8, station half: the form's help line must not state an entry-length cap the check no longer has.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

global.window = { STATION: { serve: true } };
const V = require('../assets/station/station.js');

const I18N = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'i18n.js'), 'utf8');

test('the served form\'s help line states no entry cap and keeps the 200-character body floor', () => {
    const form = V.todoSpot('x', 'docs/station.md', { root: 'R', id: 'I' });
    const help = /<div class="help">([^<]*)<\/div>/.exec(form)[1];
    assert.doesNotMatch(help, /條目 ≤ 200/);
    assert.match(help, /有 todo 資料夾時 body 至少 200 字元/);
});

test('the English line states no entry cap either, and keeps the body floor', () => {
    const line = /'todo\.checkedBeforeSubmit': '([^']*)'/.exec(I18N)[1];
    assert.doesNotMatch(line, /entry ≤ 200/);
    assert.match(line, /a body of at least 200 characters/);
});
```

- [ ] **Step 2: Run them and watch them fail.**

```sh
node --test tests/station-gate-send.test.js tests/station-hdl-i.test.js tests/station-hdl-k.test.js tests/station-todo-cap-copy.test.js
```

- [ ] **Step 3: Change the copy.** In `assets/station/station.js`, replace every occurrence (lines 1445 and 1468) of the text `loc('cmp.couldNotSendServeRunning', '送不出去：serve 還在跑嗎？')` with:

```js
loc('cmp.couldNotSendServeRunning', '送不出去：連不到 serve。到 fankeel 資料夾執行 node scripts/station.js serve --open 重開。')
```

In `assets/station/dispatch-table.js`, line 608, replace the help line with:

```js
                + '<div class="help">' + loc('todo.checkedBeforeSubmit', '送出前跑 todo-check 的同一套規則：連結要存在、不指向 plan、decision、report、archive；有 todo 資料夾時 body 至少 200 字元。') + '</div>'
```

In `assets/station/i18n.js`, line 648, replace the English entry with:

```js
            'todo.checkedBeforeSubmit': 'Checked before sending against the same todo-check rules: the link must exist and must not point at plan, decision, report or archive; with a todo folder, a body of at least 200 characters.',
```

In `assets/station/i18n.js`, line 657, replace the English entry with:

```js
            'cmp.couldNotSendServeRunning': 'Could not send: cannot reach serve. In the fankeel folder, restart it with node scripts/station.js serve --open.',
```

- [ ] **Step 4: Run them and the size cap, and watch them pass.**

```sh
node --test tests/station-gate-send.test.js tests/station-hdl-i.test.js tests/station-hdl-k.test.js tests/station-todo-cap-copy.test.js tests/station-todo.test.js tests/station-i18n.test.js tests/station-shell-size.test.js
```

- [ ] **Step 5: Commit.**

```sh
git add assets/station/station.js assets/station/dispatch-table.js assets/station/i18n.js tests/station-gate-send.test.js tests/station-hdl-i.test.js tests/station-hdl-k.test.js tests/station-todo-cap-copy.test.js
git commit -m "fix: station wording: send failure names the cause, TODO form states no entry cap"
```

## Task 6: A failed-send line clears when the answer changes (station-85)

**Files:**
- Modify: `assets/station/float.js:307-315` — `pgSync` drops a failed `<id>:send` state and its line
- Test: `tests/station-pg-stale-error.test.js`

**Interfaces:**
- Consumes: `answerPost`'s `view.pg[id + ':send'] = { busy, cls, text, gate }` (`float.js:337`), and the page's click listener, which calls `pgSync(pgb)` for every tick of a `.pg input[name^="pg-"]` (`station.js:1427-1431`).
- Produces: nothing a later task calls.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

The entry says to list the stuck messages first. Listing, from reading and `grep -n "再按一次\|pressAgain\|notConfirmedRetry\|Retry" assets/station/*.js`:

- `float.js` `answerPost` (the 懸著的 gate's 送出答案 and the floating gate): the failure text (`pressAgain`, `notConfirmedRetry`, `refused4xx`) stays in `view.pg[<id>:send]` until the next press, and survives the user changing their picks. It is dropped only when the gate itself changes (`sent.gate !== p.until`, `float.js:107,204`). **Stuck** — this task.
- `settings-page.js` `st.err` and `view.err`: cleared at the start of the next write and on the next edit (`settings-page.js:755,764,800,856,890,898`). Not stuck.
- `settings-detail.js` `P.err` and `st.err`: cleared on edit and at the start of the retry (`settings-detail.js:470,491,619,641,714`). Not stuck.
- `session-talk.js` and `spend-range.js` failures: derived from a held state that the next successful read replaces (`session-talk.js:227-234`, `spend-range.js:70`). Not stuck.

Confirm the list with the grep above before editing; a message found that is not in it gets its own failing test in this file and its own clearing in the same step.

- [ ] **Step 1: Write the failing test.** The boot and the two box builders are copied from the gate-send test's boot (its lines 21-72), trimmed to what this file needs.

In `tests/station-pg-stale-error.test.js`, the whole file:

```js
'use strict';
// station-85: a "send failed, press again" line is about the answer that was
// sent. Once the picks change it describes nothing, so it goes; a line that is
// still true (sending, or sent) stays.
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');

const { SRC } = require('./station-src.js');
const NOW = Date.parse('2026-10-01T12:00:00.000Z');
const PK = 'F:\\ws\\alpha';
const PENDING = { questions: [{ question: 'Q?', options: [{ label: 'A' }, { label: 'B' }] }] };

function boot() {
    const listeners = {}, els = {}, fetches = [];
    const el = () => ({ innerHTML: '', textContent: '', className: '', attrs: {}, style: {},
        setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null },
        hasAttribute(k) { return k in this.attrs; }, removeAttribute(k) { delete this.attrs[k]; }, appendChild() {}, addEventListener() {}, focus() {} });
    const win = { location: { hash: '#/' }, addEventListener() {}, scrollTo() {}, setInterval: () => 1,
        setTimeout: () => 1, clearTimeout() {},
        navigator: { language: 'zh-TW' }, localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
        STATION: { generatedAt: new Date(NOW).toISOString(), configDir: 'C:\\cfg', pricesVerified: '2026-09-24', serve: true, nonce: 'N0NCE',
            projects: [{ root: PK, gone: false, unreadable: 0, build: [], mapAt: null, docs: [] }],
            profiles: { machine: { values: {}, sources: {}, unreadable: [] }, projects: {} }, profileKeys: {}, classes: {},
            sessions: [{ id: 's1', pkey: PK, root: PK, task: 't', state: 'live', route: ['build'], stage: 'build', stages: [], notes: [],
                claims: [], conflicts: [], burn: 0, backtracks: 0, updated: NOW, started: new Date(NOW).toISOString(), days: [], pending: PENDING }] } };
    const doc = { hidden: false, documentElement: el(), body: el(), title: '', head: { appendChild() {} },
        getElementById: (id) => els[id] || (els[id] = el()), addEventListener(type, fn) { (listeners[type] = listeners[type] || []).push(fn); },
        createElement: el, querySelectorAll: () => [], querySelector: () => null };
    class FakeAbort { constructor() { this.signal = {}; } abort() {} }
    const fetchImpl = (url, init) => new Promise((resolve, reject) => { fetches.push({ url, init, resolve, reject }); });
    vm.runInNewContext(SRC, { window: win, document: doc, URLSearchParams, fetch: fetchImpl, AbortController: FakeAbort, module: { exports: {} } });
    const click = (listeners.click || []).filter((fn) => String(fn).includes('[data-tune-notify]'))[0];
    const press = (answers) => click({ target: { closest: (sel) => (sel in answers ? answers[sel] : null) } });
    return { press, fetches };
}

const btn = (attrs) => ({ disabled: false, attrs, getAttribute: (k) => (k in attrs ? attrs[k] : null) });
function pg() {
    const pgr = { className: 'pgr', textContent: '' };
    const send = btn({ 'data-answer': '' });
    const attrs = { 'data-pg-id': 's1', 'data-pg-root': PK };
    const ticked = { value: 'A', checked: true };
    return { pgr, btns: [send], getAttribute: (k) => (k in attrs ? attrs[k] : null),
        querySelector: (sel) => (sel === '.pgr' ? pgr : sel === '[data-answer]' ? send : null),
        querySelectorAll: (sel) => (sel.indexOf('input[name="pg-') === 0 ? [ticked] : [send]) };
}
const answer = (box) => ({ '[data-answer]': { closest: (sel) => (sel === '.pg' ? box : null) } });
const tick = (box) => ({ '.pg input[name^="pg-"]': { closest: (sel) => (sel === '.pg' ? box : null) } });
const settle = () => new Promise((r) => setImmediate(r));

test('a failed send line goes when the picks change, and the button is back', async () => {
    const b = boot(), box = pg();
    b.press(answer(box));
    b.fetches[0].reject(new Error('down'));
    await settle();
    assert.equal(box.pgr.className, 'pgr bad');
    assert.match(box.pgr.textContent, /可以再按一次$/);
    b.press(tick(box));
    assert.equal(box.pgr.className, 'pgr');
    assert.equal(box.pgr.textContent, '');
    assert.equal(box.btns[0].disabled, false);
});

test('a refusal line goes the same way', async () => {
    const b = boot(), box = pg();
    b.press(answer(box));
    b.fetches[0].resolve({ ok: false, status: 409, text: () => Promise.resolve('no gate') });
    await settle();
    assert.equal(box.pgr.className, 'pgr bad');
    b.press(tick(box));
    assert.equal(box.pgr.textContent, '');
});

test('a line that is still true stays: sending, and sent', async () => {
    const b = boot(), box = pg();
    b.press(answer(box));
    b.press(tick(box));
    assert.equal(box.pgr.textContent, '送出中…');
    b.fetches[0].resolve({ ok: true, status: 200, text: () => Promise.resolve('answered 1 question(s)') });
    await settle();
    b.press(tick(box));
    assert.equal(box.pgr.textContent, '已送出：answered 1 question(s)');
});
```

- [ ] **Step 2: Run it and watch it fail.**

```sh
node --test tests/station-pg-stale-error.test.js
```

Expected: the first two tests fail on `box.pgr.textContent` still holding the old line.

- [ ] **Step 3: Clear it.** In `assets/station/float.js`, replace the whole `pgSync` function (lines 307-315) with:

```js
        function pgSync(pgb) {
            var id = pgb.getAttribute('data-pg-id');
            var who = K.S().sessions.filter(function (x) { return x.id === id; })[0];
            var qs = (who && who.pending && who.pending.questions) || [];
            var got = pgRead(pgb, qs), btn = pgb.querySelector('[data-answer]'), cnt = pgb.querySelector('.pgn');
            var sent = K.view().pg[id + ':send'];
            // A refusal or timeout line is about the answer that was sent: once the picks change it describes nothing.
            if (sent && sent.cls === 'bad') {
                delete K.view().pg[id + ':send'];
                var line = pgb.querySelector('.pgr');
                if (line) { line.className = 'pgr'; line.textContent = ''; }
                sent = null;
            }
            var sending = sent && who && who.pending && sent.gate === who.pending.until && (sent.busy || sent.cls === 'ok');
            if (btn) btn.disabled = got.missing > 0 || !!sending;
            if (cnt) cnt.textContent = (qs.length - got.missing) + ' / ' + qs.length;
        }
```

- [ ] **Step 4: Run it and the float neighbours, and watch them pass.**

```sh
node --test tests/station-pg-stale-error.test.js tests/station-gate-send.test.js tests/station-float.test.js tests/station-hdl-k.test.js
```

- [ ] **Step 5: Commit.**

```sh
git add assets/station/float.js tests/station-pg-stale-error.test.js
git commit -m "fix: a failed-send line clears once the picks change"
```

## Task 7: The copy button explains itself when the page has no clipboard (station-86)

**Files:**
- Modify: `assets/station/remote-card.js:14-247` — an `rm.copyUnsupportedWhy` string, a `whyAfter` helper, an else branch for no clipboard
- Test: `tests/station-remote-card.test.js`

**Interfaces:**
- Consumes: `dropWhy()` (`remote-card.js:206`) and the `.rm-url` row's `insertAdjacentHTML('afterend', …)` the failed-copy branch already uses.
- Produces: nothing a later task calls.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] **Step 1: Write the failing test.** In `tests/station-remote-card.test.js`, change line 46 so `boot` can start a page with no clipboard: replace `navigator: { clipboard: {` with `navigator: o.noClipboard ? {} : { clipboard: {` (the rest of that line is unchanged). Then, after the test `複製 failing: a short label…` (it ends at the line `});` after the English `assert.match`), add:

```js
test('複製 with no clipboard API on the page says why and what to do, instead of nothing', async () => {
    const b = boot({ noClipboard: true });
    const c = ctl({ 'data-rm': 'copy', 'data-url': 'https://' + NAME + '/' }, false, b.row);
    b.fire('click', c);
    await settle();
    assert.equal(c.textContent, '複製失敗');
    assert.equal(b.note.el.html, '<p class="rm-why" id="rm-copy-why">沒複製到：這個瀏覽器或這個網址不提供剪貼簿給頁面用。直接選取上面的網址，手動複製。</p>');
    assert.deepEqual(b.copied, []);
    assert.equal(b.calls.length, 0);
    b.fire('click', c);
    assert.equal(b.note.count, 1, 'pressing again does not stack a second note');
    const e = boot({ noClipboard: true, lang: 'en' });
    const d = ctl({ 'data-rm': 'copy', 'data-url': 'https://' + NAME + '/' }, false, e.row);
    e.fire('click', d);
    await settle();
    assert.equal(d.textContent, 'Copy failed');
    assert.match(e.note.el.html, /^<p class="rm-why" id="rm-copy-why">Not copied: this browser or this address does not let the page use the clipboard\. Select the address above and copy it by hand\.<\/p>$/);
});
```

- [ ] **Step 2: Run it and watch it fail.**

```sh
node --test tests/station-remote-card.test.js
```

Expected: the new test fails on `c.textContent` being `''`.

- [ ] **Step 3: Write the branch.** In `assets/station/remote-card.js`, directly after the `'rm.copyFailedWhy': …` line in the `EN` table, add:

```js
        'rm.copyUnsupportedWhy': 'Not copied: this browser or this address does not let the page use the clipboard. Select the address above and copy it by hand.',
```

In `assets/station/remote-card.js`, directly after `dropWhy` (it ends at line 209), add:

```js
    // The reason sits after the .rm-url row, not in it: the row is one 38px line, too narrow for a sentence.
    function whyAfter(c, text) {
        dropWhy();
        var row = c.closest && c.closest('.rm-url');
        if (row) row.insertAdjacentHTML('afterend', '<p class="rm-why" id="rm-copy-why">' + text + '</p>');
    }
```

In `assets/station/remote-card.js`, replace the whole `else if (kind === 'copy' && w && w.navigator && w.navigator.clipboard) { … }` block (from that line through the `});\n            }` that closes it, lines 233-247) with:

```js
            else if (kind === 'copy') {
                // No clipboard API (an http page, an old browser): say so, as the refused case does, instead of nothing.
                if (!(w && w.navigator && w.navigator.clipboard)) {
                    c.textContent = loc('rm.copyFailed', '複製失敗');
                    whyAfter(c, loc('rm.copyUnsupportedWhy', '沒複製到：這個瀏覽器或這個網址不提供剪貼簿給頁面用。直接選取上面的網址，手動複製。'));
                    return;
                }
                w.navigator.clipboard.writeText(c.getAttribute('data-url')).then(function () {
                    c.textContent = loc('rm.copied', '已複製');
                    dropWhy();
                }, function () {
                    c.textContent = loc('rm.copyFailed', '複製失敗');
                    whyAfter(c, loc('rm.copyFailedWhy', '沒複製到：瀏覽器不讓這個頁面寫剪貼簿，網址沒有進剪貼簿。直接選取上面的網址，手動複製。'));
                });
            }
```

- [ ] **Step 4: Run it and the i18n check, and watch them pass.**

```sh
node --test tests/station-remote-card.test.js tests/station-i18n.test.js
```

- [ ] **Step 5: Commit.**

```sh
git add assets/station/remote-card.js tests/station-remote-card.test.js
git commit -m "fix: the copy button says why when the page has no clipboard"
```

## Task 8: The phone's send bar stops covering the next option (station-83)

**Files:**
- Modify: `assets/station/mobile.css:777` — `.qsh-f` gets a `scroll-padding-bottom` the height of the sticky send bar
- Read: `tests/station-probe.js` — `probe()`
- Test: `tests/station-mobile-sheet-fit.test.js`

**Interfaces:**
- Consumes: `probe({ body, css, viewport, measure, bodyClass })` from Task 1.
- Produces: nothing a later task calls.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

Cause (the entry says it did not reproduce; the entry's own first step is to measure at 680px): the sheet is `.qsh` (`max-height:76%`), its form `.qsh-f` scrolls inside it (`overflow-y:auto`), and `.qsh-f .cta` is `position:sticky;bottom:0` (`mobile.css:896`, 52px high with an 8px top margin, lines 785 and 896). A sticky bar sits over whatever is scrolled beneath it, and the browser's scroll-into-view for the next focused or ticked option treats the whole scrollport as visible, so an option can stop right behind the bar. The test measures exactly that at 412x680.

- [ ] **Step 1: Write the failing test.**

In `tests/station-mobile-sheet-fit.test.js`, the whole file:

```js
'use strict';
// station-83: at 680px high the phone's question sheet holds more options than
// fit, its send bar is sticky at the bottom of the scrolling form, and the
// option the reader moves to has to end above the bar, not behind it.
const test = require('node:test');
const assert = require('node:assert/strict');
const { findBrowser } = require('../scripts/render.js');
const { probe } = require('./station-probe.js');

const skip = findBrowser() ? false : 'no Chromium-family browser on this machine';
const OPTS = Array.from({ length: 8 }, (_, i) => '<label class="opt"><input type="radio" name="q0" value="' + i + '"><span class="rd" aria-hidden="true"></span>'
    + '<span class="opt-l">選項 ' + (i + 1) + '</span><span class="opt-d">一句話說明這個選項會做什麼，長到會換行，讓八個選項合起來比 680 高的畫面還高。</span></label>').join('');
const BODY = '<section class="rs qsh" role="dialog" data-block="m-ask-sheet"><div class="rs-h"><h2>一個問題</h2></div>'
    + '<form class="qsh-f gopts"><fieldset class="opts">' + OPTS + '</fieldset><button type="submit" class="cta">送出</button></form></section>';
const MEASURE = 'function () {'
    + ' var f = document.querySelector(".qsh-f"), cta = f.querySelector(".cta"), opts = f.querySelectorAll(".opt");'
    + ' var c = cta.getBoundingClientRect(), hit = null;'
    + ' for (var i = 0; i < opts.length; i++) { var r = opts[i].getBoundingClientRect(); if (r.bottom > c.top + 1 && r.top < c.top) { hit = opts[i]; break; } }'
    + ' if (!hit) return { error: "no option sits behind the send bar at scrollTop 0", scrolls: f.scrollHeight > f.clientHeight };'
    + ' hit.scrollIntoView({ block: "nearest" });'
    + ' var after = hit.getBoundingClientRect(), bar = cta.getBoundingClientRect();'
    + ' return { sticky: getComputedStyle(cta).position, covered: after.bottom > bar.top + 1, scrolls: f.scrollHeight > f.clientHeight };'
    + ' }';

test('the option the reader scrolls to ends above the sticky send bar at 412x680 @slow', { skip }, () => {
    const got = probe({ body: BODY, css: ['mobile.css'], viewport: '412,680', bodyClass: 'm', measure: MEASURE });
    assert.equal(got.out.error, undefined, JSON.stringify(got.out));
    assert.equal(got.out.sticky, 'sticky');
    assert.equal(got.out.scrolls, true, 'the fixture has to be taller than the sheet');
    assert.equal(got.out.covered, false, 'the option still sits behind the send bar after scrolling to it');
});
```

- [ ] **Step 2: Run it and watch it fail** (`FANKEEL_BROWSER` set).

```sh
node --test tests/station-mobile-sheet-fit.test.js
```

Expected: `covered` is `true`. If it is `false` already, or `out.error` names no option behind the bar, the reading is wrong: measure with `node scripts/render.js <the page file the probe left in its temp dir> --layout --viewport 412,680` against the real sheet instead (the phone DOM test harness boots the page at #/ask) and report what covers what before editing any CSS.

- [ ] **Step 3: Reserve the bar's height.** In `assets/station/mobile.css`, line 777, add `scroll-padding-bottom:68px;` to the `.qsh-f` rule so it reads:

```css
.qsh-f{display:grid;align-content:start;gap:8px;min-height:0;overflow-y:auto;padding:0 4px 4px;scroll-padding-bottom:68px}
```

(68px is the bar's `min-height:52px` plus its `margin-top:8px` plus 8px of air; lines 785 and 896 set them.)

- [ ] **Step 4: Run it and the phone neighbours, and watch them pass.**

```sh
node --test tests/station-mobile-sheet-fit.test.js tests/station-mobile-shots-css.test.js tests/mobile-spacing.test.js
```

- [ ] **Step 5: Take the after-fix screenshot the entry asks for** ("並附改後截圖"). Start the fixture server the render config's `m-ask-sheet` cell uses (port 28889, `tests/fixtures/mobile-station.js`), with `FANKEEL_BROWSER` set, then shoot the sheet at the height the entry names:

```sh
node scripts/render.js "http://127.0.0.1:28889/m#/ask" --viewport 412,680 --out .fankeel/build/task-20261109T165529/after-83
```

The picture is `.fankeel/build/task-20261109T165529/after-83/render.png`. A pass: the last option's bottom edge is above the send bar's top edge in the picture, and nothing sits half behind the bar. Name that path in the verify evidence.

- [ ] **Step 6: Commit.**

```sh
git add assets/station/mobile.css tests/station-mobile-sheet-fit.test.js
git commit -m "fix: the phone's question sheet scrolls options clear of the send bar"
```

## Task 9: The live page stops overflowing downward at 1600x1000 (station-layout-1)

**Files:**
- Modify: `assets/station/live-page.css:30-113` — the peek is not laid out until shown, and adjacent rows get 8px between them (a.hm-lv spacing, station-a11y-1)
- Read: `tests/station-probe.js` — `probe()`
- Read: `tests/station-module.js` — `page(names, station)` for the real `FK_LIVE.page`
- Test: `tests/station-live-fit.test.js`
- Test: `tests/station-live-redesign.test.js`

**Interfaces:**
- Consumes: `probe({ body, css, viewport, measure })` from Task 1; `FK_LIVE.page({ sessions }, { names, now })`.
- Produces: nothing a later task calls.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

Cause is unmeasured; what the code points to: every row `a.sxr` carries a hidden hover peek `.sx-pk`, `position:absolute; top:calc(100% - 4px); width:340px`, hidden with `visibility:hidden` only (lines 74-79 of the live page sheet). A `visibility:hidden` box is still laid out, so the last row's peek hangs below the page block, `[data-block="live-page"]` (`live-page.js:392`) has `overflow` visible, and the layout classifier in lib/layout.js reports `live-page y` (`b.sh > b.ch`, mode `visible`). The fix is to take the peek out of layout until a row is hovered or focused. The test builds the real page markup from `FK_LIVE.page` and measures that block at 1600x1000.

- [ ] **Step 1: Write the failing test.**

In `tests/station-live-fit.test.js`, the whole file:

```js
'use strict';
// station-layout-1: home and live reported "live-page y" at 1600x1000, the
// block's scroll height above its client height.
const test = require('node:test');
const assert = require('node:assert/strict');
const { page } = require('./station-module.js');
const { findBrowser } = require('../scripts/render.js');
const { probe } = require('./station-probe.js');

const skip = findBrowser() ? false : 'no Chromium-family browser on this machine';
const NOW = Date.parse('2026-10-22T09:00:00.000Z');
const iso = (min) => new Date(NOW - min * 60000).toISOString();
const row = (o) => Object.assign({ root: 'F:\\w', project: 'app', pkey: 'F:\\w/app', route: ['survey', 'design', 'plan', 'build', 'land'], stage: 'plan', state: 'live',
    started: iso(120), updated: iso(5), usd: 1.5, agentUsd: 2.25, model: 'claude-opus-4-1', gateAt: null, stages: [], days: null }, o);
const SESSIONS = [
    row({ id: 'aaaaaaaa-0001', task: 'Wait task', gateAt: iso(3) }),
    row({ id: 'bbbbbbbb-0002', task: 'Run task' }),
    row({ id: 'eeeeeeee-0005', task: 'Stale task', state: 'stale', updated: iso(300) }),
    row({ id: 'ffffffff-0006', task: 'Ended task', state: 'down', gateAt: iso(9) }),
];
const MEASURE = 'function () { var b = document.querySelector("[data-block=live-page]");'
    + ' return { sh: b.scrollHeight, ch: b.clientHeight, peeks: document.querySelectorAll(".sx-pk").length }; }';

test('the live page block does not scroll past its own box at 1600x1000 @slow', { skip }, () => {
    const { win } = page(['tip.js', 'live-page.js'], {});
    const html = win.FK_LIVE.page({ sessions: SESSIONS }, { names: { 'F:\\w/app': 'w / app' }, now: NOW });
    const got = probe({ body: '<div class="shell"><main class="page" id="page">' + html + '</main></div>', css: ['station.css', 'tip.css', 'live-page.css'], measure: MEASURE });
    assert.ok(got.out.peeks > 0, 'the fixture draws rows with a peek each');
    assert.ok(!got.layout.overflow.includes('live-page y'), JSON.stringify(got.layout) + ' ' + JSON.stringify(got.out));
    assert.ok(got.out.sh <= got.out.ch + 1, 'scrollHeight ' + got.out.sh + ' over clientHeight ' + got.out.ch);
});

// station-a11y-1: the probe listed a.hm-lv|a.hm-lv 0px apart; rows are 26px high (over WCAG 2.5.8's 24px), the probe wants 8px between neighbours.
test('adjacent live rows are 8px apart', () => {
    const css = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'assets', 'station', 'live-page.css'), 'utf8');
    assert.match(css, /\.hm-lv\.sxr\{[^}]*margin-bottom:8px/);
});
```

- [ ] **Step 2: Run it and watch it fail** (`FANKEEL_BROWSER` set).

```sh
node --test tests/station-live-fit.test.js
```

Expected: `live-page y` in `layout.overflow`. If it passes already, the peek is not the cause: shoot `node scripts/render.js http://127.0.0.1:28888/#/live --layout --viewport 1600,1000 --out .fankeel/build/live-measure` against a running `node scripts/station.js serve`, find which element's bottom is lowest in the block, and report that before editing.

- [ ] **Step 3: Take the peek out of layout.** In `assets/station/live-page.css`, replace the four peek rules at lines 74-79 (the `/* the peek … */` comment line stays) with:

```css
.sx-pk{position:absolute;top:calc(100% - 4px);left:48px;z-index:30;width:340px;padding:9px 12px 10px;border-radius:8px;background:var(--panel);
  font-size:12px;color:var(--ink2);box-shadow:0 0 0 1px var(--rule2),0 10px 24px -6px color-mix(in srgb,var(--ink) 22%,transparent);pointer-events:none;
  display:none;opacity:0}
a.sxr:hover>.sx-pk{display:block;animation:sx-pk-in .15s ease-out .4s both}
a.sxr:focus-visible>.sx-pk{display:block;animation:sx-pk-in 0s both}
@keyframes sx-pk-in{from{opacity:0}to{opacity:1}}
```

In `assets/station/live-page.css`, line 31, the second line of the `.hm-lv.sxr{…}` rule, add the 8px gap between neighbouring rows so the line reads:

```css
  column-gap:16px;row-gap:3px;padding:9px 10px;text-decoration:none;color:inherit;margin-bottom:8px}
```

In `assets/station/live-page.css`, in the `@media (prefers-reduced-motion:reduce)` block at line 113, replace `.sx-pk,a.sxr:hover>.sx-pk{transition:none}` with `.sx-pk,a.sxr:hover>.sx-pk{transition:none;animation:none}`.

- [ ] **Step 4: Update the one assertion that pinned the old rule, then run.** In `tests/station-live-redesign.test.js`, line 126, replace the `assert.match(CSS, …)` with:

```js
    assert.match(CSS, /a\.sxr:focus-visible>\.sx-pk\{display:block/);
```

```sh
node --test tests/station-live-fit.test.js tests/station-live-redesign.test.js tests/station-live.test.js tests/station-live-accounts.test.js
```

- [ ] **Step 5: Re-run the render comparison** (the entry's "重跑 render 比對"; the four fixture servers on ports 28889-28892 up, `FANKEEL_BROWSER` set):

```sh
node scripts/render.js --config .fankeel/build/task-20261108T235318/render-28892-v2.json --a11y --layout --out .fankeel/build/render-after-live
node -e "const j=require('./.fankeel/build/render-after-live/index.json');for(const c of j.cells.filter(c=>c.page==='home'||c.page==='live'))console.log(c.page,JSON.stringify(c.layout.overflow),JSON.stringify(c.a11y.errors.filter(e=>/hm-lv/.test(e.sel)&&e.check==='tap-spacing')))"
```

A pass: for `home` and `live` the overflow list has no `live-page y`, and the second list (tap-spacing on `a.hm-lv|a.hm-lv`) is empty. The 89x26 `tap-target` rows stay (26px is over the entry's 24px floor, under the probe's 44px, see Risks).

- [ ] **Step 6: Commit.**

```sh
git add assets/station/live-page.css tests/station-live-fit.test.js tests/station-live-redesign.test.js
git commit -m "fix: a live row's hover peek takes no room until it is shown"
```

## Task 10: The background-shells block fits its page at 1600x1000 (station-layout-2, and the s-shells half of station-a11y-3's reflow)

**Files:**
- Modify: `assets/station/nav.js:144-160` — a shell that started "in the future" reads `0m`, not a negative number
- Modify: `assets/station/gate-frame.css` — `.s-shells` gets the page's gutters, and the time column grows with its text
- Read: `tests/station-probe.js` — `probe()`
- Read: `tests/station-module.js` — `page()` for `V.shellsHtml`
- Test: `tests/station-shells-fit.test.js`

**Interfaces:**
- Consumes: `probe(...)` from Task 1; `V.shellsHtml(shells, now)`.
- Produces: nothing a later task calls.

**Dispatch:** implementer, sonnet, high — the cause is read off a screenshot and two CSS rules, not measured by element; the implementer has to reconcile the measurement with the fix if they disagree.

The survey said layout-2 and a11y-3's reflow are "the same `s-shells` block". Settled by reading: they are one cause for `f-plan-shell` only — `render-head/guest/f-plan-shell.layout.json` lists `page` and `s-shells x`, the screenshot `f-plan-shell.png` shows the fourth column cut at the viewport's right edge reading `-449100m`, and `f-plan` (the same page without the shell) lists neither. So this task clears layout-2 and the `f-plan-shell` row of the 305px reflow only where the shell is the cause; the other pages' reflow is Task 17, which a reviewer could reject without touching this one, so they are not folded.

Cause, from reading: `.s-shells` has no rule at all, so it spans the viewport edge to edge (the page's `.fm` is `max-width:1180px;padding:18px 20px`, `station.css:2200`); its rows use `.sa{grid-template-columns:minmax(0,196px) 92px minmax(0,1fr) 52px}` (`station.css:1268`) whose last column is a fixed 52px; the shell fixture starts in the future relative to `now`, so `mins(now - t)` (`station.js:47-53`) prints `-449100m`, eight characters wider than the column, and the text runs out past the viewport's right edge. Two real causes: a clock a little ahead of the transcript's gives a negative age, and a long age (`12345d12h`) is wider than 52px.

- [ ] **Step 1: Write the failing test.**

In `tests/station-shells-fit.test.js`, the whole file:

```js
'use strict';
// station-layout-2: f-plan-shell reported "page" and "s-shells x" at 1600x1000:
// the last column of a shell row ran past the viewport's right edge.
const test = require('node:test');
const assert = require('node:assert/strict');
const { page } = require('./station-module.js');
const { findBrowser } = require('../scripts/render.js');
const { probe } = require('./station-probe.js');

const skip = findBrowser() ? false : 'no Chromium-family browser on this machine';
const { V } = page();
const NOW = Date.parse('2026-10-21T01:00:00.000Z');
const shell = (started) => [{ id: 'bsh1', command: 'node scripts/suite.js', label: 'suite.js', state: 'running', code: null, startedAt: started }];
const FUTURE = new Date(NOW + 3 * 3600e3).toISOString();

test('a shell that started after "now" reads 0m, not a negative age', () => {
    assert.match(V.shellsHtml(shell(FUTURE), NOW), /<span class="sa-for">0m<\/span>/);
});

test('a shell started a minute ago still reads 1m', () => {
    assert.match(V.shellsHtml(shell(new Date(NOW - 60000).toISOString()), NOW), /<span class="sa-for">1m<\/span>/);
});

function shown(label) {
    const html = V.shellsHtml(shell(FUTURE), NOW).replace(/(<span class="sa-for">)[^<]*/, (m, open) => open + label);
    return probe({
        bodyClass: 'focus',
        css: ['station.css', 'gate-frame.css'],
        body: '<div id="focus"><header class="fh"></header>' + html + '<main class="fm" data-block="focus-plan"><section class="panel">plan</section></main></div>',
        measure: 'function () { var s = document.querySelector("[data-block=s-shells]").getBoundingClientRect(), m = document.querySelector(".fm").getBoundingClientRect();'
            + ' return { left: s.left, right: s.right, fmLeft: m.left, fmRight: m.right }; }',
    });
}

test('a long age does not push the block or the page sideways @slow', { skip }, () => {
    const got = shown('12345d12h');
    assert.ok(!got.layout.overflow.includes('s-shells x'), JSON.stringify(got.layout));
    assert.ok(!got.layout.overflow.includes('page'), JSON.stringify(got.layout));
});

test('the block lines up with the page column under it @slow', { skip }, () => {
    const got = shown('3m');
    assert.ok(Math.abs(got.out.left - got.out.fmLeft) <= 1 && Math.abs(got.out.right - got.out.fmRight) <= 1, JSON.stringify(got.out));
});
```

- [ ] **Step 2: Run it and watch it fail** (`FANKEEL_BROWSER` set).

```sh
node --test tests/station-shells-fit.test.js
```

Expected: the first test fails (`-180m`), the browser tests fail on `s-shells x` and on the block spanning 0 to 1600. If the browser tests pass before the CSS change, the cause is not this one: run, for each of the four spans in a copy of the page, `node scripts/render.js <copy> --layout --viewport 1600,1000 --out .fankeel/build/shells-measure` with that span deleted, and the span whose removal drops `s-shells x` is the culprit; fix that one and say which in the commit.

- [ ] **Step 3: Clamp the age.** In `assets/station/nav.js`, in `shellsHtml`, replace `(isFinite(t) ? mins(now - t) : '—')` with:

```js
(isFinite(t) ? mins(Math.max(0, now - t)) : '—')
```

- [ ] **Step 4: Give the block its gutters and its column room.** In `assets/station/gate-frame.css`, add at the end of the file:

```css

/* the background shells under the focus header (nav.js shellsHtml): the page column's own gutters, and a time column that grows with its text */
.s-shells{box-sizing:border-box;max-width:1180px;margin:0 auto;padding:8px 20px 0}
.s-shells .sa{grid-template-columns:minmax(0,196px) 92px minmax(0,1fr) minmax(52px,max-content)}
```

- [ ] **Step 5: Run it and the shells neighbours, and watch them pass.**

```sh
node --test tests/station-shells-fit.test.js tests/station-shells.test.js tests/station-shells-fold.test.js tests/station-focus-page.test.js tests/station-gate-frame-css.test.js
```

(Drop any name that does not exist; `ls tests | grep -i "gate-frame"` lists the CSS tests.)

- [ ] **Step 6: Re-run the render comparison** (the entry's "重跑 render 比對"; servers on 28889-28892 up, `FANKEEL_BROWSER` set):

```sh
node scripts/render.js --config .fankeel/build/task-20261108T235318/render-28892-v2.json --a11y --layout --out .fankeel/build/render-after-shells
node -e "const j=require('./.fankeel/build/render-after-shells/index.json');for(const c of j.cells.filter(c=>c.page==='f-plan-shell'))console.log(c.role,c.page,JSON.stringify(c.layout.overflow))"
```

A pass: every `f-plan-shell` cell prints `[]`, or a list holding neither `page` nor `s-shells x`.

- [ ] **Step 7: Commit.**

```sh
git add assets/station/nav.js assets/station/gate-frame.css tests/station-shells-fit.test.js
git commit -m "fix: the shells block keeps its gutters and a negative age reads 0m"
```

## Task 11: Faint text becomes readable on the live, sessions and plan pages (station-a11y-1, faint and hint)

**Files:**
- Modify: `assets/station/live-page.css:39` — `.sxr>.sx-usd.z`
- Modify: `assets/station/sessions-page.css:69-123` — `.ss-t td.r.z`, `.ss-tray .hint`, `.ss-pg .gap`
- Modify: `assets/station/station.css:2237` — `.fp-row i` (range `2235-2239`)
- Test: `tests/station-contrast-faint.test.js`

**Interfaces:**
- Consumes: `ratio(fg, bg)` from `lib/probes/a11y.js` (relative-luminance contrast, as `tests/render-a11y.test.js` imports it).
- Produces: nothing a later task calls.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

Measured, not guessed: the probe's dark-theme numbers reproduce from the palette. `--faint` `#5b6678` on `--panel` `#18202c` is 2.82:1 (the `span.sx-usd`, `td.r`, `span.gap`, `i` findings), `--muted` `#8d98aa` on the same is 5.62:1, and `--muted` over `--stale-bg` (`rgba(244,183,46,.16)` on the panel, `#3b382c`) is 4.03:1 — the `span.hint` finding, where `.ss-tray .hint` sets `color:var(--muted)` over the global `.hint{background:var(--stale-bg)}` (`station.css:500`). `--ink2` `#c9d1dc` over that tint is 7.63:1. Light theme: `--muted` `#5e6775` on `--panel` `#fbfcfc` is 5.56:1.

- [ ] **Step 1: Write the failing test.**

In `tests/station-contrast-faint.test.js`, the whole file:

```js
'use strict';
// station-a11y-1: text set in --faint read 2.82:1 on the dark panel, and the
// compare tray's hint read 4.03:1 over its amber tint. Both need 4.5:1.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ratio } = require('../lib/probes/a11y.js');

const ASSETS = path.join(__dirname, '..', 'assets', 'station');
const read = (f) => fs.readFileSync(path.join(ASSETS, f), 'utf8');
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const block = (css, head) => { const at = css.indexOf(head); return css.slice(at, css.indexOf('}', at)); };
const token = (b, name) => new RegExp('--' + name + ':(#[0-9a-fA-F]{6})').exec(b)[1];
const mix = (fg, a, bg) => '#' + [0, 1, 2].map((i) => Math.round(rgb(fg)[i] * a + rgb(bg)[i] * (1 - a)).toString(16).padStart(2, '0')).join('');

const STATION = read('station.css');
const LIGHT = block(STATION, ':root[data-style=keel]{');
const DARK = block(STATION, ':root[data-style=keel][data-theme=dark]{');

test('the palette says what the probe measured: faint is under 4.5, muted and ink2 are over', () => {
    for (const [name, b] of [['light', LIGHT], ['dark', DARK]]) {
        const panel = rgb(token(b, 'panel'));
        assert.ok(ratio(rgb(token(b, 'faint')), panel) < 4.5, name + ' faint');
        assert.ok(ratio(rgb(token(b, 'muted')), panel) >= 4.5, name + ' muted');
    }
    const tint = mix('#f4b72e', 0.16, token(DARK, 'panel'));
    assert.ok(ratio(rgb(token(DARK, 'muted')), rgb(tint)) < 4.5, 'dark muted over the amber tint is the 4.03:1 finding');
    assert.ok(ratio(rgb(token(DARK, 'ink2')), rgb(tint)) >= 4.5, 'ink2 clears it');
});

test('no text rule the probe named is set in --faint, and the tray hint uses --ink2', () => {
    const live = read('live-page.css'), sessions = read('sessions-page.css');
    assert.doesNotMatch(live, /\.sxr>\.sx-usd\.z\{[^}]*color:var\(--faint\)/);
    assert.doesNotMatch(sessions, /\.ss-t td\.r\.z\{[^}]*color:var\(--faint\)/);
    assert.doesNotMatch(sessions, /\.ss-pg \.gap\{[^}]*color:var\(--faint\)/);
    assert.doesNotMatch(STATION, /\.fp-row i\{[^}]*color:var\(--faint\)/);
    assert.match(live, /\.sxr>\.sx-usd\.z\{color:var\(--muted\)\}/);
    assert.match(sessions, /\.ss-t td\.r\.z\{color:var\(--muted\)\}/);
    assert.match(sessions, /\.ss-pg \.gap\{[^}]*color:var\(--muted\)/);
    assert.match(STATION, /\.fp-row i\{[^}]*color:var\(--muted\)/);
    assert.match(sessions, /\.ss-tray \.hint\{[^}]*color:var\(--ink2\)/);
});
```

- [ ] **Step 2: Run it and watch it fail.**

```sh
node --test tests/station-contrast-faint.test.js
```

Expected: the first test passes (it asserts the measured numbers), the second fails on the `--faint` rules.

- [ ] **Step 3: Change the five colours.**

In `assets/station/live-page.css`, line 39, replace the rule with:

```css
.sxr>.sx-usd.z{color:var(--muted)}
```

In `assets/station/sessions-page.css`, line 69, replace the rule with:

```css
.ss-t td.r.z{color:var(--muted)}
```

In `assets/station/sessions-page.css`, line 110, replace `color:var(--muted)` inside `.ss-tray .hint{…}` so the rule reads:

```css
.ss-tray .hint{display:inline-flex;align-items:center;gap:6px;color:var(--ink2);font-size:12px}
```

In `assets/station/sessions-page.css`, line 123, replace the rule with:

```css
.ss-pg .gap{min-width:20px;text-align:center;color:var(--muted)}
```

In `assets/station/station.css`, line 2237, replace the rule with:

```css
.fp-row i{font-style:normal;color:var(--muted)}
```

- [ ] **Step 4: Run it and the page tests that read these sheets, and watch them pass.**

```sh
node --test tests/station-contrast-faint.test.js tests/station-live-redesign.test.js tests/station-live-gone.test.js
```

- [ ] **Step 5: Commit.**

```sh
git add assets/station/live-page.css assets/station/sessions-page.css assets/station/station.css tests/station-contrast-faint.test.js
git commit -m "fix: faint text on live, sessions and plan rows reads at 4.5:1"
```

## Task 12: The diagram view toggle and the settings captions read at 4.5:1 (station-a11y-1, buttons and small)

**Files:**
- Modify: `assets/station/diagram.css:9-11` — colours for `.dg .perseg button`
- Modify: `assets/station/settings-page.css:13-142` — the three `small` captions
- Test: `tests/station-contrast-toggle.test.js`

**Interfaces:**
- Consumes: the keel palette tokens `--ink2`, `--keel-tint`, `--keel-deep` (`station.css:1325-1345`).
- Produces: nothing a later task calls.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

From reading: the two classless `button` findings on `f-gate` (3.46:1 at rest and on focus, four rows) match the two `data-dg-view` buttons the diagram draws (`f-gate.html`: `data-dg-view="source"` and `"diagram"`), the only classless buttons on that page. They sit in `.perseg`, whose colour rule is `projects-page.css:10`, a sheet the focus page does not load, so they render as unstyled native buttons in the dark scheme. The `settings` `small` at 4.22:1 is one element of the three `small` rules that set `color:var(--muted)` (`settings-page.css:13,30,142`); the reading cannot single out which, and `--ink2` clears 4.5:1 on every background those captions sit on, so all three move. A render re-run showing that `small` again means a fourth `small` rule exists; find it with `grep -n "small" assets/station/*.css`.

- [ ] **Step 1: Write the failing test.**

In `tests/station-contrast-toggle.test.js`, the whole file:

```js
'use strict';
// station-a11y-1: the diagram's 圖/原始碼 toggle had no colour rule on the
// focus page (3.46:1), and the settings captions read 4.22:1.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ASSETS = path.join(__dirname, '..', 'assets', 'station');
const read = (f) => fs.readFileSync(path.join(ASSETS, f), 'utf8');

test('the diagram view toggle sets its own colours, and the pressed one is the keel tint', () => {
    const css = read('diagram.css');
    assert.match(css, /\.dg \.perseg button\{[^}]*background:transparent;[^}]*color:var\(--ink2\)/);
    assert.match(css, /\.dg \.perseg button\[aria-pressed=true\]\{[^}]*background:var\(--keel-tint\);[^}]*color:var\(--keel-deep\)/);
});

test('the settings captions are --ink2, not --muted', () => {
    const css = read('settings-page.css');
    assert.match(css, /\.qk-cn small\{[^}]*color:var\(--ink2\)/);
    assert.match(css, /\.qk-dl small\{[^}]*color:var\(--ink2\)/);
    assert.match(css, /\.sq-sb small\{[^}]*color:var\(--ink2\)/);
    assert.doesNotMatch(css, /\.(qk-cn|qk-dl|sq-sb) small\{[^}]*color:var\(--muted\)/);
});
```

- [ ] **Step 2: Run it and watch it fail.**

```sh
node --test tests/station-contrast-toggle.test.js
```

- [ ] **Step 3: Write the rules.** In `assets/station/diagram.css`, directly after line 11 (`.dg .btn:focus-visible,.dg .perseg button:focus-visible{…}`), add:

```css
.dg .perseg button{border:0;border-radius:6px;background:transparent;color:var(--ink2);font:600 12px var(--f-ui);cursor:pointer}
.dg .perseg button[aria-pressed=true]{background:var(--keel-tint);color:var(--keel-deep);font-weight:700}
```

In `assets/station/settings-page.css`, line 13, replace the first rule with:

```css
.qk-cn small{font-size:12px;line-height:18px;color:var(--ink2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
```

In `assets/station/settings-page.css`, line 30, replace the second with:

```css
.qk-dl small{font-size:12px;line-height:18px;color:var(--ink2)}
```

In `assets/station/settings-page.css`, line 142, replace the third with:

```css
.sq-sb small{font-size:12px;line-height:16px;color:var(--ink2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
```

- [ ] **Step 4: Run it and the settings and diagram tests, and watch them pass.**

```sh
node --test tests/station-contrast-toggle.test.js tests/station-settings-narrow.test.js tests/station-settings-quick.test.js tests/station-diagram.test.js
```

(Drop any name `ls tests | grep -i diagram` does not list.)

- [ ] **Step 5: Commit.**

```sh
git add assets/station/diagram.css assets/station/settings-page.css tests/station-contrast-toggle.test.js
git commit -m "fix: the diagram toggle and the settings captions read at 4.5:1"
```

## Task 13: Links and checkboxes under 24px get a 24px floor (station-a11y-1, targets)

**Files:**
- Modify: `assets/station/projects-page.css:43` — `.pt-l2`
- Modify: `assets/station/sessions-page.css:71` — checkbox size, and a rule for `.ss-task`
- Modify: `assets/station/weekly-page.css:39` — `.wk-rng`
- Test: `tests/station-targets.test.js`

**Interfaces:**
- Consumes: nothing from earlier tasks.
- Produces: nothing a later task calls.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

Ruling, stated again because it limits what "clear" means: the entry's done line is "點擊目標至少 24px 且間距足夠" (WCAG 2.5.8); the probe's line is 44x44 (TAP = 44 in the a11y probe). This task applies the entry's line. From the render-head index the controls under 24px are `a.pt-l2` 313x18, `a.ss-task` 513x20, `a.wk-rng` 148x20 and the sessions row checkbox 16x16 (its `label.ss-ck` is 28x28 already); everything else listed is between 24 and 44px and stays listed by the probe. Not covered: the `weekly-report` `a` at 88x20 lives in the weekly report's stylesheet, a fourth file, and its selector is a bare `a` the reading cannot single out; and `i.seg`, see Risks.

- [ ] **Step 1: Write the failing test.**

In `tests/station-targets.test.js`, the whole file:

```js
'use strict';
// station-a11y-1: controls under 24px (WCAG 2.5.8) in the render-head findings:
// a.pt-l2 18px, a.ss-task 20px, a.wk-rng 20px, the sessions checkbox 16px.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', f), 'utf8');

test('the project row\'s second link is at least 24px high', () => {
    assert.match(read('projects-page.css'), /\.pt-l2\{[^}]*min-height:24px/);
});

test('the sessions task link and its checkbox are at least 24px', () => {
    const css = read('sessions-page.css');
    assert.match(css, /\.ss-t \.ss-task\{[^}]*display:inline-flex;[^}]*min-height:24px/);
    assert.match(css, /\.ss-t input\[type=checkbox\]\{width:24px;height:24px/);
});

test('the weekly range link is at least 24px high', () => {
    assert.match(read('weekly-page.css'), /\.wk-rng\{[^}]*min-height:24px/);
});
```

- [ ] **Step 2: Run it and watch it fail.**

```sh
node --test tests/station-targets.test.js
```

- [ ] **Step 3: Write the rules.**

In `assets/station/projects-page.css`, line 43, replace the `.pt-l2` rule with:

```css
.pt-l2{position:relative;z-index:1;display:flex;align-items:center;gap:7px;min-width:0;min-height:24px;font-size:12px;line-height:18px;color:var(--ink2);text-decoration:none;white-space:nowrap}
```

In `assets/station/sessions-page.css`, replace line 71 with these two lines:

```css
.ss-t input[type=checkbox]{width:24px;height:24px;margin:0;accent-color:var(--keel);cursor:pointer}
.ss-t .ss-task{display:inline-flex;align-items:center;min-height:24px}
```

In `assets/station/weekly-page.css`, line 39, replace the `.wk-rng` rule with:

```css
.wk-rng{display:inline-flex;align-items:baseline;gap:8px;min-height:24px;font:700 13.5px var(--f-mono);color:var(--ink);text-decoration:none;white-space:nowrap}
```

- [ ] **Step 4: Run it and the page tests, and watch them pass.**

```sh
node --test tests/station-targets.test.js tests/station-projects-page.test.js tests/station-sessions-page.test.js tests/station-weekly-page.test.js
```

(Drop any name `ls tests | grep -i "projects\|sessions\|weekly"` does not list.)

- [ ] **Step 5: Acceptance re-run, when the four render servers are up** (the ports 28889-28892 the survey's run used; `FANKEEL_BROWSER` set):

```sh
node scripts/render.js --config .fankeel/build/task-20261108T235318/render-28892-v2.json --a11y --layout --out .fankeel/build/render-after
```

Count the `contrast` rows in `render-after/index.json` (Tasks 11 and 12 target all of them) and the `tap-target` rows under 24px high; a row under 24 that remains is a selector this plan did not find, not a pass.

- [ ] **Step 6: Commit.**

```sh
git add assets/station/projects-page.css assets/station/sessions-page.css assets/station/weekly-page.css tests/station-targets.test.js
git commit -m "fix: links and checkboxes under 24px get a 24px floor"
```

## Task 14: The phone's machine chips show their focus ring on the link (station-a11y-3, mobile)

**Files:**
- Modify: `assets/station/mobile.css:588-589` — `.mf a:focus-visible`
- Test: `tests/station-focus-ring-mobile.test.js`

**Interfaces:**
- Consumes: nothing from earlier tasks.
- Produces: nothing a later task calls.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

Measured by matching: the `m-home` (8), `m-offline` (4) and `m-rc` (4) findings are `a`, `a.down` and `a.err` with no focus indicator, and `.mf a:focus-visible{outline:none}` (`mobile.css:588`) strips the base ring (`:focus-visible{outline:2px solid var(--keel)…}`, line 309) from exactly the `.mf` machine-chip links, drawing the ring on the child `.chip` instead (line 589). The probe reads the focused element's own style, so it sees none. The ring moves to the link.

The entry counts 11, 6 and 6 problems on these cells; the render output holds 8, 4 and 4 (every one a focus-visible finding above, see Risks). The remaining 3, 2 and 2 have no row in the render-head index, the render-base index or the cells' a11y and layout files, so there is nothing to fix them against. After the fix, a render re-run must show these three cells with zero `errors`; if it shows any other check, that is the missing remainder and gets its own entry.

- [ ] **Step 1: Write the failing test.**

In `tests/station-focus-ring-mobile.test.js`, the whole file:

```js
'use strict';
// station-a11y-3: .mf a:focus-visible{outline:none} left the machine-chip links
// with no indicator of their own on m-home, m-offline and m-rc.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const CSS = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'mobile.css'), 'utf8');

test('the machine-chip link keeps an outline of its own when focused', () => {
    assert.doesNotMatch(CSS, /\.mf a:focus-visible\{outline:none\}/);
    assert.match(CSS, /\.mf a:focus-visible\{outline:2px solid var\(--keel\);outline-offset:2px/);
});

test('no rule gives the ring to the chip inside it any more', () => {
    assert.doesNotMatch(CSS, /\.mf a:focus-visible \.chip\{outline/);
});
```

- [ ] **Step 2: Run it and watch it fail.**

```sh
node --test tests/station-focus-ring-mobile.test.js
```

- [ ] **Step 3: Move the ring.** In `assets/station/mobile.css`, replace lines 588-589 (the two `.mf a:focus-visible` rules) with:

```css
.mf a:focus-visible{outline:2px solid var(--keel);outline-offset:2px;border-radius:var(--r-pill)}
```

- [ ] **Step 4: Run it and the phone CSS tests, and watch them pass.**

```sh
node --test tests/station-focus-ring-mobile.test.js tests/station-mobile-touch.test.js tests/station-mobile-polish.test.js tests/mobile-spacing.test.js
```

- [ ] **Step 5: Commit.**

```sh
git add assets/station/mobile.css tests/station-focus-ring-mobile.test.js
git commit -m "fix: the machine-chip links show their own focus ring"
```

## Task 15: Desktop links, the day plot and the docs search show a focus indicator (station-a11y-3, desktop)

**Files:**
- Modify: `assets/station/projects-page.css:38-39` — `.pt-nm>a:focus-visible`
- Modify: `assets/station/days-page.css:157` — `.tvu-plot rect:focus-visible`
- Modify: `assets/station/docs-page.css:13-14` — `.dq-box input:focus-visible`
- Test: `tests/station-focus-ring-desktop.test.js`

**Interfaces:**
- Consumes: nothing from earlier tasks.
- Produces: nothing a later task calls.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

By matching, three of the `render-head` focus-visible families have a rule that blanks the element's own indicator and draws a substitute the probe cannot see: `projects` `a` (`.pt-nm>a:focus-visible{outline:none}` with the ring on `::after`, `projects-page.css:38-39`), `days` `rect` (50 rows; `days-page.css:157`: `outline:none` with a stroke), and `docs` `input#dq` (`docs-page.css:13`: `outline:none`, ring on the container). Not located by reading: `a.pt-l2` (no blanking rule exists for it; the base ring at `station.css:83` should apply) and the `sessions` `input` and `button`. After this task a render re-run's `focus-visible` count for `projects`, `days` and `docs` should fall by the numbers above; if `a.pt-l2` or the sessions two remain, measure them by focusing each in the page and reading `getComputedStyle(el).outlineStyle`, and add the rule in a follow-up, not here.

- [ ] **Step 1: Write the failing test.**

In `tests/station-focus-ring-desktop.test.js`, the whole file:

```js
'use strict';
// station-a11y-3: three rules blanked an element's own focus indicator and drew
// a substitute the probe (and the element) could not carry: the projects name
// link, the days plot's rects and the docs search input.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', f), 'utf8');

test('the project name link has an outline of its own', () => {
    const css = read('projects-page.css');
    assert.doesNotMatch(css, /\.pt-nm>a:focus-visible\{outline:none\}/);
    assert.match(css, /\.pt-nm>a:focus-visible\{outline:2px solid var\(--keel\)/);
});

test('a focused day-plot rect keeps its stroke and gains an outline', () => {
    const css = read('days-page.css');
    assert.doesNotMatch(css, /\.tvu-plot rect:focus-visible\{outline:none/);
    assert.match(css, /\.tvu-plot rect:focus-visible\{outline:2px solid var\(--ink\);[^}]*stroke:var\(--ink\);stroke-width:2\}/);
});

test('the docs search input draws its own ring', () => {
    const css = read('docs-page.css');
    assert.match(css, /\.dq-box input:focus-visible\{outline:2px solid var\(--keel\)/);
});
```

- [ ] **Step 2: Run it and watch it fail.**

```sh
node --test tests/station-focus-ring-desktop.test.js
```

- [ ] **Step 3: Write the rules.**

In `assets/station/projects-page.css`, replace lines 38-39 (the two `.pt-nm>a:focus-visible` rules) with:

```css
.pt-nm>a:focus-visible{outline:2px solid var(--keel);outline-offset:-2px;border-radius:var(--r-sm)}
```

In `assets/station/days-page.css`, line 157, replace the rule with:

```css
.tvu-plot rect:focus-visible{outline:2px solid var(--ink);outline-offset:1px;stroke:var(--ink);stroke-width:2}
```

In `assets/station/docs-page.css`, directly after line 13 (`.dq-box input{…outline:none}`), add:

```css
.dq-box input:focus-visible{outline:2px solid var(--keel);outline-offset:4px;border-radius:2px}
```

- [ ] **Step 4: Run it and the page tests, and watch them pass.**

```sh
node --test tests/station-focus-ring-desktop.test.js tests/station-projects-page.test.js tests/station-days-page.test.js tests/station-docs-page.test.js
```

(Drop any name `ls tests | grep -i "projects\|days\|docs"` does not list.)

- [ ] **Step 5: Commit.**

```sh
git add assets/station/projects-page.css assets/station/days-page.css assets/station/docs-page.css tests/station-focus-ring-desktop.test.js
git commit -m "fix: the project link, day plot and docs search show a focus ring"
```

## Task 16: Focusable SVG nodes carry an outline of their own (station-a11y-3, diagram and board)

**Files:**
- Modify: `assets/station/diagram.css:31` — `.dg-pan .pele-node:focus-visible`
- Modify: `assets/station/board-edit.css:165-166` — `.bd-view .cr-badge:focus-visible`
- Test: `tests/station-focus-ring-svg.test.js`

**Interfaces:**
- Consumes: nothing from earlier tasks.
- Produces: nothing a later task calls.

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

By matching: the `g` findings (`f-gate` 5, `f-gate-shell` 5, `f-board` 13, `f-board-drill` 5, `f-board-lanes` 5) are the focusable diagram nodes (`diagram.js:143` sets `tabindex=0` on each `g.pele-node`) and the board's badges (`.cr-badge`). `diagram.css:31` sets `outline:none` and colours the child shapes; `board-edit.css:165` sets `outline:none` on `.cr-badge` and colours `.cr-badge-hit` (line 166). The stroke is a real indicator for a person but is on a child, so the focused `g` has none of its own. Both get an outline back and keep the stroke.

- [ ] **Step 1: Write the failing test.**

In `tests/station-focus-ring-svg.test.js`, the whole file:

```js
'use strict';
// station-a11y-3: the focusable <g> nodes of the diagram and the board had
// outline:none and only a child's stroke to show focus.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', f), 'utf8');

test('a focused diagram node has an outline and keeps its child stroke', () => {
    const css = read('diagram.css');
    assert.doesNotMatch(css, /\.dg-pan \.pele-node:focus-visible\{outline:none\}/);
    assert.match(css, /\.dg-pan \.pele-node:focus-visible\{outline:2px solid var\(--keel\);outline-offset:2px\}/);
    assert.match(css, /\.dg-pan \.pele-node:focus-visible>:is\(rect,path,polygon,circle,ellipse\)\{stroke:var\(--keel\)/);
});

test('a focused board badge has an outline and keeps its hit-area stroke', () => {
    const css = read('board-edit.css');
    assert.match(css, /\.bd-view \.cr-badge:focus-visible\{outline:2px solid var\(--keel\);outline-offset:2px\}/);
    assert.match(css, /\.bd-view \.cr-badge:focus-visible \.cr-badge-hit\{stroke:var\(--keel\)/);
});
```

- [ ] **Step 2: Run it and watch it fail.**

```sh
node --test tests/station-focus-ring-svg.test.js
```

- [ ] **Step 3: Write the rules.**

In `assets/station/diagram.css`, line 31, replace the rule with:

```css
.dg-pan .pele-node:focus-visible{outline:2px solid var(--keel);outline-offset:2px}
```

In `assets/station/board-edit.css`, directly after line 166 (`.bd-view .cr-badge:focus-visible .cr-badge-hit{…}`), add:

```css
.bd-view .cr-badge:focus-visible{outline:2px solid var(--keel);outline-offset:2px}
```

- [ ] **Step 4: Run it and the diagram and board tests, and watch them pass.**

```sh
node --test tests/station-focus-ring-svg.test.js tests/station-board-edit.test.js tests/station-diagram.test.js
```

(Drop any name `ls tests | grep -i "board-edit\|diagram"` does not list.)

- [ ] **Step 5: Commit.**

```sh
git add assets/station/diagram.css assets/station/board-edit.css tests/station-focus-ring-svg.test.js
git commit -m "fix: focused diagram nodes and board badges carry an outline"
```

## Task 17: The header stops forcing sideways scroll at 305px (station-a11y-3, reflow)

**Files:**
- Modify: `assets/station/station.css:1996-2014` — inside the `@media (max-width:999px)` block, the keel mast's own padding (range `1996-2014`)
- Read: `tests/station-probe.js` — `probe()`
- Read: `assets/station/index.html` — the static `<header class="mast">` the test copies
- Test: `tests/station-reflow-305.test.js`

**Interfaces:**
- Consumes: `probe(...)` from Task 1.
- Produces: nothing a later task calls.

**Dispatch:** implementer, sonnet, high — the cause is unmeasured: the reading names one rule, and the index's different overflow widths per page (317, 384, 420, 422) say more than one thing is wide; the implementer measures first and edits for what the measurement shows.

Cause is unmeasured. Twelve pages reported "scrolls sideways at width 305": `home`/`live` 422 wide, `f-plan`/`f-plan-shell` 420, `sessions` 384, `project`/`settings`/`days` 317, the weekly pages 362 at 320. The 317-wide trio overflow by 12px, which is what the header alone would give, and the code reading names one rule for it: below 1000px `@media (max-width:999px){ .mast{padding-left:16px;padding-right:16px} }` (`station.css:2006`) has specificity (0,1,0) while `:root[data-style=keel] .mast{padding-left:32px}` (line 1377) has (0,3,0) and is the active style, so the narrow rule's left padding never applies and the header keeps 16px more than intended. This task states that fix and measures whether it is the cause. Settled with Task 10: `f-plan-shell`'s extra `s-shells x` is that task's; this task does not touch it.

- [ ] **Step 1: Measure first** (`FANKEEL_BROWSER` set). Write the failing test below, run it, and read what it prints. If it is green before the CSS change, the header with these stand-in widths is not the cause on the real pages: run the next command against a server on port 28888 (`node scripts/station.js serve --port 28888`) for each of `home`, `project`, `sessions`, `f-plan` and record which pages still show `page` in `overflow`, then widen the test's stand-ins to the real widths from `.fankeel/build/render-head/guest/home.html` (the `<header class="mast">` there) before changing any CSS:

```sh
node scripts/render.js http://127.0.0.1:28888/#/project --layout --viewport 305,900 --out .fankeel/build/reflow-measure
```

- [ ] **Step 2: Write the failing test.**

In `tests/station-reflow-305.test.js`, the whole file:

```js
'use strict';
// station-a11y-3: below 1000px the keel header kept its 32px left padding, because the
// narrow rule's specificity is lower, and the page scrolled sideways at 305px.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { findBrowser } = require('../scripts/render.js');
const { probe } = require('./station-probe.js');

const ASSETS = path.join(__dirname, '..', 'assets', 'station');
const CSS = fs.readFileSync(path.join(ASSETS, 'station.css'), 'utf8');
const skip = findBrowser() ? false : 'no Chromium-family browser on this machine';

// index.html's own header, with what station.js writes into it replaced by boxes of the widths
// .fankeel/build/render-head/guest/home.html shows: a 32px theme button, a 32px bell, the
// language button, the page title.
const INDEX = fs.readFileSync(path.join(ASSETS, 'index.html'), 'utf8');
const HEADER = /<header class="mast"[\s\S]*?<\/header>/.exec(INDEX)[0]
    .replace('<nav class="crumbs" id="side" aria-label="位置"></nav>', '<nav class="crumbs" id="side"><h1 class="ptitle">現在</h1></nav>')
    .replace('<div class="appear" id="appear" role="group" aria-label="外觀"></div>', '<div class="appear" id="appear"><button type="button" class="themebtn" style="width:32px;height:32px"></button></div>')
    .replace('<div class="fk" id="fk" data-block="bell"></div>', '<div class="fk" id="fk" data-block="bell"><button type="button" class="fkb" style="width:32px;height:32px"></button></div>');

test('the narrow-screen block gives the keel header its own 16px padding', () => {
    const at = CSS.indexOf('@media (max-width:999px){');
    const media = CSS.slice(at, CSS.indexOf('\n}', at));
    assert.match(media, /:root\[data-style=keel\] \.mast\{padding-left:16px;padding-right:16px\}/);
});

test('the page does not scroll sideways at 305px with the header drawn @slow', { skip }, () => {
    const got = probe({
        viewport: '305,900',
        css: ['station.css'],
        body: HEADER + '<div class="shell"><aside id="nav"></aside><main class="page" id="page"></main></div>',
        measure: 'function () { var de = document.documentElement; return { sw: de.scrollWidth, cw: de.clientWidth }; }',
    });
    assert.ok(!got.layout.overflow.includes('page'), JSON.stringify(got.layout) + ' ' + JSON.stringify(got.out));
    assert.ok(got.out.sw <= got.out.cw, 'scrollWidth ' + got.out.sw + ' over clientWidth ' + got.out.cw);
});
```

- [ ] **Step 3: Run it and watch the CSS test fail.**

```sh
node --test tests/station-reflow-305.test.js
```

Expected: the first test fails; the browser test is the measurement from Step 1.

- [ ] **Step 4: Write the override.** In `assets/station/station.css`, in the `@media (max-width:999px){` block (line 2001), directly after the line `  .mast{padding-left:16px;padding-right:16px;gap:14px}`, add:

```css
  :root[data-style=keel] .mast{padding-left:16px;padding-right:16px}
```

- [ ] **Step 5: Run it and the shell tests, and watch them pass.**

```sh
node --test tests/station-reflow-305.test.js tests/station-shell-size.test.js tests/layout.test.js
```

- [ ] **Step 6: Acceptance re-run, when the four render servers are up** (`FANKEEL_BROWSER` set):

```sh
node scripts/render.js --config .fankeel/build/task-20261108T235318/render-28892-v2.json --a11y --layout --out .fankeel/build/render-after
```

Read `reflow` rows in `render-after/index.json`. A page still listed (the 384 and 420-422 wide ones are the likely survivors) has a second wide element: find it by running `node scripts/render.js <that page's url> --layout --viewport 305,900` with `data-block` sections removed one at a time until `page` leaves `overflow`, and record the block in the commit message; that fix is a new task, not this one.

- [ ] **Step 7: Commit.**

```sh
git add assets/station/station.css tests/station-reflow-305.test.js
git commit -m "fix: the keel header drops to 16px padding below 1000px"
```

## Coverage

| promise | task |
|---|---|
| gate-28 盤點 gate 列出抓到的條目: patrol 的 survey gate 要讓人看到 do now 的標題; 完成標準：一支測試證明 patrol survey 報告缺 do now 標題清單時 gate 被拒 | Task 2 |
| gate-28: 另一支證明 gate 頁未展開就看得到這些標題；手機 gate 同樣看得到 | Task 3 (the page); the phone shows the controller's printed report, which Task 2 forces to carry the line, unconfirmed on a device, see Risks |
| station-83 手機 gate 送出列蓋選項: 手機 gate 頁在 680 高度時，固定在底部的送出列蓋住下一個選項; 該測試在修之前是紅的 | Task 8 |
| station-83: 並附改後截圖 | Task 8 Step 5 (`.fankeel/build/task-20261109T165529/after-83/render.png`) |
| station-84 讀不到檔案的文案補下一步: 兩條文案都有下一步，且有測試斷言新字串 | Task 4 |
| station-85 重試成功後錯誤訊息自動消失: 每條有重試的訊息，成功後畫面上不再留著舊的錯誤 | Task 6 (the one message found stuck; the four others listed in the task are not) |
| station-86 剪貼簿不存在時複製按鈕沒回饋: 沒有 navigator.clipboard 的環境按下去會顯示說明 | Task 7 |
| station-87 cmp 送出失敗文案補原因: 兩處文案與 poll 那條一致，相關測試先紅後綠 | Task 5 |
| todo-8 (station wording): the station's TODO form no longer states the 200-character entry cap (`assets/station/i18n.js:648`, `assets/station/dispatch-table.js:608`); the lib and check half is group B | Task 5 |
| station-a11y-1 station 對比度與點擊目標不足: 對比至少 4.5:1 | Task 11 (faint, hint) and Task 12 (toggle, settings captions) |
| station-a11y-1: 點擊目標至少 24px 且間距足夠 | Task 13 (24px floor) and Task 9 (the `a.hm-lv` 8px spacing;  `i.seg` marks, the `weekly-report` `a` and the probe's 44px line are not covered, see Risks) |
| station-a11y-3: 手機 cell m-home（11 項）、m-offline（6 項）、m-rc（6 項）也有 a11y 問題 | Tasks 14 covers the 8, 4 and 4 that exist in the render output; the other 3, 2 and 2: struck — they appear in no file of the render-head or render-base output, so there is nothing to fix or test against |
| station-a11y-3 focus-visible 缺失與 reflow: focus-visible 項目清零 | Task 14 (mobile), Task 15 (desktop) and Task 16 (SVG nodes); `a.pt-l2` and the sessions `input`/`button` are not located, see Task 15 |
| station-a11y-3: reflow 在 305px 寬多個桌機頁會橫向捲動 | Task 17 (the header), with the `f-plan-shell` shell row in Task 10 |
| station-layout-1 live-page 區塊溢出: home 與 live 不再出現 live-page y 溢出，並加一個 1600x1000 的版面測試; 重跑 render 比對 | Task 9 (test, then Step 5 re-run) |
| station-layout-2 plan-shell 頁溢出: f-plan-shell 不再有 page 與 s-shells x 溢出，並加一個版面測試; 重跑 render 比對 | Task 10 (test, then Step 6 re-run) |
