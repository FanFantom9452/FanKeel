'use strict';
// gate-28: the gate page names the entries a patrol caught as do now where the
// reader sees them, not inside the folded TODO-patrol block.
const test = require('node:test');
const assert = require('node:assert/strict');

global.window = { STATION: { serve: false, pricesVerified: '2026-09-04' } };
const V = require('../assets/station/station.js');
const { parseReport, derive } = require('../lib/gatereport.js');

const report = (text) => ({ stage: 'survey', path: '.fankeel/build/t/survey.md', text, gate: null, parts: derive('survey', parseReport('survey', text)) });
const TEXT = [
    '結論先說：兩件事現在就能做。',
    '',
    'entries: 4 listed, 4 in TODO',
    '- do now：盤點 gate 列出抓到的條目；拿掉 <200> 字上限',
    '- waiting on：audit-1',
    '',
    '## Ready',
    '- gate-28 — 查了 gate-tab.js：do now',
    '- todo-8 — 查了 todo.js：do now',
    '- audit-1 — 查了 docs-move.js：waiting on 新機器',
    '- keep-1 — 查了 x：keep',
].join('\n');

test('the do-now titles are listed open, one per line, escaped, above the patrol fold', () => {
    const html = V.gateTabHtml({ stage: 'survey' }, report(TEXT), []);
    assert.match(html, /<div class="gv-donow" data-block="gate-donow"><b>do now 2<\/b><ul class="gv-open"><li>盤點 gate 列出抓到的條目<\/li><li>拿掉 &lt;200&gt; 字上限<\/li><\/ul><\/div>/);
    assert.ok(html.indexOf('data-block="gate-donow"') < html.indexOf('data-gv="patrol"'), 'before the fold');
});

test('the block is outside every <details>, so it shows without a click', () => {
    const html = V.gateTabHtml({ stage: 'survey' }, report(TEXT), []);
    const at = html.indexOf('data-block="gate-donow"');
    assert.ok(at > 0, 'block present');
    const before = html.slice(0, at);
    assert.equal((before.match(/<details/g) || []).length, (before.match(/<\/details>/g) || []).length);
});

test('the fold keeps the other groups and no longer repeats do now', () => {
    const html = V.gateTabHtml({ stage: 'survey' }, report(TEXT), []);
    const fold = html.slice(html.indexOf('data-gv="patrol"'));
    assert.match(fold, /<dt>waiting on<\/dt>/);
    assert.doesNotMatch(fold, /<dt>do now<\/dt>/);
});

test('a report with no do-now line draws no block', () => {
    const html = V.gateTabHtml({ stage: 'survey' }, report('結論先說。\n\nentries: 1 listed\n- keep-1 — x：keep\n'), []);
    assert.doesNotMatch(html, /gate-donow/);
});
