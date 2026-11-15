---
status: design-intent
last_verified: 2026-11-16
---

# 交棒題的刪檔清單 Implementation Plan

**Goal:** the handover gate's option one shows every `Delete:` path in the plan — past the 100-character description cap when it must, on the session's own gate, a stage agent's, and the stage agent's own Write of it — hooks/gate.js refuses the gate while one is missing, hooks/resume.js stores the same list as `preanswer.deletes`, and a pause the gate takes for an away user is written down as a `by: 'gate'` stuck.
**Architecture:** one reader, `handoverDeletes(root, data)` in `lib/stages.js`, finds the plan text from the handover stage's report and returns `deletesOf` over it (group A). `lib/stagegate.js` `roomyFor(root, mine)` turns it into the one option-one label `formatProblems` (`lib/handoff.js`) lets past `MAX_DESCRIPTION`; `stageGate` and `hooks/gate-write.js` hand it to `readGate` and `hooks/gate.js` hands it to its own `formatProblems` call, so the exemption lives in the one check both paths run. `hooks/gate.js` checks option one's description against the list and `hooks/resume.js` passes it to `registry.handover`'s fifth parameter (group B); the pause stuck is one `registry.addStuck` call (group B) in `emit`.
**Tech Stack:** Node >=22.13, CommonJS, `node:test`, no dependencies.
**Spec:** [2026-11-16-away-stuck-design.md](2026-11-16-away-stuck-design.md) — §2 (all bullets), §5 third bullet, and the `tests/gate-handover.test.js` line of 完成條件.
**Planned at:** f0d5061e9

