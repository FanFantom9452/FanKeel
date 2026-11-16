'use strict';
// docs/03-decisions/2026-11-16-handover-profile-order.md: the order 人當下的話
// > profile > 交棒預答 > hook 預設, exactly two exceptions to the handover's
// hard stops (land's merge under land.integration: merge, and the task's own
// proven worktree clean), linked from the hard-stop line of
// 2026-11-11-plan-handover.md, whose :22 (handoverAt is not cleared by the
// user's next words) stands. Sources: the three 2026-11-16 handover judgements.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { proseFindings } = require('../lib/plain.js');
const { checkFile } = require('../scripts/docs-check.js');

const ROOT = path.join(__dirname, '..');
const REL = 'docs/03-decisions/2026-11-16-handover-profile-order.md';
const OLD = 'docs/03-decisions/2026-11-11-plan-handover.md';
const ORDER = '人當下的話 > profile > 交棒預答 > hook 預設';
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const lines = (rel) => read(rel).split(/\r?\n/);

test('the page is a decision: frontmatter, one sentence, the three headings', () => {
    const text = read(REL);
    assert.match(text, /^---\r?\nstatus: decision\r?\nlast_verified: 2026-11-16\r?\n---/);
    assert.match(text, /\n一句話：/);
    for (const h of ['## 決定', '## 為什麼', '## 放棄了什麼']) assert.ok(text.includes('\n' + h + '\n'), h);
});

test('the one sentence and the first decision give the order, in that order', () => {
    const one = lines(REL).find((l) => l.startsWith('一句話：'));
    assert.ok(one.includes(ORDER), 'the order in the one sentence');
    assert.ok(one.includes('例外只有兩個'), 'two exceptions, said in the one sentence');
    const first = lines(REL).find((l) => l.startsWith('- 順序：'));
    assert.equal(first, '- 順序：' + ORDER + '。');
});

test('exactly two exceptions, each with its bounds', () => {
    const text = read(REL);
    const marks = new Set(lines(REL).filter((l) => /^- 例外/.test(l)).map((l) => l.slice(2, 5)));
    assert.deepEqual([...marks].sort(), ['例外一', '例外二']);
    for (const w of [
        '`land.integration: merge`', '`node <路徑>/land.js merge …`', '`git [-C <dir>] merge … main|master`',
        "`landAllows('merge', data, extra)`", '`git merge fk/…`', '`gh pr merge`',
        "`landAllows('delete', data, extra)`", '`land.js clean --session <id>`', '`--root`',
        '`land.js: not cleaning while away — <項>`',
        '`proved: <branch> <tip8> is in <base> at <merge8>, suite green at <sha8>; look back: git log <merge8>^1..<merge8>^2`',
        '`land.js release --session <id>`', '`wait.js --for <持有者 id8>`', '`PROFILE_KEY`', '`spokeAt`', '`task.js down`',
    ]) assert.ok(text.includes(w), w);
});

test('it links the page it amends and the three judgements', () => {
    const text = read(REL);
    for (const page of [
        '2026-11-11-plan-handover.md',
        '../90-agent/judgements/2026-11-16-handover-land-stall.md',
        '../90-agent/judgements/2026-11-16-handover-profile-priority.md',
        '../90-agent/judgements/2026-11-16-handover-cleanup-lookback.md',
    ]) assert.ok(text.includes('](' + page + ')'), page);
});

test('plan-handover.md links back from right under its hard-stop line, and its :22 stands', () => {
    const old = lines(OLD);
    const stop = old.findIndex((l) => l.startsWith('- 硬停：'));
    const ex = old.findIndex((l) => l.includes('](2026-11-16-handover-profile-order.md)'));
    assert.ok(stop >= 0 && ex >= 0, 'both lines');
    assert.equal(ex, stop + 1, 'the exception sits right under the hard-stop line');
    assert.ok(old[ex].startsWith('- 例外（11-16）：'), old[ex]);
    assert.ok(old[stop].includes('五類一律 `deny`'), 'the hard-stop line itself is unchanged');
    assert.ok(old.some((l) => l.startsWith('- `handoverAt` 不因使用者下一句話而清')), 'the :22 line is not overturned');
    assert.match(read(OLD), /^---\r?\nstatus: decision\r?\nlast_verified: 2026-11-11\r?\n---/);
});

test('both pages pass the plain-language rules and docs-check', () => {
    for (const rel of [REL, OLD]) {
        assert.deepEqual(proseFindings(rel, read(rel), 'decision', 'human'), [], rel);
        assert.deepEqual(checkFile(ROOT, rel, 'decision'), [], rel);
    }
});

test('the index names the new page twice', () => {
    const index = read('docs/README.md');
    assert.equal((index.match(/03-decisions\/2026-11-16-handover-profile-order\.md/g) || []).length, 2);
    assert.equal((index.match(/03-decisions\/2026-11-11-plan-handover\.md/g) || []).length, 2);
});
