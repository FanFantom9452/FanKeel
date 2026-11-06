'use strict';
// scripts/design-lint.js cjk-negative-tracking: calc() and var() spellings of
// a negative letter-spacing were NaN to parseFloat and slipped through
// (docs/90-agent/todo/entry-5.md).
const test = require('node:test');
const assert = require('node:assert/strict');
const { lint } = require('../scripts/design-lint.js');

const ZH = '<h1>自動化你的日常工作</h1>';
const hits = (css, html) => lint('<style>' + css + '</style>' + html, null).filter((h) => h.rule === 'cjk-negative-tracking').length;

test('a calc() negative letter-spacing on a Chinese page is a hit', () => {
    assert.equal(hits('h1{letter-spacing:calc(-0.02em)}', ZH), 1);
    assert.equal(hits('h1{letter-spacing:calc(0.02em)}', ZH), 0);
});

test('a var() that resolves to a negative letter-spacing is a hit, a positive or unknown one is not', () => {
    assert.equal(hits(':root{--track:-0.02em}h1{letter-spacing:var(--track)}', ZH), 1);
    assert.equal(hits(':root{--track:0.02em}h1{letter-spacing:var(--track)}', ZH), 0);
    assert.equal(hits('h1{letter-spacing:var(--missing)}', ZH), 0);
    assert.equal(hits('h1{letter-spacing:var(--missing,-1px)}', ZH), 1);
});

test('the plain forms still behave', () => {
    assert.equal(hits('h1{letter-spacing:-0.02em}', ZH), 1);
    assert.equal(hits('h1{letter-spacing:0}', ZH), 0);
    assert.equal(hits('h1{letter-spacing:calc(-0.02em)}', '<h1>Release notes</h1>'), 0);
});
