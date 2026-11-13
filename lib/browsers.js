'use strict';
// The background-browser recorder: docs/90-agent/plans/2026-11-14-browser-recorder-design.md.
// One sample reads this machine's own process table (lib/reap.js processes),
// files every browser process under the root it descends from, and names the
// tool that started each root from its --user-data-dir, never from its
// parent: Edge relaunches itself under Claude Desktop (lib/reap.js:2-6).
// Nothing here opens a debug port or a network connection.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const reap = require('./reap.js');

const NAMES = process.platform === 'win32'
    ? ['msedge.exe', 'chrome.exe', 'chrome-headless-shell.exe', 'obscura.exe']
    : ['msedge', 'chrome', 'chromium', 'chrome-headless-shell', 'obscura'];
// In order; the first rule whose mark is in the --user-data-dir wins.
const RULES = [
    [['fankeel-render-'], 'fankeel-render'],
    [['playwright_chromiumdev_profile-'], 'playwright-test'],
    [['mcp-chrome', 'ms-playwright-mcp', 'playwright-mcp'], 'playwright-mcp'],
    [['agent-browser'], 'agent-browser'],
];
const CROWD = 40; // headless processes at which a record lists its roots
const MAX_ROOTS = 20;
const KEEP_DAYS = 14;
const DAY = 86400e3;
const MIB = 1048576;
const TEN = 600e3;
const FILE = /^(\d{4}-\d{2}-\d{2})\.jsonl$/;

const isRoot = (p) => !/--type=/.test(p.cmd || '');

// The --user-data-dir value, quoted or bare; '' when there is none.
function dirOf(cmd) {
    const m = /--user-data-dir=(?:"([^"]*)"|([^\s"]+))/i.exec(cmd || '');
    return m ? (m[1] !== undefined ? m[1] : m[2]) : '';
}

function toolOf(cmd) {
    const dir = dirOf(cmd).toLowerCase();
    for (const [marks, tool] of RULES) {
        if (dir && marks.some((mark) => dir.includes(mark))) return tool;
    }
    return /--headless/i.test(cmd || '') ? 'headless-other' : 'windowed';
}

// procs: processes() rows with ppid and ws; parents: { pid, name, cmd } of
// the roots' parents that are not browsers themselves; now: milliseconds.
function summarize(procs, parents, now) {
    const byPid = new Map(procs.map((p) => [p.pid, p]));
    const rootOf = (p) => {
        const seen = new Set();
        let cur = p;
        while (cur && !isRoot(cur)) {
            if (seen.has(cur.pid)) return null;
            seen.add(cur.pid);
            cur = byPid.get(cur.ppid);
        }
        return cur || null;
    };
    const groups = new Map();
    const sums = {};
    const add = (tool, roots, n, ws) => {
        const t = sums[tool] || (sums[tool] = { roots: 0, procs: 0, ws: 0 });
        t.roots += roots;
        t.procs += n;
        t.ws += ws;
    };
    for (const p of procs) {
        const r = rootOf(p);
        if (!r) { add('orphan', 0, 1, p.ws || 0); continue; }
        if (!groups.has(r.pid)) groups.set(r.pid, { tool: toolOf(r.cmd), root: r, procs: 0, ws: 0 });
        const g = groups.get(r.pid);
        g.procs++;
        g.ws += p.ws || 0;
    }
    for (const g of groups.values()) add(g.tool, 1, g.procs, g.ws);
    const byTool = {};
    for (const [tool, t] of Object.entries(sums)) byTool[tool] = { roots: t.roots, procs: t.procs, mb: Math.round(t.ws / MIB) };
    const rec = { ts: new Date(now).toISOString(), total: procs.length, byTool };
    const headless = procs.length - (sums.windowed ? sums.windowed.procs : 0);
    if (headless >= CROWD) {
        const parentBy = new Map((parents || []).map((p) => [p.pid, p]));
        rec.roots = [...groups.values()].filter((g) => g.tool !== 'windowed')
            .sort((a, b) => b.procs - a.procs)
            // The 20 largest by process count: a runaway leaves hundreds of roots; total stays true.
            .slice(0, MAX_ROOTS)
            .map((g) => {
                const par = parentBy.get(g.root.ppid) || byPid.get(g.root.ppid);
                return {
                    tool: g.tool, pid: g.root.pid, ageMin: Number.isFinite(g.root.started) ? Math.round((now - g.root.started) / 60000) : null,
                    procs: g.procs, mb: Math.round(g.ws / MIB), dir: dirOf(g.root.cmd),
                    parent: par ? { name: par.name, cmd: String(par.cmd || '').slice(0, 200) } : null,
                };
            });
    }
    return rec;
}

