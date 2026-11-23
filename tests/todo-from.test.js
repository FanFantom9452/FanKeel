'use strict';

// handoff-upstream §4: todo.js new --from <judgement> runs the negation
// match of lib/upstream.js over the entry it just wrote. A "不要／不採用"
// line of the judgement the entry neither names nor cites is printed as
// MISSING, and the file is removed, the same way checkFile refuses one.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { main } = require('../scripts/todo.js');
const tmp = require('./tmp.js');

const NOW = new Date(2026, 10, 24, 12, 0).getTime();
const J108 = 'docs/judgements/2026-11-23-j108.md';
const J107 = 'docs/judgements/2026-11-23-j107.md';

function root() {
    const dir = tmp('fankeel-todo-from-');
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'docs', 'judgements'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
        { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' },
        { path: 'docs/judgements', role: 'report' }] }));
    // line 9 is the negation: its keyword is 一題多選, cut at the first 、
    fs.writeFileSync(path.join(dir, J108), [
        '---', 'judged: 2026-11-23T15:12:14.660Z', '---', '',
        '# 108 — 截圖留存重問', '', '## Answer', '',
        '不採用「一題多選、每張圖一個選項」的理由都有行號。', ''].join('\n'));
    // line 5 is the negation: its keyword is data URI
    fs.writeFileSync(path.join(dir, J107), [
        '# 107 — 圖片怎麼留存', '', '## Answer', '',
        '圖不要用「data URI」嵌進頁面。', ''].join('\n'));
    return dir;
}

const body = (what) => '來源：判決 108。\n\n要做成：' + what + '\n\n完成條件：測試綠。';
const args = (dir, text, froms) => ['new', '--root', dir, '--label', 'p', '--title', '截圖｜留存',
    '--description', '現在：圖會丟。 缺什麼：留存規則。 不補會怎樣：圖不見。', '--state', 'ready',
    '--body', text].concat(...froms.map((f) => ['--from', f]));
const left = (dir) => fs.readdirSync(path.join(dir, 'docs', 'todo'));

test('an entry that leaves out the judgement\'s negation is refused and removed', () => {
    const dir = root();
    const r = main(args(dir, body('每張圖一題單選。'), [J108]), NOW);
    assert.equal(r.ok, false, r.text);
    assert.ok(r.text.split('\n').includes('MISSING: ' + J108 + ':9 「一題多選」'), r.text);
    assert.deepEqual(left(dir), [], 'the file written was removed');
});

test('an entry that names the keyword is filed', () => {
    const dir = root();
    const r = main(args(dir, body('每張圖一題單選，不要一題多選。'), [J108]), NOW);
    assert.equal(r.ok, true, r.text);
    assert.equal(r.text, 'fankeel todo: docs/todo/p-1.md');
});

test('an entry that cites the line by judgement number is filed', () => {
    const dir = root();
    const r = main(args(dir, body('每張圖一題單選（108:9）。'), [J108]), NOW);
    assert.equal(r.ok, true, r.text);
});

test('--from repeats, and only the judgement left out is listed', () => {
    const dir = root();
    const r = main(args(dir, body('每張圖一題單選，不要一題多選。'), [J108, J107]), NOW);
    assert.equal(r.ok, false, r.text);
    const missing = r.text.split('\n').filter((l) => l.startsWith('MISSING: '));
    assert.deepEqual(missing, ['MISSING: ' + J107 + ':5 「data URI」'], r.text);
    assert.deepEqual(left(dir), []);
});

test('a --from that is not there is refused before anything is written', () => {
    const dir = root();
    const r = main(args(dir, body('每張圖一題單選。'), ['docs/judgements/nope.md']), NOW);
    assert.equal(r.ok, false, r.text);
    assert.match(r.text, /^fankeel todo: --from docs\/judgements\/nope\.md not found/);
    assert.deepEqual(left(dir), []);
});

test('without --from the same entry is filed as before', () => {
    const dir = root();
    const r = main(args(dir, body('每張圖一題單選。'), []), NOW);
    assert.equal(r.ok, true, r.text);
});
