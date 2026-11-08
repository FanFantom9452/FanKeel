---
status: current
task: task-20261107T230812
---

# Gate page and gate rules (group A) Implementation Plan

**Goal:** A new gate states its decision after the task and keeps every option description to 100 characters, and the station's gate page (desktop and phone) draws every question, a two-layer description and one send in a single column, clean under `render.js --a11y --layout` at 305 and 412 wide.
**Architecture:** The two new rules live inside `formatProblems` (lib/handoff.js), which only runs when a caller passes the next stage, so a record read for display is never re-validated; `ALWAYS[0]` (lib/stages.js) gains the six characters `，<決定>？`. The gate page is rebuilt in `assets/station/gate-frame.js` from the approved mockup's blocks (data-block names carried literally), the answer path in `assets/station/focus-page.js` is widened to a map of every question, and the phone answer sheet in `assets/station/mobile.js` takes the same stem, steps and two-layer description; the two stylesheets carry the mockup's rules and the design-13 / design-14 a11y fixes.
**Tech Stack:** Node `>=22.13`, zero dependencies, `node --test`; browser files are ES5 IIFEs; `scripts/render.js` drives a local Chrome over DevTools.
**Spec:** [2026-11-08-gate-board-design.md](2026-11-08-gate-board-design.md)

Spec sections owned here: §1, §2, §3 and the first two lines of `## 證明做完`; plus TODO `docs/90-agent/todo/design-13.md` and `docs/90-agent/todo/design-14.md`. Mockup: `.fankeel/build/2026-11-08-gate-layout/mockup.html` (built by `gen.js` from `mockup.css.txt`, `mockup.js.txt`, `frame.css.txt`); review fixes already in it: `.fankeel/build/task-20261107T230812/mockup-review.md`.

## Global Constraints

Generated from `package.json`, `CONTRIBUTING.md` (this repository has no `CLAUDE.md`; CONTRIBUTING.md:3 says so), `.fankeel/map.md` and the tests, at HEAD 4c0d09a61.

- `package.json` `"engines": { "node": ">=22.13" }`, no `"dependencies"` key; none may be added (CONTRIBUTING.md:36 "no new dependency"; `scripts/render.js:5` "Zero dependencies").
- Test runner: `npm test` = `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`; `npm run test:fast` adds `--test-skip-pattern=@slow`. An implementer runs only its own test files (`node --test tests/<file>.test.js`), never the full suite.
- A new test file has to be staged (`git add`) before `tests/source.test.js` can see it, and every exported name needs an importer (CONTRIBUTING.md:19; `tests/source.test.js:144`).
- `assets/station/*.js` are ES5 browser IIFEs: `var`, `function`, string concatenation, no arrow functions, no template literals, 4-space indentation (gate-frame.js, mobile.js, focus-page.js as written). `lib/*.js` are CommonJS `'use strict'`, `const`, arrows, 4 spaces.
- gate-frame.js strings: every Chinese string goes through `loc('<ns>.<key>', '<zh>')` with an `EN` entry, every `EN` key is used, and no CJK character sits inside any other single-quoted literal — `tests/station-module.js:16` `CJK = /[\u3400-\u9fff\uf900-\ufaff\u3000-\u303f\uff00-\uffef]/` covers `，` `？` `、` `；` `。`, so write them as `\uff0c` `\uff1f` `\u3001` `\uff1b` `\u3002` or inside a regex literal (`stringsLeft`, tests/station-module.js:37-60). gate-frame.js never fetches: `/fetch\(|XMLHttpRequest|sendBeacon/` must not match it (tests/station-gate-free.test.js:82).
- mobile.js strings go through `t('<key>')` with an entry in both `STR.zh` (assets/station/mobile.js:20-100) and `STR.en` (:103-180).
- The rule injection is capped: `tests/render.test.js:579` `size < (stage === 'survey' ? 2430 : 2400)`. Measured 2026-11-08 at HEAD: survey 2416, audit 2383, build 2382, design 2360, plan 2357, land 2356, verify 2307 — survey has 13 characters of room.
- ALWAYS pins: `ALWAYS[1].length <= 84` and it starts `Background belongs in the option` and holds `consequence first`, `stem is one line` (tests/gate-stem-line.test.js:28-34); `ALWAYS.join(' ')` matches `/in the option descriptions/` (tests/stages.test.js:301); `ALWAYS[0]` matches `/Header: \`This→Next\`, \`→Next\` past 12 columns; stem/`, `/This -> Next \| project : task/`, `/initial capital/` and the option-two sentence (tests/stages.test.js:257-269).
- Gate shape caps already enforced: `MAX_HEADER_WIDTH = 12` (lib/handoff.js:237), `MAX_QUESTIONS = 4` (:245), `MIN_FIRST_OPTIONS = 3` (:260), 2 to 4 options per question (`shapeProblem`); the station page draws at most 9 options (tests/station-gate-frame.test.js:174).
- Old records are never re-validated: `readGate(file)` with no `next` skips `formatProblems` (lib/handoff.js:500-509; callers lib/gatereport.js:267, scripts/task.js:1173, hooks/gate.js:200). The new rules go inside `formatProblems` and nowhere else.
- a11y thresholds the render probe applies: targets 44x44, 8px between targets (`lib/probes/a11y.js:11-12` `TAP = 44`, `GAP = 8`), contrast 4.5:1 (3:1 large text), a focus indicator on every focusable, no sideways scroll at the shot width.
- `scripts/render.js` needs `FANKEEL_BROWSER` set to the full path `C:\Program Files\Google\Chrome\Application\chrome.exe` on this machine.
- Fixture stations (`.fankeel/render.json`): `node tests/fixtures/focus-station.js --port 28890` serves the gate page at `http://127.0.0.1:28890/f/f0c05000-0000-4000-8000-000000000001/gate`; `node tests/fixtures/mobile-station.js --port 28889` serves `/m`.
- Filing (`.fankeel/map.md`): plans in `docs/90-agent/plans` (`status: design-intent`), reference in `docs/90-agent/reference`, index `docs/README.md`.
- Commits: `<type>: <subject>` — `fix:`, `docs:`, `chore:` (git log, e.g. `fix: flip.js exports only what something imports`). The version moves at land through `scripts/version.js`, not in a task.
- One shared checkout with parallel sessions: no `git stash`, `checkout`, `reset` or `clean`.
- The mockup's data-block names are carried literally: `gate-frame`, `gate-head`, `gate-task`, `gate-talk`, `gate-question`, `gate-stem`, `gate-steps`, `gate-options`, `gate-desc`, `gate-free`, `gate-send`, `gate-reading`, `gate-jump`, `gate-main`, `m-ask-sheet`.

## Risks

