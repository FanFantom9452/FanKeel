'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const { sweep, sweepLines, worktreeLine } = require('../scripts/residue.js');
const tmp = require('./tmp.js');

const HOUR = 3600000;
const later = () => Date.now() + 25 * HOUR;
const key = (p) => {
    let r = path.resolve(p);
    try { r = fs.realpathSync.native(r); } catch (e) { /* gone */ }
    return process.platform === 'win32' ? r.toLowerCase() : r;
};

// Every sweep here runs with the temp directory pointed at a scratch one: sweep
// deletes old fankeel-* temp directories, and the machine's own are not ours.
function inTemp(dir, fn) {
    const names = ['TEMP', 'TMP', 'TMPDIR'];
    const saved = names.map((k) => process.env[k]);
    for (const k of names) process.env[k] = dir;
    try { return fn(); } finally {
        names.forEach((k, i) => { if (saved[i] === undefined) delete process.env[k]; else process.env[k] = saved[i]; });
    }
}

function repo() {
    const root = tmp('fankeel-gc-');
    const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
    git('init', '-q');
    git('config', 'user.email', 't@example.com');
    git('config', 'user.name', 'T');
    fs.writeFileSync(path.join(root, '.gitignore'), '.claude/worktrees/\n.fankeel/\nnode_modules\n');
    fs.writeFileSync(path.join(root, 'base.txt'), 'base\n');
    git('add', '-A');
    git('commit', '-qm', 'first');
    return { root, git };
}

function agent(r, name, file) {
    const where = path.join(r.root, '.claude', 'worktrees', name);
    r.git('worktree', 'add', '-q', '-b', 'worktree-' + name, where);
    fs.writeFileSync(path.join(where, file), name);
    execFileSync('git', ['add', '-A'], { cwd: where });
    execFileSync('git', ['commit', '-qm', name], { cwd: where });
    return { where, sha: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: where, encoding: 'utf8' }).trim() };
}

function fk(r, id, active) {
    const where = path.join(r.root, '.fankeel', 'worktrees', id);
    r.git('worktree', 'add', '-q', '-b', 'fk/' + id, where);
    const sessions = path.join(r.root, '.fankeel', 'sessions');
    fs.mkdirSync(sessions, { recursive: true });
    fs.writeFileSync(path.join(sessions, id + '-0000-4000-8000-000000000001.json'), JSON.stringify({
        task: 't', stage: 'build', active, worktree: { path: '.fankeel/worktrees/' + id, branch: 'fk/' + id },
    }) + '\n');
    return where;
}

function junction(target, link) {
    if (process.platform === 'win32') execFileSync('cmd', ['/c', 'mklink', '/J', link, target], { stdio: 'ignore' });
    else fs.symlinkSync(target, link, 'dir');
}

// The design's verification list (a)-(f), in one repository.
function world() {
    const r = repo();
    const a = fk(r, 'aaaaaaaa', false);
    const b = fk(r, 'bbbbbbbb', true);
    const tmpBase = tmp('fankeel-gc-tmp-');
    const c = path.join(tmpBase, 'fankeel-ab-pin-x', 'wt');
    fs.mkdirSync(path.dirname(c), { recursive: true });
    r.git('worktree', 'add', '-q', '--detach', c);
    r.git('worktree', 'lock', '--reason', 'initializing', c);
    const stray = path.join(tmpBase, 'fankeel-base-y');
    fs.mkdirSync(path.join(stray, 'tree'), { recursive: true });
    fs.writeFileSync(path.join(stray, 'tree', '.git'), 'gitdir: ' + path.join(r.root, '.git', 'worktrees', 'tree') + '\n');
    const foreign = path.join(tmpBase, 'fankeel-base-z');
    fs.mkdirSync(foreign);
    fs.writeFileSync(path.join(foreign, 'x.txt'), 'another checkout');
    const d = agent(r, 'agent-d', 'd.txt');
    r.git('cherry-pick', '--no-commit', d.sha);
    fs.appendFileSync(path.join(r.root, 'd.txt'), '\nadded on the way in\n');
    r.git('add', '-A');
    r.git('commit', '-q', '-C', d.sha);
    const e = agent(r, 'agent-e', 'e.txt');
    r.git('cherry-pick', e.sha);
    const outside = tmp('fankeel-gc-outside-');
    fs.writeFileSync(path.join(outside, 'keep.txt'), 'keep');
    junction(outside, path.join(e.where, 'node_modules'));
    const f = path.join(r.root, '.fankeel', 'worktrees', 'ffffffff');
    fs.mkdirSync(f, { recursive: true });
    fs.writeFileSync(path.join(f, 'left.txt'), 'x');
    return { r, a, b, c, stray, foreign, d: d.where, e: e.where, f, outside, tmpBase };
}

