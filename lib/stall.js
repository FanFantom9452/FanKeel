'use strict';
// The stall watchdog's snapshot: docs/90-agent/plans/2026-11-15-stall-watch-design.md
// §1, §3 and §4. One snap() samples the machine twice, 2 s apart, measures git
// and the network while it waits, and appends one JSON line under
// localDir('stall'). Every OS call goes through a probe member, so a test hands
// in fake process lists and a fake clock. A probe that fails costs its own
// field — null plus an `errors` entry — and never the record.
const fs = require('node:fs');
const os = require('node:os');
const net = require('node:net');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { localDir } = require('./localdir.js');

const WINDOW_MS = 2000;
const GIT_TIMEOUT_MS = 30000;
const NET_TIMEOUT_MS = 5000;
const KEEP_MS = 48 * 3600e3;
const CAP_BYTES = 20 * 1048576;
const DAY = 86400e3;
const TOP = 10;
const TOP_ALERT = 25;
const FILE = /^(\d{4}-\d{2}-\d{2})\.jsonl$/;
const PS_COLUMNS = 'pid=,ppid=,time=,rss=,etime=,args=';

const round1 = (n) => Math.round(n * 10) / 10;
const why = (e) => String((e && e.message) || e || 'unknown').split('\n')[0].slice(0, 200);

// { code, stdout, stderr, timedOut, error }; it never rejects.
function run(cmd, args, timeoutMs) {
    return new Promise((resolve) => {
        execFile(cmd, args, { encoding: 'utf8', windowsHide: true, timeout: timeoutMs, maxBuffer: 64 * 1048576 }, (err, stdout, stderr) => {
            const timedOut = !!(err && err.killed);
            resolve({
                code: !err ? 0 : typeof err.code === 'number' ? err.code : null,
                stdout: stdout || '',
                stderr: stderr || '',
                timedOut,
                error: err && !timedOut && typeof err.code !== 'number' ? err : null,
            });
        });
    });
}

// Why a run() did not exit 0, as one short phrase.
const failure = (name, r) => name + ' ' + (r.timedOut ? 'timed out' : r.error ? why(r.error)
    : 'exited ' + r.code + (r.stderr.trim() ? ' ' + why(r.stderr.trim()) : ''));

// '[[dd-]hh:]mm:ss[.cc]' to seconds: Linux prints 00:01:05 and 1-02:03:04, macOS 1:05.25.
function seconds(s) {
    const m = /^(?:(\d+)-)?([\d:.]+)$/.exec(String(s).trim());
    if (!m) return NaN;
    let out = 0;
    for (const part of m[2].split(':')) out = out * 60 + Number(part);
    return (m[1] ? Number(m[1]) * 86400 : 0) + out;
}

// One `ps -A -o pid=,ppid=,time=,rss=,etime=,args=` listing, read at `at` (ms).
function parsePs(text, at) {
    const out = [];
    for (const line of String(text).split('\n')) {
        const m = /^(\d+)\s+(\d+)\s+(\S+)\s+(\d+)\s+(\S+)(?:\s+(.*))?$/.exec(line.trim());
        if (!m) continue;
        const cmd = m[6] || '';
        const age = seconds(m[5]);
        out.push({
            pid: Number(m[1]), ppid: Number(m[2]), name: path.basename(cmd.split(/\s/)[0] || ''),
            cpuS: seconds(m[3]), mem: Number(m[4]) * 1024,
            started: Number.isFinite(age) ? at - age * 1000 : null, cmd,
        });
    }
    return out;
}

// Both listings in one PowerShell, so its start-up is paid once. KernelModeTime
// plus UserModeTime is the counter Get-Process reports as CPU, in 100 ns units;
// ms runs from the middle of the first query to the middle of the second.
const WIN_SAMPLE = [
    '[Console]::OutputEncoding = [Text.Encoding]::UTF8',
    "$q = { Get-CimInstance Win32_Process | ForEach-Object { [pscustomobject]@{ pid = $_.ProcessId; ppid = $_.ParentProcessId; name = $_.Name; cpu = [int64]($_.KernelModeTime + $_.UserModeTime); mem = [int64]$_.WorkingSetSize; started = $(if ($_.CreationDate) { [int64]($_.CreationDate.ToUniversalTime() - [datetime]'1970-01-01').TotalMilliseconds } else { $null }); cmd = $_.CommandLine } } }",
    '$sw = [Diagnostics.Stopwatch]::StartNew()',
    '$a = @(& $q | Select-Object pid, cpu, started)',
    '$t1 = $sw.ElapsedMilliseconds',
    'Start-Sleep -Milliseconds ' + WINDOW_MS,
    '$t2 = $sw.ElapsedMilliseconds',
    '$b = @(& $q)',
    '$t3 = $sw.ElapsedMilliseconds',
    '[pscustomobject]@{ a = $a; b = $b; ms = ($t2 + $t3 - $t1) / 2 } | ConvertTo-Json -Compress -Depth 4',
].join('; ');

