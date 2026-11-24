'use strict';

// One way to take a worktree away, shared by scripts/commit.js, scripts/land.js
// and residue.js --sweep (docs/90-agent/plans/2026-11-24-worktree-gc-design.md §1).
//
// git goes first and without --force unless asked: git refusing a tree whose
// tracked files are edited is the protection commit.js relies on. What is
// decided after git returns is read off the disk, never off the exit code: on
// Windows `git worktree remove --force` exits 0 and unregisters a tree whose
// directory a junction keeps (2026-11-24: 31 removals succeeded, 6 left a shell).
// fs.rmSync does not follow a junction, so what it points at survives.
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { sleepMs } = require('./registry.js');

// A Windows file handle let go a moment later; callers do not retry again.
const RETRY_MS = 1000;

const norm = (p) => (process.platform === 'win32' ? path.resolve(p).toLowerCase() : path.resolve(p));
// git lists a tree under its real path: a junctioned or symlinked parent, an
// 8.3 name or macOS /private would otherwise read as not registered.
const real = (p) => { try { return norm(fs.realpathSync.native(p)); } catch { return norm(p); } };

function run(root, args) {
    return spawnSync('git', args, { cwd: root, encoding: 'utf8', windowsHide: true });
}

// true, false, or null when the listing itself failed.
function registered(root, dir) {
    const r = run(root, ['worktree', 'list', '--porcelain']);
    if (r.status !== 0) return null;
    const want = [norm(dir), real(dir)];
    return r.stdout.split(/\r?\n/).some((l) => {
        if (!l.startsWith('worktree ')) return false;
        const p = l.slice('worktree '.length);
        return [norm(p), real(p)].some((s) => want.includes(s));
    });
}

function firstLine(r) {
    const text = String(r.stderr || '') + '\n' + (r.error ? r.error.message : '');
    return text.split(/\r?\n/).map((l) => l.trim()).find(Boolean) || 'git worktree remove failed';
}

function removeWorktree(root, dir, { force = false } = {}) {
    const args = ['worktree', 'remove'].concat(force ? ['--force'] : [], [dir]);
    let r = run(root, args);
    if (r.status !== 0 && process.platform === 'win32' && registered(root, dir) === true) {
        sleepMs(RETRY_MS);
        r = run(root, args);
    }
    // After a failed git the directory goes only when git let go of it — not
    // listed, and either git says so or its .git is already deleted (a long
    // path git half-removed). A listing that failed shows neither; a refusal
    // for modified files keeps its .git, so the tree stays whatever the listing says.
    const letGo = () => registered(root, dir) === false
        && (/is not a working tree/.test(String(r.stderr || '')) || !fs.existsSync(path.join(dir, '.git')));
    if (r.status !== 0 && !letGo()) return { removed: false, left: false, refused: firstLine(r) };
    try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 }); } catch {}
    const left = fs.existsSync(dir);
    return { removed: !left, left, refused: null };
}

module.exports = { removeWorktree };
