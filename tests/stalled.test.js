'use strict';
// handoff-sweep R8 (docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §2):
// scripts/stalled.js sorts the build directories with no land.md into 補卡,
// 有未併 commit <n> 個 <branch> and 判不出, and clears nothing.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');

const CFG = tmp('fankeel-stalled-cfg-');
process.env.CLAUDE_CONFIG_DIR = CFG;
const stalled = require('../scripts/stalled.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'stalled.js');
const DIRECT = 'aaaaaaaa-1111-4111-8111-111111111111';
const AHEAD = 'bbbbbbbb-2222-4222-8222-222222222222';
const GONE = 'cccccccc-3333-4333-8333-333333333333';
const MERGED = 'dddddddd-4444-4444-8444-444444444444';
const LANDED = 'eeeeeeee-5555-4555-8555-555555555555';
const DELETED = 'ffffffff-6666-4666-8666-666666666666';
const git = (dir, ...args) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const slugOf = (started) => 'task-' + started.replace(/[-:]/g, '').slice(0, 15);

function session(dir, id, started, over) {
    const data = Object.assign({ task: 'stalled ' + id.slice(0, 8), claims: [], route: ['build', 'verify', 'land'], stage: 'build',
        active: true, started, updated: started }, over);
    fs.writeFileSync(path.join(dir, '.fankeel', 'sessions', id + '.json'), JSON.stringify(data, null, 2) + '\n');
    buildDir(dir, slugOf(started), []);
}

function buildDir(dir, slug, files) {
    const at = path.join(dir, '.fankeel', 'build', slug);
    fs.mkdirSync(at, { recursive: true });
    for (const f of files) fs.writeFileSync(path.join(at, f), '# ' + f + '\n');
}

function repo() {
    const dir = tmp('fankeel-stalled-');
    git(dir, 'init', '-q', '-b', 'main');
    git(dir, 'config', 'user.email', 't@example.com');
    git(dir, 'config', 'user.name', 't');
    git(dir, 'config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(dir, 'README.md'), '# r\n');
    fs.writeFileSync(path.join(dir, '.gitignore'), '.fankeel/\n');
    git(dir, 'add', 'README.md', '.gitignore');
    git(dir, 'commit', '-q', '-m', 'init');
    fs.mkdirSync(path.join(dir, '.fankeel', 'sessions'), { recursive: true });
    // fk/bbbbbbbb holds one commit main lacks; fk/dddddddd is main's own tip; fk/cccccccc never existed
    // and no merge names it; fk/ffffffff was merged into main the way land.js merge does, then deleted
    // the way land.js clean does.
    const wt = path.join(tmp('fankeel-stalled-wt-'), 'b');
    git(dir, 'worktree', 'add', '-q', '-b', 'fk/bbbbbbbb', wt);
    fs.writeFileSync(path.join(wt, 'work.txt'), 'not merged\n');
    git(wt, 'add', 'work.txt');
    git(wt, 'commit', '-q', '-m', 'work');
    git(dir, 'branch', 'fk/dddddddd');
    const wf = path.join(tmp('fankeel-stalled-wt-'), 'f');
    git(dir, 'worktree', 'add', '-q', '-b', 'fk/ffffffff', wf);
    fs.writeFileSync(path.join(wf, 'done.txt'), 'merged then deleted\n');
    git(wf, 'add', 'done.txt');
    git(wf, 'commit', '-q', '-m', 'done');
    git(dir, 'merge', '-q', '--no-ff', '-m', 'merge: stalled ffffffff',
        '-m', 'Fankeel-Task: task-20261118T010000\nFankeel-Session: ' + DELETED, 'fk/ffffffff');
    git(dir, 'worktree', 'remove', wf);
    git(dir, 'branch', '-d', 'fk/ffffffff');
    session(dir, DIRECT, '2026-11-12T01:00:00.000Z', {});
    session(dir, AHEAD, '2026-11-13T01:00:00.000Z', { worktree: { path: '.fankeel/worktrees/bbbbbbbb', branch: 'fk/bbbbbbbb' } });
    session(dir, GONE, '2026-11-14T01:00:00.000Z', { worktree: { path: '.fankeel/worktrees/cccccccc', branch: 'fk/cccccccc' } });
    session(dir, MERGED, '2026-11-15T01:00:00.000Z', { worktree: { path: '.fankeel/worktrees/dddddddd', branch: 'fk/dddddddd' } });
    session(dir, LANDED, '2026-11-16T01:00:00.000Z', { stage: 'land' });
    session(dir, DELETED, '2026-11-18T01:00:00.000Z', { worktree: { path: '.fankeel/worktrees/ffffffff', branch: 'fk/ffffffff' } });
    buildDir(dir, 'task-20261116T010000', ['land.md']);
    buildDir(dir, 'task-20261117T010000', ['survey.md']);
    buildDir(dir, 'task-20261101T010000', []);
    return dir;
}

const EXPECTED = [
    '- task-20261112T010000｜補卡',
    '- task-20261113T010000｜有未併 commit 1 個 fk/bbbbbbbb',
    '- task-20261114T010000｜判不出',
    '- task-20261115T010000｜補卡',
    '- task-20261117T010000｜判不出',
    '- task-20261118T010000｜補卡',
].join('\n') + '\n';

const run = (args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: CFG }) });
const actives = (dir) => fs.readdirSync(path.join(dir, '.fankeel', 'sessions'))
    .map((n) => JSON.parse(fs.readFileSync(path.join(dir, '.fankeel', 'sessions', n), 'utf8')).active);