const branchesOf = (list) => list.filter((n) => !path.isAbsolute(n)).sort();
const pathsOf = (list) => list.filter((n) => path.isAbsolute(n)).map(key).sort();

test('dryRun names what sweep would take and takes nothing @slow', () => {
    const w = world();
    const result = inTemp(w.tmpBase, () => sweep(w.r.root, { now: later(), dryRun: true }));
    assert.deepEqual(branchesOf(result.removed), ['fk/aaaaaaaa', 'worktree-agent-d', 'worktree-agent-e']);
    assert.deepEqual(pathsOf(result.removed), [key(w.c)]);
    assert.deepEqual(pathsOf(result.orphans), [key(w.f), key(w.stray)].sort());
    for (const p of [w.a, w.b, w.c, w.d, w.e, w.f, w.stray, w.foreign]) assert.equal(fs.existsSync(p), true, p + ' survives a dry run');
    assert.match(w.r.git('branch', '--list', 'fk/aaaaaaaa'), /fk\/aaaaaaaa/);
    assert.match(w.r.git('worktree', 'list', '--porcelain'), /locked/);
});

test('sweep takes the stood-down fk tree, the old temp tree, the re-hashed and junctioned agent trees and the orphans @slow', () => {
    const w = world();
    const result = inTemp(w.tmpBase, () => sweep(w.r.root, { now: later() }));
    for (const p of [w.a, w.c, path.dirname(w.c), w.d, w.e, w.f, w.stray]) assert.equal(fs.existsSync(p), false, p + ' is gone');
    assert.equal(fs.existsSync(w.b), true, 'a live session keeps its tree');
    assert.equal(fs.existsSync(w.foreign), true, 'a temp directory no .git ties to this repo is not ours');
    assert.equal(fs.readFileSync(path.join(w.outside, 'keep.txt'), 'utf8'), 'keep', 'the junction target survives');
    assert.equal(w.r.git('branch', '--list', 'fk/aaaaaaaa'), '');
    assert.match(w.r.git('branch', '--list', 'fk/bbbbbbbb'), /fk\/bbbbbbbb/);
    const why = Object.fromEntries(result.kept.map((k) => [k.name, k.why]));
    assert.equal(why['fk/bbbbbbbb'], 'session bbbbbbbb 還在');
    const entry = JSON.parse(fs.readFileSync(path.join(w.r.root, '.fankeel', 'sessions', 'aaaaaaaa-0000-4000-8000-000000000001.json'), 'utf8'));
    assert.equal(entry.worktree.path, '.fankeel/worktrees/aaaaaaaa', 'sweep never writes another session\'s entry');
});

test('a temp tree under a day old is kept @slow', () => {
    const w = world();
    const result = inTemp(w.tmpBase, () => sweep(w.r.root, { now: Date.now() + 3 * HOUR }));
    assert.equal(fs.existsSync(w.c), true);
    assert.ok(result.kept.some((k) => key(k.name) === key(w.c) && /24 hours/.test(k.why)));
});

// Every path under `dir`, then `dir` itself, set back by `ms`.
function age(dir, ms) {
    const at = new Date(Date.now() - ms);
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) age(full, ms);
        else fs.utimesSync(full, at, at);
    }
    fs.utimesSync(dir, at, at);
}

