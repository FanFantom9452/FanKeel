---
status: design-intent
task: task-20261127T225042
last_verified: 2026-11-28
---

# PM station, group A — requirement ids Implementation Plan

**Goal:** A design's promise bullets carry `R<n>` ids, and the plan's Coverage table, each task's `**Covers:**` line, `ledger.js brief` and `ledger.js complete` all read them.
**Architecture:** `lib/plantasks.js` gains four pure readers: `reqsOf` (spec bullets), `coverageOf` (plan Coverage rows), `coversLine` and `coversOf` (a task's `**Covers:**` line). `lint()` adds the id checks only when the spec has at least one `R` bullet, so every plan written before this lints as it did. `scripts/ledger.js` prints the Covers line in a brief and refuses `complete` without `--range` for a task that covers an id. The design and plan skills say how to write the ids.
**Tech Stack:** Node >= 22.13 (`package.json` `engines`), CommonJS, `node:test`, no dependencies.
**Spec:** [2026-11-28-pm-station-design.md](2026-11-28-pm-station-design.md) — §1 bullets 1–3 and 5
**Planned at:** 631993576

## Global Constraints

- No dependencies may be added: `package.json` declares none, and `engines.node` is `>=22.13`.
- `lib/*.js` holds pure functions tested directly; nothing in `lib/` requires from `scripts/` or `hooks/` (CONTRIBUTING.md, Scope and ownership).
- `scripts/*.js` are thin wrappers over `lib/`. In `scripts/ledger.js`, flags come before the verb (`splitAroundVerb`), so a test passes `--range` ahead of `complete`.
- Every exported name needs an importer, and a new test file has to be staged (`git add`) before `tests/source.test.js` sees it (CONTRIBUTING.md).
- `lib/` and `scripts/` use 4-space indentation, `'use strict'` and `node:` requires; `tests/ledger-*.test.js` use 2-space indentation.
- A brief for a task with no new line has to stay byte for byte the same: `tests/ledger-brief-task.test.js:69` compares whole brief files.
- `lib/ledger.js:35` (`RANGE`) and `completions()` stay as they are. Old ledger lines with no range still parse (spec §1 bullet 5). This group does not own `lib/ledger.js`.
- `READ_CAP` 1500 and `FILE_CAP` 3 (`lib/plantasks.js:483-484`) apply to each task's `Modify:` list.
- `skills/fankeel-design/SKILL.md` must not contain `方向` or `逐塊` (`tests/design-skill.test.js:15-16`).

## Risks

- If the id checks ran on every design, every lint fixture written before them would gain findings (`tests/ledger-lint.test.js:214`, `tests/plantasks.test.js:373`). This hits Task 1. `reqFindings` returns `[]` when `reqsOf(design)` is empty, and Task 1 runs both suites unchanged first.
- Adding a key to `parsePlan`'s task objects could break a `deepEqual` on a whole task somewhere in the suite. This hits Task 1. The plan does not touch `parsePlan`: the Covers line is read from `task.body` by `coversLine`.
- The brief byte-for-byte test (`tests/ledger-brief-task.test.js:69`) hits Task 2. The `Covers:` line is printed only when the task carries a `**Covers:**` line, and Task 2 reruns that file.
- `renderRefusal` also refuses a `complete` with no range when `.fankeel/render.json` has pages. This hits Task 2. The covers check runs before it, so the interface's exact line is what a covering task gets.

## Task 1: R ids in the spec, the Coverage table and the Covers line

Adds the four readers to `lib/plantasks.js` and the lint findings that use them, and documents the id format in the design skill.

**Files:**
- Modify: `lib/plantasks.js` — `reqsOf`, `coverageOf`, `coversLine`, `coversOf`, `reqFindings`; `lint()` skips the eight-word key for `R` bullets and appends `reqFindings`; exports
- Modify: `skills/fankeel-design/SKILL.md` — step 6 gains the `R<n>` paragraph
- Test: `tests/plan-reqs.test.js`

**Interfaces:**
- Consumes: none
- Produces: `reqsOf(specText) → [{ id: 'R1', text: string, section: '1', struck: boolean }]`, spec order, `[]` with no `R` bullet
- Produces: `coverageOf(planText) → [{ id: 'R1' | null, promise: string, task: number | null, struck: string | null }]`, `id` `null` for a two-column row
- Produces: `coversLine(taskBody) → { ids: string[], none: boolean, why: string } | null`, `null` when the body has no `**Covers:**` line
- Produces: `coversOf(taskBody) → string[]`, `[]` for `none` or no line

**Covers:** R1, R2, R3
**Components:** none
**Dispatch:** implementer, opus — the profile floor for this architectural task; the plan carries the code.

1. Write the failing test. Create `tests/plan-reqs.test.js`:

In `tests/plan-reqs.test.js`, write the whole file:

```js
'use strict';
// pm-station design §1: one requirement id, R<n>, carried from the design's
// promise bullet to the plan's Coverage row and each task's Covers line.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { reqsOf, coverageOf, coversOf, coversLine, lint } = require('../lib/plantasks.js');

const ROOT = path.join(__dirname, '..');
const flat = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\s+/g, ' ');

const SPEC = [
  '# d', '',
  '## Context', '', '- R9 not a promise: under no numbered heading', '',
  '## 1. Retry', '',
  '- R1 推播失敗要重試三次',
  '  - R7 a nested bullet is detail, not an id',
  '- ~~R2 retry forever~~ — the user dropped it',
  '- a promise with no id', '',
  '```md', '- R8 inside a fence', '```', '',
  '## 2. Log', '', '- R3 every retry is logged', '',
].join('\n');

const task = (n, covers) => [
  '## Task ' + n + ': t' + n, '',
  '**Files:**', '- Modify: `lib/x' + n + '.js`', '',
  '**Interfaces:**', '- Consumes: none', '- Produces: none', '',
  ...(covers === undefined ? [] : ['**Covers:** ' + covers, '']),
  '**Dispatch:** implementer, sonnet', '',
].join('\n');

const COVERAGE = [
  '## Coverage', '',
  '| R | promise | task |', '|---|---|---|',
  '| R1 | 推播失敗要重試三次 | Task 1 |',
  '| R2 | retry forever | struck — the user dropped it |',
  '| R3 | every retry is logged | Task 2 |',
  '| - | a promise with no id | Task 1 |', '',
].join('\n');

const plan = (...parts) => ['# P', '', '**Spec:** d.md', ''].concat(parts).join('\n');

test('reqsOf reads first-level R bullets under numbered sections, struck ones too, in spec order', () => {
  assert.deepEqual(reqsOf(SPEC), [
    { id: 'R1', text: '推播失敗要重試三次', section: '1', struck: false },
    { id: 'R2', text: 'retry forever', section: '1', struck: true },
    { id: 'R3', text: 'every retry is logged', section: '2', struck: false },
  ]);
  assert.deepEqual(reqsOf('## 1. A\n\n- no ids here\n'), []);
});

test('coverageOf reads the three-column table and an old two-column one', () => {
  assert.deepEqual(coverageOf(plan(COVERAGE)), [
    { id: 'R1', promise: '推播失敗要重試三次', task: 1, struck: null },
    { id: 'R2', promise: 'retry forever', task: null, struck: 'the user dropped it' },
    { id: 'R3', promise: 'every retry is logged', task: 2, struck: null },
    { id: null, promise: 'a promise with no id', task: 1, struck: null },
  ]);
  const old = plan('## Coverage', '', '| promise | task |', '|---|---|', '| x is milliseconds | Task 4 |', '');
  assert.deepEqual(coverageOf(old), [{ id: null, promise: 'x is milliseconds', task: 4, struck: null }]);
});

test('coversOf and coversLine read the first Covers line outside a fence', () => {
  assert.deepEqual(coversOf('**Covers:** R1, `R3`'), ['R1', 'R3']);
  assert.deepEqual(coversOf('**Covers:** none — a refactor'), []);
  assert.deepEqual(coversOf('no line'), []);
  assert.deepEqual(coversLine('**Covers:** none — a refactor'), { ids: [], none: true, why: 'a refactor' });
  assert.equal(coversLine('```md\n**Covers:** R1\n```'), null);
});

test('lint is clean when every R has a row and every task a Covers line', () => {
  const out = lint(plan(task(1, 'R1'), task(2, 'R3'), COVERAGE), SPEC);
  assert.deepEqual(out.filter((l) => /R\d|Covers/.test(l)), []);
});

test('lint names an R with no row, a row the spec lacks, and a task with no Covers line', () => {
  const coverage = COVERAGE.replace('| R3 | every retry is logged | Task 2 |', '| R4 | gone | Task 2 |');
  const out = lint(plan(task(1, 'R1, R5'), task(2), task(3, 'none'), coverage), SPEC);
  assert.ok(out.some((l) => l.startsWith('R3 (every retry is logged): no `## Coverage` row')), out.join('\n'));
  assert.ok(out.some((l) => l.startsWith('Coverage row R4 (gone): the spec has no R4')), out.join('\n'));
  assert.ok(out.includes('Task 1: `**Covers:**` names R5, which the spec lacks'), out.join('\n'));
  assert.ok(out.some((l) => l.startsWith('Task 2: no `**Covers:**` line')), out.join('\n'));
  assert.ok(out.includes('Task 3: `**Covers:** none` gives no why — `**Covers:** none — <why>`'), out.join('\n'));
});

