'use strict';

// station-77: a row whose entry carries a hook-recorded `usage` and has no
// transcript anywhere is priced from it, not left at $0.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const registry = require('../lib/registry.js');
const station = require('../lib/station.js');
const prices = require('../lib/prices.js');
const tmp = require('./tmp.js');

const ID = 'b1111111-1111-4111-8111-111111111111';

test('a session with no transcript is priced from the usage its hook recorded', () => {
    const base = tmp('fankeel-hook-usage-');
    const cfg = path.join(base, 'cfg');
    const ws = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    fs.mkdirSync(path.join(cfg, 'projects'), { recursive: true });
    registry.ensureLayout(ws);
    const models = { 'claude-sonnet-5-5': { input: 1000000, output: 100000, cacheRead: 2000000, cacheWrite5m: 50000, cacheWrite1h: 0 } };
    const now = new Date().toISOString();
    registry.writeSession(ws, ID, {
        task: 'cli turn', stage: 'build', route: ['survey', 'build'], active: false, claims: [], started: now, updated: now,
        configDir: cfg, ended: { at: now, reason: 'exit' },
        usage: { requests: 2, models, wakes: 0, source: 'hook', ids: ['a', 'b'] },
    });
    const model = station.gather({ configDir: cfg, roots: [ws], cwd: base });
    const row = model.registries.flatMap((r) => r.sessions).find((s) => s.sessionId === ID);
    const expected = prices.costOf(models).usd;
    assert.ok(expected > 0, 'the fixture model is priced');
    assert.equal(row.cost.usd, expected);
    assert.deepEqual(row.cost.priced, ['claude-sonnet-5-5']);
});
