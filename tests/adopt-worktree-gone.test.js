'use strict';
// docs/90-agent/plans/2026-11-24-worktree-gc-design.md §2 and §5: task.js
// start sweeps before git worktree add, a sweep that throws only prints, and
// adopt carries a worktree only while its directory is there.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'task.js');
const RESIDUE = path.join(__dirname, '..', 'scripts', 'residue.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';
const B = 'bbbbbbbb-1111-2222-3333-444444444444';
const WT = { path: '.fankeel/worktrees/aaaaaaaa', branch: 'fk/aaaaaaaa' };
const EMPTY = '{ removed: [], kept: [], orphans: [], confirm: [], idle: 0 }';

function git(dir, args) {
    return execFileSync('git', args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
}

function repo(profile) {
    const dir = tmp('fankeel-wtgone-');
    git(dir, ['init', '-q']);
    git(dir, ['config', 'user.email', 'test@example.invalid']);
    git(dir, ['config', 'user.name', 'test']);
    git(dir, ['config', 'commit.gpgsign', 'false']);
    fs.writeFileSync(path.join(dir, 'kept.js'), 'one\n');
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'sessions/\n');
    if (profile) fs.writeFileSync(path.join(dir, '.fankeel', 'profile.json'), JSON.stringify(profile) + '\n');
    git(dir, ['add', '-A']);
    git(dir, ['commit', '-qm', 'base']);
    return dir;
}

function run(dir, args, pre) {
    const cfg = path.join(dir, 'cfg');
    const argv = (pre ? ['--require', pre] : []).concat([SCRIPT, ...args, '--root', dir, '--claude-dir', cfg]);
    try {
        return { out: execFileSync(process.execPath, argv, { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) }), code: 0 };
    } catch (e) {
        return { out: String(e.stdout || ''), code: e.status };
    }
}

// A preload holding `body`, run with `r` bound to scripts/residue.js. It sits
// in a scratch directory of its own, outside the repository under test.
function stub(body) {
    const file = path.join(tmp('fankeel-wtgone-'), 'stub-sweep.js');
    fs.writeFileSync(file, 'const fs = require("node:fs");\nconst path = require("node:path");\n'
        + 'const r = require(' + JSON.stringify(RESIDUE) + ');\n' + body + '\n');
    return file;
}

const real = (p) => fs.realpathSync.native(p).toLowerCase();

test('start runs sweep on the project repository before git worktree add @slow', () => {
    const dir = repo({ worktree: 'true' });
    const marker = path.join(tmp('fankeel-wtgone-'), 'swept.json');
    const pre = stub('r.sweep = (root) => { fs.writeFileSync(' + JSON.stringify(marker)
        + ', JSON.stringify({ root, before: fs.existsSync(path.join(root, ".fankeel", "worktrees", "aaaaaaaa")) })); return ' + EMPTY + '; };');
    const { out, code } = run(dir, ['start', '--session', A, '--task', 'own tree'], pre);
    assert.equal(code, 0, out);
    const seen = JSON.parse(fs.readFileSync(marker, 'utf8'));
    assert.equal(real(seen.root), real(dir));
    assert.equal(seen.before, false, 'sweep ran after the worktree was added');
    assert.deepEqual(registry.readSession(dir, A).worktree, WT);
    assert.doesNotMatch(out, /sweep failed/);
});

test('a sweep that throws at start only prints; the worktree still opens @slow', () => {
    const dir = repo({ worktree: 'true' });
    const pre = stub('r.sweep = () => { throw new Error("stub sweep threw\\nsecond line"); };');
    const { out, code } = run(dir, ['start', '--session', A, '--task', 'own tree'], pre);
    assert.equal(code, 0, out);
    assert.deepEqual(registry.readSession(dir, A).worktree, WT);
    assert.match(out, /^  worktree: sweep failed — stub sweep threw$/m);
});

test('a start that opens no worktree does not sweep', () => {
    const dir = repo(null);
    const marker = path.join(tmp('fankeel-wtgone-'), 'swept.json');
    const pre = stub('r.sweep = () => { fs.writeFileSync(' + JSON.stringify(marker) + ', "x"); return ' + EMPTY + '; };');
    assert.equal(run(dir, ['start', '--session', A, '--task', 'shared tree'], pre).code, 0);
    assert.equal(fs.existsSync(marker), false);
});

test('adopt does not carry a worktree whose directory is gone, and says so @slow', () => {
    const dir = repo({ worktree: 'true' });
    assert.equal(run(dir, ['start', '--session', A, '--task', 'own tree']).code, 0);
    git(dir, ['worktree', 'remove', '--force', WT.path]);
    const { code, out } = run(dir, ['adopt', A, '--session', B]);
    assert.equal(code, 0, out);
    assert.equal(registry.readSession(dir, B).worktree, undefined);
    assert.match(out, /^  worktree: \.fankeel\/worktrees\/aaaaaaaa 已不在，沒接$/m);
});

test('adopt still carries a worktree whose directory is there @slow', () => {
    const dir = repo({ worktree: 'true' });
    assert.equal(run(dir, ['start', '--session', A, '--task', 'own tree']).code, 0);
    const { code, out } = run(dir, ['adopt', A, '--session', B]);
    assert.equal(code, 0, out);
    assert.deepEqual(registry.readSession(dir, B).worktree, WT);
    assert.doesNotMatch(out, /已不在/);
});
