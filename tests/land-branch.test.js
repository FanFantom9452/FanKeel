'use strict';

// docs/90-agent/plans/2026-11-16-branch-gap-design.md §3 fifth bullet (land.js
// merge --branch) and §5 second bullet (land.js clean sweeps the project repo,
// TODO land-18).

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const CFG = tmp('fankeel-land-branch-cfg-');
process.env.CLAUDE_CONFIG_DIR = CFG;
const land = require('../scripts/land.js');
const registry = require('../lib/registry.js');

const A = 'aaaaaaaa-1111-2222-3333-444444444444';

function git(dir, ...args) {
    return execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
}

// A repository on `branch` with one commit; `.fankeel/` (the registry) and agent worktrees ignored.
function repo(dir, branch) {
    fs.mkdirSync(dir, { recursive: true });
    git(dir, 'init', '-q', '-b', branch);
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    git(dir, 'config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(dir, '.gitignore'), '.fankeel/\n.claude/worktrees/\n');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'one\ntwo\nthree\n');
    git(dir, 'add', '-A');
    git(dir, 'commit', '-qm', 'base');
    return dir;
}

function session(root, extra) {
    registry.writeSession(root, A, Object.assign({ task: 'ship it', stage: 'land', active: true, claims: [],
        class: 'bounded', started: '2026-11-16T10:00:00.000Z', updated: new Date().toISOString() }, extra));
}

function commit(dir, file, text, msg) {
    fs.writeFileSync(path.join(dir, file), text);
    git(dir, 'add', '-A');
    git(dir, 'commit', '-qm', msg);
}

const mergeBranch = (root, b) => land.main(['merge', '--branch', b, '--session', A, '--root', root]);
const merges = (dir) => git(dir, 'log', '--merges', '--format=%H', 'main').split('\n').filter(Boolean).length;
const on = (dir) => git(dir, 'rev-parse', '--abbrev-ref', 'HEAD');

test('merge --branch joins feat/x into main with --no-ff, the task name and three trailers @slow', () => {
    const dir = repo(tmp('fankeel-land-branch-'), 'main');
    session(dir);
    git(dir, 'switch', '-q', '-c', 'feat/x');
    commit(dir, 'b.txt', 'feature\n', 'feat: on the branch');
    const base = git(dir, 'rev-parse', 'main');
    assert.equal(merges(dir), 0);
    const res = mergeBranch(dir, 'feat/x');
    assert.equal(res.code, 0, res.text);
    assert.equal(res.text, base + '..' + git(dir, 'rev-parse', 'HEAD'));
    assert.equal(on(dir), 'main');
    assert.equal(merges(dir), 1);
    assert.equal(git(dir, 'log', '-1', '--format=%s'), 'merge: ship it');
    const trailers = execFileSync('git', ['interpret-trailers', '--parse'],
        { cwd: dir, encoding: 'utf8', input: git(dir, 'log', '-1', '--format=%B') + '\n' }).trim();
    assert.equal(trailers, 'Fankeel-Task: task-20261116T100000\nFankeel-Session: ' + A + '\nFankeel-Class: bounded');
});

test('merge --branch refuses a dirty tree, counting the files, and merges nothing @slow', () => {
    const dir = repo(tmp('fankeel-land-branch-'), 'main');
    session(dir);
    git(dir, 'switch', '-q', '-c', 'feat/x');
    commit(dir, 'b.txt', 'feature\n', 'feat: on the branch');
    fs.writeFileSync(path.join(dir, 'loose.txt'), 'x\n');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'changed\n');
    const before = git(dir, 'rev-parse', 'main');
    const res = mergeBranch(dir, 'feat/x');
    assert.deepEqual(res, { text: 'land.js: uncommitted in ' + path.resolve(dir) + ': 2 files — nothing merged', code: 1 });
    assert.equal(on(dir), 'feat/x');
    assert.equal(git(dir, 'rev-parse', 'main'), before);
});