// drive.js and suite.js may build a temp tree from a commit days old: a HEAD
// two days old, every path in the tree aged three.
function oldTemp() {
    const r = repo();
    const tmpBase = tmp('fankeel-gc-tmp-');
    const wt = path.join(tmpBase, 'fankeel-drive-plugin-1-1');
    r.git('worktree', 'add', '-q', '--detach', wt);
    const old = new Date(Date.now() - 48 * HOUR).toISOString();
    execFileSync('git', ['commit', '-q', '--allow-empty', '-m', 'old'], { cwd: wt, env: { ...process.env, GIT_AUTHOR_DATE: old, GIT_COMMITTER_DATE: old } });
    age(wt, 72 * HOUR);
    return { r, wt, tmpBase };
}

test('an old temp tree nobody touched is removed @slow', () => {
    const t = oldTemp();
    const result = inTemp(t.tmpBase, () => sweep(t.r.root));
    assert.deepEqual(pathsOf(result.removed), [key(t.wt)]);
    assert.equal(fs.existsSync(t.wt), false);
});

test('an old temp tree with a file modified within two hours is kept @slow', () => {
    const t = oldTemp();
    fs.writeFileSync(path.join(t.wt, 'running.txt'), 'in use\n');
    const result = inTemp(t.tmpBase, () => sweep(t.r.root));
    assert.equal(fs.existsSync(path.join(t.wt, 'running.txt')), true);
    assert.ok(result.kept.some((k) => key(k.name) === key(t.wt) && /modified in the last two hours: running\.txt$/.test(k.why)), JSON.stringify(result.kept));
});

test('an old temp tree created under a day ago is kept @slow', () => {
    const t = oldTemp();
    const now = new Date();
    fs.utimesSync(path.join(t.wt, '.git'), now, now);
    const result = inTemp(t.tmpBase, () => sweep(t.r.root));
    assert.equal(fs.existsSync(t.wt), true);
    assert.ok(result.kept.some((k) => key(k.name) === key(t.wt) && /created under 24 hours ago/.test(k.why)), JSON.stringify(result.kept));
});

test('a landed commit amended afterwards, same author, date and subject, still holds work @slow', () => {
    const r = repo();
    const a = agent(r, 'agent-amend', 'm.txt');
    r.git('cherry-pick', a.sha);
    fs.appendFileSync(path.join(a.where, 'm.txt'), '\nthe fix that came later\n');
    execFileSync('git', ['add', '-A'], { cwd: a.where });
    execFileSync('git', ['commit', '-q', '--amend', '--no-edit'], { cwd: a.where });
    const result = inTemp(tmp('fankeel-gc-tmp-'), () => sweep(r.root, { now: later() }));
    assert.equal(fs.existsSync(a.where), true);
    assert.equal(Object.fromEntries(result.kept.map((k) => [k.name, k.why]))['worktree-agent-amend'], 'holds commits HEAD lacks');
    assert.match(r.git('branch', '--list', 'worktree-agent-amend'), /worktree-agent-amend/);
});

// agent() for a tracked file: `-a` commits a deletion, where agent()'s `add -A` is for a new one.
function edit(r, name, file, body) {
    const where = path.join(r.root, '.claude', 'worktrees', name);
    r.git('worktree', 'add', '-q', '-b', 'worktree-' + name, where);
    fs.writeFileSync(path.join(where, file), body);
    execFileSync('git', ['commit', '-qam', name], { cwd: where });
    return { where, sha: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: where, encoding: 'utf8' }).trim() };
}

test('a landed commit amended afterwards to delete one more line still holds work @slow', () => {
    const r = repo();
    fs.writeFileSync(path.join(r.root, 'del.txt'), 'a\nb\nc\n');
    r.git('add', '-A');
    r.git('commit', '-qm', 'del');
    const a = edit(r, 'agent-del', 'del.txt', 'b\nc\n');
    r.git('cherry-pick', a.sha);
    fs.writeFileSync(path.join(a.where, 'del.txt'), 'c\n');
    execFileSync('git', ['commit', '-qa', '--amend', '--no-edit'], { cwd: a.where });
    const result = inTemp(tmp('fankeel-gc-tmp-'), () => sweep(r.root, { now: later() }));
    assert.equal(fs.existsSync(a.where), true);
    assert.equal(Object.fromEntries(result.kept.map((k) => [k.name, k.why]))['worktree-agent-del'], 'holds commits HEAD lacks');
});

