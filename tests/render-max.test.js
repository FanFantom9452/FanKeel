'use strict';
// --max is the budget of the whole single-page run. The page here never
// answers, so the only thing that can end the run is the --max timer — and it
// can only fire if the run is not parked inside a blocking spawnSync
// (docs/90-agent/todo/render-6.md).
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
const { spawn } = require('node:child_process');
const tmp = require('./tmp.js');
const reap = require('../lib/reap.js');
const { findBrowser } = require('../scripts/render.js');

const RENDER = path.join(__dirname, '..', 'scripts', 'render.js');

test('@slow --max 1 stops a single-page screenshot of a page that never answers, with no browser left behind', { skip: !findBrowser() }, async () => {
    const dir = tmp('fankeel-max-');
    const server = http.createServer(() => { /* never answers */ });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const url = 'http://127.0.0.1:' + server.address().port + '/';
    const started = Date.now();
    // An async spawn: the server lives in this process, and a spawnSync here
    // would stop it answering anything, which is not what is under test.
    const r = await new Promise((resolve) => {
        const child = spawn(process.execPath, [RENDER, url, '--max', '1', '--out', path.join(dir, 'out')], {
            windowsHide: true,
            env: Object.assign({}, process.env, { TEMP: dir, TMP: dir, TMPDIR: dir }),
        });
        let stderr = '';
        child.stderr.on('data', (d) => { stderr += d; });
        child.on('close', (code) => resolve({ code, stderr }));
    });
    const took = Date.now() - started;
    server.closeAllConnections();
    server.close();
    assert.equal(r.code, 1, r.stderr);
    assert.match(r.stderr, /stopped after 1 s \(--max\)/);
    // The TODO says 2 s; 3 s leaves room for node's own start-up and the sweep.
    assert.ok(took < 3000, 'took ' + took + ' ms');
    const mine = reap.select(reap.processes(), { now: Date.now() }).filter((p) => p.cmd.toLowerCase().includes(dir.toLowerCase()));
    assert.deepEqual(mine.map((p) => p.cmd), []);
});
