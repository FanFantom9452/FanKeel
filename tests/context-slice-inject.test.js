'use strict';
// Where context.md reaches an agent: the brain brief and the plain subagent
// brief (lib/render.js pushContext) and ledger.js brief --prefix. Each carries
// only slice()'s lines (docs/90-agent/plans/2026-11-12-survey-module-miss-design.md §3).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { contextPath } = require('../lib/handoff.js');
const { prefix } = require('../scripts/ledger.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'brief.js');
const SESSION = 'aaaaaaaa-0000-4000-8000-000000000003';
const STARTED = '2026-09-19T09:30:12.345Z';
const FACTS = [
    '- survey saw the ramp — lib/ramp.js:3 @ abc1234 [survey]',
    '- survey saw the band — lib/band.js:9 @ abc1234 [survey]',
    '- build wrote the tint — lib/tint.js:4 @ abc1234 [build]',
    '- an old fact — lib/old.js:1 @ abc1234',
].join('\n') + '\n';

function seed(root, data) {
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, SESSION + '.json'), JSON.stringify(Object.assign({ task: 'x', active: true, started: STARTED, updated: new Date().toISOString() }, data), null, 2) + '\n');
    const file = contextPath(root, { started: STARTED });
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, FACTS);
    return file;
}

const brief = (root, type) => JSON.parse(execFileSync(process.execPath, [HOOK], {
    input: JSON.stringify({ session_id: SESSION, cwd: root, hook_event_name: 'SubagentStart', agent_id: 'agt_01', agent_type: type || 'general-purpose' }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-') }),
})).hookSpecificOutput.additionalContext;

test('a build subagent brief carries build\'s lines, the lines on its claims and the unstamped ones, not survey\'s others', () => {
    const root = tmp('fankeel-slice-brief-');
    seed(root, { stage: 'build', claims: ['lib/ramp.js'] });
    const text = brief(root);
    assert.match(text, /survey saw the ramp/);
    assert.doesNotMatch(text, /survey saw the band/);
    assert.match(text, /build wrote the tint/);
    assert.match(text, /an old fact/);
});

test('a design brain brief carries survey\'s lines but not build\'s', () => {
    const root = tmp('fankeel-slice-brain-');
    fs.mkdirSync(path.join(root, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': ['design'] }));
    seed(root, { stage: 'design', claims: [] });
    const text = brief(root, 'fankeel:fankeel-brain');
    assert.match(text, /survey saw the band/);
    assert.doesNotMatch(text, /build wrote the tint/);
});

test('a brief whose stage cap cut lines names how many and the file', () => {
    const root = tmp('fankeel-slice-cap-');
    const file = seed(root, { stage: 'land', claims: [] });
    fs.appendFileSync(file, '- land one ' + 'x'.repeat(150) + ' — lib/l.js:1 @ abc1234 [land]\n- land two ' + 'y'.repeat(150) + ' — lib/l.js:2 @ abc1234 [land]\n');
    const text = brief(root);
    assert.match(text, /land two/);
    assert.doesNotMatch(text, /land one/);
    assert.match(text, /… and 2 older facts, in \S*context\.md/);
});

test('ledger.js brief --prefix carries the lines on the group\'s Files, build\'s lines and the unstamped ones', () => {
    const root = tmp('fankeel-slice-prefix-');
    seed(root, { stage: 'build', claims: [] });
    const dir = path.join(root, 'docs', 'plans');
    fs.mkdirSync(dir, { recursive: true });
    const plan = path.join(dir, 'sample.md');
    fs.writeFileSync(plan, [
        '# Sample Implementation Plan', '',
        '**Goal:** a fixture.', '**Architecture:** n/a.', '**Tech Stack:** n/a.', '**Spec:** design.md', '',
        '## Global Constraints', '', '- none', '',
        '## Task 1: ramp', '',
        '**Files:**', '- Modify: `lib/ramp.js` — the ramp', '- Test: `tests/ramp.test.js`', '',
        '**Interfaces:**', '- Consumes: none', '- Produces: none', '',
        '**Dispatch:** implementer, sonnet — mechanical.', '', '1. step', '',
    ].join('\n'));
    const out = prefix(root, plan, 1);
    assert.match(out, /survey saw the ramp/);
    assert.doesNotMatch(out, /survey saw the band/);
    assert.match(out, /build wrote the tint/);
    assert.match(out, /an old fact/);
});
