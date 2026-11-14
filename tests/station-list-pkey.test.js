'use strict';
// station-100: a project the registry's list (.fankeel/projects.json,
// lib/projects.js) puts outside the root has its docs and todos keyed by its
// own absolute path (pkeyFor). Its sessions name it by the list's name, and
// have to land on that same key: the project page finds them by it and
// `station.hide` hides by it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const station = require('../lib/station.js');
const registry = require('../lib/registry.js');
const profile = require('../lib/profile.js');
const detail = require('../lib/detail.js');
const { posix } = require('../lib/tracked.js');
const tmp = require('./tmp.js');

const parse = (text) => JSON.parse(text.replace(/^window\.STATION = /, '').replace(/;\n$/, ''));

// ---- a hand-built model ----------------------------------------------------

const ROOT = path.join('C:', 'fake', 'root1');
const OUT = path.join('C:', 'fake', 'elsewhere', 'outside');
const A = '33333333-0000-4000-8000-00000000000a';
const B = '33333333-0000-4000-8000-00000000000b';

function session(id, project) {
    return {
        sessionId: id, project, task: 't', state: 'down', unknown: false,
        stage: 'build', route: [], step: 0, steps: 0,
        started: new Date(0).toISOString(), updated: 0, ended: null, model: null,
        burn: null, clock: null, waited: null, cost: null, agentCost: null, agents: null,
        stages: [], claims: [], notes: [], next: null, guard: '', backtracks: 0, detail: null,
    };
}

const entry = (hide) => ({ values: hide ? { 'station.hide': true } : {}, sources: {}, unreadable: [] });

function model(hide, withList) {
    const r = {
        root: ROOT, gone: false, unreadable: 0, build: [], mapAt: null,
        sessions: [session(A, 'outside'), session(B, 'inside')],
        profiles: { [ROOT]: entry(false), [OUT]: entry(hide) },
        docs: [{ pkey: posix(OUT) }],
        todos: [{ pkey: posix(OUT), mode: 'folder', folder: 'docs/90-agent/todo', open: [], done: [] }],
    };
    if (withList) r.list = [{ name: 'outside', path: OUT, purpose: '', kind: '', remote: null }];
    return {
        generatedAt: new Date(0).toISOString(), configDir: '', pricesVerified: 'n/a', scanStats: null,
        machineProfile: { values: {}, sources: {}, unreadable: [] },
        registries: [r],
    };
}

test('a listed project outside the root: its session, docs and todos carry one key', () => {
    const data = parse(station.serialize(model(false, true), {}));
    const s = data.sessions.find((x) => x.id === A);
    assert.ok(s, 'the session reached serialize');
    assert.equal(s.pkey, posix(OUT));
    assert.equal(data.projects[0].docs[0].pkey, s.pkey);
    assert.equal(data.projects[0].todos[0].pkey, s.pkey);
});

test('a project name the list does not carry keeps root/<project>', () => {
    const data = parse(station.serialize(model(false, true), {}));
    assert.equal(data.sessions.find((x) => x.id === B).pkey, ROOT + '/inside');
});

test('station.hide on the listed project hides its session as well as its docs and todos', () => {
    const m = model(true, true);
    assert.ok(station.hiddenPkeys(m).has(posix(OUT)));
    const data = parse(station.serialize(m, {}));
    assert.ok(!data.sessions.some((x) => x.id === A), 'the hidden session reached serialize');
    assert.ok(data.sessions.some((x) => x.id === B), 'the other session went with it');
    assert.deepEqual(data.projects[0].docs, []);
    assert.deepEqual(data.projects[0].todos, []);
});

test('with no list the key is root/<project>, as before the list existed', () => {
    const data = parse(station.serialize(model(false, false), {}));
    assert.equal(data.sessions.find((x) => x.id === A).pkey, ROOT + '/outside');
});

// ---- a real registry on disk, through gather and write ----------------------

function fixture(hide) {
    const base = tmp('fankeel-station-list-');
    const cfg = path.join(base, 'cfg');
    const root = path.join(base, 'ws');
    const outside = path.join(base, 'outside');
    registry.ensureLayout(root);
    fs.mkdirSync(outside, { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'projects.json'), JSON.stringify({ projects: [{ name: 'outside', path: outside }] }));
    const now = Date.now();
    const at = (ms) => new Date(ms).toISOString();
    registry.writeSession(root, A, { task: 'outside', project: 'outside', stage: 'build',
        route: ['survey', 'build'], active: false, claims: [], started: at(now - 3600e3), updated: at(now), configDir: cfg });
    if (hide) {
        const w = profile.write(profile.projectFile(outside), 'station.hide', 'true');
        assert.equal(w.ok, true, w.reason);
    }
    // a cache so write() reaches the branch that writes a detail file
    const file = detail.cachePath(cfg, A);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify({ v: 2, days: [], spans: [], peak: 0 }));
    return { cfg, root, outside };
}

test('write(): a session naming a listed project outside the root is keyed by that project\'s path', () => {
    const f = fixture(false);
    station.write({ configDir: f.cfg, root: f.root });
    const data = parse(fs.readFileSync(path.join(f.cfg, 'fankeel', 'station', 'station-data.js'), 'utf8'));
    const s = data.sessions.find((x) => x.id === A);
    assert.ok(s, 'the session is on the page');
    assert.equal(s.pkey, posix(path.resolve(f.root, f.outside)));
});

test('write(): station.hide on that project leaves its session off the page, the counts and the detail files', () => {
    const f = fixture(true);
    const out = station.write({ configDir: f.cfg, root: f.root });
    assert.equal(out.live + out.stale + out.down, 0, 'the hidden session was tallied');
    assert.equal(out.hidden, 1);
    assert.equal(fs.existsSync(path.join(f.cfg, 'fankeel', 'station', 'detail', A + '.js')), false);
    const data = parse(fs.readFileSync(path.join(f.cfg, 'fankeel', 'station', 'station-data.js'), 'utf8'));
    assert.ok(!data.sessions.some((x) => x.id === A));
});

// ---- the two other places that hide by key -----------------------------------

test('station --json: station.hide on a listed project outside the root drops its sessions', () => {
    const f = fixture(true);
    registry.writeSession(f.root, B, { task: 'inside', project: 'inside', stage: 'build',
        route: ['survey', 'build'], active: false, claims: [], started: new Date().toISOString(), updated: new Date().toISOString(), configDir: f.cfg });
    const out = require('node:child_process').execFileSync(process.execPath,
        [path.join(__dirname, '..', 'scripts', 'station.js'), '--json'],
        { cwd: f.root, encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: f.cfg }) });
    const ids = JSON.parse(out).registries.flatMap((r) => r.sessions.map((s) => s.sessionId));
    assert.ok(ids.includes(B), 'the unhidden session stays');
    assert.ok(!ids.includes(A), 'the hidden project\'s session is gone');
});

test('mobile rows: station.hide on a listed project outside the root drops its sessions', () => {
    const mobile = require('../lib/mobile.js');
    const f = fixture(true);
    const m = station.gather({ configDir: f.cfg, root: f.root, details: false });
    assert.ok(m.registries.some((r) => r.sessions.some((s) => s.sessionId === A)), 'gather carries the session');
    for (const s of m.registries[0].sessions) s.ended = { at: new Date().toISOString() };
    const hidden = station.hiddenPkeys(m);
    assert.ok(!JSON.stringify(mobile.mobileModel(m, Date.now(), 'h', hidden, null)).includes(A));
    assert.ok(JSON.stringify(mobile.mobileModel(m, Date.now(), 'h', new Set(), null)).includes(A), 'unhidden, the same model shows it');
});
