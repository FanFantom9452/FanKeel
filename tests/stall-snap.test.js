'use strict';
// lib/stall.js snap(): docs/99-archive/2026-11-15-stall-watch-design.md
// §1, §3 and §4. Every probe member that would touch the machine is faked,
// so nothing here lists processes, runs git or opens a socket.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const net = require('node:net');
const { EventEmitter } = require('node:events');
const path = require('node:path');
const tmp = require('./tmp.js');

process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-stall-cfg-');
const stall = require('../lib/stall.js');

const AT = Date.parse('2026-11-15T12:00:00Z');
const MIB = 1048576;
const KEYS = ['at', 'platform', 'repo', 'uptimeS', 'cpu', 'mem', 'top', 'suspects', 'fankeel', 'gitMs', 'gitTimeout', 'netMs', 'remote', 'alert', 'errors'];
const tick = (busy, idle) => ({ model: 'fake', speed: 1, times: { user: busy, nice: 0, sys: 0, idle, irq: 0 } });
const row = (pid, cpuS, cmd) => ({ pid, ppid: 1, name: path.basename(cmd.split(' ')[0]), cpuS, mem: pid * MIB, started: AT - 60000, cmd });
const failed = { code: 1, stdout: '', stderr: '', timedOut: false, error: null };
const ok = (stdout) => ({ code: 0, stdout, stderr: '', timedOut: false, error: null });

// Thirty processes: pid n spends n * 0.04 cpu-seconds of the 2 s window, which
// is n % of two cpus. pid 0 is Windows' System Idle Process and must never rank.
function rows(extra) {
    const first = [row(0, 0, 'idle')];
    const second = [row(0, 3, 'idle')];
    for (let n = 1; n <= 30; n++) {
        first.push(row(n, 10, 'proc' + n));
        second.push(row(n, 10 + n * 0.04, 'proc' + n));
    }
    return { first, second: second.concat(extra || []), ms: 2000 };
}

// Two cpus at 30 % between the two os.cpus() reads; 10 of 16 GiB in use.
function fake(over) {
    let calls = 0;
    return {
        platform: 'linux',
        now: () => AT,
        wait: async () => {},
        cpus: () => (calls++ === 0 ? [tick(1000, 9000), tick(1000, 9000)] : [tick(1300, 9700), tick(1300, 9700)]),
        mem: () => ({ free: 6 * 1024 * MIB, total: 16 * 1024 * MIB }),
        uptime: () => 3600.4,
        exec: async () => failed,
        sample: async () => rows(),
        git: async () => ({ ms: 120 }),
        net: async () => 35,
        nodeProcs: () => [],
        roots: () => [],
        worktrees: async () => [],
        tmpdirs: () => [],
        allProcs: () => [],
        ...over,
    };
}
const lines = (file) => fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));

test('one snap appends one JSON line holding every field', async () => {
    const dir = tmp('fankeel-stall-');
    const { rec, file } = await stall.snap({ dir, repo: dir, now: AT, probe: fake() });
    assert.equal(file, path.join(dir, '2026-11-15.jsonl'));
    const got = lines(file);
    assert.equal(got.length, 1);
    assert.deepEqual(Object.keys(got[0]), KEYS);
    assert.deepEqual(got[0], rec);
    assert.equal(rec.at, AT);
    assert.equal(rec.platform, 'linux');
    assert.equal(rec.repo, path.resolve(dir));
    assert.equal(rec.uptimeS, 3600);
    assert.equal(rec.cpu, 30);
    assert.deepEqual(rec.mem, { free: 6 * 1024 * MIB, total: 16 * 1024 * MIB, pct: 62.5 });
    assert.deepEqual(rec.top[0], { pid: 30, ppid: 1, name: 'proc30', cpu: 30, mem: 30 * MIB, started: AT - 60000, cmd: 'proc30', parent: { name: 'proc1', cmd: 'proc1' } });
    assert.deepEqual(rec.top.map((x) => x.pid), [30, 29, 28, 27, 26, 25, 24, 23, 22, 21]);
    assert.equal(rec.gitMs, 120);
    assert.equal(rec.gitTimeout, false);
    assert.equal(rec.netMs, 35);
    assert.equal(rec.alert, false);
    assert.deepEqual(rec.errors, []);
    await stall.snap({ dir, repo: dir, now: AT + 600e3, probe: fake() });
    assert.equal(lines(file).length, 2, 'the same UTC day appends to the same file');
});

