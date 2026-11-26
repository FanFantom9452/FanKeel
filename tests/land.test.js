'use strict';

// docs/99-archive/2026-10-02-worktree-habit-design.md §3.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const CFG = tmp('fankeel-land-cfg-');
process.env.CLAUDE_CONFIG_DIR = CFG;
const land = require('../scripts/land.js');

const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';

function git(dir, ...args) {
    return execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
}

// A repository whose profile opens a worktree, and a bounded task started in it.
function started(extra) {
    const dir = tmp('fankeel-land-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    git(dir, 'config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'one\ntwo\nthree\n');
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'sessions/\nworktrees/\nstation.bat\nstation.sh\n');
    fs.writeFileSync(path.join(dir, '.fankeel', 'profile.json'), JSON.stringify(Object.assign({ worktree: 'true' }, extra)) + '\n');
    git(dir, 'add', '-A');
    git(dir, 'commit', '-qm', 'base');
    execFileSync(process.execPath, [TASK, 'start', '--session', A, '--task', 'ship it', '--class', 'bounded', '--root', dir, '--claude-dir', CFG],
        { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: CFG }) });
    return { dir, wt: path.join(dir, '.fankeel', 'worktrees', 'aaaaaaaa') };
}

function edit(wt, text) {
    fs.writeFileSync(path.join(wt, 'a.txt'), text);
    git(wt, 'commit', '-qam', 'feat: in the worktree');
}

const merge = (dir) => land.main(['merge', '--session', A, '--root', dir]);
const clean = (dir) => land.main(['clean', '--session', A, '--root', dir]);
// suite-10: land.js clean lists, as `left <pid> ...`, every node process whose command
// line names the plugin root (scripts/land.js procLines) — and under
// `suite.js --tree <a copy>` that is the suite.js running this file. The filter
// drops `left` lines from processes the test did not start; the test that spawns
// one on purpose (further down) checks the listing itself.
// The fixture session never ran task.js land, so clean also files its card and says `record: ...` (land-23);
// those lines carry a timestamp and card-route-e2e.test.js covers them, so they are dropped here too.
const own = (text) => text.split('\n').filter((l) => !/^(left \d+ |records?: )/.test(l)).join('\n');
// The fixture session has no pid and no Claude Code sessions/ row, so clean
// says it closed no process tree (scripts/land.js treeOf).
const NO_TREE = 'process tree not closed: no live claude process for this session';

const landlog = require('../lib/landlog.js');
const registry = require('../lib/registry.js');
const B = 'bbbbbbbb-1111-2222-3333-444444444444';
const resume = (dir) => land.main(['resume', '--session', A, '--root', dir]);
const logOf = (dir) => landlog.fileFor(dir, registry.readSession(dir, A));

test('merge joins fk/<id8> with --no-ff: two parents, the task name, three trailers, no tag @slow', () => {
    const { dir, wt } = started();
    edit(wt, 'one\ntwo\nTHREE\n');
    const base = git(dir, 'rev-parse', 'HEAD');
    const res = merge(dir);
    assert.equal(res.code, 0, res.text);
    assert.equal(res.text, base + '..' + git(dir, 'rev-parse', 'HEAD'));
    assert.equal(git(dir, 'log', '-1', '--format=%P').split(' ').length, 2);
    assert.equal(git(dir, 'log', '-1', '--format=%s'), 'merge: ship it');
    const trailers = execFileSync('git', ['interpret-trailers', '--parse'],
        { cwd: dir, encoding: 'utf8', input: git(dir, 'log', '-1', '--format=%B') + '\n' }).trim();
    assert.match(trailers, new RegExp('^Fankeel-Task: task-\\d{8}T\\d{6}\\nFankeel-Session: ' + A + '\\nFankeel-Class: bounded$'));
    assert.equal(git(dir, 'tag'), '');
});

