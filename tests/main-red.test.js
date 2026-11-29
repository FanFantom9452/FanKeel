'use strict';
// suite-12 goals 2-4 (docs/90-agent/records/2026-11-28-land-test-gaps.md, design
// 2026-11-29-handoff-sweep R17): the station counts main's reds from the newest
// whole-suite base run a task recorded; verify runs the @slow tests a change
// reaches and files a TODO for a red main already had; audit samples mutation.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { mainRed, mainRedLine } = require('../lib/mainred.js');

const ROOT = path.resolve(__dirname, '..');
const SCRIPT = path.join(ROOT, 'scripts', 'station.js');
const A = 'a'.repeat(40);
const B = 'b'.repeat(40);
const C = 'c'.repeat(40);

function base(root, task, baseline) {
    const dir = path.join(root, '.fankeel', 'build', task);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'suite.json'), JSON.stringify({ ok: true, sha: 'f'.repeat(40), baseline }, null, 2) + '\n');
}

function fourRuns(root) {
    base(root, 'task-20261101T000000', { sha: A, at: '2026-11-01T00:00:00.000Z', command: 'npm test', pass: 10, fail: 2, failed: ['x', 'y'], ok: false });
    base(root, 'task-20261102T000000', { sha: B, at: '2026-11-02T00:00:00.000Z', command: 'npm test', pass: 11, fail: 1, failed: ['y'], ok: false });
    base(root, 'task-20261103T000000', { sha: C, at: '2026-11-03T00:00:00.000Z', command: 'npm test', pass: 9, fail: 5, failed: [], ok: false, base: 'mine@' + C });
    base(root, 'task-20261104T000000', { sha: C, at: '2026-11-04T00:00:00.000Z', command: 'npm test', pass: 1, fail: 1, failed: ['z'], ok: false, files: ['tests/z.test.js'] });
}

const git = (cwd, ...args) => spawnSync('git', args, { cwd, encoding: 'utf8', windowsHide: true });

test('mainRed takes the newest whole-suite base run and passes over mine@ and file-subset runs', () => {
    const root = tmp('fankeel-main-red-');
    fourRuns(root);
    const got = mainRed(root);
    assert.equal(got.task, 'task-20261102T000000');
    assert.equal(got.sha, B);
    assert.equal(got.at, '2026-11-02T00:00:00.000Z');
    assert.equal(got.red, 1);
    assert.deepEqual(got.tests, ['y']);
});

test('mainRed is null where no task recorded a base run, and an unreadable suite.json is skipped', () => {
    const root = tmp('fankeel-main-red-none-');
    assert.equal(mainRed(root), null);
    const dir = path.join(root, '.fankeel', 'build', 'task-20261105T000000');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'suite.json'), '{ not json');
    assert.equal(mainRed(root), null);
});

test('current says whether the base sha is still HEAD of the root', () => {
    const root = tmp('fankeel-main-red-git-');
    assert.equal(git(root, 'init', '-q').status, 0);
    assert.equal(git(root, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '--allow-empty', '-m', 'one').status, 0);
    const head = git(root, 'rev-parse', 'HEAD').stdout.trim();
    base(root, 'task-20261106T000000', { sha: head, at: '2026-11-06T00:00:00.000Z', command: 'npm test', pass: 3, fail: 2, failed: ['p', 'q'], ok: false });
    assert.equal(mainRed(root).current, true);
    assert.equal(mainRedLine(root), 'main-red: 2 at ' + head.slice(0, 8) + ' (task-20261106T000000, 2026-11-06T00:00:00.000Z)');
    assert.equal(git(root, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '--allow-empty', '-m', 'two').status, 0);
    assert.equal(mainRed(root).current, false);
    assert.match(mainRedLine(root), / — main has moved since$/);
});

