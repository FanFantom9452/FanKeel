'use strict';
// docs/90-agent/todo/ask-2.md: judge.js open leaves an ask entry with no
// task; task.js start and adopt take it over rather than refusing it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
const JUDGE = path.join(__dirname, '..', 'scripts', 'judge.js');
const A = 'aaaaaaaa-2222-4222-8222-222222222222';
const B = 'bbbbbbbb-2222-4222-8222-222222222222';

function env(dir) {
    return Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: path.join(dir, 'cfg') });
}
function task(dir, args) {
    return execFileSync(process.execPath, [TASK, ...args, '--root', dir, '--claude-dir', path.join(dir, 'cfg')],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: env(dir) });
}
function judgeOpen(dir, id) {
    return execFileSync(process.execPath, [JUDGE, 'open', '--session', id, '--root', dir],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: env(dir) });
}
function activeEntries(dir) {
    const sessions = path.join(dir, '.fankeel', 'sessions');
    return fs.readdirSync(sessions).filter((n) => n.endsWith('.json'))
        .map((n) => JSON.parse(fs.readFileSync(path.join(sessions, n), 'utf8')))
        .filter((d) => d.active === true);
}

test('start takes over this session\'s ask entry: one active entry, at the route\'s first stage', () => {
    const dir = tmp('fankeel-ask-adopt-');
    assert.match(judgeOpen(dir, A), /opened ask entry/);
    assert.equal(registry.readSession(dir, A).stage, 'ask');
    const out = task(dir, ['start', '--session', A, '--task', 'the real task', '--route', 'build,verify']);
    assert.match(out, /^fankeel — started, at build/);
    const live = activeEntries(dir);
    assert.equal(live.length, 1);
    assert.equal(live[0].stage, 'build');
    assert.equal(live[0].task, 'the real task');
    assert.notEqual(live[0].class, 'ask');
});

test('adopt into a session holding an ask entry takes the task over', () => {
    const dir = tmp('fankeel-ask-adopt-');
    task(dir, ['start', '--session', A, '--task', 'handed on', '--route', 'build,verify']);
    judgeOpen(dir, B);
    task(dir, ['adopt', A, '--session', B]);
    assert.equal(registry.readSession(dir, B).task, 'handed on');
    assert.equal(registry.readSession(dir, B).stage, 'build');
    assert.equal(registry.readSession(dir, A).active, false);
});

test('an ask entry has no task to adopt', () => {
    const dir = tmp('fankeel-ask-adopt-');
    judgeOpen(dir, A);
    assert.throws(() => task(dir, ['adopt', A, '--session', B]),
        (e) => /is still at ask: it has no task to adopt/.test(String(e.stdout)));
});