test('a git timeout, a busy machine or a slow network marks alert and keeps 25', async () => {
    const dir = tmp('fankeel-stall-');
    const long = { ...row(31, 0.4, 'long'), cmd: 'long ' + 'x'.repeat(300) };
    const { rec } = await stall.snap({ dir, repo: dir, now: AT, probe: fake({ git: async () => ({ timeout: true }), sample: async () => rows([long]) }) });
    assert.equal(rec.gitMs, null);
    assert.equal(rec.gitTimeout, true);
    assert.equal(rec.alert, true);
    assert.equal(rec.top.length, 25);
    assert.ok(rec.errors.includes('gitMs: timeout 30000 ms'), rec.errors.join('; '));
    assert.equal(rec.top.find((x) => x.pid === 31).cmd.length, 200);
    let n = 0;
    const busy = fake({ cpus: () => (n++ === 0 ? [tick(0, 1000)] : [tick(900, 1100)]) });
    assert.equal((await stall.snap({ dir, repo: dir, now: AT, probe: busy })).rec.alert, true, 'cpu 90 alerts');
    assert.equal((await stall.snap({ dir, repo: dir, now: AT, probe: fake({ net: async () => 2500 }) })).rec.alert, true, 'netMs 2500 alerts');
});

test('a file whose day ended 48 h before the record is deleted; younger ones and reports stay', async () => {
    const dir = tmp('fankeel-stall-');
    for (const f of ['2026-11-12.jsonl', '2026-11-13.jsonl', 'report-20261112T000000Z.md']) fs.writeFileSync(path.join(dir, f), '{}\n');
    await stall.snap({ dir, repo: dir, now: AT, probe: fake() });
    assert.deepEqual(fs.readdirSync(dir).sort(), ['2026-11-13.jsonl', '2026-11-15.jsonl', 'report-20261112T000000Z.md']);
});

test('past 20 MB the oldest files go first, and never the one just written', async () => {
    const dir = tmp('fankeel-stall-');
    fs.writeFileSync(path.join(dir, '2026-11-13.jsonl'), Buffer.alloc(12 * MIB, '\n'));
    fs.writeFileSync(path.join(dir, '2026-11-14.jsonl'), Buffer.alloc(6 * MIB, '\n'));
    fs.writeFileSync(path.join(dir, '2026-11-15.jsonl'), Buffer.alloc(6 * MIB, '\n'));
    await stall.snap({ dir, repo: dir, now: AT, probe: fake() });
    assert.deepEqual(fs.readdirSync(dir).sort(), ['2026-11-14.jsonl', '2026-11-15.jsonl']);
});

test('the record\'s own day file stays even when it alone is past 20 MB', async () => {
    const lone = tmp('fankeel-stall-');
    fs.writeFileSync(path.join(lone, '2026-11-14.jsonl'), Buffer.alloc(MIB, '\n'));
    fs.writeFileSync(path.join(lone, '2026-11-15.jsonl'), Buffer.alloc(21 * MIB, '\n'));
    await stall.snap({ dir: lone, repo: lone, now: AT, probe: fake() });
    assert.deepEqual(fs.readdirSync(lone), ['2026-11-15.jsonl']);
    assert.ok(fs.statSync(path.join(lone, '2026-11-15.jsonl')).size > 21 * MIB, 'the day file was appended to, not recreated');
    const fits = tmp('fankeel-stall-');
    fs.writeFileSync(path.join(fits, '2026-11-14.jsonl'), Buffer.alloc(MIB / 2, '\n'));
    fs.writeFileSync(path.join(fits, '2026-11-15.jsonl'), Buffer.alloc(19 * MIB, '\n'));
    await stall.snap({ dir: fits, repo: fits, now: AT, probe: fake() });
    assert.deepEqual(fs.readdirSync(fits).sort(), ['2026-11-14.jsonl', '2026-11-15.jsonl']);
    assert.ok(fs.statSync(path.join(fits, '2026-11-15.jsonl')).size > 19 * MIB);
});

