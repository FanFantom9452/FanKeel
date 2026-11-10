'use strict';
// The render fixtures hold gates that carry a full `plain` and, for plan, a plan file with decisions,
// so the cells in .fankeel/render.json draw the AI-decisions block on every stage's gate page and the
// phone's 關卡 pane. Starts the focus fixture station and shoots those cells; needs FANKEEL_BROWSER.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');

const tmp = require('./tmp.js');
const PLAIN = require('./plain-fixture.js');
const { findBrowser } = require('../scripts/render.js');

const skip = findBrowser() ? false : 'no Chromium-family browser on this machine';
const ROOT = path.join(__dirname, '..');
const PORT = 28894;
const CELLS = {
    'f-gate': [/class="gv-plain"/],
    'f-gate-plan': [/class="gv-plain"/, /data-block="gate-plan"/, /the old tab/, /the user dropped it/, /the cap moves/, /opus<\/span> — the tab has to be reasoned about/],
    'f-gate-verify': [/class="gv-plain"/, /data-block="gate-verify"/, /did not hold/],
    'f-gate-audit': [/class="gv-plain"/, /data-block="gate-audit"/, /names a file that is gone/],
    'm-gate-plan': [/data-block="m-gate-plain"/],
};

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

test('the render cells for the plan, verify and audit gates and the phone pane draw the AI-decisions block @slow', { skip }, async () => {
    const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, '.fankeel', 'render.json'), 'utf8'));
    const pages = cfg.pages.filter((p) => Object.hasOwn(CELLS, p.name));
    assert.deepEqual(pages.map((p) => p.name).sort(), Object.keys(CELLS).sort(), 'render.json declares every cell');
    for (const p of pages) p.url = p.url.replace(':28890/', ':' + PORT + '/');
    const out = tmp('fankeel-gate-plain-');
    const file = path.join(out, 'render.json');
    fs.writeFileSync(file, JSON.stringify(Object.assign({}, cfg, { pages })));
    const child = await station();
    try {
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
