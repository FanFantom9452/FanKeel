'use strict';
// A project the registry entry names that does not resolve is said on stderr by
// every caller of projectRootsFor, not only the two that used to pass a sink.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const docs = require('../lib/docs.js');
const tmp = require('./tmp.js');

const A = 'aaaaaaaa-1111-2222-3333-444444444444';
const SCRIPTS = path.join(__dirname, '..', 'scripts');
const WARN = /project Missing not found; using /;

function seed() {
    const root = tmp('fankeel-roots-warn-');
    registry.ensureLayout(root);
    registry.writeSession(root, A, { task: 'a task', stage: 'build', route: ['build'], active: true, claims: [], project: 'Missing',
        started: new Date(Date.now() - 60000).toISOString(), updated: new Date().toISOString() });
    return root;
}

function run(script, args) {
    const r = spawnSync(process.execPath, [path.join(SCRIPTS, script), ...args], { encoding: 'utf8' });
    return { out: r.stdout, err: r.stderr };
}

function capture(fn) {
    const real = process.stderr.write;
    let got = '';
    process.stderr.write = (s) => { got += s; return true; };
    try { fn(); } finally { process.stderr.write = real; }
    return got;
}

test('warnOnce writes a message once per process however often it is called', () => {
    const got = capture(() => { docs.warnOnce('once-xyz'); docs.warnOnce('once-xyz'); docs.warnOnce('other-xyz'); });
    assert.equal(got, 'once-xyz\nother-xyz\n');
});

test('context.js show says an unresolved project on stderr', () => {
    const r = run('context.js', ['show', '--session', A, '--root', seed()]);
    assert.match(r.err, WARN);
    assert.doesNotMatch(r.out, WARN);
});

test('suite.js --check says an unresolved project on stderr', () => {
    const r = run('suite.js', ['--check', '--session', A, '--root', seed()]);
    assert.match(r.err, WARN);
    assert.doesNotMatch(r.out, WARN);
});

test('task.js profile says an unresolved --project on stderr', () => {
    const r = run('task.js', ['profile', '--root', seed(), '--project', 'Missing']);
    assert.match(r.err, WARN);
    assert.doesNotMatch(r.out, WARN);
});

test('profile.profileFor says an unresolved project on stderr', () => {
    const root = seed();
    const got = capture(() => require('../lib/profile.js').profileFor(root, { project: 'Missing' }));
    assert.match(got, /project Missing not found/);
});

test('detail.tasksOf says an unresolved project on stderr', () => {
    const root = seed();
    const got = capture(() => require('../lib/detail.js').tasksOf(root, { project: 'Missing', claims: ['docs/plans/x.md'] }, []));
    assert.match(got, /project Missing not found/);
});
