'use strict';

// commit-9: on 2026-11-17 commit.js printed 576fac653..bd169f37b, the commit
// was on HEAD and the tree clean, and the exit was 2. tests/commit.test.js
// calls main() and never sees the process's exit; this runs the script as the
// controller does, a child process, and reads its status.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'commit.js');

function git(dir, ...args) {
    return execFileSync('git', args, { cwd: dir, encoding: 'utf8', windowsHide: true }).trim();
}

// One commit holding a.txt and b.txt, both then modified and neither staged.
function repo() {
    const dir = tmp('fankeel-commit-exit-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    git(dir, 'config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'a1\n');
    fs.writeFileSync(path.join(dir, 'b.txt'), 'b1\n');
    git(dir, 'add', '.');
    git(dir, 'commit', '-qm', 'base');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'a2\n');
    fs.writeFileSync(path.join(dir, 'b.txt'), 'b2\n');
    return dir;
}

// Named as the 2026-11-17 file was, outside the repository as a stage agent's is.
function commitFile(body) {
    const file = path.join(tmp('fankeel-commit-exit-req-'), 'build-g7-commit.md');
    fs.writeFileSync(file, body);
    return file;
}

function cli(cwd, args) {
    return spawnSync(process.execPath, [SCRIPT].concat(args), {
        cwd,
        encoding: 'utf8',
        windowsHide: true,
        env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-') }),
    });
}

test('a commit that lands exits 0 and prints only its range @slow', () => {
    const dir = repo();
    const before = git(dir, 'rev-parse', 'HEAD');
    const file = commitFile('a.txt\n\nfeat: change a\n');
    const r = cli(dir, [file]);
    assert.equal(r.status, 0, 'stdout: ' + r.stdout + '\nstderr: ' + r.stderr);
    assert.equal(r.stdout.trim(), before + '..' + git(dir, 'rev-parse', 'HEAD'));
    assert.equal(r.stderr, '');
    assert.ok(fs.existsSync(file.replace(/\.md$/, '.done.md')), 'the commit file was not renamed');
});

test('a batch of two blocks that both land exits 0 @slow', () => {
    const dir = repo();
    const r = cli(dir, [commitFile('a.txt\n\nfeat: change a\n---\nb.txt\n\nfix: change b\n')]);
    assert.equal(r.status, 0, 'stdout: ' + r.stdout + '\nstderr: ' + r.stderr);
    assert.equal(r.stdout.trim().split(/\r?\n/).length, 2);
});

test('a second run on the renamed file exits 1, and no file at all exits 2', () => {
    const dir = tmp('fankeel-commit-exit-none-');
    const gone = cli(dir, [path.join(dir, 'build-g7-commit.md')]);
    assert.equal(gone.status, 1);
    assert.match(gone.stdout, /^commit\.js: cannot read /);
    const usage = cli(dir, []);
    assert.equal(usage.status, 2);
    assert.match(usage.stdout, /^commit\.js: usage: /);
});
