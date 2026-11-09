'use strict';
// test-23: station flows a person walks, driven in a real browser and checked
// at the end on disk. Skipped where no Chromium-family browser is found.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { serve } = require('../scripts/station.js');
const { answerPath } = require('../lib/handoff.js');
const { findBrowser } = require('../lib/browser.js');
const { fixture, drive } = require('./helpers/station-flow.js');
const tmp = require('./tmp.js');

const skip = findBrowser() ? false : 'no Chromium-family browser on this machine';

async function served(until, fn) {
    const f = fixture(until);
    const s = await serve({ configDir: f.cfg, roots: [f.r1], port: 0, idleMs: 120e3, open: false });
    try {
        await fn(s, f);
    } finally {
        s.close();
    }
}

test('flow 1: pressing an option of the held gate writes the answer the hook is waiting for @slow', { skip }, () => served(Date.now() + 90e3, async (s, f) => {
    const r = await drive(s.url, [
        { expect: '[data-gop="0"]', within: 8000 },
        { click: '[data-gop="0"]' },
        { expect: '.gend', text: '已送出', within: 8000 },
    ], tmp('fankeel-flow1-'));
    assert.equal(r.status, 0, r.stderr);
    const text = fs.readFileSync(answerPath(f.r1, f.data, 'build'), 'utf8');
    assert.ok(text.includes('進 verify'), text);
}));

test('flow 2: handing the gate to the terminal writes the hand-off, not an answer @slow', { skip }, () => served(Date.now() + 90e3, async (s, f) => {
    const r = await drive(s.url, [
        { expect: '[data-gho]', within: 8000 },
        { click: '[data-gho]' },
        { expect: '.gend', text: '已交給終端', within: 8000 },
    ], tmp('fankeel-flow2-'));
    assert.equal(r.status, 0, r.stderr);
    assert.match(fs.readFileSync(answerPath(f.r1, f.data, 'build'), 'utf8'), /"handoff":\s*"terminal"/);
}));

// `.fkp .fkempty` is drawn by the float once the page has painted, gate or no
// gate; the wait is a full poll (station.js POLL_MS, 3000) so a gate the first
// paint missed has been re-read too. Without it, absent passes on an empty DOM.
const DRAWN = [{ expect: '.fkp .fkempty', within: 8000 }, { wait: 3500 }];

test('flow 3: a gate whose wait is over is not offered, one still waiting is, and a failed expect says so @slow', { skip }, () => served(Date.now() - 1000, async (s) => {
    const r = await drive(s.url, [...DRAWN, { expect: '[data-gop]', absent: true, within: 1000 }], tmp('fankeel-flow3-'));
    assert.equal(r.status, 0, r.stderr);
    const bad = await drive(s.url, [...DRAWN, { expect: '[data-gop]', within: 1000 }], tmp('fankeel-flow3b-'));
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /no element matches \[data-gop\]/);
    await served(Date.now() + 90e3, async (live) => {
        const ok = await drive(live.url, [...DRAWN, { expect: '[data-gop]', within: 4000 }], tmp('fankeel-flow3c-'));
        assert.equal(ok.status, 0, ok.stderr);
    });
}));
