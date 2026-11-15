'use strict';
// The stall watchdog: puts `stall.js snap` on this user's own scheduler every
// ten minutes, takes it off again, and says whether it is on and still fresh
// (docs/90-agent/plans/2026-11-15-stall-watch-design.md §2). Only the user's
// own `stall.js watch install` reaches here; no hook or init does. Every
// system call goes through `c.run`, which a test replaces, and --dry-run
// never reaches it.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { localDir } = require('./localdir.js');

const PLUGIN = path.join(__dirname, '..');
const TASK = 'fankeel-stall';
const STALE_MS = 30 * 60 * 1000;
// schtasks refuses a /TR longer than this, so the long command lives in a
// wrapper file under the snapshot dir and /TR only names that file.
const TR_MAX = 261;
// The snapshot file name, as the index's 共用介面 gives it.
const SNAP_FILE = /^(\d{4}-\d{2}-\d{2})\.jsonl$/;
const ACTIONS = ['install', 'uninstall', 'status'];

function defaultRun(cmd, args, input) {
    const r = spawnSync(cmd, args, { encoding: 'utf8', input, timeout: 30000, windowsHide: true });
    return { status: r.status, stdout: r.stdout || '', stderr: r.stderr || (r.error ? r.error.message : '') };
}

// A command line as dry-run shows it: an argument with a space or a quote is
// wrapped in quotes with its inner quotes escaped, the rule Node itself uses
// to build the Windows command line, so the printed line is the one that runs.
function show(argv) {
    return argv.map((a) => (a === '' || /[\s"]/.test(a) ? '"' + a.replace(/"/g, '\\"') + '"' : a)).join(' ');
}

const quote = (s) => (/\s/.test(s) ? '"' + s + '"' : s);

// Steps: what dry-run prints (`lines`) and what a real run does (`exec`,
// null on success, the reason otherwise).
function write(file, body) {
    return {
        lines: ['write: ' + file, ...body.replace(/\r?\n$/, '').split(/\r?\n/)],
        exec() {
            fs.mkdirSync(path.dirname(file), { recursive: true });
            fs.writeFileSync(file, body);
            return null;
        },
    };
}

function remove(file) {
    return {
        lines: ['remove: ' + file],
        exec() {
            fs.rmSync(file, { force: true });
            return null;
        },
    };
}

// mayFail: a step whose failure means "already so" (deleting a task that is
// not there), which uninstall and reinstall must get past.
function cmd(argv, o = {}) {
    return {
        lines: ['run: ' + show(argv)],
        exec(run) {
            const r = run(argv[0], argv.slice(1), o.input);
            if (r.status === 0 || o.mayFail) return null;
            return `${show(argv)} exited ${r.status}: ${String(r.stderr || '').trim().split(/\r?\n/)[0]}`;
        },
    };
}

function context(opts) {
    const env = opts.env || process.env;
    const platform = opts.platform || env.FANKEEL_STALL_PLATFORM || process.platform;
    const p = platform === 'win32' ? path.win32 : path.posix;
    const script = p.join(PLUGIN, 'scripts', 'stall.js');
    const repo = opts.repo || process.cwd();
    const uid = opts.uid ?? env.FANKEEL_STALL_UID ?? (typeof process.getuid === 'function' ? process.getuid() : null);
    const systemd = opts.systemd ?? (env.FANKEEL_STALL_SYSTEMD !== undefined
        ? env.FANKEEL_STALL_SYSTEMD !== '0'
        : fs.existsSync('/run/systemd/system'));
    return {
        platform,
        native: platform === process.platform,
        home: opts.home || env.FANKEEL_STALL_HOME || os.homedir(),
        uid: uid === null ? null : String(uid),
        systemd,
        dir: opts.dir || localDir('stall'),
        repo,
        node: process.execPath,
        script,
        command: `"${process.execPath}" "${script}" snap --repo "${repo}"`,
        run: opts.run || defaultRun,
        now: opts.now ?? Date.now(),
    };
}

// Windows: node.exe started by the scheduler opens a console window every
// ten minutes. conhost.exe --headless (System32, Windows 10 1809 on) runs it
// with no window; a .vbs wrapper would too, but VBScript is on its way out
// of Windows 11. The .cmd wrapper keeps /TR short whatever the paths are.
const schtasks = {
    name: 'schtasks',
    wrapper: (c) => path.win32.join(c.dir, 'watch.cmd'),
    install(c) {
        const wrapper = schtasks.wrapper(c);
        const tr = `conhost.exe --headless cmd.exe /d /c "${wrapper}"`;
        if (tr.length > TR_MAX) {
            return { error: `/TR is ${tr.length} characters, schtasks allows ${TR_MAX}: ${c.dir} is too long` };
        }
        return {
            steps: [
                write(wrapper, '@echo off\r\n' + c.command.replace(/%/g, '%%') + '\r\n'),
                cmd(['schtasks', '/Create', '/F', '/SC', 'MINUTE', '/MO', '10', '/TN', TASK, '/TR', tr]),
            ],
        };
    },
    uninstall(c) {
        return { steps: [cmd(['schtasks', '/Delete', '/F', '/TN', TASK], { mayFail: true }), remove(schtasks.wrapper(c))] };
    },
    installed(c) {
        return c.run('schtasks', ['/Query', '/TN', TASK]).status === 0;
    },
};

function pick(c) {
    if (c.platform === 'win32') return schtasks;
    return null;
}

// The newest snapshot's `at`: the newest <YYYY-MM-DD>.jsonl by name, its
// last line that parses (a snap killed mid-write leaves a torn one), then
// the file before it if none does.
function lastSnapshot(dir) {
    let names;
    try {
        names = fs.readdirSync(dir).filter((f) => SNAP_FILE.test(f)).sort().reverse();
    } catch (e) {
        return null;
    }
    for (const name of names) {
        let lines;
        try {
            lines = fs.readFileSync(path.join(dir, name), 'utf8').split('\n');
        } catch (e) {
            continue;
        }
        for (let i = lines.length - 1; i >= 0; i--) {
            if (!lines[i].trim()) continue;
            try {
                const at = JSON.parse(lines[i]).at;
                if (Number.isFinite(at)) return at;
            } catch (e) {
                // torn line: read the one before it
            }
        }
    }
    return null;
}

function status(c, sched) {
    const on = sched.installed(c);
    const at = lastSnapshot(c.dir);
    const lines = [
        on ? `watch: installed (${sched.name})` : 'watch: not installed',
        at === null ? 'last snapshot: none' : 'last snapshot: ' + new Date(at).toISOString(),
    ];
    const stale = at !== null && c.now - at > STALE_MS;
    if (stale) lines.push(`stale: no snapshot for ${Math.floor((c.now - at) / 60000)}m`);
    return { code: on && at !== null && !stale ? 0 : 1, text: lines.join('\n') };
}

// action: 'install' | 'uninstall' | 'status'. A platform that is not this
// machine's may only be dry-run, or run against an injected runner (a test);
// otherwise it would call a scheduler this machine does not have.
function watch(action, opts = {}) {
    if (!ACTIONS.includes(action)) {
        return { code: 2, text: 'usage: stall.js watch install|uninstall|status [--dry-run]' };
    }
    const c = context(opts);
    const sched = pick(c);
    if (!sched) return { code: 2, text: `error: no scheduler for platform ${c.platform}` };
    if (action === 'status') return status(c, sched);
    if (!opts.dryRun && !c.native && !opts.run) {
        return { code: 2, text: `error: platform ${c.platform} is not this machine (${process.platform}); add --dry-run` };
    }
    const plan = sched[action](c);
    if (plan.error) return { code: 1, text: 'error: ' + plan.error };
    const lines = [];
    for (const step of plan.steps) {
        lines.push(...step.lines);
        if (opts.dryRun) continue;
        const err = step.exec(c.run);
        if (err) return { code: 1, text: [...lines, 'failed: ' + err].join('\n') };
    }
    lines.push(opts.dryRun
        ? '(dry run — nothing changed)'
        : `watch: ${action === 'install' ? 'installed' : 'uninstalled'} (${sched.name})`);
    return { code: 0, text: lines.join('\n') };
}

// The line to give someone who has no watchdog yet.
function installHint(platform) {
    const p = (platform || process.platform) === 'win32' ? path.win32 : path.posix;
    return 'node ' + quote(p.join(PLUGIN, 'scripts', 'stall.js')) + ' watch install';
}

module.exports = { watch, installHint };
