'use strict';

// An `into <path>` line, a blank line, then a message of two paragraphs: the
// first paragraph used to be read as the path list.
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

test('into line then a blank line is refused with exit 1 and no commit', () => {
    const dir = tmp('fankeel-commit-nopath-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    git(dir, 'config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'a1\n');
    git(dir, 'add', '.');
    git(dir, 'commit', '-qm', 'base');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'a2\n');
    const before = git(dir, 'rev-parse', 'HEAD');
    const file = path.join(tmp('fankeel-commit-nopath-f-'), 'build-g1-commit.md');
    fs.writeFileSync(file, 'into ' + dir + '\n\nfeat: change a\n\nSecond paragraph of the message.\n');
    const r = spawnSync(process.execPath, [SCRIPT, file], {
        cwd: dir,
        encoding: 'utf8',
        windowsHide: true,
        env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-') }),
    });
    assert.equal(r.status, 1, 'stdout: ' + r.stdout + '\nstderr: ' + r.stderr);
    assert.equal((r.stdout + r.stderr).trim(), 'commit.js: no paths after the into line');
    assert.equal(git(dir, 'rev-parse', 'HEAD'), before);
});
