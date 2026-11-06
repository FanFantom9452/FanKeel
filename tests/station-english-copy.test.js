'use strict';
// station-72: the bold lead-in and the sentence after it are two strings, so the English
// one carries the space; one compaction is not "1 compactions"; the turn-cost tooltip stays on the page.
const test = require('node:test');
const assert = require('node:assert/strict');
const { page } = require('./station-module.js');

const S = page(['session-page.js'], {}).M['session-page.js'];
const D = page(['days-page.js'], {}).M['days-page.js'];

test('the English sentence after a bold lead starts with a space', () => {
    assert.match(D.EN['q.tvuLead2'], /^ Cache read/);
    assert.match(S.EN['spage.tcLeadAB'], /^ Median turn/);
    assert.match(S.EN['spage.tcGrow'], /^ Context grew/);
});

test('one compaction is singular, more stay plural', () => {
    assert.equal(S.EN['spage.tcN1'], '{n} compaction');
    assert.equal(S.EN['spage.tcN'], '{n} compactions');
});

test('tcClamp keeps a centred box of that width inside the view, 8 from each edge', () => {
    assert.equal(S.tcClamp(1000, 200, 900, 0), 792);
    assert.equal(S.tcClamp(10, 200, 900, 0), 108);
    assert.equal(S.tcClamp(400, 200, 900, 0), 400);
    assert.equal(S.tcClamp(1300, 200, 900, 500), 1292);
    assert.equal(S.tcClamp(5, 0, 900, 0), 5);
    assert.equal(S.tcClamp(5, 200, 0, 0), 5);
});
