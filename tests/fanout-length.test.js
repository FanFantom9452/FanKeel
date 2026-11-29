'use strict';

// fanout-length (2026-11-29 todo-patrol §6): a fan-out piped to
// scripts/fanout.js as one Bash heredoc dies in the shell, before the script
// runs, once the command passes a length. lib/workflow-fanout.js names that
// length; scripts/fanout.js takes the items in parts under it.
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');

const { MEASURED_MAX, PART_MAX, tooLongHint, checkItems } = require('../lib/workflow-fanout.js');

test('PART_MAX leaves at least 400 characters of command line under the measured cut', () => {
    assert.ok(Number.isInteger(MEASURED_MAX) && MEASURED_MAX > 0, 'MEASURED_MAX ' + MEASURED_MAX);
    assert.ok(Number.isInteger(PART_MAX) && PART_MAX + 400 <= MEASURED_MAX, PART_MAX + ' + 400 > ' + MEASURED_MAX);
});

test('the hint names the cut, what was read, and the two commands that get around it', () => {
    const h = tooLongHint(13478);
    assert.match(h, new RegExp('over about ' + MEASURED_MAX + ' characters'));
    assert.match(h, /read 13478/);
    assert.match(h, new RegExp('at most ' + PART_MAX + ' characters'));
    assert.match(h, /`fanout\.js add`/);
    assert.match(h, /`fanout\.js write --pending`/);
});

test('the hint says each single quote counts as 5', () => {
    assert.match(tooLongHint(9000), /each single quote in them counts as 5/);
});

test('checkItems refuses what fanoutScript refuses, in the same words', () => {
    assert.throws(() => checkItems([]), /no items/);
    assert.throws(() => checkItems('x'), /no items/);
    assert.throws(() => checkItems([{ label: 'a', prompt: 'p', agentType: 'x' }]), /no model[^\n]*a/);
    assert.throws(() => checkItems([{ label: 'b', model: 'sonnet' }]), /no prompt or agentType on b/);
    assert.doesNotThrow(() => checkItems([{ label: 'c', prompt: 'p', agentType: 'x', model: 'sonnet' }]));
});

// The probe: the longest `bash -c` heredoc command that still reaches node
// whole. Off unless FANKEEL_PROBE_BASH names a bash; it prints its numbers.
function probeCommand(n) {
    const node = process.execPath.replace(/\\/g, '/');
    const head = '"' + node + '" -e "let s=0;process.stdin.on(\'data\',(d)=>{s+=d.length}).on(\'end\',()=>process.stdout.write(String(s)))" <<\'EOF\'\n';
    const tail = 'EOF\n';
    const room = Math.max(0, n - head.length - tail.length);
    const whole = Math.floor(room / 100);
    const rest = room % 100;
    const body = ('x'.repeat(99) + '\n').repeat(whole) + (rest ? 'x'.repeat(rest - 1) + '\n' : '');
    return { cmd: head + body + tail, body: body.length };
}

test('probe: the longest bash -c heredoc command that reaches node whole', { skip: !process.env.FANKEEL_PROBE_BASH }, () => {
    const bash = process.env.FANKEEL_PROBE_BASH;
    const runs = (n) => {
        const c = probeCommand(n);
        const r = spawnSync(bash, ['-c', c.cmd], { encoding: 'utf8' });
        return r.status === 0 && r.stdout.trim() === String(c.body);
    };
    assert.ok(runs(2000), 'a 2,000-character command must run under ' + bash);
    let lo = 2000;
    let hi = 30000;
    if (runs(hi)) {
        console.log('probe: ' + bash + ' ran ' + hi + ' characters whole');
        return;
    }
    while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (runs(mid)) lo = mid;
        else hi = mid;
    }
    console.log('probe: ' + bash + ' runs ' + lo + ' characters, fails at ' + hi);
});

const fs = require('node:fs');
const path = require('node:path');
const { main } = require('../scripts/fanout.js');
const { dirFor } = require('../lib/handoff.js');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const READER = 'fankeel:fankeel-reader';
const SID = 'aaaaaaaa-0000-4000-8000-0000000000e6';
const item = (n) => ({ label: 'r' + n, prompt: 'read ' + n, agentType: READER, model: 'sonnet' });

function registryRoot() {
    const root = tmp('fankeel-fanout-length-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    const data = { task: 't', stage: 'ask', active: true, started: '2026-11-29T02:07:31.000Z', updated: new Date().toISOString() };
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify(data));
    return { root, dir: dirFor(registry.resolveRoot(root), data) };
}

