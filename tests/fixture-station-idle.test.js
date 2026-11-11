'use strict';
// Judgement 2026-11-10-land-close-agent-residue: a fixture station nobody
// stops ends itself once idle, so it cannot hold its port into land's suite.
const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { startFixture } = require('./fixtures/start-fixture.js');

for (const file of ['focus-station.js', 'mobile-station.js']) {
    test(file + ' --idle exits on its own once nobody asks', async () => {
        const { child } = await startFixture(file, { args: ['--idle', '0.02'] });
        const timer = setTimeout(() => child.kill(), 15000);
        const [code] = await once(child, 'exit');
        clearTimeout(timer);
        assert.equal(code, 0, file + ' was killed after 15s rather than exiting idle');
    });
}
