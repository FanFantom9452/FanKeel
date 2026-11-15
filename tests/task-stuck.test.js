'use strict';

// docs/90-agent/plans/2026-11-16-away-stuck-design.md §5: `task.js stuck` is
// the loud stop — where the task is stuck and the line the user has to type,
// recorded by: 'model', then the turn ends.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');

const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
const MINE = 'aaaaaaaa-0000-4000-8000-0000000000b2';

function run(dir, args) {
    const cfg = path.join(dir, 'cfg');
    return spawnSync(process.execPath, [TASK, ...args, '--root', dir, '--claude-dir', cfg],
        { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
}
function ok(dir, args) {
    const r = run(dir, args);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    return r.stdout;
}
const entry = (dir) => JSON.parse(fs.readFileSync(path.join(dir, '.fankeel', 'sessions', MINE + '.json'), 'utf8'));

function started() {
    const dir = tmp('fankeel-task-stuck-');
    ok(dir, ['start', '--session', MINE, '--task', 'x', '--route', 'plan,build,verify,land']);
    return dir;
}

test('stuck records why, run and by: model, and prints one line', () => {
    const dir = started();
    assert.equal(ok(dir, ['stuck', 'rm src/old.js 被擋', '--run', 'rm src/old.js', '--session', MINE]), '已記下，結束這個回合\n');
    const s = entry(dir).stuck;
    assert.equal(s.length, 1);
    assert.equal(s[0].why, 'rm src/old.js 被擋');
    assert.equal(s[0].run, 'rm src/old.js');
    assert.equal(s[0].by, 'model');
    assert.equal(typeof s[0].at, 'string');
});

test('stuck with no --run stores run null; a second goes after the first', () => {
    const dir = started();
    ok(dir, ['stuck', 'first', '--session', MINE]);
    ok(dir, ['stuck', 'second', 'one', '--session', MINE]);
    const s = entry(dir).stuck;
    assert.deepEqual(s.map((e) => e.why), ['first', 'second one']);
    assert.equal(s[0].run, null);
});

test('stuck with no why exits 1 and prints its usage', () => {
    const dir = started();
    const r = run(dir, ['stuck', '--session', MINE]);
    assert.equal(r.status, 1);
    assert.match(r.stdout, /stuck "<why>" \[--run "<the command>"\] --session <id>/);
    assert.equal(entry(dir).stuck, undefined);
});

test('stuck on a stood-down entry exits 1 and writes nothing', () => {
    const dir = started();
    ok(dir, ['down', '--session', MINE]);
    const r = run(dir, ['stuck', 'late', '--session', MINE]);
    assert.equal(r.status, 1);
    assert.equal(entry(dir).stuck, undefined);
});

test('--run with no value is refused like every string flag', () => {
    const dir = started();
    const r = run(dir, ['stuck', 'why', '--session', MINE, '--run']);
    assert.equal(r.status, 1);
    assert.match(r.stdout, /--run needs a value/);
});

test('help lists stuck', () => {
    assert.match(ok(tmp('fankeel-task-stuck-help-'), ['help']), /^ {2}stuck "<why>" \[--run "<cmd>"\]/m);
});

test('a new task drops the old task\'s stuck list', () => {
    const dir = started();
    ok(dir, ['stuck', 'old', '--session', MINE]);
    ok(dir, ['task', 'y', '--session', MINE]);
    assert.equal(entry(dir).stuck, undefined);
});

// A stale count of 2 would release the next task's first nudge (lib/stop.js nudgeStep).
test('a new task drops the old task\'s nudge count', () => {
    const dir = started();
    const file = path.join(dir, '.fankeel', 'sessions', MINE + '.json');
    fs.writeFileSync(file, JSON.stringify(Object.assign(entry(dir), { nudge: { count: 2, stage: 'plan', head: 'abc' } })));
    ok(dir, ['task', 'y', '--session', MINE]);
    assert.equal(entry(dir).nudge, undefined);
});
