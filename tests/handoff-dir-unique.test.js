'use strict';

// handoff-4: two sessions that start within one second got one
// `task-<stamp>` directory and one land-log between them, because dirFor kept
// `started` only to the second. The earlier keeps the plain name; the later
// gets `-<ms>`.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const { dirFor } = require('../lib/handoff.js');
const landlog = require('../lib/landlog.js');

const A = 'aaaaaaaa-0000-4000-8000-000000000041';
const B = 'aaaaaaaa-0000-4000-8000-000000000042';
const EARLY = '2026-11-16T08:04:06.120Z';
const LATE = '2026-11-16T08:04:06.870Z';

function project(records) {
    const root = tmp('fankeel-dir-unique-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    for (const [id, started] of records) {
        fs.writeFileSync(path.join(root, '.fankeel', 'sessions', id + '.json'), JSON.stringify({ active: true, stage: 'build', started }));
    }
    return root;
}
const build = (root, name) => path.join(root, '.fankeel', 'build', name).replace(/\\/g, '/');

test('two sessions started in one second get two build directories and two land-logs', () => {
    const root = project([[A, EARLY], [B, LATE]]);
    const a = dirFor(root, { started: EARLY });
    const b = dirFor(root, { started: LATE });
    assert.equal(a, build(root, 'task-20261116T080406'));
    assert.equal(b, build(root, 'task-20261116T080406-870'));
    assert.notEqual(landlog.fileFor(root, { started: EARLY }), landlog.fileFor(root, { started: LATE }));
});

test('a session alone in its second keeps the name every existing directory has', () => {
    const root = project([[A, EARLY]]);
    assert.equal(dirFor(root, { started: EARLY }), build(root, 'task-20261116T080406'));
    assert.equal(dirFor(root, { started: '2026-11-16T08:04:06Z' }), build(root, 'task-20261116T080406'), 'no milliseconds: nothing to tell apart');
});

test('an adopted copy with the very same started shares its source\'s directory', () => {
    const root = project([[A, EARLY], [B, EARLY]]);
    assert.equal(dirFor(root, { started: EARLY }), build(root, 'task-20261116T080406'));
});

test('the later session keeps its directory once it exists, after the earlier record is gone', () => {
    const root = project([[A, EARLY], [B, LATE]]);
    const b = dirFor(root, { started: LATE });
    fs.mkdirSync(b, { recursive: true });
    fs.rmSync(path.join(root, '.fankeel', 'sessions', A + '.json'));
    assert.equal(dirFor(root, { started: LATE }), b);
});

test('a root with no sessions directory, and no root, read as before', () => {
    const root = tmp('fankeel-dir-unique-bare-');
    assert.equal(dirFor(root, { started: LATE }), build(root, 'task-20261116T080406'));
    assert.equal(dirFor(null, { started: LATE }), null);
    assert.equal(dirFor(root, { started: 'garbage' }), null);
});