test('a deletions-only commit cherry-picked unchanged past moved context counts as landed @slow', () => {
    const r = repo();
    fs.writeFileSync(path.join(r.root, 'ctx.txt'), 'one\ntwo\nthree\nfour\nfive\n');
    r.git('add', '-A');
    r.git('commit', '-qm', 'ctx');
    const a = edit(r, 'agent-cut', 'ctx.txt', 'one\ntwo\nfour\nfive\n');
    fs.writeFileSync(path.join(r.root, 'ctx.txt'), 'ONE\ntwo\nthree\nfour\nfive\n');
    r.git('commit', '-qam', 'main moved the context');
    r.git('cherry-pick', a.sha);
    assert.match(r.git('cherry', 'HEAD', 'worktree-agent-cut'), /^\+ /, 'git cherry alone does not see it landed');
    const result = inTemp(tmp('fankeel-gc-tmp-'), () => sweep(r.root, { now: later() }));
    assert.ok(result.removed.includes('worktree-agent-cut'), JSON.stringify(result));
    assert.equal(fs.existsSync(a.where), false);
});

test('a cherry-pick whose context moved but whose lines are the same counts as landed @slow', () => {
    const r = repo();
    fs.writeFileSync(path.join(r.root, 'ctx.txt'), 'one\ntwo\nthree\nfour\nfive\n');
    r.git('add', '-A');
    r.git('commit', '-qm', 'ctx');
    const where = path.join(r.root, '.claude', 'worktrees', 'agent-ctx');
    r.git('worktree', 'add', '-q', '-b', 'worktree-agent-ctx', where);
    fs.writeFileSync(path.join(where, 'ctx.txt'), 'one\ntwo\nTHREE\nfour\nfive\n');
    execFileSync('git', ['commit', '-qam', 'agent-ctx'], { cwd: where });
    const sha = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: where, encoding: 'utf8' }).trim();
    fs.writeFileSync(path.join(r.root, 'ctx.txt'), 'ONE\ntwo\nthree\nfour\nfive\n');
    r.git('commit', '-qam', 'main moved the context');
    r.git('cherry-pick', sha);
    assert.match(r.git('cherry', 'HEAD', 'worktree-agent-ctx'), /^\+ /, 'git cherry alone does not see it landed');
    const result = inTemp(tmp('fankeel-gc-tmp-'), () => sweep(r.root, { now: later() }));
    assert.ok(result.removed.includes('worktree-agent-ctx'), JSON.stringify(result));
    assert.equal(fs.existsSync(where), false);
});

test('a commit landed under a new author date is still work HEAD lacks @slow', () => {
    const r = repo();
    const a = agent(r, 'agent-redo', 'r.txt');
    fs.writeFileSync(path.join(r.root, 'r.txt'), 'redone\n');
    r.git('add', '-A');
    execFileSync('git', ['commit', '-qm', 'agent-redo'], { cwd: r.root, env: { ...process.env, GIT_AUTHOR_DATE: '2001-01-01T00:00:00Z' } });
    const result = inTemp(tmp('fankeel-gc-tmp-'), () => sweep(r.root, { now: later() }));
    assert.equal(fs.existsSync(a.where), true);
    assert.match(Object.fromEntries(result.kept.map((k) => [k.name, k.why]))['worktree-agent-redo'], /commits HEAD lacks/);
});

