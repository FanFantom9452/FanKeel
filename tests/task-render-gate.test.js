'use strict';

// docs/90-agent/plans/2026-10-15-render-gate-design.md §1: with no plan there
// is no ledger to refuse a page change, so `stage` leaving build does.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');
const { answerGate } = require('./gate-answered.js');
const { A, CONF, run, atBuild, gitIn, pageRepo, commitFile, startAt } = require('./task-render-gate-shared.js');

test('leaving build with no plan, a claimed page with no render verdict is refused, naming both ways through', () => {
    const dir = atBuild('build,verify', ['site/index.html', 'lib/x.js']);
    const { out, code } = run(dir, ['stage', 'verify', '--session', A]);
    assert.equal(code, 1, out);
    assert.match(out, /home/);
    assert.match(out, /site\/index\.html/);
    assert.doesNotMatch(out, /lib\/x\.js/);
    assert.match(out, /--render <file>/);
    assert.doesNotMatch(out, /render skipped/);
    assert.equal(registry.readSession(dir, A).stage, 'build');
});

test('--render passes only a file whose first non-blank line is disposition: ship', () => {
    const dir = atBuild('build,verify', ['site/index.html']);
    fs.writeFileSync(path.join(dir, 'fix.md'), 'disposition: fix\n- site/index.html:3 — overlap\n');
    fs.writeFileSync(path.join(dir, 'ship.md'), '\n\ndisposition: ship\nquality: ship\n');
    assert.equal(run(dir, ['stage', 'verify', '--render', 'missing.md', '--session', A]).code, 1);
    const fixed = run(dir, ['stage', 'verify', '--render', 'fix.md', '--session', A]);
    assert.equal(fixed.code, 1);
    assert.match(fixed.out, /disposition: ship/);
    const shipped = run(dir, ['stage', 'verify', '--render', 'ship.md', '--session', A]);
    assert.equal(shipped.code, 0, shipped.out);
    assert.equal(registry.readSession(dir, A).stage, 'verify');
});

test('a claimed detected-UI file that no src names is refused naming (detected UI)', () => {
    const dir = atBuild('build,verify', ['style/a.css']);
    const { out, code } = run(dir, ['stage', 'verify', '--session', A]);
    assert.equal(code, 1, out);
    assert.match(out, /\(detected UI\)/);
    assert.match(out, /style\/a\.css/);
    assert.equal(registry.readSession(dir, A).stage, 'build');
});

test('a note reading Ruling: render skipped — <why> no longer lets a page change through', () => {
    const dir = atBuild('build,verify', ['site/index.html']);
    run(dir, ['note', 'Ruling: render skipped — tuned live with the user', '--session', A]);
    const { out, code } = run(dir, ['stage', 'verify', '--session', A]);
    assert.equal(code, 1, out);
    assert.doesNotMatch(out, /render skipped/);
});

test('a route with plan, a claim outside every src, and a project with no render.json are not checked @slow', () => {
    assert.equal(run(atBuild('plan,build,verify', ['site/index.html']), ['stage', 'verify', '--session', A]).code, 0);
    assert.equal(run(atBuild('build,verify', ['lib/x.js']), ['stage', 'verify', '--session', A]).code, 0);
    const bare = atBuild('build,verify', ['site/index.html']);
    fs.unlinkSync(path.join(bare, '.fankeel', 'render.json'));
    assert.equal(run(bare, ['stage', 'verify', '--session', A]).code, 0);
});

// 2026-11-30-why-paused-unstable judgement: a fix round after verify sent the
// task back runs no ledger complete, so a route with plan left build unchecked.
test('a route with plan, back from verify, leaving build with a page change and no render verdict is refused', () => {
    const dir = atBuild('plan,build,verify', ['site/index.html']);
    assert.equal(run(dir, ['stage', 'verify', '--session', A]).code, 0);
    assert.equal(run(dir, ['stage', 'build', '--session', A]).code, 0);
    const back = run(dir, ['stage', 'verify', '--session', A]);
    assert.equal(back.code, 1, back.out);
    assert.match(back.out, /site\/index\.html/);
    assert.match(back.out, /--render <file>/);
    assert.equal(registry.readSession(dir, A).stage, 'build');
    fs.writeFileSync(path.join(dir, 'ship.md'), 'disposition: ship\nquality: ship\n');
    assert.equal(run(dir, ['stage', 'verify', '--render', 'ship.md', '--session', A]).code, 0);
});

test('a render.json that cannot be read or parsed refuses rather than skipping the check', () => {
    const broken = atBuild('build,verify', ['site/index.html']);
    fs.writeFileSync(path.join(broken, '.fankeel', 'render.json'), '{ not json');
    const parsed = run(broken, ['stage', 'verify', '--session', A]);
    assert.equal(parsed.code, 1, parsed.out);
    assert.match(parsed.out, /render\.json/);
    const unread = atBuild('build,verify', ['site/index.html']);
    fs.unlinkSync(path.join(unread, '.fankeel', 'render.json'));
    fs.mkdirSync(path.join(unread, '.fankeel', 'render.json'));
    const read = run(unread, ['stage', 'verify', '--session', A]);
    assert.equal(read.code, 1, read.out);
    assert.match(read.out, /render\.json/);
    assert.equal(registry.readSession(unread, A).stage, 'build');
});

test('a --render file is checked whenever it is given, on a task that touched no page too', () => {
    const dir = atBuild('build,verify', ['lib/x.js']);
    fs.writeFileSync(path.join(dir, 'fix.md'), 'disposition: fix\n');
    const { out, code } = run(dir, ['stage', 'verify', '--render', 'fix.md', '--session', A]);
    assert.equal(code, 1, out);
    assert.match(out, /first line is not `disposition: ship`/);
    assert.equal(registry.readSession(dir, A).stage, 'build');
});

