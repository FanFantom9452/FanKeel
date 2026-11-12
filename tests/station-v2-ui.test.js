'use strict';
// station-ui's component tests (vitest + jsdom, station-ui/src/**/*.test.tsx) run from the repo suite
// whenever station-ui/node_modules is installed. @slow: one vitest run takes several seconds.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const UI = path.join(__dirname, '..', 'station-ui');
const VITEST = path.join(UI, 'node_modules', 'vitest', 'vitest.mjs');

test('station-ui component tests pass under vitest @slow', { skip: !fs.existsSync(VITEST) && 'station-ui/node_modules is not installed (npm --prefix station-ui ci)' }, () => {
    const r = spawnSync(process.execPath, [VITEST, 'run'], { cwd: UI, encoding: 'utf8', timeout: 240000 });
    assert.equal(r.status, 0, r.stdout + r.stderr);
});
