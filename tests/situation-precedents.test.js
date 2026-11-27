'use strict';

// design-2 (task-20261127T143827): while `mockup:` is sketches, every mockup
// dispatch needs three well-formed precedent lines in the last `## Situation`.
const test = require('node:test');
const assert = require('node:assert/strict');
const { entryProblem, precedentsProblem } = require('../lib/situation.js');

const L = (kind, product, tail) => kind + ': ' + product + ' — https://example.com/' + product + ' — ' + (tail || '看得到：清單依急迫度排序 — 不同：我們多一欄額度');
const GOOD = [L('precedent', 'Linear'), L('precedent', 'Todoist'), L('example', 'Things')];
const SKETCH = 'direction sketch: A 時間軸 — 繞著時刻組織';
const FULL = 'draw the full page';

const design = (extra, mockup) => [
    '# design', '', '## Situation', '', '誰：PM。', 'Q1. 有沒有事卡在我身上？',
    'volume: now 12 · year 40 · payload 30 KB — fixture',
    'confirmed: 對',
    mockup || 'mockup: sketches 4 layout · phone no — 使用者：「先看四個方向」',
].concat(extra, ['', '## Approach', '', '照情境做。']).join('\n');

test('sketches with no precedent lines refuses a sketch prompt and a full prompt carrying direction:', () => {
    const none = entryProblem(design([]), SKETCH);
    assert.match(none, /^fankeel: design\.md says `mockup: sketches …` and its last `## Situation` has no well-formed precedent lines/);
    assert.match(none, /`precedents: none —/);
    const picked = design(['direction: A 時間軸 — 使用者：「A」（sketch-a.html）']);
    assert.match(entryProblem(picked, FULL), /no well-formed precedent lines/);
});

test('mockup: one needs no precedent lines', () => {
    assert.equal(entryProblem(design([], 'mockup: one · phone no — 使用者：「直接畫一張」'), FULL), null);
});

test('three well-formed lines pass, for the sketch prompt and the full one', () => {
    assert.equal(entryProblem(design(GOOD), SKETCH), null);
    assert.equal(entryProblem(design(GOOD.concat('direction: A 時間軸 — 使用者：「A」（sketch-a.html）')), FULL), null);
});

test('a forbidden phrase in a line voids that line', () => {
    for (const phrase of ['多數 app', '大多數', '研究顯示', 'Most Apps', 'RESEARCH SHOWS']) {
        const bad = L('precedent', 'Notion', '看得到：' + phrase + '都這樣 — 不同：我們多一欄');
        assert.ok(precedentsProblem(design([GOOD[0], GOOD[1], bad])), phrase);
    }
});

test('three example: lines, one product on three lines, and a missing 不同： segment are refused', () => {
    assert.ok(precedentsProblem(design([L('example', 'Linear'), L('example', 'Todoist'), L('example', 'Things')])));
    assert.ok(precedentsProblem(design([L('precedent', 'Linear'), L('precedent', 'Linear'), L('example', 'linear')])));
    const noDiff = L('example', 'Things', '看得到：今日清單');
    assert.ok(precedentsProblem(design([GOOD[0], GOOD[1], noDiff])));
    assert.ok(precedentsProblem(design(GOOD.slice(0, 2))));
    assert.ok(precedentsProblem(design([GOOD[0], GOOD[1], GOOD[2].replace('https://', 'http://')])));
});

test('precedents: none passes with a reason of 20 characters or more and is refused with less', () => {
    assert.equal(precedentsProblem(design(['precedents: none — 查了 Mobbin 與 Page Flows，沒有同類的任務排程畫面'])), null);
    assert.ok(precedentsProblem(design(['precedents: none — 找不到'])));
    assert.ok(precedentsProblem(design(['precedents: none — ' + 'x'.repeat(19)])));
    assert.equal(precedentsProblem(design(['precedents: none — ' + 'x'.repeat(20)])), null);
});

test('only the last ## Situation is read', () => {
    const first = design(GOOD);
    const second = first + '\n\n## Situation\n\n誰：PM。\nQ1. x\nconfirmed: 對\nmockup: sketches 4 layout · phone no\n';
    assert.ok(precedentsProblem(second));
});
