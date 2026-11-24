'use strict';

// design §2 (docs/90-agent/plans/2026-11-24-todo-patrol-5-design.md) and the
// 2026-11-24 workflow-users-first judgement, task one: the 11-19 design wrote
// 12 rows for a first screen that carried 10 MB. Before a mockup, the last
// `## Situation` carries a measured `volume:` line, and past 200 rows or
// 500 KB design.md says how the screen loads (`## Loading`).

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { entryProblem, volumeOf } = require('../lib/situation.js');

const ROOT = path.join(__dirname, '..');
const RULE = '`volume: now <rows> · year <rows> · payload <n> <B|KB|MB> — <how each number was measured>`';

const design = (lines, extra) => [
    '# design — x',
    '',
    '## Situation',
    '',
    'PM running several tasks, 30 seconds between them.',
    'Q1. 有沒有事卡在我身上？',
].concat(lines, [
    'confirmed: 首頁依急迫程度回答',
    'mockup: one · phone no — 使用者：「直接畫一張」',
    '',
    '## Use',
    '',
    '- When x, guest wants to y, so that z.',
]).join('\n') + (extra || '');
const SMALL = 'volume: now 12 · year 40 · payload 30 KB — counted in the fixture';
const BUDGET = 'budget: 首屏 1000 ms 內畫出，payload 不超過 200 KB';
const LOADING = '\n\n## Loading\n\n首屏只抓等你的列，其餘按頁讀：`GET /station/sessions?cursor=<c>&limit=50`。\n';

test('confirmed:, a well-formed mockup: and no volume: is refused, and the refusal states the rule', () => {
    const out = entryProblem(design([]), 'draw the now page');
    assert.equal(typeof out, 'string');
    assert.match(out, /^fankeel: design\.md/);
    assert.match(out, /no well-formed `volume:` line/);
    assert.ok(out.includes(RULE), 'the volume: shape');
    assert.ok(out.includes('`budget: <首屏預算的一句話>`'), 'the budget: shape');
    assert.ok(out.includes('`## Scale`'), 'where the numbers come from');
    assert.ok(out.includes('200 rows') && out.includes('500 KB') && out.includes('`## Loading`'), 'the threshold');
});

test('a small volume: lets the mockup go, with or without budget:', () => {
    assert.equal(entryProblem(design([SMALL, BUDGET]), 'draw the now page'), null);
    assert.equal(entryProblem(design([SMALL]), 'draw the now page'), null);
});

test('over 200 rows now or in a year with no ## Loading is refused; with it, the mockup goes', () => {
    for (const line of [
        'volume: now 950 · year 4,700 · payload 30 KB — station-data.js sessions',
        'volume: now 150 · year 201 · payload 30 KB — 150 today, 4 a day',
    ]) {
        const out = entryProblem(design([line, BUDGET]), 'draw the now page');
        assert.match(out, /over 200 rows or 500 KB/, line);
        assert.match(out, /no `## Loading` section/, line);
        assert.equal(entryProblem(design([line, BUDGET], LOADING), 'draw the now page'), null, line);
    }
});

test('over 500 KB with no ## Loading is refused; exactly 200 rows and 500 KB is not over', () => {
    const big = 'volume: now 12 · year 40 · payload 11,503,049 B — curl station-data.js';
    assert.match(entryProblem(design([big]), 'draw'), /no `## Loading` section/);
    assert.equal(entryProblem(design([big], LOADING), 'draw'), null);
    assert.equal(entryProblem(design(['volume: now 200 · year 200 · payload 500 KB — at the line']), 'draw'), null);
});

test('volumeOf reads rows and bytes; 1 KB is 1024 B and the middle dot may be U+30FB', () => {
    assert.deepEqual(volumeOf(design(['volume: now 950 · year 4,700 · payload 11,503,049 B — curl'])), { now: 950, year: 4700, bytes: 11503049 });
    assert.deepEqual(volumeOf(design(['volume: now 3 ・ year 9 ・ payload 1.5 MB — counted'])), { now: 3, year: 9, bytes: 1572864 });
    assert.deepEqual(volumeOf(design(['volume: now 0 · year 0 · payload 2 KB — empty today'])), { now: 0, year: 0, bytes: 2048 });
});

