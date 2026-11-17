'use strict';
// /station/focus/<id>.js answers one session's data inside 200 ms with no gather() behind it, and /f/<id>/<tab> (the old focus page) opens the v2 session page.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const vm = require('node:vm');
const registry = require('../lib/registry.js');
const plantasks = require('../lib/plantasks.js');
const { serve } = require('../scripts/station.js');
const tmp = require('./tmp.js');
const { control, ceilingFor } = require('./timing.js');

const SID = 'abababab-7777-4777-8777-777777777777';
const REAL = path.join(__dirname, '..', 'docs', '99-archive', '2026-10-18-deny-posix-helpers.md');

function fixture() {
    const base = tmp('fankeel-focus-route-');
    const cfg = path.join(base, 'cfg');
    const root = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    registry.ensureLayout(root);
    fs.mkdirSync(path.join(root, 'docs', 'plans'), { recursive: true });
    fs.copyFileSync(REAL, path.join(root, 'docs', 'plans', 'x.md'));
    registry.writeSession(root, SID, { active: false, task: 'route fixture', stage: 'plan', route: ['survey', 'plan', 'build', 'verify', 'land'],
        started: '2026-10-21T10:00:00.000Z', claims: ['docs/plans/x.md'], configDir: cfg });
    return { cfg, root };
}

const get = (url) => new Promise((resolve, reject) => {
    http.get(url, { agent: false }, (res) => {
        let text = '';
        res.setEncoding('utf8');
        res.on('data', (c) => { text += c; });
        res.on('end', () => resolve({ status: res.statusCode, type: res.headers['content-type'], location: res.headers.location, text }));
    }).on('error', reject);
});

test('the focus script answers inside 200 ms with that session alone', async () => {
    const f = fixture();
    const prev = process.cwd();
    process.chdir(f.root);
    const s = await serve({ configDir: f.cfg, roots: [f.root], port: 0, idleMs: 60e3, open: false });
    try {
        const idle = await control(s.url);
        const t0 = performance.now();
        const data = await get(s.url + 'station/focus/' + SID + '.js');
        const ms = performance.now() - t0;
        assert.equal(data.status, 200);
        assert.match(data.type, /^text\/javascript/);
        assert.ok(ms < ceilingFor(idle), 'took ' + Math.round(ms) + ' ms, ceiling ' + Math.round(ceilingFor(idle)) + ' (control ' + Math.round(idle) + ' ms)');
        const box = { window: {} };
        vm.runInNewContext(data.text, box);
        assert.equal(box.window.STATION.sessions[0].id, SID);
        assert.equal(box.window.STATION_DETAIL[SID].tasks[0].tasks.length, plantasks.parseTasks(fs.readFileSync(REAL, 'utf8')).length);
    } finally {
        s.close();
        process.chdir(prev);
    }
});

test('/f/<id>/<tab> opens the v2 session page on that tab; a session with no entry is 404 on its focus script', async () => {
    const f = fixture();
    const prev = process.cwd();
    process.chdir(f.root);
    const s = await serve({ configDir: f.cfg, roots: [f.root], port: 0, idleMs: 60e3, open: false });
    try {
        assert.equal((await get(s.url + 'station/focus/cdcdcdcd-8888-4888-8888-888888888888.js')).status, 404);
        for (const tab of ['plan', 'gate', 'dispatch']) {
            const r = await get(s.url + 'f/' + SID + '/' + tab);
            assert.equal(r.status, 303, tab);
            assert.equal(r.location, '/#/s/' + SID + '/' + tab, tab);
        }
    } finally {
        s.close();
        process.chdir(prev);
    }
});
