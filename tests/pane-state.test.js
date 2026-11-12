'use strict';
// pane-20: hooks/pane.ts writes what the Pane draws to .fankeel/build/pane/<session>.json —
// statusRows at 60 columns, every block open, nothing dropped, and the away record whole —
// and lib/panestate.js reads it back for the station's session page.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const panestate = require('../lib/panestate.js');
const tmp = require('./tmp.js');

// The engine gives a hooks module the global `h`; under node it is this.
globalThis.h = (tag, props, ...children) => ({ tag, props: props || {}, children: children.flat() });
const hook = (name) => import(pathToFileURL(path.join(__dirname, '..', 'hooks', name)).href);

const ID = 'abcdef12-0000-4000-8000-000000000001';
const ROOT = 'F:/proj';
const T0 = Date.parse('2026-11-13T09:00:00.000Z');
const AWAY = { task: 'pane task', stage: 'build', class: 'bounded', active: true, guard: 'deny', route: ['plan', 'build', 'land'],
    started: '2026-11-13T08:00:00.000Z', claims: ['a.js'], leavingAt: T0 - 25 * 60e3,
    preanswered: { 'plan→build': { label: 'Go (Recommended)' }, 'build→verify': { label: 'Go (Recommended)' } },
    stopped: [{ kind: 'delete', command: 'rm -rf dist' }, { kind: 'push', command: 'git push origin main' }] };
const PANE_PATH = ROOT + '/.fankeel/build/pane/' + ID + '.json';
const textOf = (rows) => rows.map((r) => ({ block: r.block, text: r.segs.map((s) => s.text).join('') }));

// tests/pane.test.js fake(), cut to what a tick reads; `writes` counts every $.fs.write by path.
function fake(entry) {
    const store = { [ROOT + '/.fankeel/sessions/' + ID + '.json']: JSON.stringify(entry) };
    const writes = {};
    const log = { ticks: [], now: T0 };
    const stat = (p) => ({ kind: 'file', size: String(store[p]).length, mtimeMs: 1, isLink: false });
    const $ = {
        plugin: { root: 'F:/plugin', name: 'fankeel' },
        session: {
            id: async () => ID,
            root: async () => ROOT + '/sub',
            usage: async () => ({ startedAt: 0, context: { tokens: 1000, window: 1000000, percent: 0 }, rateLimits: [] }),
            surfaces: async () => ['terminal'],
            surface: async () => 'terminal',
            model: async () => null,
        },
        env: { get: async () => undefined },
        fs: {
            exists: async (p) => Object.keys(store).some((k) => k === p || k.startsWith(p + '/')),
            read: async (p) => store[p],
            write: async (p, text) => { store[p] = text; writes[p] = (writes[p] || 0) + 1; },
            stat: async (p) => {
                if (!(p in store)) throw new Error('ENOENT ' + p);
                return stat(p);
            },
            list: async (dir) => {
                const below = Object.keys(store).filter((p) => p.startsWith(dir + '/')).map((p) => p.slice(dir.length + 1));
                const dirs = [...new Set(below.filter((n) => n.includes('/')).map((n) => n.split('/')[0]))]
                    .map((name) => ({ name, kind: 'directory', size: 0, mtimeMs: 1, isLink: false }));
                return [...below.filter((n) => !n.includes('/')).map((n) => Object.assign({ name: n }, stat(dir + '/' + n))), ...dirs];
            },
        },
        clock: { now: async () => log.now, every: (ms, fn) => { log.ticks.push({ ms, fn }); return { cancel() {} }; } },
        command: { register: async (c) => ({ command: c.name }) },
        ui: {
            open: async () => ({ isPlaced: true }),
            close: async () => {},
            panes: async () => [],
            toast: () => {},
            invalidate: () => {},
            log: () => {},
            resolve: () => ({ Box: 'Box', Text: 'Text', Button: 'Button' }),
        },
    };
    return { $, log, store, writes };
}

// One tick of hooks/pane.ts on `entry`: the store after it, and the write counts.
async function ticked(entry, times) {
    const { register } = await hook('pane.ts');
    const hooks = {};
    register((event, a, b) => { if (!hooks[event]) hooks[event] = typeof a === 'function' ? a : b; });
    const f = fake(entry);
    await hooks['session.start'](f.$, {}, async () => ({}));
    for (let i = 0; i < (times || 1); i++) await f.log.ticks[0].fn();
    return f;
}

const INPUT = { id: ID, entry: AWAY, others: [], plan: null, cols: 30, room: 3, now: T0, folded: { route: true }, station: 'http://127.0.0.1:28888/' };