test('an old file that cannot be deleted lands in errors and the record is still written', async () => {
    const dir = tmp('fankeel-stall-');
    fs.mkdirSync(path.join(dir, '2026-11-12.jsonl'));
    const { rec, file } = await stall.snap({ dir, repo: dir, now: AT, probe: fake() });
    assert.ok(rec.errors.some((e) => e.startsWith('prune: ')), rec.errors.join('; '));
    assert.deepEqual(lines(file), [rec], 'the line on disk carries the prune error');
});

test('a probe that fails nulls its own field and the record is still written', async () => {
    const dir = tmp('fankeel-stall-');
    const probe = fake({
        mem: () => { throw new Error('boom'); },
        sample: async () => { throw new Error('ps exited 1'); },
        net: async () => { throw new Error('timeout 5000 ms'); },
    });
    const { rec, file } = await stall.snap({ dir, repo: dir, now: AT, probe });
    assert.equal(rec.mem, null);
    assert.deepEqual(rec.top, []);
    assert.equal(rec.netMs, null);
    assert.equal(rec.cpu, 30, 'the machine-wide figure does not need the process listing');
    for (const e of ['mem: boom', 'top: ps exited 1', 'netMs: timeout 5000 ms']) assert.ok(rec.errors.includes(e), e);
    assert.equal(lines(file).length, 1);
});

test('a pid whose start moved a few seconds keeps its delta; one moved a minute counts from zero', async () => {
    const dir = tmp('fankeel-stall-');
    const p = (pid, cpuS, started) => ({ pid, ppid: 1, name: 'p' + pid, cpuS, mem: 0, started, cmd: 'p' + pid });
    const sample = async () => ({
        first: [p(40, 100, AT - 60000), p(41, 100, AT - 120000)],
        second: [p(40, 100.4, AT - 57000), p(41, 0.2, AT - 60000)],
        ms: 2000,
    });
    const { rec } = await stall.snap({ dir, repo: dir, now: AT, probe: fake({ sample }) });
    const cpu = Object.fromEntries(rec.top.map((x) => [x.pid, x.cpu]));
    assert.equal(cpu[40], 10, 'ps start times jitter by spawn delay and etime flooring');
    assert.equal(cpu[41], 5, 'a reused pid counts from zero');
});

test('a connect that times out reads as 5000 ms and alerts', async () => {
    const dir = tmp('fankeel-stall-');
    const real = net.connect;
    let destroyed = false;
    net.connect = () => {
        const s = new EventEmitter();
        s.setTimeout = (ms) => { assert.equal(ms, 5000); setImmediate(() => s.emit('timeout')); };
        s.destroy = () => { destroyed = true; };
        return s;
    };
    try {
        const { rec } = await stall.snap({ dir, repo: dir, now: AT, probe: fake({ net: undefined }) });
        assert.equal(rec.netMs, 5000);
        assert.equal(rec.alert, true);
        assert.equal(destroyed, true);
        assert.ok(!rec.errors.some((e) => e.startsWith('netMs')), rec.errors.join('; '));
    } finally {
        net.connect = real;
    }
});

test('a sample that fails at once still reads the cpus a whole window apart', async () => {
    const dir = tmp('fankeel-stall-');
    const order = [];
    let n = 0;
    const probe = fake({
        sample: async () => { throw new Error('spawn ps ENOENT'); },
        // The window only ends a macrotask later, after the rejected sample has settled.
        wait: async (ms) => { order.push('wait ' + ms); await new Promise((r) => setImmediate(r)); order.push('waited ' + ms); },
        cpus: () => { order.push('cpus'); return n++ === 0 ? [tick(1000, 9000)] : [tick(1300, 9700)]; },
    });
    const { rec } = await stall.snap({ dir, repo: dir, now: AT, probe });
    assert.deepEqual(order, ['cpus', 'wait 2000', 'waited 2000', 'cpus']);
    assert.equal(rec.cpu, 30);
    assert.deepEqual(rec.top, []);
    assert.ok(rec.errors.includes('top: spawn ps ENOENT'), rec.errors.join('; '));
});

