'use strict';
// lib/stall-watch.js: install, uninstall and status of the stall watchdog
// (docs/90-agent/plans/2026-11-15-stall-watch-design.md §2). Nothing here
// touches the real scheduler: dry-run gets a runner that throws, and every
// real-path test gets a fake runner and a scratch home and snapshot dir.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');

process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-stall-watch-cfg-');
const { watch, installHint } = require('../lib/stall-watch.js');

const PLUGIN = path.join(__dirname, '..');
const NODE = process.execPath;
const NOW = Date.UTC(2026, 10, 15, 12, 0, 0);
const MIN = 60 * 1000;

const never = () => { throw new Error('dry run reached the runner'); };

// A fake runner: answers keyed by the joined command line, status 0 and no
// output for anything not named; every call is kept in order.
function fakeRun(answers = {}) {
    const calls = [];
    const run = (cmd, args, input) => {
        calls.push({ cmd, args, input });
        const a = answers[[cmd, ...args].join(' ')] || {};
        return { status: 0, stdout: '', stderr: '', ...a };
    };
    run.calls = calls;
    return run;
}

const snapLine = (at) => JSON.stringify({ at, platform: 'win32', cpu: 3.1 }) + '\n';

test('install --dry-run under FANKEEL_STALL_PLATFORM=win32 prints the wrapper and the schtasks line, runs nothing', () => {
    const dir = tmp('fankeel-stall-watch-');
    const repo = 'C:\\work\\my repo';
    const r = watch('install', { dryRun: true, env: { FANKEEL_STALL_PLATFORM: 'win32' }, repo, dir, run: never });
    const wrapper = path.win32.join(dir, 'watch.cmd');
    const script = path.win32.join(PLUGIN, 'scripts', 'stall.js');
    assert.equal(r.code, 0);
    assert.deepEqual(r.text.split('\n'), [
        'write: ' + wrapper,
        '@echo off',
        `"${NODE}" "${script}" snap --repo "${repo}"`,
        `run: schtasks /Create /F /SC MINUTE /MO 10 /TN fankeel-stall /TR "conhost.exe --headless cmd.exe /d /c \\"${wrapper}\\""`,
        '(dry run — nothing changed)',
    ]);
    assert.equal(fs.existsSync(wrapper), false, 'dry run wrote nothing');
    // No /RU and no /RP: the task is the current user's and runs only while that user is logged on.
    assert.doesNotMatch(r.text, /\s\/R[UP]\s/i);
});

test('opts.platform wins over FANKEEL_STALL_PLATFORM', () => {
    const r = watch('install', { dryRun: true, platform: 'win32', env: { FANKEEL_STALL_PLATFORM: 'aix' }, dir: tmp('fankeel-stall-watch-'), run: never });
    assert.equal(r.code, 0);
    assert.match(r.text, /^run: schtasks \/Create /m);
});

test('a /TR over 261 characters is refused, not installed', () => {
    const dir = path.join(tmp('fankeel-stall-watch-'), 'x'.repeat(240));
    const r = watch('install', { dryRun: true, platform: 'win32', dir, run: never });
    assert.equal(r.code, 1);
    assert.match(r.text, /^error: \/TR is \d+ characters, schtasks allows 261/);
});

// The wrapper path is a win32 path, so the two tests that write it run on Windows only.
const onWindows = { skip: process.platform !== 'win32' };

test('install on win32 writes the wrapper and calls schtasks through the runner', onWindows, () => {
    const dir = tmp('fankeel-stall-watch-');
    const run = fakeRun();
    const repo = 'C:\\work\\r';
    const r = watch('install', { platform: 'win32', repo, dir, run });
    const wrapper = path.win32.join(dir, 'watch.cmd');
    const script = path.win32.join(PLUGIN, 'scripts', 'stall.js');
    assert.equal(r.code, 0, r.text);
    assert.equal(r.text.split('\n').pop(), 'watch: installed (schtasks)');
    assert.equal(fs.readFileSync(wrapper, 'utf8'), `@echo off\r\n"${NODE}" "${script}" snap --repo "${repo}"\r\n`);
    assert.deepEqual(run.calls.map((c) => [c.cmd, ...c.args]), [
        ['schtasks', '/Create', '/F', '/SC', 'MINUTE', '/MO', '10', '/TN', 'fankeel-stall', '/TR', `conhost.exe --headless cmd.exe /d /c "${wrapper}"`],
    ]);
});

