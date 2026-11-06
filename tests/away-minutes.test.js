'use strict';
// away-2: the band, the Pane and the phone read the same leavingAt; 125.5 minutes away is 125 on all three.
const test = require('node:test');
const assert = require('node:assert/strict');
const mobile = require('../lib/mobile.js');

const NOW = Date.UTC(2026, 10, 6, 4, 0);
const away = (min) => ({ leavingAt: NOW - min * 60000, preanswered: {}, stopped: [] });
const row = (min) => Object.assign({ sessionId: 's', task: 't', project: '', stage: 'build', route: ['build'], state: 'live', updated: NOW - 60e3,
    ended: null, cost: null, agentCost: null, stages: [], pending: null, gateAt: null, bridge: false, account: null }, { leavingAt: NOW - min * 60000, preanswered: [] });

for (const min of [125.5, 125.4, 0.5, 59.99]) {
    test('the band, the Pane and the phone say the same minutes for ' + min + ' minutes away', async () => {
        const { awaySegs } = await import('../hooks/pane-band.ts');
        const { awayBlock } = await import('../hooks/pane-status.ts');
        const band = awaySegs(away(min), NOW, 'en').map((s) => s.text).join(' ');
        const pane = JSON.stringify(awayBlock(away(min), 80, NOW, 'en'));
        const phone = mobile.mobileModel({ registries: [{ root: '/ws', profiles: {}, sessions: [row(min)] }] }, NOW, 'h').tasks[0].away.minutes;
        assert.match(band, new RegExp('away ' + phone + ' min'));
        assert.match(pane, new RegExp('away ' + phone + ' min'));
        assert.equal(phone, Math.floor(min));
    });
}
