'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const ends = require('../lib/agentends.js');

const NOW = Date.parse('2026-11-18T00:00:00.000Z');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'fk-agentends-'));

// docs/90-agent/todo/pane-26.md: KEEP = 200 pushed the oldest of 362 stops out, and they read as running again.
test('362 stops are all kept: none is pushed out and read as running again', () => {
    const root = tmp();
    for (let i = 0; i < 362; i++) ends.markEnded(root, 's1', 'a' + i, NOW - i * 1000);
    assert.equal(Object.keys(ends.readEnds(root, 's1')).length, 362);
});

test('a stop older than KEEP_MS before the newest goes on the next write', () => {
    const root = tmp();
    ends.markEnded(root, 's1', 'old', NOW - ends.KEEP_MS - 1);
    ends.markEnded(root, 's1', 'new', NOW);
    assert.deepEqual(Object.keys(ends.readEnds(root, 's1')), ['new']);
    assert.equal(ends.KEEP_MS, 7 * 24 * 3600000);
});

test('STALL_MS is ten minutes, and hooks/pane-agents.ts holds the same number', async () => {
    assert.equal(ends.STALL_MS, 600000);
    const m = await import(pathToFileURL(path.join(__dirname, '..', 'hooks', 'pane-agents.ts')).href);
    assert.equal(m.STALL_MS, ends.STALL_MS);
});