test('uncommitted files in the worktree refuse the merge and are named @slow', () => {
    const { dir, wt } = started();
    fs.writeFileSync(path.join(wt, 'loose.txt'), 'x\n');
    const before = git(dir, 'rev-parse', 'HEAD');
    const res = merge(dir);
    assert.equal(res.code, 1);
    assert.equal(res.text, 'land.js: uncommitted in .fankeel/worktrees/aaaaaaaa: loose.txt');
    assert.equal(git(dir, 'rev-parse', 'HEAD'), before);
});

test('a conflict is aborted: HEAD stays, and the worktree and its branch stay @slow', () => {
    const { dir, wt } = started();
    edit(wt, 'one\ntwo\nworktree\n');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'one\ntwo\nmain\n');
    git(dir, 'commit', '-qam', 'main edits line 3');
    const before = git(dir, 'rev-parse', 'HEAD');
    const res = merge(dir);
    assert.equal(res.code, 1);
    assert.equal(res.text, 'conflict a.txt');
    assert.equal(git(dir, 'rev-parse', 'HEAD'), before);
    assert.equal(fs.existsSync(path.join(dir, '.git', 'MERGE_HEAD')), false);
    assert.ok(fs.existsSync(wt));
    assert.match(git(dir, 'branch', '--list', 'fk/aaaaaaaa'), /fk\/aaaaaaaa/);
});

test('a subject commit.format refuses merges nothing @slow', () => {
    const { dir, wt } = started({ 'commit.format': '^(feat|fix): ' });
    edit(wt, 'one\ntwo\nTHREE\n');
    const before = git(dir, 'rev-parse', 'HEAD');
    const res = merge(dir);
    assert.equal(res.code, 1);
    assert.equal(res.text, 'land.js: the subject "merge: ship it" does not match commit.format ^(feat|fix):');
    assert.equal(git(dir, 'rev-parse', 'HEAD'), before);
});

test('clean after a merge removes the worktree and deletes the branch @slow', () => {
    const { dir, wt } = started();
    edit(wt, 'one\ntwo\nTHREE\n');
    assert.equal(merge(dir).code, 0);
    const res = clean(dir);
    assert.equal(res.code, 0, res.text);
    assert.equal(own(res.text), 'removed .fankeel/worktrees/aaaaaaaa, deleted fk/aaaaaaaa\n' + NO_TREE);
    assert.equal(fs.existsSync(wt), false);
    assert.equal(git(dir, 'branch', '--list', 'fk/aaaaaaaa'), '');
});

test('clean appends the sweep lines after a successful clean @slow', () => {
    const { dir, wt } = started();
    edit(wt, 'one\ntwo\nTHREE\n');
    assert.equal(merge(dir).code, 0);
    git(dir, 'branch', 'worktree-agent-spent');
    const res = clean(dir);
    assert.equal(res.code, 0, res.text);
    assert.equal(own(res.text), 'removed .fankeel/worktrees/aaaaaaaa, deleted fk/aaaaaaaa\n' + NO_TREE + '\nswept 1 spent agent branch(es): worktree-agent-spent');
});

test('clean before a merge keeps the branch: git branch -d refuses, said as git said it, never -D', () => {
    const { dir, wt } = started();
    edit(wt, 'one\ntwo\nTHREE\n');
    const res = clean(dir);
    assert.equal(res.code, 1);
    assert.match(res.text, /^land\.js: /);
    assert.match(git(dir, 'branch', '--list', 'fk/aaaaaaaa'), /fk\/aaaaaaaa/);
});

// docs/90-agent/judgements/2026-11-16-handover-cleanup-lookback.md §3 改動 2, §4:
// handed over, clean proves the work is on main before it removes anything.
const away = (dir) => assert.ok(registry.handover(dir, A, {}, null, []));
const release = (dir, cmd) => land.main(['release', '--session', A, '--root', dir, '--command', cmd || 'node -e 0']);
const queued = (dir) => registry.stoppedOf(registry.readSession(dir, A)).filter((e) => e.kind === 'delete' && e.queued === true);
const kept = (dir, wt) => {
    assert.ok(fs.existsSync(wt), 'the worktree is gone');
    assert.match(git(dir, 'branch', '--list', 'fk/aaaaaaaa'), /fk\/aaaaaaaa/);
};

