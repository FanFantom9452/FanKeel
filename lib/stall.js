'use strict';
// The stall watchdog's snapshot: docs/99-archive/2026-11-15-stall-watch-design.md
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
const reap = require('./reap.js');
const registry = require('./registry.js');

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
const PLUGIN = path.join(__dirname, '..');
// First match wins: a fixture named focus-station.js is a fixture, not a station.
const KINDS = [
    ['tune serve', /tune\.js"?\s+serve\b/],
    ['fixture', /[\\/]tests[\\/]fixtures[\\/]/],
    ['station', /(^|[\\/"\s])station\.js\b/],
    ['await', /(^|[\\/"\s])await\.js\b/],
    ['suite', /(^|[\\/"\s])suite\.js\b/],
];
const KIND_NAMES = ['station', 'tune serve', 'fixture', 'await', 'suite', 'other'];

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

// How much of a parent's command line a top row keeps. A Bash tool call is
// `bash -c` around a ~150-character `source` of a shell snapshot before the
// command itself, so the row's own 200 would cut the pipeline that fed the
// child: docs/90-agent/judgements/2026-11-18-search-scope.md, pick 3.
const PARENT_CMD = 1000;

// The listing row of x's parent as { name, cmd }, or null. pid 0 is no
// parent; a ppid missing from the listing has exited; one that started 10 s
// or more after its child is a reused pid (the slack busiest() gives a pid's
// own start time). A missing start time on either side cannot refute it.
function parentOf(byPid, x) {
    if (!(x.ppid > 0) || x.ppid === x.pid) return null;
    const p = byPid.get(x.ppid);
    if (!p) return null;
    if (Number.isFinite(p.started) && Number.isFinite(x.started) && p.started - x.started >= 10000) return null;
    return { name: String(p.name || ''), cmd: String(p.cmd || '').slice(0, PARENT_CMD) };
}

// Every process in the second listing with the share of all cpus it spent
// since the first, highest first. A pid whose start time moved 10 s or more is
// a reused pid and counts from zero, as does one that started in between. ps
// derives `started` as at - etime, so each listing's spawn delay and etime's
// whole-second flooring shift it by a few seconds on its own. Each row names
// its parent (parentOf) so a process reading stdin shows what fed it.
function busiest(sample, ncpu) {
    const secs = sample.ms > 0 ? sample.ms / 1000 : WINDOW_MS / 1000;
    const before = new Map(sample.first.map((x) => [x.pid, x]));
    const byPid = new Map(sample.second.map((x) => [x.pid, x]));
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
            parent: parentOf(byPid, x),
        });
    }
    return out.sort((a, b) => b.cpu - a.cpu || b.mem - a.mem);
}

// stall-3 (docs/90-agent/todo/stall-3.md): what a cpu ranking passes over. On
// 2026-11-24 three orphan `find /` at 1.5 % each slowed the whole machine
// through disk and Defender, not cpu, and the report never named them. A row
// is kept, whatever its cpu now, when it scans from a root, when its parent is
// gone and it has lived ORPHAN_MS, or when its cpu seconds pass half the uptime.
const ORPHAN_MS = 10 * 60000;
const SUSPECTS = 10;
const SCANNERS = new Set(['find', 'grep', 'rg']);
// One word that is a root: '/', git bash's '/c' or '/c/', 'C:', 'C:\', 'C:/', '~'.
const ROOT_WORD = /^["']?(\/|\/[A-Za-z]\/?|[A-Za-z]:[\\/]?|~[\\/]?)["']?$/;
// dllhost.exe names the COM class it hosts; without admin rights cmd is ''.
const COM = /\/Processid:(\{[0-9A-Fa-f-]{36}\})/i;
// guard-21 (docs/90-agent/todo/guard-21.md): a Bash timeout on win32 leaves
// its MSYS child running with no parent; on 2026-11-25 one find.exe (pid 33972)
// ran on for hours. snap() kills a search of these images whose parent is gone
// and that has lived ORPHAN_MS, and logs each kill as one line of REAPED_LOG
// beside the snapshots. The record itself keeps its keys.
const SEARCH_IMAGES = new Set(['find', 'grep', 'rg', 'du']);
const REAPED_LOG = 'reaped.log';

// The image comes from `name`: a quoted "C:\Program Files\…\find.exe" splits
// on its space. grep scans a tree only with -r, -R or --recursive.
function rootScan(x) {
    const exe = String(x.name || '').toLowerCase().replace(/\.exe$/, '');
    if (!SCANNERS.has(exe)) return false;
    const words = String(x.cmd || '').trim().split(/\s+/).slice(1);
    if (exe === 'grep' && !words.some((w) => w === '--recursive' || /^-[A-Za-z]*[rR]/.test(w))) return false;
    return words.some((w) => ROOT_WORD.test(w));
}

// Root scans that are orphans first, then root scans, then orphans, then cpu
// time, oldest first within each, at most SUSPECTS. lib/stall-report.js ranks
// the suspects of several records merged with this same order.
function rankSuspects(list) {
    const rank = (s) => (s.why.includes('root-scan') ? 0 : 2) + (s.why.includes('orphan') ? 0 : 1);
    const age = (s) => (s.started === null ? Infinity : s.started);
    return list.slice().sort((a, b) => rank(a) - rank(b) || age(a) - age(b)).slice(0, SUSPECTS);
}

// rows carry `parent` already (parentOf), because a record's top rows are not
// a whole listing and a parent missing from them is not a parent gone.
function suspectsOf(rows, opts) {
    const { now, uptimeS } = opts || {};
    const out = [];
    for (const x of rows || []) {
        if (!(x.pid > 0)) continue;
        const started = Number.isFinite(x.started) ? x.started : null;
        const why = [];
        if (rootScan(x)) why.push('root-scan');
        if (x.ppid > 0 && x.ppid !== x.pid && x.parent === null && started !== null && Number.isFinite(now) && now - started >= ORPHAN_MS) why.push('orphan');
        if (Number.isFinite(x.cpuS) && uptimeS > 0 && x.cpuS > uptimeS / 2) why.push('cpu-time');
        if (!why.length) continue;
        const com = COM.exec(String(x.cmd || ''));
        out.push({
            pid: x.pid, ppid: x.ppid, name: String(x.name || ''), started,
            cmd: String(x.cmd || '').slice(0, PARENT_CMD), parent: x.parent || null,
            cpuS: Number.isFinite(x.cpuS) ? Math.round(x.cpuS) : null, why, com: com ? com[1] : null,
        });
    }
    return rankSuspects(out);
}

// The searches snap() kills: rows carry `parent` (parentOf), a ppid that is
// set and not the pid itself, and a known start ORPHAN_MS or more before now.
// This process is never one of them.
function orphanSearches(rows, now) {
    return (rows || []).filter((x) => {
        const exe = String(x.name || '').toLowerCase().replace(/\.exe$/, '');
        return SEARCH_IMAGES.has(exe) && x.pid > 0 && x.pid !== process.pid && x.ppid > 0 && x.ppid !== x.pid
            && x.parent === null && Number.isFinite(x.started) && now - x.started >= ORPHAN_MS;
    });
}

// Kills each orphan search through p.kill and appends one line per kill that
// landed to <dir>/REAPED_LOG; a kill that failed (already gone) writes nothing.
// Returns the number killed.
function reapSearches(p, rows, at, dir) {
    const lines = [];
    for (const x of orphanSearches(rows, at)) {
        if (!p.kill(x.pid)) continue;
        lines.push(new Date(at).toISOString() + ' reaped ' + x.pid + ' ' + x.name + ', ' + Math.round((at - x.started) / 60000)
            + ' min old, parent ' + x.ppid + ' gone: ' + String(x.cmd || '').slice(0, 200).replace(/\s+/g, ' ').trim());
    }
    if (lines.length) {
        fs.mkdirSync(dir, { recursive: true });
        fs.appendFileSync(path.join(dir, REAPED_LOG), lines.join('\n') + '\n');
    }
    return lines.length;
}

// The listing suspectsOf() and reapSearches() read, each row with its parent:
// the sample's own second listing, every image; when the sample failed,
// lib/reap.js processes('*') (group G), so a record whose top is empty still
// names its suspects. That listing has no cpu seconds.
async function listingFrom(p, sample) {
    let failed = null;
    const rows = sample ? sample.second : await p.allProcs(p, (w) => { failed = w; });
    if (failed) throw new Error(failed);
    const byPid = new Map(rows.map((x) => [x.pid, x]));
    return rows.map((x) => ({ ...x, parent: parentOf(byPid, x) }));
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
// One file that cannot go must not keep the rest past the cap: the first
// failure is thrown once every other file has had its turn.
function prune(dir, at, keep, incoming) {
    let failed = null;
    const drop = (f) => {
        try { gone(f); return true; } catch (e) { failed = failed || e; return false; }
    };
    const older = [];
    for (const f of fs.readdirSync(dir).sort()) {
        const m = FILE.exec(f);
        if (!m || f === keep) continue;
        const where = path.join(dir, f);
        if (Date.parse(m[1] + 'T00:00:00Z') + DAY <= at - KEEP_MS) drop(where);
        else older.push(where);
    }
    let total = incoming + sizeOf(path.join(dir, keep)) + older.reduce((s, f) => s + sizeOf(f), 0);
    for (const f of older) {
        if (total <= CAP_BYTES) break;
        const size = sizeOf(f);
        if (drop(f)) total -= size;
    }
    if (failed) throw failed;
}

function kindOf(cmd) {
    for (const [kind, re] of KINDS) if (re.test(cmd)) return kind;
    return 'other';
}

// Node processes whose command line names the plugin or a registry root
// (lib/reap.js carrying), counted per script with the oldest start time.
function census(procs, paths) {
    const out = {};
    for (const k of KIND_NAMES) out[k] = { count: 0, oldest: null };
    for (const x of reap.carrying(procs, paths)) {
        const c = out[kindOf(x.cmd)];
        c.count++;
        if (Number.isFinite(x.started) && (c.oldest === null || x.started < c.oldest)) c.oldest = x.started;
    }
    return out;
}

// A path as git and the OS may each print it: resolved, forward slashes, no
// trailing slash, case folded on win32.
function norm(p) {
    const r = path.resolve(p).replace(/\\/g, '/').replace(/\/+$/, '');
    return process.platform === 'win32' ? r.toLowerCase() : r;
}

// The node processes of the sample's own second listing: lib/reap.js:34 asks
// ps for `etimes`, which macOS ps does not have. reap.processes() only when the
// sample failed.
function nodeProcsDefault(p, rows, fail) {
    if (rows) return rows.filter((x) => /^node(\.exe)?$/i.test(x.name || ''));
    return reap.processes([p.platform === 'win32' ? 'node.exe' : 'node'], fail);
}

function rootsDefault() {
    const c = registry.configDirOf(process.env);
    return c ? Object.keys(registry.readRoots(c)) : [];
}

// Every `worktree <path>` of the porcelain listing; the first is the main one.
async function worktreesDefault(p, repo) {
    const r = await p.exec('git', ['-C', repo, 'worktree', 'list', '--porcelain'], GIT_TIMEOUT_MS);
    if (r.code !== 0) throw new Error(failure('git worktree list', r));
    return r.stdout.split('\n').filter((l) => l.startsWith('worktree ')).map((l) => l.slice('worktree '.length).trim());
}

// .claude/worktrees/agent-* directories under the main worktree, registered or
// not: the place scripts/residue.js sweeps.
function agentDirsDefault(main) {
    try {
        return fs.readdirSync(path.join(main, '.claude', 'worktrees'), { withFileTypes: true })
            .filter((d) => d.isDirectory() && d.name.startsWith('agent-')).length;
    } catch (e) {
        if (e.code === 'ENOENT') return 0;
        throw e;
    }
}

// The temp directory as named and as resolved: macOS's /var/folders is
// /private/var/folders to git, and Windows may hand out an 8.3 name.
function tmpdirsDefault() {
    const t = os.tmpdir();
    let real = t;
    try { real = fs.realpathSync.native(t); } catch (e) { /* keep the name */ }
    return [...new Set([t, real])];
}

// scripts/suite.js:238 makes <tmp>/fankeel-base-XXXX/tree and the A/B pin
// <tmp>/fankeel-ab-pin-XXXX/wt; another tool's worktree under the temp
// directory is not fankeel's leftover.
const TEMP_TREE = /^fankeel-(ab-pin|base)-/;
const tempOf = (bases, t) => bases.some((b) => norm(t).startsWith(b + '/') && TEMP_TREE.test(norm(t).slice(b.length + 1).split('/')[0]));

// treesP is a guarded promise: null when the listing failed, its error already
// recorded, so a hung git costs tempWorktrees and not the process census.
async function fankeelOf(p, repo, rows, treesP) {
    let failed = null;
    const procs = await p.nodeProcs(p, rows, (w) => { failed = w; });
    if (failed) throw new Error(failed);
    const counted = census(procs.filter((x) => x.pid !== process.pid), [PLUGIN, ...p.roots()]);
    const trees = await treesP;
    const bases = trees ? p.tmpdirs().map(norm) : [];
    return {
        procs: counted,
        agentWorktrees: p.agentDirs(trees && trees.length ? trees[0] : repo),
        tempWorktrees: trees ? trees.slice(1).filter((t) => tempOf(bases, t)).length : null,
    };
}

// Chromoting's latest connection= value, whether remoting_network holds a TCP
// connection to port 3478, whether RustDesk holds an established non-loopback
// one, and whether any connection on local port 3389 is established. Whether a
// host runs comes from the sample. A query that matches nothing reads false;
// one that fails stays $null and is named in `failed`.
const WIN_REMOTE = [
    '[Console]::OutputEncoding = [Text.Encoding]::UTF8',
    '$c = $null',
    "try { $e = Get-WinEvent -FilterHashtable @{ ProviderName = 'chromoting' } -MaxEvents 40 -ErrorAction Stop | Where-Object { $_.Message -match 'connection=''?(relay|direct|stun)' } | Select-Object -First 1; if ($e -and $e.Message -match 'connection=''?(relay|direct|stun)') { $c = $Matches[1] } } catch { }",
    '$rn = @(Get-Process -Name remoting_network -ErrorAction SilentlyContinue)',
    '$f = @()',
    // Get-NetTCPConnection -ErrorAction Stop throws this id for an empty match.
    "$none = 'CmdletizationQuery_NotFound*'",
    '$n = $null',
    "if ($rn.Count) { try { $n = [bool](@(Get-NetTCPConnection -OwningProcess $rn.Id -RemotePort 3478 -ErrorAction Stop).Count) } catch { if ($_.FullyQualifiedErrorId -like $none) { $n = $false } else { $f += 'port3478' } } }",
    '$rd = @(Get-Process -Name rustdesk -ErrorAction SilentlyContinue)',
    '$r = $false',
    "if ($rd.Count) { try { $r = [bool](@(Get-NetTCPConnection -OwningProcess $rd.Id -State Established -ErrorAction Stop | Where-Object { $_.RemoteAddress -notmatch '^(127\\.|::1$)' }).Count) } catch { if ($_.FullyQualifiedErrorId -notlike $none) { $r = $null; $f += 'rustdesk' } } }",
    '$t = $false',
    "try { $t = [bool](@(Get-NetTCPConnection -LocalPort 3389 -State Established -ErrorAction Stop).Count) } catch { if ($_.FullyQualifiedErrorId -notlike $none) { $t = $null; $f += 'rdp' } }",
    '[pscustomobject]@{ connection = $c; port3478 = $n; rustdesk = $r; rdp = $t; failed = @($f) } | ConvertTo-Json -Compress',
].join('; ');

const HOST = /remoting_(me2me_)?host|chrome-remote-desktop/i;
// Linux runs the host as a python script; any other command line that merely
// names the directory (a tail of its log) is not a host.
const WRAPPER = /^\S*(python|perl)\S*\s+\S*chrome-remote-desktop(\s|$)/i;
const has = (rows, re, field) => rows.some((x) => re.test(String(x[field] || '')));

// rowsP resolves to the sample's second listing, or null when it failed. On
// win32 the PowerShell starts before the sample is back, so both share the window.
// unknown(item) records an item the PowerShell could not read; rustdesk and rdp
// stay booleans in the record, so a failed one reads false there.
async function remoteDefault(p, rowsP, unknown) {
    const winP = p.platform === 'win32'
        ? p.exec('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', WIN_REMOTE], 20000)
        : null;
    const rows = await rowsP;
    if (!rows) throw new Error('no process listing');
    const running = has(rows, HOST, 'name') || has(rows, WRAPPER, 'cmd');
    if (!winP) {
        return {
            chromoting: { running, connection: null, port3478: null },
            rustdesk: has(rows, /^rustdesk/i, 'name'),
            rdp: p.platform === 'linux' && has(rows, /^xrdp/i, 'name'),
        };
    }
    const r = await winP;
    if (r.code !== 0) throw new Error(failure('powershell', r));
    let got;
    try { got = JSON.parse(r.stdout); } catch (e) { throw new Error('powershell printed no JSON'); }
    const kind = ['relay', 'direct', 'stun'].includes(got.connection) ? got.connection : null;
    for (const item of [].concat(got.failed || [])) if (unknown && ['port3478', 'rustdesk', 'rdp'].includes(item)) unknown(item);
    return {
        chromoting: { running, connection: running ? kind : null, port3478: running && typeof got.port3478 === 'boolean' ? got.port3478 : null },
        rustdesk: got.rustdesk === true,
        rdp: got.rdp === true,
    };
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
        nodeProcs: nodeProcsDefault,
        allProcs: (p, fail) => reap.processes('*', fail),
        kill: (pid) => reap.kill([{ pid }]) === 1,
        roots: rootsDefault,
        worktrees: worktreesDefault,
        agentDirs: agentDirsDefault,
        tmpdirs: tmpdirsDefault,
        remote: remoteDefault,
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
    const treesP = guard('fankeel.tempWorktrees', () => p.worktrees(p, repo));
    const remoteP = guard('remote', () => p.remote(p, sampleP.then((s) => (s ? s.second : null)), (item) => errors.push('remote.' + item + ': unknown')));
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
    const listed = await guard('suspects', () => listingFrom(p, sample));
    const suspects = listed ? suspectsOf(listed, { now: at, uptimeS }) : null;
    // guard-21: an orphaned search past ORPHAN_MS is killed, one line each in reaped.log.
    if (listed) await guard('reaped', () => reapSearches(p, listed, at, dir));
    const fankeel = await guard('fankeel', () => fankeelOf(p, repo, sample ? sample.second : null, treesP));
    const remote = await remoteP;
    const alert = (cpu !== null && cpu >= 85) || gitTimeout || (netMs !== null && netMs > 2000);
    const rec = {
        at,
        platform: p.platform,
        repo,
        uptimeS,
        cpu,
        mem,
        top: ranked.slice(0, alert ? TOP_ALERT : TOP),
        suspects,
        fankeel,
        gitMs,
        gitTimeout,
        netMs,
        remote,
        alert,
        errors,
    };
    return { rec, file: store(dir, rec) };
}

// suspectsOf and rankSuspects are lib/stall-report.js's too: it ranks the top
// rows of a record written before stall-3, which has no suspects field, and
// merges the suspects of every record in range.
module.exports = { snap, suspectsOf, rankSuspects };