test('lint names an id the spec uses twice', () => {
  const twice = SPEC.replace('- R3 every retry is logged', '- R1 every retry is logged');
  const out = lint(plan(task(1, 'R1'), COVERAGE), twice);
  assert.ok(out.includes('spec names R1 2 times — an R id is numbered once per spec'), out.join('\n'));
});

test('a spec with no R bullet asks nothing new of the plan', () => {
  const spec = '## 1. A\n\n- the page gains a column\n';
  const out = lint(plan(task(1), '## Coverage', '', '| promise | task |', '|---|---|', '| the page gains a column | Task 1 |', ''), spec);
  assert.deepEqual(out.filter((l) => /R\d|Covers/.test(l)), []);
});

test('an R bullet is matched by its row, not by its first eight words', () => {
  const out = lint(plan(task(1, 'R1'), task(2, 'R3'), COVERAGE.replace('推播失敗要重試三次', 'reworded')), SPEC);
  assert.ok(!out.some((l) => l.startsWith('promise with no task: R1')), out.join('\n'));
});

test('the design skill tells the author to open each promise with R<n>', () => {
  const text = flat('skills/fankeel-design/SKILL.md');
  assert.match(text, /`- R1 推播失敗要重試三次`/);
  assert.match(text, /`- ~~R2 <text>~~ — <why>`/);
  assert.match(text, /nothing detects a rename/);
});
```

2. Run it and watch it fail:

```sh
node --test tests/plan-reqs.test.js
```

Expected: `reqsOf is not a function` and the design-skill assertion fails.

3. Write the minimal implementation. In `lib/plantasks.js`, directly after the `COMPONENT_CAP` and `COMPONENT_DIR` lines (after line 42), add:

In `lib/plantasks.js`, beside `COMPONENTS`:

```js
// A requirement id (pm-station design §1): a design's promise bullet opens
// `R<n>`, or reads `~~R<n> <text>~~ — <why>` once struck; a plan task names
// the ids it serves on `**Covers:** R1, R3` or `**Covers:** none — <why>`.
const REQ = /^(R\d+)\s+(\S.*)$/;
const REQ_STRUCK = /^~~(R\d+)\s+(.*?)~~(?:\s*[—-]+\s*(.*))?$/;
const COVERS = /^\*\*Covers:\*\*\s*(.*)$/;
```

4. Write the minimal implementation. In `lib/plantasks.js`, directly after `promises()` (after its closing brace, line 703), add the readers:

In `lib/plantasks.js`, after `function promises`:

```js
// The design's requirement ids: a first-level bullet under a numbered
// `## N.` heading opening `R<n>`, struck or not, in spec order. Fenced lines,
// nested bullets and bullets under an unnumbered heading carry none, as for
// `promises`.
function reqsOf(specText) {
    const out = [];
    let section = null;
    let fenceLen = 0;
    for (const raw of String(specText || '').split(/\r?\n/)) {
        const line = raw.trim();
        const f = /^`{3,}/.exec(line);
        if (f) {
            if (fenceLen === 0) fenceLen = f[0].length;
            else if (f[0].length >= fenceLen) fenceLen = 0;
            continue;
        }
        if (fenceLen) continue;
        if (HEADING.test(line)) {
            const m = /^##\s+(\d+)\./.exec(line);
            section = m ? m[1] : null;
            continue;
        }
        if (section === null || !/^-\s/.test(raw)) continue;
        const body = line.replace(/^-\s*/, '');
        const s = REQ_STRUCK.exec(body);
        if (s) { out.push({ id: s[1], text: s[2].trim(), section, struck: true }); continue; }
        const r = REQ.exec(body);
        if (r) out.push({ id: r[1], text: r[2].trim(), section, struck: false });
    }
    return out;
}

// A table row's cells, split on pipes a backslash does not escape.
const cellsOf = (line) => line.replace(/^\|/, '').replace(/\|\s*$/, '').split(/(?<!\\)\|/).map((c) => c.trim());

// The plan's `## Coverage` rows. `| R | promise | task |` carries the id in
// its first cell; the older `| promise | task |` has none, so `id` is null.
// The task cell is `Task <n>` or `struck — <why>`.
function coverageOf(planText) {
    const out = [];
    let inside = false;
    let head = null;
    let fenceLen = 0;
    for (const raw of String(planText || '').split(/\r?\n/)) {
        const line = raw.trim();
        const f = /^`{3,}/.exec(line);
        if (f) {
            if (fenceLen === 0) fenceLen = f[0].length;
            else if (f[0].length >= fenceLen) fenceLen = 0;
            continue;
        }
        if (fenceLen) continue;
        if (HEADING.test(line)) { inside = /^##\s+Coverage\s*$/i.test(line); head = null; continue; }
        if (!inside) continue;
        if (!line.startsWith('|')) { head = null; continue; }
        const cells = cellsOf(line);
        if (!head) { head = cells.map((c) => c.toLowerCase()); continue; }
        if (cells.every((c) => /^:?-{2,}:?$/.test(c))) continue;
        const ided = head[0] === 'r';
        const [idCell, promise, taskCell] = ided ? cells : [null, cells[0], cells[1]];
        const idMatch = ided ? /^R\d+$/.exec(String(idCell || '').replace(/`/g, '').trim()) : null;
        const t = /^Task\s+(\d+)/i.exec(taskCell || '');
        const s = /^struck\b\s*(?:[—-]+\s*)?(.*)$/i.exec(taskCell || '');
        out.push({ id: idMatch ? idMatch[0] : null, promise: promise || '', task: t ? Number(t[1]) : null, struck: s ? s[1].trim() : null });
    }
    return out;
}