test('a temp parent that will not delete is said as kept @slow', () => {
    const r = repo();
    const tmpBase = tmp('fankeel-gc-tmp-');
    const top = path.join(tmpBase, 'fankeel-ab-pin-q');
    const wt = path.join(top, 'wt');
    fs.mkdirSync(top);
    r.git('worktree', 'add', '-q', '--detach', wt);
    // Fails only the parent's delete, the same on every platform: a held handle
    // or a read-only entry would block it on one OS and not another.
    const rmSync = fs.rmSync;
    fs.rmSync = (p, o) => {
        if (key(p) === key(top)) throw Object.assign(new Error('EBUSY'), { code: 'EBUSY' });
        return rmSync(p, o);
    };
    let result;
    try { result = inTemp(tmpBase, () => sweep(r.root, { now: later() })); } finally { fs.rmSync = rmSync; }
    assert.equal(fs.existsSync(wt), false);
    assert.deepEqual(pathsOf(result.removed), [key(wt)]);
    assert.ok(result.kept.some((k) => key(k.name) === key(top) && k.why === 'temp parent could not be deleted'), JSON.stringify(result.kept));
});

function claudeBranch(r, name) {
    r.git('checkout', '-q', '-b', name);
    fs.writeFileSync(path.join(r.root, 'g.txt'), 'g\n');
    r.git('add', '-A');
    r.git('commit', '-qm', name);
    const sha = r.git('rev-parse', 'HEAD');
    r.git('checkout', '-q', '-');
    r.git('cherry-pick', sha);
}

test('a landed claude/* branch quiet a day is listed to confirm and never deleted @slow', () => {
    const w = world();
    claudeBranch(w.r, 'claude/x');
    const fresh = inTemp(w.tmpBase, () => sweep(w.r.root, { dryRun: true }));
    assert.deepEqual(fresh.confirm, [], 'a branch touched within a day is not asked about');
    const dry = inTemp(w.tmpBase, () => sweep(w.r.root, { now: later(), dryRun: true }));
    assert.deepEqual(dry.confirm, [{ branch: 'claude/x', worktree: null }]);
    const lines = sweepLines(dry, { dryRun: true });
    assert.ok(lines.some((l) => l.startsWith('would sweep ')), lines.join('\n'));
    assert.ok(lines.some((l) => l.startsWith('would delete 2 orphaned directory(ies): ')), lines.join('\n'));
    assert.ok(lines.includes('confirm claude/x - — 已落地、24 小時沒動，land 時問'), lines.join('\n'));
    const result = inTemp(w.tmpBase, () => sweep(w.r.root, { now: later() }));
    assert.deepEqual(result.confirm, [{ branch: 'claude/x', worktree: null }]);
    assert.match(w.r.git('branch', '--list', 'claude/x'), /claude\/x/, 'sweep never deletes claude/*');
});

test('idle counts registered trees no live entry points at, quiet two hours @slow', () => {
    const w = world();
    assert.equal(inTemp(w.tmpBase, () => sweep(w.r.root, { dryRun: true })).idle, 0, 'everything was just touched');
    assert.equal(inTemp(w.tmpBase, () => sweep(w.r.root, { now: later(), dryRun: true })).idle, 4, 'a, c, d, e — b is live');
    assert.equal(inTemp(w.tmpBase, () => sweep(w.r.root, { now: later() })).idle, 0, 'what was idle was taken');
});

test('idle does not count an fk tree whose live session entry names no worktree @slow', () => {
    const r = repo();
    const where = path.join(r.root, '.fankeel', 'worktrees', 'cccccccc');
    r.git('worktree', 'add', '-q', '-b', 'fk/cccccccc', where);
    const sessions = path.join(r.root, '.fankeel', 'sessions');
    fs.mkdirSync(sessions, { recursive: true });
    fs.writeFileSync(path.join(sessions, 'cccccccc-0000-4000-8000-000000000001.json'), JSON.stringify({ task: 't', stage: 'build', active: true }) + '\n');
    const result = inTemp(tmp('fankeel-gc-tmp-'), () => sweep(r.root, { now: later(), dryRun: true }));
    assert.equal(result.idle, 0, 'the branch id8 ties the tree to a live session');
    assert.deepEqual(result.removed, []);
});

