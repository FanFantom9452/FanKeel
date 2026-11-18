'use strict';
// Plan 2026-11-18-station-rework-h2-data Task 2, mockup-projects.html proj-gates: each
// project row carries every gate still open in it, longest wait first.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const registry = require('../lib/registry.js');
const station = require('../lib/station.js');
const tmp = require('./tmp.js');

const A = 'ffffffff-0001-4000-8000-000000000001';
const B = 'ffffffff-0002-4000-8000-000000000002';
const C = 'ffffffff-0003-4000-8000-000000000003';
const D = 'ffffffff-0004-4000-8000-000000000004';
const parse = (js) => JSON.parse(js.replace(/^window\.STATION = /, '').replace(/;\n$/, ''));
const NOW = Date.parse('2026-11-18T07:00:00.000Z');

function model() {
    const base = tmp('fankeel-project-gates-');
    const cfg = path.join(base, 'cfg');
    const r = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(r);
    const iso = new Date(Date.now() - 60e3).toISOString();
    for (const id of [A, B, C, D]) {
        registry.writeSession(r, id, { task: 't', project: 'ws', stage: 'plan', route: ['survey', 'plan', 'build'], active: true, claims: [],
            started: iso, updated: iso, configDir: cfg });
    }
    const m = station.gather({ configDir: cfg, roots: [r], details: false, desktopRoots: [] });
    m.generatedAt = new Date(NOW).toISOString();
    const row = (id) => m.registries[0].sessions.find((s) => s.sessionId === id);
    Object.assign(row(A), { state: 'live', stage: 'plan', gateAt: NOW - 600e3 });
    Object.assign(row(B), { state: 'stale', stage: 'survey', gateAt: NOW - 3600e3 });
    Object.assign(row(C), { state: 'down', stage: 'design', gateAt: NOW - 7200e3 });
    Object.assign(row(D), { state: 'live', stage: 'build', gateAt: null });
    return m;
}

test('a project lists every open gate, longest wait first', () => {
    const page = parse(station.serialize(model(), {}));
    assert.deepEqual(page.projects[0].gates, [
        { session: B, stage: 'survey', waitMs: 3600e3 },
        { session: A, stage: 'plan', waitMs: 600e3 },
    ]);
});

test('a down session\'s leftover gateAt and a session with none are not gates', () => {
    const ids = parse(station.serialize(model(), {})).projects[0].gates.map((g) => g.session);
    assert.ok(!ids.includes(C));
    assert.ok(!ids.includes(D));
});

test('a gate stamped after the page was read waits 0, not a negative time', () => {
    const m = model();
    m.registries[0].sessions.find((s) => s.sessionId === A).gateAt = NOW + 5000;
    const g = parse(station.serialize(m, {})).projects[0].gates.find((x) => x.session === A);
    assert.equal(g.waitMs, 0);
});

test('a project station.hide hides has no gates', () => {
    const m = model();
    const r = m.registries[0];
    // The rows carry project 'ws', keyed root/ws (pkeyOf): that project's profile hides them.
    r.profiles = Object.assign({}, r.profiles, { [path.join(r.root, 'ws')]: { values: { 'station.hide': true }, sources: {}, unreadable: [] } });
    assert.deepEqual(parse(station.serialize(m, {})).projects[0].gates, []);
});

test('a registry marked gone has no gates', () => {
    const m = model();
    m.registries[0].gone = true;
    m.registries[0].sessions = [];
    assert.deepEqual(parse(station.serialize(m, {})).projects[0].gates, []);
});
