'use strict';

// docs/90-agent/judgements/2026-11-16-handover-profile-priority.md §3: the land
// lock covers the land up to a green suite on the merged main. `land.js release`
// runs it in the main checkout, logs a land-log `test` line, and only a green run
// drops the lock. tests/suite-tree-main.test.js says why it is not suite.json.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const CFG = tmp('fankeel-land-release-cfg-');
process.env.CLAUDE_CONFIG_DIR = CFG;
const land = require('../scripts/land.js');
const landlog = require('../lib/landlog.js');
const registry = require('../lib/registry.js');
const version = require('../scripts/version.js');
const { unbumped } = require('../lib/release.js');

// land-22: f7d0c191f's `chore: release 0.253.0` went unseen, so the suite
// counted from 0.252.1 and refused the 0.254.0 land.
test('a commit titled chore: release 0.9.0 is the release to changes() and to unbumped() @slow', () => {
    const dir = tmp('fankeel-release-title-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    git(dir, 'config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', version: '0.9.0' }) + '\n');
    git(dir, 'add', '-A');
    git(dir, 'commit', '-qm', 'feat: base');
    fs.writeFileSync(path.join(dir, 'a.js'), "'use strict';\n");
    git(dir, 'add', '-A');
    git(dir, 'commit', '-qm', 'chore: release 0.9.0');
    const found = version.changes(dir);
    assert.equal(found.since.subject, 'chore: release 0.9.0');
    assert.deepEqual(found.commits, []);
    assert.equal(version.changes(dir, '0.9.0').since.subject, 'chore: release 0.9.0');
    assert.equal(unbumped(dir), null);
    fs.writeFileSync(path.join(dir, 'b.js'), "'use strict';\n");
    git(dir, 'add', '-A');
    git(dir, 'commit', '-qm', 'feat: more');
    assert.match(unbumped(dir), /^b\.js changed since the release commit "chore: release 0\.9\.0" and package\.json still says 0\.9\.0/);
    assert.equal(version.changes(dir).since.subject, 'chore: release 0.9.0');
});

test('chore: release-x 0.9.0 and chore: releases 0.9.0 are not release commits to changes() or unbumped() @slow', () => {
    const dir = tmp('fankeel-release-nearmiss-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    git(dir, 'config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', version: '0.8.0' }) + '\n');
    git(dir, 'add', '-A');
    git(dir, 'commit', '-qm', 'chore: 0.8.0');
    for (const [i, subject] of ['chore: release-x 0.9.0', 'chore: releases 0.9.0'].entries()) {
        fs.writeFileSync(path.join(dir, 'f' + i + '.js'), "'use strict';\n");
        git(dir, 'add', '-A');
        git(dir, 'commit', '-qm', subject);
    }
    assert.equal(version.changes(dir).since.subject, 'chore: 0.8.0');
    assert.equal(version.changes(dir, '0.9.0').unknown, '0.9.0');
    assert.match(unbumped(dir), /^f0\.js and 1 more changed since the release commit "chore: 0\.8\.0" and package\.json still says 0\.8\.0/);
});

const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';
const B = 'bbbbbbbb-1111-2222-3333-444444444444';
const git = (dir, ...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();

// A repository whose profile opens a worktree, a bounded task started in it, one commit in the worktree.
function started() {
    const dir = tmp('fankeel-land-release-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    git(dir, 'config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'one\ntwo\nthree\n');
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'sessions/\nworktrees/\nstation.bat\nstation.sh\nbuild/\n');
    fs.writeFileSync(path.join(dir, '.fankeel', 'profile.json'), JSON.stringify({ worktree: 'true' }) + '\n');
    git(dir, 'add', '-A');
    git(dir, 'commit', '-qm', 'base');
    execFileSync(process.execPath, [TASK, 'start', '--session', A, '--task', 'ship it', '--class', 'bounded', '--root', dir, '--claude-dir', CFG],
        { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: CFG }) });
    const wt = path.join(dir, '.fankeel', 'worktrees', 'aaaaaaaa');
    fs.writeFileSync(path.join(wt, 'a.txt'), 'one\ntwo\nTHREE\n');
    git(wt, 'commit', '-qam', 'feat: in the worktree');
    return { dir, wt };
}

const merge = (dir) => land.main(['merge', '--session', A, '--root', dir]);
const release = (dir, cmd) => land.main(['release', '--session', A, '--root', dir].concat(cmd === undefined ? [] : ['--command', cmd]));
const logOf = (dir) => landlog.fileFor(dir, registry.readSession(dir, A));
const testRows = (dir) => landlog.entries(logOf(dir)).filter((r) => r.step === 'test');

test('release with no merge done in the land-log refuses and logs nothing @slow', () => {
    const { dir } = started();
    assert.deepEqual(release(dir, 'node -e 0'), { text: 'land.js: no merge done in the land-log — nothing to release', code: 1 });
    assert.deepEqual(testRows(dir), []);
});

