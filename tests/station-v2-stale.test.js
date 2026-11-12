'use strict';
// station-97: station-55's stale-code restart, asked by a browser that has only /v2 open.
// A /v2 load from this machine after a module changed on disk is the restart page, and the
// fresh station on the same port serves /v2's shell. Run against a copy of the plugin, as
// tests/station-stale.test.js does, so the edit below never touches this checkout.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { spawn } = require('node:child_process');
const serve = require('../lib/serve.js');
const station = require('../lib/station.js');
const tmp = require('./tmp.js');

const PLUGIN = path.join(__dirname, '..');
const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });

function copyPlugin() {
    const dir = tmp('fankeel-v2-stale-plugin-');
    for (const name of ['lib', 'scripts', 'assets', 'hooks', 'skills', 'agents', '.claude-plugin']) {
        fs.cpSync(path.join(PLUGIN, name), path.join(dir, name), { recursive: true });
    }
    fs.copyFileSync(path.join(PLUGIN, 'package.json'), path.join(dir, 'package.json'));
    return dir;
}

function get(url) {
    return new Promise((resolve, reject) => {
        http.get(url, { agent: false }, (res) => {
            let body = '';
            res.setEncoding('utf8');
            res.on('data', (c) => { body += c; });
            res.on('end', () => resolve({ status: res.statusCode, body }));
        }).on('error', reject);
    });
}

async function recordFrom(cfg, notPid, ms) {
    const until = Date.now() + ms;
    for (;;) {
        const rec = serve.readServeRecord(cfg);
        if (rec && typeof rec.url === 'string' && rec.pid !== notPid) return rec;
        if (Date.now() >= until) return null;
        await sleep(50);
    }
}

test('a /v2 load after a module changed is the restart page, and the fresh station on the same port serves /v2', async () => {
    const plugin = copyPlugin();
    const cfg = tmp('fankeel-v2-stale-cfg-');
    const env = Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg });
    const first = spawn(process.execPath, [path.join(plugin, 'scripts', 'station.js'), 'serve', '--port', '0', '--idle', '2'],
        { cwd: cfg, env, stdio: 'ignore', windowsHide: true });
    const pids = [first.pid];
    try {
        const one = await recordFrom(cfg, null, 10000);
        assert.ok(one, 'no serve.json ten seconds after serve started');
        pids.push(one.pid);
        const unchanged = await get(one.url + 'v2');
        assert.equal(unchanged.status, 200);
        assert.match(unchanged.body, /\/station-v2\/app\.js/);
        assert.doesNotMatch(unchanged.body, /data-fankeel-restart/, 'a station nobody changed restarted on /v2');

        fs.appendFileSync(path.join(plugin, 'assets', 'station', station.MODULES.find((n) => n.endsWith('.css'))), '\n/* station-97 */\n');
        const asked = await get(one.url + 'v2');
        assert.equal(asked.status, 200);
        assert.match(asked.body, /data-fankeel-restart/, '/v2 was served by the old station as if nothing had changed');
        const two = await recordFrom(cfg, one.pid, 15000);
        assert.ok(two, 'no fresh station took over after /v2 asked');
        pids.push(two.pid);
        assert.equal(two.port, one.port, 'the fresh station is on another port');
        const fresh = await get(two.url + 'v2');
        assert.equal(fresh.status, 200);
        assert.doesNotMatch(fresh.body, /data-fankeel-restart/);
        assert.match(fresh.body, /\/station-v2\/app\.js/);
    } finally {
        for (const pid of pids) {
            try { process.kill(pid); } catch (e) { /* already gone */ }
        }
    }
});