// A task body's first `**Covers:**` line outside a fence: its ids, whether it
// said `none`, and the why after `none`'s dash. null when there is no line.
function coversLine(taskBody) {
    let fenceLen = 0;
    for (const raw of String(taskBody || '').split(/\r?\n/)) {
        const line = raw.trim();
        const f = /^`{3,}/.exec(line);
        if (f) {
            if (fenceLen === 0) fenceLen = f[0].length;
            else if (f[0].length >= fenceLen) fenceLen = 0;
            continue;
        }
        if (fenceLen) continue;
        const m = COVERS.exec(line);
        if (!m) continue;
        const value = m[1].trim();
        if (/^none\b/i.test(value)) {
            const dash = /[—-]+\s*(.*)$/.exec(value.slice(4));
            return { ids: [], none: true, why: dash ? dash[1].trim() : '' };
        }
        const ids = [];
        for (const w of value.split(/[\s,，、]+/)) {
            const id = w.replace(/`/g, '').toUpperCase();
            if (/^R\d+$/.test(id) && !ids.includes(id)) ids.push(id);
        }
        return { ids, none: false, why: '' };
    }
    return null;
}

const coversOf = (taskBody) => {
    const c = coversLine(taskBody);
    return c ? c.ids : [];
};

// The id checks, only for a spec that numbers its promises: a spec id with
// no Coverage row, a row whose id the spec lacks, an id used twice, and a
// task with no `**Covers:**` line or one naming an id the spec lacks. A spec
// with no `R` bullet gets none of them, so every older plan lints as it did.
function reqFindings(reqs, planText, tasks) {
    if (!reqs.length) return [];
    const out = [];
    const ids = reqs.map((r) => r.id);
    for (const id of new Set(ids)) {
        const n = ids.filter((x) => x === id).length;
        if (n > 1) out.push('spec names ' + id + ' ' + n + ' times — an R id is numbered once per spec');
    }
    const rows = coverageOf(planText);
    const rowed = new Set(rows.map((r) => r.id).filter(Boolean));
    for (const r of reqs) {
        if (!rowed.has(r.id)) {
            out.push(r.id + ' (' + r.text.slice(0, 60) + '): no `## Coverage` row — `| ' + r.id + ' | <promise> | Task <n> |`, or `| ' + r.id + ' | <promise> | struck — <why> |`');
        }
    }
    for (const row of rows) {
        if (row.id && !ids.includes(row.id)) out.push('Coverage row ' + row.id + ' (' + row.promise.slice(0, 60) + '): the spec has no ' + row.id);
    }
    for (const t of tasks) {
        const c = coversLine(t.body);
        if (!c) {
            out.push('Task ' + t.n + ': no `**Covers:**` line — `**Covers:** R1, R3`, or `**Covers:** none — <why>`');
            continue;
        }
        if (c.none && !c.why) out.push('Task ' + t.n + ': `**Covers:** none` gives no why — `**Covers:** none — <why>`');
        if (!c.none && !c.ids.length) out.push('Task ' + t.n + ': `**Covers:**` names no R id — `**Covers:** R1, R3`, or `**Covers:** none — <why>`');
        for (const id of c.ids) {
            if (!ids.includes(id)) out.push('Task ' + t.n + ': `**Covers:**` names ' + id + ', which the spec lacks');
        }
    }
    return out;
}
```

5. Write the minimal implementation. In `lib/plantasks.js`, in `lint()`, replace the promise loop (lines 1031-1034):

In `lib/plantasks.js`, the loop that opens `for (const p of promises(designText))` becomes:

```js
    // A numbered promise is matched by its Coverage row's id, not by its first
    // eight words: rewording it keeps the id (pm-station design §1).
    const reqs = reqsOf(designText);
    const isReq = (p) => reqs.length > 0 && /^(~~)?R\d+\s/.test(p);
    for (const p of promises(designText)) {
        if (isReq(p)) continue;
        const key = keyOf(p);
        if (key && !plan.includes(key)) out.push('promise with no task: ' + p.slice(0, 80));
    }
    out.push(...reqFindings(reqs, planText, tasks));
