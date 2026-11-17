'use strict';
// The render fixtures hold gates that carry a full `plain`, so the React gate page's report block
// (data-block="gate-report") draws the plain parts on every stage's gate page. The phone's gate sheet draws
// no plain parts, so no m-gate-* cell is checked here. Starts the focus fixture station and shoots those
// cells; needs FANKEEL_BROWSER.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const tmp = require('./tmp.js');
const PLAIN = require('./plain-fixture.js');
const { startFixture } = require('./fixtures/start-fixture.js');
const { findBrowser } = require('../scripts/render.js');

const skip = findBrowser() ? false : 'no Chromium-family browser on this machine';
const ROOT = path.join(__dirname, '..');
const CELLS = {
    'f-gate': [/data-block="gate-report"/, />survey 報告</],
    'f-gate-plan': [/data-block="gate-report"/, />plan 報告</, /gate-plan\.md — 2 tasks/],
    'f-gate-verify': [/data-block="gate-report"/, />verify 報告</, /the tab draws plan — did not hold/],
    'f-gate-audit': [/data-block="gate-report"/, />audit 報告</, /names a file that is gone/],
};

test('the render cells of the survey, plan, verify and audit gates draw the gate report with the plain parts @slow', { skip }, async () => {
    const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, '.fankeel', 'render.json'), 'utf8'));
    const pages = cfg.pages.filter((p) => Object.hasOwn(CELLS, p.name));
    assert.deepEqual(pages.map((p) => p.name).sort(), Object.keys(CELLS).sort(), 'render.json declares every cell');
    const { child, port } = await startFixture('focus-station.js');
    try {
        for (const p of pages) p.url = p.url.replace(':28890/', ':' + port + '/');
        const out = tmp('fankeel-gate-plain-');
        const file = path.join(out, 'render.json');
        fs.writeFileSync(file, JSON.stringify(Object.assign({}, cfg, { pages })));
        const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'render.js'), '--config', file, '--out', path.join(out, 'shots')], { cwd: ROOT, encoding: 'utf8', windowsHide: true, timeout: 240000 });
        assert.equal(r.status, 0, r.stderr + r.stdout);
        for (const [name, wants] of Object.entries(CELLS)) {
            const html = fs.readFileSync(path.join(out, 'shots', 'guest', name + '.html'), 'utf8');
            for (const w of wants) assert.match(html, w, name);
            assert.ok(html.includes(PLAIN.done) && html.includes(PLAIN.risk), name + ' draws the plain parts');
        }
    } finally {
        child.kill();
    }
});
