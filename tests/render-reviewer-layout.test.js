'use strict';
// docs/90-agent/plans/2026-11-03-saas-user-map-design.md §6: the render
// reviewer judges "must not see" from the mockup's data-roles, recaptures on a
// role-name mismatch, and sends overflow and overlap back as fixes.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const AGENT = fs.readFileSync(path.join(__dirname, '..', 'agents', 'fankeel-render-reviewer.md'), 'utf8').replace(/\s+/g, ' ');

test('both shots take --layout, and the mockup is shot at its extreme state', () => {
    assert.match(AGENT, /`--layout`/);
    assert.match(AGENT, /`\?state=extreme`/);
});

test('must-not-see comes from data-roles first, and a name mismatch is a recapture', () => {
    assert.match(AGENT, /whose `data-roles` in the mockup leaves a role out/);
    assert.match(AGENT, /names the user map/);
    assert.match(AGENT, /a role name in it that `render\.json` does not spell the same is `disposition: recapture`/);
});

test('overflow and overlap make a fix; clipped is listed, not counted', () => {
    assert.match(AGENT, /`fix` when any cell is `missing`, `contradicted` or `added`, or any `layout` lists an `overflow` or an `overlap`/);
    assert.match(AGENT, /`clipped` is listed among the fixes and never decides the disposition/);
});