// The local calendar day, the name of the file a record goes in.
function day(ms) {
    const d = new Date(ms);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

function write(dir, rec, now) {
    fs.mkdirSync(dir, { recursive: true });
    fs.appendFileSync(path.join(dir, day(now) + '.jsonl'), JSON.stringify(rec) + '\n');
    const today = Date.parse(day(now) + 'T00:00:00Z');
    for (const f of fs.readdirSync(dir)) {
        const m = FILE.exec(f);
        if (!m || (today - Date.parse(m[1] + 'T00:00:00Z')) / DAY <= KEEP_DAYS) continue;
        try { fs.unlinkSync(path.join(dir, f)); } catch (e) { /* another sample took it first */ }
    }
}

// The name and command line of each pid, for the roots' non-browser parents.
// fail(reason) hears why a listing came back empty when it should not have.
function owners(pids, fail) {
    const want = pids.filter((n) => Number.isInteger(n) && n > 0);
    if (!want.length) return [];
    if (process.platform === 'win32') {
        const filter = want.map((n) => 'ProcessId=' + n).join(' OR ');
        const ps = 'Get-CimInstance Win32_Process -Filter "' + filter + '" | ForEach-Object { [pscustomobject]@{ pid = $_.ProcessId; name = $_.Name; cmd = $_.CommandLine } } | ConvertTo-Json -Compress';
        const r = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], { encoding: 'utf8', windowsHide: true, timeout: 30000 });
        if (r.error || r.status !== 0) { fail(r.error ? r.error.message : 'powershell exited ' + r.status); return []; }
        // Every parent already exited: the filter matches nothing and prints nothing.
        if (!r.stdout || !r.stdout.trim()) return [];
        try {
            const got = JSON.parse(r.stdout);
            return (Array.isArray(got) ? got : [got]).filter(Boolean);
        } catch (e) { fail('unreadable listing'); return []; }
    }
    const r = spawnSync('ps', ['-o', 'pid=,comm=,args=', '-p', want.join(',')], { encoding: 'utf8', windowsHide: true, timeout: 30000 });
    // ps -p exits 1 with nothing on stdout when every pid is gone.
    if (!r.error && r.status === 1 && !r.stdout.trim() && !(r.stderr || '').trim()) return [];
    if (r.error || r.status !== 0) { fail(r.error ? r.error.message : 'ps exited ' + r.status); return []; }
    return r.stdout.split('\n').map((l) => l.trim().match(/^(\d+)\s+(\S+)\s+(.*)$/)).filter(Boolean)
        .map((m) => ({ pid: Number(m[1]), name: path.basename(m[2]), cmd: m[3] }));
}

// What runs now: { procs, parents } or { error }. FANKEEL_BROWSERS_FIXTURE
// names a JSON file of that shape, so a test stands one in for the machine.
function sample() {
    if (process.env.FANKEEL_BROWSERS_FIXTURE) {
        try { return JSON.parse(fs.readFileSync(process.env.FANKEEL_BROWSERS_FIXTURE, 'utf8')); } catch (e) { return { error: 'fixture: ' + e.message }; }
    }
    let error = null;
    const procs = reap.processes(NAMES, (why) => { error = why; });
    if (error) return { error };
    const browserPids = new Set(procs.map((p) => p.pid));
    const outside = [...new Set(procs.filter((p) => isRoot(p) && !browserPids.has(p.ppid)).map((p) => p.ppid))];
    let parentsError;
    const parents = owners(outside, (why) => { parentsError = String(why).slice(0, 100); });
    return parentsError ? { procs, parents, parentsError } : { procs, parents };
}

