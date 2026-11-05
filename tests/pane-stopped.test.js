'use strict';

// docs/03-decisions/2026-11-06-away-queue.md: the band and the Pane draw the
// newest entry of `stopped`, now a list, with +N for the rest.

const test = require('node:test');
const assert = require('node:assert/strict');

const NOW = Date.UTC(2026, 10, 6, 4, 0);
const LIST = [{ kind: 'delete', command: 'git clean -fd', at: NOW - 2000 }, { kind: 'push', command: 'git push origin main', at: NOW - 1000 }];

test('lastStopped: newest of a list, an older single object, nothing', async () => {
    const { lastStopped } = await import('../hooks/pane-band.ts');
    assert.deepEqual(lastStopped(LIST), Object.assign({}, LIST[1], { more: 1 }));
    assert.deepEqual(lastStopped(LIST[0]), Object.assign({}, LIST[0], { more: 0 }));
    assert.equal(lastStopped(undefined), null);
    assert.equal(lastStopped([]), null);
});

test('the band and the Pane say +1 beside the newest stop', async () => {
    const { awaySegs } = await import('../hooks/pane-band.ts');
    const { awayBlock } = await import('../hooks/pane-status.ts');
    const entry = { leavingAt: NOW - 7 * 60000, preanswered: {}, stopped: LIST };
    const band = awaySegs(entry, NOW, 'en').map((s) => s.text).join(' ');
    assert.match(band, /stopped at push: git push origin main \+1/);
    const pane = awayBlock(entry, 80, NOW, 'en').map((r) => JSON.stringify(r)).join('\n');
    assert.match(pane, /stopped at push: git push origin main \+1/);
});