- Twenty-two existing test files hold gate stems with no `，…？` clause or a description past 100 characters; patching a copy of HEAD with the two rules turned exactly these red: await-gate-rules, await, gate-batch, gate-check-patrol, gate-check-review, gate-check, gate-format, gate-header-move, gate-layout-doc, gate-patrol, gate-problems, gate-report, gate-stem-line, gate-write-ids, gate-write-patrol, gate-write, gate, handoff-patrol-split, handoff-patrol, handoff, resume-board-changes, resume — Task 1 — it reruns each before and after its change and touches only stem and description strings in them.
- The injection budget leaves survey 13 characters — Task 1 — it adds only `，<決定>？` (6) to ALWAYS[0], leaves ALWAYS[1] (pinned at 84) alone, lets the refusal text carry the 100-character rule, and reruns tests/render.test.js.
- The index row's interface cell says `formatProblem(gate)` returns a string or `''`; the function is `formatProblem(gate, next, route)` returning `{ at, detail }` or `null`, and hooks/gate.js:412 and scripts/gate-check.js read that shape — Task 1 — keeps the real signature; no other group consumes it. The controller should correct the cell.
- The answer path: POST /answer already takes a map from every question asked to its answer and refuses a partial one (scripts/station.js:1283-1294), but `focusAnswerOf` (assets/station/focus-page.js:256-271) offers an answer only for exactly one question and sends one string — Task 3 — re-reads those lines first; `assets/station/focus-page.js` is not on the index row, no other group lists it, and Task 3 adds it. The controller should add it to the row.
- `docs/90-agent/reference/gate-layout.md` describes the old card (descriptions open by default, a pick button per option) and is read by tests/station-gate-layout.test.js; group C moves skill text into `docs/90-agent/reference/*.md` pages — Task 3 — runs `git log -3 --format=%h%x20%s -- docs/90-agent/reference/gate-layout.md` before editing and stops if a C commit touched it.
- `skills/fankeel/SKILL.md` (group C) still teaches the stem as `This -> Next | project : task` (pinned by tests/gate-capitals-text.test.js:13); not touched here — none of these tasks; verify names it.
- design-13 items 3 and 4 (two `button.btn` 4px apart, an unnamed button at 3.46:1) may be drawn by group B's board-edit.js / station.css — Task 4 — fixes them only under `.gt-frame` in gate-frame.css and reports any finding whose element no group-A file draws.
- The phone option becomes `div.opt.gs-o > label.gs-hit` (the 細節 button cannot sit inside a label); two tests pin `<span class="opt-d">…</span>` (tests/station-mobile-compact-flow.test.js:164, tests/station-mobile-compact-lists.test.js:63-64) — Task 5 — emits that exact span for a description with no second layer; the sheet looks unstyled between Task 5 and Task 6, which land in the same build.
- Free text with several questions: a question with no pick takes the text; when every question has a pick, the text rides on question one after a line break so a 標記 line still reaches the session — Task 3 — this is the one behaviour the mockup does not show; its test pins it.
- The TODO entries design-13 and design-14 are closed at land, not in these tasks (their files are on no group's row).

## Task 1: Decision clause and 100-character descriptions in formatProblems

**Files:**
- Modify: `lib/handoff.js:230-330` — `formatProblems` (:286-317) appends two checks; a `MAX_DESCRIPTION` constant beside `MAX_QUESTIONS` (:245)
- Modify: `lib/stages.js:120-135` — `ALWAYS[0]` (:125) only
- Read: `hooks/gate.js` — :412 calls `formatProblem({ questions }, next, route)`; unchanged
- Test: `tests/handoff-decision.test.js`
- Test: `tests/await-gate-rules.test.js`
- Test: `tests/await.test.js`
- Test: `tests/gate-batch.test.js`
- Test: `tests/gate-check-patrol.test.js`
- Test: `tests/gate-check-review.test.js`
- Test: `tests/gate-check.test.js`
- Test: `tests/gate-format.test.js`
- Test: `tests/gate-header-move.test.js`
- Test: `tests/gate-layout-doc.test.js`
- Test: `tests/gate-patrol.test.js`
- Test: `tests/gate-problems.test.js`
- Test: `tests/gate-report.test.js`
- Test: `tests/gate-stem-line.test.js`
- Test: `tests/gate-write-ids.test.js`
- Test: `tests/gate-write-patrol.test.js`
- Test: `tests/gate-write.test.js`
- Test: `tests/gate.test.js`
- Test: `tests/handoff-patrol-split.test.js`
- Test: `tests/handoff-patrol.test.js`
- Test: `tests/handoff.test.js`
- Test: `tests/resume-board-changes.test.js`
- Test: `tests/resume.test.js`

**Interfaces:**
- Consumes: none
- Produces: `formatProblems(gate, next, route)` (unchanged signature, `{ at, detail }[]`) appends, after every existing check, `{ at: 'questions[0].question', detail }` with `detail` containing `，<決定>？` when the stem has no `，<clause>？` after `<project> : `, and `{ at: 'questions[i].options[j].description', detail }` with `detail` matching `/\d+ characters, 100 is the cap/` for any description over 100 code points. `formatProblem` / `gateProblems` / `gateProblem` / `readGate` keep their shapes. `ALWAYS[0]` contains ``stem `This -> Next | project : task，<決定>？` ``.

**Dispatch:** implementer, opus — two rule checks plus fixture repair across 22 test files whose first-failure expectations have to be read, not search-and-replaced.

1. Write the failing test `tests/handoff-decision.test.js`:

In `tests/handoff-decision.test.js`, the whole file:

```js
'use strict';
// design 2026-11-08-gate-board-design §1, §2: a new gate's stem carries the decision after the
// task, and no option description runs past 100 characters (a CJK character counts one). Both
// live in formatProblems, so a gate read without a next stage (an old record) is not held to them.
const test = require('node:test');
const assert = require('node:assert/strict');
const { formatProblem, formatProblems, gateProblems, gateHeader } = require('../lib/handoff.js');
const { ALWAYS } = require('../lib/stages.js');

const ROUTE = ['survey', 'design', 'plan', 'build', 'land'];
const STEM = 'Plan -> Build | fankeel : 盤點，照 plan 進 build？';
const gate = (question, d1) => ({
    questions: [{ header: gateHeader('Plan', 'Build'), question, multiSelect: false, options: [
        { label: 'Go to Build (Recommended)', description: d1 === undefined ? '開始 build。' : d1 },
        { label: 'Stay in Plan', description: '重寫 plan。' },
        { label: '暫停', description: '停在 plan。' }] }],
    next: 'pause here',
});

test('a stem with the decision after the task passes', () => {
    assert.deepEqual(gateProblems(gate(STEM), 'build', ROUTE), []);
});

test('a stem with no decision clause is refused at the question, naming the clause', () => {
    for (const q of ['Plan -> Build | fankeel : 盤點', 'Plan -> Build | fankeel : 盤點 要進 build 嗎？',
        'Plan -> Build | fankeel : 盤點，？', 'Plan -> Build | fankeel : 盤點，進 build']) {
        const p = formatProblem(gate(q), 'build', ROUTE);
        assert.ok(p, q);
        assert.equal(p.at, 'questions[0].question', q);
        assert.match(p.detail, /，<決定>？/);
    }
});

test('a description of 101 characters is refused and 100 passes, a CJK character counting one', () => {
    assert.deepEqual(gateProblems(gate(STEM, '字'.repeat(100)), 'build', ROUTE), []);
    const p = formatProblem(gate(STEM, '字'.repeat(101)), 'build', ROUTE);
    assert.equal(p.at, 'questions[0].options[0].description');
    assert.match(p.detail, /101 characters, 100 is the cap/);
    const two = gate(STEM);
    two.questions.push({ header: 'Q2', question: '第二題？', multiSelect: false,
        options: [{ label: 'a', description: 'x'.repeat(101) }, { label: 'b', description: 'y' }] });
    assert.equal(formatProblems(two, 'build', ROUTE).at(-1).at, 'questions[1].options[0].description');
});

test('the older rules come first, so a gate refused before keeps its first reason', () => {
    const bad = gate('Plan -> Build | fankeel : 盤點');
    bad.questions[0].header = 'Plan';
    assert.equal(formatProblem(bad, 'build', ROUTE).at, 'questions[0].header');
});

test('a gate read without a next stage, as an old record is, is not held to the new rules', () => {
    assert.deepEqual(gateProblems(gate('Plan -> Build | fankeel : 盤點', '字'.repeat(232))), []);
});

test('the always-on rule shows the decision after the task, and stays under the pinned openings', () => {
    assert.match(ALWAYS[0], /stem `This -> Next \| project : task，<決定>？`, initial capital\./);
    assert.ok(ALWAYS[1].length <= 84);
});
```

2. Run it and watch it fail:

```sh
node --test tests/handoff-decision.test.js
```

3. Write the implementation.

In `lib/handoff.js`, after `const MAX_QUESTIONS = 4;` (:245), add:

```js
// design 2026-11-08 §2: today's gates ran p50 99, p90 156, max 232 characters per description;
// a list or background past this goes in the report, and the gate page folds the rest past 60.
const MAX_DESCRIPTION = 100;
```

In `lib/handoff.js`, in `formatProblems`, replace the closing two lines `if (twoBad) out.push(twoBad);` / `return out;` (the second pair, after the option-one check) with:

```js
    if (twoBad) out.push(twoBad);
    // design 2026-11-08 §1: the station shows the clause after the task as the gate's heading.
    if (!/ : [^\uff0c]+\uff0c\s*\S.*\uff1f$/.test(String(q.question))) {
        out.push({ at: at + 'question', detail: 'question carries no decision: after "<project> : <task>" write "，<決定>？" — the clause after the task, ending in ？, is the gate page\'s heading' });
    }
    for (const [i, x] of gate.questions.entries()) {
        for (const [j, o] of (Array.isArray(x && x.options) ? x.options : []).entries()) {
            const n = Array.from(String((o && o.description) || '')).length;
            if (n > MAX_DESCRIPTION) {
                out.push({ at: 'questions[' + i + '].options[' + j + '].description', detail: 'option ' + (j + 1) + ' description is ' + n + ' characters, ' + MAX_DESCRIPTION + ' is the cap (a CJK character counts one): say the consequence first and move lists and background into the report' });
            }
        }
    }
    return out;
```

In `lib/stages.js`, in `ALWAYS[0]` (:125), change the one span ``stem `This -> Next | project : task`, initial capital.`` to ``stem `This -> Next | project : task，<決定>？`, initial capital.`` — nothing else in the array changes.

4. Run it and watch it pass, then repair the fixtures:

```sh
node --test tests/handoff-decision.test.js
node --test tests/render.test.js --test-name-pattern="readable preamble"
```

The render test's diagnostics must show survey below 2430 and every other stage below 2400. Then run each of the 22 listed test files. In each failing one, change only fixture strings: a stem `X -> Y | p : task <words>？` becomes `X -> Y | p : task，<words>？` (a full-width space or a plain space before the clause becomes `，`; a stem with no `？` gains `，要進 Y 嗎？`), and a description over 100 characters is cut below 101. Where a test asserts the exact text of a stem it echoes back (a refusal message, a rendered line), update that expected string to the same new stem. A test whose purpose is the refusal of a malformed stem keeps its malformed stem. Rerun each file until it passes:

```sh
for f in await-gate-rules await gate-batch gate-check-patrol gate-check-review gate-check gate-format gate-header-move gate-layout-doc gate-patrol gate-problems gate-report gate-stem-line gate-write-ids gate-write-patrol gate-write gate handoff-patrol-split handoff-patrol handoff resume-board-changes resume; do node --test tests/$f.test.js 2>&1 | grep -E "^ℹ fail" | sed "s/^/$f /"; done
```

5. Commit: `git add tests/handoff-decision.test.js` then `fix: a new gate states its decision and keeps descriptions to 100 characters`.

## Task 2: Stem and description helpers on the gate page

**Files:**
- Modify: `assets/station/gate-frame.js` — four functions and two EN keys after `esc()` (:54); four names on `api` (:346)
- Read: `tests/station-module.js` — `page()` and `stringsLeft()` the test boots the module with
- Test: `tests/gate-frame-stem.test.js`

**Interfaces:**
- Consumes: none
- Produces: on `FK_GATE` / `module.exports`: `stemParts(question: string, task: string) → { from: string, to: string, project: string, task: string, decision: string }` (no match: every field `''` but `decision`, which is the whole question); `descParts(d: string) → { lead: string, rest: string, fold: boolean }` (`fold` when `rest` runs past 60 code points); `stemHtml(p, id: string, tag?: 'h2'|'h3') → string` (`<div class="gs-stem" data-block="gate-stem">` holding an optional `<p class="gt-meta gs-meta">` and `<h2 class="gt-q" id="<id>">`); `descHtml(d: string, id: string, open: boolean) → string` (`''` for no description; else `<div class="gs-desc" data-block="gate-desc"><p class="gt-d gs-lead">…</p>` + optional `<p class="gs-rest" id="<id>"[ hidden]>` + optional `<button type="button" class="gs-dt" data-dt="<id>" aria-expanded aria-controls="<id>">細節…</button>`). EN keys `gf.to`, `gf.detail`.

**Dispatch:** implementer, opus — the splitting rules decide what every gate heading says, old records included.

1. Write the failing test.

In `tests/gate-frame-stem.test.js`, the whole file:

```js
'use strict';
// design 2026-11-08-gate-board-design §1, §2: the gate page splits a stem into a small meta row and
// the decision heading (an old stem with no decision falls back to the task title), and a
// description into its consequence and the rest, which folds behind 細節 past 60 characters.
const test = require('node:test');
const assert = require('node:assert/strict');
const { page, stringsLeft } = require('./station-module.js');

const boot = () => page(['gate-frame.js'], { sessions: [] }).M['gate-frame.js'];
const plain = (o) => JSON.parse(JSON.stringify(o));

test('the stem splits where the session\'s task title ends', () => {
    assert.deepEqual(plain(boot().stemParts('Audit -> Land | fankeel : 教授 11-01 功能，修完再進 Land？', '教授 11-01 功能')),
        { from: 'Audit', to: 'Land', project: 'fankeel', task: '教授 11-01 功能', decision: '修完再進 Land？' });
    assert.equal(boot().stemParts('Survey -> Plan | fankeel : TODO 全表盤點 — 47 條已逐條看過，要進 Plan 嗎？', 'TODO 全表盤點').decision,
        '47 條已逐條看過，要進 Plan 嗎？');
});

test('without the task title the first ， ends the task; an old stem has no decision', () => {
    const G = boot();
    assert.deepEqual(plain(G.stemParts('Plan -> Build | fankeel : 盤點，進 build？', '')),
        { from: 'Plan', to: 'Build', project: 'fankeel', task: '盤點', decision: '進 build？' });
    assert.equal(G.stemParts('Plan -> Build | fankeel : 盤點', '盤點').decision, '');
    assert.deepEqual(plain(G.stemParts('Go to build?', 'x')), { from: '', to: '', project: '', task: '', decision: 'Go to build?' });
});

test('stemHtml puts the move, project and task in the meta row and the decision in the heading', () => {
    const G = boot();
    const html = G.stemHtml(G.stemParts('Audit -> Land | fankeel : 教授，修完再進？', '教授'), 'gq-q');
    assert.ok(html.startsWith('<div class="gs-stem" data-block="gate-stem"><p class="gt-meta gs-meta">'));
    assert.match(html, />Audit<\/span><span class="gs-arw" aria-label="到">→<\/span><span class="gt-st"[^>]*>Land<\/span>/);
    assert.match(html, /<span>fankeel<\/span><span class="sep" aria-hidden="true">·<\/span><span class="gs-tt">教授<\/span><\/p>/);
    assert.ok(html.endsWith('<h2 class="gt-q" id="gq-q">修完再進？</h2></div>'));
    assert.match(G.stemHtml(G.stemParts('Plan -> Build | fankeel : 盤點', '盤點'), 'q', 'h3'), /<h3 class="gt-q" id="q">盤點<\/h3>/);
    assert.ok(!G.stemHtml(G.stemParts('Plan -> Build | fankeel : 盤點', '盤點'), 'q').includes('gs-tt'));
    assert.equal(G.stemHtml(G.stemParts('Go to build?', ''), 'q'), '<div class="gs-stem" data-block="gate-stem"><h2 class="gt-q" id="q">Go to build?</h2></div>');
});

test('a description splits at the first ；or 。, and only a rest past 60 characters folds', () => {
    const G = boot();
    assert.deepEqual(plain(G.descParts('先修 10 處；清單見報告。')), { lead: '先修 10 處', rest: '清單見報告。', fold: false });
    assert.deepEqual(plain(G.descParts('Approve the plan.')), { lead: 'Approve the plan.', rest: '', fold: false });
    assert.equal(G.descParts('後果；' + '字'.repeat(61)).fold, true);
    assert.equal(G.descParts('後果；' + '字'.repeat(60)).fold, false);
});

test('descHtml: the lead at body ink, the rest folded behind 細節 until opened', () => {
    const G = boot();
    assert.equal(G.descHtml('', 'd', false), '');
    assert.equal(G.descHtml('只有一句', 'd', false), '<div class="gs-desc" data-block="gate-desc"><p class="gt-d gs-lead">只有一句</p></div>');
    const long = '後果；' + '字'.repeat(61);
    const shut = G.descHtml(long, 'gq-d-0-1', false);
    assert.match(shut, /<p class="gs-rest" id="gq-d-0-1" hidden>/);
    assert.match(shut, /<button type="button" class="gs-dt" data-dt="gq-d-0-1" aria-expanded="false" aria-controls="gq-d-0-1">細節/);
    const open = G.descHtml(long, 'gq-d-0-1', true);
    assert.match(open, /<p class="gs-rest" id="gq-d-0-1">/);
    assert.match(open, /aria-expanded="true"/);
    assert.ok(!G.descHtml('後果；短的', 'd', false).includes('gs-dt'), 'a short rest shows without a button');
});

test('every new string has English', () => {
    assert.deepEqual(stringsLeft('gate-frame.js', boot().EN), []);
});
```

2. Run it and watch it fail:

```sh
node --test tests/gate-frame-stem.test.js
```

3. Write the implementation.

In `assets/station/gate-frame.js`, in `EN` after `'gf.marked': 'Marked: ',`, add:

```js
        'gf.to': 'to',
        'gf.detail': 'Details',
```

In `assets/station/gate-frame.js`, after `function esc(s) { return kit().esc(s); }` (:54), add:

```js
    // `This -> Next | project : task\uff0c<decision>\uff1f` -> its parts (design 2026-11-08 §1). The
    // session's task title marks where the task ends; without it the first \uff0c does. A stem with
    // no clause after the task has decision '', and the heading falls back to the task.
    var STEM = /^(\S+) -> (\S+) \| (.+?) : (.+)$/;
    function stemParts(question, task) {
        var q = String(question || ''), m = STEM.exec(q);
        if (!m) return { from: '', to: '', project: '', task: '', decision: q };
        var rest = m[4], tt = String(task || ''), decision = '', at = rest.indexOf('\uff0c');
        if (tt && rest.indexOf(tt) === 0) {
            decision = rest.slice(tt.length).replace(/^\s*[\uff0c,\u2014-]\s*/, '');
            rest = tt;
        } else if (at >= 0) {
            decision = rest.slice(at + 1);
            rest = rest.slice(0, at);
        }
        return { from: m[1], to: m[2], project: m[3], task: rest, decision: decision };
    }
    // A description's lead, up to the first \uff1b or \u3002, is what picking it does; the rest
    // folds behind 細節 past FOLD characters (design 2026-11-08 §2).
    var FOLD = 60;
    function descParts(d) {
        var s = String(d || ''), i = s.search(/[\uff1b\u3002]/);
        var rest = i < 0 ? '' : s.slice(i + 1).trim();
        return { lead: i < 0 ? s : s.slice(0, i), rest: rest, fold: Array.from(rest).length > FOLD };
    }
    function stemHtml(p, id, tag) {
        tag = tag || 'h2';
        var sep = '<span class="sep" aria-hidden="true">·</span>';
        var meta = p.from ? '<p class="gt-meta gs-meta"><span class="gt-st" style="--c:var(--st-' + esc(p.from.toLowerCase()) + ')">' + esc(p.from) + '</span>'
            + '<span class="gs-arw" aria-label="' + loc('gf.to', '到') + '">→</span><span class="gt-st" style="--c:var(--st-' + esc(p.to.toLowerCase()) + ')">' + esc(p.to) + '</span>'
            + sep + '<span>' + esc(p.project) + '</span>' + (p.decision ? sep + '<span class="gs-tt">' + esc(p.task) + '</span>' : '') + '</p>' : '';
        return '<div class="gs-stem" data-block="gate-stem">' + meta + '<' + tag + ' class="gt-q" id="' + id + '">' + esc(p.decision || p.task) + '</' + tag + '></div>';
    }
    function descHtml(d, id, open) {
        if (!d) return '';
        var p = descParts(d);
        return '<div class="gs-desc" data-block="gate-desc"><p class="gt-d gs-lead">' + esc(p.lead) + '</p>'
            + (p.rest ? '<p class="gs-rest" id="' + id + '"' + (p.fold && !open ? ' hidden' : '') + '>' + esc(p.rest) + '</p>' : '')
            + (p.fold ? '<button type="button" class="gs-dt" data-dt="' + id + '" aria-expanded="' + (open ? 'true' : 'false') + '" aria-controls="' + id + '">' + loc('gf.detail', '細節') + kit().icon('chev') + '</button>' : '')
            + '</div>';
    }
```

In `assets/station/gate-frame.js`, in `var api = { … }` (:346), add `stemParts: stemParts, descParts: descParts, stemHtml: stemHtml, descHtml: descHtml,` before `EN: EN`.

4. Run it and watch it pass, and keep the gate-frame suites green (nothing calls the helpers yet):

```sh
node --test tests/gate-frame-stem.test.js tests/station-gate-frame.test.js tests/station-gate-free.test.js
```

5. Commit: `git add tests/gate-frame-stem.test.js` then `feat: gate page splits the stem and the description`.

## Task 3: One column, every question, one send

**Files:**
- Modify: `assets/station/gate-frame.js` — state, `option()`, `freeHtml()`, `ask()`, `paint()`, `pick()`, `more()`, `say()`, `send()`, `onKey()`, `listen()`, `frame()`, `EN`, `api` (:56-346)
- Modify: `assets/station/focus-page.js` — `focusAnswerOf` (:252-272)
- Modify: `docs/90-agent/reference/gate-layout.md` — the L1 and L3 rows and rules 1, 3, 6
- Read: `scripts/station.js` — :1260-1295, POST /answer, the shape of `answers` it accepts
- Read: `docs/90-agent/records/task-20261107T032623/survey.md` — the four-question gate the test reads
- Read: `tests/station-module.js` — `page()`, `stringsLeft()`
- Test: `tests/gate-frame-steps.test.js`
- Test: `tests/station-gate-frame.test.js`
- Test: `tests/station-gate-free.test.js`
- Test: `tests/station-gate-layout.test.js`
- Test: `tests/station-gate-frame-one.test.js`
- Test: `tests/station-focus-module.test.js`

**Interfaces:**
- Consumes: `stemParts`, `descParts`, `stemHtml`, `descHtml` from Task 2 (signatures as there).
- Produces: `frame({ session, gate, tasks, reportHtml, shellsHtml, answer })` where `answer` is `{ questions: string[], send(answers: { [question: string]: string }) }` or the one-question `{ question: string, send(answers) }`; it fits only when it names every question the gate asks, in order. HTML: `<main class="fm gt-frame" data-block="gate-frame">` → `gate-head` → shells → (held) `<section class="dcard gt-ask" id="gt-ask" data-block="gate-question">` → `<div class="gt-read" data-block="gate-reading">` holding `<nav class="gt-jump" data-block="gate-jump">` (held only) and `<div class="gt-main" data-block="gate-main">`. Inside the card: `gate-stem`, then `<ol class="gt-opts gs-opts[ gs-multi]" data-block="gate-options">` (one question) or `<ol class="gs-steps" data-block="gate-steps">` of `<li class="gs-step[ is-done][ is-missing]" data-step="<qi>">` (several), `<p class="gq-cd">`, `gate-free`, `<div class="gs-send" data-block="gate-send">` with `button.gq-pick.gt-send[data-gq-send]`, `p.gs-why#gq-why`, `p.gt-sent#gq-sent`. Option inputs: `input.gs-in[type=radio|checkbox][name="gq<qi>"][value="<n>"][data-gq-in="<qi>"]`; per-question error `p.gs-err#gq-err<qi>[role=alert][hidden]`. API: `pick(qi: number, n: number) → boolean`, `more(id: string)`, `send() → boolean`, `say(kind, text)`, `onKey(e, d)`, `pickable(e, d)`, `listen(d)`, `mark`, `diagrams`, `jump() → boolean`. Class names used by Task 4: `gt-read`, `gt-jump`, `gt-jump-in`, `gt-jump-k`, `gt-jump-q`, `gt-jump-a`, `gs-stem`, `gs-meta`, `gs-arw`, `gs-tt`, `gs-opts`, `gs-multi`, `gs-hit`, `gs-in`, `gs-rd`, `gs-desc`, `gs-lead`, `gs-rest`, `gs-dt`, `gs-steps`, `gs-step`, `gs-sh`, `gs-no`, `gs-state`, `gs-many`, `gs-sq`, `gs-err`, `gs-send`, `gs-why`, `is-done`, `is-missing`.

**Dispatch:** implementer, opus — the answer protocol across frame and page changes shape, and the free-text rule is a judgement the mockup does not draw.

1. Check the answer path before touching sending, and say what you found in the report. Read `scripts/station.js:1260-1295` and `assets/station/focus-page.js:252-272`. At plan time they said: POST /answer parses `answers` as one JSON object, refuses a key that is not a question asked or an empty answer, refuses fewer keys than questions asked (`answers every question asked — N asked, M answered`), and writes `{ answers }` for the hook; `focusAnswerOf` returns `null` unless `pending.questions.length === 1` and posts `{ [question]: text }`. So the server already carries several answers and only the page limits it. If the lines now say otherwise, stop and report.

2. Write the failing test.

In `tests/gate-frame-steps.test.js`, the whole file:

```js
'use strict';
// design 2026-11-08-gate-board-design §3: the gate page draws every question (the 4-question
// survey gate of task-20261107T032623 drew one card), each marked n / N and answered or not;
// a multiSelect question ticks; one send for the whole gate, pressable only once every question
// has an answer, and a press before that marks the open questions; the free text joins the same
// send. One column: the gate, then the report under a bar back to the decision.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { page, stringsLeft } = require('./station-module.js');

const ROOT = path.join(__dirname, '..');
const md = fs.readFileSync(path.join(ROOT, 'docs', '90-agent', 'records', 'task-20261107T032623', 'survey.md'), 'utf8');
const blocks = [...md.matchAll(/```json gate\s*\n([\s\S]*?)```/g)];
const FOUR = JSON.parse(blocks[blocks.length - 1][1]);
const SID = 'abababab-1111-4111-8111-111111111111';
const S = { id: SID, task: 'TODO 全表盤點', project: 'fankeel', state: 'live', stage: 'survey', route: ['survey', 'plan', 'build', 'verify', 'land'], gateAt: 1 };
const GATE = { stage: 'survey', gate: FOUR };
const boot = () => page(['gate-frame.js'], { sessions: [S] }).M['gate-frame.js'];
const asked = (sent, qs) => ({ questions: (qs || FOUR.questions).map((q) => q.question), send: (a) => sent.push(JSON.parse(JSON.stringify(a))) });
const args = (extra) => Object.assign({ session: S, gate: GATE, tasks: [], reportHtml: '<section data-block="gate-report">R</section>', shellsHtml: '' }, extra);
const count = (s, re) => (s.match(re) || []).length;
const box = (value) => ({ value });
const quietDoc = (free) => {
    const D = { on: {}, box: box(free || '') };
    D.addEventListener = (type, fn) => { D.on[type] = fn; };
    D.querySelectorAll = () => [];
    D.querySelector = (sel) => (sel === '[data-gq-free]' ? D.box : null);
    D.getElementById = () => null;
    return D;
};
const inside = (sel) => ({ closest: (s) => (s === sel ? {} : null) });

test('the 4-question survey gate draws four question cards, each n / 4 and not answered yet', () => {
    assert.equal(FOUR.questions.length, 4);
    const html = boot().frame(args());
    assert.equal(count(html, /<li class="gs-step/g), 4);
    for (let i = 1; i <= 4; i++) assert.ok(html.includes('<span class="gs-no">' + i + ' / 4</span>'), i + ' / 4');
    assert.equal(count(html, /<span class="gs-state" data-state-of="\d">還沒答<\/span>/g), 4);
    assert.ok(html.includes('<h2 class="gt-q" id="gq-q">47 條已逐條看過，要進 Plan 嗎？</h2>'), 'question one is the heading');
    assert.ok(html.includes('<h3 class="gs-sq" id="gq-q1">' + FOUR.questions[1].question + '</h3>'));
    assert.equal(count(html, /data-gq-send/g), 0, 'no send without an answer');
    assert.equal(count(boot().frame(args({ answer: asked([]) })), /data-gq-send/g), 1, 'one send for the whole gate');
});

test('one column: the gate, then the report below a bar back to the decision; no side column', () => {
    const html = boot().frame(args());
    const at = (s) => { const i = html.indexOf(s); assert.ok(i >= 0, s); return i; };
    const order = ['data-block="gate-head"', 'data-block="gate-question"', 'data-block="gate-reading"', 'data-block="gate-jump"', 'data-block="gate-main"', 'data-block="gate-report"'].map(at);
    assert.deepEqual(order, [...order].sort((a, b) => a - b));
    assert.ok(!html.includes('gate-side') && !html.includes('gate-columns') && !html.includes('gt-grid'));
    assert.ok(html.includes('<button type="button" class="gt-jump-a" data-gt-jump>'));
    const idle = boot().frame(args({ session: Object.assign({}, S, { gateAt: null }) }));
    assert.ok(!idle.includes('data-block="gate-question"') && !idle.includes('data-block="gate-jump"'));
    assert.ok(idle.includes('data-block="gate-main"'));
});

test('send before every question is answered sends nothing and marks the open ones', () => {
    const G = boot(), D = quietDoc(''), sent = [];
    G.listen(D);
    G.frame(args({ answer: asked(sent) }));
    G.pick(0, 1);
    G.pick(1, 1);
    G.pick(2, 2);
    assert.equal(G.send(), false);
    assert.deepEqual(sent, []);
    const html = G.frame(args({ answer: asked(sent) }));
    assert.match(html, /<li class="gs-step is-missing" data-step="3">/);
    assert.match(html, /<p class="gs-err" id="gq-err3" role="alert">這題還沒答/);
    assert.match(html, /id="gq-err0" role="alert" hidden/);
    assert.match(html, /aria-disabled="true" aria-describedby="gq-why">送出 4 個答案</);
    assert.ok(html.includes('已答 3 / 4：第 4 題還沒答'));
});

test('every question answered: one send carries a map of every question to its raw label', () => {
    const G = boot(), D = quietDoc(''), sent = [];
    G.listen(D);
    G.frame(args({ answer: asked(sent) }));
    [1, 1, 2, 1].forEach((n, qi) => G.pick(qi, n));
    const html = G.frame(args({ answer: asked(sent) }));
    assert.ok(html.includes('4 題都答了'));
    assert.match(html, /class="gq-pick gt-send" data-gq-send>送出 4 個答案</);
    assert.equal(G.send(), true);
    const want = {};
    FOUR.questions.forEach((q, qi) => { want[q.question] = q.options[[1, 1, 2, 1][qi] - 1].label; });
    assert.deepEqual(sent, [want]);
    assert.equal(G.send(), false, 'a second press while sending posts nothing');
});

test('the free text answers every question left without a pick, and rides on question one when all are picked', () => {
    const qs = FOUR.questions.slice(0, 2), gate = { stage: 'survey', gate: { questions: qs, next: 'x' } };
    const G = boot(), D = quietDoc('  我的想法  '), sent = [];
    G.listen(D);
    G.frame(args({ gate, answer: asked(sent, qs) }));
    G.pick(0, 2);
    assert.equal(G.send(), true);
    assert.deepEqual(sent[0], { [qs[0].question]: qs[0].options[1].label, [qs[1].question]: '我的想法' });
    G.say('bad', '409');
    G.pick(1, 1);
    assert.equal(G.send(), true);
    assert.deepEqual(sent[1], { [qs[0].question]: qs[0].options[1].label + '\n我的想法', [qs[1].question]: qs[1].options[0].label });
});

test('a multiSelect question ticks: checkboxes, and its answer joins the labels', () => {
    const q = { header: 'many', question: '要做哪些？', multiSelect: true, options: [{ label: 'a', description: '' }, { label: 'b', description: '' }, { label: 'c', description: '' }] };
    const gate = { stage: 'design', gate: { questions: [q], next: 'x' } }, sent = [];
    const G = boot();
    G.frame(args({ gate, answer: asked(sent, [q]) }));
    const html = G.frame(args({ gate, answer: asked(sent, [q]) }));
    assert.match(html, /<ol class="gt-opts gs-opts gs-multi" data-block="gate-options"/);
    assert.equal(count(html, /type="checkbox"/g), 3);
    G.pick(0, 1);
    G.pick(0, 3);
    G.pick(0, 3);
    G.pick(0, 3);
    G.send();
    assert.deepEqual(sent, [{ '要做哪些？': 'a, c' }]);
});

test('a change on an input picks, and the pick survives the repaint', () => {
    const G = boot(), D = quietDoc('');
    G.listen(D);
    G.frame(args());
    D.on.change({ target: { getAttribute: (a) => (a === 'data-gq-in' ? '1' : null), value: '2', checked: true } });
    assert.match(G.frame(args()), /name="gq1" value="2" data-gq-in="1" checked/);
    assert.match(G.frame(args()), /<li class="gs-step is-done" data-step="1">/);
});

test('a number key picks in the first question still open', () => {
    const G = boot(), D = quietDoc('');
    G.listen(D);
    G.frame(args());
    D.on.keydown({ key: '2', target: { closest: () => null }, preventDefault() {} });
    D.on.keydown({ key: '3', target: { closest: () => null }, preventDefault() {} });
    const html = G.frame(args());
    assert.match(html, /name="gq0" value="2" data-gq-in="0" checked/);
    assert.match(html, /name="gq1" value="3" data-gq-in="1" checked/);
});

test('a description past 60 characters folds behind 細節, and more(id) opens it', () => {
    const q = { header: 'h', question: 'Plan -> Build | fankeel : t，進？', options: [{ label: 'Go to Build', description: '後果；' + '字'.repeat(70) }, { label: 'Stay in Plan', description: '短' }] };
    const gate = { stage: 'plan', gate: { questions: [q], next: 'x' } };
    const G = boot();
    assert.match(G.frame(args({ gate })), /<p class="gs-rest" id="gq-d-0-1" hidden>/);
    G.more('gq-d-0-1');
    assert.match(G.frame(args({ gate })), /<p class="gs-rest" id="gq-d-0-1">/);
});

test('an answer naming other questions does not fit, and the one-question form still does', () => {
    const G = boot();
    assert.ok(!G.frame(args({ answer: { questions: ['Other?'], send() {} } })).includes('data-gq-send'));
    const one = { stage: 'plan', gate: { questions: [FOUR.questions[1]], next: 'x' } };
    assert.ok(G.frame(args({ gate: one, answer: { question: FOUR.questions[1].question, send() {} } })).includes('data-gq-send'));
});

test('the bar back to the decision scrolls to the card', () => {
    const G = boot(), card = { scrolled: 0, scrollIntoView() { this.scrolled++; }, querySelector: () => null };
    const D = quietDoc('');
    D.getElementById = (id) => (id === 'gt-ask' ? card : null);
    G.listen(D);
    G.frame(args());
    D.on.click({ target: inside('[data-gt-jump]') });
    assert.equal(card.scrolled, 1);
});

test('focus-page hands the frame every question the hook holds and posts them as one map', async () => {
    const posts = [];
    const fetch = (url, init) => { posts.push({ url, body: init.body }); return Promise.resolve({ ok: true, text: () => Promise.resolve('answered 2 questions') }); };
    const { M, win } = page(['focus-page.js'], {}, { fetch });
    let got = null;
    win.FK_GATE = { frame(o) { got = o; return '<main></main>'; }, say() {} };
    const qs = FOUR.questions.slice(0, 2).map((q) => ({ question: q.question }));
    const row = Object.assign({}, S, { root: 'F:/ws', pending: { questions: qs } });
    M['focus-page.js'].page({ serve: true, nonce: 'n1', sessions: [row] }, { [SID]: { tasks: [], gate: GATE } }, { id: SID, tab: 'gate' });
    assert.deepEqual([...got.answer.questions], qs.map((q) => q.question));
    got.answer.send({ [qs[0].question]: 'a', [qs[1].question]: 'b' });
    assert.equal(posts[0].url, '/answer');
    assert.deepEqual(JSON.parse(posts[0].body.get('answers')), { [qs[0].question]: 'a', [qs[1].question]: 'b' });
});

test('every string has English', () => {
    assert.deepEqual(stringsLeft('gate-frame.js', boot().EN), []);
});
```

3. Run it and watch it fail:

```sh
node --test tests/gate-frame-steps.test.js
```

4. Write the implementation in `assets/station/gate-frame.js`.

In `assets/station/gate-frame.js`, in `EN`: delete `'gf.pick'`, `'gf.whereSend'`, `'gf.pickedSend'`, `'gf.picked'`, `'gf.freeHint'`; add:

```js
        'gf.count': '{n} questions',
        'gf.many': 'Pick any number',
        'gf.done': 'Answered',
        'gf.todo': 'Not answered yet',
        'gf.miss': 'Not answered yet: pick an option, or write your own answer below',
        'gf.sendN': 'Send {n} answers',
        'gf.whyN': '{a} / {n} answered: question {m} still open',
        'gf.allN': 'All {n} answered',
        'gf.will': 'Sends "{a}"',
        'gf.pickFirst': 'Pick an option first, or write your own answer below',
        'gf.sep': ', ',
        'gf.whereSend1': 'Pick, then press Send; it goes as the answer',
        'gf.whereSendN': 'Pick for every question, then press Send; they all go as the answers',
        'gf.freeHint1': 'With no option picked this is the answer; with one picked it is added after it.',
        'gf.freeHintN': 'A question with no pick takes this text; with every question picked it is added to question 1.',
        'gf.back': 'Back to the decision',
```

In `assets/station/gate-frame.js`, replace the state block and `lineText` (:56-71) with:

```js
    // Per gate: the options picked per question (option numbers), the descriptions opened, the free
    // text, how the last send went, the diagram marks, and whether a send was refused for open
    // questions. The focus page repaints every 5 s; this survives it. A gate is the session, its
    // stage and every question it asks. CUR is the gate the last frame drew.
    var STATE = {}, CUR = { key: null, qs: [] }, heard = false;
    function state(key) { return STATE[key] || (STATE[key] = { picks: {}, more: {}, free: '', said: null, marks: [], flag: false }); }
    // The page's answer for the gate the last frame drew: { questions, send(answers) }.
    var ANSWER = null;
    var CHECK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
    function questionsOf(g) {
        var qs = g && g.gate && Array.isArray(g.gate.questions) ? g.gate.questions : [];
        return qs.filter(function (q) { return q && typeof q.question === 'string'; });
    }
    // An answer fits this gate when it names every question the gate asks, in order; the
    // one-question form `{ question }` is still read.
    function answerFor(a, qs) {
        if (!a || !qs.length) return null;
        var names = Array.isArray(a.questions) ? a.questions : typeof a.question === 'string' ? [a.question] : null;
        if (!names || names.length !== qs.length) return null;
        for (var i = 0; i < qs.length; i++) if (names[i] !== qs[i].question) return null;
        return a;
    }
    // A question is answered by a pick, or by the free text, which answers every question left
    // without one ("Other"). With every question picked, text that is there is added to question
    // one's answer after a line break, so a 標記 line still reaches the session.
    function answered(st, qi) { return (st.picks[qi] || []).length > 0 || Boolean(String(st.free || '').trim()); }
    function answersOf(st) {
        var text = String(st.free || '').trim(), out = {}, missing = 0, picked = 0;
        CUR.qs.forEach(function (q) {
            var labels = (st.picks[q.i] || []).map(function (n) { return q.raw[n - 1]; }).filter(function (l) { return typeof l === 'string'; });
            if (labels.length) { out[q.question] = labels.join(', '); picked++; } else if (text) out[q.question] = text; else missing++;
        });
        if (missing || !CUR.qs.length) return null;
        if (text && picked === CUR.qs.length) out[CUR.qs[0].question] += '\n' + text;
        return out;
    }
    function lineText() {
        if (!ANSWER) return loc('gf.where', '回答在 Claude Desktop 那邊給；這頁只讓你看清楚要核准什麼，不收答案');
        return CUR.qs.length > 1 ? loc('gf.whereSendN', '每題選好再按送出，送出後全部一起當成答案') : loc('gf.whereSend1', '選好再按送出，送出後當成答案');
    }
    function sendLabel() { return CUR.qs.length > 1 ? loc('gf.sendN', '送出 {n} 個答案', { n: CUR.qs.length }) : loc('gf.send', '送出答案'); }
    function whyText(st) {
        var n = CUR.qs.length, miss = CUR.qs.filter(function (q) { return !answered(st, q.i); }).map(function (q) { return q.i + 1; });
        if (n > 1) return miss.length ? loc('gf.whyN', '已答 {a} / {n}：第 {m} 題還沒答', { a: n - miss.length, n: n, m: miss.join(loc('gf.sep', '、')) }) : loc('gf.allN', '{n} 題都答了', { n: n });
        var a = answersOf(st);
        return a ? loc('gf.will', '會送出「{a}」', { a: String(a[CUR.qs[0].question]).replace(REC, '') }) : loc('gf.pickFirst', '先選一個選項，或在下面寫自己的答案');
    }
```

In `assets/station/gate-frame.js`, replace `option()` (:92-100) with:

```js
    function optionsHtml(q, st, labelledby) {
        var picked = st.picks[q.i] || [], miss = st.flag && !answered(st, q.i), off = Boolean(ANSWER && busy(st));
        var opts = (Array.isArray(q.src.options) ? q.src.options : []).slice(0, 9);
        return '<ol class="gt-opts gs-opts' + (q.multi ? ' gs-multi' : '') + '" data-block="gate-options" aria-labelledby="' + labelledby + '">' + opts.map(function (o, j) {
            var n = j + 1, raw = String((o && o.label) || ''), rec = REC.test(raw), id = 'gq-d-' + q.i + '-' + n;
            return '<li data-gq="' + q.i + '-' + n + '"' + (rec ? ' class="is-rec"' : '') + '><label class="gs-hit"><input class="gs-in" type="' + (q.multi ? 'checkbox' : 'radio') + '" name="gq' + q.i + '" value="' + n + '" data-gq-in="' + q.i + '"'
                + (picked.indexOf(n) >= 0 ? ' checked' : '') + (off ? ' disabled' : '') + (miss ? ' aria-invalid="true" aria-describedby="gq-err' + q.i + '"' : '') + '>'
                + '<span class="gs-rd" aria-hidden="true">' + (q.multi ? CHECK_SVG : '') + '</span>'
                + '<span class="gt-l">' + esc(raw.replace(REC, '')) + (rec ? '<span class="gt-rec">' + loc('gf.rec', '建議') + '</span>' : '') + '</span></label>'
                + descHtml(o && o.description, id, st.more[id] === true) + '</li>';
        }).join('') + '</ol>'
            + '<p class="gs-err" id="gq-err' + q.i + '" role="alert"' + (miss ? '' : ' hidden') + '>' + loc('gf.miss', '這題還沒答：選一個選項，或在下面寫自己的答案') + '</p>';
    }
    function stepsHtml(st) {
        var n = CUR.qs.length;
        return '<ol class="gs-steps" data-block="gate-steps">' + CUR.qs.map(function (q) {
            var done = answered(st, q.i), qid = q.i ? 'gq-q' + q.i : 'gq-q';
            return '<li class="gs-step' + (done ? ' is-done' : '') + (st.flag && !done ? ' is-missing' : '') + '" data-step="' + q.i + '"><div class="gs-sh"><span class="gs-no">' + (q.i + 1) + ' / ' + n + '</span>'
                + (q.src.header ? '<span class="chip">' + esc(q.src.header) + '</span>' : '') + (q.multi ? '<span class="gs-many">' + loc('gf.many', '可以選幾個') + '</span>' : '')
                + '<span class="gs-state" data-state-of="' + q.i + '">' + (done ? loc('gf.done', '已答') : loc('gf.todo', '還沒答')) + '</span></div>'
                + (q.i ? '<h3 class="gs-sq" id="' + qid + '">' + esc(q.question) + '</h3>' : '') + optionsHtml(q, st, qid) + '</li>';
        }).join('') + '</ol>';
    }
    function sendHtml(st) {
        var wait = busy(st), said = st.said, going = Boolean(said && said.kind === 'wait'), ok = Boolean(answersOf(st));
        return '<div class="gs-send" data-block="gate-send"><button type="button" class="gq-pick gt-send" data-gq-send'
            + (wait ? ' disabled' + (going ? ' aria-busy="true"' : '') : ok ? '' : ' aria-disabled="true" aria-describedby="gq-why"') + '>' + (going ? loc('gf.sending', '送出中…') : sendLabel()) + '</button>'
            + '<p class="gs-why" id="gq-why">' + esc(whyText(st)) + '</p>'
            + '<p id="gq-sent" class="gt-sent' + (said ? ' ' + said.kind : '') + '" role="status" aria-live="polite">' + esc(said ? sentLine(said.kind, said.text) : '') + '</p></div>';
    }
```

In `assets/station/gate-frame.js`, replace `freeHtml()` (:108-119) with (the send button moves to `gate-send`):

```js
    function freeHtml(st) {
        var on = Boolean(st.mic);
        var label = on ? loc('gf.micStop', '停止聆聽') : loc('gf.mic', '用講的寫答案');
        return '<form class="gt-free" data-block="gate-free" onsubmit="return false"><label class="gt-free-l" for="gq-free">' + loc('gf.free', '或寫自己的答案') + '</label>'
            + '<div class="gfrow"><textarea id="gq-free" class="gt-free-t" data-gq-free rows="3" aria-describedby="gq-free-h">' + esc(st.free) + '</textarea>'
            + (micOk() ? '<button type="button" class="gmic' + (on ? ' on' : '') + '" data-gq-mic aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="' + label + '" title="' + label + '">' + MIC_SVG + '</button>' : '') + '</div>'
            + '<p class="gt-free-h" id="gq-free-h">' + (CUR.qs.length > 1 ? loc('gf.freeHintN', '沒選的題用這段當答案；每題都選了，這段附在第 1 題後面。') : loc('gf.freeHint1', '沒選選項時這段就是答案；選了選項，這段附在它後面。')) + '</p>'
            + (micOk() ? '<p class="gsay' + (on ? ' on' : '') + '" id="gq-say" role="status">' + esc(st.micSay || loc('gf.micHint', '想用講的：按麥克風，講完可以改字再送出')) + '</p>' : '') + '</form>';
    }
```

In `assets/station/gate-frame.js`, replace `ask()`, `paint()`, `pick()`, `more()` (:169-218) with:

```js
    function ask(g, stage, st, s) {
        var k = kit(), n = CUR.qs.length, next = g && g.gate && g.gate.next, first = n ? CUR.qs[0].src : null;
        var chip = n > 1 ? '<span class="gt-hr chip">' + loc('gf.count', '{n} 題', { n: n }) + '</span>' : first && first.header ? '<span class="gt-hr chip">' + esc(first.header) + '</span>' : '';
        var stem = n ? stemHtml(stemParts(first.question, s.task), 'gq-q') : '<div class="gs-stem" data-block="gate-stem"><h2 class="gt-q" id="gq-q">' + loc('gf.noQ', '報告裡沒有讀得出的 gate 問題') + '</h2></div>';
        return '<section class="dcard gt-ask" id="gt-ask" data-block="gate-question"><div class="dcard-h">' + k.icon('gate') + '<b>' + loc('gf.ask', '等你決定') + '</b>'
            + '<span class="kn wait">' + esc(stage) + ' gate</span>' + chip + '</div>' + stem
            + (n === 1 ? optionsHtml(CUR.qs[0], st, 'gq-q') : n ? stepsHtml(st) : '')
            + '<p class="gq-cd" role="status" aria-live="polite"><i class="hatchsw" aria-hidden="true"></i><span id="gq-line">' + esc(lineText()) + '</span></p>'
            + (w && w.FK_BOARD ? w.FK_BOARD.changesHtml(s) : '') + (ANSWER ? freeHtml(st) + sendHtml(st) : '')
            + (next ? '<p class="gt-next"><span>' + loc('gf.next', '報告寫的下一步') + '</span>' + esc(next) + '</p>' : '') + '</section>';
    }

    // A repaint in place after a click, a change or a key, without waiting for the focus page's
    // next 5 s draw, which draws the same from STATE.
    function paint() {
        if (!doc || !doc.querySelectorAll || CUR.key === null) return;
        var st = state(CUR.key), byId = function (id) { return doc.getElementById ? doc.getElementById(id) : null; };
        [].forEach.call(doc.querySelectorAll('[data-gq-in]'), function (i) {
            var qi = Number(i.getAttribute('data-gq-in')), miss = st.flag && !answered(st, qi);
            i.checked = (st.picks[qi] || []).indexOf(Number(i.value)) >= 0;
            if (miss) { i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-describedby', 'gq-err' + qi); } else { i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby'); }
        });
        [].forEach.call(doc.querySelectorAll('[data-step]'), function (li) {
            var qi = Number(li.getAttribute('data-step')), done = answered(st, qi), s = li.querySelector ? li.querySelector('.gs-state') : null;
            li.classList.toggle('is-done', done);
            li.classList.toggle('is-missing', st.flag && !done);
            if (s) s.textContent = done ? loc('gf.done', '已答') : loc('gf.todo', '還沒答');
        });
        CUR.qs.forEach(function (q) { var e = byId('gq-err' + q.i); if (e) e.hidden = !(st.flag && !answered(st, q.i)); });
        [].forEach.call(doc.querySelectorAll('[data-dt]'), function (b) {
            var id = b.getAttribute('data-dt'), open = st.more[id] === true, r = byId(id);
            b.setAttribute('aria-expanded', open ? 'true' : 'false');
            if (r) r.hidden = !open;
        });
        var btn = doc.querySelector ? doc.querySelector('[data-gq-send]') : null, why = byId('gq-why'), line = byId('gq-line');
        if (btn && !busy(st)) {
            if (answersOf(st)) { btn.removeAttribute('aria-disabled'); btn.removeAttribute('aria-describedby'); } else { btn.setAttribute('aria-disabled', 'true'); btn.setAttribute('aria-describedby', 'gq-why'); }
        }
        if (why) why.textContent = whyText(st);
        if (line) line.textContent = lineText();
    }
    // A pick only marks; the gate's one send sends. A single-choice question holds one option, a
    // multiSelect one toggles.
    function pick(qi, n) {
        var q = CUR.key === null ? null : CUR.qs[qi];
        if (!q || !(n >= 1 && n <= q.raw.length)) return false;
        var st = state(CUR.key), cur = st.picks[qi] || [];
        if (ANSWER && busy(st)) return false;
        st.picks[qi] = q.multi ? (cur.indexOf(n) >= 0 ? cur.filter(function (x) { return x !== n; }) : cur.concat([n]).sort()) : [n];
        paint();
        return true;
    }
    function more(id) {
        if (CUR.key === null) return;
        var st = state(CUR.key);
        st.more[id] = st.more[id] !== true;
        paint();
    }
    function jump() {
        var card = doc && doc.getElementById ? doc.getElementById('gt-ask') : null;
        if (!card) return false;
        if (card.scrollIntoView) card.scrollIntoView({ block: 'start' });
        var first = card.querySelector ? card.querySelector('.gs-in') : null;
        if (first && first.focus) first.focus({ preventScroll: true });
        return true;
    }
```

In `assets/station/gate-frame.js`, replace `say()` (:220-231) with:

```js
    // The page tells the frame how the POST went; the line survives a repaint.
    function say(kind, text) {
        if (CUR.key === null) return;
        state(CUR.key).said = { kind: kind, text: String(text || '') };
        if (!doc || !doc.getElementById) return;
        var line = doc.getElementById('gq-sent'), btn = doc.querySelector ? doc.querySelector('[data-gq-send]') : null, off = kind === 'wait' || kind === 'ok';
        if (line) {
            line.className = 'gt-sent ' + kind;
            line.textContent = sentLine(kind, text);
        }
        if (btn) {
            btn.disabled = off;
            if (kind === 'wait') btn.setAttribute('aria-busy', 'true'); else btn.removeAttribute('aria-busy');
            btn.textContent = kind === 'wait' ? loc('gf.sending', '送出中…') : sendLabel();
        }
        if (doc.querySelectorAll) [].forEach.call(doc.querySelectorAll('[data-gq-in]'), function (i) { i.disabled = off; });
    }
```

In `assets/station/gate-frame.js`, replace `send()` (:279-286) and `onKey()` (:293-298) with:

```js
    // The gate's one send: every question needs an answer; a press before that marks the open
    // questions, says which on the line under the button, and focuses the first of them.
    function send() {
        if (CUR.key === null || !ANSWER || typeof ANSWER.send !== 'function') return false;
        var st = state(CUR.key), box = doc && doc.querySelector ? doc.querySelector('[data-gq-free]') : null;
        if (busy(st)) return false;
        if (box) st.free = String(box.value || '');
        var answers = answersOf(st);
        if (!answers) {
            st.flag = true;
            paint();
            var open = CUR.qs.filter(function (q) { return !answered(st, q.i); })[0], first = open && doc && doc.querySelector ? doc.querySelector('[data-gq-in="' + open.i + '"]') : null;
            if (first && first.focus) first.focus();
            return false;
        }
        st.flag = false;
        say('wait', '');
        ANSWER.send(answers);
        return true;
    }
    // 1 … 9 pick in the one question, or in the first question still without a pick.
    function onKey(e, d) {
        var n = e && /^[1-9]$/.test(String(e.key)) ? Number(e.key) : 0;
        if (!n || CUR.key === null || !pickable(e, d)) return false;
        var st = state(CUR.key), q = CUR.qs.length === 1 ? CUR.qs[0] : CUR.qs.filter(function (x) { return !(st.picks[x.i] || []).length; })[0];
        if (!q || n > q.raw.length) return false;
        if (e.preventDefault) e.preventDefault();
        return pick(q.i, n);
    }
```

In `assets/station/gate-frame.js`, in `listen()` replace the click handler body and add a change handler (the input handler keeps its body and gains `paint();` as its last line):

```js
        doc.addEventListener('click', function (e) {
            var t = e && e.target && e.target.closest ? e.target : null;
            if (!t) return;
            var dt = t.closest('[data-dt]'), s = t.closest('[data-gq-send]'), mc = t.closest('[data-gq-mic]'), tm = t.closest('[data-gt-more]'), j = t.closest('[data-gt-jump]');
            if (dt) more(dt.getAttribute('data-dt'));
            else if (s) send();
            else if (mc) micToggle();
            else if (tm) titleToggle(tm);
            else if (j) jump();
        });
        doc.addEventListener('change', function (e) {
            var t = e && e.target, at = t && t.getAttribute ? t.getAttribute('data-gq-in') : null, q = at === null || CUR.key === null ? null : CUR.qs[Number(at)];
            if (!q) return;
            var st = state(CUR.key), n = Number(t.value), cur = (st.picks[q.i] || []).filter(function (x) { return x !== n; });
            st.picks[q.i] = q.multi ? (t.checked ? cur.concat([n]).sort() : cur) : t.checked ? [n] : st.picks[q.i] || [];
            paint();
        });
```

In `assets/station/gate-frame.js`, replace `frame()` (:331-344) with:

```js
    // One column (design 2026-11-08 §3): the head, the gate while the hook holds it, then the
    // report at full width under a bar that stays at the top and leads back to the decision.
    function frame(o) {
        o = o || {};
        listen();
        var s = o.session || {}, g = o.gate || null, stage = g && g.stage ? g.stage : s.stage || '', qs = questionsOf(g);
        CUR = { key: [s.id, stage].concat(qs.map(function (q) { return q.question; })).join('\n'), qs: qs.map(function (q, i) {
            return { i: i, src: q, question: q.question, multi: q.multiSelect === true, raw: (Array.isArray(q.options) ? q.options : []).slice(0, 9).map(function (x) { return String((x && x.label) || ''); }) };
        }) };
        ANSWER = answerFor(o.answer, qs);
        var st = state(CUR.key), held = Boolean(s.gateAt || s.pending), p = stemParts(qs.length ? qs[0].question : '', s.task), said = p.decision || p.task || '';
        var bar = held ? '<nav class="gt-jump" data-block="gate-jump" aria-label="' + loc('gf.back', '回到決定') + '"><div class="gt-jump-in"><span class="gt-jump-k">' + loc('gf.ask', '等你決定') + '</span>'
            + '<p class="gt-jump-q" title="' + esc(said) + '">' + esc(said) + '</p><button type="button" class="gt-jump-a" data-gt-jump>' + kit().icon('chev') + '<span>' + loc('gf.back', '回到決定') + '</span></button></div></nav>' : '';
        return '<main class="fm gt-frame" data-block="gate-frame">' + head(s, stage) + (o.shellsHtml || '') + (held ? ask(g, stage, st, s) : '')
            + '<div class="gt-read" data-block="gate-reading">' + bar + '<div class="gt-main" data-block="gate-main">' + (w && w.FK_BOARD ? w.FK_BOARD.paneHtml(s) : '') + (o.reportHtml || '') + '</div></div></main>';
    }
```

In `assets/station/gate-frame.js`, set `api` to `{ frame: frame, listen: listen, pickable: pickable, onKey: onKey, pick: pick, more: more, say: say, send: send, jump: jump, mark: mark, diagrams: diagrams, stemParts: stemParts, descParts: descParts, stemHtml: stemHtml, descHtml: descHtml, EN: EN }`, and update the file's header comment (:2-11) to: one column, every question with `n / N`, picks only mark, one `gate-send` for the whole gate, the free text answers what has no pick.

In `assets/station/focus-page.js`, replace `focusAnswerOf` and its comment (:252-272) with:

```js
    // The gate page's answer: offered when the station is served and the hook holds the gate. POST
    // /answer takes one map from every question asked to its answer and refuses a partial one
    // (scripts/station.js), so the frame hands send() the whole map at once.
    function focusAnswerOf(st, s) {
        var qs = s && s.pending && s.pending.questions;
        if (!st.serve || !s.root || !Array.isArray(qs) || !qs.length) return null;
        return { questions: qs.map(function (q) { return q && q.question; }), send: function (answers) {
            var form = new URLSearchParams();
            form.set('nonce', st.nonce || '');
            form.set('root', s.root);
            form.set('id', s.id);
            form.set('answers', JSON.stringify(answers));
            fetch('/answer', { method: 'POST', body: form }).then(function (r) {
                return r.text().then(function (t) { w.FK_GATE.say(r.ok ? 'ok' : 'bad', (r.ok ? '' : r.status + ' - ') + t.trim()); });
            }).catch(function () { w.FK_GATE.say('bad', loc('focus.serveDown', 'serve 還在跑嗎？')); });
        } };
    }
```

5. Bring the existing gate-page tests to the new card. Keep every test not named here.

In `tests/station-gate-frame.test.js`: in test `the frame is the whole tab…` replace the `gate-columns` / `gate-side` lines with `assert.ok(html.indexOf(SHELLS) < html.indexOf('data-block="gate-question"'));`, `assert.ok(html.indexOf('data-block="gate-question"') < html.indexOf('data-block="gate-reading"'));`, `assert.ok(html.indexOf('data-block="gate-main"') < html.indexOf(REPORT));`. Replace test `an option shows its label…` with:

```js
test('an option shows its label, the recommended one marked, and its description under it', () => {
    const html = boot().frame(args());
    assert.match(html, /<li data-gq="0-1" class="is-rec"><label class="gs-hit"><input class="gs-in" type="radio" name="gq0" value="1" data-gq-in="0">[\s\S]*?<span class="gt-l">build<span class="gt-rec">建議<\/span><\/span><\/label>/);
    assert.ok(!html.includes('(Recommended)'));
    assert.ok(html.includes('<p class="gt-d gs-lead">Approve the plan and start build.</p>'));
    assert.ok(html.includes('<h2 class="gt-q" id="gq-q">Go to build?</h2>'));
    assert.ok(html.includes('build the twelve tasks'));
    assert.ok(!html.includes('gq-opts') && !html.includes('class="gq-l"'), 'no station.css boxed-card classes');
});
```

In `tests/station-gate-frame.test.js`, replace test `a number key picks; the pick survives…` with:

```js
test('a number key picks; the pick survives the repaint and belongs to this session only', () => {
    const G = boot();
    G.frame(args());
    assert.equal(G.onKey(key('2'), quiet), true);
    assert.match(G.frame(args()), /name="gq0" value="2" data-gq-in="0" checked/);
    const other = G.frame(args({ session: Object.assign({}, S, { id: 'eeeeeeee-5555-4555-8555-555555555555' }) }));
    assert.ok(!other.includes(' checked'));
});
```

In `tests/station-gate-frame.test.js`: in test `a key is swallowed…` change the last line to `assert.ok(!G.frame(args()).includes(' checked'));`; delete tests `a click on an option label closes…`, `a click on Pick this marks…`, `a number key on the document picks…` and the `fakeDoc` / `inside` / `listening` helpers (gate-frame-steps.test.js covers change, key and send); replace the last line of `a new gate in the same session…` with `assert.match(G.frame(args()), /name="gq0" value="2" data-gq-in="0" checked/);`, its two `.includes('class="on')` with `.includes(' checked')`, and its `G.pick(2)` with `G.pick(0, 2)`; in `the options render no further than the nine…` replace the two asserts with `assert.ok(html.includes('data-gq="0-9"'));` and `assert.ok(!html.includes('data-gq="0-10"'));`.

In `tests/station-gate-free.test.js`, replace `send hands the trimmed text…`, `with an answer, pick(n) sends…`, `with an answer, the click on 選這個…`, `a failed send…`, `the key sends…`, `without an answer a pick only marks…` with:

```js
test('send hands the page a map of the question to the trimmed text, and an empty field sends nothing', () => {
    const G = boot(), D = fakeDoc('  hello  '), sent = [];
    G.listen(D);
    G.frame(args(asked(sent)));
    D.on.click({ target: inside('[data-gq-send]') });
    assert.deepEqual(sent, [{ 'Go to build?': 'hello' }]);
    G.say('bad', '409');
    D.box.value = '   ';
    D.on.click({ target: inside('[data-gq-send]') });
    assert.equal(sent.length, 1);
});

const PICKG = { stage: 'plan', gate: { questions: [{ question: 'Go to build?', header: 'plan', options: [{ label: 'build (Recommended)', description: 'd' }, { label: 'wait' }] }] } };
const pargs = (answer) => Object.assign(args(answer), { gate: PICKG });

test('with an answer a pick only marks, and send carries the raw label, suffix kept', () => {
    const G = boot(), sent = [];
    G.frame(pargs(asked(sent)));
    assert.equal(G.pick(0, 1), true);
    assert.deepEqual(sent, []);
    assert.ok(G.frame(pargs(asked(sent))).includes('會送出「build」'));
    assert.equal(G.send(), true);
    assert.deepEqual(sent, [{ 'Go to build?': 'build (Recommended)' }]);
    assert.match(G.frame(pargs(asked(sent))), /value="2" data-gq-in="0" disabled/);
});

test('a failed send lets the reader pick again and send once more', () => {
    const G = boot(), sent = [];
    G.frame(pargs(asked(sent)));
    G.pick(0, 2);
    G.send();
    G.say('bad', '409');
    G.pick(0, 1);
    G.send();
    assert.deepEqual(sent, [{ 'Go to build?': 'wait' }, { 'Go to build?': 'build (Recommended)' }]);
});

test('without an answer a pick only marks: nothing is sent and the Desktop line stays', () => {
    const G = boot();
    assert.ok(G.frame(pargs(null)).includes('Claude Desktop'));
    assert.equal(G.pick(0, 1), true);
    const html = G.frame(pargs(null));
    assert.ok(html.includes('Claude Desktop') && html.includes(' checked'));
    assert.equal(G.send(), false);
});
```

In `tests/station-gate-layout.test.js`, replace the last three tests (`the question card runs…`, `descriptions start open…`, `inside an option…`) with:

```js
test('the question card runs stem, options, status line, free answer, send, next step', () => {
    const asked = { question: 'Go to build?', send() {} };
    const html = boot().frame(args({ answer: asked }));
    const at = (s) => { const i = html.indexOf(s); assert.ok(i >= 0, s); return i; };
    const order = ['class="dcard-h"', 'data-block="gate-stem"', 'data-block="gate-options"', 'class="gq-cd"', 'data-block="gate-free"', 'data-block="gate-send"', 'class="gt-next"'].map(at);
    assert.deepEqual(order, [...order].sort((a, b) => a - b));
    assert.ok(html.includes('id="gq-line"'));
});

test('inside an option the input and label come first and the description follows, its lead at L3', () => {
    const html = boot().frame(args());
    assert.match(html, /<label class="gs-hit"><input class="gs-in" type="radio"[^>]*><span class="gs-rd" aria-hidden="true"><\/span><span class="gt-l">build<span class="gt-rec">[^<]*<\/span><\/span><\/label><div class="gs-desc" data-block="gate-desc"><p class="gt-d gs-lead">Approve the plan and start build\.<\/p><\/div>/);
    assert.ok(!html.includes('data-gq-pick'), 'no pick button per option');
});
```

In `tests/station-gate-frame-one.test.js`, replace the first two tests with:

```js
test('a session with neither gateAt nor pending draws the report alone: no card, no bar back', () => {
    const html = boot().frame(args(S, null));
    assert.doesNotMatch(html, /data-block="gate-question"|data-block="gate-jump"|gt-side/);
    assert.match(html, /<div class="gt-read" data-block="gate-reading"><div class="gt-main" data-block="gate-main">/);
});

test('gateAt, or a pending gate, draws the card above the report and the bar back', () => {
    const waiting = boot().frame(args(Object.assign({}, S, { gateAt: 1 }), null));
    assert.ok(waiting.indexOf('data-block="gate-question"') < waiting.indexOf('data-block="gate-reading"'));
    assert.match(waiting, /data-block="gate-jump"/);
    assert.match(boot().frame(args(Object.assign({}, S, { pending: { questions: [] } }), null)), /data-block="gate-question"/);
});
```

In `tests/station-focus-module.test.js`, replace test `the gate frame is handed an answer only when served with one question` with:

```js
test('the gate frame is handed an answer naming every question the hook holds, only when served', () => {
    const { M, win } = page(['focus-page.js'], {});
    const F = M['focus-page.js'];
    let got = null;
    win.FK_GATE = { frame(o) { got = o; return '<main data-block="gate-frame"></main>'; } };
    const held = Object.assign({}, ROW, { root: 'F:/ws', pending: { questions: [{ question: 'Go on to design?' }, { question: 'And the docs?' }] } });
    const details = { [SID]: { tasks: [], gate: GATE } };
    assert.equal(F.page({ serve: true, nonce: 'n1', sessions: [held] }, details, { id: SID, tab: 'gate' }), '<main data-block="gate-frame"></main>');
    assert.deepEqual([...got.answer.questions], ['Go on to design?', 'And the docs?']);
    assert.equal(typeof got.answer.send, 'function');
    F.page({ serve: false, sessions: [held] }, details, { id: SID, tab: 'gate' });
    assert.equal(got.answer, null);
});
```

6. Bring `docs/90-agent/reference/gate-layout.md` to the new card (first `git log -3 --format=%h%x20%s -- docs/90-agent/reference/gate-layout.md`; stop if a group-C commit touched it). Keep the frontmatter, the four-row table's selectors and px sizes (`.gt-q` 18, `.gt-l` 15, `.gt-d` 13, `.gq-cd` 12), set `last_verified: 2026-11-08`, and change:
   - L1 row, last cell: `` `question`，一行，`This -> Next | project : task，<決定>？`；頁面把前綴拆成小字 meta，決定句當標題 ``
   - L3 row, content cell: `選項說明：第一層是選了的後果（`.gs-lead`，正文色），其餘淡色，超過 60 字收在「細節」`; last cell: `` `description`，100 字內，後果先寫 ``
   - rule 1: `卡頭、L1 題幹（meta 列與決定句）、選項（多題時每題一張，標 n / N 與已答／還沒答）、狀態列（L4）、自由答案、一顆送出、下一步（L4）。`
   - rule 3: `選項說明分兩層：第一個 ；或 。之前是後果，緊接在標籤下；其餘淡色，超過 60 字收在「細節」按鈕後面。`
   - rule 6: `選擇是選項列本身（單選圓鈕、多選勾選框），選了只標記；整個 gate 只有一顆送出，每題都有答案才可按，沒答的題在按下時被標出。`

7. Run it and watch it pass, with every gate-page suite:

```sh
node --test tests/gate-frame-steps.test.js tests/gate-frame-stem.test.js tests/station-gate-frame.test.js tests/station-gate-free.test.js tests/station-gate-layout.test.js tests/station-gate-frame-one.test.js tests/station-gate-mark.test.js tests/station-gate-talk.test.js tests/station-focus-module.test.js tests/board-edit-client.test.js tests/gate-layout-doc.test.js
```

8. Commit: `git add tests/gate-frame-steps.test.js` then `feat: gate page draws every question with one send, in one column`.

## Task 4: Gate page stylesheet, design-13 a11y, touch rules

**Files:**
- Modify: `assets/station/gate-frame.css` — the whole sheet below the head rules is rewritten from the mockup
- Read: `.fankeel/build/2026-11-08-gate-layout/mockup.css.txt` — the approved rules this ports
- Read: `.fankeel/build/2026-11-08-gate-layout/frame.css.txt` — the one-column and bar rules
- Test: `tests/gate-frame-css.test.js`
- Test: `tests/station-gate-pick-style.test.js`
- Test: `tests/station-gate-frame.test.js`
- Test: `tests/station-gate-frame-one.test.js`

**Interfaces:**
- Consumes: the class names and data-blocks Task 3 produces (listed in its Interfaces).
- Produces: none — a stylesheet. Keeps `.gt-q{…font-size:18px…font-weight:700}`, `.gt-l{…font-size:15px…font-weight:700}`, `.gt-d{…font-size:13px…color:var(--ink2)}`, `.gq-cd{…font-size:12px…}`, `.gt-free`, `.gt-free-t`, `.gt-sent`, `.gt-talk`, the title clamp rules (tests/station-gate-layout.test.js, station-gate-free.test.js:77, station-gate-talk.test.js, station-gate-frame.test.js:181).

**Dispatch:** implementer, opus — the a11y findings at 305 and 412 have to be measured and closed in a real browser, not transcribed.

1. Write the failing test.

In `tests/gate-frame-css.test.js`, the whole file:

```js
'use strict';
// design 2026-11-08 §3 and TODO design-13: the gate page's one column, the bar back to the
// decision, 44px targets, visible focus, contrast on the separators, hover only where a pointer
// hovers, a pressed state, no double-tap delay, 16px fields on touch.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'gate-frame.css'), 'utf8');
const rule = (sel) => { const at = css.indexOf(sel + '{'); assert.ok(at >= 0, sel + ' has a rule'); return css.slice(at, css.indexOf('}', at)); };
// The sheet with every `@media (hover:hover) and (pointer:fine){…}` block taken out, braces balanced.
function withoutHoverMedia(s) {
    const open = '@media (hover:hover) and (pointer:fine){';
    let out = '', i = 0;
    for (;;) {
        const at = s.indexOf(open, i);
        if (at < 0) return out + s.slice(i);
        out += s.slice(i, at);
        let depth = 1, j = at + open.length;
        while (depth && j < s.length) { if (s[j] === '{') depth++; else if (s[j] === '}') depth--; j++; }
        i = j;
    }
}

test('one column: no side column or grid rules, and the bar back sticks to the top', () => {
    assert.doesNotMatch(css, /\.gt-grid|\.gt-side|\.gt-pin/);
    assert.match(rule('.gt-jump'), /position:sticky;top:0/);
    assert.match(rule('.gt-read'), /grid-template-columns:minmax\(0,1fr\)/);
    assert.match(css, /\.gt-read \.gv-body :is\(figure,\.mermaid,\.board\)\{width:100%/);
});

test('every target is 44px', () => {
    for (const sel of ['.gq-pick', '.gt-task-more', '.gs-dt', '.gt-jump-a']) assert.match(rule(sel), /min-height:44px/, sel);
    assert.match(rule('.gt-frame .gt-talk'), /height:44px/);
    assert.match(rule('.gt-free .gfrow .gmic'), /width:44px;height:44px/);
    assert.match(rule('.gt-frame .gt-task .gh-link'), /min-height:28px/);
    assert.match(rule('.gt-frame .gt-task .gh-link'), /padding-block:8px/);
});

test('every focusable has a ring', () => {
    for (const sel of ['.gh-link', '.gt-talk', '.gq-pick', '.gt-task-more', '.gs-in', '.gs-dt', '.gt-jump-a', '.gt-free-t', '.gt-free .gfrow .gmic']) {
        assert.match(css, new RegExp(sel.replace(/[.]/g, '\\.').replace(/ /g, ' ') + ':focus-visible\\{outline:2px solid var\\(--keel\\)'), sel);
    }
});

test('separators and the folded rest meet 4.5:1; the lead is body ink', () => {
    assert.match(rule('.gt-meta .sep'), /color:var\(--muted\)/);
    assert.match(rule('.gs-rest'), /color:var\(--ink2\)/);
    assert.match(rule('.gs-lead'), /color:var\(--ink\)/);
});

test('hover only where a pointer hovers; pressed states; no double-tap delay; 16px fields on touch', () => {
    assert.doesNotMatch(withoutHoverMedia(css), /:hover/);
    for (const sel of ['.gq-pick', '.gt-talk', '.gs-dt', '.gt-jump-a']) assert.match(css, new RegExp('\\' + sel + '[^{,]*:active'), sel);
    assert.match(css, /\.gt-frame :is\(button,a,label,summary,input\)\{touch-action:manipulation\}/);
    assert.match(css, /\.gt-frame select\{font-size:16px\}/);
    assert.match(css, /@media \(pointer:coarse\)\{[^@]*\.gt-frame :is\(textarea,input:not\(\.gs-in\)\)\{font-size:16px\}/);
    assert.match(css, /prefers-reduced-motion:reduce/);
});

test('narrow: the frame keeps 8px sides and the talk link drops under the title', () => {
    assert.match(css, /@media \(max-width:640px\)\{\.gt-frame\{padding:16px 8px 40px\}/);
});
```

2. Run it and watch it fail:

```sh
node --test tests/gate-frame-css.test.js
```

3. Write the stylesheet. In `assets/station/gate-frame.css`, keep the head rules (:5-30) with these edits, then replace everything from `/* ---- two columns` to the end with the block below.

Head edits in `assets/station/gate-frame.css`: `.gt-frame{…}` gains `box-sizing:border-box;min-width:0`; `.gt-frame .gt-talk{…height:30px;padding:0 11px…}` becomes `height:44px;padding:0 16px` and gains `touch-action:manipulation;-webkit-tap-highlight-color:transparent`; `.gt-frame .gt-talk:hover{…}` moves into the `@media (hover:hover) and (pointer:fine){…}` block beside `.gh-link:hover`; `.gt-frame .gt-task .gh-link{…}` gains `padding-block:8px;margin-block:-8px;box-sizing:content-box;min-height:28px`; `.gt-task-more{…min-height:24px…}` becomes `min-height:44px` (the `@media (pointer:coarse){.gt-task-more{min-height:44px}}` line goes); `.gt-meta .sep{color:var(--faint)}` becomes `color:var(--muted)`; update the header comment to say one column (design 2026-11-08-gate-board-design §3, mockup .fankeel/build/2026-11-08-gate-layout).

In `assets/station/gate-frame.css`, the new tail:

```css
.gt-frame>*{min-width:0}
.gt-frame .gt-talk:active{transform:scale(.97)}
.gt-frame .dcard-h .gt-hr{margin-left:auto;min-width:0}
:root[data-style=keel] .gt-frame .dcard-h .kn.wait{background:var(--signal-tint);color:var(--signal-ink)}
@media (max-width:640px){.gt-frame{padding:16px 8px 40px}.gt-frame .dcard.gt-head,:root[data-style=keel] .gt-frame .dcard.gt-head{grid-template-columns:auto minmax(0,1fr);grid-template-areas:"g id" "t t";row-gap:8px}.gt-frame .gt-talk{justify-self:start}}

/* ---- one column: the gate first, then the report at full width under the bar back to the decision ---- */
.gt-frame .gt-ask{scroll-margin-top:64px;min-width:0}
.gt-frame .gt-ask .gs-stem .gt-q{max-width:48em}
.gt-frame .gt-ask .gt-free{max-width:88ch}
.gt-read{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;min-width:0}
.gt-read>*{min-width:0}
.gt-jump{position:sticky;top:0;z-index:5;container-type:scroll-state;display:block}
.gt-jump-in{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;column-gap:12px;min-height:48px;padding:4px 4px 4px 16px;border-radius:7px;background:var(--panel);box-shadow:inset 0 0 0 1px var(--rule2);transition:box-shadow .16s cubic-bezier(.16,1,.3,1)}
@container scroll-state(stuck:top){.gt-jump-in{border-radius:0 0 7px 7px;box-shadow:inset 0 0 0 1px var(--rule2),0 4px 12px -6px color-mix(in srgb,var(--ink) 28%,transparent)}}
.gt-jump-k{font-size:12px;font-weight:600;line-height:1.4;color:var(--signal-ink);white-space:nowrap}
.gt-jump-q{min-width:0;margin:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:14px;font-weight:700;line-height:1.4;color:var(--ink)}
.gt-jump-a{display:inline-flex;align-items:center;gap:4px;min-height:44px;padding:0 12px;border:0;border-radius:7px;background:transparent;font:600 13px var(--f-ui);color:var(--keel-deep);white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent}
.gt-jump-a .ico{width:16px;height:16px;transform:rotate(180deg)}
.gt-jump-a:focus-visible{outline:2px solid var(--keel);outline-offset:2px}
.gt-jump-a:active{transform:scale(.97)}
@media (max-width:520px){.gt-jump-in{grid-template-columns:minmax(0,1fr) auto;padding-left:12px}.gt-jump-k{display:none}}
.gt-read .gv-lead,.gt-read .gv-body>p,.gt-read .gv-more[data-gv=rest] .gv-rest{max-width:72ch}
.gt-read .gv-body :is(svg,figure,table,canvas,.mermaid,.board,pre:not(.gv-rest)){max-width:100%}
.gt-read .gv-body :is(figure,.mermaid,.board){width:100%;margin:0}
.gt-frame .srcline{white-space:normal;overflow-wrap:anywhere}

/* ---- the stem: the stage move, project and task as one small row; the decision is the heading ---- */
.gq-cd{display:flex;align-items:center;gap:10px;margin:14px 0 0;font-size:12px;line-height:1.5;color:var(--muted)}
.gq-cd .hatchsw{flex:none}
.gt-q{margin:14px 0 16px;font-size:18px;font-weight:700;line-height:1.45;letter-spacing:-.005em;color:var(--ink);text-wrap:balance}
.gs-stem{display:grid;gap:8px;margin:16px 0;min-width:0}
.gs-stem .gt-meta{margin:0}
.gs-stem .gt-q{margin:0;line-height:1.4;letter-spacing:0;overflow-wrap:anywhere}
.gs-meta .gs-arw{color:var(--muted);margin:0 -4px}
.gs-meta .gs-tt{min-width:0;font-family:var(--f-ui);font-weight:600;color:var(--ink2);overflow-wrap:anywhere}

/* ---- options: the input covers the row, so the row is the target and wears the ring ---- */
.gt-opts{list-style:none;margin:0;padding:0;display:flex;flex-direction:column}
.gt-opts>li{position:relative;display:grid;grid-template-columns:24px minmax(0,1fr);align-items:start;column-gap:8px;padding:16px 8px;border-top:1px solid var(--rule)}
.gt-opts>li:first-child{border-top:0}
.gt-opts>li.is-rec{background:var(--keel-tint);border-radius:7px;border-top-color:transparent}
.gt-opts>li.is-rec+li{border-top-color:transparent}
.gs-hit{grid-column:1/-1;display:grid;grid-template-columns:24px minmax(0,1fr);column-gap:8px;align-items:center;min-width:0;-webkit-tap-highlight-color:transparent}
.gs-in{position:absolute;inset:0;width:100%;height:100%;margin:0;padding:0;border:0;border-radius:7px;background:transparent;-webkit-appearance:none;appearance:none;cursor:pointer}
.gs-in:focus-visible{outline:2px solid var(--keel);outline-offset:2px}
.gs-in:disabled{cursor:default}
.gs-rd{width:20px;height:20px;border-radius:50%;box-shadow:inset 0 0 0 2px var(--muted);display:grid;place-items:center;transition:background-color .16s cubic-bezier(.16,1,.3,1)}
.gs-rd::after{content:"";width:8px;height:8px;border-radius:50%;background:var(--on-keel);transform:scale(0);transition:transform .16s cubic-bezier(.16,1,.3,1)}
.gs-opts>li:has(.gs-in:checked) .gs-rd{background:var(--keel);box-shadow:none}
.gs-opts>li:has(.gs-in:checked) .gs-rd::after{transform:scale(1)}
.gs-multi .gs-rd{border-radius:4px}
.gs-multi .gs-rd::after{display:none}
.gs-rd svg{width:16px;height:16px;color:var(--on-keel);opacity:0}
.gs-multi>li:has(.gs-in:checked) .gs-rd svg{opacity:1}
.gs-opts>li:has(.gs-in:checked){box-shadow:inset 0 0 0 1.5px var(--keel);border-radius:7px;border-top-color:transparent}
.gs-opts>li:has(.gs-in:checked)+li{border-top-color:transparent}
.gs-opts>li:has(.gs-in:disabled){opacity:.72}
.gs-opts>li:active:not(:has(.gs-in:disabled)){background:var(--wash);border-radius:7px}
.gt-l{display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px;min-width:0;font-size:15px;font-weight:700;line-height:22px;overflow-wrap:anywhere}
.gt-rec{font:700 11px var(--f-mono);padding:1px 7px;border-radius:5px;background:var(--keel);color:var(--on-keel)}
.gs-step.is-missing .gs-rd{box-shadow:inset 0 0 0 2px var(--signal-ink)}
.gs-step.is-missing .gs-state::before{content:"! "}
.gs-err{margin:0;padding-inline-start:40px;font-size:12px;font-weight:600;line-height:1.7;color:var(--signal-ink)}

/* ---- descriptions: the consequence at body ink, the rest quieter and folded past 60 characters ---- */
.gt-d{margin:0;font-size:13px;font-weight:400;line-height:1.7;color:var(--ink2);max-width:62ch}
.gs-desc{grid-column:2;display:grid;gap:4px;min-width:0;margin-top:4px}
.gs-desc .gs-lead{color:var(--ink);overflow-wrap:anywhere}
.gs-lead{color:var(--ink)}
.gs-rest{margin:0;max-width:62ch;font-size:12px;line-height:1.7;color:var(--ink2);overflow-wrap:anywhere}
.gs-dt{position:relative;z-index:1;justify-self:start;display:inline-flex;align-items:center;gap:4px;min-height:44px;margin-left:-4px;padding:0 4px;border:0;border-radius:4px;background:transparent;font:600 12px var(--f-ui);color:var(--keel-deep);cursor:pointer;-webkit-tap-highlight-color:transparent}
.gs-dt .ico{width:16px;height:16px;transition:transform .18s cubic-bezier(.16,1,.3,1)}
.gs-dt[aria-expanded=true] .ico{transform:rotate(180deg)}
.gs-dt:focus-visible{outline:2px solid var(--keel);outline-offset:2px}
.gs-dt:active{transform:scale(.97)}

/* ---- several questions: each a step with n / N and answered or not ---- */
.gs-steps{list-style:none;margin:0;padding:0;display:grid;gap:16px}
.gs-step{display:grid;gap:8px;min-width:0}
.gs-step+.gs-step{padding-top:16px;border-top:1px solid var(--rule)}
.gs-sh{display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px;min-height:24px}
.gs-no{font:700 12px var(--f-mono);font-variant-numeric:tabular-nums;color:var(--ink)}
.gs-state{margin-left:auto;font-size:12px;font-weight:600;color:var(--signal-ink)}
.gs-step.is-done .gs-state{color:var(--muted);font-weight:400}
.gs-many{font-size:12px;color:var(--ink2)}
.gs-sq{margin:0;font-size:16px;font-weight:700;line-height:1.4;color:var(--ink);overflow-wrap:anywhere}

/* ---- the one send, with why it waits: dim but pressable until every question has an answer ---- */
.gq-pick{display:inline-flex;align-items:center;gap:7px;min-height:44px;padding:0 16px;border:1px solid var(--rule2);border-radius:7px;background:var(--panel);box-shadow:none;font:600 13px var(--f-ui);color:var(--ink);cursor:pointer;white-space:nowrap}
.gq-pick:focus-visible{outline:2px solid var(--keel);outline-offset:2px}
.gq-pick:not(:disabled):not([aria-disabled=true]):active{transform:scale(.97)}
.gt-send{background:var(--keel);border-color:var(--keel-deep);color:var(--on-keel)}
.gt-send:disabled{opacity:.5;cursor:default}
.gt-send[aria-disabled=true]{opacity:.5}
.gt-send[aria-busy=true]{opacity:.72;cursor:progress}
.gs-send{display:flex;align-items:center;flex-wrap:wrap;gap:8px 16px;margin:16px 0 0;padding:4px 0 0}
.gs-why{flex:1 1 24ch;min-width:0;margin:0;font-size:12px;line-height:1.7;color:var(--ink2)}
.gt-sent{margin:0;font-size:12px;color:var(--ink2)}
.gt-sent.bad{color:var(--signal-ink);font-weight:600}
.gt-next{margin:14px 0 0;padding:10px 0 0;border-top:1px solid var(--rule);display:grid;gap:3px;font-size:13px;color:var(--ink)}
.gt-next span{font-size:12px;color:var(--muted)}

/* ---- the free-text answer: the "Other" every question has, sent with the one send ---- */
.gt-free{display:grid;gap:6px;margin:16px 0 0;padding:12px 0 0;border-top:1px solid var(--rule)}
.gt-free-l{font-size:12px;font-weight:700;color:var(--ink2)}
.gt-free-t{width:100%;box-sizing:border-box;min-height:64px;padding:8px 10px;border:0;border-radius:7px;background:var(--panel);box-shadow:inset 0 0 0 1px var(--rule2);font:13px/1.55 var(--f-ui);color:var(--ink);resize:vertical}
.gt-free-t:focus-visible{outline:2px solid var(--keel);outline-offset:1px}
.gt-free-h{margin:0;font-size:12px;color:var(--muted)}
.gt-free .gfrow .gmic{width:44px;height:44px}
.gt-free .gfrow .gmic:focus-visible{outline:2px solid var(--keel);outline-offset:2px}
.gt-free .gfrow .gt-free-t{min-height:64px}

/* ---- the report rest starts open; long lines wrap; the summary is a touch target ---- */
.gt-frame .gv-more[data-gv=rest] .gv-rest{line-height:1.75;max-width:88ch}
.gt-frame .gv-more>summary{padding-block:6px;-webkit-tap-highlight-color:transparent}
.gt-frame .gv-more>summary:active{transform:scale(.98);transition:transform .12s ease-out}
@media (pointer:coarse){.gt-frame .gv-more>summary{box-sizing:border-box;min-height:44px;padding-block:12px}}

/* ---- touch, station-wide on this page: no double-tap delay, 16px fields so iOS does not zoom, hover only for a fine pointer ---- */
.gt-frame :is(button,a,label,summary,input){touch-action:manipulation}
.gt-frame select{font-size:16px}
@media (pointer:coarse){.gt-frame :is(textarea,input:not(.gs-in)){font-size:16px}}
@media (hover:hover) and (pointer:fine){.gq-pick:not(:disabled):not([aria-disabled=true]):hover{border-color:var(--keel);background:var(--wash)}.gt-send:not(:disabled):not([aria-disabled=true]):hover{background:var(--keel-deep)}.gs-opts>li:not(:has(.gs-in:checked)):hover{background:var(--wash);border-radius:7px}.gs-opts>li.is-rec:not(:has(.gs-in:checked)):hover{background:var(--keel-tint)}.gs-dt:hover{text-decoration:underline;text-underline-offset:4px}.gt-jump-a:hover{background:var(--wash)}}
@media (prefers-reduced-motion:no-preference){html:has(.gt-frame .gt-jump){scroll-behavior:smooth}}
@media (prefers-reduced-motion:reduce){.gs-rd,.gs-rd::after,.gs-dt .ico,.gt-jump-in,.gt-frame .gv-more>summary{transition:none}.gs-dt:active,.gq-pick:active,.gt-jump-a:active,.gt-frame .gt-talk:active,.gt-frame .gv-more>summary:active{transform:none}}
```

The `.gt-frame .gt-talk:hover` and `.gh-link:hover` rules sit in the existing hover block of the head section; the test above requires that no `:hover` stands outside such a block.

4. Bring the CSS assertions of older tests to the new sheet.

In `tests/station-gate-pick-style.test.js`, the whole file:

```js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'gate-frame.css'), 'utf8');
const rule = (sel) => {
    const at = css.indexOf(sel + '{');
    assert.ok(at >= 0, sel + ' has a rule');
    return css.slice(at, css.indexOf('}', at));
};

// station-65 kept the gate's buttons bordered like the station's own; design-13 makes them 44px.
// Since 2026-11-08 the only .gq-pick on the page is the gate's one send.
test('the gate button is bordered and 44px; the send is filled', () => {
    const pick = rule('.gq-pick');
    assert.match(pick, /min-height:44px/);
    assert.match(pick, /border:1px solid var\(--rule2\)/);
    assert.match(pick, /box-shadow:none/);
    assert.doesNotMatch(pick, /inset/);
    assert.match(rule('.gt-send'), /border-color:var\(--keel-deep\)/);
    assert.match(rule('.gt-send'), /background:var\(--keel\)/);
});
```

In `tests/station-gate-frame.test.js`, in test `every string has English, and the frame has its rules in gate-frame.css`, replace the selector list with `['.gt-frame', '.gt-read', '.gt-jump', 'position:sticky', '.gq-pick', '.gt-d', '.gs-dt', 'prefers-reduced-motion']`.

In `tests/station-gate-frame-one.test.js`, replace test `gate-frame.css gives the single column and the gate page mic their rules` with:

```js
test('gate-frame.css gives the single column and the gate page mic their rules', () => {
    const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'gate-frame.css'), 'utf8');
    assert.match(css, /\.gt-read\{display:grid;grid-template-columns:minmax\(0,1fr\)/);
    assert.match(css, /\.gt-free \.gfrow \.gmic\{width:44px;height:44px\}/);
});
```

5. Run the tests and watch them pass:

```sh
node --test tests/gate-frame-css.test.js tests/station-gate-pick-style.test.js tests/station-gate-frame.test.js tests/station-gate-frame-one.test.js tests/station-gate-layout.test.js tests/station-gate-free.test.js tests/station-gate-talk.test.js
```

6. Measure design-13's completion criterion in a real browser. Start the fixture station in the background, then shoot at both widths:

```sh
node tests/fixtures/focus-station.js --port 28890
export FANKEEL_BROWSER='C:\Program Files\Google\Chrome\Application\chrome.exe'
U=http://127.0.0.1:28890/f/f0c05000-0000-4000-8000-000000000001/gate
node scripts/render.js $U --viewport 305,900 --a11y --layout --out .fankeel/build/a-gate/305
node scripts/render.js $U --viewport 412,900 --a11y --layout --out .fankeel/build/a-gate/412
```

Read each `*.a11y.json` (`errors`) and `*.layout.json` (`overflow`, `clipped`, `overlap`). Every finding whose element gate-frame.js draws is fixed in gate-frame.css, scoped under `.gt-frame` (two `button.btn` closer than 8px: give their shared container `gap:8px` or the second `margin-left:8px`; a colour below 4.5:1: move it to `var(--muted)` or `var(--ink2)`), and the two shots repeat until both lists are empty. A finding whose element is drawn by a file no group-A task owns (board-edit.js, station.css, gate-tab.js) is listed in the report by selector and file instead of edited. Stop the fixture station.

7. Commit: `git add tests/gate-frame-css.test.js` then `fix: gate page one column, 44px targets and visible focus (design-13)`.

## Task 5: Phone answer sheet takes the same hierarchy

**Files:**
- Modify: `assets/station/mobile.js:1-1420` — `STR.zh` / `STR.en` keys, `gateForm()` (:707-726), `gateSync()` (:729-734), `askSheet()` (:736-743), `optionHtml()` (:1407-1413), two new helpers beside `optionHtml`
- Modify: `tests/station-mobile-compact-flow.test.js:155-170` — the `<span class="opt-d">照 mockup 改</span>` pin at :164
- Modify: `tests/station-mobile-compact-lists.test.js:55-70` — the `<span class="opt-d">` pins at :63-64
- Read: `lib/mobile.js` — `mobileModel()` the test builds its model with
- Test: `tests/gate-frame-phone.test.js`

**Interfaces:**
- Consumes: none (the phone does not load gate-frame.js; its helpers are its own copies)
- Produces: in the `m-ask-sheet` sheet: `<div class="gs-stem" data-block="gate-stem">[<p class="gs-meta">…</p>]<h3 class="gt-q" id="gc-stem">…</h3></div>` (`<p class="qsh-s">` only when the stem does not parse); `<ol class="gs-steps" data-block="gate-steps">` of `<li class="gs-step[ is-done]" data-step="<qi>">`, with `<div class="gs-sh"><span class="gs-no">n / N</span>[chip]<span class="gs-state" data-state-of="<qi>">已答|還沒答</span></div>` when there are two or more questions; `<p class="gc-q" id="gc-q<qi>">` for questions after the first; option `<div class="opt gs-o[ is-rec]"><label class="gs-hit"><input …><span class="rd"></span><span class="opt-l">…</span></label>[<div class="gs-desc" data-block="gate-desc"><span class="opt-d">lead</span>[<span class="opt-d gs-rest" id="gc-d<qi>-<j>"[ hidden]>rest</span>][<button type="button" class="gs-dt" data-act="dt" data-dt="gc-d<qi>-<j>" aria-expanded="false" aria-controls="…">細節</button>]</div>]</div>`; `<p class="gc-st" role="status">` carries `已答 a / n：第 m 題還沒答` with several questions. STR keys `gs.to`, `gs.detail`, `gs.done`, `gs.todo`, `gs.why`, `gs.all`, `gs.sep`.

**Dispatch:** implementer, opus — the sheet's form is read by collect(), the mic and the diagram marks, and the new markup has to keep every one of those hooks.

1. Write the failing test.

In `tests/gate-frame-phone.test.js`, the whole file:

```js
'use strict';
// design 2026-11-08-gate-board-design §3: the phone's answer sheet (#gate-card, m-ask-sheet) uses
// the gate page's hierarchy — the stem split into meta and decision, every question a step marked
// n / N and answered or not, a description's consequence first and its long rest behind 細節.
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../assets/station/mobile.js');
const mobile = require('../lib/mobile.js');

const NOW = Date.parse('2026-11-08T03:00:00.000Z');
const LONG = '字'.repeat(70);
const Q = [
    { question: 'Survey -> Plan | fankeel : 盤點 — 47 條看過，要進 Plan 嗎？', header: '→Plan', multiSelect: false, options: [
        { label: 'Go to Plan (Recommended)', description: '進 plan；' + LONG }, { label: 'Stay in Survey', description: '再查一輪' }, { label: '暫停', description: '停在 survey。' }] },
    { question: '手機怎麼開 HTML 頁？', header: '手機', multiSelect: false, options: [{ label: '用 /m 打開', description: '最快' }, { label: '另開頁', description: '要多一條路由' }] },
];
const row = (o) => Object.assign({
    sessionId: 's', task: 't', project: '', stage: 'survey', route: ['survey', 'plan'], state: 'live', updated: NOW - 60e3,
    ended: null, cost: null, agentCost: null, stages: [], pending: null, gateAt: null, claims: [], notes: [],
}, o);
const model = (sessions) => ({ registries: [{ root: '/ws/fankeel', profiles: {}, sessions }] });
const sheetOf = (qs, task) => {
    const M = mobile.mobileModel(model([row({ sessionId: 'g1', task, pending: { questions: qs, at: NOW - 60e3, until: NOW + 600e3 } })]), NOW, 'h');
    const html = P.screen(M, P.parseRoute('#/ask'), NOW, { mode: 'app', open: {}, gate: 'g1' });
    return html.slice(html.indexOf('data-block="m-ask-sheet"'));
};

test('the stem: a meta row with the move, project and task, and the decision as the heading', () => {
    const s = sheetOf(Q, '盤點');
    assert.match(s, /<div class="gs-stem" data-block="gate-stem"><p class="gs-meta">/);
    assert.match(s, />Survey<\/span><span class="gs-arw" aria-label="到">→<\/span><span class="gt-st"[^>]*>Plan<\/span>/);
    assert.match(s, /<span class="gs-tt">盤點<\/span><\/p><h3 class="gt-q" id="gc-stem">47 條看過，要進 Plan 嗎？<\/h3><\/div>/);
    assert.ok(!s.includes('class="qsh-s"'), 'the task line is in the meta row');
    assert.ok(s.indexOf('data-block="gate-stem"') < s.indexOf('id="gate-card"'));
});

test('a stem that does not parse keeps the task line and shows the question as the heading', () => {
    const s = sheetOf([{ question: '核准這份 design？', multiSelect: false, options: [{ label: 'a', description: 'x' }, { label: 'b', description: 'y' }] }], '設計');
    assert.match(s, /<p class="qsh-s"><span class="cr-t">設計<\/span><\/p>/);
    assert.match(s, /<h3 class="gt-q" id="gc-stem">核准這份 design？<\/h3>/);
    assert.ok(!s.includes('class="gs-sh"'), 'one question has no n / N row');
});

test('every question is a step marked n / N and answered or not; the line under send says which is open', () => {
    const s = sheetOf(Q, '盤點');
    assert.match(s, /<ol class="gs-steps" data-block="gate-steps">/);
    assert.match(s, /<li class="gs-step is-done" data-step="0"><div class="gs-sh"><span class="gs-no">1 \/ 2<\/span><span class="chip">→Plan<\/span><span class="gs-state" data-state-of="0">已答<\/span>/);
    assert.match(s, /<li class="gs-step" data-step="1"><div class="gs-sh"><span class="gs-no">2 \/ 2<\/span><span class="chip">手機<\/span><span class="gs-state" data-state-of="1">還沒答<\/span>/);
    assert.ok(s.includes('<p class="gc-q" id="gc-q1">手機怎麼開 HTML 頁？</p>'));
    assert.ok(!s.includes('id="gc-q0"'), 'question one is the heading, not repeated');
    assert.match(s, /<p class="gc-st" role="status">已答 1 \/ 2：第 2 題還沒答<\/p><button type="submit" class="cta" data-action="answer" disabled>送出 2 個答案<\/button>/);
});

test('a description: the consequence in .opt-d, the long rest folded behind 細節', () => {
    const s = sheetOf(Q, '盤點');
    assert.match(s, /<div class="opt gs-o is-rec"><label class="gs-hit"><input type="radio" name="q0" value="Go to Plan \(Recommended\)" checked>/);
    assert.match(s, /<div class="gs-desc" data-block="gate-desc"><span class="opt-d">進 plan<\/span><span class="opt-d gs-rest" id="gc-d0-0" hidden>字+<\/span><button type="button" class="gs-dt" data-act="dt" data-dt="gc-d0-0" aria-expanded="false" aria-controls="gc-d0-0">細節/);
    assert.match(s, /<div class="gs-desc" data-block="gate-desc"><span class="opt-d">再查一輪<\/span><\/div>/);
    assert.match(s, /<span class="opt-d">停在 survey<\/span><\/div>/);
});

test('the hooks the sheet\'s scripts read are still there', () => {
    const s = sheetOf(Q, '盤點');
    assert.match(s, /<form class="qsh-f gopts" id="gate-card" data-id="g1" aria-labelledby="qsh-t">/);
    assert.match(s, /<input type="radio" name="q1" value="__other">/);
    assert.match(s, /<textarea class="own" id="gc-own1" data-own="1"/);
    assert.match(s, /<p class="gc-say" data-say>/);
});
```

2. Run it and watch it fail:

```sh
node --test tests/gate-frame-phone.test.js
```

3. Write the implementation.

In `assets/station/mobile.js`, in `STR.zh` after `'gate.send': '送出答案',` (:55), add:

```js
            'gs.to': '到', 'gs.detail': '細節', 'gs.done': '已答', 'gs.todo': '還沒答', 'gs.why': '已答 {a} / {n}：第 {m} 題還沒答', 'gs.all': '{n} 題都答了', 'gs.sep': '、',
```

In `assets/station/mobile.js`, in `STR.en` after `'gate.send': 'Send answer',` (:138), add:

```js
            'gs.to': 'to', 'gs.detail': 'Details', 'gs.done': 'Answered', 'gs.todo': 'Not answered yet', 'gs.why': '{a} / {n} answered: question {m} still open', 'gs.all': 'All {n} answered', 'gs.sep': ', ',
```

In `assets/station/mobile.js`, replace `gateForm()` and `gateSync()` (:704-734, with their comments) with:

```js
    // The answer sheet's form (m-ask-sheet): every question a step (n / N and answered or not, design
    // 2026-11-08 §3), every option with its consequence first and its long rest behind 細節, 自己寫答案
    // with its 48px mic and photo, one send stuck to the bottom with the line saying which question is
    // still open. The ids and data- hooks are the ones answer(), collect(), the mic and the diagram marks read.
    function whyOf(qs, picks, others) {
        var miss = [];
        qs.forEach(function (q, i) {
            var labels = ((picks || {})[i] || []).filter(function (l) { return l !== '__other'; });
            if (!labels.length && !String((others || {})[i] || '').trim()) miss.push(i + 1);
        });
        return miss.length ? t('gs.why', { a: qs.length - miss.length, n: qs.length, m: miss.join(t('gs.sep')) }) : t('gs.all', { n: qs.length });
    }
    function gateForm(id, qs, u) {
        var n = qs.length, picks = {};
        qs.forEach(function (q, qi) {
            picks[qi] = (Array.isArray(q.options) ? q.options : []).map(function (o) { return String((o && o.label) || ''); }).filter(function (l) { return REC.test(l); });
        });
        var body = '<ol class="gs-steps" data-block="gate-steps">' + qs.map(function (q, qi) {
            var opts = Array.isArray(q.options) ? q.options : [], type = q.multiSelect ? 'checkbox' : 'radio', done = picks[qi].length > 0;
            var head = n > 1 ? '<div class="gs-sh"><span class="gs-no">' + (qi + 1) + ' / ' + n + '</span>' + (q.header ? '<span class="chip">' + esc(q.header) + '</span>' : '')
                + '<span class="gs-state" data-state-of="' + qi + '">' + t(done ? 'gs.done' : 'gs.todo') + '</span></div>' : '';
            return '<li class="gs-step' + (done ? ' is-done' : '') + '" data-step="' + qi + '">' + head
                + (qi > 0 ? '<p class="gc-q" id="gc-q' + qi + '">' + esc(q.question || '') + '</p>' : '')
                + '<fieldset class="opts" data-voice><legend class="vh">' + t(q.multiSelect ? 'gate.pickMany' : 'gate.pick') + '</legend>'
                + opts.map(function (o, j) { return optionHtml(q, qi, o, REC.test(String((o && o.label) || '')), j); }).join('')
                + '<label class="opt other"><input type="' + type + '" name="q' + qi + '" value="__other"><span class="rd" aria-hidden="true"></span>'
                + '<textarea class="own" id="gc-own' + qi + '" data-own="' + qi + '" rows="1" placeholder="' + t('gate.own') + '" aria-label="' + t('gate.own') + '"></textarea>'
                + (u.mic ? '<button type="button" class="gmic" data-mic="gc-own' + qi + '" aria-label="' + t('mic.answer') + '">' + ic('mic') + '</button>' : '')
                + '</label><label class="gmic" aria-label="' + t('pic.label') + '"><input type="file" accept="image/*" hidden data-pic>' + ic('image') + '</label><p class="gc-say" data-say>' + (u.mic ? t('mic.hint') : '') + '</p></fieldset></li>';
        }).join('') + '</ol>';
        var ready = !!answersOf(qs, picks, {});
        return '<form class="qsh-f gopts" id="gate-card" data-id="' + esc(id) + '" aria-labelledby="qsh-t">' + body
            + '<p class="gc-st" role="status">' + (n > 1 ? esc(whyOf(qs, picks, {})) : '') + '</p><button type="submit" class="cta" data-action="answer"' + (ready ? '' : ' disabled') + '>' + (n > 1 ? t('sh.send', { n: n }) : t('gate.send')) + '</button></form>';
    }
    // The send button, the steps' marks and the line under send follow the form: enabled once every
    // question has an answer (a ticked option, or __other with text), the same rule answer() checks.
    function gateSync(f, qs) {
        var send = f.querySelector('button[data-action="answer"]');
        var got = collect(f.querySelectorAll('input,textarea'), qs.length);
        if (send) send.disabled = !answersOf(qs, got.picks, got.others);
        if (qs.length < 2) return;
        [].forEach.call(f.querySelectorAll('[data-step]'), function (li) {
            var i = Number(li.getAttribute('data-step')), s = li.querySelector('.gs-state');
            var done = ((got.picks[i] || []).filter(function (l) { return l !== '__other'; }).length > 0) || Boolean(String(got.others[i] || '').trim());
            if (li.classList) li.classList.toggle('is-done', done);
            if (s) s.textContent = t(done ? 'gs.done' : 'gs.todo');
        });
        var why = f.querySelector('.gc-st');
        if (why) why.textContent = whyOf(qs, got.picks, got.others);
    }
```

In `assets/station/mobile.js`, in `askSheet()` (:736-743) replace `'<p class="qsh-s"><span class="cr-t">' + esc(x.task) + '</span></p>' + gateForm(x.id, qs, u)` with `(p.from ? '' : '<p class="qsh-s"><span class="cr-t">' + esc(x.task) + '</span></p>') + stemHtml(p) + gateForm(x.id, qs, u)`, and its first line `var qs = g.questions || [];` with `var qs = g.questions || [], p = stemParts(qs[0] && qs[0].question, x.task);`.

In `assets/station/mobile.js`, replace `optionHtml()` (:1407-1413) with:

```js
    // design 2026-11-08 §1-§3 on the phone: the stem split as gate-frame.js splits it (the task title
    // marks where the task ends, else the first \uff0c), and a description's lead up to the first
    // \uff1b or \u3002 with the rest folded behind 細節 past 60 characters.
    var STEM = /^(\S+) -> (\S+) \| (.+?) : (.+)$/;
    function stemParts(question, task) {
        var q = String(question || ''), m = STEM.exec(q);
        if (!m) return { from: '', to: '', project: '', task: '', decision: q };
        var rest = m[4], tt = String(task || ''), decision = '', at = rest.indexOf('\uff0c');
        if (tt && rest.indexOf(tt) === 0) {
            decision = rest.slice(tt.length).replace(/^\s*[\uff0c,\u2014-]\s*/, '');
            rest = tt;
        } else if (at >= 0) {
            decision = rest.slice(at + 1);
            rest = rest.slice(0, at);
        }
        return { from: m[1], to: m[2], project: m[3], task: rest, decision: decision };
    }
    function descParts(d) {
        var s = String(d || ''), i = s.search(/[\uff1b\u3002]/);
        var rest = i < 0 ? '' : s.slice(i + 1).trim();
        return { lead: i < 0 ? s : s.slice(0, i), rest: rest, fold: Array.from(rest).length > 60 };
    }
    function stemHtml(p) {
        var sep = '<span class="sep" aria-hidden="true">·</span>';
        var meta = p.from ? '<p class="gs-meta"><span class="gt-st" style="--c:var(--st-' + esc(p.from.toLowerCase()) + ')">' + esc(p.from) + '</span><span class="gs-arw" aria-label="' + t('gs.to') + '">→</span>'
            + '<span class="gt-st" style="--c:var(--st-' + esc(p.to.toLowerCase()) + ')">' + esc(p.to) + '</span>' + sep + '<span>' + esc(p.project) + '</span>'
            + (p.decision ? sep + '<span class="gs-tt">' + esc(p.task) + '</span>' : '') + '</p>' : '';
        return '<div class="gs-stem" data-block="gate-stem">' + meta + '<h3 class="gt-q" id="gc-stem">' + esc(p.decision || p.task) + '</h3></div>';
    }
    function optionHtml(q, qi, o, on, j) {
        var label = String((o && o.label) || ''), shown = label.replace(REC, ''), d = descParts(o && o.description), id = 'gc-d' + qi + '-' + j;
        var desc = o && o.description ? '<div class="gs-desc" data-block="gate-desc"><span class="opt-d">' + esc(d.lead) + '</span>'
            + (d.rest ? '<span class="opt-d gs-rest" id="' + id + '"' + (d.fold ? ' hidden' : '') + '>' + esc(d.rest) + '</span>' : '')
            + (d.fold ? '<button type="button" class="gs-dt" data-act="dt" data-dt="' + id + '" aria-expanded="false" aria-controls="' + id + '">' + t('gs.detail') + ic('chev') + '</button>' : '') + '</div>' : '';
        return '<div class="opt gs-o' + (shown !== label ? ' is-rec' : '') + '"><label class="gs-hit"><input type="' + (q.multiSelect ? 'checkbox' : 'radio') + '" name="q' + qi + '" value="' + esc(label) + '"' + (on ? ' checked' : '') + '>'
            + '<span class="rd" aria-hidden="true"></span><span class="opt-l">' + esc(shown) + (shown !== label ? '<span class="gq-rec">' + t('gate.rec') + '</span>' : '') + '</span></label>' + desc + '</div>';
    }
```

In `tests/station-mobile-compact-flow.test.js` (:164) and `tests/station-mobile-compact-lists.test.js` (:63-64), the pins `<span class="opt-d">照 mockup 改</span>`, `<span class="opt-d">照 mockup 改三個檔</span>`, `<span class="opt-d">回 design 再調一輪</span>` still hold, because a description with no `；` or `。` emits exactly that span. If either file fails after the change above, change only that assertion to the new markup, for example:

In `tests/station-mobile-compact-flow.test.js`, at :164:

```js
    assert.match(open, /data-block="m-ask-sheet".*<div class="gs-desc" data-block="gate-desc"><span class="opt-d">照 mockup 改<\/span>/);
```

4. Run it and watch it pass, with the phone suites that read the sheet:

```sh
node --test tests/gate-frame-phone.test.js tests/station-mobile-compact-flow.test.js tests/station-mobile-compact-lists.test.js tests/station-mobile-send-disabled.test.js tests/station-mobile-page.test.js tests/station-mobile-labels.test.js tests/station-mobile-diagram-marks.test.js tests/station-mobile-gate-page.test.js tests/mobile-gate-page.test.js
```

5. Commit: `git add tests/gate-frame-phone.test.js` then `feat: phone answer sheet shows the stem, steps and two-layer descriptions`.

## Task 6: Phone stylesheet: the sheet's gate and design-14 a11y

**Files:**
- Modify: `assets/station/mobile.css` — a global focus ring near the top, the separators' and `.mms-d` colour, target spacing and sizes, and a new `/* ---- the answer sheet's gate */` block at the end
- Modify: `assets/station/mobile.js:2170-2180` — the click handler's `data-act="dt"` branch (細節 opens in place), right after `var what = el.getAttribute('data-act');`
- Read: `.fankeel/build/2026-11-08-gate-layout/mockup.css.txt` — the `.mk-phone` rules this ports under `.qsh`
- Test: `tests/gate-frame-phone-css.test.js`

**Interfaces:**
- Consumes: the phone class names and the `data-act="dt"` / `data-dt` button Task 5 produces (its Interfaces).
- Produces: none — a stylesheet. Keeps the rules other tests pin: `.opt .own{` (tests/station-mobile-page.test.js:217), `body.m .gopts .opt{min-height:64px` (tests/station-mobile-resize.test.js:70), and the selectors listed at tests/station-mobile-resize.test.js:67.

**Dispatch:** implementer, opus — the 細節 button's click branch, and four a11y classes across four phone pages have to be measured and closed in a real browser.

1. Write the failing test.

In `tests/gate-frame-phone-css.test.js`, the whole file:

```js
'use strict';
// design 2026-11-08 §3 (the phone sheet takes the gate page's hierarchy) and TODO design-14: every
// focusable shows focus, separators reach 4.5:1, targets are 44px, the sheet's steps and 細節 have rules.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'mobile.css'), 'utf8');
const rule = (sel) => { const at = css.indexOf('\n' + sel + '{'); assert.ok(at >= 0, sel + ' has a rule'); return css.slice(at, css.indexOf('}', at)); };

test('one global focus ring', () => {
    assert.match(css, /\n:focus-visible\{outline:2px solid var\(--keel\);outline-offset:2px\}/);
});

test('separators and the machine line meet 4.5:1', () => {
    assert.doesNotMatch(css, /\.sep\{[^}]*color:var\(--faint\)/);
    assert.match(rule('.mms .cr-2 .mms-d'), /color:var\(--ink2\)/);
});

test('the sheet gate: stem, steps, two-layer descriptions', () => {
    assert.match(rule('.qsh .gs-stem'), /display:grid/);
    assert.match(rule('.qsh .gs-stem .gt-q'), /font-size:17px/);
    assert.match(rule('.qsh .gs-step+.gs-step'), /border-top:1px solid var\(--rule\)/);
    assert.match(rule('.qsh .gs-state'), /color:var\(--signal-ink\)/);
    assert.match(rule('.qsh .gs-o .gs-rest'), /color:var\(--ink2\)/);
});

test('44px targets: the whole option row, 細節, the own-answer box', () => {
    assert.match(rule('.qsh .opt.gs-o input'), /inset:0;width:100%;height:100%/);
    assert.match(rule('.qsh .opt.gs-o'), /position:relative/);
    assert.match(rule('.qsh .gs-dt'), /min-height:44px/);
    assert.match(rule('.qsh .opt.other .own'), /min-height:44px/);
    assert.match(rule('.qsh .gs-dt:focus-visible'), /outline:2px solid var\(--keel\)/);
});
```

2. Run it and watch it fail:

```sh
node --test tests/gate-frame-phone-css.test.js
```

3. Write the stylesheet.

In `assets/station/mobile.css`, after the `html,body` / `body` base rules near the top, add:

```css
/* design-14: every focusable shows focus; a rule below that sets its own ring or outline:0 still wins */
:focus-visible{outline:2px solid var(--keel);outline-offset:2px}
```

In `assets/station/mobile.css`, change `.ph-meta .sep{line-height:44px;color:var(--faint)}` (:557) to `color:var(--muted)`, `.cr-2 .sep{color:var(--faint)}` (:718) to `.cr-2 .sep{color:var(--muted)}`, and `.mms .cr-2 .mms-d{…}` (:852) to end in `;color:var(--ink2)}`.

In `assets/station/mobile.css`, at the end, add:

```css
/* ---- the answer sheet's gate (design 2026-11-08 §3; mockup gate-phone): the stem, n / N steps, two-layer descriptions ---- */
.qsh .gs-stem{display:grid;gap:8px;margin:0 4px;min-width:0}
.qsh .gs-meta{display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px;margin:0;font:12px var(--f-mono);color:var(--muted)}
.qsh .gs-meta .gt-st{display:inline-flex;align-items:center;gap:6px;font-weight:700;color:var(--ink2)}
.qsh .gs-meta .gt-st::before{content:"";width:8px;height:8px;border-radius:2px;background:var(--c)}
.qsh .gs-meta .sep{color:var(--muted)}
.qsh .gs-meta .gs-arw{color:var(--muted);margin:0 -4px}
.qsh .gs-meta .gs-tt{min-width:0;font-family:var(--f-ui);font-weight:600;color:var(--ink2);overflow-wrap:anywhere}
.qsh .gs-stem .gt-q{margin:0;font-size:17px;font-weight:700;line-height:1.4;color:var(--ink);overflow-wrap:anywhere}
.qsh .gs-steps{list-style:none;margin:0;padding:0;display:grid;gap:16px}
.qsh .gs-step{display:grid;gap:8px;min-width:0}
.qsh .gs-step+.gs-step{padding-top:16px;border-top:1px solid var(--rule)}
.qsh .gs-sh{display:flex;align-items:center;flex-wrap:wrap;gap:4px 8px;min-height:24px;margin:0 4px}
.qsh .gs-no{font:700 12px var(--f-mono);font-variant-numeric:tabular-nums;color:var(--ink)}
.qsh .gs-state{margin-left:auto;font-size:12px;font-weight:600;color:var(--signal-ink)}
.qsh .gs-step.is-done .gs-state{color:var(--muted);font-weight:400}
.qsh .gc-q{margin:0 4px;font-size:16px;overflow-wrap:anywhere}
.qsh .opt.gs-o{position:relative;display:grid;grid-template-columns:minmax(0,1fr);gap:4px;min-height:0;padding:16px;cursor:pointer;transition:transform .12s ease-out}
.qsh .opt .gs-hit{display:grid;grid-template-columns:24px minmax(0,1fr);column-gap:16px;align-items:center;min-height:44px;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.qsh .opt.gs-o input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;pointer-events:auto;cursor:pointer;border-radius:var(--r)}
.qsh .opt .rd{grid-row:auto;box-shadow:inset 0 0 0 2px var(--muted)}
.qsh .opt-l{font-size:15.5px;min-width:0;overflow-wrap:anywhere}
.qsh .gs-o .gs-desc{display:grid;gap:4px;min-width:0;padding-left:40px}
.qsh .gs-o .opt-d{font-size:14px;line-height:1.6;color:var(--ink)}
.qsh .gs-o .gs-rest{font-size:13px;color:var(--ink2)}
.qsh .opt.gs-o.is-rec:not(:has(input:checked)){background:color-mix(in srgb,var(--keel-tint) 70%,var(--panel))}
.qsh .opt.gs-o:active:not(:has(.gs-dt:active)){transform:scale(.99)}
.qsh .opt:has(input[type=checkbox]) .rd{border-radius:4px}
.qsh .gs-dt{position:relative;z-index:1;justify-self:start;display:inline-flex;align-items:center;gap:4px;min-height:44px;margin-left:-4px;padding:0 4px;border:0;border-radius:4px;background:transparent;font:600 13px var(--f-ui);color:var(--keel-deep);cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.qsh .gs-dt .ic{width:16px;height:16px;transition:transform .18s cubic-bezier(.16,1,.3,1)}
.qsh .gs-dt[aria-expanded=true] .ic{transform:rotate(180deg)}
.qsh .gs-dt:focus-visible{outline:2px solid var(--keel);outline-offset:2px}
.qsh .gs-dt:active{transform:scale(.97)}
.qsh .opt.other .own{position:relative;z-index:1;min-height:44px;padding:8px 0;font-size:16px;line-height:1.5;box-sizing:border-box}
.qsh .opt.other .own:focus-visible{outline:2px solid var(--keel);outline-offset:2px;border-radius:4px}
.qsh .opt.other .gmic{z-index:1}
.qsh .gmic,.qsh .qsh-x{touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.qsh .gmic:active,.qsh .qsh-x:active,.qsh .cta:not(:disabled):active{transform:scale(.97)}
@media (prefers-reduced-motion:reduce){.qsh .opt.gs-o,.qsh .gs-dt .ic{transition:none}.qsh .opt.gs-o:active,.qsh .gs-dt:active,.qsh .gmic:active,.qsh .qsh-x:active,.qsh .cta:active{transform:none}}
```

In `assets/station/mobile.js`, in the click handler (:2170-2180) right after `var what = el.getAttribute('data-act');` (≈:2175), add (in place, no redraw, so the picks in the open sheet stay):

```js
            if (what === 'dt') {
                var dtId = el.getAttribute('data-dt'), dtOpen = el.getAttribute('aria-expanded') !== 'true', dtRest = d.getElementById ? d.getElementById(dtId) : null;
                el.setAttribute('aria-expanded', String(dtOpen));
                if (dtRest) dtRest.hidden = !dtOpen;
                return;
            }
```

4. Run it and watch it pass, with the phone CSS suites:

```sh
node --test tests/gate-frame-phone-css.test.js tests/station-mobile-page.test.js tests/station-mobile-resize.test.js tests/station-mobile-shots-css.test.js tests/station-mobile-polish.test.js tests/station-mobile-touch.test.js tests/mobile-spacing.test.js tests/design-rules-mobile-web.test.js
```

5. Measure design-14's completion criterion at 412 wide. Start the fixture station in the background; it prints the session ids and the `/m` url:

```sh
node tests/fixtures/mobile-station.js --port 28889
export FANKEEL_BROWSER='C:\Program Files\Google\Chrome\Application\chrome.exe'
B=http://127.0.0.1:28889/m
node scripts/render.js "$B#/" --viewport 412,900 --a11y --layout --out .fankeel/build/a-phone/home
node scripts/render.js "$B#/done" --viewport 412,900 --a11y --layout --out .fankeel/build/a-phone/done
node scripts/render.js "$B#/s/<gate id it printed>/plan" --viewport 412,900 --a11y --layout --out .fankeel/build/a-phone/plan
node scripts/render.js "$B#/s/<gate id it printed>/gate" --viewport 412,900 --a11y --layout --out .fankeel/build/a-phone/gate
node scripts/render.js "$B#/ask" --viewport 412,900 --act .fankeel/build/a-phone/open-gate.json --a11y --layout --out .fankeel/build/a-phone/sheet
```

The last shot's steps file `.fankeel/build/a-phone/open-gate.json` is `[{ "click": "button[data-action=\"open-gate\"]" }, { "wait": 300 }]` (the `m-ask-sheet` row of `.fankeel/render.json`). The machine page design-14 names is the 機器 sheet on `/m#/` (`button.host`, `data-act="sheet"`): shoot it the same way with `[{ "click": "button.host[data-act=\"sheet\"]" }, { "wait": 300 }]`. Read every `*.a11y.json` `errors`; close each in mobile.css — spacing below 8px between `a|a`, `a.cr-a|a.cr-a`, `button.ov-b|button.ov-b`, `button.host|button.qk` by a gap or margin of 8px on their shared container (`.cl{row-gap:8px}`, `.ov-r+.ov-r{margin-top:8px}`, `body.m .ab.hd{column-gap:8px}` are the first rules to try), `a.sc-btn` below 44 tall by `display:inline-flex;min-height:44px` where it sits inside running text, the gate page's radios and `textarea#gc-own0.own` through the same cover-the-row and 44px rules `.qsh` uses, scoped to `.gc` — and shoot again until every list is empty. Stop the fixture station.

6. Commit: `git add tests/gate-frame-phone-css.test.js` then `fix: phone gate sheet styles and a11y at 412 (design-14)`.

## Coverage

| promise | task |
|---|---|
| `lib/handoff.js` `formatProblems` 要求題幹在 `This -> Next \| project : task` 之後帶 `，<決定>？`；沒有決定句的新 gate 被拒（今日 151/214 沒有）。 | Task 1 |
| station gate 頁把前綴拆成一列小字 meta（`Audit → Land · project · task`），決定句是 h2；舊紀錄沒有決定句時，h2 退回 task 標題。 | Task 2, Task 3 |
| `lib/stages.js` ALWAYS 的 prose 規則同步寫出決定句的要求。 | Task 1 |
| 每個選項的 description 不超過 100 字（CJK 計一字）；`formatProblems` 拒絕超過的新 gate（今日 p50 99、p90 156、max 232）。 | Task 1 |
| 說明分兩層：第一個 `；` 或 `。` 之前是選了的後果，正文色；其餘淡色、超過約 60 字時收在「細節」後面。 | Task 2, Task 3, Task 4, Task 5, Task 6 |
| 選項一原本塞的檔案清單移到報告正文，gate 頁在報告欄顯示。 | Task 1 (the 100-character refusal sends the list to the report), Task 3 (the report at full width under the gate) |
| `assets/station/gate-frame.js` 畫出 `questions` 的每一題（今日只畫 `questions[0]`，14 題從未顯示），每題標 `n / N`、已答 / 還沒答。 | Task 3 |
| multiSelect 題用勾選框。 | Task 3 |
| 整個 gate 只有一顆 `gate-send`；每題都答了才可按，未答的題在失敗送出時被標出；自由回答併入同一顆送出鈕。 | Task 3 |
| 手機 `#gate-card`（`assets/station/mobile.js`、`mobile.css`）用同一套層次。 | Task 5, Task 6 |
| gate 頁改成單欄：gate 在上、報告在下全寬，讓報告裡的 Mermaid 與 board 拿到整個寬度；長報告時有一條固定列讓決定隨時可回到。 | Task 3, Task 4 |
| gate-frame 以 `task-20261107T032623/survey.md` 的 4 題 gate 為 fixture，畫出 4 張題卡（今日 1 張）。 | Task 3 |
| `formatProblem` 對沒有決定句的題幹、101 字的說明報錯（今日放行）。 | Task 1 |
| station 把答案送回 session 的路徑能否一次帶多題答案。 | Task 3, step 1 (checked at plan time: the server takes the map; only focus-page.js limited it) |
| design-13 完成條件：重跑 render.js --a11y --layout 於 305 與 412 寬，五項皆無發現。 | Task 4 |
| design-14 完成條件：重跑 render.js --a11y --layout 於 412 寬，四頁四項皆無發現。 | Task 6 |
