'use strict';
// scripts/stall.js: the routing and the printed lines of the stall-watch
// index's 共用介面 (docs/90-agent/plans/2026-11-15-stall-watch-index.md).
// In-process with every module replaced, for the lines themselves; spawned
// against the real lib/stall-watch.js and lib/stall-report.js, with a scratch
// Claude config dir and an empty home, for the empty-report fallback and the
// three platforms' dry runs.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { main } = require('../scripts/stall.js');

const CLI = path.join(__dirname, '..', 'scripts', 'stall.js');
const AT = Date.UTC(2026, 10, 15, 3, 4, 5);
const DIR = path.resolve('fake-stall-dir');

// main() with the modules replaced; what it printed, and its exit code.
async function call(argv, deps) {
    const out = [];
    const err = [];
    const code = await main(argv, Object.assign({ out: (s) => out.push(s), err: (s) => err.push(s), dir: DIR }, deps));
    return { code, out: out.join(''), err: err.join('') };
}

// A scratch Claude config dir and an empty home: nothing the CLI reads or
// writes belongs to this machine's user.
function scratch() {
    const base = tmp('fankeel-stall-cli-');
    const home = path.join(base, 'home');
    fs.mkdirSync(home);
    return { base, cfg: path.join(base, 'cfg'), home };
}

function run(s, args, extra) {
    const env = Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: s.cfg, HOME: s.home, USERPROFILE: s.home });
    // Every override lib/stall-watch.js reads, so none leaks in from this shell.
    for (const k of Object.keys(env)) if (k.startsWith('FANKEEL_STALL_')) delete env[k];
    return spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', cwd: s.base, env: Object.assign(env, extra || {}) });
}

// Runs fn with FANKEEL_STALL_PLATFORM set to value, then puts it back.
async function withPlatform(value, fn) {
    const before = process.env.FANKEEL_STALL_PLATFORM;
    process.env.FANKEEL_STALL_PLATFORM = value;
    try {
        return await fn();
    } finally {
        if (before === undefined) delete process.env.FANKEEL_STALL_PLATFORM;
        else process.env.FANKEEL_STALL_PLATFORM = before;
    }
}

test('snap prints one line: ISO time, cpu, alert or ok, then the file', async () => {
    const seen = [];
    const hot = await call(['snap', '--repo', 'some/repo'], {
        snap: async (opts) => { seen.push(opts); return { rec: { at: AT, cpu: 91.5, alert: true }, file: '/s/2026-11-15.jsonl' }; },
    });
    assert.equal(hot.code, 0, hot.err);
    assert.equal(hot.out, 'snap 2026-11-15T03:04:05.000Z cpu 91.5% alert — /s/2026-11-15.jsonl\n');
    assert.deepEqual(seen[0], { dir: DIR, repo: path.resolve('some/repo') });
    const calm = await call(['snap'], { snap: async () => ({ rec: { at: AT, cpu: null, alert: false }, file: 'f.jsonl' }) });
    assert.equal(calm.out, 'snap 2026-11-15T03:04:05.000Z cpu ?% ok — f.jsonl\n');
});

test('snap that rejects prints error: and exits 1', async () => {
    const r = await call(['snap'], { snap: async () => { throw new Error('no ps'); } });
    assert.equal(r.code, 1);
    assert.equal(r.err, 'error: no ps\n');
    assert.equal(r.out, '');
});

test('report prints the path report() wrote; --since reaches report() in ms, 2h when absent', async () => {
    const file = path.join(DIR, 'report-20261115T030405Z.md');
    const seen = [];
    const report = (opts) => { seen.push(opts); return { file, text: '# report\n' }; };
    const r = await call(['report', '--since', '90m'], { report });
    assert.equal(r.code, 0, r.err);
    assert.equal(r.out, file + '\n');
    assert.deepEqual(seen[0], { dir: DIR, sinceMs: 90 * 60e3 });
    await call(['report'], { report });
    assert.equal(seen[1].sinceMs, 2 * 3600e3);
    const bad = await call(['report', '--since', 'soon'], { report });
    assert.equal(bad.code, 2);
    assert.match(bad.err, /--since is <n>m, <n>h or <n>d/);
    assert.equal(seen.length, 2);
});

test('report --since with a zero span (0m, 0h, 0d) exits 2 with the format message and never calls report()', async () => {
    const seen = [];
    const report = (opts) => { seen.push(opts); return { file: 'x', text: '' }; };
    for (const since of ['0m', '0h', '0d']) {
        const r = await call(['report', '--since', since], { report });
        assert.equal(r.code, 2, since);
        assert.match(r.err, /--since is <n>m, <n>h or <n>d/);
        assert.equal(r.out, '');
    }
    assert.equal(seen.length, 0);
});

