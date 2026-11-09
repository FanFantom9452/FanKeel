'use strict';
// test-23: an --act step that asserts, so a drive through a page can fail.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { parseSteps, expectProbe, expectMet } = require('../lib/act.js');
const { findBrowser } = require('../lib/browser.js');
const tmp = require('./tmp.js');

const RENDER = path.join(__dirname, '..', 'scripts', 'render.js');
const run = (args) => spawnSync(process.execPath, [RENDER, ...args], { encoding: 'utf8', windowsHide: true, timeout: 90000 });

test('parseSteps reads expect with its defaults and its options', () => {
    assert.deepEqual(parseSteps('[{"expect":"#a"}]'), [{ kind: 'expect', sel: '#a', text: null, absent: false, count: null, within: 2000 }]);
    assert.deepEqual(parseSteps('[{"expect":"#a","text":"ok","count":2,"within":500},{"expect":".x","absent":true}]'), [
        { kind: 'expect', sel: '#a', text: 'ok', absent: false, count: 2, within: 500 },
        { kind: 'expect', sel: '.x', text: null, absent: true, count: null, within: 2000 },
    ]);
});

test('parseSteps refuses a bad expect, naming the step', () => {
    for (const [text, said] of [
        ['[{"expect":""}]', /^step 1: expect is a CSS selector/], ['[{"expect":"#a","text":5}]', /^step 1: expect text is a string/],
        ['[{"expect":"#a","count":-1}]', /^step 1: expect count/], ['[{"expect":"#a","count":1.5}]', /^step 1: expect count/],
        ['[{"expect":"#a","within":30001}]', /^step 1: expect within is 0 to 30000/], ['[{"expect":"#a","absent":"yes"}]', /^step 1: expect absent is true or false/],
        ['[{"expect":"#a","absent":true,"text":"x"}]', /^step 1: expect absent cannot be combined with text or count/],
        ['[{"hover":"#a"}]', /names none of click, drag, type, wait, shot, expect/],
    ]) assert.throws(() => parseSteps(text), { message: said }, text);
});

test('expectMet is null when the page agrees and a message when it does not', () => {
    const base = { kind: 'expect', sel: '#a', text: null, absent: false, count: null, within: 0 };
    assert.equal(expectMet(base, { count: 1, text: 'hello' }), null);
    assert.match(expectMet(base, { count: 0, text: '' }), /no element matches #a/);
    assert.equal(expectMet(Object.assign({}, base, { text: 'ell' }), { count: 1, text: 'hello' }), null);
    assert.match(expectMet(Object.assign({}, base, { text: 'xyz' }), { count: 1, text: 'hello' }), /text does not contain "xyz": "hello"/);
    assert.equal(expectMet(Object.assign({}, base, { count: 2 }), { count: 2, text: '' }), null);
    assert.match(expectMet(Object.assign({}, base, { count: 2 }), { count: 3, text: '' }), /expected 2 elements matching #a, found 3/);
    assert.equal(expectMet(Object.assign({}, base, { absent: true }), { count: 0, text: '' }), null);
    assert.match(expectMet(Object.assign({}, base, { absent: true }), { count: 1, text: '' }), /expected no element matching #a, found 1/);
});

test('expectProbe names the selector once, quoted', () => {
    const e = expectProbe({ sel: 'a[href="x"]' });
    assert.ok(e.includes(JSON.stringify('a[href="x"]')));
    assert.match(e, /querySelectorAll/);
});

const page = '<!doctype html><meta charset="utf-8"><body><button id="b" onclick="setTimeout(() => { document.getElementById(\'r\').textContent = \'done\'; }, 300)">go</button><p id="r"></p>';

test('a met expect lets the run finish; a failed one exits 1 with its step @slow', { skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }, () => {
    const dir = tmp('fankeel-render-expect-');
    const html = path.join(dir, 'page.html');
    fs.writeFileSync(html, page);
    const good = path.join(dir, 'good.json');
    fs.writeFileSync(good, JSON.stringify([{ click: '#b' }, { expect: '#r', text: 'done' }, { expect: '#nope', absent: true }]));
    const ok = run([html, '--act', good, '--out', path.join(dir, 'out1'), '--size', '600,400']);
    assert.equal(ok.status, 0, ok.stderr);
    const bad = path.join(dir, 'bad.json');
    fs.writeFileSync(bad, JSON.stringify([{ click: '#b' }, { expect: '#r', text: 'never', within: 800 }]));
    const no = run([html, '--act', bad, '--out', path.join(dir, 'out2'), '--size', '600,400']);
    assert.equal(no.status, 1);
    assert.match(no.stderr, /^render: step 2 \(expect #r\): text does not contain "never": "done"/);
});
