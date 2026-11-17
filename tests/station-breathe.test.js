'use strict';
// A session counts as busy only while its own stage is worked on
// (docs/90-agent/plans/2026-10-15-route-dots-breathe.md Task 1).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const registry = require('../lib/registry.js');
const station = require('../lib/station.js');
const tmp = require('./tmp.js');

const SID = 'aaaaaaaa-1111-4111-8111-111111111111';
function busyOf(inflight, stage) {
    const base = tmp('fankeel-breathe-');
    const cfg = path.join(base, 'cfg');
    const r = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(r);
    const now = Date.now();
    registry.writeSession(r, SID, { task: 't', project: 'ws', stage: stage || 'build', route: ['survey', 'build', 'verify'],
        active: true, claims: [], started: new Date(now - 3600e3).toISOString(), updated: new Date(now - 60e3).toISOString(),
        configDir: cfg, inflight });
    fs.writeFileSync(path.join(cfg, 'sessions', process.pid + '.json'), JSON.stringify({
        pid: process.pid, sessionId: SID, cwd: r, startedAt: new Date(now - 3600e3).toISOString(),
        procStart: 0, version: '2.0.0', kind: 'interactive', entrypoint: 'cli', status: 'idle' }));
    const m = station.gather({ configDir: cfg });
    const s = m.registries[0].sessions[0];
    const page = JSON.parse(station.serialize(m, {}).replace(/^window\.STATION = /, '').replace(/;\n$/, ''));
    return [s.busy, page.sessions[0].busy];
}

test('gather and serialize mark a session busy only for a fresh mark on its own stage', () => {
    const t = Date.now();
    assert.deepEqual(busyOf({ stage: 'build', at: t - 60000 }), [true, true]);
    assert.deepEqual(busyOf({ stage: 'build', at: t - 21 * 60000 }), [false, false]);
    assert.deepEqual(busyOf([{ stage: 'plan', at: t - 60000 }, { stage: 'build', at: t - 60000 }]), [true, true]);
    assert.deepEqual(busyOf({ stage: 'plan', at: t - 60000 }), [false, false]);
});