test('a volume: line with a word for a count, no unit, no how-measured, or outside the last Situation reads as null', () => {
    for (const line of [
        'volume: many sessions',
        'volume: now many · year 4700 · payload 1 MB — guess',
        'volume: now 950 · year 4700 · payload 11 — curl',
        'volume: now 950 · year 4700 · payload 11 MB',
        'volume: now 950 · year 4700 · payload 11 GB — curl',
    ]) {
        assert.equal(volumeOf(design([line])), null, line);
        assert.match(entryProblem(design([line]), 'draw'), /no well-formed `volume:` line/, line);
    }
    const old = design([SMALL]);
    const again = old + '\n\n## Situation\n\n誰：同一位 PM，重新確認。\nconfirmed: 重新確認\nmockup: one · phone no\n';
    assert.equal(volumeOf(again), null);
    assert.equal(volumeOf(''), null);
    assert.equal(volumeOf(undefined), null);
});

test('mockup: none and a missing mockup: still answer first; a sketch dispatch also needs volume:', () => {
    const none = design([]).replace('mockup: one · phone no — 使用者：「直接畫一張」', 'mockup: none · phone no');
    assert.match(entryProblem(none, 'draw'), /`mockup: none`/);
    const missing = design([]).replace('mockup: one · phone no — 使用者：「直接畫一張」\n', '');
    assert.match(entryProblem(missing, 'draw'), /`畫面草圖`/);
    const sketches = design([]).replace('mockup: one · phone no — 使用者：「直接畫一張」', 'mockup: sketches 4 layout · phone no');
    assert.match(entryProblem(sketches, 'direction sketch: A 時間軸 — 繞著時刻組織'), /no well-formed `volume:` line/);
});

test('two volume: lines: the later one wins, whichever order', () => {
    const BIG = 'volume: now 950 · year 4,700 · payload 30 KB — corrected';
    assert.equal(entryProblem(design([SMALL, BIG]), 'draw'), entryProblem(design([BIG]), 'draw'));
    assert.match(entryProblem(design([SMALL, BIG]), 'draw'), /no `## Loading` section/);
    assert.equal(entryProblem(design([BIG, SMALL]), 'draw'), null);
    assert.equal(volumeOf(design([BIG, SMALL])).now, 12);
});

test('a heading that only starts with Loading is not ## Loading', () => {
    const big = 'volume: now 950 · year 4,700 · payload 30 KB — counted';
    for (const h of ['## Loadingx', '## LoadingBar']) {
        assert.match(entryProblem(design([big], '\n\n' + h + '\n\ntext\n'), 'draw'), /no `## Loading` section/, h);
    }
});

test('direction.md writes the same two lines, the threshold and ## Loading, outside the two gates', () => {
    const text = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-design', 'direction.md'), 'utf8').replace(/\r\n/g, '\n');
    const sec = text.split('\n## Volume, budget and Loading\n')[1];
    assert.ok(sec, 'direction.md has a ## Volume, budget and Loading section');
    const body = sec.split('\n## ')[0];
    assert.ok(body.includes(RULE));
    assert.ok(body.includes('`budget: <首屏預算的一句話>`'));
    assert.ok(body.includes('`## Scale`') && body.includes('docs/02-architecture/users.md'));
    assert.match(body, /200 rows/);
    assert.match(body, /500 KB/);
    assert.ok(body.includes('`## Loading`'));
    assert.ok(body.includes('`entryProblem`'));
    assert.ok(text.indexOf('\n## Volume, budget and Loading\n') > text.indexOf('\n## Gate A: before anything is drawn\n'));
    assert.ok(text.indexOf('\n## Volume, budget and Loading\n') < text.indexOf('\n## The lines the answers become\n'));
});
