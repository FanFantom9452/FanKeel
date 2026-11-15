'use strict';

// docs/90-agent/plans/2026-11-16-task-check-design.md 做法 1, 6, 7, 10 (the skill half): build takes the task
// tier's baseline before the first BASE, runs suite.js --task beside lenses.js before any reviewer, sends a red
// check back to the same implementer inside the five rounds, never rules a red check through, and a plan-less
// task is checked once at the close. The commands and printed lines are the index's ## 共用介面 shapes.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const flat = (s) => s.replace(/\s+/g, ' ');
const build = () => flat(read('skills/fankeel-build/SKILL.md'));

test('build: the task tier baseline runs once per plan, before the first BASE', () => {
    const t = build();
    assert.match(t, /\*\*The task tier's baseline comes before the first BASE\.\*\*/);
    assert.match(t, /`node <plugin>\/scripts\/suite\.js --task-baseline --plan <plan bucket>\/<file>\.md`/);
    assert.match(t, /`task-check baseline: <n> entries at <sha>`/);
    assert.match(t, /`task-check: no task tier` means the project declares none/);
    assert.ok(t.indexOf('--task-baseline') < t.indexOf('1. Record `git rev-parse HEAD` as BASE'), 'the baseline comes before step 1');
});

test('build: suite.js --task runs beside lenses.js, and its last line decides before any reviewer', () => {
    const t = build();
    assert.match(t, /\*\*The task check runs in the same step, before any reviewer\.\*\*/);
    assert.match(t, /`node <plugin>\/scripts\/suite\.js --task <BASE>\.\.<sha> --plan <file> --n <n>`/);
    assert.match(t, /`task-check: pass` sends the reviewers, the brief carrying each `list <file>:<line> <rule> — <reason>` line it printed/);
    assert.match(t, /each `起點就紅：` line goes on the gate/);
    assert.match(t, /`task-check: nothing to run` and `task-check: no task tier` send the reviewers as `pass` does./);
    assert.match(t, /`task-check: red` sends no reviewer/);
    assert.match(t, /each `grew <dir>: <run> — exit <code>, M lines \(base N\)` line written above it as 「任務前 N 行、現在 M 行」/);
    assert.match(t, /which ends `修根本原因，不要關掉檢查`, goes back to the same implementer as a round of step 6/);
    assert.match(t, /`<BASE>\.\.<the new sha>`, the range `complete` names/);
    assert.match(t, /so a `block` line counts from it alone/);
    const lenses = t.indexOf('run `node <plugin>/scripts/lenses.js <BASE>..<sha>`');
    const check = t.indexOf('suite.js --task <BASE>..<sha>');
    const page = t.indexOf('**A task that changes a page gets a second reviewer**');
    assert.ok(lenses > 0 && lenses < check && check < page, 'the check sits after lenses.js and before the page reviewer');
});

test('build: no task tier changes nothing for suppressions; a plan-less task is checked once at the close', () => {
    const t = build();
    assert.match(t, /No task tier: lenses\.js's `## Suppressions` lines go into the brief and nothing goes back for them\./);
    assert.match(t, /With no plan nothing is checked per row; at the close, run each `task` entry from its `dir` once and list it\./);
});

test('build step 6: a red check is one of the five rounds, and five red rounds are not a ruling', () => {
    const six = /\n6\. Fix rounds are bounded at \*\*five\*\*\.([\s\S]*?)\n7\. /.exec(read('skills/fankeel-build/SKILL.md'));
    assert.ok(six, 'step 6 is not where this test looks for it');
    const t = flat(six[1]);
    assert.match(t, /A red task check is a round of its own: its tail is the finding list, with no `## Verify` reviewer before it — a check is not a judgement\./);
    assert.match(t, /\*\*A red task check is not a ruling\.\*\*/);
    assert.match(t, /no ruling clears it and `complete` refuses it anyway \(`fankeel ledger — task check: red at <sha>`\)/);
    assert.match(t, /Leave the task open, go on with what `ledger\.js ready` still lists — the tasks that do not depend on it —/);
    assert.match(t, /put its tail under the gate's `done: <n> of <m>` line: the user decides\./);
    assert.ok(t.indexOf('mark the task complete with them named') < t.indexOf('A red task check is not a ruling'), 'the exception follows the ruling rule it excepts');
});

test('build ## Output: a task-check: line, a listed: line, and an open task\'s tail under done:', () => {
    const out = read('skills/fankeel-build/SKILL.md').split(/\r?\n## Output\r?\n/)[1];
    assert.ok(out, 'no ## Output section');
    assert.match(out, /^task-check: pass, or Task <n> red after five rounds, or none declared\r?$/m);
    assert.match(out, /^listed: <file>:<line> <rule> — <reason> and 起點就紅：<dir>: <run>、<n> 行 lines, or none\r?$/m);
    const t = flat(out);
    assert.match(t, /A task the task check left open is not in `<n>`; its tail, as `suite\.js --task` last printed it, follows the `done:` line\./);
    assert.match(t, /with no plan it carries the close's run, `<dir>: <run> — exit <code>` each\./);
});