test('a failing schtasks ends the text with failed: and code 1', () => {
    const failing = () => ({ status: 1, stdout: '', stderr: 'ERROR: Access is denied.\n' });
    const r = watch('install', { platform: 'win32', dir: tmp('fankeel-stall-watch-'), run: failing });
    assert.equal(r.code, 1);
    assert.match(r.text.split('\n').pop(), /^failed: schtasks \/Create .* exited 1: ERROR: Access is denied\.$/);
});

test('uninstall on win32 deletes the task and the wrapper and keeps the snapshots', onWindows, () => {
    const dir = tmp('fankeel-stall-watch-');
    fs.writeFileSync(path.join(dir, 'watch.cmd'), '@echo off\r\n');
    fs.writeFileSync(path.join(dir, '2026-11-15.jsonl'), snapLine(NOW));
    const run = fakeRun();
    const r = watch('uninstall', { platform: 'win32', dir, run });
    assert.equal(r.code, 0, r.text);
    assert.deepEqual(r.text.split('\n'), [
        'run: schtasks /Delete /F /TN fankeel-stall',
        'remove: ' + path.win32.join(dir, 'watch.cmd'),
        'watch: uninstalled (schtasks)',
    ]);
    assert.deepEqual(run.calls.map((c) => [c.cmd, ...c.args]), [['schtasks', '/Delete', '/F', '/TN', 'fankeel-stall']]);
    assert.equal(fs.existsSync(path.join(dir, 'watch.cmd')), false);
    assert.equal(fs.existsSync(path.join(dir, '2026-11-15.jsonl')), true);
});

test('uninstall when no task exists still succeeds', () => {
    const r = watch('uninstall', { platform: 'win32', dir: tmp('fankeel-stall-watch-'), run: () => ({ status: 1, stdout: '', stderr: 'ERROR: not found' }) });
    assert.equal(r.code, 0, r.text);
});

test('status: installed and fresh reads the newest file\'s last line', () => {
    const dir = tmp('fankeel-stall-watch-');
    fs.writeFileSync(path.join(dir, '2026-11-14.jsonl'), snapLine(NOW - 20 * 60 * MIN));
    fs.writeFileSync(path.join(dir, '2026-11-15.jsonl'), snapLine(NOW - 15 * MIN) + snapLine(NOW - 5 * MIN));
    fs.writeFileSync(path.join(dir, 'report-20261115T120000Z.md'), '# not a snapshot\n');
    const run = fakeRun();
    const r = watch('status', { platform: 'win32', dir, run, now: NOW });
    assert.deepEqual(r.text.split('\n'), [
        'watch: installed (schtasks)',
        'last snapshot: ' + new Date(NOW - 5 * MIN).toISOString(),
    ]);
    assert.equal(r.code, 0);
    assert.deepEqual(run.calls.map((c) => [c.cmd, ...c.args]), [['schtasks', '/Query', '/TN', 'fankeel-stall']]);
});

test('status: a last snapshot older than 30 minutes prints stale', () => {
    const dir = tmp('fankeel-stall-watch-');
    fs.writeFileSync(path.join(dir, '2026-11-15.jsonl'), snapLine(NOW - 45 * MIN));
    const r = watch('status', { platform: 'win32', dir, run: fakeRun(), now: NOW });
    assert.deepEqual(r.text.split('\n'), [
        'watch: installed (schtasks)',
        'last snapshot: ' + new Date(NOW - 45 * MIN).toISOString(),
        'stale: no snapshot for 45m',
    ]);
    assert.equal(r.code, 1);
});

test('status: a torn last line falls back to the line before it', () => {
    const dir = tmp('fankeel-stall-watch-');
    fs.writeFileSync(path.join(dir, '2026-11-15.jsonl'), snapLine(NOW - 3 * MIN) + '{"at":17');
    const r = watch('status', { platform: 'win32', dir, run: fakeRun(), now: NOW });
    assert.equal(r.text.split('\n')[1], 'last snapshot: ' + new Date(NOW - 3 * MIN).toISOString());
});

