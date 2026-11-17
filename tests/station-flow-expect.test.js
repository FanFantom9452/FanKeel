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

const gateUrl = (s, f) => s.url + '#/s/' + f.SID + '/gate';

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
    // The first option is preselected; the send button holds the answer HOLD_MS
    // (5000) before POST /answer; the card's body text changes after the POST, but its heading stays.
    const r = await drive(gateUrl(s, f), [
        { expect: 'input[name="q0"][value="進 verify"]', within: 15000 },
        { click: '[data-action="answer"]' },
        { expect: '[data-block="gate-card"]', text: '已送出', within: 8000 },
        { expect: '[data-block="gate-card"]', text: '已送出「進 verify」', within: 12000 },
        { wait: 7000 },
    ], tmp('fankeel-flow1-'));
    assert.equal(r.status, 0, r.stderr);
    const text = fs.readFileSync(answerPath(f.r1, f.data, 'build'), 'utf8');
    assert.ok(text.includes('進 verify'), text);
}));

// flow 2 (hand the gate to the terminal) has no control in the React station:
// GatePage.tsx and GateDrawer.tsx draw no handoff button, though POST /answer
// still accepts handoff=terminal (scripts/station.js:1360). Blocked on the app.

// `gate-card` is drawn only once the session is in the data, so it is the sign
// the page has painted, gate or no gate; the wait is a full poll (station.js
// POLL_MS, 3000) so a gate the first paint missed has been re-read too. Without
// it, absent passes on an empty DOM.
const DRAWN = [{ expect: '[data-block="gate-card"]', within: 15000 }, { wait: 3500 }];
const OPT = 'input[name="q0"]';

test('flow 3: a gate whose wait is over is not offered, one still waiting is, and a failed expect says so @slow', { skip }, () => served(Date.now() - 1000, async (s, f) => {
    const r = await drive(gateUrl(s, f), [...DRAWN, { expect: OPT, absent: true, within: 1000 }], tmp('fankeel-flow3-'));
    assert.equal(r.status, 0, r.stderr);
    const bad = await drive(gateUrl(s, f), [...DRAWN, { expect: OPT, within: 1000 }], tmp('fankeel-flow3b-'));
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /no element matches input\[name="q0"\]/);
    await served(Date.now() + 90e3, async (live, lf) => {
        const ok = await drive(gateUrl(live, lf), [...DRAWN, { expect: OPT, within: 4000 }], tmp('fankeel-flow3c-'));
        assert.equal(ok.status, 0, ok.stderr);
    });
}));
