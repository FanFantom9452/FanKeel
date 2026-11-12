'use strict';
// station-v2 design §6: render.json shoots v2 on the focus-station fixture (port 28890, a held gate
// with questions): the home, the open drawer, the 412 px phone width, and the click walk
// home → open-gate → option → 送出 → toast. The G5 render review could not reach the drawer, the
// palette, the toast or the light theme, so each of those pages carries an `expect` that fails the
// shot when the selector misses instead of shooting the page without it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { parseTargets } = require('../lib/shots.js');
const { parseSteps } = require('../lib/act.js');

const FILE = path.join(__dirname, '..', '.fankeel', 'render.json');
const V2 = ['v2-home', 'v2-gate', 'v2-m-home', 'v2-answer', 'v2-palette', 'v2-light', 'v2-gate-light'];

const pages = () => new Map(JSON.parse(fs.readFileSync(FILE, 'utf8')).pages.map((p) => [p.name, p]));
const clicks = (p) => p.act.filter((s) => s.click).map((s) => s.click);
const expects = (p) => p.act.filter((s) => s.expect).map((s) => s.expect);

test('render.json declares v2-home, v2-gate, v2-m-home and v2-answer on /v2', () => {
    const byName = pages();
    for (const n of V2) {
        const p = byName.get(n);
        assert.ok(p, n);
        assert.equal(p.url, 'http://127.0.0.1:28890/v2', n);
        assert.ok(p.src.includes('assets/station-v2/**'), n);
        if (p.act) parseSteps(JSON.stringify(p.act));
    }
    assert.equal(byName.get('v2-m-home').viewport, '412,900');
    assert.deepEqual(byName.get('v2-gate').act[0], { click: 'button[data-action="open-gate"]' });
    assert.deepEqual(clicks(byName.get('v2-answer')), [
        'button[data-action="open-gate"]',
        '[data-block="gate-drawer"] [role="radio"]',
        '[data-block="gate-drawer"] [data-action="send"]',
    ]);
    assert.ok(parseTargets(fs.readFileSync(FILE, 'utf8')).pages.has('v2-answer'));
});

test('the v2 drawer, palette, toast and light pages expect what they shoot', () => {
    const byName = pages();
    assert.ok(expects(byName.get('v2-home')).includes('button[data-action="open-gate"]'));
    assert.ok(expects(byName.get('v2-gate')).includes('[data-block="gate-drawer"]'));
    assert.ok(expects(byName.get('v2-answer')).includes('[data-block="toast"]'));
    assert.deepEqual(clicks(byName.get('v2-palette')), ['button[data-action="open-palette"]']);
    assert.ok(expects(byName.get('v2-palette')).includes('[data-block="cmdk-palette"]'));
    // The app keeps its theme in localStorage, not prefers-color-scheme, so only the toggle makes it light.
    for (const n of ['v2-light', 'v2-gate-light']) {
        const p = byName.get(n);
        assert.equal(p.theme, 'light', n);
        assert.equal(clicks(p)[0], 'button[data-action="theme"]', n);
        assert.ok(expects(p).includes('html:not(.dark)'), n);
    }
    assert.ok(expects(byName.get('v2-gate-light')).includes('[data-block="gate-drawer"]'));
    // A toast left past the 5 s hold posts the fixture's answer, so the walk that sends goes last.
    const names = JSON.parse(fs.readFileSync(FILE, 'utf8')).pages.map((p) => p.name);
    assert.equal(names[names.length - 1], 'v2-answer');
});