test('status: not installed and no snapshots', () => {
    const r = watch('status', { platform: 'win32', dir: tmp('fankeel-stall-watch-'), run: () => ({ status: 1, stdout: '', stderr: '' }), now: NOW });
    assert.deepEqual(r.text.split('\n'), ['watch: not installed', 'last snapshot: none']);
    assert.equal(r.code, 1);
});

test('an unknown action or platform is a usage error', () => {
    assert.equal(watch('restart', { platform: 'win32', run: never }).code, 2);
    const r = watch('install', { dryRun: true, platform: 'aix', run: never });
    assert.equal(r.code, 2);
    assert.equal(r.text, 'error: no scheduler for platform aix');
});

test('installHint names the plugin\'s own stall.js', () => {
    const q = (s) => (/\s/.test(s) ? '"' + s + '"' : s);
    assert.equal(installHint('win32'), 'node ' + q(path.win32.join(PLUGIN, 'scripts', 'stall.js')) + ' watch install');
    assert.equal(installHint('linux'), 'node ' + q(path.posix.join(PLUGIN, 'scripts', 'stall.js')) + ' watch install');
});

test('install --dry-run under FANKEEL_STALL_PLATFORM=darwin prints the plist and launchctl lines', () => {
    const repo = '/Users/u/my repo';
    const r = watch('install', {
        dryRun: true,
        env: { FANKEEL_STALL_PLATFORM: 'darwin', FANKEEL_STALL_HOME: '/Users/u', FANKEEL_STALL_UID: '501' },
        repo,
        dir: tmp('fankeel-stall-watch-'),
        run: never,
    });
    const plist = '/Users/u/Library/LaunchAgents/dev.fankeel.stall.plist';
    const script = path.posix.join(PLUGIN, 'scripts', 'stall.js');
    assert.equal(r.code, 0, r.text);
    assert.deepEqual(r.text.split('\n'), [
        'run: launchctl bootout gui/501/dev.fankeel.stall',
        'write: ' + plist,
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">',
        '<plist version="1.0">',
        '<dict>',
        '    <key>Label</key>',
        '    <string>dev.fankeel.stall</string>',
        '    <key>ProgramArguments</key>',
        '    <array>',
        `        <string>${NODE}</string>`,
        `        <string>${script}</string>`,
        '        <string>snap</string>',
        '        <string>--repo</string>',
        `        <string>${repo}</string>`,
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
        'run: launchctl bootstrap gui/501 ' + plist,
        '(dry run — nothing changed)',
    ]);
});

test('the plist escapes & and < in a repo path', () => {
    const r = watch('install', { dryRun: true, platform: 'darwin', home: '/Users/u', uid: 501, repo: '/w/a&b<c', dir: tmp('fankeel-stall-watch-'), run: never });
    assert.ok(r.text.includes('        <string>/w/a&amp;b&lt;c</string>'), r.text);
});

test('darwin with no uid anywhere is refused', { skip: typeof process.getuid === 'function' }, () => {
    const r = watch('install', { dryRun: true, platform: 'darwin', home: '/Users/u', env: {}, dir: tmp('fankeel-stall-watch-'), run: never });
    assert.equal(r.code, 1);
    assert.match(r.text, /^error: no uid for launchctl/);
});

test('install --dry-run under FANKEEL_STALL_PLATFORM=linux with systemd prints the .service, the .timer and systemctl', () => {
    const repo = '/home/u/r';
    const r = watch('install', {
        dryRun: true,
        env: { FANKEEL_STALL_PLATFORM: 'linux', FANKEEL_STALL_HOME: '/home/u', FANKEEL_STALL_SYSTEMD: '1' },
        repo,
        dir: tmp('fankeel-stall-watch-'),
        run: never,
    });
    const unit = '/home/u/.config/systemd/user/fankeel-stall';
    const script = path.posix.join(PLUGIN, 'scripts', 'stall.js');
    assert.equal(r.code, 0, r.text);
    assert.deepEqual(r.text.split('\n'), [
        'write: ' + unit + '.service',
        '[Unit]',
        'Description=fankeel stall snapshot',
        '',
        '[Service]',
        'Type=oneshot',
        `ExecStart="${NODE}" "${script}" snap --repo "${repo}"`,
        'write: ' + unit + '.timer',
        '[Unit]',
        'Description=fankeel stall snapshot every 10 minutes',
        '',
        '[Timer]',
        'OnActiveSec=1min',
        'OnUnitActiveSec=10min',
        '',
        '[Install]',
        'WantedBy=timers.target',
        'run: systemctl --user daemon-reload',
        'run: systemctl --user enable --now fankeel-stall.timer',
        '(dry run — nothing changed)',
    ]);
});