test('add appends in parts, and write --pending writes every item in order and empties the list', () => {
    const { root, dir } = registryRoot();
    const add = ['add', '--session', SID, '--stage', 'ask', '--items', '-', '--root', root];
    const one = main(add, () => JSON.stringify([item(1), item(2)]));
    const two = main(add, () => JSON.stringify(item(3)));
    assert.deepEqual([one.code, two.code], [0, 0]);
    const pending = dir + '/fanout-ask-pending.json';
    assert.equal(one.text, 'pending: ' + pending + ' — 2 items');
    assert.equal(two.text, 'pending: ' + pending + ' — 3 items');
    const out = main(['write', '--session', SID, '--stage', 'ask', '--inflight', '19', '--pending', '--root', root], () => '');
    assert.equal(out.code, 0);
    assert.equal(out.text, 'workflow: ' + dir + '/workflow-ask-1.js');
    const script = fs.readFileSync(dir + '/workflow-ask-1.js', 'utf8');
    const at = ['r1', 'r2', 'r3'].map((l) => script.indexOf('"label": "' + l + '"'));
    assert.ok(at[0] > 0 && at[0] < at[1] && at[1] < at[2], 'labels in order: ' + at.join(', '));
    assert.deepEqual(JSON.parse(fs.readFileSync(pending, 'utf8')), []);
});

test('write --agents --pending writes the items file from the parts', () => {
    const { root, dir } = registryRoot();
    main(['add', '--session', SID, '--stage', 'ask', '--items', '-', '--root', root], () => JSON.stringify([item(1), item(2)]));
    const out = main(['write', '--agents', '--session', SID, '--stage', 'ask', '--pending', '--root', root], () => '');
    assert.equal(out.code, 0);
    assert.equal(out.text, 'fanout: ' + dir + '/fanout-ask-1.json');
    assert.deepEqual(JSON.parse(fs.readFileSync(dir + '/fanout-ask-1.json', 'utf8')), [item(1), item(2)]);
});

test('add refuses an item with no model and leaves the pending list as it was', () => {
    const { root, dir } = registryRoot();
    const add = ['add', '--session', SID, '--stage', 'ask', '--items', '-', '--root', root];
    main(add, () => JSON.stringify(item(1)));
    const bad = main(add, () => JSON.stringify({ label: 'x', prompt: 'p', agentType: READER }));
    assert.equal(bad.code, 2);
    assert.match(bad.text, /no model[^\n]*x/);
    assert.deepEqual(JSON.parse(fs.readFileSync(dir + '/fanout-ask-pending.json', 'utf8')), [item(1)]);
});

test('write --pending with nothing added, and --items with --pending, are refused', () => {
    const { root } = registryRoot();
    const base = ['write', '--session', SID, '--stage', 'ask', '--inflight', '3', '--root', root];
    const none = main(base.concat(['--pending']), () => '');
    assert.equal(none.code, 2);
    assert.match(none.text, /nothing pending for stage ask/);
    const both = main(base.concat(['--pending', '--items', '-']), () => '[]');
    assert.equal(both.code, 2);
    assert.match(both.text, /--items and --pending are one or the other/);
    const addPending = main(['add', '--session', SID, '--stage', 'ask', '--pending', '--root', root], () => '');
    assert.equal(addPending.code, 2);
});

test('a stdin cut mid-JSON names the length it read and the way around the cut', () => {
    const { root } = registryRoot();
    const cut = JSON.stringify([item(1), item(2)]).slice(0, 40);
    const out = main(['write', '--session', SID, '--stage', 'ask', '--inflight', '3', '--items', '-', '--root', root], () => cut);
    assert.equal(out.code, 2);
    assert.match(out.text, /^fanout: --items is not a readable JSON array: /);
    assert.match(out.text, /this one read 40\)/);
    assert.match(out.text, /`fanout\.js add`/);
});

// lib/children.js's held hand-back names the fan-out command, so it also
// sends a long list in parts. tests/fanout-rules.test.js pins the same
// sentence in the agent and skill files (Task 3).
const { heldReason } = require('../lib/children.js');

const partsRule = (n) => 'Past ' + n + ' characters of items, a Bash command is cut before fanout.js reads it:'
    + ' send them in parts, `fanout.js add --session <id> --stage <stage> --items -` once per part,'
    + ' then the same `write` with `--pending` in place of `--items -`.';

test('the held hand-back sends a fan-out past PART_MAX in parts', () => {
    const r = heldReason([{ agentId: 'c1', subagentType: READER }]);
    assert.ok(r.includes(partsRule(PART_MAX)), r);
});
