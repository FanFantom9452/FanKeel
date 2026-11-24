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

// scripts/commit.js REMOVE_RETRY_MS: a Windows file handle let go a moment later.
const RETRY_MS = 1000;

const norm = (p) => (process.platform === 'win32' ? path.resolve(p).toLowerCase() : path.resolve(p));

function run(root, args) {
    return spawnSync('git', args, { cwd: root, encoding: 'utf8', windowsHide: true });
}

// true, false, or null when the listing itself failed.
function registered(root, dir) {
    const r = run(root, ['worktree', 'list', '--porcelain']);
    if (r.status !== 0) return null;
    const want = norm(dir);
    return r.stdout.split(/\r?\n/).some((l) => l.startsWith('worktree ') && norm(l.slice('worktree '.length)) === want);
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
    // Refused only while git still holds the registration; a listing that failed
    // cannot show git let go, so the directory is not touched either.
    if (r.status !== 0 && registered(root, dir) !== false) return { removed: false, left: false, refused: firstLine(r) };
    if (fs.existsSync(dir)) {
        try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 }); } catch (e) { /* read below */ }
    }
    const left = fs.existsSync(dir);
    return { removed: !left, left, refused: null };
}

module.exports = { removeWorktree };
