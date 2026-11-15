'use strict';

// docs/90-agent/plans/2026-11-16-branch-gap-design.md §6 first and second
// bullets: land.js tag (Task 2), and the decision page that permits it (Task 3).

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const CFG = tmp('fankeel-land-tag-cfg-');
process.env.CLAUDE_CONFIG_DIR = CFG;
const land = require('../scripts/land.js');
const registry = require('../lib/registry.js');

const A = 'aaaaaaaa-1111-2222-3333-444444444444';

function git(dir, ...args) {
    return execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
}

// A repository on `branch` with one commit; `.fankeel/` (the registry) ignored.
function repo(dir, branch) {
    fs.mkdirSync(dir, { recursive: true });
    git(dir, 'init', '-q', '-b', branch);
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    git(dir, 'config', 'commit.gpgsign', 'false');
    git(dir, 'config', 'tag.gpgsign', 'false');
    fs.writeFileSync(path.join(dir, '.gitignore'), '.fankeel/\n');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'one\n');
    git(dir, 'add', '-A');
    git(dir, 'commit', '-qm', 'base');
    return dir;
}

function session(root, extra) {
    registry.writeSession(root, A, Object.assign({ task: 'ship it', stage: 'land', active: true, claims: [],
        class: 'bounded', started: '2026-11-16T10:00:00.000Z', updated: new Date().toISOString() }, extra));
}

function today() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return 'snap-' + d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}

const tag = (root, ...more) => land.main(['tag', ...more, '--session', A, '--root', root]);

test('tag on the base branch makes snap-<today> annotated, then -2 and -3 @slow', () => {
    const dir = repo(tmp('fankeel-land-tag-'), 'main');
    session(dir);
    const sha8 = git(dir, 'rev-parse', 'HEAD').slice(0, 8);
    const name = today();
    assert.deepEqual(tag(dir), { text: 'land.js: tagged ' + name + ' at ' + sha8, code: 0 });
    assert.equal(git(dir, 'cat-file', '-t', name), 'tag');
    assert.equal(git(dir, 'tag', '-l', '--format=%(contents:subject)', name), 'snapshot ' + name);
    assert.deepEqual(tag(dir), { text: 'land.js: tagged ' + name + '-2 at ' + sha8, code: 0 });
    assert.deepEqual(tag(dir), { text: 'land.js: tagged ' + name + '-3 at ' + sha8, code: 0 });
    assert.deepEqual(git(dir, 'tag', '-l').split('\n').sort(), [name, name + '-2', name + '-3']);
});

test('--name tags under that name and refuses one already taken @slow', () => {
    const dir = repo(tmp('fankeel-land-tag-'), 'main');
    session(dir);
    const sha8 = git(dir, 'rev-parse', 'HEAD').slice(0, 8);
    assert.deepEqual(tag(dir, '--name', 'before-theme'), { text: 'land.js: tagged before-theme at ' + sha8, code: 0 });
    assert.deepEqual(tag(dir, '--name', 'before-theme'), { text: 'land.js: tag before-theme already exists', code: 1 });
    assert.equal(git(dir, 'tag', '-l'), 'before-theme');
    assert.equal(land.main(['tag', '--name', '--session', A, '--root', dir]).code, 2);
    assert.equal(land.main(['tag', '--session', A, '--root', dir, '--name']).code, 2);
    assert.equal(git(dir, 'tag', '-l'), 'before-theme');
});

test('tag off the base branch refuses and tags nothing @slow', () => {
    const dir = repo(tmp('fankeel-land-tag-'), 'main');
    session(dir);
    git(dir, 'switch', '-q', '-c', 'feat/x');
    assert.deepEqual(tag(dir), { text: 'land.js: tag only from main; now on feat/x', code: 1 });
    assert.equal(git(dir, 'tag', '-l'), '');
});

test('tag lands in the project repo under a non-git registry root @slow', () => {
    const root = tmp('fankeel-land-tag-reg-');
    const proj = repo(path.join(root, 'proj'), 'main');
    session(root, { project: 'proj' });
    assert.equal(tag(root).code, 0);
    assert.equal(git(proj, 'tag', '-l'), today());
});

const ROOT = path.join(__dirname, '..');

test('the snapshot-tag decision narrows worktree-habit\'s "no tag" to tags from the base branch', () => {
    const page = fs.readFileSync(path.join(ROOT, 'docs', '03-decisions', '2026-11-16-snapshot-tag.md'), 'utf8');
    assert.match(page, /^---\r?\nstatus: decision\r?\n/);
    assert.match(page, /\(2026-10-02-worktree-habit\.md\)/);
    assert.match(page, /land\.js tag \[--name <名>\]/);
    assert.match(page, /hotfix、凍結、release 分支/);
    const habit = fs.readFileSync(path.join(ROOT, 'docs', '03-decisions', '2026-10-02-worktree-habit.md'), 'utf8');
    assert.doesNotMatch(habit, /不 push、不打 tag。/);
    assert.match(habit, /- 不 push。.*\(2026-11-16-snapshot-tag\.md\)/);
    const head = fs.readFileSync(path.join(ROOT, 'scripts', 'land.js'), 'utf8').split('\nconst fs = ')[0];
    assert.doesNotMatch(head, /It never tags/);
    assert.match(head, /`tag` makes an annotated snapshot tag/);
});