```

6. Write the minimal implementation. In `lib/plantasks.js`, the `module.exports` line (line 1120) gains the four readers:

In `lib/plantasks.js`, `module.exports`:

```js
module.exports = { parsePlan, parseTasks, deletesOf, conflict, groups, ready, proseConflicts, surfaces, missingInterfaces, fences, lint, filedPaths, requireConflicts, readSize, workflowScript, isName, situationOf, flowsClaimed, flowRows, componentSpecs, reqsOf, coverageOf, coversLine, coversOf, EXEMPT, barePath, REVIEWER_MODEL, READ_CAP, FILE_CAP };
```

7. Write the skill text. In `skills/fankeel-design/SKILL.md`, step 6, directly after the paragraph that opens `**Number the sections whose bullets are promises**` and ends `a nested bullet detail of the one above it.`, add a blank line and:

In `skills/fankeel-design/SKILL.md`, step 6:

```md
**Give each promise an id.** A promise bullet opens with `R<n>` —
`- R1 推播失敗要重試三次` — numbered once per task in the order written and
unique in the spec; a struck one reads `- ~~R2 <text>~~ — <why>`. Keep the id
when rewording it: nothing detects a rename. `plan`'s `| R | promise | task |`
Coverage rows, each plan task's `**Covers:**` line, the `Fankeel-Req:` commit
trailer and verify's evidence rows carry the same id (`reqsOf`,
`lib/plantasks.js`).
```

8. Run it and watch it pass, then the two suites that hold the old lint:

```sh
node --test tests/plan-reqs.test.js
node --test tests/plantasks.test.js tests/ledger-lint.test.js tests/design-skill.test.js
```

Expected: `ℹ fail 0` on each run.

9. Commit (the parent commits): `feat: R ids in spec, Coverage and Covers lines`.

## Task 2: brief prints Covers, complete wants a range, the plan skill says so

`ledger.js brief` prints a task's ids under its title. `ledger.js complete` refuses a covering task that gives no `--range`. The plan skill describes the Coverage table, the `**Covers:**` line and both commands.

**Files:**
- Modify: `scripts/ledger.js:830-1021` — `coveredBy` before `writeBrief`; the `Covers:` line in `writeBrief`; the covers check in the `complete` verb
- Modify: `skills/fankeel-plan/SKILL.md` — the `**Covers:**` paragraph after `**Flows:**`; the R form of the Coverage table in step 1
- Read: `lib/plantasks.js` — `coversLine`, `coversOf`, `parsePlan`
- Test: `tests/plan-reqs.test.js`

**Interfaces:**
- Consumes: `coversLine`, `coversOf` from Task 1
- Produces: `ledger.js brief <n>` writes `Covers: R1, R3` (or `Covers: none`) on the line under `# Task <n> — <name>` when the task carries a `**Covers:**` line
- Produces: `ledger.js complete <n>` with no `--range`, on a task whose `coversOf` is non-empty, exits 1 printing `ledger: Task <n> covers R1, R3 — pass --range <base>..<head>`

