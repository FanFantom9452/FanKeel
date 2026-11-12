'use strict';
// station-v2 design §7: the React decision replaces the 10-24 vanilla one, the old one says so, and
// the release clone leaves station-ui/ out (only assets/station-v2/ ships).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const NEW = 'docs/03-decisions/2026-11-12-station-react-v2.md';
const OLD = 'docs/03-decisions/2026-10-24-station-vanilla-modules.md';

test('the v2 decision is filed as a decision and names the one it replaces', () => {
    const t = read(NEW);
    assert.match(t, /^---\r?\nstatus: decision\r?\nlast_verified: \d{4}-\d{2}-\d{2}\r?\n---/);
    assert.ok(t.includes('2026-10-24-station-vanilla-modules.md'));
    assert.ok(t.includes('2026-11-12-station-v2-design.md'));
});

test('the 10-24 vanilla decision says what superseded it', () => {
    const fm = /^---\r?\n([\s\S]*?)\r?\n---/.exec(read(OLD))[1];
    assert.match(fm, /^superseded_by: `docs\/03-decisions\/2026-11-12-station-react-v2\.md`$/m);
});

test('the release clone does not check out station-ui/', () => {
    assert.match(read('README.md'), /sparse-checkout set --no-cone "\/\*" "!\/docs\/99-archive\/" "!\/docs\/90-agent\/reports\/" "!\/station-ui\/"/);
});