test('darwin and linux read ps twice, 2 s apart, and parse both time formats', async () => {
    const cases = {
        darwin: [['  41     1   0:10.00   2048   05:00 /usr/local/bin/node /x/a.js'],
            ['  41     1   0:10.40   2048   05:02 /usr/local/bin/node /x/a.js'], 10, 302, 1],
        linux: [['    2     0 00:00:00     0 2-00:00:00 [kthreadd]', '    7     1 00:01:05 20480 1-02:03:04 /usr/bin/node /x/b.js'],
            ['    2     0 00:00:00     0 2-00:00:02 [kthreadd]', '    7     1 00:01:07 20480 1-02:03:06 /usr/bin/node /x/b.js'], 50, 93786, 2],
    };
    for (const [platform, [one, two, cpu, ageS, count]] of Object.entries(cases)) {
        const dir = tmp('fankeel-stall-');
        let t = AT;
        const calls = [];
        const exec = async (cmd, args) => {
            if (cmd !== 'ps') return failed;
            calls.push(args);
            return ok((calls.length === 1 ? one : two).join('\n') + '\n');
        };
        const { rec } = await stall.snap({ dir, repo: dir, now: AT, probe: fake({ platform, sample: undefined, now: () => (t += 2000), exec }) });
        const want = ['-A', '-o', 'pid=,ppid=,time=,rss=,etime=,args='];
        assert.deepEqual(calls, [want, want], platform);
        assert.equal(rec.top.length, count, platform);
        assert.equal(rec.top[0].name, 'node', platform);
        assert.equal(rec.top[0].cpu, cpu, platform);
        assert.equal(rec.top[0].started, AT + 4000 - ageS * 1000, platform);
    }
});

test('win32 reads both listings from one PowerShell and never ranks pid 0', async () => {
    const dir = tmp('fankeel-stall-');
    const out = {
        a: [{ pid: 0, cpu: 0, started: null }, { pid: 4, cpu: 1e8, started: AT - 9e6 }],
        b: [{ pid: 0, ppid: 0, name: 'System Idle Process', cpu: 4e7, mem: 8192, started: null, cmd: null },
            { pid: 4, ppid: 0, name: 'node.exe', cpu: 1e8 + 2e7, mem: 64 * MIB, started: AT - 9e6, cmd: 'node.exe C:\\x\\a.js' }],
        ms: 2000,
    };
    const seen = [];
    const exec = async (cmd, args) => {
        seen.push([cmd, args[3]]);
        return String(args[3]).includes('Win32_Process') ? ok(JSON.stringify(out)) : failed;
    };
    const { rec } = await stall.snap({ dir, repo: dir, now: AT, probe: fake({ platform: 'win32', sample: undefined, exec }) });
    assert.equal(seen[0][0], 'powershell.exe');
    assert.match(seen[0][1], /Start-Sleep -Milliseconds 2000/);
    assert.ok(seen[0][1].includes('($t2 + $t3 - $t1) / 2'), 'ms runs from mid-query to mid-query');
    assert.deepEqual(rec.top.map((x) => [x.pid, x.name, x.cpu, x.cmd]), [[4, 'node.exe', 50, 'node.exe C:\\x\\a.js']]);
});

test('a file the cap cannot delete does not stop the next one from going', async () => {
    const dir = tmp('fankeel-stall-');
    fs.mkdirSync(path.join(dir, '2026-11-13.jsonl'));
    fs.writeFileSync(path.join(dir, '2026-11-14.jsonl'), Buffer.alloc(6 * MIB, '\n'));
    fs.writeFileSync(path.join(dir, '2026-11-15.jsonl'), Buffer.alloc(15 * MIB, '\n'));
    const { rec } = await stall.snap({ dir, repo: dir, now: AT, probe: fake() });
    assert.deepEqual(fs.readdirSync(dir).sort(), ['2026-11-13.jsonl', '2026-11-15.jsonl']);
    assert.ok(rec.errors.some((e) => e.startsWith('prune: ')), rec.errors.join('; '));
});

