'use strict';
// station-88: station-reflow-305.test.js measured a stand-in header. This starts a real
// station (tests/fixtures/focus-station.js) and shoots each page at 305px; a page
// that scrolls sideways reports `page`, and the block that pushed it `<block> x`.
// Needs FANKEEL_BROWSER set to chrome.exe's full path.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');

const tmp = require('./tmp.js');
const { findBrowser } = require('../scripts/render.js');

const skip = findBrowser() ? false : 'no Chromium-family browser on this machine';
const ROOT = path.join(__dirname, '..');
const PORT = 28893;
const ROUTES = ['', 'live', 'sessions', 'days', 'projects', 'settings', 'docs', 'weekly'];

function station() {
    return new Promise((resolve, reject) => {
        const child = spawn(process.execPath, [path.join(ROOT, 'tests', 'fixtures', 'focus-station.js'), '--port', String(PORT)], { cwd: ROOT, windowsHide: true });
        let seen = '';
        const timer = setTimeout(() => { child.kill(); reject(new Error('the fixture station did not start: ' + seen)); }, 60000);
        child.stdout.on('data', (d) => {
            seen += d;
            if (seen.includes(':' + PORT + '/m')) { clearTimeout(timer); resolve(child); }
        });
        child.on('error', reject);
    });
}

test('no page of a real station scrolls sideways at 305px @slow', { skip }, async () => {
    const child = await station();
    try {
        const bad = [];
        for (const route of ROUTES) {
            const out = tmp('fankeel-r305-');
            const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'render.js'), 'http://127.0.0.1:' + PORT + '/#/' + route, '--layout', '--viewport', '305,900', '--out', out],
                { encoding: 'utf8', windowsHide: true, timeout: 120000 });
            assert.equal(r.status, 0, '#/' + route + ': ' + r.stderr + r.stdout);
            const layout = JSON.parse(fs.readFileSync(path.join(out, 'render.layout.json'), 'utf8'));
            if (layout.overflow.length) bad.push('#/' + route + ' overflows: ' + layout.overflow.join(', '));
        }
        assert.deepEqual(bad, []);
    } finally {
        child.kill();
    }
});
