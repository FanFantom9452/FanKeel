'use strict';
// scripts/survey.js --miss: the files this task changed that existed when it
// started and that its survey named nowhere, the count audit quotes
// (docs/99-archive/2026-11-12-survey-module-miss-design.md §1). The first
// fixture is judgement 84's third case: skills/fankeel-land/SKILL.md changed,
// the survey silent on it. "Changed" is the session's claims and the commit
// ranges its build ledger recorded: claims miss files written by Bash.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const ledger = require('../lib/ledger.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'survey.js');
const SID = 'dddddddd-0000-4000-8000-000000000001';
const STARTED = '2026-02-01T00:00:00.000Z';
const PLAN = 'docs/90-agent/plans/2026-02-01-p.md';

function commit(root, when, files) {
    for (const [rel, text] of Object.entries(files)) {
        fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
        fs.writeFileSync(path.join(root, rel), text);
    }
    const env = Object.assign({}, process.env, { GIT_AUTHOR_DATE: when, GIT_COMMITTER_DATE: when });
    execFileSync('git', ['add', '-A'], { cwd: root, env });
    execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'at ' + when], { cwd: root, env });
}
const head = (root) => execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();

// `ranged`: a plan commit and a task commit after the start, changing the plan
// file and, never claimed (a Bash write), lib/b.js and tests/b.test.js — all
// three existing before it.
// `ledger`: record both ranges in progress.md. `claimPlan`: the plan file is in
// the claims; `planReport`: the task's plan.md report names it instead.
// `planTouches`: the plan commit also changes lib/c.js. `badRange`: a fix line
// with a range git cannot read. `foreignLedger`: progress.md at the plan's
// ledger path, its header naming another plan of the same basename.
function fixture(survey, design, opts = {}) {
    const root = tmp('fankeel-miss-');
    execFileSync('git', ['init', '-q'], { cwd: root });
    commit(root, '2026-01-01T00:00:00Z', {
        'skills/fankeel-land/SKILL.md': 'land\n', 'docs/01-guide/what-runs.md': 'runs\n', 'lib/a.js': 'a\n', 'lib/b.js': 'b\n',
        'docs/01-guide/gated.md': 'g\n', 'tests/a.test.js': 't\n', 'docs/90-agent/x.md': 'x\n', 'docs/99-archive/y.md': 'y\n',
        'tests/b.test.js': 't\n', [PLAN]: 'plan\n', 'lib/c.js': 'c\n',
    });
    commit(root, '2026-03-01T00:00:00Z', { 'lib/new.js': 'n\n' });
    const ranges = [];
    if (opts.ranged) {
        const base = head(root);
        commit(root, '2026-03-02T00:00:00Z', Object.assign({ [PLAN]: 'plan2\n' }, opts.planTouches ? { 'lib/c.js': 'c2\n' } : {}));
        const planned = head(root);
        commit(root, '2026-03-03T00:00:00Z', { 'lib/b.js': 'b2\n', 'tests/b.test.js': 't2\n' });
        ranges.push(base + '..' + planned, planned + '..' + head(root));
    }
    const claims = ['skills/fankeel-land/SKILL.md', 'docs/01-guide/what-runs.md', 'lib/a.js', 'lib/new.js', 'docs/01-guide/gated.md',
        'tests/a.test.js', 'docs/90-agent/x.md', 'docs/99-archive/y.md', '.fankeel/build/task-20260201T000000/audit.md'];
    if (opts.claimPlan) claims.push(PLAN);
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify({ task: 't', stage: 'audit', active: true, started: STARTED, updated: new Date().toISOString(), claims }));
    const dir = path.join(root, '.fankeel', 'build', 'task-20260201T000000');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'survey.md'), survey);
    if (design) fs.writeFileSync(path.join(dir, 'design.md'), design);
    if (opts.planReport) fs.writeFileSync(path.join(dir, 'plan.md'), PLAN + ' — 1 task\n');
    if (opts.ledger) {
        ledger.append(root, PLAN, ledger.planLine(ranges[0]));
        ledger.append(root, PLAN, ledger.completionLine(1, 'b', ranges[1]));
        if (opts.badRange) ledger.append(root, PLAN, ledger.fixLine('x', opts.badRange, 1));
    }
    if (opts.foreignLedger) {
        const file = ledger.ledgerPath(root, PLAN);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, [ledger.header('docs/other/2026-02-01-p.md'), ledger.planLine(ranges[0]), ledger.completionLine(1, 'b', ranges[1])].join('\n') + '\n');
    }
    return root;
}
const miss = (root) => execFileSync(process.execPath, [SCRIPT, '--root', root, '--miss', '--session', SID], { encoding: 'utf8' }).trim();

test('judgement 84\'s third case prints survey-miss: 1, naming the skill the survey never listed', () => {
    const root = fixture('- lib/a.js:1 — named\n- modules: docs/01-guide/what-runs.md — touched\n', 'added at gate: docs/01-guide/gated.md\n');
    assert.equal(miss(root), 'survey-miss: 1 — skills/fankeel-land/SKILL.md');
});

test('with no modules: line and no gate line, the guide pages count too; a new file, tests, records and the archive never do', () => {
    const root = fixture('- lib/a.js:1 — named\n', '');
    assert.equal(miss(root), 'survey-miss: 3 — skills/fankeel-land/SKILL.md, docs/01-guide/what-runs.md, docs/01-guide/gated.md');
});

