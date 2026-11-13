'use strict';
// Browsers scripts/render.js started and did not get back. Under Claude
// Desktop, Edge relaunches itself (it carries --edge-skip-compat-layer-relaunch,
// which render.js never passes), so the pid render.js holds is not the browser
// that is running: docs/90-agent/judgements/2026-11-10-agent-shell-residue.md.
// They are found by the profile on their command line, never by parentage.
// processes(list) lists any image name, and carrying() matches a command line
// by path: scripts/land.js clean closes this task's node processes with them.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const MARK = /fankeel-render-[A-Za-z0-9]{6}/;
const DEFAULT_NAMES = process.platform === 'win32' ? ['msedge.exe', 'chrome.exe'] : ['msedge', 'chrome', 'chromium', 'Google Chrome', 'Chromium'];
// FANKEEL_REAP_NAMES lets a test stand a node process in for a browser.
const names = () => (process.env.FANKEEL_REAP_NAMES ? process.env.FANKEEL_REAP_NAMES.split(',') : DEFAULT_NAMES);

// list: image names (default browsers); fail(why) hears a listing that failed.
// FANKEEL_REAP_BIN lets a test point the listing at a program that is not there.
function processes(list, fail) {
    const bad = (why) => { if (fail) fail(why); return []; };
    const want = list || names();
    if (process.platform === 'win32') {
        const filter = want.map((n) => "Name='" + n.replace(/'/g, '') + "'").join(' OR ');
        const ps = 'Get-CimInstance Win32_Process -Filter "' + filter + '" | ForEach-Object { [pscustomobject]@{ pid = $_.ProcessId; ppid = $_.ParentProcessId; ws = [int64]$_.WorkingSetSize; name = $_.Name;'
            + " started = [int64]($_.CreationDate.ToUniversalTime() - [datetime]'1970-01-01').TotalMilliseconds; cmd = $_.CommandLine } } | ConvertTo-Json -Compress";
        const r = spawnSync(process.env.FANKEEL_REAP_BIN || 'powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], { encoding: 'utf8', windowsHide: true, timeout: 30000 });
        if (r.error || r.status !== 0) return bad('powershell ' + (r.error ? r.error.message : 'exited ' + r.status));
        if (!r.stdout || !r.stdout.trim()) return [];
        let got;
        try { got = JSON.parse(r.stdout); } catch (e) { return bad('powershell printed no JSON'); }
        return (Array.isArray(got) ? got : [got]).filter((p) => p && typeof p.cmd === 'string');
    }
    const r = spawnSync(process.env.FANKEEL_REAP_BIN || 'ps', ['-eo', 'pid=,ppid=,rss=,etimes=,args='], { encoding: 'utf8', windowsHide: true, timeout: 30000 });
    if (r.error || r.status !== 0) return bad('ps ' + (r.error ? r.error.message : 'exited ' + r.status));
    const now = Date.now();
    return r.stdout.split('\n').map((l) => l.trim().match(/^(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(.*)$/)).filter(Boolean)
        .map((m) => ({ pid: Number(m[1]), ppid: Number(m[2]), ws: Number(m[3]) * 1024, name: path.basename(m[5].split(/\s/)[0]), started: now - Number(m[4]) * 1000, cmd: m[5] }))
        .filter((p) => want.includes(p.name));
}

// `--user-data-dir=<dir>` present and ending there: a space, a quote or the end.
function namesDir(cmd, dir) {
    const c = cmd.toLowerCase();
    const arg = '--user-data-dir=' + dir.toLowerCase();
    for (let i = c.indexOf(arg); i !== -1; i = c.indexOf(arg, i + 1)) {
        const next = c[i + arg.length];
        if (next === undefined || next === ' ' || next === '"' || next === '\t') return true;
    }
    return false;
}

function select(procs, opts) {
    const { marker = MARK, minAgeMs = 0, now = Date.now() } = opts || {};
    const hit = typeof marker === 'string' ? (c) => namesDir(c, marker) : (c) => marker.test(c);
    return procs.filter((p) => typeof p.cmd === 'string' && hit(p.cmd) && now - p.started >= minAgeMs);
}

// Processes whose command line names any of `paths`, case and slash direction
// ignored, the path ending at a separator, a space, a quote or the end — so
// C:/Repo never takes C:/Repo-dist. How land.js clean tells this task's
// leftovers from everyone else's (judgement 2026-11-10-land-close-agent-residue).
function carrying(procs, paths) {
    const norm = (s) => String(s).replace(/\\/g, '/').toLowerCase();
    const want = paths.filter(Boolean).map((p) => norm(p).replace(/\/+$/, ''));
    const names = (c, w) => {
        for (let i = c.indexOf(w); i !== -1; i = c.indexOf(w, i + 1)) {
            const next = c[i + w.length];
            if (next === undefined || next === '/' || next === '"' || next === "'" || /\s/.test(next)) return true;
        }
        return false;
    };
    return procs.filter((p) => typeof p.cmd === 'string' && want.some((w) => names(norm(p.cmd), w)));
}

function kill(procs) {
    let killed = 0;
    for (const p of procs) {
        try {
            process.kill(p.pid, 'SIGKILL');
            killed++;
        } catch (e) { /* already gone */ }
    }
    return killed;
}

function sweep(opts) {
    const found = select(processes(), { minAgeMs: (opts && opts.minAgeMs) || 0 });
    return { found: found.length, killed: kill(found) };
}

function staleDirs(tmpdir, procs, minAgeMs, now) {
    let entries;
    try { entries = fs.readdirSync(tmpdir, { withFileTypes: true }); } catch (e) { return []; }
    const held = procs.map((p) => p.cmd.toLowerCase());
    return entries
        .filter((e) => e.isDirectory() && /^fankeel-render-[A-Za-z0-9]{6}$/.test(e.name))
        .map((e) => path.join(tmpdir, e.name))
        .filter((d) => {
            let mtime;
            try { mtime = fs.statSync(d).mtimeMs; } catch (e) { return false; }
            return now - mtime >= minAgeMs && !held.some((c) => c.includes(d.toLowerCase()));
        });
}

// Only what another file reads is exported: tests/source.test.js:144 fails an
// exported name nothing imports.
module.exports = { processes, select, carrying, kill, sweep, staleDirs };