test('handed over and not merged, clean touches nothing and queues itself: merge not done @slow', () => {
    const { dir, wt } = started();
    edit(wt, 'one\ntwo\nTHREE\n');
    away(dir);
    const res = clean(dir);
    assert.deepEqual(res, { text: 'land.js: not cleaning while away — merge not done', code: 1 });
    kept(dir, wt);
    const q = queued(dir);
    assert.equal(q.length, 1);
    assert.match(q[0].command, /land\.js clean --session aaaaaaaa-1111-2222-3333-444444444444$/);
});

test('handed over and merged with no green test line on main, clean touches nothing @slow', () => {
    const { dir, wt } = started();
    edit(wt, 'one\ntwo\nTHREE\n');
    assert.equal(merge(dir).code, 0);
    away(dir);
    const res = clean(dir);
    assert.equal(res.code, 1);
    assert.match(res.text, /^land\.js: not cleaning while away — no green test line on \S.* after the merge$/);
    kept(dir, wt);
    assert.equal(queued(dir).length, 1);
});

test('a test line that is red, on another tree, or from before the merge does not prove the clean @slow', () => {
    const { dir, wt } = started();
    edit(wt, 'one\ntwo\nTHREE\n');
    const base = git(dir, 'rev-parse', 'HEAD');
    assert.equal(merge(dir).code, 0);
    const head = git(dir, 'rev-parse', 'HEAD');
    const top = git(dir, 'rev-parse', '--show-toplevel');
    const file = logOf(dir);
    landlog.done(file, 'test', { sha: head, tree: top, ok: false, pass: 0, fail: 1 });
    landlog.done(file, 'test', { sha: head, tree: path.join(top, 'elsewhere'), ok: true, pass: 1, fail: 0 });
    landlog.done(file, 'test', { sha: base, tree: top, ok: true, pass: 1, fail: 0 });
    away(dir);
    assert.match(clean(dir).text, /^land\.js: not cleaning while away — no green test line on \S.* after the merge$/);
    kept(dir, wt);
});

test('handed over, a branch commit made after the merge is not in main, and clean touches nothing @slow', () => {
    const { dir, wt } = started();
    edit(wt, 'one\ntwo\nTHREE\n');
    assert.equal(merge(dir).code, 0);
    assert.equal(release(dir).code, 0);
    edit(wt, 'one\ntwo\nFOUR\n');
    away(dir);
    assert.match(clean(dir).text, /^land\.js: not cleaning while away — fk\/aaaaaaaa is not in (main|master)$/);
    kept(dir, wt);
});

test('handed over, merged and green, an uncommitted file in the worktree still refuses the clean @slow', () => {
    const { dir, wt } = started();
    edit(wt, 'one\ntwo\nTHREE\n');
    assert.equal(merge(dir).code, 0);
    assert.equal(release(dir).code, 0);
    fs.writeFileSync(path.join(wt, 'loose.txt'), 'x\n');
    away(dir);
    assert.deepEqual(clean(dir), { text: 'land.js: not cleaning while away — .fankeel/worktrees/aaaaaaaa has uncommitted files', code: 1 });
    kept(dir, wt);
});