Index: [2026-11-16-away-stuck-index.md](2026-11-16-away-stuck-index.md), group D. Waits for A (`deletesOf`, `Delete:` 項目) and B (`registry.handover` 第五參數, `preanswer.deletes`, `registry.addStuck`); every name taken from them is called as `## 共用介面` shapes it. Produces the 共用介面 row `交棒題 option one 的說明長度` (Task 1, used on the session's own gate from Task 2).

## Global Constraints

- Node `>=22.13` (`package.json` `engines.node`); no dependency may be added — `package.json` has no `dependencies` and CONTRIBUTING.md's Maintenance bar forbids a new one.
- `lib/` never requires `scripts/` or `hooks/` — only the other direction (CONTRIBUTING.md, Core logic row). `handoverDeletes` lives in `lib/stages.js` and `roomyFor` in `lib/stagegate.js` so both hooks can import them. `lib/stages.js` requires `lib/handoff.js` only lazily (inside a function, as `:686` already does); `lib/handoff.js` never requires `lib/stages.js`.
- Every hook exits `0` on every path, including its own errors (CONTRIBUTING.md, Hooks row): each new call in `hooks/gate.js`, `hooks/resume.js` and `hooks/gate-write.js` sits in its own `try`, and a failure there lets the question out as before. `roomyFor` failing in `stageGate` leaves the cap standing.
- Every exported name needs an importer, and a new file has to be staged before `tests/source.test.js` sees it (CONTRIBUTING.md, Tests row). `handoverDeletes` is imported by `lib/stagegate.js` and `hooks/resume.js`; `roomyFor` by `hooks/gate.js` and `hooks/gate-write.js` (Task 2). No new file.
- Tests run with `node --test` (`package.json` `scripts.test`); an implementer runs only `node --test tests/gate-handover.test.js`.
- `'use strict'` at the top of every file, 4-space indentation.
- `MAX_DESCRIPTION` is 100 characters, a CJK character counting one (`lib/handoff.js:273`); `formatProblems` refuses an option description past it (`lib/handoff.js:357-363`). It is reached three ways: directly from `hooks/gate.js:565` (uncontrolled stage); through `gateProblems` (`lib/handoff.js:632`) ← `readGate` ← `lib/stagegate.js` `stageGate` (`stage.agents` names the stage; also `scripts/await.js:238` and `scripts/gate-check.js`); and through `readGate` called directly by `hooks/gate-write.js:72` with its own `{ pause, floor, ids, patrol }`, when a stage agent's Write lands its handoff file.
- `lib/flows.js` `gateKeys` (`:128-129`) reads the keys of the first `{ pause: ... }` object literal in `stageGate`'s source into the gate flow drawn in `tests/fixtures/flows/hooks.mmd`, which is group F's. `roomy` is therefore set on the rules object after that literal, never inside it.
- `tests/stages-preanswer.test.js:23-25` asserts the handover rule opens `This gate is the handover` and carries the four labels in order; `tests/away-sim.test.js:108-109` asserts it says `a question it cannot take is refused rather than left waiting`. The new HANDOVER_ASK keeps all three; neither file is this group's to change.

## Risks

- **Where the plan text is.** §2 says gate.js reads the task's `plan.md` report, but `Delete:` lines live in the plan under `docs/90-agent/plans/`. Settled here: `handoverDeletes` reads the handover stage's report (`handoffPath(root, data, handoverLabels(route).stage)`, i.e. `plan.md`; `design.md` when there is none), takes the first `*.md` token on its first non-empty line — the report's `<plan path> — <n> tasks` line, as `.fankeel/build/task-20261115T015517/plan.md` and `task-20261115T061851/plan.md` both open — and resolves it against the session's checkout (`baseFor`, `lib/handoff.js:39`). When that plan is an index (`isIndex`, `lib/planindex.js:92`), every `plan` of `parseIndex(text).groups` (`lib/planindex.js:58-88`) is read too, relative to the index's own directory. `deletesOf` runs over the report, the plan and every group plan; the union keeps first-occurrence order. An unreadable file adds nothing, so a missing report is `[]`, not a throw — Task 1; its first test pins the index case and the second the plain plan, no report, and the design.md fallback.
- **The description cap, on all three paths.** A list of more than a handful of paths does not fit option one's 100-character description. The exemption is one test inside `formatProblems` — `rules.roomy` names the option-one label that may pass the cap — so the stage agent's path (`stageGate` → `readGate` → `gateProblems`), the stage agent's own Write (`hooks/gate-write.js:72` → `readGate`, which builds its rules itself and would otherwise tell an agent writing a long Delete list to shorten it) and the session's own path (`hooks/gate.js` main) cannot drift apart; the first draft's gate.js-only filter over `formatProblems`' output is not written. `roomyFor` returns the handover label only at the handover stage and only when `handoverDeletes` is non-empty, so with no `Delete:` path the cap stands, and option two or any other gate is never exempt — Task 1 pins `formatProblems` and `stageGate` directly; Task 2 pins the hook's own path and gate-write's.
- **The flow fixture.** Adding `roomy` inside `stageGate`'s `{ pause: ... }` literal would add a key to the drawn flow and break `tests/fixtures/flows/hooks.mmd`, which group F owns — Task 1 sets `rules.roomy` on its own line after the literal; its implementer checks `lib/flows.js:128` still matches the unchanged literal.
- **Group A's and B's names.** `deletesOf` (A), `registry.handover`'s fifth parameter and `registry.addStuck` (B) do not exist at `f0d5061e9` (`lib/registry.js:918` takes four). Task 1 first checks `lib/plantasks.js` exports `deletesOf`; Task 2 checks `lib/registry.js` exports `addStuck` and that `handover` stores `data.preanswer.deletes`. If not, that group has not landed and the task waits.
- **Which pause writes a stuck.** §5 names the pause a second Back to ends in. The hook cannot tell that pause from a stored pause pre-answer except by `preanswered[stage].backs`, so Task 2 writes a stuck for every pause label a pre-answer takes while `awayInForce`: `<stage> 第二次退回，照規定暫停` when `backs >= 1`, `<stage> 照預答暫停` otherwise. Both stop an away run, and §6's stop hook would otherwise nudge it — Task 2; its test pins both the away case and the not-away case writing nothing.
- **A path counted as listed by accident.** A plain `includes` lets `src` list `src/old.js`. `listedIn` needs the path whole, bounded by start/end, whitespace, quotes, backticks or CJK/ASCII list punctuation — Task 2; its cap test asserts `刪 src` does not list `src/old-00.js`.

## Task 1: 交棒題 option one 的刪檔清單不受說明長度上限

**Files:**
- Modify: `lib/stages.js:655-858` — HANDOVER_ASK gains the Delete sentence; new `handoverDeletes(root, data)`, exported
- Modify: `lib/stagegate.js` — new `roomyFor(root, mine)`, exported; `stageGate` sets `rules.roomy`
- Modify: `lib/handoff.js:316-636` — `formatProblems` takes a fourth `rules` and skips the cap for option one when its label is `rules.roomy`; `gateProblems` passes its `rules` on
- Test: `tests/gate-handover.test.js`
- Read: `lib/plantasks.js` — `deletesOf(planText) → string[]` (group A)
- Read: `lib/planindex.js` — `isIndex`, `parseIndex(text).groups[].plan`
- Read: `lib/flows.js` — `gateKeys`' literal match (`:128-129`)
- Read: `tests/stages-preanswer.test.js` — the handover rule's existing assertions
- Read: `tests/away-sim.test.js` — the handover rule phrase it asserts

**Interfaces:**
- Consumes: `deletesOf(planText: string) → string[]` from `lib/plantasks.js` (group A); `isIndex(text) → boolean`, `parseIndex(text) → { groups: Array<{ group, plan, owns, est }>, shared }` from `lib/planindex.js`; `handoffPath(root, data, stage)`, `baseFor(root, data)`, `readGate(file, next, route, rules)` from `lib/handoff.js`.
- Produces: `handoverDeletes(root: string, data: object) → string[]` exported from `lib/stages.js`; `roomyFor(root: string, mine: object) → string | null` exported from `lib/stagegate.js` (the handover label at the handover stage when the plan has a `Delete:` path, else `null`); `formatProblems(gate, next, route, rules?: { roomy?: string | null })` in `lib/handoff.js`, option one of question one exempt from `MAX_DESCRIPTION` when its label equals `rules.roomy` — the 共用介面 row `交棒題 option one 的說明長度`. In `tests/gate-handover.test.js`, for Task 2: `TASK_DIR`, `ROUTE`, `HAND_LABELS`, `handGate(desc)`, `entry(root)`, `today()`, `writeReport(root, stage, first, gate)`, `planTree(root, first, gate, files)`, `taskOf(n, lines)`, `deletePlan(paths)`, `TWELVE`, `planSeed()`, `resumeAnswer(root, questions, label)`, `INDEX_FILES`.

**Dispatch:** implementer, opus

1. Check group A has landed: `lib/plantasks.js` exports `deletesOf`. If not, stop and say so.

2. Write the failing tests. In `tests/gate-handover.test.js`, append after the last test:

```js
// docs/90-agent/plans/2026-11-16-away-stuck-design.md §2: the handover
// gate's option one lists the plan's Delete: paths; the list is what
// hooks/resume.js stores as preanswer.deletes, and option one may pass the
// description cap to carry it.
const { handoverDeletes, preanswerRule } = require('../lib/stages.js');
const { stageGate } = require('../lib/stagegate.js');
const { formatProblems } = require('../lib/handoff.js');
const RESUME = path.join(__dirname, '..', 'hooks', 'resume.js');
const TASK_DIR = ['.fankeel', 'build', 'task-20260919T093012'];
const ROUTE = ['plan', 'build', 'verify', 'land'];
const HAND_LABELS = ['Go to Build — 交棒，之後全部走 Recommended (Recommended)', 'Go to Build — 每站照問', 'Stay in Plan', '暫停 Plan'];
const handGate = (desc) => [{ question: 'Plan -> Build | fankeel : t，交棒嗎？', header: 'Plan→Build', multiSelect: false,
    options: HAND_LABELS.map((label, i) => ({ label, description: i === 0 ? desc : 'd' })) }];
const entry = (root) => JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), 'utf8'));
const today = () => new Date().toISOString().slice(0, 10);

// The stage's report at its handoff path: `first` on its first line, then a
// json gate block holding `gate`. The profile leaves every stage uncontrolled.
function writeReport(root, stage, first, gate) {
    const file = path.join(root, ...TASK_DIR, stage + '.md');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, first + '\n\n' + TICKS + 'json gate\n' + JSON.stringify({ plain: PLAIN, questions: gate, next: 'n' }) + '\n' + TICKS + '\n');
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'survey' }));
    return file;
}
// `files` maps repo-relative paths to their text; the plan report names `first`.
function planTree(root, first, gate, files) {
    for (const [rel, text] of Object.entries(files || {})) {
        fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
        fs.writeFileSync(path.join(root, rel), text);
    }
    return writeReport(root, 'plan', first, gate);
}
const taskOf = (n, lines) => ['## Task ' + n + ': t' + n, '', '**Files:**', ...lines, '', '**Dispatch:** implementer, sonnet — x.', ''].join('\n');
const deletePlan = (paths) => '# P\n\n' + taskOf(1, ['- Modify: `src/a.js` — a', ...paths.map((p) => '- Delete: `' + p + '` — gone')]);
const TWELVE = Array.from({ length: 12 }, (_, i) => 'src/old-' + String(i).padStart(2, '0') + '.js');
const INDEX_FILES = {
    'docs/plans/x-index.md': ['# I', '',
        '| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |',
        '|---|---|---|---|---|---|---|',
        '| A a | [x-a.md](x-a.md) | §1 | `src/a.js` | 10 | none | none |',
        '| B b | [x-b.md](x-b.md) | §2 | `src/b.js` | 10 | none | A |', ''].join('\n'),
    'docs/plans/x-a.md': '# A\n\n' + taskOf(1, ['- Modify: `src/a.js` — a', '- Delete: `src/old.js` — gone']),
    'docs/plans/x-b.md': '# B\n\n' + taskOf(1, ['- Modify: `src/b.js` — b', '- Delete: `src/old.js` — again', '- Delete: `lib\\gone.js` — gone']),
};
const planSeed = () => seed({ stage: 'plan', route: ROUTE, handoverAt: undefined, preanswer: undefined });
function resumeAnswer(root, questions, label) {
    execFileSync(process.execPath, [RESUME], {
        input: JSON.stringify({ session_id: SID, cwd: root, hook_event_name: 'PostToolUse', tool_name: 'AskUserQuestion',
            tool_input: { questions }, tool_response: { answers: { [questions[0].question]: label } } }),
        encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
    });
}

test('handoverDeletes reads the plan the report names, and every group plan an index links', () => {
    const root = planSeed();
    planTree(root, 'docs/plans/x-index.md — 2 tasks', handGate('a'), INDEX_FILES);
    assert.deepEqual(handoverDeletes(root, entry(root)), ['src/old.js', 'lib/gone.js']);
});

test('handoverDeletes: no report is [], a plain plan is read, and design.md stands in for a missing plan.md', () => {
    const root = planSeed();
    assert.deepEqual(handoverDeletes(root, entry(root)), []);
    planTree(root, '`docs/plans/x.md` — 1 tasks', handGate('a'), { 'docs/plans/x.md': deletePlan(['src/old.js']) });
    assert.deepEqual(handoverDeletes(root, entry(root)), ['src/old.js']);
    fs.renameSync(path.join(root, ...TASK_DIR, 'plan.md'), path.join(root, ...TASK_DIR, 'design.md'));
    assert.deepEqual(handoverDeletes(root, entry(root)), ['src/old.js']);
});

test('formatProblems: rules.roomy lifts the cap on option one whose label it names, and nothing else', () => {
    const long = '交棒；刪 ' + TWELVE.join('、');
    assert.ok(Array.from(long).length > 100);
    const at = (questions, rules) => formatProblems({ questions }, 'build', ROUTE, rules).map((p) => p.at);
    assert.deepEqual(at(handGate(long)), ['questions[0].options[0].description']);
    assert.deepEqual(at(handGate(long), { roomy: HAND_LABELS[0] }), []);
    assert.deepEqual(at(handGate(long), { roomy: HAND_LABELS[1] }), ['questions[0].options[0].description']);
    assert.deepEqual(at(handGate(long), { roomy: null }), ['questions[0].options[0].description']);
    const second = handGate('d');
    second[0].options[1].description = long;
    assert.deepEqual(at(second, { roomy: HAND_LABELS[0] }), ['questions[0].options[1].description']);
});

test('stageGate: a stage agent\'s handover gate carries a list past the cap when the plan has Delete: paths, not otherwise', () => {
    const long = handGate('交棒；刪 ' + TWELVE.join('、'));
    const capped = (root, file) => {
        const g = stageGate(root, entry(root), file).gate;
        return Boolean(g && g.invalid && g.problems.some((p) => p.at === 'questions[0].options[0].description'));
    };
    const root = planSeed();
    const file = planTree(root, 'docs/plans/x.md — 1 tasks', long, { 'docs/plans/x.md': deletePlan(TWELVE) });
    assert.equal(capped(root, file), false);
    const none = planSeed();
    const bare = planTree(none, 'docs/plans/y.md — 1 tasks', long, { 'docs/plans/y.md': deletePlan([]) });
    assert.equal(capped(none, bare), true);
});

test('the handover rule tells plan to list every Delete: path on option one', () => {
    const rule = preanswerRule({ stage: 'plan', route: ROUTE });
    assert.match(rule, /^This gate is the handover/);
    assert.match(rule, /Option one's description lists every `Delete:` path in the plan/);
    assert.ok(rule.includes('不刪任何檔'));
    assert.match(rule, /a question it cannot take is refused rather than left waiting/);
});
```

3. Run them and watch them fail:

```sh
node --test tests/gate-handover.test.js
```

Expected: the five new tests fail (`handoverDeletes is not a function`; the roomy cases still report the cap; the rule lacks the Delete sentence); the four existing tests pass.

4. In `lib/stages.js`, replace the `HANDOVER_ASK` line (`:672`) with:

```js
const HANDOVER_ASK = 'This gate is the handover. Its options, in this order: `{{HANDOVER}}`, `{{EACH}}`, `{{STAY}}`, `{{PAUSE}}`. Option one hands the wheel over: every later gate and in-stage question takes its (Recommended) option, a question it cannot take is refused rather than left waiting, and push, deletions option one does not list, merge, launches, rule edits and edits to a file a neighbour claims are queued for the 收工清單. Option one\'s description lists every `Delete:` path in the plan — the deletions the user approves with it, which then run unqueued; it may run past the 100-character cap to do so — or says 不刪任何檔 when the plan has none; hooks/gate.js refuses the gate while a `Delete:` path is missing from it. No other question about it.';
```

5. In `lib/stages.js`, directly after `preanswerRule` (after its closing brace, before `function initRules`), add:

```js
// docs/90-agent/plans/2026-11-16-away-stuck-design.md §2: the plan's
// `Delete:` paths the handover gate's option one has to list — the same
// list hooks/resume.js stores as preanswer.deletes. The report at the
// handover stage's handoff path (plan.md; design.md when there is none)
// names the plan on its first line, `<plan path> — <n> tasks`; a plan that
// is an index (lib/planindex.js isIndex) brings in every group plan its
// table links, relative to the index's own directory. Paths resolve against
// the session's checkout (lib/handoff.js baseFor). A file that cannot be
// read adds nothing, so the answer is [] rather than a throw.
const PLAN_NAMED = /([^\s`'"()<>[\]]+\.md)\b/;
function planNamedIn(report) {
    const first = String(report || '').split(/\r?\n/).find((l) => l.trim()) || '';
    const m = PLAN_NAMED.exec(first.replace(/^#+\s*/, ''));
    return m ? m[1] : null;
}
function handoverDeletes(root, data) {
    const fs = require('node:fs');
    const path = require('node:path');
    const { handoffPath, baseFor } = require('./handoff.js');
    const { deletesOf } = require('./plantasks.js');
    const { isIndex, parseIndex } = require('./planindex.js');
    const read = (file) => { try { return fs.readFileSync(file, 'utf8'); } catch (e) { return null; } };
    const stage = handoverLabels(data && data.route).stage;
    const reports = [handoffPath(root, data, stage)].concat(stage === 'design' ? [] : [handoffPath(root, data, 'design')]);
    let report = null;
    for (const file of reports) {
        if (report === null && file) report = read(file);
    }
    if (report === null) return [];
    const texts = [report];
    const named = planNamedIn(report);
    const base = baseFor(root, data) || root;
    if (named && base) {
        const plan = path.resolve(base, named);
        const text = read(plan);
        if (text !== null) {
            texts.push(text);
            if (isIndex(text)) {
                for (const g of parseIndex(text).groups) {
                    const t = g.plan ? read(path.resolve(path.dirname(plan), g.plan)) : null;
                    if (t !== null) texts.push(t);
                }
            }
        }
    }
    return [...new Set(texts.flatMap((t) => deletesOf(t)))];
}
```

6. In `lib/stages.js`'s `module.exports` (`:858`), add `handoverDeletes` after `handoverLabels`:

```js
module.exports = { gateReportRule, preanswerRule, handoverLabels, handoverDeletes, awayRule,PREANSWER_RECOMMENDED,LIST_RULE, ALWAYS, ALWAYS_WHEN, PLUGIN_PATH, holds, INIT, INIT_TEMPLATE, initRules, STAGES, NAMES, TOKENS, SCRIPT_TOKENS, RENDER_TOKENS, FULL_ROUTE, CLASSES, byName, nextStage, normaliseRoute, positionIn, routeForClass, classForRoute, rulesFor, templateFor, controlFor, controlling, linked, agentsFor };
```

7. In `lib/handoff.js`, change the `formatProblems` signature line (`:318`) to:

```js
function formatProblems(gate, next, route, rules) {
```

8. In `lib/handoff.js` `formatProblems`, replace the description loop (`:357-364`, from `for (const [i, x] of gate.questions.entries()) {` to its closing brace) with:

```js
    // design 2026-11-16 §2 (index 共用介面「交棒題 option one 的說明長度」):
    // the handover gate's option one carries the plan's whole Delete: list,
    // so the label a caller names in `rules.roomy` (lib/stagegate.js
    // roomyFor) lets that one description past the cap. Every other option,
    // and option one under any other label, keeps it.
    const roomy = rules && typeof rules.roomy === 'string' && rules.roomy ? rules.roomy : null;
    for (const [i, x] of gate.questions.entries()) {
        for (const [j, o] of (Array.isArray(x && x.options) ? x.options : []).entries()) {
            if (roomy && i === 0 && j === 0 && String((o && o.label) || '') === roomy) continue;
            const n = Array.from(String((o && o.description) || '')).length;
            if (n > MAX_DESCRIPTION) {
                out.push({ at: 'questions[' + i + '].options[' + j + '].description', detail: 'option ' + (j + 1) + ' description is ' + n + ' characters, ' + MAX_DESCRIPTION + ' is the cap (a CJK character counts one): say the consequence first and move lists and background into the report' });
            }
        }
    }
```

9. In `lib/handoff.js` `gateProblems`, replace the line (`:632`)

```text
        for (const p of formatProblems(gate, next, route)) add(p);
```

with, in `lib/handoff.js`:

```js
        for (const p of formatProblems(gate, next, route, rules)) add(p);
```

10. In `lib/stagegate.js`, replace the stages import (`:7`) with:

```js
const { nextStage, normaliseRoute, FULL_ROUTE, handoverLabels, handoverDeletes } = require('./stages.js');
```

11. In `lib/stagegate.js`, replace `function stageGate` (`:11-16`, to its closing brace) with:

```js
// design 2026-11-16 §2 (index 共用介面「交棒題 option one 的說明長度」): the
// option-one label formatProblems lets past MAX_DESCRIPTION — the handover
// label, at the handover stage, when the plan has a Delete: path
// (lib/stages.js handoverDeletes) — or null, and the cap stands.
function roomyFor(root, mine) {
    const labels = handoverLabels(mine && mine.route);
    if (!mine || mine.stage !== labels.stage) return null;
    return handoverDeletes(root, mine).length ? labels.handover : null;
}

function stageGate(root, mine, file) {
    const todo = require('./plain.js').todoIds(root);
    const rules = { pause: true, plain: true, floor: mine.floor, ids: todo.ids, patrol: patrolEntries(root, mine) };
    // Set apart from the literal above: lib/flows.js gateKeys draws that
    // literal's keys into the gate flow (tests/fixtures/flows/hooks.mmd).
    try { rules.roomy = roomyFor(root, mine); } catch (e) { /* housekeeping: the cap stands */ }
    const gate = readGate(file, nextStage(mine.stage, mine.route), normaliseRoute(mine.route) || FULL_ROUTE, rules);
    return { gate, warning: todo.warning || null };
}
```

12. In `lib/stagegate.js`'s `module.exports` (`:62`), add `roomyFor`:

```js
module.exports = { stageGate, roomyFor, gateErrors, adversaryLine, unreturned };
```

13. Run them and watch them pass:

```sh
node --test tests/gate-handover.test.js
```

Expected: all nine tests pass.

14. Commit:

```sh
git add lib/stages.js lib/stagegate.js lib/handoff.js tests/gate-handover.test.js
git commit -m "feat: handover option one may carry the plan's Delete list past the description cap"
```

## Task 2: 交棒題列出計畫的 Delete 路徑，替人暫停時記一筆 stuck

**Files:**
- Modify: `hooks/gate.js:60-590` — `handoverOne`, `listedIn`, `handoverGap`, `pauseWhy`; the gap refusal at the top of `emit`; `emit` writes a `by: 'gate'` stuck after a pre-answer takes a pause label while `awayInForce`; `main` passes `roomyFor`'s label to its `formatProblems` call
- Modify: `hooks/resume.js:20-110` — passes `handoverDeletes(root, mine)` as `registry.handover`'s fifth argument
- Modify: `hooks/gate-write.js:25-74` — imports `roomyFor`; its `readGate` call (`:72`) sets `rules.roomy`
- Test: `tests/gate-handover.test.js`
- Read: `lib/stages.js` — `handoverDeletes`, `handoverLabels` (Task 1)
- Read: `lib/stagegate.js` — `roomyFor` (Task 1)
- Read: `lib/handoff.js` — `formatProblems(gate, next, route, rules)` (Task 1), `PAUSE` (`:281`)
- Read: `lib/registry.js` — `handover(projectRoot, sessionId, answers, rules, deletes)`, `addStuck(projectRoot, sessionId, { why, run?, by })` (group B), `markPreanswered`'s `backs` (`:873-880`)
- Read: `lib/guard.js` — `awayInForce(data)` (`:931-934`), already imported by `hooks/gate.js:68`
- Read: `tests/gate-preanswer.test.js` — how a test drives `hooks/resume.js` (`:211-222`)
- Read: `tests/gate-write-ids.test.js` — how a test drives `hooks/gate-write.js` with an in-flight mark (`:28-39`)

**Interfaces:**
- Consumes: from Task 1, `handoverDeletes(root, data) → string[]` (`lib/stages.js`), `roomyFor(root, mine) → string | null` (`lib/stagegate.js`), `formatProblems(gate, next, route, { roomy })` (`lib/handoff.js`), and in `tests/gate-handover.test.js` `ROUTE`, `HAND_LABELS`, `handGate`, `entry`, `today`, `writeReport`, `planTree`, `deletePlan`, `TWELVE`, `planSeed`, `resumeAnswer`, `INDEX_FILES`; from group B, `registry.handover(projectRoot, sessionId, answers, rules, deletes: string[])` storing `data.preanswer.deletes`, and `registry.addStuck(projectRoot, sessionId, { why: string, run?: string, by: 'gate' }) → boolean` writing `{ at, why, run: null, by }` into `data.stuck`.
- Produces: in `hooks/gate.js` the module-local `handoverOne(mine, questions) → option | null`, `listedIn(text, path) → boolean`, `handoverGap(root, mine, questions) → string | null` and `pauseWhy(mine) → string`; the intercept rule `handover-deletes`; stuck entries with `by: 'gate'` and `why` `<stage> 第二次退回，照規定暫停` or `<stage> 照預答暫停`.

**Dispatch:** implementer, opus

1. Check Task 1 and group B have landed: `lib/stagegate.js` exports `roomyFor`; `lib/registry.js` exports `addStuck`, and its `handover` takes a fifth `deletes` and writes `data.preanswer.deletes`. If any is missing, stop and say so.

2. Write the failing tests. In `tests/gate-handover.test.js`, append after Task 1's last test:

```js
test('handover gate: a Delete: path missing from option one is refused by name; listed, it goes out and is stored', () => {
    const root = planSeed();
    planTree(root, 'docs/plans/x-index.md — 2 tasks', handGate('交棒'), INDEX_FILES);
    const out = ask(root, handGate('交棒，刪 src/old.js')).hookSpecificOutput;
    assert.equal(out.permissionDecision, 'deny');
    assert.match(out.permissionDecisionReason, /`lib\/gone\.js`/);
    assert.doesNotMatch(out.permissionDecisionReason, /`src\/old\.js`/);
    assert.ok(lib.read(root, today()).some((r) => r.rule === 'handover-deletes' && r.decision === 'deny'));
    const listed = handGate('交棒，刪 src/old.js、lib/gone.js');
    const ok = ask(root, listed).hookSpecificOutput;
    assert.ok(!ok || ok.permissionDecision !== 'deny', JSON.stringify(ok));
    resumeAnswer(root, listed, HAND_LABELS[0]);
    const e = entry(root);
    assert.equal(typeof e.handoverAt, 'string');
    assert.deepEqual(e.preanswer.deletes, ['src/old.js', 'lib/gone.js']);
});

test('handover gate, the session\'s own: option one may pass the description cap to carry the list; a bare prefix lists nothing', () => {
    const long = handGate('交棒；刪 ' + TWELVE.join('、'));
    assert.ok(Array.from(long[0].options[0].description).length > 100);
    const root = planSeed();
    planTree(root, 'docs/plans/x.md — 1 tasks', long, { 'docs/plans/x.md': deletePlan(TWELVE) });
    const out = ask(root, long).hookSpecificOutput;
    assert.ok(!out || out.permissionDecision !== 'deny', JSON.stringify(out));
    const prefix = ask(root, handGate('刪 src')).hookSpecificOutput;
    assert.equal(prefix.permissionDecision, 'deny');
    assert.match(prefix.permissionDecisionReason, /`src\/old-00\.js`/);
    const none = planSeed();
    planTree(none, 'docs/plans/y.md — 1 tasks', long, { 'docs/plans/y.md': deletePlan([]) });
    assert.match(ask(none, long).hookSpecificOutput.permissionDecisionReason, /description is \d+ characters/);
});

test('a plan with no Delete: path hands over with deletes []', () => {
    const root = planSeed();
    const gate = handGate('交棒，不刪任何檔');
    planTree(root, 'docs/plans/y.md — 1 tasks', gate, { 'docs/plans/y.md': deletePlan([]) });
    const out = ask(root, gate).hookSpecificOutput;
    assert.ok(!out || out.permissionDecision !== 'deny', JSON.stringify(out));
    resumeAnswer(root, gate, HAND_LABELS[0]);
    assert.deepEqual(entry(root).preanswer.deletes, []);
});

// design 2026-11-16 §5: away, a pause the gate takes for the user is a stop
// nobody sees, so the gate writes it down as stuck.
const PAUSE_GATE = [{ question: 'Verify -> Build | fankeel : t　退回 build？', header: 'Verify→Build', multiSelect: false,
    options: opts(['Back to Build', 'Stay in Verify', '暫停 (Recommended)']) }];
const SECOND = { verify: { label: 'Back to Build (Recommended)', at: 1, backs: 1 } };
const VERIFY_PRE = { answers: { verify: 'Recommended' }, stops: ['push'], at: 1 };

test('away, a second Back to answered with the pause writes a stuck by the gate; not away, nothing', () => {
    const root = seed({ stage: 'verify', route: ROUTE, preanswer: VERIFY_PRE, preanswered: SECOND });
    writeReport(root, 'verify', '# verify', PAUSE_GATE);
    const out = ask(root, PAUSE_GATE).hookSpecificOutput;
    assert.equal(out.permissionDecision, 'allow');
    assert.deepEqual(Object.values(out.updatedInput.answers), ['暫停 (Recommended)']);
    const stuck = entry(root).stuck;
    assert.equal(stuck.length, 1);
    assert.deepEqual([stuck[0].by, stuck[0].why, stuck[0].run], ['gate', 'verify 第二次退回，照規定暫停', null]);
    assert.equal(typeof stuck[0].at, 'string');

    const first = seed({ stage: 'verify', route: ROUTE, preanswer: { answers: { verify: '暫停' }, stops: ['push'], at: 1 } });
    writeReport(first, 'verify', '# verify', PAUSE_GATE);
    assert.equal(ask(first, PAUSE_GATE).hookSpecificOutput.permissionDecision, 'allow');
    assert.deepEqual(entry(first).stuck.map((s) => [s.by, s.why]), [['gate', 'verify 照預答暫停']]);

    const here = seed({ stage: 'verify', route: ROUTE, handoverAt: undefined, preanswer: VERIFY_PRE, preanswered: SECOND });
    writeReport(here, 'verify', '# verify', PAUSE_GATE);
    assert.equal(ask(here, PAUSE_GATE).hookSpecificOutput.permissionDecision, 'allow');
    const none = entry(here).stuck;
    assert.ok(!none || !none.length, JSON.stringify(none));
});

// hooks/gate-write.js runs readGate itself the moment a stage agent's Write
// lands its handoff file; option one's list may pass the cap there too.
test('gate-write: a stage agent writing the handover gate with a long Delete list is not told to shorten it', () => {
    const AGENT = 'c8f2e1';
    const long = handGate('交棒；刪 ' + TWELVE.join('、'));
    const wrote = (plan) => {
        const root = seed({ stage: 'plan', route: ROUTE, handoverAt: undefined, preanswer: undefined, inflight: { stage: 'plan', at: 1, agentId: AGENT } });
        const file = planTree(root, 'docs/plans/x.md — 1 tasks', long, { 'docs/plans/x.md': plan });
        return execFileSync(process.execPath, [path.join(__dirname, '..', 'hooks', 'gate-write.js')], {
            input: JSON.stringify({ session_id: SID, cwd: root, hook_event_name: 'PostToolUse', tool_name: 'Write', agent_id: AGENT, tool_input: { file_path: file } }),
            encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
        });
    };
    assert.doesNotMatch(wrote(deletePlan(TWELVE)), /options\[0\]\.description/);
    assert.match(wrote(deletePlan([])), /questions\[0\]\.options\[0\]\.description/);
});
```

3. Run them and watch them fail:

```sh
node --test tests/gate-handover.test.js
```

Expected: the five new tests fail (no deny on the missing path; the long description refused for its length, by gate.js and by gate-write.js; `preanswer.deletes` undefined; `entry(root).stuck` undefined); the other nine pass.

4. In `hooks/resume.js`, change the stages import (`:26`) to:

```js
const { controlling, nextStage, normaliseRoute, FULL_ROUTE, handoverLabels, handoverDeletes } = require('../lib/stages.js');
```

5. In `hooks/resume.js`, replace the handover block's body (`:103-108`, from `if (mine.stage === labels.stage` to its closing brace) with:

```js
        if (mine.stage === labels.stage && Object.values(answers).map(String).includes(labels.handover)) {
            const rules = profile && profile.values ? profile.values['preanswer.rules'] : null;
            // design 2026-11-16 §2: the plan's Delete: paths — the list
            // hooks/gate.js made option one show — are the deletions approved.
            let deletes = [];
            try { deletes = handoverDeletes(root, mine); } catch (e) { /* housekeeping: every deletion stays queued */ }
            if (!registry.handover(root, sessionId, registry.awayAnswers(normaliseRoute(mine.route), mine.stage), Array.isArray(rules) ? rules : null, deletes)) {
                handoverFail('the session record could not be written');
            }
        }
```

6. In `hooks/gate.js`, change the stages import (`:62`) and the stagegate import (`:63`) to:

```js
const { controlling, nextStage, normaliseRoute, FULL_ROUTE, handoverLabels, handoverDeletes } = require('../lib/stages.js');
const { stageGate, gateErrors, roomyFor } = require('../lib/stagegate.js');
```

7. In `hooks/gate.js`, directly after `handoverFor` (after its closing brace, before the `// away-12: while the user is away` comment), add:

```js
// docs/90-agent/plans/2026-11-16-away-stuck-design.md §2. Option one of the
// handover gate — this stage is handoverLabels' and option one carries its
// handover label word for word — or null.
function handoverOne(mine, questions) {
    const labels = handoverLabels(mine && mine.route);
    const first = Array.isArray(questions) ? questions[0] : null;
    const one = first && Array.isArray(first.options) ? first.options[0] : null;
    return mine && mine.stage === labels.stage && one && one.label === labels.handover ? one : null;
}

// A path is listed when it stands in the text whole: at the start or after
// whitespace, a quote, a backtick or list punctuation, and ending the same
// way — `src` does not list `src/old.js`, nor the other way round.
const PATH_EDGE = '[\\s`\'"，、,;；:：。()（）「」[\\]]';
function listedIn(text, p) {
    const esc = String(p).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp('(?:^|' + PATH_EDGE + ')' + esc + '(?=$|' + PATH_EDGE + ')').test(String(text || '').replace(/\\/g, '/'));
}

// The refusal for a handover gate whose option one leaves out a `Delete:`
// path of the plan (lib/stages.js handoverDeletes), or null. Option one is
// what the user approves and hooks/resume.js stores the same list, so the
// deletions the guard lets through are the ones the user saw.
function handoverGap(root, mine, questions) {
    const one = handoverOne(mine, questions);
    if (!one) return null;
    const missing = handoverDeletes(root, mine).filter((p) => !listedIn(one.description, p));
    if (!missing.length) return null;
    return 'fankeel: this handover gate cannot go out — option one\'s description does not list '
        + missing.map((p) => '`' + p + '`').join(', ') + ', a `Delete:` path in the plan.'
        + ' Option one is where the user approves the deletions the handover lets run: list every `Delete:` path there,'
        + ' in the report\'s `json gate` block too, and ask again.';
}

// design 2026-11-16 §5: why the gate paused an away run. `backs` is
// markPreanswered's count of Back to answers at this stage (lib/registry.js),
// so one already taken makes this the pause a second Back to ends in.
function pauseWhy(mine) {
    const done = mine && mine.preanswered && mine.preanswered[mine.stage];
    const second = Boolean(done && Number.isInteger(done.backs) && done.backs >= 1);
    return String(mine && mine.stage) + (second ? ' 第二次退回，照規定暫停' : ' 照預答暫停');
}
```

8. In `hooks/gate.js` `emit`, directly after the line `try { final = finalOf(base, o.plain); } catch (e) { /* housekeeping: the questions go out without the plain lines */ }`, add:

```js
    // design 2026-11-16 §2: before any answer — a pre-answer included — a
    // handover gate whose option one leaves out a Delete: path is sent back.
    if (!o.judged) {
        let gap = null;
        try { gap = handoverGap(root, mine, final); } catch (e) { /* housekeeping: asked as usual */ }
        if (gap) {
            refuse(gap, 'handover-deletes');
            return;
        }
    }
```

9. In `hooks/gate.js` `emit`, replace

```text
    if (pre) {
        try { registry.markPreanswered(root, payload.session_id, mine.stage, pre.label); } catch (e) { /* housekeeping */ }
    } else if (!handed) {
```

with, in `hooks/gate.js`:

```js
    if (pre) {
        try { registry.markPreanswered(root, payload.session_id, mine.stage, pre.label); } catch (e) { /* housekeeping */ }
        // design 2026-11-16 §5: away, a pause taken for the user is a stop
        // nobody sees — written down as stuck, by the gate, so the stop hook
        // lets the turn end and the user meets it on return.
        try {
            if (PAUSE.test(String(pre.label)) && awayInForce(mine)) registry.addStuck(root, payload.session_id, { why: pauseWhy(mine), by: 'gate' });
        } catch (e) { /* housekeeping: the answer still goes out */ }
    } else if (!handed) {
```

10. In `hooks/gate.js` `main`, replace the `if (own && gated) { ... }` block that loops over `formatProblems` (`:560-568`, under the comment `// Judged with the four plain lines cut off the first question:`) with:

```js
            if (own && gated) {
                // Judged with the four plain lines cut off the first question:
                // they are the hook's to add (finalOf), and a question carrying
                // them no longer ends in the ？ the format wants.
                const bare = [Object.assign({}, base[0], { question: stripPlain(String(base[0].question || '')) })].concat(base.slice(1));
                // design 2026-11-16 §2: a handover's option one may carry the
                // plan's whole Delete: list past MAX_DESCRIPTION — the label
                // lib/stagegate.js roomyFor names, as stageGate hands readGate.
                let roomy = null;
                try { roomy = roomyFor(root, mine); } catch (e) { /* housekeeping: the cap stands */ }
                for (const bad of formatProblems({ questions: bare }, next, route, { roomy })) {
                    problems.push({ rule: 'gate19-format', text: 'fankeel: this gate cannot go out — `' + bad.at + '`: ' + bad.detail + '. Rewrite it in the gate-19 format and ask again.' });
                }
            }
```

11. In `hooks/gate-write.js`, change the stagegate import (`:27`) to:

```js
const { gateErrors, roomyFor } = require('../lib/stagegate.js');
```

12. In `hooks/gate-write.js` `main`, replace the `readGate` block (`:70-73`, from `let result = null;` to the `catch` closing it) with:

```js
    let result = null;
    try {
        const rules = { pause: true, floor: mine.floor, ids: todoIds(root).ids, patrol: patrolEntries(root, mine) };
        // design 2026-11-16 §2: a handover's option one may carry the plan's
        // whole Delete: list past MAX_DESCRIPTION — the label lib/stagegate.js
        // roomyFor names, as stageGate hands readGate.
        try { rules.roomy = roomyFor(root, mine); } catch (e) { /* housekeeping: the cap stands */ }
        result = readGate(file, nextStage(mine.stage, mine.route), normaliseRoute(mine.route) || FULL_ROUTE, rules);
    } catch (e) { /* housekeeping */ }
```

13. Run them and watch them pass:

```sh
node --test tests/gate-handover.test.js
```

Expected: all fourteen tests pass.

14. Commit:

```sh
git add hooks/gate.js hooks/resume.js hooks/gate-write.js tests/gate-handover.test.js
git commit -m "feat: handover gate lists the plan's Delete paths, stores them, and records a stuck when it pauses an away run"
```

## Coverage

| promise | task |
|---|---|
| `HANDOVER_ASK`（`lib/stages.js:672`）加一句：option one 的 description 列出計畫所有 `Delete:` 路徑，沒有就寫「不刪任何檔」。 | Task 1 |
| `hooks/gate.js`：交棒 gate（label 等於 `handoverLabels(route).handover`）送出前，讀 task 的 plan.md（`.fankeel/build/task-<started>/plan.md`，沒有就讀 design.md）的 `deletesOf`；任何一條路徑不在 option one 的 description 裡就拒絕，理由列出漏掉的路徑。 | Task 1 (reader, and option one past the description cap through `stageGate`); Task 2 (refusal, and the cap lifted on gate.js's own path and gate-write.js's) |
| `hooks/resume.js` 在寫交棒時把同一份清單傳給 `registry.handover(..., deletes)`，存成 `preanswer.deletes`。`task.js away` 不帶清單（`deletes` 為空），刪檔照舊排隊。 | Task 2 (resume); `task.js away`'s empty list is group B's `leave()` |
| `hooks/gate.js` 在交棒中替人答了「暫停」類選項（第二次 Back to 的規定暫停）時，自己寫一筆 `{ by: 'gate', why: '<stage> 第二次退回，照規定暫停' }`。 | Task 2 |
| `tests/gate-handover.test.js`：計畫有 Delete、交棒 gate option one 沒列 → 拒絕並列出漏掉的路徑；列了 → 照舊作答，`preanswer.deletes` 等於清單。 | Task 2 |
