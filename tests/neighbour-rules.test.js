'use strict';
// docs/90-agent/plans/2026-11-16-neighbour-notify-design.md §A 第四條、§B 第四條:
// a session pausing on a neighbour writes `等 <id8>：<why>` as its next and runs
// the `wait:` line task.js next prints; a land or stand down sends each
// `notify:` line. The rule text that says so, pinned where it is read.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { controlFor, NAMES } = require('../lib/stages.js');

const ROOT = path.join(__dirname, '..');
const skill = (n) => fs.readFileSync(path.join(ROOT, 'skills', n, 'SKILL.md'), 'utf8');
const PAUSE = 'Neighbour pause: `next` `等 <id8>：<why>`; do what the `wait:` line says.';

test('every controlled stage tells its controller how to pause on a neighbour', () => {
    for (const stage of NAMES) {
        const rules = controlFor(stage, { 'stage.agents': NAMES.slice() }, { task: '<plugin>/scripts/task.js', session: 'sid' }).rules;
        const line = rules.find((r) => r.startsWith('`node <plugin>/scripts/task.js stage <word> --session sid`'));
        assert.ok(line, stage + ': no stage-word rule');
        assert.ok(line.endsWith(' ' + PAUSE), stage + ': ' + line);
        assert.equal(rules.filter((r) => r.includes('Neighbour pause')).length, 1, stage);
    }
});

test('the next the pause rule asks for is the one registry.neighbourIn reads', () => {
    const filled = PAUSE.match(/`(等 <id8>：<why>)`/)[1].replace('<id8>', '0123abcd').replace('<why>', 'B land');
    assert.equal(filled.match(/等\s*([0-9a-f]{8})/)[1], '0123abcd');
});

test('the fankeel skill: option 3 names the neighbour pause', () => {
    assert.ok(skill('fankeel').includes('| option 3 | pause. The description says what `next` will be set to; on a neighbour, `等 <id8>：<why>`, then run the `wait:` line it prints in the background. | ≤100 字 |'));
});

test('the fankeel skill: Stand down sends each notify: line, with two fallbacks', () => {
    const row = skill('fankeel').split(/\r?\n/).find((l) => l.startsWith('| **Stand down** |'));
    assert.ok(row, 'the Stand down row is gone');
    assert.match(row, /then send each `notify:` line: SendMessage, else `mcp__ccd_session_mgmt__send_message`, else the user\)/);
    assert.doesNotMatch(row, /via `wait\.js --for`/);
});
