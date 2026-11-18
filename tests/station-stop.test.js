'use strict';
// POST /station/stop (design F2): ends a live session's process tree and marks
// its registry entry inactive; 409 for a session not listed or not live, 403 for a wrong nonce.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { spawn } = require('node:child_process');
const registry = require('../lib/registry.js');
const live = require('../lib/live.js');
const tmp = require('./tmp.js');

const SID = 'ffffffff-8888-4888-8888-888888888888';

function fixture(pid) {
    const base = tmp('fankeel-station-stop-');
    const cfg = path.join(base, 'cfg');
    const r1 = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(r1);
    registry.writeSession(r1, SID, { task: 't', stage: 'build', route: ['survey', 'build'], active: true, claims: [],
        started: '2026-11-18T10:00:00.000Z', updated: new Date().toISOString(), configDir: cfg, pid });
    // Claude Code's own record of a running session: what lib/live.js runningSessions reads.
    if (pid) fs.writeFileSync(path.join(cfg, 'sessions', pid + '.json'), JSON.stringify({ sessionId: SID, pid, cwd: r1, startedAt: Date.now() }));
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(r1)]: '2026-11-18T10:00:00.000Z' }) + '\n');
    return { cfg, r1 };
}

const request = (url, body) => new Promise((resolve, reject) => {
    const req = http.request(url, { method: body ? 'POST' : 'GET',
        headers: body ? { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' } : {} }, (res) => {
        let text = '';
        res.setEncoding('utf8');
        res.on('data', (c) => { text += c; });
        res.on('end', () => resolve({ status: res.statusCode, text }));
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
});

async function withServer(f, run) {
    const { serve } = require('../scripts/station.js');
    const s = await serve({ configDir: f.cfg, roots: [f.r1], port: 0, idleMs: 60e3, open: false });
    try {
        const data = await request(s.url + 'station/station-data.js');
        const nonce = /"nonce":"([^"]+)"/.exec(data.text)[1];
        const post = (o) => request(s.url + 'station/stop', new URLSearchParams(Object.assign({ nonce, session: SID }, o)).toString());
        await run(post);
    } finally {
        s.close();
    }
}

test('POST /station/stop ends the live session process and marks the entry stopped', async () => {
    const child = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'ignore', windowsHide: true });
    const gone = new Promise((resolve) => child.on('exit', resolve));
    const f = fixture(child.pid);
    try {
        await withServer(f, async (post) => {
            assert.equal((await post({ nonce: 'wrong' })).status, 403);
            assert.equal(live.running(child.pid), true, 'a refused stop kills nothing');
            const ok = await post({});
            assert.equal(ok.status, 200);
            assert.deepEqual(JSON.parse(ok.text), { ok: true });
            await gone;
            const after = registry.readSession(f.r1, SID);
            assert.equal(after.active, false);
            assert.equal(typeof after.stopped, 'string');
            const again = await post({});
            assert.equal(again.status, 409, 'a stopped session is not stopped twice');
            assert.equal(JSON.parse(again.text).ok, false);
        });
    } finally {
        try { child.kill(); } catch (e) { /* already gone */ }
    }
});

test('POST /station/stop answers 409 with a reason for an unknown or not-running session', async () => {
    const f = fixture(0);
    await withServer(f, async (post) => {
        const none = await post({ session: 'aaaaaaaa-1111-4111-8111-111111111111' });
        assert.equal(none.status, 409);
        assert.match(JSON.parse(none.text).reason, /no such session/);
        const stale = await post({});
        assert.equal(stale.status, 409);
        assert.match(JSON.parse(stale.text).reason, /not running/);
        assert.equal(registry.readSession(f.r1, SID).active, true, 'a refused stop changes nothing');
    });
});