test('fankeel counts its own node processes by script, and its worktrees', async () => {
    const PLUGIN = path.join(__dirname, '..');
    const base = tmp('fankeel-stall-tree-');
    const MAIN = path.join(base, 'repo');
    const TEMP = path.join(base, 'temp');
    const ROOT = path.join(base, 'proj');
    for (const d of ['agent-a1', 'agent-b2', 'desk']) fs.mkdirSync(path.join(MAIN, '.claude', 'worktrees', d), { recursive: true });
    fs.writeFileSync(path.join(MAIN, '.claude', 'worktrees', 'agent-c3.txt'), '');
    const node = (pid, cmd, ageMin) => ({ pid, ppid: 1, name: 'node.exe', cpuS: 0, mem: MIB, started: AT - ageMin * 60000, cmd });
    const extra = [
        node(101, `node "${PLUGIN}/scripts/station.js" serve`, 180),
        node(102, `node ${PLUGIN}/scripts/station.js serve --port 7801`, 60),
        node(103, `node ${PLUGIN}/scripts/tune.js serve --root ${ROOT}`, 30),
        node(104, `node ${ROOT}/tests/fixtures/focus-station.js`, 20),
        node(105, `node ${PLUGIN}/scripts/await.js --pid 3`, 10),
        node(106, `node ${PLUGIN}/scripts/suite.js --fast`, 5),
        node(107, `node ${PLUGIN}/scripts/ledger.js ready`, 2),
        node(108, `node ${PLUGIN}-dist/scripts/station.js serve`, 400),
        node(109, 'node C:/elsewhere/app.js', 400),
        node(process.pid, `node ${PLUGIN}/scripts/stall.js snap`, 0),
        { ...node(110, `${PLUGIN}/scripts/hook.sh`, 1), name: 'bash' },
    ];
    const trees = [MAIN, path.join(TEMP, 'fankeel-ab-pin-x1', 'wt'), path.join(TEMP, 'fankeel-base-y2', 'tree'),
        path.join(TEMP, 'other-tool', 'wt'), path.join(MAIN, '.claude', 'worktrees', 'agent-a1'), path.join(base, 'tempish', 'z')];
    const dir = tmp('fankeel-stall-');
    const probe = fake({ nodeProcs: undefined, sample: async () => rows(extra), roots: () => [ROOT], worktrees: async () => trees, tmpdirs: () => [TEMP] });
    const { rec } = await stall.snap({ dir, repo: MAIN, now: AT, probe });
    const min = (m) => AT - m * 60000;
    assert.deepEqual(rec.fankeel, {
        procs: {
            station: { count: 2, oldest: min(180) },
            'tune serve': { count: 1, oldest: min(30) },
            fixture: { count: 1, oldest: min(20) },
            await: { count: 1, oldest: min(10) },
            suite: { count: 1, oldest: min(5) },
            other: { count: 1, oldest: min(2) },
        },
        agentWorktrees: 2,
        tempWorktrees: 2,
    });
    assert.deepEqual(rec.errors, []);
});

test('a failed worktree listing costs tempWorktrees only; a failed process listing costs fankeel', async () => {
    const dir = tmp('fankeel-stall-');
    const noTrees = fake({ worktrees: async () => { throw new Error('git worktree list exited 128'); } });
    const a = (await stall.snap({ dir, repo: dir, now: AT, probe: noTrees })).rec;
    assert.equal(a.fankeel.tempWorktrees, null);
    assert.equal(a.fankeel.agentWorktrees, 0);
    assert.equal(a.fankeel.procs.station.count, 0);
    assert.ok(a.errors.includes('fankeel.tempWorktrees: git worktree list exited 128'), a.errors.join('; '));
    const noProcs = fake({ nodeProcs: (p, rows, fail) => { fail('powershell exited 1'); return []; } });
    const b = (await stall.snap({ dir, repo: dir, now: AT, probe: noProcs })).rec;
    assert.equal(b.fankeel, null);
    assert.ok(b.errors.includes('fankeel: powershell exited 1'), b.errors.join('; '));
});