async function sampleWin(p) {
    const r = await p.exec('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', WIN_SAMPLE], 20000);
    if (r.code !== 0) throw new Error(failure('powershell', r));
    let got;
    try { got = JSON.parse(r.stdout); } catch (e) { throw new Error('powershell printed no JSON'); }
    const rows = (list) => [].concat(list || []).filter(Boolean).map((x) => ({ ...x, cpuS: Number(x.cpu) / 1e7 }));
    return { first: rows(got.a), second: rows(got.b), ms: Number(got.ms) };
}

async function samplePs(p) {
    const once = async (at) => {
        const r = await p.exec('ps', ['-A', '-o', PS_COLUMNS], 10000);
        if (r.code !== 0) throw new Error(failure('ps', r));
        return parsePs(r.stdout, at);
    };
    const t0 = p.now();
    const first = await once(t0);
    await p.wait(WINDOW_MS);
    const t1 = p.now();
    const second = await once(t1);
    return { first, second, ms: t1 - t0 };
}

// Every process in the second listing with the share of all cpus it spent
// since the first, highest first. A pid whose start time moved 10 s or more is
// a reused pid and counts from zero, as does one that started in between. ps
// derives `started` as at - etime, so each listing's spawn delay and etime's
// whole-second flooring shift it by a few seconds on its own.
function busiest(sample, ncpu) {
    const secs = sample.ms > 0 ? sample.ms / 1000 : WINDOW_MS / 1000;
    const before = new Map(sample.first.map((x) => [x.pid, x]));
    const out = [];
    for (const x of sample.second) {
        if (!(x.pid > 0)) continue; // pid 0 is Windows' System Idle Process: idle time, not load
        const o = before.get(x.pid);
        const same = o && (o.started == null || x.started == null || Math.abs(o.started - x.started) < 10000);
        const d = Number(x.cpuS) - (same ? Number(o.cpuS) : 0);
        const spent = Number.isFinite(d) && d > 0 ? d : 0;
        out.push({
            pid: x.pid, ppid: x.ppid, name: x.name, cpu: round1((spent / (secs * ncpu)) * 100),
            mem: Number(x.mem) || 0, started: Number.isFinite(x.started) ? x.started : null,
            cmd: String(x.cmd || '').slice(0, 200),
        });
    }
    return out.sort((a, b) => b.cpu - a.cpu || b.mem - a.mem);
}

// Machine-wide busy share between two os.cpus() reads, one decimal.
function cpuPct(a, b) {
    const sum = (c) => Object.values(c.times).reduce((s, n) => s + n, 0);
    let total = 0;
    let idle = 0;
    for (let i = 0; i < Math.min(a.length, b.length); i++) {
        total += sum(b[i]) - sum(a[i]);
        idle += b[i].times.idle - a[i].times.idle;
    }
    if (!(total > 0)) throw new Error('no cpu ticks between the two reads');
    return round1(((total - idle) / total) * 100);
}

// --no-optional-locks: a watchdog's git status must not take .git/index.lock
// from under a session's own git command.
async function gitDefault(p, repo) {
    const t0 = p.now();
    const r = await p.exec('git', ['--no-optional-locks', '-C', repo, 'status', '--porcelain'], GIT_TIMEOUT_MS);
    if (r.timedOut) return { timeout: true };
    if (r.code !== 0) throw new Error(failure('git', r));
    return { ms: p.now() - t0 };
}

// A connect that times out reads as NET_TIMEOUT_MS, so a dead network still
// raises `alert`; only a refused or unreachable connect rejects.
function netDefault() {
    return new Promise((resolve, reject) => {
        const t0 = Date.now();
        const s = net.connect({ host: '1.1.1.1', port: 443 });
        const done = (err, ms) => {
            s.destroy();
            if (err) reject(err); else resolve(ms);
        };
        s.setTimeout(NET_TIMEOUT_MS);
        s.once('connect', () => done(null, Date.now() - t0));
        s.once('timeout', () => done(null, NET_TIMEOUT_MS));
        s.once('error', done);
    });
}

// The UTC day a record's file is named for: 共用介面 快照檔位置.
const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10);
// ENOENT means another snap took the file first; anything else is reported.
const gone = (f) => { try { fs.unlinkSync(f); } catch (e) { if (e.code !== 'ENOENT') throw e; } };
const sizeOf = (f) => { try { return fs.statSync(f).size; } catch (e) { if (e.code !== 'ENOENT') throw e; return 0; } };