test('station.js main-red prints one line per --root', () => {
    const one = tmp('fankeel-main-red-cli-');
    const two = tmp('fankeel-main-red-cli-empty-');
    fourRuns(one);
    const r = spawnSync(process.execPath, [SCRIPT, 'main-red', '--root', one, '--root', two], { encoding: 'utf8', windowsHide: true });
    assert.equal(r.status, 0, r.stderr);
    const lines = r.stdout.trim().split(/\r?\n/);
    assert.equal(lines.length, 2);
    assert.match(lines[0], /^main-red: 1 at bbbbbbbb \(task-20261102T000000, 2026-11-02T00:00:00\.000Z\)/);
    assert.equal(lines[1], 'main-red: no base run recorded under ' + path.join(two, '.fankeel', 'build'));
});

test('main-red takes only --root, and station.js still refuses another bare word', () => {
    for (const extra of [['--json'], ['serve']]) {
        const bad = spawnSync(process.execPath, [SCRIPT, 'main-red', ...extra], { encoding: 'utf8', windowsHide: true });
        assert.equal(bad.status, 2, extra[0]);
        assert.match(bad.stderr, new RegExp('station main-red: unknown argument ' + extra[0]), extra[0]);
    }
    const r = spawnSync(process.execPath, [SCRIPT, 'main-reds'], { encoding: 'utf8', windowsHide: true });
    assert.equal(r.status, 2);
    assert.match(r.stderr, /station: unknown argument main-reds/);
});

const flat = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8').replace(/\s+/g, ' ');

test('verify runs the @slow tests the change reaches, station-ui changes included', () => {
    const v = flat('skills', 'fankeel-verify', 'SKILL.md');
    assert.match(v, /Then the `@slow` tests this change reaches, which `--fast` skipped/);
    assert.match(v, /`git diff --name-only <base>\.\.HEAD`/);
    assert.match(v, /`npm --prefix station-ui test`/);
    assert.match(v, /`@slow: none reached`/);
    assert.ok((v.match(/@slow/g) || []).length >= 2);
});

test('verify files a TODO naming the commit for a red main already had, and names station.js main-red', () => {
    const v = flat('skills', 'fankeel-verify', 'SKILL.md');
    assert.match(v, /A red the run marks ` — red as at base <sha8>` is main's, not this branch's/);
    assert.match(v, /`git log -1 --format=%h <base> -- <its file>`/);
    assert.match(v, /`node <plugin>\/scripts\/todo\.js new --label suite`/);
    assert.match(v, /`<test>｜main 紅`/);
    assert.match(v, /`node <plugin>\/scripts\/station\.js main-red`/);
});

test('the marker verify keys on is the one suite.js prints for a red at base', () => {
    assert.match(fs.readFileSync(path.join(ROOT, 'scripts', 'suite.js'), 'utf8'), /' — red as at base ' \+ cmp\.base\.slice\(0, 8\)/);
});

test('audit samples mutation beside test-audit.js and leaves a survivor to the user', () => {
    const a = flat('skills', 'fankeel-audit', 'SKILL.md');
    assert.match(a, /lists stale and duplicate tests, deleting none\. Then sample mutation:/);
    assert.match(a, /one `fankeel:fankeel-mutator` each \(`isolation: "worktree"`\)/);
    assert.match(a, /keep, fix or drop/);
});

test('the record has no 沒有： or 一半： left, and every goal row cites a test on disk', () => {
    const rec = fs.readFileSync(path.join(ROOT, 'docs', '90-agent', 'records', '2026-11-28-land-test-gaps.md'), 'utf8');
    assert.doesNotMatch(rec, /沒有：|一半：/);
    const head = rec.indexOf('## suite-12 的目標 1 到 4 接得住哪一類');
    const rows = rec.slice(head).split(/\r?\n/).filter((l) => /^\| [1-4]\. /.test(l));
    assert.equal(rows.length, 4);
    for (const r of rows) {
        const cells = r.split('|').slice(1, -1).map((c) => c.trim());
        assert.match(cells[3], /^有：/, cells[0]);
        const tests = [...cells[2].matchAll(/tests\/[\w./-]+\.test\.js/g)].map((m) => m[0]);
        assert.ok(tests.length, cells[0] + ': no test in 證明');
        for (const t of tests) assert.ok(fs.existsSync(path.join(ROOT, t)), t);
    }
});
