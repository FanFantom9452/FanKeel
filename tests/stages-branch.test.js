'use strict';

// docs/99-archive/2026-11-16-branch-gap-design.md §4: init asks once for the working line and how often
// it returns to main (written as branch.limit / branch.theme), and survey copies task.js start's distance
// line into its report and the gate's plain.risk. Both ride blocks that are capped; the caps are asserted
// where they live (tests/render.test.js, tests/stages.test.js, tests/stage-registry.test.js), and the
// numbers here are the ones this change was measured against.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { INIT, INIT_TEMPLATE, byName, templateFor } = require('../lib/stages.js');
const { renderInit, sizeAtReference } = require('../lib/render.js');

const ROOT = path.join(__dirname, '..');
const MINE = 'aaaaaaaa-1111-2222-3333-444444444444';
const STATION = { file: 'C:/Users/you/.claude/fankeel/station.html', live: 2, stale: 8, down: 131 };

test('init asks the working line and how often it returns to main, once per project, into branch.limit and branch.theme', () => {
    const rule = INIT.find((r) => r.includes('branch.limit'));
    assert.ok(rule, 'no INIT rule names branch.limit');
    assert.match(rule, /^AskUserQuestion, never prose: project if several, task;/);
    assert.match(rule, /no `branch\.limit` in `\.fankeel\/profile\.json`/, 'asked only while the project has not answered');
    assert.match(rule, /working line, how often back to main/);
    assert.match(rule, /`profile set branch\.limit`\/`branch\.theme`/);
    assert.ok(!INIT.some((r) => r.includes('the root holds several')), 'the old project rule is still there beside the new one');
});

test('init stays under its cap with the question, with and without a station line', () => {
    assert.ok(sizeAtReference(renderInit({ sessionId: MINE })) < 1400);
    assert.ok(sizeAtReference(renderInit({ sessionId: MINE, station: STATION })) < 1400);
    assert.match(INIT_TEMPLATE, /^<TODO clusters, or recent commits>$/m);
});

test('survey copies task.js start\'s branch: line into the report and plain.risk', () => {
    assert.match(templateFor('survey'), /^branch: <start's branch: line\|none>, also plain\.risk$/m);
    const lines = templateFor('survey').split('\n');
    assert.ok(lines.indexOf('branch: <start\'s branch: line|none>, also plain.risk') < lines.indexOf('class: <class> — <why>'), 'the line sits above class:');
});

// R5 (docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §1): the survey
// rule names a template slot, and the slot sits right under `planned, not built:`.
test('survey reads the area\'s docs into a `doc differs:` slot under planned, not built', () => {
    const rules = byName('survey').rules;
    assert.equal(rules.length, 7);
    assert.ok(rules.includes('Read the docs for this area; fill `doc differs:`.'));
    assert.ok(!rules.some((r) => r.startsWith('Read whatever documents')), 'the old wording is still there beside the new one');
    assert.ok(rules.some((r) => r.startsWith('Scope from the tree before the first term. Capped scan: `--all`; truncated: `--root`;')));
    const lines = templateFor('survey').split('\n');
    const at = lines.indexOf('doc differs: <doc path:line vs code path:line, or "none">');
    assert.ok(at !== -1, 'the survey template has no doc differs: line');
    assert.equal(lines[at - 1], 'planned, not built: <pages or "none">');
});

test('survey\'s committed prompt bytes are the regenerated ones, and its own part fits STAGE_CAP', () => {
    const { buildRegistry } = require('../lib/stage-registry.js');
    const { STAGE_CAP } = require('../lib/render.js');
    const now = buildRegistry(ROOT).stages.find((s) => s.name === 'survey');
    const was = JSON.parse(fs.readFileSync(path.join(ROOT, 'skills', 'registry.json'), 'utf8')).stages.find((s) => s.name === 'survey');
    assert.equal(now.prompt_bytes, was.prompt_bytes, 'survey bytes moved; run node scripts/stage-registry.js');
    assert.deepEqual(now.prompt_parts, was.prompt_parts);
    assert.ok(now.prompt_parts.own <= STAGE_CAP, 'survey own part is ' + now.prompt_parts.own + ' of ' + STAGE_CAP);
});