test('a survey that names every file prints survey-miss: 0', () => {
    const root = fixture('- skills/fankeel-land/SKILL.md:1 — x\n- lib/a.js:1 — y\n- modules: docs/01-guide/what-runs.md — touched\n- modules: docs/01-guide/gated.md — not checked\n', '');
    assert.equal(miss(root), 'survey-miss: 0');
});

test('--miss with no task for the session says so and exits 0', () => {
    const root = tmp('fankeel-miss-none-');
    assert.match(miss(root), /no task for session/);
});

const SILENT = '- lib/a.js:1 — named\n- modules: docs/01-guide/what-runs.md — touched\n';
const GATE = 'added at gate: docs/01-guide/gated.md\n';

test('a file in a recorded range but not in the claims counts when the survey never names it; the plan file and a test in the ranges do not', () => {
    const root = fixture(SILENT, GATE, { ranged: true, ledger: true, claimPlan: true });
    assert.equal(miss(root), 'survey-miss: 2 — skills/fankeel-land/SKILL.md, lib/b.js');
});

test('a file in a recorded range that the survey names does not count', () => {
    const root = fixture(SILENT + '- lib/b.js:1 — named\n', GATE, { ranged: true, ledger: true, claimPlan: true });
    assert.equal(miss(root), 'survey-miss: 1 — skills/fankeel-land/SKILL.md');
});

test('with no ledger, only the claims count, though git changed lib/b.js', () => {
    const root = fixture(SILENT, GATE, { ranged: true, claimPlan: true });
    assert.equal(miss(root), 'survey-miss: 1 — skills/fankeel-land/SKILL.md');
});

test('a plan file pushed out of the claims is found through the task\'s plan report', () => {
    const root = fixture(SILENT, GATE, { ranged: true, ledger: true, planReport: true });
    assert.equal(miss(root), 'survey-miss: 2 — skills/fankeel-land/SKILL.md, lib/b.js');
});

test('a file changed only in the plan range is not build work and does not count', () => {
    const root = fixture(SILENT, GATE, { ranged: true, ledger: true, claimPlan: true, planTouches: true });
    assert.equal(miss(root), 'survey-miss: 2 — skills/fankeel-land/SKILL.md, lib/b.js');
});

test('a ledger range git cannot read is named after the count line', () => {
    const bad = 'a'.repeat(40) + '..' + 'b'.repeat(40);
    const root = fixture(SILENT, GATE, { ranged: true, ledger: true, claimPlan: true, badRange: bad });
    assert.equal(miss(root), 'survey-miss: 2 — skills/fankeel-land/SKILL.md, lib/b.js\nnot counted, git could not read: ' + bad);
});

test('a progress.md whose header names another plan is not this task\'s ledger', () => {
    const root = fixture(SILENT, GATE, { ranged: true, foreignLedger: true, claimPlan: true });
    assert.equal(miss(root), 'survey-miss: 1 — skills/fankeel-land/SKILL.md');
});

test('one added at gate: line can name several paths, by comma or space', () => {
    const root = fixture('- lib/a.js:1 — named\n', 'added at gate: `docs/01-guide/gated.md`, docs/01-guide/what-runs.md\n');
    assert.equal(miss(root), 'survey-miss: 1 — skills/fankeel-land/SKILL.md');
});

test('a root git cannot read history in prints survey-miss: unknown, not a count', () => {
    const root = tmp('fankeel-miss-nogit-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify({ task: 't', stage: 'audit', active: true, started: STARTED, updated: new Date().toISOString(), claims: ['lib/a.js'] }));
    const dir = path.join(root, '.fankeel', 'build', 'task-20260201T000000');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'survey.md'), '- skills/x.md:1 — named\n');
    const out = execFileSync(process.execPath, [SCRIPT, '--root', root, '--miss', '--session', SID], { encoding: 'utf8', env: Object.assign({}, process.env, { GIT_CEILING_DIRECTORIES: path.dirname(root) }) }).trim();
    assert.equal(out, 'survey-miss: unknown — git could not read history');
});

test('a read at design: path still counts, and a second line says design read it', () => {
    const root = fixture(SILENT, GATE + 'read at design: `skills/fankeel-land/SKILL.md`\n');
    assert.equal(miss(root), 'survey-miss: 1 — skills/fankeel-land/SKILL.md\nof which read at design: 1 — skills/fankeel-land/SKILL.md');
});

test('a read at design: path the task never changed prints no second line', () => {
    const root = fixture(SILENT, GATE + 'read at design: lib/c.js\n');
    assert.equal(miss(root), 'survey-miss: 1 — skills/fankeel-land/SKILL.md');
});

test('the read at design: line sits between the count and the not counted line', () => {
    const bad = 'a'.repeat(40) + '..' + 'b'.repeat(40);
    const root = fixture(SILENT, GATE + 'read at design: lib/b.js, lib/c.js\n', { ranged: true, ledger: true, claimPlan: true, badRange: bad });
    assert.equal(miss(root), 'survey-miss: 2 — skills/fankeel-land/SKILL.md, lib/b.js\nof which read at design: 1 — lib/b.js\nnot counted, git could not read: ' + bad);
});
