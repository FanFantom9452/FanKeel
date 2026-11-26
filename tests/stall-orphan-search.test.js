'use strict';
// guard-21 (docs/90-agent/todo/guard-21.md 完成條件): lib/stall.js snap() kills
// a find, grep, rg or du whose parent is gone and that has run ORPHAN_MS (10
// min), and writes one line per kill to reaped.log beside the snapshots. Every
// probe is faked, kill included, so nothing here touches a real process.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');

process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-stall-orphan-cfg-');
const stall = require('../lib/stall.js');

const AT = Date.parse('2026-11-25T14:23:00Z');
const MIN = 60000;
const tick = (busy, idle) => ({ model: 'fake', speed: 1, times: { user: busy, nice: 0, sys: 0, idle, irq: 0 } });
const proc = (pid, ppid, name, ageMin, cmd) => ({ pid, ppid, name, cpuS: 1, mem: 1048576, started: AT - ageMin * MIN, cmd });

// pid 7 is alive; 998 and 999 are gone from the listing.
const FIND = proc(33972, 999, 'find.exe', 160, '"C:\\Program Files\\Git\\usr\\bin\\find.exe" / -name x');
const ROWS = [
    proc(7, 1, 'bash.exe', 200, 'bash -c x'),
    FIND,
    proc(41, 7, 'find.exe', 60, 'find . -name x'),
    proc(42, 998, 'grep.exe', 3, 'grep -r x .'),
    proc(43, 998, 'node.exe', 60, 'node x.js'),
];

function probe(rows, killed, over) {
    let calls = 0;
    return {
        platform: 'linux',
        now: () => AT,
        wait: async () => {},
        cpus: () => (calls++ === 0 ? [tick(1000, 9000), tick(1000, 9000)] : [tick(1300, 9700), tick(1300, 9700)]),
        mem: () => ({ free: 1, total: 2 }),
        uptime: () => 7200,
        exec: async () => ({ code: 1, stdout: '', stderr: '', timedOut: false, error: null }),
        sample: async () => ({ first: rows, second: rows, ms: 2000 }),
        git: async () => ({ ms: 1 }),
        net: async () => 1,
        nodeProcs: () => [],
        roots: () => [],
        worktrees: async () => [],
        tmpdirs: () => [],
        agentDirs: () => 0,
        remote: async () => null,
        allProcs: () => [],
        kill: (pid) => { killed.push(pid); return true; },
        ...over,
    };
}

function logOf(dir) {
    try {
        return fs.readFileSync(path.join(dir, 'reaped.log'), 'utf8').split('\n').filter(Boolean);
    } catch (e) {
        if (e.code === 'ENOENT') return [];
        throw e;
    }
}

test('an orphan find past the limit is killed, with exactly one log line', async () => {
    const dir = tmp('fankeel-stall-orphan-');
    const killed = [];
    const { rec } = await stall.snap({ dir, repo: dir, now: AT, probe: probe(ROWS, killed) });
    assert.deepEqual(killed, [33972]);
    const log = logOf(dir);
    assert.equal(log.length, 1);
    assert.match(log[0], /^2026-11-25T14:23:00\.000Z reaped 33972 find\.exe, 160 min old, parent 999 gone: .*find\.exe" \/ -name x$/);
    assert.ok(!rec.errors.some((e) => e.startsWith('reaped')), rec.errors.join('; '));
    assert.ok(!('reaped' in rec), 'the record keeps its keys');
});

test('the next snap, with the search gone, adds no line', async () => {
    const dir = tmp('fankeel-stall-orphan-');
    const killed = [];
    await stall.snap({ dir, repo: dir, now: AT, probe: probe(ROWS, killed) });
    await stall.snap({ dir, repo: dir, now: AT, probe: probe(ROWS.filter((x) => x !== FIND), killed) });
    assert.deepEqual(killed, [33972]);
    assert.equal(logOf(dir).length, 1);
});

test('grep, rg and du orphans past the limit are killed too; a parented or young one is not', async () => {
    const dir = tmp('fankeel-stall-orphan-');
    const killed = [];
    const rows = [
        proc(51, 999, 'grep', 30, 'grep -r x /'),
        proc(52, 999, 'rg.exe', 30, 'rg foo C:\\'),
        proc(53, 999, 'du.exe', 30, 'du -sh /c'),
        proc(54, 7, 'du.exe', 30, 'du -sh .'),
        proc(55, 999, 'rg.exe', 9, 'rg foo .'),
        proc(7, 1, 'bash.exe', 60, 'bash'),
    ];
    await stall.snap({ dir, repo: dir, now: AT, probe: probe(rows, killed) });
    assert.deepEqual(killed.sort((a, b) => a - b), [51, 52, 53]);
    assert.equal(logOf(dir).length, 3);
});

test('a kill that fails writes no line', async () => {
    const dir = tmp('fankeel-stall-orphan-');
    const killed = [];
    await stall.snap({ dir, repo: dir, now: AT, probe: probe(ROWS, killed, { kill: (pid) => { killed.push(pid); return false; } }) });
    assert.deepEqual(killed, [33972]);
    assert.deepEqual(logOf(dir), []);
});

test("when the sample fails, the processes('*') listing is read instead", async () => {
    const dir = tmp('fankeel-stall-orphan-');
    const killed = [];
    const over = { sample: async () => { throw new Error('no ps'); }, allProcs: () => ROWS };
    const { rec } = await stall.snap({ dir, repo: dir, now: AT, probe: probe([], killed, over) });
    assert.deepEqual(killed, [33972]);
    assert.equal(logOf(dir).length, 1);
    assert.ok(rec.suspects.some((s) => s.pid === 33972));
});
