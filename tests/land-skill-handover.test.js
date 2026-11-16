'use strict';
// docs/90-agent/judgements/2026-11-16-handover-profile-priority.md §5 item 7
// and §3: the land skill carries a handover paragraph with the wait line, the
// clean refusal and the proof line, and the worktree order is land.js merge →
// version.js → task.js land → land.js release → land.js clean.
// 2026-11-16-handover-cleanup-lookback.md §3 改動 3: the post-merge check
// leaves a record — through land.js release's land-log `test` line, since
// scripts/suite.js refuses --tree for an entry with its own worktree.
// task.js's usage says land's merge follows land.integration.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const SKILL = 'skills/fankeel-land/SKILL.md';
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const flat = (rel) => read(rel).replace(/\s+/g, ' ');

test('the land skill has a handover paragraph: the wait line, the clean refusal, the proof, no push', () => {
    const para = read(SKILL).split(/\r?\n\r?\n/).find((p) => p.startsWith('**Handed over.**'));
    assert.ok(para, 'the **Handed over.** paragraph');
    const t = para.replace(/\s+/g, ' ');
    for (const w of [
        '`land.integration: merge`',
        'wait: node <plugin>/scripts/wait.js --for <holder id8> --session <id>, then run the same land.js merge again',
        '`land.js: not cleaning while away — <item>`',
        '`merge not done`', '`<branch> is not in <base>`', '`no green test line on <main> after the merge`', '`<worktree> has uncommitted files`',
        '`proved: <branch> <tip8> is in <base> at <merge8>, suite green at <sha8>; look back: git log <merge8>^1..<merge8>^2`',
        '收工清單', '`task.js stuck "<why>" --run "<the land.js merge line>"`', '`task.js down`', 'do not push',
    ]) assert.ok(t.includes(w), w);
});

test('the worktree order is land.js merge, version.js, task.js land, land.js release, land.js clean', () => {
    const t = flat(SKILL);
    let at = t.indexOf('One order:');
    assert.ok(at >= 0, 'the One order: sentence');
    for (const s of ['land.js merge --session <id>', '(`version.js`)', 'then `task.js land`', 'land.js release --session <id>', 'then `land.js clean`']) {
        const i = t.indexOf(s, at);
        assert.ok(i > at, s + ' comes after the step before it');
        at = i;
    }
});

test('the post-merge check is land.js release, and the npm test that left no record is gone', () => {
    const t = flat(SKILL);
    assert.doesNotMatch(t, /leaves no suite record/);
    assert.doesNotMatch(t, /then `npm test` on main/);
    assert.doesNotMatch(t, /suite\.js --session <id> --tree/);
    assert.match(t, /Then run `node <plugin>\/scripts\/land\.js release --session <id>` as the post-merge check/);
    assert.match(t, /`land\.js: released land\.lock — suite green at <sha8> in <main>`/);
    assert.match(t, /`land\.js: suite red at <sha8> in <main> — land\.lock kept; fix it on main, or task\.js stuck`/);
});

test('task.js usage says land\'s merge follows land.integration, not that every hard stop still asks', () => {
    const src = read('scripts/task.js');
    const from = src.indexOf('const USAGE = [');
    const usage = src.slice(from, src.indexOf('];', from));
    assert.ok(from >= 0 && usage.length > 100, 'the USAGE block');
    assert.doesNotMatch(usage, /hard stops still ask/);
    assert.doesNotMatch(usage, /land\\'s merge and/);
    assert.match(usage, /land\\'s merge follows profile land\.integration/);
    assert.match(usage, /except land\\'s merge under land\.integration merge/);
});
