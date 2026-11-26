'use strict';
// docs/90-agent/plans/2026-11-03-saas-user-map-design.md §3: design reads the
// user map and lays out each role's flow before the mockup is drawn, and the
// mockup prompt carries what the map says.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { rulesFor } = require('../lib/stages.js');

const ROOT = path.join(__dirname, '..');
const DESIGN = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-design', 'SKILL.md'), 'utf8');
const FLAT = DESIGN.replace(/\s+/g, ' ');

test('flow before screens sits in step 3, before the mockup is built', () => {
    const at = DESIGN.indexOf('**Flow before screens.**');
    assert.ok(at > DESIGN.indexOf('### 3. The mockup'), 'not in step 3');
    assert.ok(at < DESIGN.indexOf('**The mockup is built from the project'), 'after the mockup is built');
    for (const s of ['| role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block |', '| field | typical | extreme (longest, most digits) | 0 / 1 / many rows |', '`data-action`', '`users:` line', 'one click']) {
        assert.ok(DESIGN.includes(s), 'step 3 does not carry ' + s);
    }
});

test('the mockup prompt carries the map, in its own words', () => {
    assert.match(FLAT, /where the survey left a user map, its path, every role's name and the problem it comes to solve in the map's own words, its `## Frame` section, and step 3's data tables/);
});

test('design\'s pointer names the user map', () => {
    assert.match(rulesFor('design').join(' '), /Read the fankeel-design skill on entry: user map, spec file, design review./);
});

// docs/90-agent/judgements/2026-11-03-mockup-framework-lockin.md, pick D: how
// far a design restructures is the user's choice per project, made at the gate.
test('the design states its restructure scale and the user picks it at the gate', () => {
    assert.ok(FLAT.includes('The design states its scale, and the user picks it at the gate: refine (blocks inside existing screens), restructure screens (new, merged or removed screens and entries), or replace the shell or navigation.'));
});

test('the approach sentence names the part redesigned, and a shell restructure names the shell', () => {
    assert.ok(FLAT.includes('The approach sentence names the part being redesigned; a shell restructure names the shell.'));
});
