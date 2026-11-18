'use strict';
// lib/stall.js busiest() through snap(): each top row names its parent's
// name and command line, so a grep reading stdin shows the pipeline that fed
// it (docs/90-agent/judgements/2026-11-18-search-scope.md, pick 3). Every
// probe member is faked, as in tests/stall-snap.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const tmp = require('./tmp.js');

process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-stall-parent-cfg-');
const stall = require('../lib/stall.js');

const AT = Date.parse('2026-11-18T01:39:18Z');
const tick = (busy, idle) => ({ model: 'fake', speed: 1, times: { user: busy, nice: 0, sys: 0, idle, irq: 0 } });
const proc = (pid, ppid, name, started, cmd) => ({ pid, ppid, name, cpuS: 10, mem: 1048576, started, cmd });

// Both listings hold the same rows; each pid in `busy` spends one more
// cpu-second in the second, so it ranks above the idle ones.
function listing(rows, busy) {
    const first = rows.map((r) => ({ ...r }));
    const second = rows.map((r) => (busy.includes(r.pid) ? { ...r, cpuS: r.cpuS + 1 } : { ...r }));
    return { first, second, ms: 2000 };
}

function probe(sample) {
    let calls = 0;
    return {
        platform: 'linux',
        now: () => AT,
        wait: async () => {},
        cpus: () => (calls++ === 0 ? [tick(1000, 9000), tick(1000, 9000)] : [tick(1300, 9700), tick(1300, 9700)]),
        mem: () => ({ free: 1, total: 2 }),
        uptime: () => 1,
        exec: async () => ({ code: 1, stdout: '', stderr: '', timedOut: false, error: null }),
        sample: async () => sample,
        git: async () => ({ ms: 1 }),
        net: async () => 1,
        nodeProcs: () => [],
        roots: () => [],
        worktrees: async () => [],
        tmpdirs: () => [],
        agentDirs: () => 0,
        remote: async () => null,
    };
}

async function snap(sample) {
    const dir = tmp('fankeel-stall-parent-');
    return (await stall.snap({ dir, repo: dir, now: AT, probe: probe(sample) })).rec;
}
const rowOf = (rec, pid) => rec.top.find((x) => x.pid === pid);

test('a top row carries its parent\'s name and command line', async () => {
    const pipe = 'bash -c "cat dump.html | grep -o \'class=.\\{0,2600\\}\'"';
    const rec = await snap(listing([
        proc(33116, 900, 'bash.exe', AT - 120000, pipe),
        proc(40112, 33116, 'grep.exe', AT - 54000, 'grep.exe -o "class=.\\{0,2600\\}"'),
    ], [40112]));
    assert.deepEqual(rowOf(rec, 40112).parent, { name: 'bash.exe', cmd: pipe });
    assert.equal(rowOf(rec, 33116).parent, null, 'ppid 900 is in neither listing: it has exited');
    assert.deepEqual(Object.keys(rowOf(rec, 40112)), ['pid', 'ppid', 'name', 'cpu', 'mem', 'started', 'cmd', 'parent']);
});

test('the parent keeps 1000 characters of its command line, the row its own 200', async () => {
    const wrapper = 'bash -c "source /c/Users/u/.claude/shell-snapshots/snapshot-bash.sh && eval \'' + 'x'.repeat(1500) + '\'"';
    const rec = await snap(listing([
        proc(50, 1, 'bash.exe', AT - 120000, wrapper),
        proc(51, 50, 'grep.exe', AT - 60000, 'grep.exe ' + 'y'.repeat(400)),
    ], [51]));
    const row = rowOf(rec, 51);
    assert.equal(row.cmd.length, 200);
    assert.equal(row.parent.cmd, wrapper.slice(0, 1000));
});

test('a parent that started after its child is a reused pid', async () => {
    const rec = await snap(listing([
        proc(60, 1, 'late.exe', AT - 1000, 'late.exe'),
        proc(61, 60, 'child.exe', AT - 60000, 'child.exe'),
        proc(70, 1, 'jitter.exe', AT - 55000, 'jitter.exe'),
        proc(71, 70, 'kid.exe', AT - 60000, 'kid.exe'),
    ], [61, 71]));
    assert.equal(rowOf(rec, 61).parent, null, 'started 59 s after its child: not its parent');
    assert.deepEqual(rowOf(rec, 71).parent, { name: 'jitter.exe', cmd: 'jitter.exe' }, '5 s is listing jitter, not reuse');
});

test('ppid 0 is no parent, and a parent with no start time or command line still counts', async () => {
    const rec = await snap(listing([
        proc(0, 0, 'System Idle Process', null, null),
        proc(4, 0, 'System', null, null),
        proc(700, 4, 'smss.exe', null, null),
    ], [4, 700]));
    assert.equal(rowOf(rec, 0), undefined, 'pid 0 never ranks');
    assert.equal(rowOf(rec, 4).parent, null);
    assert.deepEqual(rowOf(rec, 700).parent, { name: 'System', cmd: '' });
});