test('a conflict is aborted and the checkout goes back to the branch @slow', () => {
    const dir = repo(tmp('fankeel-land-branch-'), 'main');
    session(dir);
    git(dir, 'switch', '-q', '-c', 'feat/x');
    commit(dir, 'a.txt', 'one\ntwo\nbranch\n', 'feat: line 3 on the branch');
    git(dir, 'switch', '-q', 'main');
    commit(dir, 'a.txt', 'one\ntwo\nmain\n', 'feat: line 3 on main');
    git(dir, 'switch', '-q', 'feat/x');
    const before = git(dir, 'rev-parse', 'main');
    const res = mergeBranch(dir, 'feat/x');
    assert.deepEqual(res, { text: 'conflict a.txt\nland.js: merge aborted, back on feat/x', code: 1 });
    assert.equal(on(dir), 'feat/x');
    assert.equal(git(dir, 'rev-parse', 'main'), before);
    assert.equal(fs.existsSync(path.join(dir, '.git', 'MERGE_HEAD')), false);
});

test('a conflict whose way back is refused does not claim to be back on the branch @slow', () => {
    const dir = repo(tmp('fankeel-land-branch-'), 'main');
    session(dir);
    git(dir, 'switch', '-q', '-c', 'feat/x');
    commit(dir, 'a.txt', 'one\ntwo\nbranch\n', 'feat: line 3 on the branch');
    git(dir, 'switch', '-q', 'main');
    commit(dir, 'a.txt', 'one\ntwo\nmain\n', 'feat: line 3 on main');
    git(dir, 'switch', '-q', '-c', 'other');
    // feat/x is checked out in a second worktree, so `switch feat/x` here is refused.
    git(dir, 'worktree', 'add', '-q', path.join(dir, '.claude', 'worktrees', 'x'), 'feat/x');
    const res = mergeBranch(dir, 'feat/x');
    assert.equal(res.code, 1);
    assert.match(res.text, /^conflict a\.txt\n/);
    assert.doesNotMatch(res.text, /merge aborted, back on/);
    assert.match(res.text, /not back on feat\/x/);
});

test('merge --branch refuses the base branch itself, a repo with no base, and a branch that does not exist @slow', () => {
    const dir = repo(tmp('fankeel-land-branch-'), 'main');
    session(dir);
    assert.deepEqual(mergeBranch(dir, 'main'), { text: 'land.js: main is the base branch — nothing to merge', code: 1 });
    assert.deepEqual(mergeBranch(dir, 'feat/none'), { text: 'land.js: no branch feat/none in ' + path.resolve(dir), code: 1 });
    const trunk = repo(tmp('fankeel-land-branch-'), 'trunk');
    session(trunk);
    assert.deepEqual(mergeBranch(trunk, 'trunk'), { text: 'land.js: no base branch in ' + path.resolve(trunk), code: 1 });
    assert.equal(land.main(['merge', '--branch', '--session', A, '--root', dir]).code, 2);
});

// Every file and directory in `dir` dated `ms` ago, so residue's two-hour quiet rule passes.
function backdate(dir, ms) {
    const t = (Date.now() - ms) / 1000;
    const walk = (d) => {
        for (const e of fs.readdirSync(d, { withFileTypes: true })) {
            const f = path.join(d, e.name);
            if (e.isDirectory()) walk(f);
            fs.utimesSync(f, t, t);
        }
    };
    walk(dir);
    fs.utimesSync(dir, t, t);
}

test('clean sweeps a spent agent branch and worktree in the project repo under a non-git registry root @slow', () => {
    const root = tmp('fankeel-land-branch-reg-');
    const proj = repo(path.join(root, 'proj'), 'main');
    session(root, { project: 'proj' });
    const where = path.join(proj, '.claude', 'worktrees', 'agent-spent');
    git(proj, 'worktree', 'add', '-q', '-b', 'worktree-agent-spent', where);
    commit(where, 's.txt', 's\n', 'feat: spent');
    git(proj, 'cherry-pick', git(where, 'rev-parse', 'HEAD'));
    backdate(where, 3 * 3600e3);
    const res = land.main(['clean', '--session', A, '--root', root]);
    assert.equal(res.code, 0, res.text);
    assert.match(res.text, /^no worktree — nothing to clean\n/);
    assert.ok(res.text.includes('swept 1 spent agent branch(es): worktree-agent-spent'), res.text);
    assert.doesNotMatch(res.text, /git branch --list failed/);
    assert.equal(git(proj, 'branch', '--list', 'worktree-agent-spent'), '');
    assert.equal(fs.existsSync(where), false);
});