test('scan: no land.md since 11-10 is a row; land.md or an earlier date is not', () => {
    const dir = repo();
    assert.equal(stalled.rowsText(stalled.scan(dir, { since: '20261110', into: 'main' })), EXPECTED);
});

test('a branch deleted after its merge is 補卡; a branch never merged and gone is 判不出', () => {
    const dir = repo();
    assert.equal(git(dir, 'branch', '--list', 'fk/ffffffff'), '');
    const kinds = Object.fromEntries(stalled.scan(dir, { since: '20261110', into: 'main' }).map((r) => [r.slug, r.kind]));
    assert.equal(kinds['task-20261118T010000'], '補卡');
    assert.equal(kinds['task-20261114T010000'], '判不出');
});

test('the CLI writes --out, prints the count line, and leaves every session active', () => {
    const dir = repo();
    const out = path.join(dir, '.fankeel', 'build', 'task-20261129T142248', 'stalled.md');
    const r = run(['--root', dir, '--out', out]);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(fs.readFileSync(out, 'utf8'), EXPECTED);
    assert.match(r.stdout, /^stalled: 6 — 補卡 3、有未併 commit 1、判不出 2$/m);
    assert.deepEqual(actives(dir), [true, true, true, true, true, true]);
});

test('--session leaves that session own task out', () => {
    const dir = repo();
    const out = path.join(dir, 'stalled.md');
    const r = run(['--root', dir, '--out', out, '--session', DIRECT]);
    assert.equal(r.status, 0, r.stderr);
    assert.doesNotMatch(fs.readFileSync(out, 'utf8'), /task-20261112T010000/);
});

test('no --out is exit 2 with the usage line', () => {
    const r = run(['--root', repo()]);
    assert.equal(r.status, 2);
    assert.match(r.stderr, /^stalled\.js --out <file>/);
});

test('--apply files the card of each 補卡 row and of no other, and clears nothing', () => {
    const dir = repo();
    const r = run(['--root', dir, '--out', path.join(dir, 'stalled.md'), '--apply']);
    assert.equal(r.status, 0, r.stderr);
    for (const slug of ['task-20261112T010000', 'task-20261115T010000', 'task-20261118T010000']) {
        const filed = path.join(dir, 'docs', 'records', slug, 'card.md');
        assert.ok(fs.existsSync(filed), slug + ' has its card');
        assert.match(fs.readFileSync(filed, 'utf8'), /^狀態：/m);
        assert.match(r.stdout, new RegExp('^' + slug + ' record: docs/records/' + slug + '/card\\.md committed$', 'm'));
    }
    for (const slug of ['task-20261113T010000', 'task-20261114T010000', 'task-20261117T010000']) {
        assert.ok(!fs.existsSync(path.join(dir, 'docs', 'records', slug)), slug + ' gets no card');
    }
    assert.match(git(dir, 'log', '--format=%s'), /^docs: task-20261112T010000 task card$/m);
    assert.deepEqual(actives(dir), [true, true, true, true, true, true]);
});

