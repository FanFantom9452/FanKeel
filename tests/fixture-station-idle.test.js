'use strict';
// Judgement 2026-11-10-land-close-agent-residue: a fixture station nobody
// stops ends itself once idle, so it cannot hold its port into land's suite.
const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { startFixture } = require('./fixtures/start-fixture.js');
const { idleMinutes } = require('./fixtures/idle-arg.js');

for (const file of ['focus-station.js', 'mobile-station.js']) {
    test(file + ' --idle exits on its own once nobody asks', async () => {
        const { child } = await startFixture(file, { args: ['--idle', '0.02'] });
        const timer = setTimeout(() => child.kill(), 15000);
        const [code] = await once(child, 'exit');
        clearTimeout(timer);
        assert.equal(code, 0, file + ' was killed after 15s rather than exiting idle');
    });
}

test('idleMinutes falls back to 10 unless --idle is followed by a number', () => {
    assert.equal(idleMinutes(['--idle', 'abc']), 10);
    assert.equal(idleMinutes(['--idle', '0']), 0);
    assert.equal(idleMinutes(['--idle', '0.02']), 0.02);
    assert.equal(idleMinutes([]), 10);
    assert.equal(idleMinutes(['--idle']), 10);
});
