'use strict';
// design 2026-11-08 §5 and §8: an edit on a board written with "to" keeps it
// written that way, undo gives back the same bytes, and the README says this
// copy of Chartroom is the one to edit.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const core = (f) => import(pathToFileURL(path.join(__dirname, '..', 'lib', 'chartroom', 'core', f)).href);
const lines = (...l) => l.join('\n') + '\n';
const BASE = lines('{"chartroom":1,"root":"v"}', '{"view":"v"}', '{"node":"z","in":"v","label":"Z","to":["b","c"]}',
    '{"node":"b","in":"v","to":["c"]}', '{"node":"c","in":"v"}');

test('deleting an expanded edge takes its target out of "to"; undo puts the bytes back', async () => {
    const { parse, serialize } = await core('format.js');
    const { apply } = await core('ops.js');
    const r = apply(parse(BASE), { ops: [{ op: 'del', id: 'z->b' }] });
    assert.equal(serialize(r.doc), BASE.replace('"to":["b","c"]', '"to":["c"]'));
    assert.equal(serialize(apply(r.doc, r.inverse).doc), BASE);
});

test('setting a field on an expanded edge writes it as its own record; undo folds it back', async () => {
    const { parse, serialize } = await core('format.js');
    const { apply } = await core('ops.js');
    const r = apply(parse(BASE), { ops: [{ op: 'set', id: 'z->c', f: { label: 'later' } }] });
    assert.equal(serialize(r.doc), BASE.replace('"to":["b","c"]', '"to":["b"]') + '{"edge":"z->c","in":"v","from":"z","to":"c","label":"later"}\n');
    assert.equal(serialize(apply(r.doc, r.inverse).doc), BASE);
});

test('deleting a node takes it out of every "to"; undo restores it in its place', async () => {
    const { parse, serialize } = await core('format.js');
    const { apply } = await core('ops.js');
    const r = apply(parse(BASE), { ops: [{ op: 'del', id: 'c' }] });
    assert.equal(serialize(r.doc), lines('{"chartroom":1,"root":"v"}', '{"view":"v"}', '{"node":"z","in":"v","label":"Z","to":["b"]}', '{"node":"b","in":"v"}'));
    assert.equal(serialize(apply(r.doc, r.inverse).doc), BASE);
});

test('an added node goes after the records already there, which keep their order', async () => {
    const { parse, serialize } = await core('format.js');
    const { apply } = await core('ops.js');
    const r = apply(parse(BASE), { ops: [{ op: 'add', rec: { node: 'a', in: 'v' } }] });
    assert.equal(serialize(r.doc), BASE + '{"node":"a","in":"v"}\n');
});

test('"to" a missing node is a reference problem, charged to the op that wrote it', async () => {
    const { parse } = await core('format.js');
    const { apply, BatchError } = await core('ops.js');
    assert.throws(() => apply(parse(BASE), { ops: [{ op: 'set', id: 'c', f: { to: ['ghost'] } }] }),
        (e) => e instanceof BatchError && e.errors.some((x) => x.code === 'bad-ref' && x.i === 0));
});

test('diff leaves expanded edges out', async () => {
    const { parse } = await core('format.js');
    const { diff } = await core('diff.js');
    const a = parse(BASE);
    const b = parse(BASE.replace('"to":["b","c"]', '"to":["c"]'));
    assert.deepEqual(diff(a, b), [{ op: 'set', id: 'z', f: { to: ['c'] } }]);
});

test('the README says this copy is the current source and documents the new fields', () => {
    const text = fs.readFileSync(path.join(__dirname, '..', 'lib', 'chartroom', 'README.md'), 'utf8');
    assert.match(text, /current source/);
    assert.match(text, /F:\/ymlab\/Latex\/production\/Chartroom/);
    assert.match(text, /77bef70/);
    assert.doesNotMatch(text, /Do not edit/);
    assert.match(text, /src\/core\/\{format,fields,util,validate,ops,diff\}\.js/);
    for (const word of ['"to"', '`lane`', '`fork`', '"arrow":"end"']) assert.ok(text.includes(word), word);
});
