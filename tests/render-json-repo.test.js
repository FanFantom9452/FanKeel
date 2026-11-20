'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { parseTargets, pagesReached } = require('../lib/shots.js');

const root = path.join(__dirname, '..');
const targets = () => JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'render.json'), 'utf8'));

test('the repo render.json parses', () => {
    const t = parseTargets(fs.readFileSync(path.join(root, '.fankeel', 'render.json'), 'utf8'));
    assert.ok(t.pages.size >= 8);
    assert.ok(t.roles.some((r) => r.name === 'guest'));
});

test('a station v2 change reaches the station pages, in its source and in its build', () => {
    const src = pagesReached([path.join(root, 'station-ui', 'src', 'App.tsx')], root);
    assert.ok(!src.refusal, src.refusal);
    assert.ok(src.pages.includes('now'), src.pages.join(', '));
    const built = pagesReached([path.join(root, 'assets', 'station-v2', 'app.js')], root);
    assert.ok(!built.refusal, built.refusal);
    for (const name of ['now', 'work-gate', 'files', 'review', 'm-home']) assert.ok(built.pages.includes(name), name + ' is not in ' + built.pages.join(', '));
    // The lazy bundles sit in the same folder, so a rebuilt editor.js reshoots 檔案.
    const lazy = pagesReached([path.join(root, 'assets', 'station-v2', 'editor.js')], root);
    assert.ok(lazy.pages.includes('files'), lazy.pages.join(', '));
    // work-dispatch and work-trail wait on blocks Session.tsx draws (index 共用介面).
    const session = pagesReached([path.join(root, 'station-ui', 'src', 'components', 'Session.tsx')], root);
    for (const name of ['work-dispatch', 'work-trail']) assert.ok(session.pages.includes(name), name + ' is not in ' + session.pages.join(', '));
});

// The old vanilla page went when station v2 took `/` (docs/03-decisions/2026-11-17-station-react-cutover.md).
// What stays under assets/station/ is what serve still answers or nothing loads: flows.json, the
// vendored decoders, station.css and quota-share.js.
const KEPT = ['assets/station/flows.json', 'assets/station/station.css', 'assets/station/quota-share.js'];
test('no render target names a file of the old station page', () => {
    for (const p of targets().pages) {
        for (const s of p.src) {
            if (!s.startsWith('assets/station/') || KEPT.includes(s) || s.startsWith('assets/station/vendor/')) continue;
            assert.fail(p.name + ' names ' + s + ', a file of the old page');
        }
    }
});

test('every file a render target names by path is in the tree', () => {
    for (const p of targets().pages) {
        for (const s of p.src) {
            if (s.includes('*')) continue;
            assert.ok(fs.existsSync(path.join(root, s)), p.name + ' names ' + s + ', which is not there');
        }
    }
});

test('the three rule files say no render.json is not a reason to skip, and name no skip ruling', () => {
    for (const f of ['skills/fankeel-build/SKILL.md', 'skills/fankeel-verify/SKILL.md', 'agents/fankeel-brain.md']) {
        const t = fs.readFileSync(path.join(root, f), 'utf8');
        assert.ok(t.includes('is not a reason to skip the render reviewer'), f);
        assert.ok(!t.includes('render skipped'), f);
    }
    for (const f of ['skills/fankeel-build/SKILL.md', 'skills/fankeel-verify/SKILL.md']) {
        assert.ok(fs.readFileSync(path.join(root, f), 'utf8').includes('no way past'), f);
    }
});