// One sample, appended under dir. A listing that fails is a record too.
function record(dir, now) {
    const at = now || Date.now();
    const got = sample();
    const rec = got.error
        ? { ts: new Date(at).toISOString(), error: String(got.error) }
        : summarize(got.procs || [], got.parents || [], at);
    if (!got.error && got.parentsError) rec.parentsError = String(got.parentsError);
    write(dir, rec, at);
    return rec;
}

// Every record at or after `since` (milliseconds), oldest first.
function read(dir, since) {
    let files;
    try { files = fs.readdirSync(dir).filter((f) => FILE.test(f)).sort(); } catch (e) { return []; }
    const out = [];
    for (const f of files) {
        for (const line of fs.readFileSync(path.join(dir, f), 'utf8').split('\n')) {
            if (!line.trim()) continue;
            let r;
            try { r = JSON.parse(line); } catch (e) { continue; }
            if (r && Date.parse(r.ts) >= since) out.push(r);
        }
    }
    return out;
}

// One row per ten minutes, the busiest record in it; then the peak's roots.
function table(records) {
    const good = records.filter((r) => r && !r.error && r.byTool);
    const failed = records.length - good.length;
    if (!good.length) return failed ? ['取樣失敗 ' + failed + ' 次，沒有成功的紀錄'] : [];
    const tools = [...new Set(good.flatMap((r) => Object.keys(r.byTool)))].sort();
    const buckets = new Map();
    for (const r of good) {
        const k = Math.floor(Date.parse(r.ts) / TEN);
        const cur = buckets.get(k);
        if (!cur || r.total > cur.total) buckets.set(k, r);
    }
    const two = (n) => String(n).padStart(2, '0');
    const when = (ms) => { const d = new Date(ms); return two(d.getMonth() + 1) + '-' + two(d.getDate()) + ' ' + two(d.getHours()) + ':' + two(d.getMinutes()); };
    const rows = [['時間', ...tools, 'total']];
    for (const k of [...buckets.keys()].sort((a, b) => a - b)) {
        const r = buckets.get(k);
        rows.push([when(k * TEN), ...tools.map((t) => (r.byTool[t] ? r.byTool[t].procs + '/' + r.byTool[t].mb + 'MB' : '-')), String(r.total)]);
    }
    const widths = rows[0].map((_, i) => Math.max(...rows.map((row) => row[i].length)));
    const lines = rows.map((row) => row.map((c, i) => c.padEnd(widths[i])).join('  ').trimEnd());
    const peak = good.reduce((a, b) => (b.total > a.total ? b : a));
    lines.push('', '峰值 ' + when(Date.parse(peak.ts)) + '：total ' + peak.total);
    for (const g of peak.roots || []) {
        lines.push('  ' + g.tool + '  pid ' + g.pid + '  ' + (Number.isFinite(g.ageMin) ? g.ageMin + ' 分' : '? 分') + '  ' + g.procs + ' procs  ' + g.mb + ' MB  '
            + (g.dir || '-') + '  <- ' + (g.parent ? g.parent.name : '?'));
    }
    if (peak.parentsError) lines.push('  （parent listing failed：' + peak.parentsError + '）');
    if (!peak.roots) lines.push('  （headless 程序未達 ' + CROWD + ' 個，這筆沒有記根程序清單）');
    if (failed) lines.push('取樣失敗 ' + failed + ' 次');
    return lines;
}

module.exports = { owners, toolOf, summarize, write, record, read, table };