test('src is matched against the claims inside the project only, relative to it', () => {
    const dir = tmp('fankeel-render-gate-');
    fs.mkdirSync(path.join(dir, 'app', '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'app', '.fankeel', 'render.json'), JSON.stringify({
        pages: [{ name: 'home', url: 'site/index.html', src: ['**/*.html'] }],
        roles: [{ name: 'guest' }],
    }));
    run(dir, ['start', '--session', A, '--task', 'a page task', '--route', 'build,verify', '--project', 'app']);
    registry.addClaim(dir, A, 'other/index.html');
    assert.equal(run(dir, ['stage', 'verify', '--session', A]).code, 0, 'a claim outside the project');
    run(dir, ['stage', 'build', '--session', A]);
    registry.addClaim(dir, A, 'app/site/index.html');
    const { out, code } = run(dir, ['stage', 'verify', '--session', A]);
    assert.equal(code, 1, out);
    assert.match(out, /\(site\/index\.html\)/);
});

// The worktree is a checkout, and `.fankeel/` is version-controlled, so it
// carries its own render.json: the nearest one to the claim.
test('a worktree claim is read relative to its worktree', () => {
    const dir = atBuild('build,verify', []);
    fs.mkdirSync(path.join(dir, '.fankeel', 'worktrees', 'aaaaaaaa', '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', 'worktrees', 'aaaaaaaa', '.fankeel', 'render.json'), CONF);
    registry.update(dir, A, (d) => { d.worktree = { path: '.fankeel/worktrees/aaaaaaaa', branch: 'fk/aaaaaaaa' }; });
    registry.addClaim(dir, A, '.fankeel/worktrees/aaaaaaaa/site/index.html');
    const { out, code } = run(dir, ['stage', 'verify', '--session', A]);
    assert.equal(code, 1, out);
    assert.match(out, /site\/index\.html/);
});

// Fix round (verify): claims are capped and the oldest evicted, so a page the
// task changed is read from git as well — what it committed since it started
// and what it left uncommitted — whether or not a claim still names it.
test('a neighbour\'s page commit in the shared main tree does not refuse a task that claims no page @slow', () => {
    const dir = pageRepo();
    commitFile(dir, 'base.txt');
    startAt(dir);
    commitFile(dir, 'site/index.html');
    fs.writeFileSync(path.join(dir, 'site', 'other.html'), 'neighbour\n');
    const { out, code } = run(dir, ['stage', 'verify', '--session', A]);
    assert.equal(code, 0, out);
});

test('a page committed since the task started, claimed or not, in its own checkout is refused @slow', () => {
    const { dir, wt } = inWorktree();
    commitFile(wt, 'site/index.html');
    const { out, code } = runIn(dir, wt, ['stage', 'verify', '--session', A]);
    assert.equal(code, 1, out);
    assert.match(out, /site\/index\.html/);
});

test('a page left uncommitted and not claimed in its own checkout is refused @slow', () => {
    const { dir, wt } = inWorktree();
    fs.mkdirSync(path.join(wt, 'site'), { recursive: true });
    fs.writeFileSync(path.join(wt, 'site', 'index.html'), 'new\n');
    const { out, code } = runIn(dir, wt, ['stage', 'verify', '--session', A]);
    assert.equal(code, 1, out);
    assert.match(out, /site\/index\.html/);
});

test('a page committed before the task started and not touched since is not refused @slow', () => {
    const dir = pageRepo();
    const past = new Date(Date.now() - 3600e3).toISOString();
    commitFile(dir, 'site/index.html', { GIT_COMMITTER_DATE: past, GIT_AUTHOR_DATE: past });
    gitIn(dir, ['add', '-A']);
    gitIn(dir, ['commit', '-qm', 'base'], { GIT_COMMITTER_DATE: past, GIT_AUTHOR_DATE: past });
    startAt(dir);
    const { out, code } = run(dir, ['stage', 'verify', '--session', A]);
    assert.equal(code, 0, out);
});

// A session opened inside a `.claude/worktrees/<name>` checkout records no
// worktree of its own, so the log and status were read in the main tree, which
// holds other sessions' page commits.
function runIn(root, cwd, args) {
    answerGate(root, args);
    const cfg = path.join(root, 'cfg');
    try {
        return { out: execFileSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'task.js'), ...args, '--root', root, '--claude-dir', cfg],
            { cwd, encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) }), code: 0 };
    } catch (e) {
        return { out: String(e.stdout || ''), code: e.status };
    }
}

function inWorktree() {
    const dir = pageRepo();
    commitFile(dir, 'base.txt');
    gitIn(dir, ['add', '-A']);
    gitIn(dir, ['commit', '-qm', 'base']);
    const wt = path.join(dir, '.claude', 'worktrees', 'nice-x');
    gitIn(dir, ['worktree', 'add', '-q', '--detach', wt]);
    startAt(dir);
    return { dir, wt };
}

test('a session in a .claude/worktrees checkout is not refused for the main tree\'s page commits @slow', () => {
    const { dir, wt } = inWorktree();
    commitFile(dir, 'site/index.html');
    const { out, code } = runIn(dir, wt, ['stage', 'verify', '--session', A]);
    assert.equal(code, 0, out);
});

test('a session in a .claude/worktrees checkout is still refused for its own page change @slow', () => {
    const { dir, wt } = inWorktree();
    fs.mkdirSync(path.join(wt, 'site'), { recursive: true });
    fs.writeFileSync(path.join(wt, 'site', 'index.html'), 'new\n');
    const { out, code } = runIn(dir, wt, ['stage', 'verify', '--session', A]);
    assert.equal(code, 1, out);
});
