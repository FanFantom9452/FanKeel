'use strict';
// aliveOthers counts the other live, fresh active entries; halveFor halves the
// worker count when there are any (TODO suite-5, judgement 2026-11-09-parallel-session-contention).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const suite = require('../lib/suite.js');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const SELF = '5e1f0000-aaaa-bbbb';
const NOW = new Date().toISOString();
const entry = (extra) => ({ task: 't', stage: 'build', active: true, started: NOW, updated: NOW, ...extra });

function world(others) {
    const dir = tmp('fankeel-halve-');
    process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-halve-cfg-');
    fs.mkdirSync(path.join(process.env.CLAUDE_CONFIG_DIR, 'sessions'), { recursive: true });
    registry.writeSession(dir, SELF, entry());
    for (const [id, data] of Object.entries(others)) registry.writeSession(dir, id, entry(data));
    return dir;
}

test('aliveOthers leaves out the caller and counts each other active entry', () => {
    assert.equal(suite.aliveOthers(world({}), SELF).length, 0);
    const dir = world({ 'abcdef12-0001': {}, 'abcdef12-0002': {} });
    assert.deepEqual(suite.aliveOthers(dir, SELF).map((o) => o.sessionId).sort(), ['abcdef12-0001', 'abcdef12-0002']);
});

test('aliveOthers leaves out an entry that is not active or has gone stale', () => {
    const old = new Date(Date.now() - 13 * 3600e3).toISOString();
    const dir = world({ 'abcdef12-0001': { active: false }, 'abcdef12-0002': { updated: old }, 'abcdef12-0003': {} });
    assert.deepEqual(suite.aliveOthers(dir, SELF).map((o) => o.sessionId), ['abcdef12-0003']);
});

test('aliveOthers ignores an entry file that does not parse, and does not throw', () => {
    const dir = world({ 'abcdef12-0003': {} });
    fs.writeFileSync(registry.sessionPath(dir, 'abcdef12-0004'), '{ not json');
    let got;
    assert.doesNotThrow(() => { got = suite.aliveOthers(dir, SELF); });
    assert.deepEqual(got.map((o) => o.sessionId), ['abcdef12-0003']);
});

test('halveFor halves what was asked, or node\'s default of one fewer than the cores, and never goes below 1', () => {
    assert.equal(suite.halveFor(null, 0, 8), null);
    assert.equal(suite.halveFor(16, 0, 8), 16);
    assert.equal(suite.halveFor(16, 2, 8), 8);
    assert.equal(suite.halveFor(5, 1, 8), 2);
    assert.equal(suite.halveFor(1, 3, 8), 1);
    assert.equal(suite.halveFor(null, 1, 64), 31);
    assert.equal(suite.halveFor(null, 1, 1), 1);
});