test('ExecStart doubles % and $ so systemd does not expand them', () => {
    const r = watch('install', { dryRun: true, platform: 'linux', systemd: true, home: '/home/u', repo: '/w/50%$x', dir: tmp('fankeel-stall-watch-'), run: never });
    assert.ok(r.text.includes('snap --repo "/w/50%%$$x"'), r.text);
});

test('install --dry-run on linux without systemd (FANKEEL_STALL_SYSTEMD=0) prints the crontab line', () => {
    const repo = '/home/u/r';
    const r = watch('install', {
        dryRun: true,
        env: { FANKEEL_STALL_PLATFORM: 'linux', FANKEEL_STALL_HOME: '/home/u', FANKEEL_STALL_SYSTEMD: '0' },
        repo,
        dir: tmp('fankeel-stall-watch-'),
        run: never,
    });
    const script = path.posix.join(PLUGIN, 'scripts', 'stall.js');
    assert.equal(r.code, 0, r.text);
    assert.deepEqual(r.text.split('\n'), [
        'run: crontab -l',
        'write: crontab -',
        '<entries from crontab -l, minus lines ending "# fankeel-stall">',
        `*/10 * * * * "${NODE}" "${script}" snap --repo "${repo}" # fankeel-stall`,
        '(dry run — nothing changed)',
    ]);
});

test('crontab install keeps other entries and replaces an old fankeel-stall line', () => {
    const run = fakeRun({ 'crontab -l': { stdout: 'MAILTO=x\n0 * * * * other\n*/10 * * * * old # fankeel-stall\n' } });
    const r = watch('install', { platform: 'linux', systemd: false, home: tmp('fankeel-stall-home-'), repo: '/r', dir: tmp('fankeel-stall-watch-'), run });
    const script = path.posix.join(PLUGIN, 'scripts', 'stall.js');
    assert.equal(r.code, 0, r.text);
    assert.equal(r.text.split('\n').pop(), 'watch: installed (crontab)');
    assert.deepEqual(run.calls.map((c) => [c.cmd, ...c.args]), [['crontab', '-l'], ['crontab', '-']]);
    assert.equal(run.calls[1].input, `MAILTO=x\n0 * * * * other\n*/10 * * * * "${NODE}" "${script}" snap --repo "/r" # fankeel-stall\n`);
});

test('crontab uninstall drops only the fankeel-stall line', () => {
    const run = fakeRun({ 'crontab -l': { stdout: '0 * * * * other\n*/10 * * * * x # fankeel-stall\n' } });
    const r = watch('uninstall', { platform: 'linux', systemd: false, home: tmp('fankeel-stall-home-'), dir: tmp('fankeel-stall-watch-'), run });
    assert.equal(r.code, 0, r.text);
    assert.equal(run.calls[1].input, '0 * * * * other\n');
});