test('remote: Chromoting, RustDesk and RDP on each platform', async () => {
    const dir = tmp('fankeel-stall-');
    const snapOn = async (platform, extra, exec) => (await stall.snap({
        dir, repo: dir, now: AT, probe: fake({ platform, sample: async () => rows(extra), exec }),
    })).rec;
    const linux = await snapOn('linux', [
        row(201, 0, '/usr/bin/python3 /opt/google/chrome-remote-desktop/chrome-remote-desktop --start'),
        row(202, 0, '/usr/bin/rustdesk --service'),
        row(203, 0, '/usr/sbin/xrdp --nodaemon'),
    ]);
    assert.deepEqual(linux.remote, { chromoting: { running: true, connection: null, port3478: null }, rustdesk: true, rdp: true });
    const mac = await snapOn('darwin', [
        row(301, 0, '/Library/PrivilegedHelperTools/ChromeRemoteDesktopHost.app/Contents/MacOS/remoting_me2me_host'),
        row(302, 0, '/usr/sbin/xrdp'),
    ]);
    assert.deepEqual(mac.remote, { chromoting: { running: true, connection: null, port3478: null }, rustdesk: false, rdp: false });
    const scripts = [];
    const winOut = (o) => async (cmd, args) => { scripts.push([cmd, args[3]]); return ok(JSON.stringify(o)); };
    const host = { pid: 401, ppid: 1, name: 'remoting_host.exe', cpuS: 0, mem: MIB, started: AT - 60000,
        cmd: '"C:\\Program Files (x86)\\Google\\Chrome Remote Desktop\\CurrentVersion\\remoting_host.exe" --type=host' };
    const win = await snapOn('win32', [host], winOut({ connection: 'relay', port3478: true, rustdesk: false, rdp: true }));
    assert.deepEqual(win.remote, { chromoting: { running: true, connection: 'relay', port3478: true }, rustdesk: false, rdp: true });
    assert.equal(scripts[0][0], 'powershell.exe');
    assert.match(scripts[0][1], /ProviderName = 'chromoting'/);
    assert.match(scripts[0][1], /-RemotePort 3478/);
    assert.match(scripts[0][1], /-LocalPort 3389/);
    const idle = await snapOn('win32', [], winOut({ connection: 'relay', port3478: null, rustdesk: true, rdp: false }));
    assert.deepEqual(idle.remote, { chromoting: { running: false, connection: null, port3478: null }, rustdesk: true, rdp: false },
        'a stale relay event does not count while no host runs');
    const broke = await snapOn('win32', [host], async () => failed);
    assert.equal(broke.remote, null);
    assert.ok(broke.errors.includes('remote: powershell exited 1'), broke.errors.join('; '));
});

test('a log file under chrome-remote-desktop is not a running host', async () => {
    const dir = tmp('fankeel-stall-');
    const tail = row(501, 0, 'tail -f /home/u/.config/chrome-remote-desktop/x.log');
    const { rec } = await stall.snap({ dir, repo: dir, now: AT, probe: fake({ sample: async () => rows([tail]) }) });
    assert.equal(rec.remote.chromoting.running, false);
});

test('a worktrees path that is not a directory costs fankeel, not a silent 0', async () => {
    const repo = tmp('fankeel-stall-repo-');
    fs.mkdirSync(path.join(repo, '.claude'));
    fs.writeFileSync(path.join(repo, '.claude', 'worktrees'), '');
    const { rec } = await stall.snap({ dir: tmp('fankeel-stall-'), repo, now: AT, probe: fake() });
    assert.equal(rec.fankeel, null);
    assert.ok(rec.errors.some((e) => e.startsWith('fankeel: ENOTDIR')), rec.errors.join('; '));
});

test('win32: a remote item PowerShell could not read is unknown, not a quiet false', async () => {
    const dir = tmp('fankeel-stall-');
    const host = { pid: 401, ppid: 1, name: 'remoting_host.exe', cpuS: 0, mem: MIB, started: AT - 60000, cmd: 'remoting_host.exe' };
    const out = { connection: null, port3478: null, rustdesk: null, rdp: null, failed: ['port3478', 'rdp'] };
    const exec = async () => ok(JSON.stringify(out));
    const { rec } = await stall.snap({ dir, repo: dir, now: AT, probe: fake({ platform: 'win32', sample: async () => rows([host]), exec }) });
    assert.deepEqual(rec.remote, { chromoting: { running: true, connection: null, port3478: null }, rustdesk: false, rdp: false });
    assert.ok(rec.errors.includes('remote.port3478: unknown'), rec.errors.join('; '));
    assert.ok(rec.errors.includes('remote.rdp: unknown'), rec.errors.join('; '));
    assert.ok(!rec.errors.some((e) => e.startsWith('remote.rustdesk')), rec.errors.join('; '));
});