test('a green run on the merged main logs a test line at its sha and tree, and drops the land lock @slow', () => {
    const { dir } = started();
    assert.equal(merge(dir).code, 0);
    assert.equal(landlog.readLock(dir).session, A);
    const head = git(dir, 'rev-parse', 'HEAD');
    const res = release(dir, 'node -e 0');
    assert.equal(res.code, 0, res.text);
    assert.match(res.text, new RegExp('^land\\.js: released land\\.lock — suite green at ' + head.slice(0, 8) + ' in \\S.*$'));
    assert.equal(landlog.readLock(dir), null);
    const rows = testRows(dir);
    assert.equal(rows.length, 1);
    assert.equal(rows[0].phase, 'done');
    assert.equal(rows[0].data.sha, head);
    assert.equal(rows[0].data.ok, true);
    assert.ok(path.isAbsolute(rows[0].data.tree), rows[0].data.tree);
    assert.equal(fs.realpathSync(rows[0].data.tree), fs.realpathSync(dir));
});

test('a red run keeps the lock and logs ok false; the later green run is the one state() reports @slow', () => {
    const { dir } = started();
    assert.equal(merge(dir).code, 0);
    const head = git(dir, 'rev-parse', 'HEAD');
    const red = release(dir, 'node -e "process.exit(1)"');
    assert.equal(red.code, 1);
    assert.match(red.text, new RegExp('^land\\.js: suite red at ' + head.slice(0, 8) + ' in \\S.* — land\\.lock kept; fix it on main, or task\\.js stuck$'));
    assert.equal(landlog.readLock(dir).session, A);
    assert.equal(testRows(dir)[0].data.ok, false);
    assert.equal(landlog.state(logOf(dir)).test.data.ok, false);
    assert.equal(release(dir, 'node -e 0').code, 0);
    assert.equal(landlog.state(logOf(dir)).test.data.ok, true);
    assert.equal(landlog.readLock(dir), null);
});

test('with no --command release runs package.json\'s test, and with none to run it refuses and keeps the lock @slow', () => {
    const { dir } = started();
    assert.equal(merge(dir).code, 0);
    const none = release(dir);
    assert.equal(none.code, 1);
    assert.match(none.text, /^land\.js: no test command in \S.* — pass --command "<cmd>" — land\.lock kept$/);
    assert.equal(landlog.readLock(dir).session, A);
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', scripts: { test: 'node -e 0' } }));
    const res = release(dir);
    assert.equal(res.code, 0, res.text);
    assert.equal(landlog.readLock(dir), null);
});

test('release is a verb of its own: no --session, or a bare --command, prints usage naming it', () => {
    const bare = land.main(['release']);
    assert.equal(bare.code, 2);
    assert.match(bare.text, /\|release \[--command "<cmd>"\]\|/);
    assert.equal(land.main(['release', '--session', A, '--command']).code, 2);
});

// profile-priority §5 test 5: the bump does not let a neighbour in; only A's green release does.
test('after A merges and bumps, B\'s merge is still refused with the wait line; after A\'s green release B\'s merge goes in @slow', () => {
    const { dir } = started();
    fs.writeFileSync(path.join(dir, 'package.json'), '{\n  "name": "x",\n  "version": "0.1.0"\n}\n');
    fs.mkdirSync(path.join(dir, '.claude-plugin'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.claude-plugin', 'plugin.json'), '{\n  "name": "x",\n  "version": "0.1.0"\n}\n');
    git(dir, 'add', '-A');
    git(dir, 'commit', '-qm', 'chore: manifests');
    // The task directory is named to the second of `started`: B started in A's second would share A's land-log.
    const second = registry.readSession(dir, A).started.slice(0, 19);
    while (new Date().toISOString().slice(0, 19) === second) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50);
    execFileSync(process.execPath, [TASK, 'start', '--session', B, '--task', 'other work', '--class', 'bounded', '--root', dir, '--claude-dir', CFG],
        { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: CFG }) });
    const wtB = path.join(dir, '.fankeel', 'worktrees', 'bbbbbbbb');
    fs.writeFileSync(path.join(wtB, 'b.txt'), 'b\n');
    git(wtB, 'add', 'b.txt');
    git(wtB, 'commit', '-qm', 'feat: in the second worktree');
    const mergeB = () => land.main(['merge', '--session', B, '--root', dir]);

    assert.equal(merge(dir).code, 0);
    const bumped = version.main(['0.2.0', '--session', A], dir);
    assert.equal(bumped.code, 0, bumped.text);
    git(dir, 'commit', '-qam', 'chore: 0.2.0');
    assert.equal(landlog.readLock(dir).session, A);
    const before = git(dir, 'rev-parse', 'HEAD');
    const refused = mergeB();
    assert.equal(refused.code, 1, refused.text);
    assert.match(refused.text, /^land\.js: aaaaaaaa \(ship it, [^)]*\) holds \.fankeel\/land\.lock — wait: node \S+\/wait\.js --for aaaaaaaa --session bbbbbbbb-1111-2222-3333-444444444444, then run the same land\.js merge again$/);
    assert.equal(git(dir, 'rev-parse', 'HEAD'), before);

    assert.equal(release(dir, 'node -e 0').code, 0);
    assert.equal(landlog.readLock(dir), null);
    const passed = mergeB();
    assert.equal(passed.code, 0, passed.text);
    assert.equal(landlog.readLock(dir).session, B);
    // --is-ancestor exits non-zero (execFileSync throws) unless B's branch is in main.
    git(dir, 'merge-base', '--is-ancestor', 'fk/bbbbbbbb', 'HEAD');
});
