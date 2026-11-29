'use strict';

// R16 (land-24; docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §4): a path
// the task branch adds that the main checkout holds untracked used to stop
// `git merge` cold — after the whole suite had run once — and nobody was there to
// move it (docs/90-agent/judgements/2026-11-29-neighbour-task-slow.md, 142 min).
// land.js merge now moves each such file to .fankeel/build/<task>/moved-untracked/
// before the merge, names it, and merges.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const CFG = tmp('fankeel-land-clash-cfg-');
process.env.CLAUDE_CONFIG_DIR = CFG;
const land = require('../scripts/land.js');
const landlog = require('../lib/landlog.js');
const registry = require('../lib/registry.js');
const { dirFor } = require('../lib/handoff.js');

const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';
const git = (dir, ...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();

// A repository whose profile opens a worktree, and a bounded task started in it.
function started() {
    const dir = tmp('fankeel-land-clash-');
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
    return { dir, wt: path.join(dir, '.fankeel', 'worktrees', 'aaaaaaaa') };
}

const merge = (dir) => land.main(['merge', '--session', A, '--root', dir]);
const mergeRow = (dir) => landlog.state(landlog.fileFor(dir, registry.readSession(dir, A))).merge;
const movedDir = (dir) => path.join(dirFor(dir, registry.readSession(dir, A)), 'moved-untracked');

test('an untracked file the branch adds is moved to moved-untracked/, named, and the merge goes in @slow', () => {
    const { dir, wt } = started();
    fs.mkdirSync(path.join(wt, 'docs', 'todo'), { recursive: true });
    fs.writeFileSync(path.join(wt, 'docs', 'todo', 'inject-8.md'), 'branch copy\n');
    git(wt, 'add', '-A');
    git(wt, 'commit', '-qm', 'docs: inject-8 on the branch');
    fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'docs', 'todo', 'inject-8.md'), 'main copy, never committed\n');
    const base = git(dir, 'rev-parse', 'HEAD');

    const res = merge(dir);
    assert.equal(res.code, 0, res.text);
    const lines = res.text.split('\n');
    assert.equal(lines[0], base + '..' + git(dir, 'rev-parse', 'HEAD'));
    const moved = path.join(movedDir(dir), 'docs', 'todo', 'inject-8.md');
    assert.equal(lines[1], 'moved untracked docs/todo/inject-8.md -> ' + moved.replace(/\\/g, '/'));
    assert.equal(lines.length, 2);
    // Moved, not deleted and not compared: the main copy is kept byte for byte.
    assert.equal(fs.readFileSync(moved, 'utf8'), 'main copy, never committed\n');
    assert.equal(fs.readFileSync(path.join(dir, 'docs', 'todo', 'inject-8.md'), 'utf8').replace(/\r\n/g, '\n'), 'branch copy\n');
    const row = mergeRow(dir);
    assert.equal(row.phase, 'done');
    assert.deepEqual(row.data.moved, ['docs/todo/inject-8.md']);
});

test('an untracked file the branch does not add stays put, and the merge says only its range @slow', () => {
    const { dir, wt } = started();
    fs.writeFileSync(path.join(wt, 'a.txt'), 'one\ntwo\nTHREE\n');
    git(wt, 'commit', '-qam', 'feat: in the worktree');
    fs.writeFileSync(path.join(dir, 'notes.txt'), 'mine\n');
    const base = git(dir, 'rev-parse', 'HEAD');

    const res = merge(dir);
    assert.equal(res.code, 0, res.text);
    assert.equal(res.text, base + '..' + git(dir, 'rev-parse', 'HEAD'));
    assert.equal(fs.readFileSync(path.join(dir, 'notes.txt'), 'utf8'), 'mine\n');
    assert.equal(fs.existsSync(movedDir(dir)), false);
    assert.equal(mergeRow(dir).data.moved, undefined);
});
