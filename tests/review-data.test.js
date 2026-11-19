'use strict';
// lib/review.js：回顧頁的任務彙總、發版日期與指標定義（station 版面重新設計 spec §5 後兩點、§6 第二點）。
// 每個 fixture 都在 tests/tmp.js 給的暫存目錄裡，不碰本機真的 registry。
const test = require('node:test');
const assert = require('node:assert/strict');
const cp = require('node:child_process');
const registry = require('../lib/registry.js');
const review = require('../lib/review.js');
const tmp = require('./tmp.js');

function git(dir, args, env) {
    return cp.execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false'].concat(args), {
        cwd: dir, encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'],
        env: Object.assign({}, process.env, env || {}),
    });
}

function commitAt(dir, subject, sec) {
    const when = sec + ' +0000';
    git(dir, ['commit', '--allow-empty', '-q', '-m', subject], { GIT_AUTHOR_DATE: when, GIT_COMMITTER_DATE: when });
}

test('versionsFrom keeps only chore: 0.x.0 - commits, oldest first, dated by committer time', () => {
    const dir = tmp('fankeel-review-git-');
    git(dir, ['init', '-q']);
    commitAt(dir, 'chore: 0.1.0 - first', 1700001000);
    commitAt(dir, 'fix: something', 1700002000);
    commitAt(dir, 'chore: 0.1.1 - a patch is not a version date', 1700003000);
    commitAt(dir, 'chore: 0.2.0 - second', 1700004000);
    commitAt(dir, 'docs: chore: 0.3.0 - not at the start', 1700005000);
    assert.deepEqual(review.versionsFrom(dir), [
        { version: '0.1.0', date: 1700001000 * 1000 },
        { version: '0.2.0', date: 1700004000 * 1000 },
    ]);
});

test('versionsFrom takes the earliest commit when one version was released twice', () => {
    const dir = tmp('fankeel-review-git-');
    git(dir, ['init', '-q']);
    commitAt(dir, 'chore: 0.5.0 - first try', 1700001000);
    commitAt(dir, 'chore: 0.5.0 - again', 1700002000);
    assert.deepEqual(review.versionsFrom(dir), [{ version: '0.5.0', date: 1700001000 * 1000 }]);
});

test('versionsFrom returns an empty list outside a repository', () => {
    assert.deepEqual(review.versionsFrom(tmp('fankeel-review-nogit-')), []);
});
