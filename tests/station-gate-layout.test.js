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

test('the question card runs stem, options, status line, free answer, next step', () => {
    const G = boot();
    const asked = { question: 'Go to build?', send() {} };
    const html = G.frame(args({ answer: asked }));
    const at = (s) => { const i = html.indexOf(s); assert.ok(i >= 0, s); return i; };
    const order = ['class="dcard-h"', '<h2 class="gt-q">', 'class="gt-opts"', 'class="gq-cd"', 'data-block="gate-free"', 'class="gt-next"'].map(at);
    assert.deepEqual(order, [...order].sort((a, b) => a - b));
    assert.ok(html.includes('id="gq-line"'));
});

// Rules 3 and 6 of the layout doc already hold in the code and are pinned here:
// gate-frame.js option() opens a description unless the reader closed it
// (`st.more[n] !== false`) and draws it inside the same .gq-b after the label;
// the pick button is the bordered .gq-pick, filled only for .is-rec and
// [aria-pressed="true"] (gate-frame.css), with its number key in a <kbd>.
test('descriptions start open under their label, and only the recommended or pressed pick button is filled', () => {
    const G = boot();
    const html = G.frame(args());
    assert.ok(!/id="gq-d-\d" hidden/.test(html), 'no description starts closed');
    assert.ok(html.includes('data-gq-more="1" aria-expanded="true"'));
    assert.match(html, /data-gq-pick="1" aria-pressed="false">選這個<kbd>1<\/kbd>/);
    assert.match(rule('.gq-pick'), /border:1px solid var\(--rule2\)/);
    assert.doesNotMatch(rule('.gq-pick'), /background:var\(--keel\)/);
    assert.match(rule('.gt-opts .is-rec .gq-pick,.gq-pick[aria-pressed="true"]'), /background:var\(--keel\)/);
});

test('inside an option the label comes first and its description follows in the same body', () => {
    const html = boot().frame(args());
    assert.match(html, /<div class="gq-b"><button type="button" class="gt-more"[^>]*><span class="gt-l">[^<]*(?:<span class="gt-rec">[^<]*<\/span>)?<\/span>[\s\S]*?<\/button><p class="gt-d" id="gq-d-1">Approve the plan and start build\.<\/p><\/div>/);
});