test('paneRecord is statusRows at 60 columns, every block open, nothing dropped, and the away record whole', async () => {
    const { paneRecord, PANE_COLS } = await hook('pane.ts');
    const { statusRows } = await hook('pane-status.ts');
    assert.equal(PANE_COLS, 60);
    const rec = paneRecord(INPUT, T0);
    assert.equal(rec.v, 1);
    assert.equal(rec.id, ID);
    assert.equal(rec.at, T0);
    assert.equal(rec.cols, 60);
    assert.deepEqual(rec.rows, textOf(statusRows(Object.assign({}, INPUT, { cols: 60, room: Number.MAX_SAFE_INTEGER, folded: {} }))));
    assert.ok(rec.rows.filter((r) => r.block === 'away').length >= 3, 'the away block is not in the record');
    assert.ok(!rec.rows.some((r) => /▸/.test(r.text)), 'a block was written folded');
    assert.deepEqual(rec.away, { since: AWAY.leavingAt, passed: ['plan→build', 'build→verify'],
        stopped: [{ kind: 'delete', command: 'rm -rf dist' }, { kind: 'push', command: 'git push origin main' }] });
});

test('paneRecord: no leavingAt is away null; an older single stopped object is a list of one', async () => {
    const { paneRecord } = await hook('pane.ts');
    const here = Object.assign({}, AWAY);
    delete here.leavingAt;
    assert.equal(paneRecord(Object.assign({}, INPUT, { entry: here }), T0).away, null);
    const old = Object.assign({}, AWAY, { stopped: { kind: 'delete', command: 'rm x' }, preanswered: undefined });
    assert.deepEqual(paneRecord(Object.assign({}, INPUT, { entry: old }), T0).away, { since: AWAY.leavingAt, passed: [], stopped: [{ kind: 'delete', command: 'rm x' }] });
});

test('a tick writes the record to .fankeel/build/pane/<session>.json, and a tick that draws nothing new writes nothing', async () => {
    const f = await ticked(AWAY, 3);
    assert.ok(PANE_PATH in f.store, 'no Pane file after a tick; written: ' + Object.keys(f.writes).join(', '));
    assert.equal(f.writes[PANE_PATH], 1, 'the Pane file was written again with nothing changed');
    assert.ok(f.store[PANE_PATH].endsWith('\n'));
    const rec = JSON.parse(f.store[PANE_PATH]);
    assert.equal(panestate.isPane(rec), true);
    assert.equal(rec.id, ID);
    assert.equal(rec.at, T0);
    assert.deepEqual(rec.away.passed, ['plan→build', 'build→verify']);
    assert.ok(rec.rows.some((r) => r.text.includes('pane task')));
});

test('a session with no task writes no Pane file', async () => {
    const f = await ticked(Object.assign({}, AWAY, { active: false }));
    assert.equal(PANE_PATH in f.store, false);
});

test('readPane reads back what a tick wrote, and says missing, unreadable and bad id apart', async () => {
    const f = await ticked(AWAY);
    const root = tmp('fankeel-pane-state-');
    const file = panestate.paneFile(root, ID);
    assert.equal(file, path.join(root, '.fankeel', 'build', 'pane', ID + '.json'));
    assert.deepEqual(panestate.readPane(root, ID), { ok: false, reason: 'missing' });
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, f.store[PANE_PATH]);
    assert.deepEqual(panestate.readPane(root, ID), { ok: true, pane: JSON.parse(f.store[PANE_PATH]) });
    fs.writeFileSync(file, '{not json');
    assert.deepEqual(panestate.readPane(root, ID), { ok: false, reason: 'unreadable' });
    fs.writeFileSync(file, JSON.stringify({ v: 1, id: ID, at: 1, cols: 60, rows: [{ block: 'task' }], away: null }));
    assert.deepEqual(panestate.readPane(root, ID), { ok: false, reason: 'unreadable' });
    fs.writeFileSync(file, JSON.stringify({ v: 1, id: 'someone-else', at: 1, cols: 60, rows: [], away: null }));
    assert.deepEqual(panestate.readPane(root, ID), { ok: false, reason: 'unreadable' });
    assert.deepEqual(panestate.readPane(root, '../x'), { ok: false, reason: 'bad id' });
});

// ---- Task 3: the station serves the file and the session page draws it ----
const http = require('node:http');
const registry = require('../lib/registry.js');
const { page, stringsLeft } = require('./station-module.js');

// tests/station-v2-serve.test.js fixture(), served() and request(), on this file's ID.
function fixture() {
    const base = tmp('fankeel-pane-station-');
    const cfg = path.join(base, 'cfg');
    const ws = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(ws);
    const at = new Date().toISOString();
    registry.writeSession(ws, ID, { task: 'pane task', stage: 'build', route: ['plan', 'build'], active: true, claims: [], started: at, updated: at, configDir: cfg });
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(ws)]: at }, null, 2) + '\n');
    return { cfg, ws };
}
const request = (url) => new Promise((resolve, reject) => {
    const req = http.request(url, { method: 'GET', agent: false }, (res) => {
        let text = '';
        res.setEncoding('utf8');
        res.on('data', (c) => { text += c; });
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text }));
    });
    req.on('error', reject);
    req.end();
});
async function served(f, fn) {
    const { serve } = require('../scripts/station.js');
    const prev = process.cwd();
    let s = null;
    try {
        process.chdir(f.ws);
        s = await serve({ configDir: f.cfg, port: 0, idleMs: 60e3, open: false });
        await fn((p) => request(s.url + p));
    } finally {
        if (s) s.close();
        process.chdir(prev);
    }
}

