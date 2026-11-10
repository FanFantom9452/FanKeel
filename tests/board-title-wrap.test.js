'use strict';
// Judgement 2026-11-10-homelab-diagram-polish-rejudge item 2: a title the
// wrapper broke stays a title, and a written second line is a subtitle, in
// the node's own colour when it has one.
const test = require('node:test');
const assert = require('node:assert/strict');
const { renderBoard } = require('../lib/board.js');
const { wrapDoc } = require('../lib/diagram/wrap.js');

const LONG = '這是一個非常非常長的標題會被自動換行成兩行甚至三行的那種';
const board = (...nodes) => [{ chartroom: 1, title: 't', root: 'v' }, { view: 'v', title: 't' }, ...nodes]
    .map((r) => JSON.stringify(r)).join('\n');
const texts = (svg) => [...svg.matchAll(/<text\b([^>]*)>([^<]*)<\/text>/g)].map((m) => ({
    size: Number(/font-size="([^"]+)"/.exec(m[1])[1]),
    fill: (/ fill="([^"]+)"/.exec(m[1]) || [])[1],
    opacity: (/fill-opacity="([^"]+)"/.exec(m[1]) || [])[1],
    text: m[2],
}));

test('wrapDoc records how many lines the first written line wrapped into', () => {
    const out = wrapDoc({ recs: { a: { kind: 'node', id: 'a', label: LONG + '\n副標' } } });
    const lines = out.recs.a.label.split('\n');
    assert.ok(out.recs.a.titleRows >= 2, 'titleRows ' + out.recs.a.titleRows);
    assert.equal(lines[lines.length - 1], '副標');
    assert.equal(lines.length, out.recs.a.titleRows + 1);
    const short = { kind: 'node', id: 'b', label: '標題\n副標' };
    assert.equal(wrapDoc({ recs: { b: short } }).recs.b, short, 'a label that did not wrap is the same object, with no titleRows');
});

test('a wrapped title draws every line at the title size', async () => {
    const t = texts(await renderBoard(board({ node: 'a', in: 'v', label: LONG })));
    assert.ok(t.length >= 2, 'it wrapped into ' + t.length + ' lines');
    for (const x of t) assert.equal(x.size, 14, x.text);
});

test('a wrapped title keeps its written subtitle small', async () => {
    const t = texts(await renderBoard(board({ node: 'a', in: 'v', label: LONG + '\n副標' })));
    assert.equal(t[t.length - 1].text, '副標');
    assert.equal(t[t.length - 1].size, 12);
    for (const x of t.slice(0, -1)) assert.equal(x.size, 14, x.text);
});

test('a written second line is a subtitle in the theme\'s muted colour when the node sets none', async () => {
    const t = texts(await renderBoard(board({ node: 'a', in: 'v', label: '標題\n副標' })));
    assert.deepEqual(t.map((x) => x.size), [14, 12]);
    assert.equal(t[1].fill, '#5b6461');
    assert.equal(t[1].opacity, undefined);
});

test('a node with its own colour draws its subtitle in that colour, a little lighter', async () => {
    const t = texts(await renderBoard(board({ node: 'b', in: 'v', label: '標題\n副標', fill: '#223344', color: '#ffffff' })));
    assert.equal(t[1].fill, '#ffffff');
    assert.equal(t[1].opacity, '0.75');
});