test('handed over, merged and green on main, clean removes both and says where to look back @slow', () => {
    const { dir, wt } = started();
    edit(wt, 'one\ntwo\nTHREE\n');
    const tip = git(wt, 'rev-parse', 'HEAD');
    assert.equal(merge(dir).code, 0);
    const m8 = git(dir, 'rev-parse', 'HEAD').slice(0, 8);
    assert.equal(release(dir).code, 0);
    away(dir);
    const res = clean(dir);
    assert.equal(res.code, 0, res.text);
    const lines = own(res.text).split('\n');
    assert.equal(lines[0], 'removed .fankeel/worktrees/aaaaaaaa, deleted fk/aaaaaaaa');
    assert.match(lines[1], new RegExp('^proved: fk/aaaaaaaa ' + tip.slice(0, 8) + ' is in (main|master) at ' + m8
        + ', suite green at ' + m8 + '; look back: git log ' + m8 + '\\^1\\.\\.' + m8 + '\\^2$'));
    assert.equal(fs.existsSync(wt), false);
    assert.equal(git(dir, 'branch', '--list', 'fk/aaaaaaaa'), '');
    assert.deepEqual(queued(dir), []);
});

test('a clean that succeeds drops the land lock it still holds, away or not @slow', () => {
    const { dir, wt } = started();
    edit(wt, 'one\ntwo\nTHREE\n');
    assert.equal(merge(dir).code, 0);
    assert.equal(landlog.readLock(dir).session, A);
    assert.equal(clean(dir).code, 0);
    assert.equal(landlog.readLock(dir), null);
});

test('a task with no worktree has nothing to merge, and a bad call prints usage', () => {
    const { dir } = started({ worktree: 'false' });
    assert.deepEqual(merge(dir), { text: 'no worktree — nothing to merge', code: 0 });
    assert.equal(land.main(['push', '--session', A]).code, 2);
});

// Judgement 2026-11-10-agent-write-path-rules, step C: clean removes the
// task's scratch/ and keeps the reports beside it.
test('clean removes the task\'s scratch directory and keeps its reports', () => {
    const { dir } = started({ worktree: 'false' });
    const data = require('../lib/registry.js').readSession(dir, A);
    const scratch = require('../lib/handoff.js').taskScratch(dir, data);
    fs.mkdirSync(scratch, { recursive: true });
    fs.writeFileSync(path.join(scratch, 'probe.js'), 'x');
    fs.writeFileSync(path.join(scratch, '..', 'survey.md'), 'report');
    const res = clean(dir);
    assert.equal(res.code, 0, res.text);
    assert.equal(own(res.text), 'no worktree — nothing to clean\n' + NO_TREE + '\nremoved scratch ' + scratch + ' (1 files)');
    assert.equal(fs.existsSync(scratch), false);
    assert.equal(fs.existsSync(path.join(scratch, '..', 'survey.md')), true);
    assert.equal(own(clean(dir).text), 'no worktree — nothing to clean\n' + NO_TREE);
});

test('a node process naming the plugin root is listed as left and leaves the clean lines as they were @slow', (t) => {
    const plugin = path.join(__dirname, '..');
    const child = require('node:child_process').spawn(process.execPath, ['-e', 'setTimeout(() => {}, 120000)', plugin], { stdio: 'ignore', windowsHide: true });
    t.after(() => { try { child.kill(); } catch (e) { /* already gone */ } });
    const { dir, wt } = started();
    edit(wt, 'one\ntwo\nTHREE\n');
    assert.equal(merge(dir).code, 0);
    const res = clean(dir);
    assert.equal(res.code, 0, res.text);
    assert.ok(res.text.split('\n').some((l) => l.startsWith('left ' + child.pid + ' ')), res.text);
    assert.equal(own(res.text), 'removed .fankeel/worktrees/aaaaaaaa, deleted fk/aaaaaaaa\n' + NO_TREE);
    assert.ok(fs.existsSync(wt) === false);
});

