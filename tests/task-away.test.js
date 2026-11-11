'use strict';
// docs/03-decisions/2026-11-05-away-entrance.md: `task.js away` is the one
// entrance for a user who is leaving — leavingAt and this stage's and every
// later gate's pre-answer in one write; `task` and `down` clear the away marks.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { answerGate } = require('./gate-answered.js');

const ROOT = path.join(__dirname, '..');
const TASK = path.join(ROOT, 'scripts', 'task.js');
const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';

function task(dir, args) {
    answerGate(dir, args);
    const cfg = path.join(dir, 'cfg');
    return execFileSync(process.execPath, [TASK, ...args, '--root', dir, '--claude-dir', cfg],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
}
const entry = (dir) => JSON.parse(fs.readFileSync(path.join(dir, '.fankeel', 'sessions', MINE + '.json'), 'utf8'));
const refused = (fn, re) => assert.throws(fn, (e) => re.test(String(e.stdout)));

test('away with no stage pre-answers every stage on the route, and marks leaving', () => {
    const dir = tmp('fankeel-away-');
    task(dir, ['start', '--session', MINE, '--task', 'x', '--route', 'survey,build,verify,land']);
    task(dir, ['stage', 'build', '--session', MINE]);
    const out = task(dir, ['away', '--session', MINE]);
    assert.match(out, /^fankeel — away: survey=Recommended build=Recommended verify=Recommended land=Recommended$/m);
    assert.match(out, /^hard stops while set: push, delete, merge, launch$/m);
    const e = entry(dir);
    assert.ok(Number.isFinite(e.leavingAt));
    assert.deepEqual(e.preanswer.answers, { survey: 'Recommended', build: 'Recommended', verify: 'Recommended', land: 'Recommended' });
    assert.equal(e.preanswer.at, e.leavingAt);
});

test('away with stages takes preanswer\'s syntax, and refuses a stage off the route', () => {
    const dir = tmp('fankeel-away-');
    task(dir, ['start', '--session', MINE, '--task', 'x', '--route', 'survey,build,verify,land']);
    const out = task(dir, ['away', 'verify', 'land=暫停', '--session', MINE]);
    assert.match(out, /^fankeel — away: verify=Recommended land=暫停$/m);
    assert.deepEqual(entry(dir).preanswer.answers, { verify: 'Recommended', land: '暫停' });
    refused(() => task(dir, ['away', 'audit', '--session', MINE]), /not on this task's route/);
    refused(() => task(dir, ['away', 'verify=Land', '--session', MINE]), /\(Recommended\) option/);
});

test('every stage entry prints the away rule with this task script and session', () => {
    const dir = tmp('fankeel-away-');
    const out = task(dir, ['start', '--session', MINE, '--task', 'x', '--route', 'survey,build']);
    assert.match(out, /^away: .*\bnode \S*task\.js away --session aaaaaaaa-0000-4000-8000-000000000001\b/m);
    assert.match(task(dir, ['stage', 'build', '--session', MINE]), /^away: /m);
    assert.doesNotMatch(out, /Pre-answered:/, 'no pre-answer yet, so PREANSWER_HOLD is absent while the away rule is there');
});

test('task and down clear leavingAt and stopped with the pre-answer', () => {
    const dir = tmp('fankeel-away-');
    task(dir, ['start', '--session', MINE, '--task', 'x']);
    task(dir, ['away', '--session', MINE]);
    const file = path.join(dir, '.fankeel', 'sessions', MINE + '.json');
    fs.writeFileSync(file, JSON.stringify(Object.assign(entry(dir), { stopped: { kind: 'push', command: 'git push', at: 1 } })));
    task(dir, ['task', 'y', '--session', MINE]);
    let e = entry(dir);
    assert.equal(e.leavingAt, undefined);
    assert.equal(e.stopped, undefined);
    assert.equal(e.preanswer, undefined);
    task(dir, ['away', '--session', MINE]);
    fs.writeFileSync(file, JSON.stringify(Object.assign(entry(dir), { stopped: { kind: 'push', command: 'git push', at: 1 } })));
    task(dir, ['down', '--session', MINE]);
    e = entry(dir);
    assert.equal(e.leavingAt, undefined);
    assert.equal(e.stopped, undefined);
});