**Covers:** R2, R3, R4, R5
**Components:** none
**Dispatch:** implementer, opus — the profile floor for this architectural task; the plan carries the code.

1. Write the failing test. Append to `tests/plan-reqs.test.js`:

In `tests/plan-reqs.test.js`, at the end of the file:

```js
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-plan-reqs-cfg-');
delete process.env.CLAUDE_PROJECT_DIR;

const SCRIPT = path.join(ROOT, 'scripts', 'ledger.js');

function project() {
  const dir = tmp('fankeel-plan-reqs-');
  fs.writeFileSync(path.join(dir, 'd.md'), SPEC);
  fs.writeFileSync(path.join(dir, 'p.md'), plan(task(1, 'R1, R3'), task(2, 'none — a rename'), task(3), COVERAGE));
  return dir;
}

const ledger = (dir, ...args) => {
  try {
    return { out: execFileSync(process.execPath, [SCRIPT, '--root', dir, '--plan', 'p.md', ...args], { cwd: dir, encoding: 'utf8' }), code: 0 };
  } catch (e) {
    return { out: String(e.stdout || ''), code: e.status };
  }
};
const briefOf = (dir, n) => fs.readFileSync(path.join(dir, '.fankeel', 'build', 'p', 'task-' + n + '-brief.md'), 'utf8').split(/\r?\n/);

test('brief prints the Covers ids under the title, none as none, and nothing for a task with no line', () => {
  const dir = project();
  for (const n of [1, 2, 3]) assert.equal(ledger(dir, 'brief', String(n)).code, 0);
  assert.deepEqual(briefOf(dir, 1).slice(0, 2), ['# Task 1 — t1', 'Covers: R1, R3']);
  assert.deepEqual(briefOf(dir, 2).slice(0, 2), ['# Task 2 — t2', 'Covers: none']);
  assert.deepEqual(briefOf(dir, 3).slice(0, 2), ['# Task 3 — t3', '']);
});

test('complete refuses a covering task with no --range, and takes it with one', () => {
  const dir = project();
  const bare = ledger(dir, 'complete', '1', 'landed');
  assert.equal(bare.code, 1);
  assert.equal(bare.out.trim(), 'ledger: Task 1 covers R1, R3 — pass --range <base>..<head>');
  const ranged = ledger(dir, '--range', 'aaaaaaa..bbbbbbb', 'complete', '1', 'landed');
  assert.equal(ranged.code, 0, ranged.out);
  assert.match(ranged.out, /Task 1 complete/);
});

test('complete keeps the range optional for a task covering none, or with no Covers line', () => {
  const dir = project();
  assert.equal(ledger(dir, 'complete', '2', 'landed').code, 0);
  assert.equal(ledger(dir, 'complete', '3', 'landed').code, 0);
});

test('the plan skill describes the R Coverage table, the Covers line and the range rule', () => {
  const text = flat('skills/fankeel-plan/SKILL.md');
  assert.match(text, /\| R \| promise \| task \|/);
  assert.match(text, /`\*\*Covers:\*\* none — <why>`/);
  assert.match(text, /ledger: Task <n> covers R… — pass --range <base>\.\.<head>/);
  assert.match(text, /`Covers: R1, R3`/);
});
```

