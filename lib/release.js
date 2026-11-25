'use strict';

// lib/release.js: is the code this land ships under a version number that was already
// released? A release commit is `chore: <x.y.z> ...` or `chore: release <x.y.z> ...` (scripts/version.js RELEASE), and
// land's step 2a sets the number and commits it before the suite runs, so right after a
// correct bump the last release commit IS the current one. What gives a land away is code
// that changed after the last release commit while package.json still carries its number.
// A tree on a fk/ branch (a task's own worktree) is never refused, since that task bumps after `land.js merge`, on main.

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { changes } = require('../scripts/version.js');

// null when the tree is fine or the project keeps no release commits; else the sentence
// that refuses the run.
function unbumped(tree) {
    const head = spawnSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { windowsHide: true, cwd: tree, encoding: 'utf8' });
    if (head.status === 0 && /^fk\/./.test(head.stdout.trim())) return null;
    let version;
    try {
        version = JSON.parse(fs.readFileSync(path.join(tree, 'package.json'), 'utf8')).version;
    } catch (e) {
        return null;
    }
    const found = changes(tree);
    if (!found || !found.since) return null;
    const last = /^chore: (?:release )?(\d+\.\d+\.\d+)\b/.exec(found.since.subject)[1];
    if (version !== last) {
        return 'package.json says ' + version + ' but the last release commit says ' + last + ' — commit the bump first (land step 2a), then run the suite; a land that does not release passes --no-release';
    }
    const diff = spawnSync('git', ['diff', '--name-only', found.since.sha, 'HEAD'], { windowsHide: true, cwd: tree, encoding: 'utf8' });
    if (diff.status !== 0) return null;
    const code = diff.stdout.split(/\r?\n/).filter((f) => f && !/\.md$/i.test(f));
    if (!code.length) return null;
    return code[0] + (code.length > 1 ? ' and ' + (code.length - 1) + ' more' : '') + ' changed since the release commit "' + found.since.subject
        + '" and package.json still says ' + version + ' — run `node scripts/version.js <next>` and commit it (land step 2a) before the suite; a land that does not release passes --no-release';
}

module.exports = { unbumped };
