'use strict';
// station-88: station-reflow-305.test.js measured a stand-in header. This starts a real
// station (tests/fixtures/focus-station.js) and shoots each page at 305px; a page
// that scrolls sideways reports `page`, and the block that pushed it `<block> x`.
// Each page also goes through the render a11y probe (lib/probes/a11y.js): its reflow check lays the
// page out at 320 itself (305 of content beside a 15px scrollbar), so its `reflow` error must be
// absent too, for the project page as well as the eight list routes.
// Needs FANKEEL_BROWSER set to chrome.exe's full path.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const tmp = require('./tmp.js');
const { startFixture } = require('./fixtures/start-fixture.js');
const { findBrowser } = require('../scripts/render.js');

const skip = findBrowser() ? false : 'no Chromium-family browser on this machine';
const ROOT = path.join(__dirname, '..');
const ROUTES = ['', 'live', 'sessions', 'days', 'projects', 'settings', 'docs', 'weekly'];

// Nine renders one after another under the suite's 300 s default ran out of
// test before they ran out of routes once a loaded machine made one take more
// than 33 s. Each render now stops itself at --max 120 and is killed at
// PER_RENDER_MS, and the test's own bound is the sum of those.
const PER_RENDER_MS = 150000;
const RENDERS = ROUTES.length + 1;

test('no page of a real station scrolls sideways at 305px @slow', { skip, timeout: RENDERS * PER_RENDER_MS + 60000 }, async () => {
    const { child, port } = await startFixture('focus-station.js');
    try {
        const bad = [];
        // The fixture's scratch project has a random root, so its page route is read from the served data.
        const data = await (await fetch('http://127.0.0.1:' + port + '/station/station-data.js')).text();
        const root = /"projects":\[\{"root":("(?:[^"\\]|\\.)*")/.exec(data);
        assert.ok(root, 'the fixture station lists no project');
        for (const route of ROUTES.concat('p/' + encodeURIComponent(JSON.parse(root[1])))) {
            const out = tmp('fankeel-r305-');
            const began = Date.now();
            const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'render.js'), 'http://127.0.0.1:' + port + '/#/' + route, '--layout', '--a11y', '--viewport', '305,900', '--max', '120', '--out', out],
                { encoding: 'utf8', windowsHide: true, timeout: PER_RENDER_MS });
            const killed = r.status === null ? ' (killed after ' + (Date.now() - began) + ' ms)' : '';
            assert.equal(r.status, 0, '#/' + route + killed + ': ' + r.stderr + r.stdout);
            const layout = JSON.parse(fs.readFileSync(path.join(out, 'render.layout.json'), 'utf8'));
            if (layout.overflow.length) bad.push('#/' + route + ' overflows: ' + layout.overflow.join(', '));
            const a11y = JSON.parse(fs.readFileSync(path.join(out, 'render.a11y.json'), 'utf8'));
            for (const e of a11y.errors) if (e.check === 'reflow') bad.push('#/' + route + ' a11y reflow: ' + e.detail);
        }
        assert.deepEqual(bad, []);
    } finally {
        child.kill();
    }
});