2. Run it and watch it fail:

```sh
node --test tests/plan-reqs.test.js
```

Expected: the four new tests fail. Brief line 2 is `` rather than `Covers: R1, R3`, complete exits 0, and the skill text is missing.

3. Write the minimal implementation. In `scripts/ledger.js`, directly above the comment `// One task's brief file, written beside the ledger, and its path.` (line 830), add:

In `scripts/ledger.js`, before `function writeBrief`:

```js
// The R ids task n covers, off its `**Covers:**` line (pm-station design §1).
// No plan file — a bounded or spike route reaches build with none — or no
// such task covers nothing, and `complete` keeps its optional range.
function coveredBy(root, planOpt, n) {
    let text;
    try {
        text = fs.readFileSync(path.resolve(root, planOpt), 'utf8');
    } catch (e) {
        return [];
    }
    const task = plantasks.parsePlan(text).tasks.find((t) => t.n === n);
    return task ? plantasks.coversOf(task.body) : [];
}
```

4. Write the minimal implementation. In `scripts/ledger.js`, in `writeBrief`, after the `specs` try/catch and before `const out = [`, add:

In `scripts/ledger.js`, inside `writeBrief`:

```js
    // The ids this task covers, under its title, for `commit.js --req`. A task
    // with no `**Covers:**` line keeps every byte its brief had.
    const coversAt = plantasks.coversLine(task.body);
    const covers = coversAt ? ['Covers: ' + (coversAt.ids.length ? coversAt.ids.join(', ') : 'none')] : [];
```

