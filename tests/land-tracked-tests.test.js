'use strict';

// R17 goal 1 (suite-12; docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §4;
// docs/90-agent/records/2026-11-28-land-test-gaps.md class C): land.js release ran
// `tests/*.test.js` in the shared main checkout, so a neighbour's untracked test
// files turned task-20261126T170645's land 220 red. Release now runs in a clean
// detached checkout of the merged main, where only what git lists exists, and
// residue.js names every test file git does not list as a defect.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const CFG = tmp('fankeel-land-tracked-cfg-');
process.env.CLAUDE_CONFIG_DIR = CFG;
const land = require('../scripts/land.js');
const landlog = require('../lib/landlog.js');
const registry = require('../lib/registry.js');
const { scan, report, defects } = require('../scripts/residue.js');

const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';
const git = (dir, ...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
const OK = "'use strict';\nrequire('node:test')('tracked and green', () => {});\n";
const STRAY = "'use strict';\nrequire('node:test')('stray', () => { throw new Error('not in git'); });\n";

// A repository with one tracked, green test under package.json's glob, a worktree
// task started in it, one commit in the worktree, and the merge done.
function merged() {
    const dir = tmp('fankeel-land-tracked-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    git(dir, 'config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'one\n');
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', scripts: { test: 'node --test "tests/*.test.js"' } }) + '\n');
    fs.mkdirSync(path.join(dir, 'tests'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'tests', 'ok.test.js'), OK);
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'sessions/\nworktrees/\nstation.bat\nstation.sh\nbuild/\n');
    fs.writeFileSync(path.join(dir, '.fankeel', 'profile.json'), JSON.stringify({ worktree: 'true' }) + '\n');
    git(dir, 'add', '-A');
    git(dir, 'commit', '-qm', 'base');
    execFileSync(process.execPath, [TASK, 'start', '--session', A, '--task', 'ship it', '--class', 'bounded', '--root', dir, '--claude-dir', CFG],
        { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: CFG }) });
    const wt = path.join(dir, '.fankeel', 'worktrees', 'aaaaaaaa');
    fs.writeFileSync(path.join(wt, 'a.txt'), 'ONE\n');
    git(wt, 'commit', '-qam', 'feat: in the worktree');
    const m = land.main(['merge', '--session', A, '--root', dir]);
    assert.equal(m.code, 0, m.text);
    // A neighbour's test file, never committed, in the shared folder.
    fs.writeFileSync(path.join(dir, 'tests', 'stray.test.js'), STRAY);
    return dir;
}

const release = (dir) => land.main(['release', '--session', A, '--root', dir]);
const testRow = (dir) => landlog.state(landlog.fileFor(dir, registry.readSession(dir, A))).test;

test('release runs only what git lists: an untracked red test in the main checkout does not run @slow', () => {
    const dir = merged();
    const head = git(dir, 'rev-parse', 'HEAD');
    const res = release(dir);
    assert.equal(res.code, 0, res.text);
    assert.match(res.text, new RegExp('^land\\.js: released land\\.lock — suite green at ' + head.slice(0, 8) + ' in \\S.* \\(tracked files only\\)$'));
    const row = testRow(dir);
    assert.equal(row.data.ok, true);
    assert.equal(row.data.pass, 1);
    assert.equal(row.data.fail, 0);
    assert.equal(row.data.sha, head);
    assert.equal(row.data.clean, true);
    // The land-log still names the main checkout: awayProof compares it.
    assert.equal(fs.realpathSync(row.data.tree), fs.realpathSync(dir));
    // Nothing in the shared folder was touched, and the clean checkout is gone.
    assert.equal(fs.readFileSync(path.join(dir, 'tests', 'stray.test.js'), 'utf8'), STRAY);
    assert.equal(git(dir, 'worktree', 'list', '--porcelain').split('\n').filter((l) => l.startsWith('worktree ')).length, 2);
});

test('suite.json clean: false keeps release in the shared folder, where the untracked red test runs @slow', () => {
    const dir = merged();
    fs.writeFileSync(path.join(dir, '.fankeel', 'suite.json'), JSON.stringify({ clean: false }) + '\n');
    const res = release(dir);
    assert.equal(res.code, 1, res.text);
    assert.match(res.text, / \(shared folder: suite\.json clean: false\) — land\.lock kept; fix it on main, or task\.js stuck$/);
    const row = testRow(dir);
    assert.equal(row.data.ok, false);
    assert.equal(row.data.fail, 1);
    assert.equal(row.data.clean, false);
    assert.equal(landlog.readLock(dir).session, A);
});

test('residue lists every test file git does not list as a defect; ignored ones and other files are not on that list @slow', () => {
    const dir = tmp('fankeel-residue-tests-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    fs.mkdirSync(path.join(dir, 'tests'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'tests', 'ok.test.js'), OK);
    fs.writeFileSync(path.join(dir, '.gitignore'), 'tests/ignored.test.js\n');
    git(dir, 'add', '-A');
    git(dir, 'commit', '-qm', 'base');
    assert.deepEqual(scan(dir).untrackedTests, []);

    fs.writeFileSync(path.join(dir, 'tests', 'stray.test.js'), STRAY);
    fs.mkdirSync(path.join(dir, 'ui', 'src'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'ui', 'src', 'Shell.test.tsx'), 'export {};\n');
    fs.writeFileSync(path.join(dir, 'tests', 'ignored.test.js'), STRAY);
    fs.writeFileSync(path.join(dir, 'notes.txt'), 'x\n');
    const result = scan(dir);
    assert.deepEqual(result.untrackedTests, ['tests/stray.test.js', 'ui/src/Shell.test.tsx']);
    assert.equal(defects(result), result.undecided.length + 2);
    const text = report(result);
    assert.match(text, /\n2 test files are not in git — a run in this folder picks them up; land runs only what git lists:\n {2}tests\/stray\.test\.js\n {2}ui\/src\/Shell\.test\.tsx\n/);
});
