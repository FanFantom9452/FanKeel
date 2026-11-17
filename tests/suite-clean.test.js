'use strict';
// suite.js runs an entry with no worktree of its own on what is committed (inCleanTree),
// and --baseline mine runs HEAD less this session's own commits.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

process.env.FANKEEL_SUITE_LOCK = path.join(tmp('fankeel-suitelock-'), 'suite.lock');
delete process.env.FANKEEL_SUITE_HELD;
const { main } = require('../scripts/suite.js');

const ID = 'abcdef0150';
const DATA = { task: 't', stage: 'build', active: true, started: '2026-01-01T00:00:00.000Z' };
const git = (dir, args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: dir, encoding: 'utf8' }).trim();
const red = (name) => "require('node:test')(" + JSON.stringify(name) + ", () => { throw new Error('no'); });\n";
const green = (name) => "require('node:test')(" + JSON.stringify(name) + ", () => {});\n";

function repo(data = DATA, extra = {}) {
    const dir = tmp('fankeel-suite-clean-');
    git(dir, ['init', '-q']);
    fs.mkdirSync(path.join(dir, '.fankeel'));
    fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'build/\n');
    fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', scripts: { test: 'node --test' } }));
    fs.writeFileSync(path.join(dir, 'ok.test.js'), green('ok'));
    for (const [f, body] of Object.entries(extra)) fs.writeFileSync(path.join(dir, f), body);
    git(dir, ['add', '.']);
    git(dir, ['commit', '-qm', 'base']);
    registry.writeSession(dir, ID, data);
    return dir;
}
const worktrees = (dir) => git(dir, ['worktree', 'list', '--porcelain']).split('\n').filter((l) => l.startsWith('worktree ')).length;

test('an untracked red file turns the shared folder run red and leaves the clean run green', () => {
    const dir = repo();
    fs.writeFileSync(path.join(dir, 'neighbour.test.js'), red('N'));
    assert.equal(main(['--session', ID, '--root', dir, '--tree', dir]).ok, false);
    const r = main(['--session', ID, '--root', dir]);
    assert.equal(r.ok, true, r.text);
    assert.equal(worktrees(dir), 1);
});

test('--baseline mine reverts this session\'s commits, so a red a neighbour committed stands as at base', () => {
    const dir = repo();
    fs.writeFileSync(path.join(dir, 'n.test.js'), red('N'));
    git(dir, ['add', '.']);
    git(dir, ['commit', '-qm', 'neighbour']);
    fs.writeFileSync(path.join(dir, 'mine.test.js'), green('mine'));
    git(dir, ['add', '.']);
    git(dir, ['commit', '-qm', 'mine\n\nFankeel-Session: ' + ID]);
    assert.equal(main(['--session', ID, '--root', dir]).ok, false);
    const b = main(['--session', ID, '--root', dir, '--baseline', 'mine']);
    assert.match(b.text, /^suite: baseline \d+ pass, 1 fail @ .* — red at base: N/, b.text);
    const rec = JSON.parse(fs.readFileSync(path.join(dir, '.fankeel', 'build', 'task-' + DATA.started.replace(/[-:.]/g, '').slice(0, 15), 'suite.json'), 'utf8'));
    assert.equal(rec.baseline.base, 'mine@' + git(dir, ['rev-parse', 'HEAD']));
    const check = main(['--session', ID, '--root', dir, '--check']);
    assert.equal(check.ok, true, check.text);
    assert.match(check.text, /red as at base .*: N$/);
    assert.equal(worktrees(dir), 1);
});

test('--baseline mine on a revert conflict says which path and fails', () => {
    const dir = repo({ ...DATA }, { 'f.txt': 'one\n' });
    fs.writeFileSync(path.join(dir, 'f.txt'), 'two\n');
    git(dir, ['commit', '-qam', 'mine\n\nFankeel-Session: ' + ID]);
    fs.writeFileSync(path.join(dir, 'f.txt'), 'three\n');
    git(dir, ['commit', '-qam', 'neighbour']);
    const b = main(['--session', ID, '--root', dir, '--baseline', 'mine']);
    assert.equal(b.ok, false);
    assert.equal(b.text, 'baseline mine: revert conflict — f.txt');
    assert.equal(worktrees(dir), 1);
});

test('a claimed file that is not committed refuses the clean run and names it', () => {
    const dir = repo({ ...DATA, claims: ['wip.js'] });
    fs.writeFileSync(path.join(dir, 'wip.js'), 'module.exports = 1;\n');
    const r = main(['--session', ID, '--root', dir]);
    assert.equal(r.ok, false);
    assert.match(r.text, /^suite: 先 commit .*: wip\.js$/);
});

test('suite.json clean:false runs in the shared folder, where an untracked red file counts', () => {
    const dir = repo();
    fs.writeFileSync(path.join(dir, '.fankeel', 'suite.json'), JSON.stringify({ clean: false }));
    git(dir, ['add', '.']);
    git(dir, ['commit', '-qm', 'opt out']);
    fs.writeFileSync(path.join(dir, 'neighbour.test.js'), red('N'));
    assert.equal(main(['--session', ID, '--root', dir]).ok, false);
});

test('a red in the clean checkout still names the neighbour who claims the file its stack points at', () => {
    const OTHER = 'abcdef12-3456-7890';
    const dir = repo(DATA, { 'a.test.js': "require('node:test')('a', () => { throw new Error('bad at ' + require('node:path').join(__dirname, 'lib', 'm.js') + ':12'); });\n" });
    const cfg = tmp('fankeel-cfg-');
    fs.mkdirSync(path.join(cfg, 'sessions'));
    [ID, OTHER].forEach((id, i) => fs.writeFileSync(path.join(cfg, 'sessions', i + '.json'), JSON.stringify({ sessionId: id, pid: process.pid })));
    process.env.CLAUDE_CONFIG_DIR = cfg;
    const now = new Date().toISOString();
    registry.writeSession(dir, OTHER, { task: 'theirs', stage: 'build', active: true, started: now, updated: now, claims: ['lib/m.js'] });
    const r = main(['--session', ID, '--root', dir]);
    assert.match(r.text, /^suite: red at lib\/m\.js:12 — owned by abcdef12 \(theirs\) @ build\n/, r.text);
});
