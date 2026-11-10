'use strict';
// ready-1: plan, verify and audit had no gate page. Their reports now parse by the
// templates in lib/stages.js, and a plan's decisions are read from the plan file.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const tmp = require('./tmp.js');
const { read, parseReport } = require('../lib/gatereport.js');

const STARTED = '2026-09-11T10:00:00.000Z';
const TASK = '.fankeel/build/task-20260911T100000';
const PLAN_REPORT = [
    'docs/plans/p.md — 2 tasks',
    '',
    '1. the reader — lib/a.js, tests/a.test.js',
    '2. the tab — assets/b.js',
    '',
    'constraints: 12 lines, from map.md',
    'lint: clean',
    'reviewer: clean',
    'then AskUserQuestion',
].join('\n');
const PLAN_FILE = [
    '# P', '', '## Risks', '- the cap moves — Task 2 — it checks first', '',
    '## Task 1: the reader', '**Dispatch:** implementer, sonnet — transcription.', '',
    '## Task 2: the tab', '**Dispatch:** implementer, opus — the tab has to be reasoned about.', '',
    '## Coverage', '', '| promise | task |', '|---|---|', '| a bullet | Task 1 |', '| the old tab | struck — the user dropped it |', '',
].join('\n');

test('a plan report parses to its task lines and its three check lines', () => {
    const p = parseReport('plan', PLAN_REPORT);
    assert.equal(p.planPath, 'docs/plans/p.md');
    assert.equal(p.taskCount, 2);
    assert.deepEqual(p.tasks[0], { n: 1, name: 'the reader', files: ['lib/a.js', 'tests/a.test.js'] });
    assert.deepEqual(p.tasks[1], { n: 2, name: 'the tab', files: ['assets/b.js'] });
    assert.equal(p.constraints, '12 lines, from map.md');
    assert.equal(p.lint, 'clean');
    assert.equal(p.reviewer, 'clean');
    assert.deepEqual(p.rest, []);
});

test('a verify report parses to its claims, held or not, and its docs, fixed and adversary lines', () => {
    const p = parseReport('verify', [
        '```', '$ node scripts/suite.js --fast', '24 pass, 0 fail', '```', '',
        '- the gate hook copies the report — held',
        '- the tab draws plan — did not hold',
        '- docs: none',
        '- fixed here: docs/x.md:3, docs-check clean',
        '- adversary: the copy never ran → build',
        'then AskUserQuestion',
    ].join('\n'));
    assert.deepEqual(p.claims, [{ what: 'the gate hook copies the report', held: true }, { what: 'the tab draws plan', held: false }]);
    assert.equal(p.docs, 'none');
    assert.equal(p.fixed, 'docs/x.md:3, docs-check clean');
    assert.equal(p.adversary, 'the copy never ran → build');
});

test('an audit report parses to findings, a pair finding and its keyed lines', () => {
    const p = parseReport('audit', [
        '- docs/a.md:4 — names a file that is gone',
        '- docs/a.md:9 × docs/b.md:2 — disagree on the cap; the code says 1500',
        '',
        'adversary: none', 'pairs disagree: docs/a.md × docs/b.md', 'prompt lens: 2', 'routed: Ready — the entry', 'clean: lib/ — nothing wrong',
        'then AskUserQuestion',
    ].join('\n'));
    assert.deepEqual(p.findings[0], { path: 'docs/a.md', line: 4, what: 'names a file that is gone' });
    assert.deepEqual(p.findings[1], { path: 'docs/a.md', line: 9, against: 'docs/b.md:2', what: 'disagree on the cap; the code says 1500' });
    assert.equal(p.adversary, 'none');
    assert.equal(p.pairs, 'docs/a.md × docs/b.md');
    assert.equal(p.promptLens, '2');
    assert.equal(p.routed, 'Ready — the entry');
    assert.equal(p.clean, 'lib/ — nothing wrong');
});

function seeded(stage, text) {
    const r = tmp('fankeel-gatereport-dec-');
    const dir = path.join(r, TASK);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, stage + '.md'), text);
    fs.mkdirSync(path.join(r, 'docs', 'plans'), { recursive: true });
    fs.writeFileSync(path.join(r, 'docs', 'plans', 'p.md'), PLAN_FILE);
    return r;
}

test('read gives a plan its struck rows, risks and per-task dispatch from the plan file', () => {
    const got = read(seeded('plan', PLAN_REPORT), { stage: 'plan', started: STARTED, moves: [['plan', 1]] });
    assert.equal(got.stage, 'plan');
    assert.deepEqual(got.parts.decisions.struck, [{ promise: 'the old tab', why: 'the user dropped it' }]);
    assert.deepEqual(got.parts.decisions.risks, ['the cap moves — Task 2 — it checks first']);
    assert.deepEqual(got.parts.decisions.tasks.map((t) => t.dispatch), ['implementer, sonnet — transcription.', 'implementer, opus — the tab has to be reasoned about.']);
});

test('read gives a plan no decisions when the plan file is missing or outside the root', () => {
    const missing = read(seeded('plan', PLAN_REPORT.replace('docs/plans/p.md', 'docs/plans/none.md')), { stage: 'plan', started: STARTED, moves: [['plan', 1]] });
    assert.equal(missing.parts.decisions, null);
    const outside = read(seeded('plan', PLAN_REPORT.replace('docs/plans/p.md', '../../etc/p.md')), { stage: 'plan', started: STARTED, moves: [['plan', 1]] });
    assert.equal(outside.parts.decisions, null);
});

test('read gives verify and audit a report instead of null', () => {
    for (const stage of ['verify', 'audit']) {
        const got = read(seeded(stage, '- docs/a.md:4 — x\n'), { stage, started: STARTED, moves: [[stage, 1]] });
        assert.equal(got.stage, stage);
        assert.ok(got.parts, stage);
    }
});
