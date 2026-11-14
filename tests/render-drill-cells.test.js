'use strict';
// station-96: two cells verify's render reviewer shoots for the diagram drill-in —
// the desktop one pans, drills into a stage, presses Esc and checks the reader
// stayed open; the 412 one shows the crumbs at phone width.
// 2026-11-14: both failed in a real Chrome because no step named the route
// figure. docs/02-architecture/pipeline.md draws a flow:hand fence before the
// route, so `#dlg-read [data-dg-pan]` dragged that one; and the first
// `.pele-node[data-drill]` is the route's top-left node, which the pan
// (overflow:hidden, centred) clips once diagram.js opens the route at 80%, so
// the click landed outside it. Every step now names the route figure
// (`[data-dg-at]`, set only on a drillable one), fits it whole before the
// click, and clicks `plan`, the one stage only the architectural row has.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { parseTargets } = require('../lib/shots.js');
const { parseSteps } = require('../lib/act.js');

const FILE = path.join(__dirname, '..', '.fankeel', 'render.json');
const PIPELINE = path.join(__dirname, '..', 'docs', '02-architecture', 'pipeline.md');
const FLOWS = path.join(__dirname, '..', 'assets', 'station', 'flows.json');
const text = () => fs.readFileSync(FILE, 'utf8');
const pages = () => new Map(JSON.parse(text()).pages.map((p) => [p.name, p]));
const kinds = (p) => parseSteps(JSON.stringify(p.act)).map((s) => s.kind + (s.sel ? ' ' + s.sel : s.key ? ' ' + s.key : s.name ? ' ' + s.name : ''));

const ROUTE = '#dlg-read [data-dg-at]';
const FIT = 'click ' + ROUTE + ' [data-dg-zoom="fit"]';
const NODE = 'click ' + ROUTE + ' .pele-node[data-drill="plan"]';
const CRUMB = '#dlg-read .dg-crumb[data-dg-go="top"]';

test('the desktop drill cell pans the route, fits it, drills into plan, presses Esc and checks the route came back with the reader still open', () => {
    const byName = pages();
    const base = byName.get('docs-flow');
    const p = byName.get('docs-flow-drill');
    assert.ok(p, 'docs-flow-drill');
    assert.equal(p.url, base.url);
    assert.deepEqual(p.src, base.src);
    assert.equal(p.ready, base.ready);
    assert.equal(p.viewport, undefined);
    const k = kinds(p);
    const at = (step) => { const i = k.indexOf(step); assert.ok(i >= 0, step); return i; };
    const drag = at('drag ' + ROUTE + ' [data-dg-pan]');
    const panned = at('shot drill-panned');
    const fit = at(FIT);
    const drill = at(NODE);
    const inShot = at('shot drill-in');
    const esc = at('key Escape');
    assert.ok(drag < panned && panned < fit && fit < drill && drill < inShot && inShot < esc, k.join(' | '));
    const after = p.act.slice(esc + 1);
    assert.ok(after.some((s) => s.expect === CRUMB && s.absent === true), 'the crumbs left the stage');
    assert.ok(after.some((s) => s.expect === '#dlg-read[open]'), 'Esc did not close the reader');
});

test('the 412 cell fits the route, drills into plan and waits for the crumbs, without the pan', () => {
    const p = pages().get('docs-flow-drill-412');
    assert.ok(p, 'docs-flow-drill-412');
    assert.equal(p.viewport, '412,900');
    const k = kinds(p);
    assert.ok(k.indexOf(FIT) >= 0 && k.indexOf(FIT) < k.indexOf(NODE), k.join(' | '));
    assert.ok(p.act.some((s) => s.expect === CRUMB && s.absent !== true), 'the crumbs are waited for');
    assert.ok(!k.some((s) => s.startsWith('drag')), 'no pan at 412');
});

test('no step in either cell names a pan or a node outside the route figure', () => {
    for (const name of ['docs-flow-drill', 'docs-flow-drill-412']) {
        for (const step of kinds(pages().get(name))) {
            if (/\[data-dg-pan\]|\.pele-node|data-dg-zoom/.test(step)) assert.ok(step.includes(ROUTE + ' '), name + ': ' + step);
        }
    }
});

test('the cause, pinned: pipeline.md draws another fence before the route, and the route has one plan node', () => {
    const firsts = [...fs.readFileSync(PIPELINE, 'utf8').matchAll(/^```mermaid\r?\n([^\r\n]*)/gm)].map((m) => m[1].trim());
    assert.ok(firsts.includes('%% flow:route'), 'pipeline.md still draws the route');
    assert.notEqual(firsts[0], '%% flow:route', 'the route became the first fence; the scoping is still right, update this comment');
    const route = JSON.parse(fs.readFileSync(FLOWS, 'utf8')).route;
    assert.match(route, /^%% flow:route\r?\n/);
    assert.equal((route.match(/\["plan"\]/g) || []).length, 1, 'data-drill="plan" names one node');
});

test('render.json still parses, and the two cells follow docs-flow', () => {
    const t = parseTargets(text());
    for (const n of ['docs-flow-drill', 'docs-flow-drill-412']) assert.ok(t.pages.has(n), n);
    const names = JSON.parse(text()).pages.map((p) => p.name);
    assert.deepEqual(names.slice(names.indexOf('docs-flow'), names.indexOf('docs-flow') + 3), ['docs-flow', 'docs-flow-drill', 'docs-flow-drill-412']);
});
