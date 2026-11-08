'use strict';
// design 2026-11-08 §5: a .board keeps the order it was written in, a node's
// "to" stands for its plain edges, and a read then a write gives the same bytes.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const core = (f) => import(pathToFileURL(path.join(__dirname, '..', 'lib', 'chartroom', 'core', f)).href);
const SAMPLE = path.join(__dirname, 'fixtures', 'design-flow.board');
const lines = (...l) => l.join('\n') + '\n';

test('the 9-view sample reads back to the same bytes', async () => {
    const { parse, serialize } = await core('format.js');
    const text = fs.readFileSync(SAMPLE, 'utf8');
    const doc = parse(text);
    const count = (k) => Object.values(doc.recs).filter((r) => r.kind === k).length;
    assert.deepEqual([count('view'), count('node'), count('edge')], [9, 91, 95]);
    assert.equal(serialize(doc), text);
});

test('records are written in the order the author wrote them, not by id', async () => {
    const { parse, serialize, recsIn } = await core('format.js');
    const text = lines('{"chartroom":1,"root":"v"}', '{"view":"v"}', '{"node":"z","in":"v"}', '{"node":"a","in":"v"}',
        '{"edge":"e2","in":"v","from":"z","to":"a","label":"x"}', '{"edge":"e1","in":"v","from":"a","to":"z","dash":true}');
    const doc = parse(text);
    assert.equal(serialize(doc), text);
    assert.deepEqual(recsIn(doc, 'v', 'node').map((r) => r.id), ['z', 'a']);
    assert.deepEqual(recsIn(doc, 'v', 'edge').map((r) => r.id), ['e2', 'e1']);
    assert.equal(doc.recs.e2.arrow, undefined, 'no default arrow is added');
});

test('a node\'s "to" expands to edges on read and is not written out as edges', async () => {
    const { parse, serialize, recsIn } = await core('format.js');
    const text = lines('{"chartroom":1,"root":"v"}', '{"view":"v"}', '{"node":"a","in":"v","to":["b","c"]}', '{"node":"b","in":"v"}',
        '{"node":"c","in":"v"}', '{"edge":"x","in":"v","from":"b","to":"c","label":"then"}');
    const doc = parse(text);
    assert.deepEqual(doc.recs['a->b'], { kind: 'edge', id: 'a->b', in: 'v', from: 'a', to: 'b' });
    assert.deepEqual(doc.recs['a->c'], { kind: 'edge', id: 'a->c', in: 'v', from: 'a', to: 'c' });
    assert.deepEqual([...doc.derived], [['a->b', 'a'], ['a->c', 'a']]);
    assert.deepEqual(recsIn(doc, 'v', 'edge').map((r) => r.id), ['a->b', 'a->c', 'x'], 'an expanded edge sits right after its node');
    assert.equal(serialize(doc), text);
});

test('an expanded id that is already taken gets #2, #3', async () => {
    const { parse, serialize } = await core('format.js');
    const text = lines('{"chartroom":1,"root":"v"}', '{"view":"v"}', '{"node":"a","in":"v","to":["b","b"]}', '{"node":"b","in":"v"}',
        '{"edge":"a->b","in":"v","from":"a","to":"b","label":"own"}');
    const doc = parse(text);
    assert.equal(doc.recs['a->b'].label, 'own');
    assert.deepEqual([...doc.derived.keys()], ['a->b#2', 'a->b#3']);
    assert.equal(serialize(doc), text);
});

test('fields: fork is a shape; lane and to are node fields after the old ones; to is a list of node ids', async () => {
    const { SHAPES, fieldOrder, checkValue } = await core('fields.js');
    assert.equal(SHAPES[SHAPES.length - 1], 'fork');
    assert.deepEqual(fieldOrder('node').slice(-3), ['strokeWidth', 'lane', 'to']);
    assert.equal(checkValue('nodes', ['a', 'b']), true);
    for (const bad of [[], [''], [1], 'a']) assert.equal(checkValue('nodes', bad), false);
});

test('a doc with no file order still writes the root view first, then by id', async () => {
    const { emptyDoc, serialize } = await core('format.js');
    const doc = emptyDoc('t');
    doc.recs.b = { kind: 'node', id: 'b', in: 'root' };
    doc.recs.a = { kind: 'node', id: 'a', in: 'root' };
    assert.equal(serialize(doc), lines('{"chartroom":1,"title":"t","root":"root"}', '{"view":"root","title":"t"}', '{"node":"a","in":"root"}', '{"node":"b","in":"root"}'));
});
