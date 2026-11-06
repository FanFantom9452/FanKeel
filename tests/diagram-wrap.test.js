'use strict';
// lib/diagram/measure.js and wrap.js: a conservative per-class text width, and
// node labels broken into lines no wider than 240px before scene() sizes them
// (docs/90-agent/plans/2026-11-06-diagram-guarantees.md Task 1).
const test = require('node:test');
const assert = require('node:assert/strict');
const { measure, lineWidth } = require('../lib/diagram/measure.js');
const { wrapLine, wrapDoc, MAX } = require('../lib/diagram/wrap.js');

test('measure: CJK is 1em, lines stack at 1.4, the widest line wins', () => {
    assert.deepEqual(measure('中'), { w: 14, h: 14 * 1.4 });
    const two = measure('ab\n中文字');
    assert.equal(two.w, 42);
    assert.equal(two.h, 2 * 14 * 1.4);
});

test('measure: wide Latin letters count wider than narrow ones, and at least the 0.6em estimate for capitals', () => {
    assert.ok(lineWidth('WWW') > lineWidth('nnn'));
    assert.ok(lineWidth('ABC') >= 3 * 14 * 0.6);
});

test('measure: @ and % are as wide as M and W, and an emoji falls on the 0.66 default column', () => {
    assert.equal(lineWidth('@'), lineWidth('M'));
    assert.equal(lineWidth('%'), lineWidth('W'));
    assert.equal(lineWidth('@%'), 2 * 14);
    assert.equal(lineWidth('😀'), 0.66 * 14);
    assert.ok(lineWidth('100%') > lineWidth('1000'), '% is wider than a digit');
});

test('wrapLine: an English sentence breaks at spaces, every line within max, no word lost', () => {
    const line = Array(40).fill('station draws boards').join(' ');
    const out = wrapLine(line, MAX);
    assert.ok(out.length > 1);
    for (const l of out) assert.ok(lineWidth(l) <= MAX, l);
    assert.equal(out.join(' '), line);
});

test('wrapLine: CJK breaks between any two characters', () => {
    const line = '長標籤要換行而不是被裁掉'.repeat(6);
    const out = wrapLine(line, MAX);
    for (const l of out) assert.ok(lineWidth(l) <= MAX, l);
    assert.equal(out.join(''), line);
});

test('wrapLine: one word longer than a line is cut by characters', () => {
    const word = 'x'.repeat(80);
    const out = wrapLine(word, MAX);
    assert.ok(out.length > 1);
    for (const l of out) assert.ok(lineWidth(l) <= MAX, l);
    assert.equal(out.join(''), word);
});

test('wrapLine: a limit narrower than one character still moves forward', () => {
    assert.deepEqual(wrapLine('中文', 1), ['中', '文']);
});

const doc = (recs) => ({ header: { chartroom: 1, root: 'v' }, recs: Object.fromEntries(recs.map((r) => [r.id, r])), unknown: [] });

test('wrapDoc: long node labels wrap; frames, short labels and edges are the same objects; the input is untouched', () => {
    const long = 'word '.repeat(80).trim();
    const d = doc([
        { kind: 'view', id: 'v' },
        { kind: 'node', id: 'f', in: 'v', shape: 'frame', label: long, w: 100, h: 100 },
        { kind: 'node', id: 'a', in: 'v', label: long },
        { kind: 'node', id: 'b', in: 'v', label: 'short' },
        { kind: 'edge', id: 'e', in: 'v', from: 'a', to: 'b', label: long },
    ]);
    const out = wrapDoc(d);
    assert.equal(d.recs.a.label, long, 'input untouched');
    assert.ok(out.recs.a.label.includes('\n'));
    for (const l of out.recs.a.label.split('\n')) assert.ok(lineWidth(l) <= MAX, l);
    assert.equal(out.recs.f, d.recs.f);
    assert.equal(out.recs.b, d.recs.b);
    assert.equal(out.recs.e, d.recs.e);
});

test('wrapDoc: a node with a fixed w wraps to w - 24, a drill-down node to w - 68, a diamond to half', () => {
    // One word is ~81px, two with a space ~167px: each w puts its limit below 167
    // and the wrong padding's limit above it, so a wrong pad joins two words a line.
    const word = 'abcdefghij';
    const label = Array(10).fill(word).join(' ');
    const out = wrapDoc(doc([
        { kind: 'node', id: 'w', in: 'v', label, w: 180, h: 40 },
        { kind: 'node', id: 'd', in: 'v', label, w: 200, h: 40, detail: 'sub' },
        { kind: 'node', id: 'k', in: 'v', label, shape: 'diamond', w: 224, h: 80 },
    ]));
    for (const l of out.recs.w.label.split('\n')) assert.ok(lineWidth(l) <= 156, l);
    assert.deepEqual(out.recs.w.label.split('\n'), Array(10).fill(word));
    for (const l of out.recs.d.label.split('\n')) assert.ok(lineWidth(l) <= 132, l);
    assert.deepEqual(out.recs.d.label.split('\n'), Array(10).fill(word));
    for (const l of out.recs.k.label.split('\n')) assert.ok(lineWidth(l) <= 100, l);
});

test('wrapDoc: a node with no label wraps its id, the text scene() would draw', () => {
    const id = 'n'.repeat(60);
    const out = wrapDoc(doc([{ kind: 'node', id, in: 'v' }]));
    assert.ok(out.recs[id].label.includes('\n'));
});