test('crontab install with no crontab yet starts one; another crontab -l failure writes nothing', () => {
    const fresh = fakeRun({ 'crontab -l': { status: 1, stderr: 'no crontab for u\n' } });
    const ok = watch('install', { platform: 'linux', systemd: false, home: tmp('fankeel-stall-home-'), repo: '/r', dir: tmp('fankeel-stall-watch-'), run: fresh });
    assert.equal(ok.code, 0, ok.text);
    assert.match(fresh.calls[1].input, /^\*\/10 \* \* \* \* .* # fankeel-stall\n$/);

    const denied = fakeRun({ 'crontab -l': { status: 1, stderr: 'crontab: Permission denied\n' } });
    const bad = watch('install', { platform: 'linux', systemd: false, home: tmp('fankeel-stall-home-'), repo: '/r', dir: tmp('fankeel-stall-watch-'), run: denied });
    assert.equal(bad.code, 1);
    assert.match(bad.text.split('\n').pop(), /^failed: crontab -l exited 1: crontab: Permission denied$/);
    assert.equal(denied.calls.length, 1, 'crontab - never ran');
});

test('systemd install writes both units under home and enables the timer; uninstall removes them', () => {
    const home = tmp('fankeel-stall-home-');
    const unit = path.posix.join(home, '.config', 'systemd', 'user', 'fankeel-stall');
    const run = fakeRun();
    const r = watch('install', { platform: 'linux', systemd: true, home, repo: '/r', dir: tmp('fankeel-stall-watch-'), run });
    assert.equal(r.code, 0, r.text);
    assert.equal(r.text.split('\n').pop(), 'watch: installed (systemd)');
    assert.match(fs.readFileSync(unit + '.timer', 'utf8'), /^OnUnitActiveSec=10min$/m);
    assert.match(fs.readFileSync(unit + '.service', 'utf8'), /^ExecStart=".*" snap --repo "\/r"$/m);
    assert.deepEqual(run.calls.map((c) => [c.cmd, ...c.args]), [
        ['systemctl', '--user', 'daemon-reload'],
        ['systemctl', '--user', 'enable', '--now', 'fankeel-stall.timer'],
    ]);

    const off = fakeRun();
    const u = watch('uninstall', { platform: 'linux', systemd: true, home, dir: tmp('fankeel-stall-watch-'), run: off });
    assert.equal(u.code, 0, u.text);
    assert.equal(fs.existsSync(unit + '.service'), false);
    assert.equal(fs.existsSync(unit + '.timer'), false);
    assert.deepEqual(off.calls.map((c) => [c.cmd, ...c.args]), [
        ['systemctl', '--user', 'disable', '--now', 'fankeel-stall.timer'],
        ['systemctl', '--user', 'daemon-reload'],
    ]);
});

test('launchd install writes the plist under home, boots out then bootstraps', () => {
    const home = tmp('fankeel-stall-home-');
    const plist = path.posix.join(home, 'Library', 'LaunchAgents', 'dev.fankeel.stall.plist');
    const run = fakeRun({ 'launchctl bootout gui/501/dev.fankeel.stall': { status: 5 } });
    const r = watch('install', { platform: 'darwin', home, uid: 501, repo: '/r', dir: tmp('fankeel-stall-watch-'), run });
    assert.equal(r.code, 0, r.text);
    assert.match(fs.readFileSync(plist, 'utf8'), /<integer>600<\/integer>/);
    assert.deepEqual(run.calls.map((c) => [c.cmd, ...c.args]), [
        ['launchctl', 'bootout', 'gui/501/dev.fankeel.stall'],
        ['launchctl', 'bootstrap', 'gui/501', plist],
    ]);
});

test('status names the linux and macOS schedulers', () => {
    const dir = tmp('fankeel-stall-watch-');
    const cron = fakeRun({ 'crontab -l': { stdout: '*/10 * * * * x # fankeel-stall\n' } });
    assert.equal(watch('status', { platform: 'linux', systemd: false, dir, run: cron, now: NOW }).text.split('\n')[0], 'watch: installed (crontab)');
    const noCron = fakeRun({ 'crontab -l': { stdout: '0 * * * * other\n' } });
    assert.equal(watch('status', { platform: 'linux', systemd: false, dir, run: noCron, now: NOW }).text.split('\n')[0], 'watch: not installed');
    const sd = fakeRun();
    assert.equal(watch('status', { platform: 'linux', systemd: true, dir, run: sd, now: NOW }).text.split('\n')[0], 'watch: installed (systemd)');
    assert.deepEqual([sd.calls[0].cmd, ...sd.calls[0].args], ['systemctl', '--user', 'is-enabled', 'fankeel-stall.timer']);
    const ld = fakeRun();
    assert.equal(watch('status', { platform: 'darwin', uid: 501, dir, run: ld, now: NOW }).text.split('\n')[0], 'watch: installed (launchd)');
    assert.deepEqual([ld.calls[0].cmd, ...ld.calls[0].args], ['launchctl', 'print', 'gui/501/dev.fankeel.stall']);
});

test('another machine\'s platform without --dry-run or a runner is refused', () => {
    const other = process.platform === 'darwin' ? 'linux' : 'darwin';
    const r = watch('install', { platform: other, home: tmp('fankeel-stall-home-'), uid: 501, systemd: true, dir: tmp('fankeel-stall-watch-') });
    assert.equal(r.code, 2);
    assert.match(r.text, /add --dry-run$/);
});

const DELETE = 'schtasks /Delete /F /TN fankeel-stall';
const QUERY = 'schtasks /Query /TN fankeel-stall';

test('uninstall on win32 that schtasks denies fails and keeps the wrapper', onWindows, () => {
    const dir = tmp('fankeel-stall-watch-');
    fs.writeFileSync(path.join(dir, 'watch.cmd'), '@echo off\r\n');
    const run = fakeRun({ [DELETE]: { status: 1, stderr: 'ERROR: Access is denied.\n' } });
    const r = watch('uninstall', { platform: 'win32', dir, run });
    assert.equal(r.code, 1);
    assert.match(r.text.split('\n').pop(), /^failed: schtasks \/Delete .* exited 1: ERROR: Access is denied\.$/);
    assert.equal(fs.existsSync(path.join(dir, 'watch.cmd')), true);
});

test('uninstall on win32 when the task is gone ("cannot find the file") still removes the wrapper', onWindows, () => {
    const dir = tmp('fankeel-stall-watch-');
    fs.writeFileSync(path.join(dir, 'watch.cmd'), '@echo off\r\n');
    const run = () => ({ status: 1, stdout: '', stderr: 'ERROR: The system cannot find the file specified.\n' });
    const r = watch('uninstall', { platform: 'win32', dir, run });
    assert.equal(r.code, 0, r.text);
    assert.equal(fs.existsSync(path.join(dir, 'watch.cmd')), false);
});

// stderr is localized (on a Chinese Windows: 錯誤: 系統找不到指定的檔案。), so a
// failed /Delete is judged by asking /Query whether the task is still there.
test('uninstall on win32: a denied /Delete while /Query still finds the task fails before the wrapper', () => {
    const run = fakeRun({ [DELETE]: { status: 1, stderr: 'ERROR: Access is denied.\n' } });
    const r = watch('uninstall', { platform: 'win32', dir: tmp('fankeel-stall-watch-'), run });
    assert.equal(r.code, 1);
    assert.deepEqual(r.text.split('\n'), [
        'run: ' + DELETE,
        'failed: ' + DELETE + ' exited 1: ERROR: Access is denied.',
    ]);
    assert.deepEqual(run.calls.map((c) => [c.cmd, ...c.args].join(' ')), [DELETE, QUERY]);
    const dry = watch('uninstall', { dryRun: true, platform: 'win32', dir: tmp('fankeel-stall-watch-'), run: never });
    assert.equal(dry.text.split('\n')[0], 'run: ' + DELETE);
});

test('uninstall on win32: a /Delete failing in Chinese while /Query finds no task succeeds', () => {
    const gone = { status: 1, stderr: '錯誤: 系統找不到指定的檔案。\r\n' };
    const run = fakeRun({ [DELETE]: gone, [QUERY]: gone });
    const r = watch('uninstall', { platform: 'win32', dir: tmp('fankeel-stall-watch-'), run });
    assert.equal(r.code, 0, r.text);
    assert.equal(r.text.split('\n').pop(), 'watch: uninstalled (schtasks)');
    assert.deepEqual(run.calls.map((c) => [c.cmd, ...c.args].join(' ')), [DELETE, QUERY]);
});

const plistIn = (home) => path.posix.join(home, 'Library', 'LaunchAgents', 'dev.fankeel.stall.plist');

test('launchd uninstall boots out the label and removes the plist', () => {
    const home = tmp('fankeel-stall-home-');
    fs.mkdirSync(path.dirname(plistIn(home)), { recursive: true });
    fs.writeFileSync(plistIn(home), '<plist/>\n');
    const run = fakeRun();
    const r = watch('uninstall', { platform: 'darwin', home, uid: 501, dir: tmp('fankeel-stall-watch-'), run });
    assert.equal(r.code, 0, r.text);
    assert.deepEqual(r.text.split('\n'), [
        'run: launchctl bootout gui/501/dev.fankeel.stall',
        'remove: ' + plistIn(home),
        'watch: uninstalled (launchd)',
    ]);
    assert.deepEqual(run.calls.map((c) => [c.cmd, ...c.args]), [['launchctl', 'bootout', 'gui/501/dev.fankeel.stall']]);
    assert.equal(fs.existsSync(plistIn(home)), false);
});

test('launchd uninstall of a label not loaded still removes the plist; any other bootout failure keeps it', () => {
    const home = tmp('fankeel-stall-home-');
    fs.mkdirSync(path.dirname(plistIn(home)), { recursive: true });
    fs.writeFileSync(plistIn(home), '<plist/>\n');
    const denied = fakeRun({ 'launchctl bootout gui/501/dev.fankeel.stall': { status: 1, stderr: 'Boot-out failed: 1: Operation not permitted\n' } });
    const bad = watch('uninstall', { platform: 'darwin', home, uid: 501, dir: tmp('fankeel-stall-watch-'), run: denied });
    assert.equal(bad.code, 1);
    assert.match(bad.text.split('\n').pop(), /^failed: launchctl bootout .* exited 1: Boot-out failed: 1: Operation not permitted$/);
    assert.equal(fs.existsSync(plistIn(home)), true);

    const gone = fakeRun({ 'launchctl bootout gui/501/dev.fankeel.stall': { status: 3, stderr: 'Boot-out failed: 3: No such process\n' } });
    const ok = watch('uninstall', { platform: 'darwin', home, uid: 501, dir: tmp('fankeel-stall-watch-'), run: gone });
    assert.equal(ok.code, 0, ok.text);
    assert.equal(fs.existsSync(plistIn(home)), false);
});

test('launchd uninstall with no uid anywhere is refused', { skip: typeof process.getuid === 'function' }, () => {
    const r = watch('uninstall', { platform: 'darwin', home: '/Users/u', env: {}, dir: tmp('fankeel-stall-watch-'), run: never });
    assert.equal(r.code, 1);
    assert.match(r.text, /^error: no uid for launchctl/);
});

test('systemd uninstall with no user bus fails and keeps the units; a unit already gone still succeeds', () => {
    const home = tmp('fankeel-stall-home-');
    const unit = path.posix.join(home, '.config', 'systemd', 'user', 'fankeel-stall');
    fs.mkdirSync(path.dirname(unit), { recursive: true });
    fs.writeFileSync(unit + '.service', '[Service]\n');
    fs.writeFileSync(unit + '.timer', '[Timer]\n');
    const noBus = fakeRun({ 'systemctl --user disable --now fankeel-stall.timer': { status: 1, stderr: 'Failed to connect to bus: No medium found\n' } });
    const bad = watch('uninstall', { platform: 'linux', systemd: true, home, dir: tmp('fankeel-stall-watch-'), run: noBus });
    assert.equal(bad.code, 1);
    assert.match(bad.text.split('\n').pop(), /^failed: systemctl --user disable .* exited 1: Failed to connect to bus: No medium found$/);
    assert.equal(fs.existsSync(unit + '.service'), true);
    assert.equal(fs.existsSync(unit + '.timer'), true);

    const gone = fakeRun({ 'systemctl --user disable --now fankeel-stall.timer': { status: 1, stderr: 'Failed to disable unit: Unit file fankeel-stall.timer does not exist.\n' } });
    const ok = watch('uninstall', { platform: 'linux', systemd: true, home, dir: tmp('fankeel-stall-watch-'), run: gone });
    assert.equal(ok.code, 0, ok.text);
    assert.equal(fs.existsSync(unit + '.service'), false);
});

test('the crontab line escapes % for cron and $ ` \\ " for sh inside the quoted repo path', () => {
    const repo = '/w/50%$HOME`id`\\x"y';
    const r = watch('install', { dryRun: true, platform: 'linux', systemd: false, home: '/home/u', repo, dir: tmp('fankeel-stall-watch-'), run: never });
    assert.ok(r.text.includes('snap --repo "/w/50\\%\\$HOME\\`id\\`\\\\x\\"y" # fankeel-stall'), r.text);
});

test('crontab uninstall with no crontab at all writes nothing', () => {
    const run = fakeRun({ 'crontab -l': { status: 1, stderr: 'no crontab for u\n' } });
    const r = watch('uninstall', { platform: 'linux', systemd: false, home: tmp('fankeel-stall-home-'), dir: tmp('fankeel-stall-watch-'), run });
    assert.equal(r.code, 0, r.text);
    assert.deepEqual(run.calls.map((c) => [c.cmd, ...c.args]), [['crontab', '-l']]);
});
