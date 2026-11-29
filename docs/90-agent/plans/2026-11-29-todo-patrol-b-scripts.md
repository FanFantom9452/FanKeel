---
status: design-intent
task: task-20261129T020731
date: 2026-11-29
---

# TODO 全表盤點 B scripts Implementation Plan

**Goal:** `node scripts/task.js stage <survey|plan|audit>` runs that stage's fixed commands itself and prints each one's first output line under `ran: <command>`, so group C can cut the rule lines that only told the session to run them.
**Architecture:** One table in scripts/task.js, `STAGE_RUNS`, maps a stage name to the commands it runs; `ranLines` spawns each with `execFileSync` from the project root and keeps the first non-blank output line; `cmdStage` prints those lines after its move line and before the opening rules. At plan, the commands depend on what is on disk: map.js always, and, once a plan newer than the task's `started` exists, `task.js intends` and `ledger.js lint` on it (on the index and its design when the plan is split).
**Tech Stack:** Node >= 22.13 (package.json `engines`), `node:child_process` `execFileSync`, `node:test`; no dependencies (package.json has none and this adds none).
**Spec:** [2026-11-29-todo-patrol-design.md](2026-11-29-todo-patrol-design.md)
**Planned at:** a6c1576db

## Global Constraints

- scripts/task.js is 2614 lines, over `READ_CAP` 1500 (lib/plantasks.js): every `Modify:` of it carries a line range.
- Indentation in scripts/task.js and tests/*.test.js is four spaces; `'use strict';` heads every file.
- Tests use `node:test` and `node:assert/strict`, scratch directories from `tests/tmp.js`, and `tests/gate-answered.js` `answerGate` before each `stage` call (a forward move needs `gateAnswered`, scripts/task.js:1214).
- The test command for this group is `node --test tests/stage-ran.test.js`; an implementer runs only that, never the full suite (`npm test` is `node --test --test-timeout=300000 ... "tests/*.test.js"`, package.json:11).
- Commit messages: `type: what changed` under 60 characters; one bullet per change, `- <what changed> — <module>` (lib/stages.js:219 `COMMIT`).
- The shape of a `ran:` line is fixed by the index's 共用介面: `ran: <command>` on its own line, the command's first output line under it, indented two spaces. The command is printed with `<plugin>` for the plugin root, as lib/render.js:42 `named` prints script paths in rules.
- survey.js is not run: its search terms are the session's judgement (docs/90-agent/judgements/2026-11-29-inject-verdicts.md:65, design §2 third bullet).
- No other file changes: lib/stages.js rule text is group C's; hooks are no group's here.

## Risks

- `stage audit` runs docs-check.js, whose docs tier can run tests and take long on a real repository — Task 1 — before writing, run `node scripts/docs-check.js` once in this repo and note the seconds; `RUN_TIMEOUT` is 120000 ms and a timeout prints `timed out after 120s — run it yourself` rather than hanging the move.
- Ten existing test files call `stage survey|plan|audit` (e.g. tests/task.test.js:977, tests/stage-prints-rules.test.js:35) and will now spawn map.js or docs-check.js in their scratch dirs — Task 1 — after the change, run `node --test tests/stage-prints-rules.test.js tests/task.test.js` once and confirm they still pass; the `ran:` lines go before `openingLines`, so `endsWith(GO)` assertions hold.
- `newestPlan` (lib/render.js:645) returns the newest non-design plan, which for a split plan is a group plan, not the index — Task 2 — `planFileFor` looks for an `*-index.md` in the same directory whose group table links that file, and the index test pins it.
- A stage entered by `start` (survey, usually) prints no `ran:` lines: only `cmdStage` runs them, because 54 test files call `start` and running map.js there would write into every one — Task 1 — the survey test enters with `stage survey` on purpose; the consequence for C's rule text is in the notes file.

## Task 1: `ran:` lines for survey, plan and audit

**Files:**
- Modify: `scripts/task.js:1155-1330` — `RUN_TIMEOUT`, `mapRun`, `STAGE_RUNS`, `firstLine`, `runFixed`, `ranLines` above `cmdStage`; one call in `cmdStage` after `effortHint`
- Read: `lib/render.js` — `PLUGIN_MARK` (:41), `newestPlan` (:645), already imported at scripts/task.js:46
- Read: `lib/docs.js` — `projectRootsFor`, `warnOnce`, as `handsLines` uses them (scripts/task.js:940)
- Read: `scripts/map.js` — first line `fankeel map — <path>` (:47), takes `--root`
- Read: `scripts/residue.js` — takes `--root` (:807), exits 1 on defects
- Read: `scripts/docs-check.js` — takes `--root` (:570), exits 1 on a finding
- Read: `tests/gate-answered.js` — `answerGate`
- Read: `tests/tmp.js` — scratch directories
- Test: `tests/stage-ran.test.js`

**Interfaces:**
- Consumes: none
- Produces: `STAGE_RUNS: { [stage: string]: (ctx: { root: string, id: string, data: object, projectRoot: string }) => Array<{ script: string, args: string[], shown: string }> }`; `runFixed(script: string, args: string[], cwd: string) → string` (the first non-blank output line); `ranLines(root: string, id: string, data: object) → string[]`; the printed lines `ran: node <plugin>/scripts/<script>[ <shown>]` then `  <first line>`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

**Components:** none

1. Write the failing test. Create `tests/stage-ran.test.js`:

In `tests/stage-ran.test.js`, the whole file:

```js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const tmp = require('./tmp.js');
const { answerGate } = require('./gate-answered.js');

// todo-patrol §2: `task.js stage <survey|plan|audit>` runs the commands those
// stages' rules only told the session to run, and prints each one's first
// output line under `ran: <command>` (index 共用介面, `ran:` lines).
const SCRIPT = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';

function run(dir, args) {
    answerGate(dir, args);
    const cfg = path.join(dir, 'cfg');
    try {
        return { out: execFileSync(process.execPath, [SCRIPT, ...args, '--root', dir, '--claude-dir', cfg],
            { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) }), code: 0 };
    } catch (e) {
        return { out: String(e.stdout || ''), code: e.status };
    }
}

test('stage survey runs map.js and prints its first line under ran:', () => {
    const dir = tmp('fankeel-stage-ran-survey-');
    run(dir, ['start', '--session', A, '--task', 'a fixture task', '--route', 'survey,build']);
    const { out, code } = run(dir, ['stage', 'survey', '--session', A]);
    assert.equal(code, 0, out);
    assert.match(out, /^ran: node <plugin>\/scripts\/map\.js\n  fankeel map — /m);
    assert.ok(fs.existsSync(path.join(dir, '.fankeel', 'map.md')), out);
});

test('stage audit runs docs-check.js then residue.js, one ran: line each', () => {
    const dir = tmp('fankeel-stage-ran-audit-');
    run(dir, ['start', '--session', A, '--task', 'a fixture task', '--route', 'audit,land']);
    const { out, code } = run(dir, ['stage', 'audit', '--session', A]);
    assert.equal(code, 0, out);
    const docsAt = out.indexOf('ran: node <plugin>/scripts/docs-check.js\n  ');
    const residueAt = out.indexOf('ran: node <plugin>/scripts/residue.js\n  ');
    assert.ok(docsAt !== -1 && residueAt > docsAt, out);
    assert.match(out, /^ran: node <plugin>\/scripts\/residue\.js\n  \S/m);
});

test('a stage with no fixed commands prints no ran: line', () => {
    const dir = tmp('fankeel-stage-ran-none-');
    run(dir, ['start', '--session', A, '--task', 'a fixture task', '--route', 'survey,build']);
    const { out, code } = run(dir, ['stage', 'build', '--session', A]);
    assert.equal(code, 0, out);
    assert.doesNotMatch(out, /^ran: /m);
});

test('stage plan with no plan written runs map.js alone', () => {
    const dir = tmp('fankeel-stage-ran-plan-');
    run(dir, ['start', '--session', A, '--task', 'a fixture task', '--route', 'plan,build']);
    const { out, code } = run(dir, ['stage', 'plan', '--session', A]);
    assert.equal(code, 0, out);
    assert.match(out, /^ran: node <plugin>\/scripts\/map\.js\n  fankeel map — /m);
    assert.doesNotMatch(out, /^ran: node <plugin>\/scripts\/(task|ledger)\.js/m);
});
```

2. Run it and watch it fail:

```sh
node --test tests/stage-ran.test.js
```

Expected: the survey, audit and plan tests fail on the `ran:` match; the build test passes.

3. Time docs-check once (Risks, first bullet), so the timeout is known to be enough here:

```sh
time node scripts/docs-check.js
```

4. Write the runner. In `scripts/task.js`, directly above `function cmdStage(root, opts) {` (line 1162), insert:

In `scripts/task.js`, above `cmdStage`, add:

```js
// todo-patrol §2 (docs/90-agent/plans/2026-11-29-todo-patrol-design.md): the
// commands a stage's rules only told the session to run are run here, on
// `task.js stage <name>`, and each prints `ran: <command>` with the first
// line it printed under it, so the rule keeps only how to use the result.
// survey.js is not here: its terms are the session's judgement
// (docs/90-agent/judgements/2026-11-29-inject-verdicts.md:65). `start` runs
// none of these: only a `stage` move does (the index's 共用介面, `ran:` lines).
const RUN_TIMEOUT = 120000;
const mapRun = (ctx) => ({ script: 'map.js', args: ['--root', ctx.projectRoot], shown: '' });
const STAGE_RUNS = {
    survey: (ctx) => [mapRun(ctx)],
    plan: (ctx) => [mapRun(ctx)],
    audit: (ctx) => [
        { script: 'docs-check.js', args: ['--root', ctx.projectRoot], shown: '' },
        { script: 'residue.js', args: ['--root', ctx.projectRoot], shown: '' },
    ],
};

function firstLine(text) {
    const line = String(text || '').split(/\r?\n/).find((l) => l.trim());
    return line ? line.trim() : null;
}

// The first non-blank line the command printed: stdout, else stderr. A
// non-zero exit is still a result to show — docs-check and residue exit 1 on
// a finding, ledger lint on a finding — so it is read, never thrown.
function runFixed(script, args, cwd) {
    let out = '';
    let err = '';
    try {
        out = execFileSync(process.execPath, [path.join(PLUGIN, 'scripts', script), ...args],
            { cwd, encoding: 'utf8', timeout: RUN_TIMEOUT, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
    } catch (e) {
        if (e.code === 'ETIMEDOUT' || e.signal === 'SIGTERM') return 'timed out after ' + (RUN_TIMEOUT / 1000) + 's — run it yourself';
        out = String(e.stdout || '');
        err = String(e.stderr || e.message || '');
    }
    return firstLine(out) || firstLine(err) || '(no output)';
}

function ranLines(root, id, data) {
    const runs = STAGE_RUNS[data && data.stage];
    if (!runs) return [];
    const projectRoot = docs.projectRootsFor(root, data.project ? [data.project] : [], docs.warnOnce)[0] || root;
    const lines = [];
    for (const r of runs({ root, id, data, projectRoot })) {
        lines.push('ran: node ' + PLUGIN_MARK + '/scripts/' + r.script + (r.shown ? ' ' + r.shown : ''));
        lines.push('  ' + runFixed(r.script, r.args, projectRoot));
    }
    return lines;
}

```

5. Call it from `cmdStage`. In `scripts/task.js`, in `cmdStage`, replace the line

```text
    line += NL + effortHint(data.class || classForRoute(route), name);
```

with:

In `scripts/task.js`, in `cmdStage` after the 收工清單 block:

```js
    line += NL + effortHint(data.class || classForRoute(route), name);
    // todo-patrol §2: the stage's fixed commands, run now, before its rules.
    const ran = ranLines(root, id, data);
    if (ran.length) line += NL + ran.join(NL);
```

6. Run it and watch it pass, then the two neighbours named in Risks:

```sh
node --test tests/stage-ran.test.js
node --test tests/stage-prints-rules.test.js tests/task.test.js
```

7. Commit:

```sh
git add scripts/task.js tests/stage-ran.test.js
git commit -m "feat: task.js stage runs map, docs-check, residue" -m "- survey and plan run map.js, audit docs-check and residue; ran: lines — scripts/task.js"
```

## Task 2: plan runs intends and lint once a plan is written

**Files:**
- Modify: `scripts/task.js:1155-1400` — `specOf`, `planFileFor` beside `STAGE_RUNS`; the `plan` entry of `STAGE_RUNS` gains the intends and lint runs (the range is Task 1's span plus the lines it added)
- Read: `lib/render.js` — `newestPlan(projectRoot, started)` (:645), returns the newest non-design plan or null
- Read: `lib/planindex.js` — `isIndex` (:145), `parseIndex(text).groups[].plan` (:107)
- Read: `scripts/ledger.js` — `lint` first line `fankeel ledger — lint: clean` or `… lint: <n> findings` (:1126, :1150, :1153); `fail` writes stdout (:49)
- Read: `tests/tmp.js` — scratch directories
- Test: `tests/stage-ran.test.js`

**Interfaces:**
- Consumes: `STAGE_RUNS`, `mapRun`, `ranLines`, `runFixed` from Task 1, exactly as its `Produces:` names them
- Produces: `specOf(file: string, text: string) → string | null` (the absolute design path the plan's `**Spec:**` line names); `planFileFor(projectRoot: string, started: string) → { lint: string, intends: string } | null`; at plan, after map.js, `ran: node <plugin>/scripts/task.js intends <rel> --session <id>` and `ran: node <plugin>/scripts/ledger.js --plan <rel> lint`, each with its first line under it

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

**Components:** none

1. Write the failing tests. Append to `tests/stage-ran.test.js`:

In `tests/stage-ran.test.js`, at the end of the file, add:

```js
// A plan newer than the task's `started`, written with a future mtime so the
// order newestPlan (lib/render.js) sorts by is the order written here.
function writeAt(file, text, secondsAhead) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
    const t = new Date(Date.now() + secondsAhead * 1000);
    fs.utimesSync(file, t, t);
}

test('stage plan with a plan written runs intends and lint on it, after map.js', () => {
    const dir = tmp('fankeel-stage-ran-plan-file-');
    run(dir, ['start', '--session', A, '--task', 'a fixture task', '--route', 'plan,build']);
    const plans = path.join(dir, 'docs', 'plans');
    writeAt(path.join(plans, '2026-11-29-x-design.md'), '# X — design\n\n## 1. One\n\n- a promise about x\n', 1);
    writeAt(path.join(plans, '2026-11-29-x.md'), '# X Implementation Plan\n\n**Spec:** 2026-11-29-x-design.md\n\n## Task 1: one\n\n**Files:**\n- Modify: `lib/x.js` — x\n', 2);
    const { out, code } = run(dir, ['stage', 'plan', '--session', A]);
    assert.equal(code, 0, out);
    assert.match(out, new RegExp('^ran: node <plugin>/scripts/task\\.js intends docs/plans/2026-11-29-x\\.md --session ' + A + '\\n  fankeel — intends: 1 path', 'm'));
    assert.match(out, /^ran: node <plugin>\/scripts\/ledger\.js --plan docs\/plans\/2026-11-29-x\.md lint\n  fankeel ledger — lint: (clean|\d+ findings)/m);
    assert.ok(out.indexOf('ran: node <plugin>/scripts/map.js') < out.indexOf('ran: node <plugin>/scripts/task.js intends'), out);
});

test('stage plan on a split plan lints the index and records intends from its design', () => {
    const dir = tmp('fankeel-stage-ran-index-');
    run(dir, ['start', '--session', A, '--task', 'a fixture task', '--route', 'plan,build']);
    const plans = path.join(dir, 'docs', 'plans');
    writeAt(path.join(plans, '2026-11-29-y-design.md'), '# Y — design\n\n## 1. One\n\n- a promise about y\n', 1);
    writeAt(path.join(plans, '2026-11-29-y-index.md'), [
        '# Y Implementation Plan — index',
        '',
        '**Spec:** [2026-11-29-y-design.md](2026-11-29-y-design.md)',
        '',
        '| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |',
        '|---|---|---|---|---|---|---|',
        '| A one | [2026-11-29-y-a-one.md](2026-11-29-y-a-one.md) | §1 | `lib/y.js` | 10 | none | none |',
        '',
    ].join('\n'), 2);
    writeAt(path.join(plans, '2026-11-29-y-a-one.md'), '# Y one\n\n**Spec:** 2026-11-29-y-design.md\n\n## Task 1: one\n\n**Files:**\n- Modify: `lib/y.js` — y\n', 3);
    const { out, code } = run(dir, ['stage', 'plan', '--session', A]);
    assert.equal(code, 0, out);
    assert.match(out, new RegExp('^ran: node <plugin>/scripts/task\\.js intends docs/plans/2026-11-29-y-design\\.md --session ' + A + '$', 'm'));
    assert.match(out, /^ran: node <plugin>\/scripts\/ledger\.js --plan docs\/plans\/2026-11-29-y-index\.md lint$/m);
});
```

2. Run it and watch the two new tests fail:

```sh
node --test tests/stage-ran.test.js
```

3. Write the plan resolution. In `scripts/task.js`, directly above `const RUN_TIMEOUT = 120000;`, insert:

In `scripts/task.js`, above `RUN_TIMEOUT`, add:

```js
// The design a plan's `**Spec:**` line names — a bare path or a markdown
// link, relative to the plan's own directory, as ledger.js lint reads it.
function specOf(file, text) {
    const m = /^\*\*Spec:\*\*\s*(?:\[[^\]]*\]\(([^)\s]+)\)|`?([^\s`]+)`?)/m.exec(String(text || ''));
    const rel = m ? (m[1] || m[2]) : null;
    return rel ? path.resolve(path.dirname(file), rel) : null;
}

// What plan's intends and lint run on, or null before any plan is written.
// A split plan is linted as its index and records intends from the design
// (skills/fankeel-plan/SKILL.md, `task.js intends` once, on the design);
// newestPlan returns its newest group plan, so the index is the one in the
// same directory whose group table links that file.
function planFileFor(projectRoot, started) {
    const { isIndex, parseIndex } = require('../lib/planindex.js');
    const plan = newestPlan(projectRoot, started);
    if (!plan || plan.endsWith('-design.md')) return null;
    const read = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch (e) { return null; } };
    const text = read(plan);
    if (text !== null && isIndex(text)) return { lint: plan, intends: specOf(plan, text) || plan };
    const dir = path.dirname(plan);
    let names = [];
    try { names = fs.readdirSync(dir).filter((n) => n.endsWith('-index.md')); } catch (e) { /* no directory, no index */ }
    for (const n of names) {
        const file = path.join(dir, n);
        const t = read(file);
        if (t === null || !isIndex(t)) continue;
        if (parseIndex(t).groups.some((g) => g.plan && path.resolve(dir, g.plan) === path.resolve(plan))) {
            return { lint: file, intends: specOf(file, t) || file };
        }
    }
    return { lint: plan, intends: plan };
}

