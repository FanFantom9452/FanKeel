'use strict';

// docs/90-agent/plans/2026-11-12-todo-batch-design.md §4 留存: a stage change
// files the stage's gate answer beside its report, in the same commit.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { answerGate } = require('./gate-answered.js');
const registry = require('../lib/registry.js');
const { handoffPath, answerPath } = require('../lib/handoff.js');

const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';
const ANSWER = JSON.stringify({ questions: [{ question: '往下走嗎？' }], answers: { '往下走嗎？': 'Go (Recommended)' } }) + '\n';

const git = (dir, ...args) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

function repo() {
    const dir = tmp('fankeel-record-answer-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 't@example.com');
    git(dir, 'config', 'user.name', 't');
    fs.writeFileSync(path.join(dir, 'README.md'), '# r\n');
    git(dir, 'add', 'README.md');
    git(dir, 'commit', '-q', '-m', 'init');
    return dir;
}

function task(dir, args) {
    answerGate(dir, args);
    const cfg = path.join(dir, 'cfg');
    return execFileSync(process.execPath, [TASK, ...args, '--root', dir, '--claude-dir', cfg],
        { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
}

function leave(dir, stage, { report = true, answer = true } = {}) {
    const d = registry.readSession(dir, A);
    if (report) {
        const file = handoffPath(dir, d, stage);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, '一句話：' + stage + '\n');
    }
    if (answer) {
        const file = answerPath(dir, d, stage);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, ANSWER);
    }
}

test('stage <next> commits the report and its answer in one commit', () => {
    const dir = repo();
    task(dir, ['start', '--session', A, '--task', 'x']);
    task(dir, ['stage', 'design', '--session', A]);
    leave(dir, 'design');
    const out = task(dir, ['stage', 'plan', '--session', A]);
    const slug = path.basename(path.dirname(handoffPath(dir, registry.readSession(dir, A), 'design')));
    const rels = ['docs/records/' + slug + '/design.md', 'docs/records/' + slug + '/design-answer.md'];
    for (const rel of rels) assert.match(out, new RegExp('^record: ' + rel.replace(/[.]/g, '\\.') + ' committed$', 'm'));
    assert.deepEqual(git(dir, 'show', '--name-only', '--format=', 'HEAD').split('\n').sort(), rels.slice().sort());
    assert.match(git(dir, 'log', '-1', '--format=%s'), /^docs: task-\d{8}T\d{6} design conclusion$/);
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir, ...rels[1].split('/')), 'utf8')).answers, { '往下走嗎？': 'Go (Recommended)' });
});

test('a second visit files <stage>-2.md and <stage>-2-answer.md', () => {
    const dir = repo();
    task(dir, ['start', '--session', A, '--task', 'x']);
    task(dir, ['stage', 'design', '--session', A]);
    leave(dir, 'design');
    task(dir, ['stage', 'plan', '--session', A]);
    task(dir, ['stage', 'design', '--session', A]);
    leave(dir, 'design');
    const out = task(dir, ['stage', 'plan', '--session', A]);
    assert.match(out, /^record: docs\/records\/task-\d{8}T\d{6}\/design-2\.md committed$/m);
    assert.match(out, /^record: docs\/records\/task-\d{8}T\d{6}\/design-2-answer\.md committed$/m);
});

test('an answer with no report is filed alone', () => {
    const dir = repo();
    task(dir, ['start', '--session', A, '--task', 'x']);
    task(dir, ['stage', 'design', '--session', A]);
    leave(dir, 'design', { report: false });
    const out = task(dir, ['stage', 'plan', '--session', A]);
    assert.match(out, /^record: docs\/records\/task-\d{8}T\d{6}\/design-answer\.md committed$/m);
    assert.doesNotMatch(out, /design\.md committed/);
});

// The batch index's 共用介面 row `registry 欄 later`: the three places in task.js that handle `notes` handle `later` too.
test('later: counted on its own, carried by adopt, cleared by a new task', () => {
    const dir = repo();
    const B = 'bbbbbbbb-1111-2222-3333-444444444444';
    task(dir, ['start', '--session', A, '--task', 'x']);
    assert.match(task(dir, ['note', 'one', '--session', A]), /^fankeel — noted\. 1 of 5 kept\.$/m);
    assert.match(task(dir, ['note', 'later: 在手機上按一次', '--session', A]), /^fankeel — noted for land\. 1 in later\.$/m);
    assert.match(task(dir, ['note', 'two', '--session', A]), /^fankeel — noted\. 2 of 5 kept\.$/m);

    task(dir, ['adopt', A, '--session', B]);
    const mine = registry.readSession(dir, B);
    assert.deepEqual(registry.laterOf(mine), ['在手機上按一次']);
    assert.deepEqual(mine.notes, ['one', 'two']);

    task(dir, ['task', 'another', '--session', B]);
    const after = registry.readSession(dir, B);
    assert.equal(after.later, undefined, 'a new task drops what the old one left for later');
    assert.equal(after.notes, undefined);
});
