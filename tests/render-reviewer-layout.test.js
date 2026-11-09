'use strict';
// docs/90-agent/plans/2026-11-03-saas-user-map-design.md §6: the render
// reviewer judges "must not see" from the mockup's data-roles, recaptures on a
// role-name mismatch, and sends overflow and overlap back as fixes.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (...p) => fs.readFileSync(path.join(__dirname, '..', ...p), 'utf8').replace(/\s+/g, ' ');
const AGENT = read('agents', 'fankeel-render-reviewer.md');

test('both shots take --layout, and the mockup is shot at its extreme state', () => {
    assert.match(AGENT, /Add `--layout` to every shot below\./);
    assert.match(AGENT, /Where the mockup has the typical \/ extreme switch, shoot it once more at `\?state=extreme` with `--layout` and `--out \.fankeel\/build\/render\/mockup-extreme`, so the typical shot is not overwritten\./);
});

// The agent checks roles only where the brief names the user map, so the
// skills that dispatch it have to put the map in the brief.
test('build and verify give the render reviewer the user map', () => {
    assert.match(read('skills', 'fankeel-build', 'SKILL.md'), /Give it the brief path, the mockup path from the design's `spec:` line, the user map \(`users\.md`\) where the task has one,/);
    assert.match(read('skills', 'fankeel-verify', 'SKILL.md'), /with the ask, the approved mockup's path, the user map \(`users\.md`\) where the task has one/);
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

test('only a finding the shot base lacks decides fix; old ones are listed apart', () => {
    assert.match(AGENT, /Old and new/);
    assert.match(AGENT, /overflow, overlap, a11y or probe finding that the base lacks/);
    assert.match(AGENT, /served from a checkout or export of the commit before the change/);
    assert.match(AGENT, /same cells and flags/);
    assert.match(AGENT, /a diff reading is not enough/);
    assert.match(AGENT, /If the base cannot be shot, no finding may be called old/);
    assert.match(AGENT, /old \(present at the base, not blocking\)/);
    assert.match(AGENT, /does not count against `quality`/);
    assert.match(AGENT, /meant for the TODO list/);
});

test('probe findings are fixes: a11y, stress and states', () => {
    assert.match(AGENT, /Add `--a11y` to every shot of the change\./);
    assert.match(AGENT, /run the same `--config` once more with `--stress`/);
    assert.match(AGENT, /shoot the mockup with `--states`/);
    assert.match(AGENT, /Any non-empty `findings` in the `a11y`, `stress` or `states` object of a row is a fix/);
    assert.match(AGENT, /`render\.layout\.json`\), or any probe finding; a mockup's own overflow/);
    assert.doesNotMatch(AGENT, /Read this:/);
});