test('--project files the cards in that repository instead', () => {
    const dir = repo();
    const other = tmp('fankeel-stalled-project-');
    git(other, 'init', '-q', '-b', 'main');
    git(other, 'config', 'user.email', 't@example.com');
    git(other, 'config', 'user.name', 't');
    git(other, 'config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(other, 'README.md'), '# o\n');
    git(other, 'add', 'README.md');
    git(other, 'commit', '-q', '-m', 'init');
    const r = run(['--root', dir, '--out', path.join(dir, 'stalled.md'), '--apply', '--project', other]);
    assert.equal(r.status, 0, r.stderr);
    assert.ok(fs.existsSync(path.join(other, 'docs', 'records', 'task-20261112T010000', 'card.md')));
    assert.ok(!fs.existsSync(path.join(dir, 'docs', 'records', 'task-20261112T010000')));
});

test('apply skips every row that is not 補卡', () => {
    const dir = repo();
    const rows = stalled.scan(dir, { since: '20261110', into: 'main' }).filter((x) => x.kind !== '補卡');
    assert.deepEqual(stalled.apply(dir, rows, null), []);
});

const NONMERGE = '11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const TASKONLY = '22222222-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const SESSONLY = '33333333-cccc-4ccc-8ccc-cccccccccccc';
const gone = (id) => ({ worktree: { path: '.fankeel/worktrees/' + id.slice(0, 8), branch: 'fk/' + id.slice(0, 8) } });
const kindsOf = (dir, since) => Object.fromEntries(stalled.scan(dir, { since: since || '20261110', into: 'main' }).map((r) => [r.slug, r.kind]));

function mergeOf(dir, name, trailers) {
    git(dir, 'checkout', '-q', '-b', name);
    fs.writeFileSync(path.join(dir, name.replace('/', '-') + '.txt'), name + '\n');
    git(dir, 'add', '-A');
    git(dir, 'commit', '-q', '-m', name);
    git(dir, 'checkout', '-q', 'main');
    git(dir, 'merge', '-q', '--no-ff', '-m', 'merge: ' + name, '-m', trailers, name);
    git(dir, 'branch', '-D', name);
}

test('a plain commit on main carrying the trailers does not make a never-merged branch 補卡', () => {
    const dir = repo();
    session(dir, NONMERGE, '2026-11-19T01:00:00.000Z', gone(NONMERGE));
    fs.writeFileSync(path.join(dir, 'plain.txt'), 'x\n');
    git(dir, 'add', 'plain.txt');
    git(dir, 'commit', '-q', '-m', 'plain', '-m', 'Fankeel-Task: task-20261119T010000\nFankeel-Session: ' + NONMERGE);
    assert.equal(kindsOf(dir)['task-20261119T010000'], '判不出');
});

test('a merge needs both trailers, and the trailers of another task do not count', () => {
    const dir = repo();
    session(dir, TASKONLY, '2026-11-19T01:00:00.000Z', gone(TASKONLY));
    session(dir, SESSONLY, '2026-11-20T01:00:00.000Z', gone(SESSONLY));
    mergeOf(dir, 'fk/other', 'Fankeel-Task: task-20261125T010000\nFankeel-Session: 99999999-dddd-4ddd-8ddd-dddddddddddd');
    mergeOf(dir, 'fk/t', 'Fankeel-Task: task-20261119T010000\nFankeel-Session: 99999999-dddd-4ddd-8ddd-dddddddddddd');
    mergeOf(dir, 'fk/s', 'Fankeel-Task: task-20261125T010000\nFankeel-Session: ' + SESSONLY);
    const kinds = kindsOf(dir);
    assert.equal(kinds['task-20261119T010000'], '判不出');
    assert.equal(kinds['task-20261120T010000'], '判不出');
    mergeOf(dir, 'fk/both', 'Fankeel-Task: task-20261119T010000\nFankeel-Session: ' + TASKONLY);
    assert.equal(kindsOf(dir)['task-20261119T010000'], '補卡');
});

test('a same-second -<ms> build directory is matched to its own session', () => {
    const dir = repo();
    session(dir, NONMERGE, '2026-11-21T01:00:00.100Z', {});
    session(dir, TASKONLY, '2026-11-21T01:00:00.500Z', {});
    buildDir(dir, 'task-20261121T010000-500', []);
    const kinds = kindsOf(dir);
    assert.equal(kinds['task-20261121T010000'], '補卡');
    assert.equal(kinds['task-20261121T010000-500'], '補卡');
});

test('a build directory dated exactly --since is a row; the day before is not', () => {
    const dir = repo();
    buildDir(dir, 'task-20261130T000000', []);
    buildDir(dir, 'task-20261129T235959', []);
    const kinds = kindsOf(dir, '20261130');
    assert.equal(kinds['task-20261130T000000'], '判不出');
    assert.equal(kinds['task-20261129T235959'], undefined);
});

test('--root with no .fankeel/build exits 1 and says so', () => {
    const r = run(['--root', tmp('fankeel-stalled-empty-'), '--out', path.join(tmp('fankeel-stalled-o-'), 'o.md')]);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /^stalled: .*build not found$/m);
});

test('a build path that cannot be listed is an error, not an empty sweep', () => {
    const dir = tmp('fankeel-stalled-file-');
    fs.mkdirSync(path.join(dir, '.fankeel'));
    fs.writeFileSync(path.join(dir, '.fankeel', 'build'), 'not a directory\n');
    assert.throws(() => stalled.scan(dir, { since: '20261110', into: 'main' }), /ENOTDIR/);
});

test('a task whose session file is unreadable says so, unlike one with no record', () => {
    const dir = repo();
    session(dir, NONMERGE, '2026-11-19T01:00:00.000Z', {});
    fs.writeFileSync(path.join(dir, '.fankeel', 'sessions', NONMERGE + '.json'), '{ not json');
    const text = stalled.rowsText(stalled.scan(dir, { since: '20261110', into: 'main' }));
    assert.match(text, /^- task-20261119T010000｜判不出（session 檔讀不了）$/m);
    assert.match(text, /^- task-20261117T010000｜判不出（session 檔讀不了）$/m);
    assert.match(text, /^- task-20261114T010000｜判不出$/m);
    assert.doesNotMatch(text, /task-20261112T010000｜補卡（/);
});