// docs/99-archive/2026-11-14-land-log-design.md §1-2.
test('merge logs begin and done with the sha, takes the land lock, and a rerun merges nothing @slow', () => {
    const { dir, wt } = started();
    edit(wt, 'one\ntwo\nTHREE\n');
    const base = git(dir, 'rev-parse', 'HEAD');
    assert.equal(merge(dir).code, 0);
    const head = git(dir, 'rev-parse', 'HEAD');
    assert.deepEqual(landlog.state(logOf(dir)).merge, { phase: 'done', data: { base, sha: head } });
    assert.equal(landlog.readLock(dir).session, A);
    assert.deepEqual(merge(dir), { text: 'already done: merge ' + head, code: 0 });
    assert.equal(git(dir, 'rev-parse', 'HEAD'), head);
});

test('a merge begun and not logged done, whose branch HEAD already has, is marked done and not merged again @slow', () => {
    const { dir, wt } = started();
    edit(wt, 'one\ntwo\nTHREE\n');
    const base = git(dir, 'rev-parse', 'HEAD');
    assert.equal(merge(dir).code, 0);
    const head = git(dir, 'rev-parse', 'HEAD');
    const file = logOf(dir);
    fs.writeFileSync(file, fs.readFileSync(file, 'utf8').split('\n')[0] + '\n');
    assert.deepEqual(merge(dir), { text: base + '..' + head, code: 0 });
    assert.equal(git(dir, 'rev-parse', 'HEAD'), head);
    const dones = fs.readFileSync(file, 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((r) => r.phase === 'done');
    assert.equal(dones.length, 1);
});

// profile-priority §3: the refusal is a line to type, not "not waiting".
test('another live session holding the land lock refuses the merge, naming its task and stage and the wait line @slow', () => {
    const { dir, wt } = started();
    edit(wt, 'one\ntwo\nTHREE\n');
    registry.writeSession(dir, B, { task: 'other work', stage: 'land', active: true, claims: [],
        started: new Date().toISOString(), updated: new Date().toISOString() });
    fs.writeFileSync(landlog.lockPath(dir), JSON.stringify({ session: B, pid: 1, at: new Date().toISOString() }) + '\n');
    const before = git(dir, 'rev-parse', 'HEAD');
    const scripts = path.join(__dirname, '..', 'scripts').replace(/\\/g, '/');
    assert.deepEqual(merge(dir), { text: 'land.js: bbbbbbbb (other work, land) holds .fankeel/land.lock — wait: node ' + scripts
        + '/wait.js --for bbbbbbbb --session ' + A + ', then run the same land.js merge again', code: 1 });
    assert.equal(git(dir, 'rev-parse', 'HEAD'), before);
});

test('a main checkout not on the land branch refuses the merge and names its branch @slow', () => {
    const { dir, wt } = started();
    edit(wt, 'one\ntwo\nTHREE\n');
    git(dir, 'checkout', '-q', '-b', 'side');
    const before = git(dir, 'rev-parse', 'HEAD');
    const res = merge(dir);
    assert.equal(res.code, 1);
    assert.match(res.text, /^land\.js: the main checkout is on side, not (main|master) — nothing merged$/);
    assert.equal(git(dir, 'rev-parse', 'HEAD'), before);
    assert.equal(landlog.readLock(dir), null);
});

test('resume prints each step and the next command, runs nothing, and says when there is no land-log @slow', () => {
    const { dir, wt } = started();
    edit(wt, 'one\ntwo\nTHREE\n');
    assert.match(resume(dir).text, /^no land-log for task-\d{8}T\d{6}$/);
    assert.equal(resume(dir).code, 0);
    assert.equal(merge(dir).code, 0);
    const head = git(dir, 'rev-parse', 'HEAD');
    const lines = resume(dir).text.split('\n');
    assert.deepEqual(lines.slice(0, 5), ['merge done ' + head, 'version pending', 'record pending', 'card pending', 'test pending']);
    assert.match(lines[5], /^next: node \S+\/version\.js <x\.y\.z> --session aaaaaaaa-1111-2222-3333-444444444444$/);
    assert.equal(lines.length, 6);
    const file = logOf(dir);
    landlog.begin(file, 'version', { from: '0.1.0', to: '0.2.0' });
    assert.equal(resume(dir).text.split('\n')[1], 'version begun 0.1.0 -> 0.2.0');
    assert.match(resume(dir).text, /\nnext: node \S+\/version\.js 0\.2\.0 --session /);
    landlog.done(file, 'version', { from: '0.1.0', to: '0.2.0' });
    landlog.done(file, 'record', { anchor: 'r-2026-11-14-aaaaaaaa' });
    landlog.done(file, 'card', { slug: 'task-x' });
    const waiting = resume(dir).text.split('\n');
    assert.deepEqual(waiting.slice(0, 5), ['merge done ' + head, 'version done 0.1.0 -> 0.2.0',
        'record done r-2026-11-14-aaaaaaaa', 'card done', 'test pending']);
    assert.match(waiting[5], /^next: node \S+\/land\.js release --session aaaaaaaa-1111-2222-3333-444444444444$/);
    landlog.done(file, 'test', { sha: head, tree: dir, ok: false, pass: 0, fail: 1 });
    assert.equal(resume(dir).text.split('\n')[4], 'test red ' + head.slice(0, 8));
    assert.match(resume(dir).text, /\nnext: node \S+\/land\.js release --session /);
    landlog.done(file, 'test', { sha: head, tree: dir, ok: true, pass: 1, fail: 0 });
    assert.deepEqual(resume(dir).text.split('\n').slice(4), ['test done ' + head.slice(0, 8) + ' green', 'next: none']);
    assert.equal(git(dir, 'rev-parse', 'HEAD'), head);
});

test('resume reads a record filed before the merge from the registry entry @slow', () => {
    const { dir, wt } = started();
    edit(wt, 'one\ntwo\nTHREE\n');
    registry.update(dir, A, (d) => { d.record = { anchor: 'r-2026-11-14-aaaaaaaa', file: 'docs/r.md' }; });
    assert.equal(merge(dir).code, 0);
    assert.equal(resume(dir).text.split('\n')[2], 'record done r-2026-11-14-aaaaaaaa');
});

test('a repository with master and no main merges the task branch into master @slow', () => {
    const { dir, wt } = started();
    git(dir, 'branch', '-m', git(dir, 'rev-parse', '--abbrev-ref', 'HEAD'), 'master');
    edit(wt, 'one\ntwo\nTHREE\n');
    const res = merge(dir);
    assert.equal(res.code, 0, res.text);
    assert.equal(git(dir, 'rev-parse', '--abbrev-ref', 'HEAD'), 'master');
    assert.equal(git(dir, 'rev-list', '--parents', '-n', '1', 'HEAD').split(' ').length, 3, 'a merge commit on master');
});

const LAND = path.join(__dirname, '..', 'scripts', 'land.js');
function cli(dir, verb) {
    const r = require('node:child_process').spawnSync(process.execPath, [LAND, verb, '--session', A, '--root', dir],
        { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: CFG }) });
    return { code: r.status, out: r.stdout + r.stderr };
}

test('a land-log that cannot be read exits 1 naming the file, and no other error gets that line @slow', () => {
    const { dir } = started();
    const file = logOf(dir);
    fs.mkdirSync(file, { recursive: true });
    const bad = cli(dir, 'resume');
    assert.equal(bad.code, 1);
    assert.ok(bad.out.includes('land.js: cannot read the land-log ' + file), bad.out);
    fs.rmSync(file, { recursive: true });
    // A lock path that is a directory fails in takeLock's unlink, a coded fs error that is not a land-log read.
    fs.mkdirSync(landlog.lockPath(dir), { recursive: true });
    const other = cli(dir, 'merge');
    assert.notEqual(other.code, 0);
    assert.doesNotMatch(other.out, /cannot read the land-log/);
    assert.match(other.out, /EPERM|EISDIR|EACCES|ENOTEMPTY/);
});
