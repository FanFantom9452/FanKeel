'use strict';

// How far a checkout's branch is from its base, and whether that is too far
// (docs/90-agent/plans/2026-11-16-branch-gap-design.md §1). Every git call
// goes through lib/blame.js's `git`, which answers null on any failure — not
// a repository, a directory that is gone, git not on PATH — so nothing here
// throws. land, start and the station read the one measurement taken here.

const { git } = require('./blame.js');

const DAY_MS = 24 * 3600e3;

function out(dir, args) {
    const s = git(dir, args);
    return s === null ? null : s.trim();
}

// `show-ref --verify --quiet` prints nothing and exits 0 when the ref exists.
function hasRef(dir, ref) {
    return out(dir, ['show-ref', '--verify', '--quiet', ref]) !== null;
}

// The branch work comes back to: the one origin/HEAD names, else main, else
// master. Lifted from scripts/task.js `onBase`, which group C points here.
function baseOf(dir) {
    const remote = out(dir, ['symbolic-ref', '--quiet', '--short', 'refs/remotes/origin/HEAD']);
    if (remote) return remote.startsWith('origin/') ? remote.slice('origin/'.length) : remote;
    if (hasRef(dir, 'refs/heads/main')) return 'main';
    if (hasRef(dir, 'refs/heads/master')) return 'master';
    return null;
}

// Commits on a local branch that no remote-tracking ref holds; with no
// remote at all that is every commit. The one count lib/profile.js `suggest`
// and lib/settingsuggest.js both read.
function unpushed(dir) {
    const s = git(dir, ['log', '--oneline', '--branches', '--not', '--remotes']);
    return s === null ? null : s.split('\n').filter(Boolean).length;
}

function gap(dir, now = Date.now()) {
    if (out(dir, ['rev-parse', '--is-inside-work-tree']) !== 'true') return null;
    const branch = out(dir, ['symbolic-ref', '--quiet', '--short', 'HEAD']) || null;
    const base = baseOf(dir);
    let ahead = 0;
    let behind = 0;
    let days = 0;
    if (base !== null && branch !== base) {
        const m = /^(\d+)\s+(\d+)$/.exec(out(dir, ['rev-list', '--left-right', '--count', base + '...HEAD']) || '');
        if (m) {
            behind = Number(m[1]);
            ahead = Number(m[2]);
        }
        if (ahead > 0) {
            const times = (out(dir, ['log', '--format=%ct', base + '..HEAD']) || '').split('\n').filter(Boolean).map(Number);
            const oldest = times.length ? Math.min(...times) : NaN;
            // A committer clock ahead of this one would read as negative days.
            if (Number.isFinite(oldest)) days = Math.max(0, Math.floor((now - oldest * 1000) / DAY_MS));
        }
    }
    const remotes = (out(dir, ['remote']) || '').split('\n').map((s) => s.trim()).filter(Boolean);
    return { branch, base, ahead, behind, days, unpushed: unpushed(dir), remotes };
}

// One line, the two spaces literal: land's output, start's output, the survey report.
function line(g) {
    if (!g) return '';
    const branch = g.branch === null ? '(detached)' : g.branch;
    const pushed = g.unpushed === null ? '?' : String(g.unpushed);
    if (g.branch !== null && g.branch === g.base) return 'branch: ' + branch + '  沒推 ' + pushed;
    const base = g.base === null ? '?' : g.base;
    return 'branch: ' + branch + ' → ' + base + '  領先 ' + g.ahead + '、落後 ' + g.behind + '、離開 ' + g.days + ' 天、沒推 ' + pushed;
}

// Why this branch has been away too long, or null. `limit` is
// profile.parseBranchLimit's answer, `themes` profile.parseBranchTheme's
// (null read as none). A declared theme line answers only to its due day,
// which ends at 23:59:59 local time; every other branch to branch.limit,
// days before commits.
function over(g, limit, themes, now = Date.now()) {
    if (!g || g.branch === null || g.branch === g.base) return null;
    const theme = (themes || []).find((t) => t.branch === g.branch);
    if (theme) {
        const [y, m, d] = theme.due.split('-').map(Number);
        const end = new Date(y, m - 1, d, 23, 59, 59).getTime();
        const base = g.base === null ? '?' : g.base;
        return now > end ? '主題線 ' + g.branch + ' 預計 ' + theme.due + ' 回 ' + base + '，已過期' : null;
    }
    if (!limit) return null;
    if (g.days >= limit.days) return '離開 ' + g.days + ' 天，已達 branch.limit 的 ' + limit.days + ' 天';
    if (g.ahead >= limit.commits) return '領先 ' + g.ahead + ' 筆，已達 branch.limit 的 ' + limit.commits + ' 筆';
    return null;
}

module.exports = { baseOf, gap, unpushed, line, over };
