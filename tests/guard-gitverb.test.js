'use strict';

// guard-5: a read-only git line is not a write, with or without a leading cd.
// The cause is the git verb (`merge\b` also matched `merge-base`, `stash`
// matched `stash list`), not the cd prefix: LEAD_CD / DIRCHANGE only serve
// freeDelete.

const test = require('node:test');
const assert = require('node:assert/strict');
const { writesFiles } = require('../lib/guard.js');

test('read-only git lines are not writes, with or without cd', () => {
    for (const c of [
        'git log --oneline -5',
        'cd /x && git log --oneline',
        'git merge-base --is-ancestor a b',
        'cd /x && git merge-base --is-ancestor a b',
        'cd F:/ymlab/fankeel && git log -1 && git merge-base --is-ancestor HEAD main',
        'git -C /x status',
        'git stash list',
        'git stash show -p',
        'git branch --merged',
        'git log --merges',
    ]) assert.equal(writesFiles(c), false, c);
});

test('git lines that change the tree or index are still writes', () => {
    for (const c of [
        'git merge x',
        'cd /x && git merge x',
        'git merge-file a b c',
        'git stash',
        'git stash pop',
        'git stash push -m x',
        'git stash drop',
        'git reset --hard',
        'git checkout main',
        'git add .',
        'git commit -m x',
        'cd /x && git rebase main',
    ]) assert.equal(writesFiles(c), true, c);
});
