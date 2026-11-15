'use strict';
// The stall watchdog: puts `stall.js snap` on this user's own scheduler every
// ten minutes, takes it off again, and says whether it is on and still fresh
// (docs/90-agent/plans/2026-11-15-stall-watch-design.md §2). Only the user's
// own `stall.js watch install` reaches here; no hook or init does. Every
// system call goes through `c.run`, which a test replaces; an install or
// uninstall dry run never reaches it.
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

// Steps: what dry-run prints (`lines`) and what a real run does (`perform`,
// null on success, the reason otherwise).
function write(file, body) {
    return {
        lines: ['write: ' + file, ...body.replace(/\r?\n$/, '').split(/\r?\n/)],
        perform() {
            fs.mkdirSync(path.dirname(file), { recursive: true });
            fs.writeFileSync(file, body);
            return null;
        },
    };
}

function remove(file) {
    return {
        lines: ['remove: ' + file],
        perform() {
            fs.rmSync(file, { force: true });
            return null;
        },
    };
}

// What schtasks, launchctl and systemctl say when the thing to remove is not
// there.
const ABSENT = /not found|no such|not loaded|does not exist|could not find|cannot find|not exist/i;

// mayFail: any failure is passed over (install's bootout of a label that may
// not be loaded). absent: only a failure saying the thing is already gone is
// passed over, so an uninstall that was denied stops before its files go.
// absent may instead be a function asked after the failure: schtasks words
// its errors in the system language, so its stderr cannot be matched.
function cmd(argv, o = {}) {
    return {
        lines: ['run: ' + show(argv)],
        perform(run) {
            const r = run(argv[0], argv.slice(1), o.input);
            if (r.status === 0 || o.mayFail) return null;
            if (typeof o.absent === 'function' ? o.absent() : o.absent && ABSENT.test(`${r.stderr || ''}\n${r.stdout || ''}`)) return null;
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
        return { steps: [cmd(['schtasks', '/Delete', '/F', '/TN', TASK], { absent: () => !schtasks.installed(c) }), remove(schtasks.wrapper(c))] };
    },
    installed(c) {
        return c.run('schtasks', ['/Query', '/TN', TASK]).status === 0;
    },
};

const LABEL = 'dev.fankeel.stall';
// Ends every crontab line this file writes, so install can replace it and
// uninstall can find it among the user's own entries.
const MARK = '# fankeel-stall';

const xml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// macOS: a LaunchAgent in the user's own domain. bootout first, allowed to
// fail, because bootstrap of a label already loaded fails with error 5.
const launchd = {
    name: 'launchd',
    file: (c) => path.posix.join(c.home, 'Library', 'LaunchAgents', LABEL + '.plist'),
    install(c) {
        if (c.uid === null) return { error: 'no uid for launchctl: set FANKEEL_STALL_UID' };
        const args = [c.node, c.script, 'snap', '--repo', c.repo];
        const body = [
            '<?xml version="1.0" encoding="UTF-8"?>',
            '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">',
            '<plist version="1.0">',
            '<dict>',
            '    <key>Label</key>',
            `    <string>${LABEL}</string>`,
            '    <key>ProgramArguments</key>',
            '    <array>',
            ...args.map((a) => `        <string>${xml(a)}</string>`),
            '    </array>',
            '    <key>StartInterval</key>',
            '    <integer>600</integer>',
            '    <key>RunAtLoad</key>',
            '    <true/>',
            '    <key>StandardOutPath</key>',
            '    <string>/dev/null</string>',
            '    <key>StandardErrorPath</key>',
            '    <string>/dev/null</string>',
            '</dict>',
            '</plist>',
            '',
        ].join('\n');
        const file = launchd.file(c);
        return {
            steps: [
                cmd(['launchctl', 'bootout', `gui/${c.uid}/${LABEL}`], { mayFail: true }),
                write(file, body),
                cmd(['launchctl', 'bootstrap', `gui/${c.uid}`, file]),
            ],
        };
    },
    uninstall(c) {
        if (c.uid === null) return { error: 'no uid for launchctl: set FANKEEL_STALL_UID' };
        return { steps: [cmd(['launchctl', 'bootout', `gui/${c.uid}/${LABEL}`], { absent: true }), remove(launchd.file(c))] };
    },
    installed(c) {
        return c.uid !== null && c.run('launchctl', ['print', `gui/${c.uid}/${LABEL}`]).status === 0;
    },
};

// Linux with a user systemd: a oneshot service and a timer. OnActiveSec
// gives the timer its first run; OnUnitActiveSec alone never fires, since
// the service has never been active to count from.
const systemd = {
    name: 'systemd',
    unit: (c, ext) => path.posix.join(c.home, '.config', 'systemd', 'user', TASK + ext),
    install(c) {
        const service = [
            '[Unit]',
            'Description=fankeel stall snapshot',
            '',
            '[Service]',
            'Type=oneshot',
            // systemd expands % specifiers and $ variables in ExecStart.
            'ExecStart=' + c.command.replace(/%/g, '%%').replace(/\$/g, '$$$$'),
            '',
        ].join('\n');
        const timer = [
            '[Unit]',
            'Description=fankeel stall snapshot every 10 minutes',
            '',
            '[Timer]',
            'OnActiveSec=1min',
            'OnUnitActiveSec=10min',
            '',
            '[Install]',
            'WantedBy=timers.target',
            '',
        ].join('\n');
        return {
            steps: [
                write(systemd.unit(c, '.service'), service),
                write(systemd.unit(c, '.timer'), timer),
                cmd(['systemctl', '--user', 'daemon-reload']),
                cmd(['systemctl', '--user', 'enable', '--now', TASK + '.timer']),
            ],
        };
    },
    uninstall(c) {
        return {
            steps: [
                cmd(['systemctl', '--user', 'disable', '--now', TASK + '.timer'], { absent: true }),
                remove(systemd.unit(c, '.service')),
                remove(systemd.unit(c, '.timer')),
                cmd(['systemctl', '--user', 'daemon-reload'], { mayFail: true }),
            ],
        };
    },
    installed(c) {
        return c.run('systemctl', ['--user', 'is-enabled', TASK + '.timer']).status === 0;
    },
};

// The user's crontab, read and written back whole through `crontab -l` and
// `crontab -`. line: the entry to add, or null to only remove ours. A
// `crontab -l` failure other than "no crontab" stops before writing, so a
// crontab that could not be read is never overwritten.
function crontabStep(line) {
    return {
        lines: [
            'run: crontab -l',
            'write: crontab -',
            `<entries from crontab -l, minus lines ending "${MARK}">`,
            ...(line ? [line] : []),
        ],
        perform(run) {
            const cur = run('crontab', ['-l']);
            if (cur.status !== 0 && !/no crontab/i.test(cur.stderr || '')) {
                return `crontab -l exited ${cur.status}: ${String(cur.stderr || '').trim().split(/\r?\n/)[0]}`;
            }
            // No crontab and nothing to add: leave the user without one rather than give them an empty one.
            if (cur.status !== 0 && !line) return null;
            const text = cur.status === 0 ? String(cur.stdout || '').replace(/\n+$/, '') : '';
            const kept = text ? text.split('\n').filter((l) => !l.trimEnd().endsWith(MARK)) : [];
            const body = [...kept, ...(line ? [line] : [])].join('\n') + '\n';
            const r = run('crontab', ['-'], body);
            if (r.status === 0) return null;
            return `crontab - exited ${r.status}: ${String(r.stderr || '').trim().split(/\r?\n/)[0]}`;
        },
    };
}

// Linux with no systemd. cron hands the line to sh -c, which expands $, `
// and \ inside the repo's double quotes, and before that reads a bare % as a
// newline; cron drops the backslash it takes off a \%.
const crontab = {
    name: 'crontab',
    line: (c) => {
        const repo = c.repo.replace(/[\\$`"]/g, '\\$&');
        return `*/10 * * * * "${c.node}" "${c.script}" snap --repo "${repo}"`.replace(/%/g, '\\%') + ' ' + MARK;
    },
    install(c) {
        return { steps: [crontabStep(crontab.line(c))] };
    },
    uninstall() {
        return { steps: [crontabStep(null)] };
    },
    installed(c) {
        const r = c.run('crontab', ['-l']);
        return r.status === 0 && String(r.stdout || '').split('\n').some((l) => l.trimEnd().endsWith(MARK));
    },
};

function pick(c) {
    if (c.platform === 'win32') return schtasks;
    if (c.platform === 'darwin') return launchd;
    if (c.platform === 'linux') return c.systemd ? systemd : crontab;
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
        const err = step.perform(c.run);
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
