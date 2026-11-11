'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const reap = require('../lib/reap.js');
const { clean } = require('../scripts/tmp-clean.js');

const now = 10 * 60 * 60 * 1000;
const P = (pid, ageMin, cmd) => ({ pid, name: 'msedge.exe', started: now - ageMin * 60000, cmd });

test('select keeps only the marked and the old enough', () => {
    const procs = [
        P(1, 20, 'msedge.exe --headless=new --user-data-dir=C:\\T\\fankeel-render-AbC123 about:blank'),
        P(2, 5, 'msedge.exe --user-data-dir=C:\\T\\fankeel-render-ZZZ999'),
        P(3, 60, 'msedge.exe --profile-directory=Default'),
        P(4, 60, null),
    ];
    assert.deepEqual(reap.select(procs, { minAgeMs: 15 * 60000, now }).map((p) => p.pid), [1]);
    assert.deepEqual(reap.select(procs, { now }).map((p) => p.pid), [1, 2]);
});

test('a string marker matches the whole --user-data-dir value, not a prefix of it', () => {
    const procs = [
        P(1, 1, 'chrome --user-data-dir=C:\\out\\profiles\\admin --no-first-run'),
        P(2, 1, 'chrome --user-data-dir=C:\\out\\profiles\\admin2'),
        P(3, 1, 'chrome "--user-data-dir=C:\\out\\profiles\\ADMIN"'),
    ];
    assert.deepEqual(reap.select(procs, { marker: 'C:\\out\\profiles\\admin', now }).map((p) => p.pid), [1, 3]);
});

test('staleDirs names old render profiles no process holds', () => {
    const root = tmp('fankeel-reaproot-');
    for (const n of ['fankeel-render-aaaaaa', 'fankeel-render-bbbbbb', 'fankeel-render-cccccc', 'fankeel-other-xx']) fs.mkdirSync(path.join(root, n));
    const old = new Date(Date.now() - 3600000);
    for (const n of ['fankeel-render-aaaaaa', 'fankeel-render-bbbbbb', 'fankeel-other-xx']) fs.utimesSync(path.join(root, n), old, old);
    const procs = [{ pid: 9, name: 'msedge.exe', started: 0, cmd: 'msedge --user-data-dir=' + path.join(root, 'fankeel-render-bbbbbb') }];
    assert.deepEqual(reap.staleDirs(root, procs, 15 * 60000, Date.now()).map((d) => path.basename(d)), ['fankeel-render-aaaaaa']);
});

test('tmp-clean skips a directory a live process still names', () => {
    const root = tmp('fankeel-cleanroot-');
    fs.mkdirSync(path.join(root, 'fankeel-render-held01'));
    fs.mkdirSync(path.join(root, 'fankeel-free'));
    const out = clean(root, new Set(['fankeel-render-held01']));
    assert.equal(fs.existsSync(path.join(root, 'fankeel-render-held01')), true);
    assert.equal(fs.existsSync(path.join(root, 'fankeel-free')), false);
    assert.equal(out.held, 1);
});

test('carrying matches a path in the command line, either slash, any case, whole segment', () => {
    const procs = [
        { pid: 1, cmd: 'node C:\\Repo\\.fankeel\\worktrees\\aaaaaaaa\\tests\\fixtures\\focus-station.js --port 0' },
        { pid: 2, cmd: 'node "c:/repo/.fankeel/worktrees/aaaaaaaa"' },
        { pid: 3, cmd: 'node C:/Repo/.fankeel/worktrees/aaaaaaaab/x.js' },
        { pid: 4, cmd: 'node C:/Repo-dist/scripts/station.js serve' },
        { pid: 5, cmd: null },
    ];
    assert.deepEqual(reap.carrying(procs, ['C:/Repo/.fankeel/worktrees/aaaaaaaa']).map((p) => p.pid), [1, 2]);
    assert.deepEqual(reap.carrying(procs, ['C:\\Repo', null]).map((p) => p.pid), [1, 2, 3]);
});

test('processes lists the image names it is given', () => {
    const mine = reap.processes([process.platform === 'win32' ? 'node.exe' : 'node']);
    assert.ok(mine.some((p) => p.pid === process.pid), 'this node process is listed');
});

test('reap.js lists without killing by default', () => {
    const { spawnSync } = require('node:child_process');
    const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'reap.js')], { encoding: 'utf8', timeout: 60000 });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /^reap — \d+ browsers? carry fankeel-render- and started over 15 min ago; \d+ stale profile dirs?; nothing killed — add --kill/m);
});

test('processes calls fail with a reason when the listing cannot run', () => {
    process.env.FANKEEL_REAP_BIN = 'fankeel-no-such-binary';
    try {
        const why = [];
        assert.deepEqual(reap.processes(['node'], (w) => why.push(w)), []);
        assert.equal(why.length, 1);
        assert.match(why[0], /\S/);
    } finally {
        delete process.env.FANKEEL_REAP_BIN;
    }
});