Then in the same function, the first two entries of `out` become:

In `scripts/ledger.js`, the `out` array in `writeBrief`:

```js
    const out = [
        '# Task ' + n + ' — ' + task.name,
        ...covers,
        ...stale,
```

The rest of the array is unchanged.

5. Write the minimal implementation. In `scripts/ledger.js`, in the `complete` verb, directly after `requireRange(opts.range);` (line 1012) and before `const suffix = renderNote(`, add:

In `scripts/ledger.js`, the `complete` verb:

```js
        // A task covering an R id is a commit range the requirement thread
        // reads, so it needs one; ledgers written before this keep the optional
        // range (lib/ledger.js COMPLETE_RANGE). Before the render check, so a
        // covering task always gets this line.
        if (opts.range === undefined) {
            const ids = coveredBy(root, opts.plan, n);
            if (ids.length) fail('ledger: Task ' + n + ' covers ' + ids.join(', ') + ' — pass --range <base>..<head>');
        }
```

6. Write the skill text. In `skills/fankeel-plan/SKILL.md`, after the paragraph that opens `A task that draws or changes a screen also carries` and ends `a page in it or `new:<name>` (register it).`, add a blank line and:

In `skills/fankeel-plan/SKILL.md`, after the `**Flows:**` paragraph:

```md
Where the design numbers its promises `R<n>`, every task carries
`**Covers:** R1, R3` — the ids it serves — or `**Covers:** none — <why>`.
`ledger.js lint` lists a task with neither, a `none` with no why, and an id the
spec lacks. `ledger.js brief` prints `Covers: R1, R3` (or `Covers: none`)
under the brief's title, and `ledger.js complete <n>` on a task that covers an
id stops without `--range` with
`ledger: Task <n> covers R… — pass --range <base>..<head>`. A design with no
`R` bullet asks for none of this.
```