test('confirm: false runs no git for claude/* branches and returns confirm [] @slow', () => {
    const w = world();
    claudeBranch(w.r, 'claude/x');
    // residue.js takes execFileSync at require time: a fresh copy sees the spy.
    const cp = require('node:child_process');
    const orig = cp.execFileSync;
    const calls = [];
    cp.execFileSync = function (file, args, ...rest) { calls.push(args || []); return orig.call(this, file, args, ...rest); };
    const id = require.resolve('../scripts/residue.js');
    const cached = require.cache[id];
    let spied;
    try { delete require.cache[id]; spied = require(id); } finally { cp.execFileSync = orig; require.cache[id] = cached; }
    const named = () => calls.some((a) => a.includes('claude/x'));
    const asked = inTemp(w.tmpBase, () => spied.sweep(w.r.root, { now: later(), dryRun: true }));
    assert.deepEqual(asked.confirm, [{ branch: 'claude/x', worktree: null }]);
    assert.equal(named(), true, 'the default still reads claude/*');
    calls.length = 0;
    const quiet = inTemp(w.tmpBase, () => spied.sweep(w.r.root, { now: later(), dryRun: true, confirm: false }));
    assert.deepEqual(quiet.confirm, []);
    assert.equal(named(), false, calls.map((a) => a.join(' ')).join('\n'));
    assert.equal(quiet.idle, asked.idle);
});

test('a registered tree whose directory is gone is counted clearable, then taken and no longer idle @slow', () => {
    const r = repo();
    const where = path.join(r.root, '.fankeel', 'worktrees', 'gggggggg');
    r.git('worktree', 'add', '-q', '-b', 'fk/gggggggg', where);
    fs.rmSync(where, { recursive: true, force: true });
    const base = tmp('fankeel-gc-tmp-');
    const dry = inTemp(base, () => sweep(r.root, { now: later(), dryRun: true }));
    assert.equal(dry.idle, 1);
    assert.deepEqual(pathsOf(dry.removed), [key(where)]);
    assert.match(r.git('worktree', 'list', '--porcelain'), /gggggggg/, 'a dry run takes nothing');
    const result = inTemp(base, () => sweep(r.root, { now: later() }));
    assert.deepEqual(result.removed, dry.removed, 'the dry run named what the sweep took');
    assert.equal(result.idle, 0);
    assert.doesNotMatch(r.git('worktree', 'list', '--porcelain'), /gggggggg/);
    assert.equal(inTemp(base, () => sweep(r.root, { now: later() })).idle, 0, 'the count stays down');
});

test('worktreeLine prints idle and clearable, and the limit only past it', () => {
    const r = (idle, removed, orphans) => ({ removed, kept: [{ name: 'fk/bbbbbbbb', why: 'session bbbbbbbb 還在' }], orphans, confirm: [], idle });
    assert.equal(worktreeLine(r(0, [], []), 10), null);
    assert.equal(worktreeLine(r(3, ['fk/aaaaaaaa'], ['x']), 10), 'worktrees: 3 閒置 (2 可清 — residue.js --sweep)');
    assert.equal(worktreeLine(r(10, [], []), 10), 'worktrees: 10 閒置 (0 可清 — residue.js --sweep)');
    assert.equal(worktreeLine(r(11, [], []), 10), 'worktrees: 11 閒置 (0 可清 — residue.js --sweep) — 超過 worktree.limit 10');
});

test('residue.js --dry-run says what it keeps, deletes nothing and exits 0 @slow', () => {
    const w = world();
    const env = { ...process.env, TEMP: w.tmpBase, TMP: w.tmpBase, TMPDIR: w.tmpBase };
    const run = spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'residue.js'), '--dry-run', '--root', w.r.root], { encoding: 'utf8', env });
    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stdout, /kept fk\/bbbbbbbb — session bbbbbbbb 還在/);
    for (const p of [w.a, w.b, w.c, w.d, w.e, w.f]) assert.equal(fs.existsSync(p), true, p);
});
