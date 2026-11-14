'use strict';

// docs/90-agent/plans/2026-11-14-land-log-design.md §1-2.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const registry = require('../lib/registry.js');
const landlog = require('../lib/landlog.js');

const A = 'aaaaaaaa-1111-2222-3333-444444444444';
const B = 'bbbbbbbb-1111-2222-3333-444444444444';

test('begin and done append one line each; state keeps the done and its data', () => {
    const file = path.join(tmp('fankeel-landlog-'), 'task-x', 'land-log.jsonl');
    assert.equal(landlog.begin(file, 'merge', { base: 'b1' }), true);
    landlog.done(file, 'merge', { base: 'b1', sha: 's1' });
    landlog.begin(file, 'version', { from: '0.1.0', to: '0.2.0' });
    const lines = fs.readFileSync(file, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
    assert.deepEqual(lines.map((l) => l.step + ' ' + l.phase), ['merge begin', 'merge done', 'version begin']);
    assert.ok(lines.every((l) => Number.isFinite(Date.parse(l.at))));
    assert.deepEqual(landlog.state(file), {
        merge: { phase: 'done', data: { base: 'b1', sha: 's1' } },
        version: { phase: 'begin', data: { from: '0.1.0', to: '0.2.0' } },
    });
});

test('a torn last line is skipped, and a missing file has no steps', () => {
    const file = path.join(tmp('fankeel-landlog-'), 'land-log.jsonl');
    assert.deepEqual(landlog.state(file), {});
    landlog.done(file, 'record', { anchor: 'r-1' });
    fs.appendFileSync(file, '{"step":"card","pha');
    assert.deepEqual(landlog.state(file), { record: { phase: 'done', data: { anchor: 'r-1' } } });
});

test('a null file is a task with no directory: nothing written, no steps', () => {
    assert.equal(landlog.begin(null, 'merge', {}), false);
    assert.equal(landlog.done(null, 'merge', {}), false);
    assert.deepEqual(landlog.state(null), {});
    assert.equal(landlog.fileFor('/x', { started: 'not a date' }), null);
});

test('the land lock: taken when free, kept by its holder, refused to another while the holder lives', () => {
    const root = tmp('fankeel-landlock-');
    registry.ensureLayout(root);
    registry.writeSession(root, A, { task: 'ship it', stage: 'land', active: true, claims: [],
        started: new Date().toISOString(), updated: new Date().toISOString() });
    assert.deepEqual(landlog.takeLock(root, A), { ok: true });
    assert.equal(landlog.readLock(root).session, A);
    assert.deepEqual(landlog.takeLock(root, A), { ok: true });
    assert.deepEqual(landlog.takeLock(root, B), { ok: false, holder: { session: A, task: 'ship it', stage: 'land' } });
    assert.match(fs.readFileSync(path.join(root, '.fankeel', '.gitignore'), 'utf8'), /^land\.lock$/m);
});

test('an ended holder, or one older than an hour, is taken over; only the holder drops it', () => {
    const root = tmp('fankeel-landlock-');
    registry.ensureLayout(root);
    registry.writeSession(root, A, { task: 'ship it', stage: 'land', active: false, claims: [],
        started: new Date().toISOString(), updated: new Date().toISOString() });
    assert.deepEqual(landlog.takeLock(root, A), { ok: true });
    assert.deepEqual(landlog.takeLock(root, B), { ok: true });
    assert.equal(landlog.readLock(root).session, B);
    registry.writeSession(root, B, { task: 'other', stage: 'land', active: true, claims: [],
        started: new Date().toISOString(), updated: new Date().toISOString() });
    fs.writeFileSync(landlog.lockPath(root), JSON.stringify({ session: B, pid: 1, at: new Date(Date.now() - 2 * 3600e3).toISOString() }) + '\n');
    assert.deepEqual(landlog.takeLock(root, A), { ok: true });
    assert.equal(landlog.dropLock(root, B), false);
    assert.equal(landlog.dropLock(root, A), true);
    assert.equal(landlog.readLock(root), null);
});