const T1 = Date.parse('2026-11-13T09:00:00.000Z');
const sessionOf = () => ({ id: ID, root: 'F:\\ws', project: 'fankeel', pkey: 'F:\\ws/fankeel', task: 'pane task', state: 'live', stage: 'build',
    route: ['build'], started: new Date(T1).toISOString(), usd: 1, agentUsd: 0, hasDetail: true, intercepts: { total: 0, byRule: [], recent: [] },
    stages: [{ stage: 'build', from: T1, to: T1 + 40 * 60e3, burn: null, usd: 1, waited: null }] });
const DETAIL = { rows: [], dispatches: [], events: [], tasks: [], compacts: [], points: [{ n: 1, t: T1, y: 1000, model: 'claude-opus-5-5', usd: 0.1 }] };
function sessionPage(o) {
    const p = page(['session-page.js'], { sessions: [sessionOf()] });
    if (o && o.lang) p.win.FK_I18N = { lang: o.lang };
    return { S: p.M['session-page.js'], esc: p.win.FK_KIT.esc };
}
const cardOf = (html) => {
    const i = html.indexOf('data-block="pane"');
    return i < 0 ? null : html.slice(i, html.indexOf('</section>', i));
};

test('GET /station/pane/<id>.json answers the file the Pane wrote, and a 404 with the reason otherwise', async () => {
    const f = fixture();
    await served(f, async (get) => {
        const none = await get('station/pane/' + ID + '.json');
        assert.equal(none.status, 404);
        assert.deepEqual(JSON.parse(none.text), { error: 'missing' });
        assert.equal((await get('station/pane/ffffffff-0000-4000-8000-000000000009.json')).status, 404);
        const t = await ticked(AWAY);
        fs.mkdirSync(path.join(f.ws, '.fankeel', 'build', 'pane'), { recursive: true });
        fs.writeFileSync(path.join(f.ws, '.fankeel', 'build', 'pane', ID + '.json'), t.store[PANE_PATH]);
        const got = await get('station/pane/' + ID + '.json');
        assert.equal(got.status, 200);
        assert.match(got.headers['content-type'], /^application\/json/);
        assert.equal(got.headers['cache-control'], 'no-store');
        assert.deepEqual(JSON.parse(got.text), JSON.parse(t.store[PANE_PATH]));
    });
});

test('every row and every away line the Pane wrote is on the station session page, above the intercept card', async () => {
    const f = fixture();
    const t = await ticked(AWAY);
    fs.mkdirSync(path.join(f.ws, '.fankeel', 'build', 'pane'), { recursive: true });
    fs.writeFileSync(path.join(f.ws, '.fankeel', 'build', 'pane', ID + '.json'), t.store[PANE_PATH]);
    let body = null;
    await served(f, async (get) => { body = JSON.parse((await get('station/pane/' + ID + '.json')).text); });
    const written = JSON.parse(t.store[PANE_PATH]);
    const { S, esc } = sessionPage();
    S.paneFeed(ID, { ok: true, pane: body });
    const html = S.page(sessionOf(), DETAIL, { tab: 'timeline', names: {}, serve: true });
    const card = cardOf(html);
    assert.ok(card, 'no Pane card on 經過');
    assert.match(card, /data-state="list"/);
    for (const r of written.rows) assert.ok(card.includes(esc(r.text)), 'row missing on the station: ' + r.text);
    for (const m of written.away.passed) assert.ok(card.includes(esc(m)), 'passed gate missing: ' + m);
    for (const s of written.away.stopped) assert.ok(card.includes(esc(s.command)) && card.includes(esc(s.kind)), 'stopped command missing: ' + s.command);
    assert.ok(html.indexOf('data-block="pane"') < html.indexOf('data-block="intercepts"'), 'the Pane card is not above the intercept card');
});

test('a static page says the Pane needs a served station; no file says so with its reason', () => {
    const { S } = sessionPage();
    const stat = cardOf(S.page(sessionOf(), DETAIL, { tab: 'timeline', names: {}, serve: false }));
    assert.match(stat, /data-state="static"/);
    S.paneFeed(ID, { ok: false, reason: 'missing' });
    const none = cardOf(S.page(sessionOf(), DETAIL, { tab: 'timeline', names: {}, serve: true }));
    assert.match(none, /data-state="none"/);
    assert.match(none, /<code>missing<\/code>/);
});

test('the Pane card speaks English under ui.lang en, and session-page.js has no string left over', () => {
    const { S } = sessionPage({ lang: 'en' });
    S.paneFeed(ID, { ok: false, reason: 'missing' });
    assert.match(cardOf(S.page(sessionOf(), DETAIL, { tab: 'timeline', names: {}, serve: true })), /No Pane file yet/);
    assert.deepEqual(stringsLeft('session-page.js', S.EN), []);
});
