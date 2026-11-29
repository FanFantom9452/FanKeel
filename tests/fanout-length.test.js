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
