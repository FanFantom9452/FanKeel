'use strict';
// Plan 2026-11-18-station-rework-h2-data Task 2, design §0: the KPI tiles' sparklines
// (`series`, the last 14 local days) and each account's 5h run-out time (`out5`).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const registry = require('../lib/registry.js');
const station = require('../lib/station.js');
const quota = require('../lib/quota.js');
const tmp = require('./tmp.js');

const IDS = ['eeeeeeee-0001-4000-8000-000000000001', 'eeeeeeee-0002-4000-8000-000000000002', 'eeeeeeee-0003-4000-8000-000000000003'];
const parse = (js) => JSON.parse(js.replace(/^window\.STATION = /, '').replace(/;\n$/, ''));
const local = (d, h) => new Date(2026, 10, d, h, 0, 0).getTime();
const NOW = local(18, 15);

// Three registry entries; each test then sets the rows' times, stages and spend on
// the gathered model, so the days are fixed whatever the clock says.
function model() {
    const base = tmp('fankeel-series-');
    const cfg = path.join(base, 'cfg');
    const r = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(r);
    const iso = new Date(Date.now() - 60e3).toISOString();
    for (const id of IDS) {
        registry.writeSession(r, id, { task: 't', project: 'ws', stage: 'build', route: ['survey', 'build', 'land'], active: false, claims: [],
            started: iso, updated: iso, configDir: cfg });
    }
    const m = station.gather({ configDir: cfg, roots: [r], details: false, desktopRoots: [] });
    m.generatedAt = new Date(NOW).toISOString();
    const row = (id) => m.registries[0].sessions.find((s) => s.sessionId === id);
    Object.assign(row(IDS[0]), { stage: 'land', state: 'down', started: new Date(local(17, 9)).toISOString(), updated: local(18, 10),
        detail: { days: [{ day: '2026-11-18', usd: 0.5, who: 'main' }] } });
    Object.assign(row(IDS[1]), { stage: 'build', state: 'live', started: new Date(local(18, 8)).toISOString(), updated: local(18, 14),
        detail: { days: [{ day: '2026-11-18', usd: 1.25, who: 'main' }, { day: '2026-11-17', usd: 2.5, who: 'agent' }, { day: '2026-11-01', usd: 9, who: 'main' }] } });
    Object.assign(row(IDS[2]), { stage: 'land', state: 'down', started: new Date(local(4, 9)).toISOString(), updated: local(4, 12), detail: null });
    return { m, root: r };
}

test('series is the last 14 local days, oldest first, every array as long as days', () => {
    const { m } = model();
    const s = parse(station.serialize(m, {})).series;
    assert.equal(s.days.length, 14);
    assert.equal(s.days[0], '2026-11-05');
    assert.equal(s.days[13], '2026-11-18');
    for (const k of ['landed', 'usd', 'sessions']) assert.equal(s[k].length, 14, k);
});

test('landed counts a session ended at land on the day it last updated; one outside the 14 days is out', () => {
    const { m } = model();
    const s = parse(station.serialize(m, {})).series;
    assert.equal(s.landed[13], 1);
    assert.equal(s.landed.reduce((a, b) => a + b, 0), 1);
});

test('usd adds every session\'s spend rows by day and drops days outside the window', () => {
    const { m } = model();
    const s = parse(station.serialize(m, {})).series;
    assert.equal(s.usd[13], 1.75);
    assert.equal(s.usd[12], 2.5);
    assert.equal(s.usd.reduce((a, b) => a + b, 0), 4.25);
});

test('sessions counts the sessions started each day', () => {
    const { m } = model();
    const s = parse(station.serialize(m, {})).series;
    assert.equal(s.sessions[13], 1);
    assert.equal(s.sessions[12], 1);
    assert.equal(s.sessions.reduce((a, b) => a + b, 0), 2);
});

test('a project station.hide hides is left out of the series', () => {
    const { m } = model();
    const r = m.registries[0];
    // The rows carry project 'ws', keyed root/ws (pkeyOf): that project's profile hides them.
    r.profiles = Object.assign({}, r.profiles, { [path.join(r.root, 'ws')]: { values: { 'station.hide': true }, sources: {}, unreadable: [] } });
    const s = parse(station.serialize(m, {})).series;
    assert.deepEqual([s.landed, s.usd, s.sessions].map((a) => a.reduce((x, y) => x + y, 0)), [0, 0, 0]);
    assert.equal(s.days.length, 14);
});

// One account's limits readings, five-hour line as given, relative to the real clock:
// quotaOf and forecast5h read the readings' own times.
function limits(fives, fiveResetsIn) {
    const base = tmp('fankeel-out5-');
    const cfg = path.join(base, 'cfg');
    const r = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(r);
    const now = Date.now();
    registry.writeSession(r, IDS[0], { task: 't', project: 'ws', stage: 'build', route: ['build'], active: false, claims: [],
        started: new Date(now - 3600e3).toISOString(), updated: new Date(now - 60e3).toISOString(), configDir: cfg });
    const mins = [50, 20, 2];
    const rows = fives.map((five, i) => JSON.stringify({ at: new Date(now - mins[i] * 60e3).toISOString(), task: 't', stage: 'build',
        five, fiveResets: new Date(now + fiveResetsIn).toISOString(), seven: 20, sevenResets: new Date(now + 3 * 864e5).toISOString(), account: 'uuid-1' }));
    fs.mkdirSync(path.join(r, '.fankeel', 'build', 'limits'), { recursive: true });
    fs.writeFileSync(path.join(r, '.fankeel', 'build', 'limits', IDS[0] + '.jsonl'), rows.join('\n') + '\n');
    const m = station.gather({ configDir: cfg, roots: [r], details: false, desktopRoots: [] });
    return { m, root: r, fiveResets: now + fiveResetsIn };
}

test('out5 is forecast5h\'s run-out time for the account\'s own readings', () => {
    const { m, root, fiveResets } = limits([40, 55, 70], 3 * 3600e3);
    const a = parse(station.serialize(m, {})).quota.accounts[0];
    const nowMs = Date.parse(m.generatedAt);
    const rows = quota.accountsOf(quota.limitsRows([root])).accounts[0].rows;
    assert.equal(typeof a.out5, 'number');
    assert.equal(a.out5, quota.forecast5h(rows, quota.stepsOf(rows, 'five', nowMs)).out);
    assert.ok(a.out5 > nowMs && a.out5 < fiveResets, 'climbing 30 points an hour from 70 runs out before the reset');
});

test('a flat 5h line has no out5', () => {
    const { m } = limits([40, 40, 40], 3 * 3600e3);
    assert.equal(parse(station.serialize(m, {})).quota.accounts[0].out5, null);
});

test('a 5h line that resets before it reaches 100 has no out5', () => {
    const { m } = limits([40, 55, 70], 5 * 60e3);
    assert.equal(parse(station.serialize(m, {})).quota.accounts[0].out5, null);
});

test('accountQuota carries out5 too, for scripts/weekly.js', () => {
    const { m } = limits([40, 55, 70], 3 * 3600e3);
    assert.equal(typeof station.accountQuota(m).accounts[0].out5, 'number');
});
