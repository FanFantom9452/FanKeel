'use strict';
// docs/90-agent/judgements/2026-11-16-handover-cleanup-lookback.md §3 改動 3
// and 2026-11-16-handover-profile-priority.md §3: the development guide gives
// the worktree order land.js merge → version.js and the chore: commit →
// task.js land → land.js release → land.js clean, says the post-merge check
// leaves a record (land.js release's land-log `test` line, because
// scripts/suite.js:652 refuses --tree for an entry with its own worktree), and
// says what a handover lets through under land.integration: merge.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const GUIDE = 'docs/01-guide/development.md';
const flat = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\s+/g, ' ');

test('the worktree order puts land.js release between task.js land and land.js clean', () => {
    const t = flat(GUIDE);
    let at = t.indexOf('The order is `land.js merge`');
    assert.ok(at >= 0, 'the order sentence');
    for (const s of [
        'then `node scripts/version.js <x.y.z>` and the `chore:` commit on `main`',
        'then `task.js land`',
        'then `land.js release --session <id>`',
        'then `land.js clean`',
    ]) {
        const i = t.indexOf(s, at);
        assert.ok(i > at, s + ' comes after the step before it');
        at = i;
    }
});

test('the post-merge check is land.js release, which leaves a record; "records nothing" is gone', () => {
    const t = flat(GUIDE);
    // :46 says the nightly tier "records nothing"; that sentence is about suite.js and stays.
    assert.doesNotMatch(t, /The `npm test` run on main records nothing/);
    assert.doesNotMatch(t, /nothing enforces it/);
    assert.doesNotMatch(t, /then `npm test` from the main checkout/);
    assert.doesNotMatch(t, /the `npm test` on `main` is then the only run/);
    assert.match(t, /so the `land\.js release` run on `main` is then the only run of the merged tree/);
    assert.match(t, /`node scripts\/land\.js release --session <id>` is the post-merge check, and it leaves a record/);
    assert.ok(t.includes('`land.js: released land.lock — suite green at <sha8> in <main>`'), 'the green line');
    assert.ok(t.includes('`land.js: suite red at <sha8> in <main> — land.lock kept; fix it on main, or task.js stuck`'), 'the red line');
    assert.match(t, /`suite\.js --tree` is refused for an entry that has its own worktree \(`scripts\/suite\.js:652`\)/);
});

test('under a handover with land.integration: merge, the guard lets the merge and the own clean through, and clean proves first', () => {
    const t = flat(GUIDE);
    assert.match(t, /Under a handover, after the plan-gate handover or `task\.js away`, and with the profile's `land\.integration` set to `merge`, the guard lets `land\.js merge` \(and `git merge main` into the branch\) and the task's own `land\.js clean --session <id>` through/);
    for (const w of [
        '`land.js: not cleaning while away — <item>`',
        '`merge not done`',
        '`<branch> is not in <base>`',
        '`no green test line on <main> after the merge`',
        '`<worktree> has uncommitted files`',
        '收工清單',
    ]) assert.ok(t.includes(w), w);
});
