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

test('fankeel-build: a pause on a neighbour cites the same rule', () => {
    assert.ok(skill('fankeel-build').includes('A pause on a neighbour: `next` `等 <id8>：<why>`, then the `wait:` line in the background (fankeel skill, option 3).'));
});

test('fankeel-land: the red stop pauses with 等 <id8>： and its wait: line, no hand-written next', () => {
    const para = skill('fankeel-land').split(/\r?\n\r?\n/).find((p) => p.startsWith('Per `owned by <id8>'));
    assert.ok(para, 'the red stop paragraph is gone');
    const flat = para.replace(/\s+/g, ' ');
    assert.match(flat, /`next` `等 <id8>：<test>`; run its `wait:` line \(`node <plugin>\/scripts\/wait\.js --for <id8> …`\) with `run_in_background`, end turn\./);
    assert.doesNotMatch(flat, /已在背景/);
});

test('fankeel-land: every notify: line task.js land prints goes out before the gate', () => {
    const flat = skill('fankeel-land').replace(/\s+/g, ' ');
    assert.ok(flat.includes('Send each `notify:` line `task.js land` prints before the gate: SendMessage, else `mcp__ccd_session_mgmt__send_message`, else the user.'));
});

test('the notify: lines the skills send are what registry.notifyLines prints', () => {
    const registry = require('../lib/registry.js');
    const waiter = { sessionId: 'aaaaaaaa1111', task: 't', why: 'w', since: '2026-11-16T00:00:00.000Z', host: 'local_h' };
    const lines = registry.notifyLines([waiter], { sessionId: 'bbbbbbbb2222', task: 'B task' }, 'land');
    assert.deepEqual(lines, ['notify: SendMessage to=local_h — "bbbbbbbb（B task）已 land，你等的「w」可以重跑了"']);
    const down = registry.notifyLines([Object.assign({}, waiter, { host: null })], { sessionId: 'bbbbbbbb2222', task: 'B task' }, 'stand down');
    assert.deepEqual(down, ['notify: aaaaaaaa 沒有 host — 它的 wait.js 會自己醒']);
});
