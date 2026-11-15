'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { baseOf, gap, unpushed, line, over } = require('../lib/branchgap.js');
const profile = require('../lib/profile.js');

const DAY = 24 * 3600e3;
const NOW = Date.UTC(2026, 10, 16, 12, 0, 0);

function repo(branch = 'main') {
    const dir = tmp('fankeel-branchgap-');
    const g = (...a) => execFileSync('git', a, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    g('init', '-q', '-b', branch);
    g('config', 'user.name', 't');
    g('config', 'user.email', 't@t');
    g('config', 'commit.gpgsign', 'false');
    const commit = (name, at) => {
        fs.writeFileSync(path.join(dir, name), name);
        g('add', name);
        const when = Math.floor(at / 1000) + ' +0000';
        execFileSync('git', ['commit', '-q', '--no-verify', '-m', name], {
            cwd: dir, stdio: 'ignore', env: { ...process.env, GIT_AUTHOR_DATE: when, GIT_COMMITTER_DATE: when },
        });
    };
    return { dir, g, commit };
}

// The design's fixture: main 2 commits, feat/x 3 off it, main 1 more, back on feat/x.
function forked() {
    const r = repo();
    r.commit('m1', NOW - 20 * DAY);
    r.commit('m2', NOW - 10 * DAY);
    r.g('switch', '-q', '-c', 'feat/x');
    r.commit('f1', NOW - 8 * DAY - 3600e3);
    r.commit('f2', NOW - 5 * DAY);
    r.commit('f3', NOW - 1 * DAY);
    r.g('switch', '-q', 'main');
    r.commit('m3', NOW - 2 * DAY);
    r.g('switch', '-q', 'feat/x');
    return r;
}

test('gap on feat/x off main: ahead 3, behind 1, days from the oldest commit main lacks', () => {
    const r = forked();
    assert.deepEqual(gap(r.dir, NOW), { branch: 'feat/x', base: 'main', ahead: 3, behind: 1, days: 8, unpushed: 6, remotes: [] });
});

test('with no remote every commit is unpushed; with one, only what no remote holds', () => {
    const r = forked();
    assert.equal(unpushed(r.dir), 6);
    const bare = tmp('fankeel-branchgap-bare-');
    execFileSync('git', ['init', '-q', '--bare', bare], { stdio: 'ignore' });
    r.g('remote', 'add', 'origin', bare);
    r.g('push', '-q', 'origin', 'main');
    assert.equal(unpushed(r.dir), 3);
    const g = gap(r.dir, NOW);
    assert.deepEqual(g.remotes, ['origin']);
    assert.equal(g.unpushed, 3);
});

test('on the base branch ahead, behind and days are 0 and line drops the arrow', () => {
    const r = forked();
    r.g('switch', '-q', 'main');
    const g = gap(r.dir, NOW);
    assert.deepEqual([g.branch, g.base, g.ahead, g.behind, g.days], ['main', 'main', 0, 0, 0]);
    assert.equal(line(g), 'branch: main  沒推 6');
});

test('line prints the distance with two literal spaces, ? for what is unknown', () => {
    assert.equal(line(gap(forked().dir, NOW)), 'branch: feat/x → main  領先 3、落後 1、離開 8 天、沒推 6');
    assert.equal(line({ branch: 'x', base: null, ahead: 0, behind: 0, days: 0, unpushed: 2, remotes: [] }), 'branch: x → ?  領先 0、落後 0、離開 0 天、沒推 2');
    assert.equal(line({ branch: null, base: null, ahead: 0, behind: 0, days: 0, unpushed: null, remotes: [] }), 'branch: (detached) → ?  領先 0、落後 0、離開 0 天、沒推 ?');
    assert.equal(line(null), '');
});

test('a detached HEAD has branch null and is measured against the base', () => {
    const r = forked();
    r.g('switch', '-q', '--detach', 'main');
    const g = gap(r.dir, NOW);
    assert.equal(g.branch, null);
    assert.equal(g.base, 'main');
    assert.equal(line(g), 'branch: (detached) → main  領先 0、落後 0、離開 0 天、沒推 6');
});

test('baseOf reads origin/HEAD first, then main, then master, else null', () => {
    const r = forked();
    assert.equal(baseOf(r.dir), 'main');
    r.g('symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/trunk');
    assert.equal(baseOf(r.dir), 'trunk');
    const m = repo('master');
    m.commit('a', NOW);
    assert.equal(baseOf(m.dir), 'master');
    const d = repo('dev');
    d.commit('a', NOW);
    assert.equal(baseOf(d.dir), null);
    const g = gap(d.dir, NOW);
    assert.deepEqual([g.branch, g.base, g.ahead, g.behind, g.days], ['dev', null, 0, 0, 0]);
});

test('a directory that is not a repository gives null and never throws', () => {
    const d = tmp('fankeel-branchgap-none-');
    let outside = true;
    try { execFileSync('git', ['rev-parse', '--git-dir'], { cwd: d, stdio: 'ignore' }); outside = false; } catch (_) { /* not a repo: what this test needs */ }
    assert.ok(outside, 'os.tmpdir() sits inside a git repository; this test cannot run here');
    assert.equal(baseOf(d), null);
    assert.equal(gap(d, NOW), null);
    assert.equal(unpushed(d), null);
    assert.equal(gap(path.join(d, 'gone'), NOW), null);
    assert.equal(baseOf(path.join(d, 'gone')), null);
});

test('over: branch.limit by days first, then commits; null under it, on the base and detached', () => {
    const limit = { days: 3, commits: 100 };
    const g = { branch: 'feat/x', base: 'main', ahead: 3, behind: 1, days: 8, unpushed: 6, remotes: [] };
    assert.equal(over(g, limit, [], NOW), '離開 8 天，已達 branch.limit 的 3 天');
    assert.equal(over({ ...g, days: 1, ahead: 150 }, limit, null, NOW), '領先 150 筆，已達 branch.limit 的 100 筆');
    assert.equal(over({ ...g, days: 1, ahead: 99 }, limit, [], NOW), null);
    assert.equal(over({ ...g, branch: 'main' }, limit, [], NOW), null);
    assert.equal(over({ ...g, branch: null }, limit, [], NOW), null);
    assert.equal(over(null, limit, [], NOW), null);
    assert.equal(over({ ...g, days: 3, ahead: 1 }, limit, [], NOW), '離開 3 天，已達 branch.limit 的 3 天');
    assert.equal(over({ ...g, days: 2, ahead: 1 }, limit, [], NOW), null);
    assert.equal(over({ ...g, days: 1, ahead: 100 }, limit, [], NOW), '領先 100 筆，已達 branch.limit 的 100 筆');
});

test('over: a declared theme line is judged by its due day, never by branch.limit', () => {
    const g = { branch: 'feat/x', base: 'main', ahead: 500, behind: 1, days: 40, unpushed: 6, remotes: [] };
    const themes = [{ branch: 'feat/x', due: '2026-11-30' }];
    const lastSecond = new Date(2026, 10, 30, 23, 59, 59).getTime();
    assert.equal(over(g, { days: 3, commits: 100 }, themes, lastSecond), null);
    assert.equal(over(g, { days: 3, commits: 100 }, themes, lastSecond + 1000), '主題線 feat/x 預計 2026-11-30 回 main，已過期');
    assert.equal(over({ ...g, branch: 'feat/y' }, { days: 3, commits: 100 }, themes, lastSecond), '離開 40 天，已達 branch.limit 的 3 天');
});

test('settingsuggest and profile.suggest count unpushed through branchgap, not a git log of their own', () => {
    for (const f of ['lib/settingsuggest.js', 'lib/profile.js']) {
        const src = fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
        assert.doesNotMatch(src, /'--not', '--remotes'/, f);
        assert.match(src, /require\('\.\/branchgap\.js'\)/, f);
    }
    const r = forked();
    const bare = tmp('fankeel-branchgap-bare-');
    execFileSync('git', ['init', '-q', '--bare', bare], { stdio: 'ignore' });
    r.g('remote', 'add', 'origin', bare);
    r.g('push', '-q', 'origin', 'main');
    assert.ok(profile.suggest(r.dir).evidence.includes('remotes: origin; 3 commits on no remote'));
});
