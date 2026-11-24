'use strict';
// docs/90-agent/plans/2026-11-24-todo-patrol-5-design.md §2 (design-19,
// 任務一): a render return is held to every flow the plan claims — one that
// walks F1 and leaves out a claimed F2 is refused, as a stuck one is.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { renderFileRefusal, walkedFlows } = require('../lib/shots.js');
const tmp = require('./tmp.js');

const FIX = path.join(__dirname, 'fixtures', 'broken-flow');

function review(text) {
    const file = path.join(tmp('fankeel-walk-claimed-'), 'render-review.md');
    fs.writeFileSync(file, text);
    return file;
}

const SHIP_F1 = 'disposition: ship\nquality: ship\n\nwalk F1: ok\nkeep: 清單一進來就看得到\n';

test('only walk F1: ok, with F2 claimed, is refused though its head says ship', () => {
    const said = renderFileRefusal(review(SHIP_F1), ['F1', 'F2']);
    assert.match(said, /the plan claims F2 /);
    assert.doesNotMatch(said, /claims F1/);
    assert.match(said, /`walk F<n>: ok`/);
    assert.match(said, /render-review\.md/);
});

test('the same return passes with only F1 claimed, and with no claims as before', () => {
    const file = review(SHIP_F1);
    assert.equal(renderFileRefusal(file, ['F1']), null);
    assert.equal(renderFileRefusal(file, []), null);
    assert.equal(renderFileRefusal(file), null);
});

test('claims are case-folded, and the walked-through fixture passes F1 and F2', () => {
    assert.equal(renderFileRefusal(path.join(FIX, 'review-ok.md'), ['f1', 'F2']), null);
    assert.match(renderFileRefusal(path.join(FIX, 'review-ok.md'), ['F1', 'F2', 'f3']), /the plan claims F3 /);
});

test('a stuck walk is still refused as stuck, claims or not', () => {
    assert.match(renderFileRefusal(path.join(FIX, 'review-stuck.md'), ['F1', 'F2']), /the walk is stuck — stuck: F2 儲存/);
});

test('every claimed flow walked but the head not ship still fails on the head', () => {
    const said = renderFileRefusal(review('disposition: fix\nquality: polish\nwalk F1: ok\nwalk F2: ok\n'), ['F1', 'F2']);
    assert.match(said, /its first line is not `disposition: ship`/);
});

test('walkedFlows reads bare, listed and backticked walk lines, and nothing that is not ok', () => {
    const text = 'walk F1: ok\n- walk `F2`: ok\n* walk f3: OK\nwalk F4: stuck\npolish: walk F5: ok is quoted\n  walk F1: ok\n';
    assert.deepEqual(walkedFlows(text), ['F1', 'F2', 'F3']);
    assert.deepEqual(walkedFlows(''), []);
});
