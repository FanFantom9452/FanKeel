'use strict';
// docs/90-agent/plans/2026-11-24-worktree-gc-design.md §4: worktree.limit,
// orient's worktrees: line, land's line and kept list, and the land gate.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const profile = require('../lib/profile.js');
const residue = require('../scripts/residue.js');
const tmp = require('./tmp.js');

const ROOT = path.join(__dirname, '..');
const ORIENT = path.join(ROOT, 'scripts', 'orient.js');
const RESIDUE = path.join(ROOT, 'scripts', 'residue.js');
const HOURS3 = 3 * 3600e3;

function repo() {
    const dir = tmp('fankeel-wtlimit-');
    const git = (args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...args], { cwd: dir, encoding: 'utf8' }).trim();
    git(['init', '-q', '-b', 'main']);
    git(['commit', '-q', '--allow-empty', '-m', 'm1']);
    return { dir, git };
}

// A preload that replaces residue.js sweep in the child process, so the line
// orient and land print is tested apart from what sweep finds.
function stub(dir, result) {
    const file = path.join(dir, 'stub-sweep.js');
    fs.writeFileSync(file, 'const r = require(' + JSON.stringify(RESIDUE) + ');\n'
        + 'r.sweep = () => (' + JSON.stringify(result) + ');\n');
    return file;
}

// Every file and directory under `dir`, then `dir` itself, set back by `ms`.
function age(dir, ms) {
    const at = new Date(Date.now() - ms);
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) age(full, ms);
        else fs.utimesSync(full, at, at);
    }
    fs.utimesSync(dir, at, at);
}

function orient(dir, pre) {
    const cfg = path.join(dir, 'cfg');
    const args = (pre ? ['--require', pre] : []).concat([ORIENT, '--root', dir]);
    return execFileSync(process.execPath, args, { encoding: 'utf8', env: { ...process.env, CLAUDE_CONFIG_DIR: cfg } });
}

const IDLE12 = { removed: ['worktree-agent-x'], kept: [{ name: 'mainck', why: '手建，不合任何樣式' }], orphans: [], confirm: [], idle: 12 };

test('worktree.limit is a whole number of at least 1, builtin 10, free text off the wizard', () => {
    assert.deepEqual(profile.parseValue('worktree.limit', ' 12 '), { value: 12 });
    for (const bad of ['0', '-1', '1.5', 'ten', '']) assert.equal(typeof profile.parseValue('worktree.limit', bad).error, 'string', bad);
    const got = profile.read(tmp('fankeel-wtlimit-'), null);
    assert.equal(got.values['worktree.limit'], 10);
    assert.equal(got.sources['worktree.limit'], 'builtin');
    const spec = profile.KEYS['worktree.limit'];
    assert.deepEqual(spec.values, []);
    assert.equal(spec.desc, '閒置的 worktree 超過幾個就在 orient 與 land 提醒；不擋建立');
    assert.equal(Object.keys(profile.WIZARD_KEYS).includes('worktree.limit'), false);
    assert.equal(profile.worktreeLimit({ 'worktree.limit': 3 }), 3);
    assert.equal(profile.worktreeLimit({ 'worktree.limit': 'x' }), 10);
    assert.equal(profile.worktreeLimit({}), 10);
});