test('report with no snapshot and no watchdog: no snapshots line, watch status, then install: for FANKEEL_STALL_PLATFORM', async () => {
    const asked = [];
    const r = await withPlatform('darwin', () => call(['report'], {
        report: () => ({ empty: true }),
        watch: (action, opts) => { asked.push([action, opts]); return { code: 1, text: 'watch: not installed\nlast snapshot: none' }; },
        installHint: (platform) => { asked.push(['hint', platform]); return 'node /p/scripts/stall.js watch install'; },
    }));
    assert.equal(r.code, 0, r.err);
    assert.equal(r.out, 'no snapshots in the last 2h\nwatch: not installed\nlast snapshot: none\ninstall: node /p/scripts/stall.js watch install\n');
    assert.deepEqual(asked, [['status', { dir: DIR }], ['hint', 'darwin']]);
});

test('report with no snapshot and an installed but stale watchdog prints no install: line', async () => {
    const status = 'watch: installed (schtasks)\nlast snapshot: 2026-11-15T01:00:00.000Z\nstale: no snapshot for 124m\n';
    const r = await withPlatform('win32', () => call(['report', '--since', '90m'], {
        report: () => ({ empty: true }),
        watch: () => ({ code: 1, text: status }),
        installHint: () => { throw new Error('installHint called for an installed watchdog'); },
    }));
    assert.equal(r.code, 0, r.err);
    assert.equal(r.out, 'no snapshots in the last 90m\n' + status);
    assert.doesNotMatch(r.out, /^install:/m);
});

test('watch passes the action, --dry-run, the repo and the dir through, and exits with its code', async () => {
    const seen = [];
    const watch = (action, opts) => { seen.push([action, opts]); return { code: 1, text: 'run: x\n(dry run — nothing changed)\n' }; };
    const r = await call(['watch', 'install', '--dry-run'], { watch });
    assert.equal(r.code, 1);
    assert.equal(r.out, 'run: x\n(dry run — nothing changed)\n');
    assert.deepEqual(seen[0], ['install', { dryRun: true, repo: process.cwd(), dir: DIR }]);
    await call(['watch', 'status'], { watch });
    assert.equal(seen[1][1].dryRun, false);
    for (const argv of [['watch', 'restart'], ['watch'], [], ['nap']]) {
        const u = await call(argv, { watch });
        assert.equal(u.code, 2, JSON.stringify(argv));
        assert.match(u.err, /^usage: stall\.js snap/);
    }
    assert.equal(seen.length, 2);
});

test('end to end: report with no snapshot prints the no snapshots line, the real watch status, and install: only when not installed', () => {
    const s = scratch();
    const r = run(s, ['report']);
    assert.equal(r.status, 0, r.stderr);
    const lines = r.stdout.trimEnd().split('\n');
    assert.equal(lines[0], 'no snapshots in the last 2h');
    assert.match(lines[1], /^watch: (installed \((schtasks|launchd|systemd|crontab)\)|not installed)$/);
    assert.equal(lines[2], 'last snapshot: none');
    if (lines[1] === 'watch: not installed') {
        const hint = require('../lib/stall-watch.js').installHint(process.platform);
        assert.match(hint, /stall\.js watch install$/);
        assert.equal(lines[lines.length - 1], 'install: ' + hint);
    } else {
        assert.ok(!lines.some((l) => l.startsWith('install:')), r.stdout);
    }
});

// lib/stall-watch.js quotes the script path on a command line: `stall.js" snap --repo`;
// launchd takes each argument as its own <string>.
const SNAP_LINE = /stall\.js"? snap --repo /;
const PLATFORMS = {
    win32: (out) => {
        assert.ok(out.includes('schtasks /Create'), out);
        assert.ok(out.includes('/TN fankeel-stall'), out);
        assert.match(out, SNAP_LINE, out);
    },
    darwin: (out) => {
        assert.match(out, /^write: .*dev\.fankeel\.stall\.plist$/m);
        assert.ok(out.includes('StartInterval'), out);
        assert.ok(out.includes('launchctl bootstrap gui/'), out);
        assert.match(out, /stall\.js<\/string>\s*<string>snap<\/string>\s*<string>--repo<\/string>/, out);
    },
    linux: (out) => {
        assert.match(out, /systemctl --user enable --now|crontab/);
        assert.match(out, SNAP_LINE, out);
    },
};

for (const [platform, check] of Object.entries(PLATFORMS)) {
    test('end to end: watch install --dry-run under FANKEEL_STALL_PLATFORM=' + platform + ' prints and changes nothing', () => {
        const s = scratch();
        // launchd needs a uid, which a host without process.getuid (Windows) has not got.
        const r = run(s, ['watch', 'install', '--dry-run'], { FANKEEL_STALL_PLATFORM: platform, FANKEEL_STALL_UID: '501' });
        assert.equal(r.status, 0, r.stderr);
        const lines = r.stdout.trimEnd().split('\n');
        assert.equal(lines[lines.length - 1], '(dry run — nothing changed)');
        assert.match(r.stdout, /^run: /m);
        check(r.stdout);
        assert.deepEqual(fs.readdirSync(s.home), [], 'the dry run wrote under home');
    });
}