7. Write the skill text. In `skills/fankeel-plan/SKILL.md`, step 1 of `## Coverage, then lint, then a reviewer — before the gate`, after the paragraph ending `the design's own `Struck:` convention, kept where `lint` can read it.`, add a blank line and:

In `skills/fankeel-plan/SKILL.md`, Coverage step 1:

````md
   Where the design's promises carry `R<n>` ids (fankeel-design step 6), the
   table opens with the id and the row is matched by it, not by its opening
   words:

   ```markdown
   | R | promise | task |
   |---|---|---|
   | R1 | 推播失敗要重試三次 | Task 4 |
   | R2 | retry forever | struck — the user dropped it |
   ```

   `ledger.js lint` (`reqsOf` and `coverageOf`, `lib/plantasks.js`) lists a
   spec `R` with no row, a row whose `R` the spec lacks, and an id the spec
   uses twice.
````

8. Run it and watch it pass, then the brief and complete suites it touches:

```sh
node --test tests/plan-reqs.test.js
node --test tests/ledger-brief-task.test.js tests/ledger-lint.test.js tests/ledger-task-check.test.js tests/plan-skill-caps.test.js tests/plantasks-shared-files.test.js
```

Expected: `ℹ fail 0` on each run.

9. Commit (the parent commits): `feat: brief prints Covers ids, complete wants --range for a covering task`.

## Coverage

| R | promise | task |
|---|---|---|
| R1 | A design's promise bullet opens with its id, `R<n>` (`- R1 推播失敗要重試三次`), numbered once per task in the order written; skills/fankeel-design/SKILL.md says so. | Task 1 |
| R2 | The plan's `## Coverage` table becomes `\| R \| promise \| task \|`; `ledger.js lint` (scripts/ledger.js, its coverage check in lib/plantasks.js) refuses a spec `R` with no row and a row whose `R` the spec lacks. | Task 1 |
| R3 | Each plan task carries `**Covers:** R1, R3`, or `**Covers:** none — <why>`; `ledger.js lint` refuses a task with neither. | Task 1 |
| R4 | `ledger.js brief` prints the task's `Covers:` ids (the `commit.js --req` half is group B's) | Task 2 |
| R5 | `ledger.js complete` refuses a task that has a `Covers:` id and no `--range`; ledgers written before this keep the optional range (lib/ledger.js:35 stays as it reads old lines). | Task 2 |
