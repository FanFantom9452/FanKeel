'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');

// The skill half (design §3 bullets six and seven, §4 bullet two, §6 bullet three): off base with no
// worktree the profile's land answer does not count; a push: ask line is one question; a theme line's
// merge asks for a snapshot tag; task.js start's ask: line is one question and switches only a clean tree.
const skill = (name) => fs.readFileSync(path.join(ROOT, 'skills', name, 'SKILL.md'), 'utf8');
const flat = (s) => s.replace(/\s+/g, ' ');

test('fankeel-land §6: off the base with no worktree, the profile does not count and the user is asked', () => {
    const six = /## 6\. The menu\r?\n([\s\S]*?)\r?\n## 7\./.exec(skill('fankeel-land'));
    assert.ok(six, 'section 6 is not where this test looks for it');
    const t = flat(six[1]);
    assert.match(t, /the menu below is for a project that has not answered/, 'the profile-first sentence tests/skills.test.js pins is gone');
    assert.match(t, /\*\*Off the base with no worktree, the profile does not count\.\*\*/);
    assert.match(t, /`land\.integration` and `land\.push` answer nothing: ask with AskUserQuestion — `併回 <base>`, `留在 <branch>` and the pause\./);
    assert.match(t, /`land: <branch> is not <base> — nothing was merged`/);
    assert.match(t, /`node <plugin>\/scripts\/land\.js merge --branch <branch> --session <id>`/);
    assert.match(t, /`node <plugin>\/scripts\/task\.js land merge --from <branch> --session <id>`/);
    assert.ok(t.indexOf('land.js merge --branch') < t.indexOf('task.js land merge --from'), 'the merge runs before it is recorded');
    assert.match(t, /`land\.js: uncommitted in <repo>: <n> files — nothing merged`/);
    assert.match(t, /`land\.js: merge aborted, back on <branch>`/);
    assert.match(t, /`node <plugin>\/scripts\/task\.js land stay --session <id>` \(`land: stay on <branch>`\)/);
});

test('fankeel-land §6: push is asked only on a push: ask line, and land.push does not answer it', () => {
    const t = flat(skill('fankeel-land'));
    assert.match(t, /\*\*Push, by the distance\.\*\*/);
    assert.match(t, /A `push: ask — <reason>，沒推 <n>` line under it is one AskUserQuestion, 「推所有遠端？」, whatever `land\.push` says; yes runs `git push <remote> HEAD` for each name `git remote` prints\./);
    assert.match(t, /No `push: ask` line: say the `branch:` line, and `land\.push` decides as before\./);
});

test('fankeel-land §6: a theme line\'s merge asks once for a snapshot tag; nothing else asks', () => {
    const t = flat(skill('fankeel-land'));
    assert.match(t, /\*\*A snapshot tag, for a theme line\.\*\*/);
    assert.match(t, /merged is one `branch\.theme` declares \(`task\.js profile show`\), ask once, 「打快照 tag？」/);
    assert.match(t, /`node <plugin>\/scripts\/land\.js tag --session <id>` \(`land\.js: tagged <name> at <sha>`\)/);
    assert.match(t, /Nothing else asks;/);
});

test('fankeel: task.js start\'s ask: line is one question, and 切回 needs a clean tree', () => {
    const t = flat(skill('fankeel'));
    assert.match(t, /When `task\.js start` prints `ask: 切回 <base> 或疊在 <branch> 上` under its `branch:` line, ask once with AskUserQuestion before survey/);
    assert.match(t, /切回 switches only on a clean tree — `git status --porcelain` empty, then `git switch <base>`; otherwise say `<n> 個未提交的檔，沒切` and stay\./);
    assert.match(t, /A `branch:` line with no `ask:` — on the base, or a line `branch\.theme` declares — is said, not asked\./);
    assert.ok(t.indexOf('prints an `onboard:` line') < t.indexOf('prints `ask: 切回'), 'the ask: paragraph follows the onboard: one');
});