// Prune runs before the append, so a file it cannot delete reaches the
// record's own errors instead of failing silently after the line is written.
function store(dir, rec) {
    fs.mkdirSync(dir, { recursive: true });
    const name = dayOf(rec.at) + '.jsonl';
    const file = path.join(dir, name);
    try { prune(dir, rec.at, name, Buffer.byteLength(JSON.stringify(rec)) + 1); } catch (e) { rec.errors.push('prune: ' + why(e)); }
    fs.appendFileSync(file, JSON.stringify(rec) + '\n');
    return file;
}

// A file whose whole day ended 48 h before `at` goes; then, oldest first, files
// go until the directory's jsonl, plus the `incoming` bytes about to be
// appended to `keep`, fits in 20 MB. `keep`, the record's own day, stays.
function prune(dir, at, keep, incoming) {
    const older = [];
    for (const f of fs.readdirSync(dir).sort()) {
        const m = FILE.exec(f);
        if (!m || f === keep) continue;
        const where = path.join(dir, f);
        if (Date.parse(m[1] + 'T00:00:00Z') + DAY <= at - KEEP_MS) gone(where);
        else older.push(where);
    }
    let total = incoming + sizeOf(path.join(dir, keep)) + older.reduce((s, f) => s + sizeOf(f), 0);
    for (const f of older) {
        if (total <= CAP_BYTES) break;
        const size = sizeOf(f);
        gone(f);
        total -= size;
    }
}

function defaults() {
    return {
        platform: process.platform,
        now: () => Date.now(),
        wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
        cpus: () => os.cpus(),
        mem: () => ({ free: os.freemem(), total: os.totalmem() }),
        uptime: () => os.uptime(),
        exec: run,
        sample: (p) => (p.platform === 'win32' ? sampleWin(p) : samplePs(p)),
        git: gitDefault,
        net: netDefault,
    };
}

// One record, appended under opts.dir (localDir('stall') when omitted), in the
// shape of 共用介面 快照紀錄. Resolves { rec, file }.
async function snap(opts) {
    const o = opts || {};
    const p = defaults();
    for (const [k, v] of Object.entries(o.probe || {})) if (v !== undefined) p[k] = v;
    const errors = [];
    const guard = async (field, fn) => {
        try { return await fn(); } catch (e) { errors.push(field + ': ' + why(e)); return null; }
    };
    const dir = o.dir || localDir('stall');
    const repo = path.resolve(o.repo || process.cwd());
    const at = Number.isFinite(o.now) ? o.now : p.now();
    let c0 = null;
    let c0err = null;
    try { c0 = p.cpus(); } catch (e) { c0err = e; }
    // The machine-wide window has its own timer: a sample that rejects at once
    // (no ps, no PowerShell) must not shrink the cpu reading to a few ms of noise.
    const windowP = (async () => {
        try { await p.wait(WINDOW_MS); } catch (e) { /* the sample still bounds the window */ }
    })();
    // git and the network are measured while the processes are sampled, so a
    // calm record costs one 2 s window rather than three.
    const sampleP = guard('top', () => p.sample(p));
    const gitP = guard('gitMs', () => p.git(p, repo));
    const netP = guard('netMs', () => p.net(p));
    const sample = await sampleP;
    await windowP;
    const cpu = await guard('cpu', () => { if (c0err) throw c0err; return cpuPct(c0, p.cpus()); });
    const ncpu = Math.max(1, (c0 && c0.length) || os.cpus().length);
    const ranked = sample ? busiest(sample, ncpu) : [];
    const g = await gitP;
    const gitTimeout = !!(g && g.timeout);
    if (gitTimeout) errors.push('gitMs: timeout ' + GIT_TIMEOUT_MS + ' ms');
    const gitMs = g && !g.timeout && Number.isFinite(g.ms) ? Math.round(g.ms) : null;
    const netMs = await netP;
    const mem = await guard('mem', () => {
        const m = p.mem();
        if (!(m.total > 0)) throw new Error('total memory unknown');
        return { free: m.free, total: m.total, pct: round1(((m.total - m.free) / m.total) * 100) };
    });
    const uptimeS = await guard('uptimeS', () => Math.round(p.uptime()));
    const alert = (cpu !== null && cpu >= 85) || gitTimeout || (netMs !== null && netMs > 2000);
    const rec = {
        at,
        platform: p.platform,
        repo,
        uptimeS,
        cpu,
        mem,
        top: ranked.slice(0, alert ? TOP_ALERT : TOP),
        fankeel: null,
        gitMs,
        gitTimeout,
        netMs,
        remote: null,
        alert,
        errors,
    };
    return { rec, file: store(dir, rec) };
}

module.exports = { snap };
