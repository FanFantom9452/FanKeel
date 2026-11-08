'use strict';

// gate-25: the gate page is held to the hierarchy in
// docs/90-agent/reference/gate-layout.md — sizes from its table, order from
// its rule 1, the description under its label (rule 3).

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { page } = require('./station-module.js');

const ROOT = path.join(__dirname, '..');
const css = fs.readFileSync(path.join(ROOT, 'assets', 'station', 'gate-frame.css'), 'utf8');
const doc = fs.readFileSync(path.join(ROOT, 'docs', '90-agent', 'reference', 'gate-layout.md'), 'utf8');

const SID = 'dddddddd-4444-4444-8444-444444444444';
const S = { id: SID, task: 'Gate layout', project: 'fankeel', pkey: 'F:\\ws/fankeel', state: 'live', stage: 'plan',
    route: ['survey', 'design', 'plan', 'build', 'land'], gateAt: Date.parse('2026-10-20T10:00:00.000Z') };
const GATE = { stage: 'plan', gate: { next: 'build the twelve tasks', questions: [{ question: 'Go to build?', header: 'plan', options: [
    { label: 'build (Recommended)', description: 'Approve the plan and start build.' },
    { label: 'rewrite', description: 'Send the plan back.' }] }] } };
const boot = () => page(['gate-frame.js'], { sessions: [S] }).M['gate-frame.js'];
const args = (extra) => Object.assign({ session: S, gate: GATE, tasks: [], reportHtml: '', shellsHtml: '' }, extra);

const rule = (sel) => {
    const at = css.indexOf(sel + '{');
    assert.ok(at >= 0, sel + ' has a rule');
    return css.slice(at, css.indexOf('}', at));
};
const size = (sel) => {
    const m = /font-size:([\d.]+)px/.exec(rule(sel));
    assert.ok(m, sel + ' sets a px font-size');
    return Number(m[1]);
};

test('the css sizes are the sizes the layout doc tables, one step smaller per level', () => {
    const rows = [...doc.matchAll(/^\| L(\d) \| [^|]+ \| `([^`]+)` \| (\d+)px \|/gm)];
    assert.equal(rows.length, 4);
    for (const m of rows) assert.equal(size(m[2]), Number(m[3]), m[2]);
    const sizes = rows.map((m) => size(m[2]));
    for (let i = 1; i < sizes.length; i++) assert.ok(sizes[i - 1] - sizes[i] >= 1, 'each level at least 1px smaller');
});

test('stem and label are bold, the description is regular and quieter', () => {
    assert.match(rule('.gt-q'), /font-weight:700/);
    assert.match(rule('.gt-l'), /font-weight:700/);
    assert.doesNotMatch(rule('.gt-d'), /font-weight:(6|7)00/);
    assert.match(rule('.gt-d'), /color:var\(--ink2\)/);
});

test('the question card runs stem, options, status line, free answer, send, next step', () => {
    const asked = { question: 'Go to build?', send() {} };
    const html = boot().frame(args({ answer: asked }));
    const at = (s) => { const i = html.indexOf(s); assert.ok(i >= 0, s); return i; };
    const order = ['class="dcard-h"', 'data-block="gate-stem"', 'data-block="gate-options"', 'class="gq-cd"', 'data-block="gate-free"', 'data-block="gate-send"', 'class="gt-next"'].map(at);
    assert.deepEqual(order, [...order].sort((a, b) => a - b));
    assert.ok(html.includes('id="gq-line"'));
});

test('inside an option the input and label come first and the description follows, its lead at L3', () => {
    const html = boot().frame(args());
    assert.match(html, /<label class="gs-hit"><input class="gs-in" type="radio"[^>]*><span class="gs-rd" aria-hidden="true"><\/span><span class="gt-l">build<span class="gt-rec">[^<]*<\/span><\/span><\/label><div class="gs-desc" data-block="gate-desc"><p class="gt-d gs-lead">Approve the plan and start build\.<\/p><\/div>/);
    assert.ok(!html.includes('data-gq-pick'), 'no pick button per option');
});
