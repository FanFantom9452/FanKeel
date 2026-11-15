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