```

4. Extend the plan entry. In `scripts/task.js`, in `STAGE_RUNS`, replace

```text
    plan: (ctx) => [mapRun(ctx)],
```

with:

In `scripts/task.js`, the `plan` entry of `STAGE_RUNS`:

```js
    // map.js on entry; intends and lint once a plan is on disk, so running
    // `stage plan` again before the gate records intends and lints it.
    plan: (ctx) => {
        const runs = [mapRun(ctx)];
        const f = planFileFor(ctx.projectRoot, ctx.data.started);
        if (!f) return runs;
        const rel = (p) => posix(path.relative(ctx.projectRoot, p));
        runs.push({ script: 'task.js', args: ['intends', f.intends, '--session', ctx.id, '--root', ctx.root], shown: 'intends ' + rel(f.intends) + ' --session ' + ctx.id });
        runs.push({ script: 'ledger.js', args: ['--plan', rel(f.lint), 'lint', '--root', ctx.projectRoot, '--session', ctx.id], shown: '--plan ' + rel(f.lint) + ' lint' });
        return runs;
    },
```

5. Run it and watch it pass:

```sh
node --test tests/stage-ran.test.js
```

6. Commit:

```sh
git add scripts/task.js tests/stage-ran.test.js
git commit -m "feat: task.js stage plan runs intends and lint" -m "- plan runs intends and lint on the newest plan, the index when split — scripts/task.js"
```

## Coverage

| promise | task |
|---|---|
| Some rules only tell the session to run a fixed command. A script should run these on `task.js stage` entry, or in a hook: | Task 1 (survey map.js, audit docs-check and residue), Task 2 (plan intends and lint) |
| survey: `survey.js`, `map.js` | Task 1 runs map.js; survey.js struck — its terms are the session's judgement (inject-verdicts.md:65, the third bullet below) |
| plan: `intends`, `ledger.js lint` | Task 2 |
| audit: `docs-check`, `residue` | Task 1 |
| the fixed SendMessage sentences | struck — they are controller rules in lib/stages.js `controlRules` fired by events, not by a stage move; no file this group owns runs them (notes file) |
| After the move, the rule keeps only how to use the result. Order and boundaries: docs/90-agent/judgements/2026-11-29-inject-cut-or-segment.md:65. | Task 1 and Task 2 print the `ran:` lines the rule's remaining text reads; the rule text itself is group C's |
| A step that needs judgement stays as rule text (inject-verdicts.md:65). An example is choosing which `--files` terms to pass. | Task 1 — survey.js and its terms are left out of `STAGE_RUNS` |
