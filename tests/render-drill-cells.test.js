'use strict';
// station-96: two cells verify's render reviewer shoots for the diagram drill-in —
// the desktop one pans, drills into a stage, presses Esc and checks the reader
// stayed open; the 412 one shows the crumbs at phone width.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { parseTargets } = require('../lib/shots.js');
const { parseSteps } = require('../lib/act.js');

const FILE = path.join(__dirname, '..', '.fankeel', 'render.json');
const text = () => fs.readFileSync(FILE, 'utf8');
const pages = () => new Map(JSON.parse(text()).pages.map((p) => [p.name, p]));
const kinds = (p) => parseSteps(JSON.stringify(p.act)).map((s) => s.kind + (s.sel ? ' ' + s.sel : s.key ? ' ' + s.key : s.name ? ' ' + s.name : ''));

test('the desktop drill cell pans, drills in, presses Esc and checks the route came back with the reader still open', () => {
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
    const drag = at('drag #dlg-read [data-dg-pan]');
    const panned = at('shot drill-panned');
    const drill = at('click #dlg-read .pele-node[data-drill]');
    const inShot = at('shot drill-in');
    const esc = at('key Escape');
    assert.ok(drag < panned && panned < drill && drill < inShot && inShot < esc, k.join(' | '));
    const after = p.act.slice(esc + 1);
    assert.ok(after.some((s) => s.expect === '#dlg-read .dg-crumb[data-dg-go="top"]' && s.absent === true), 'the crumbs left the stage');
    assert.ok(after.some((s) => s.expect === '#dlg-read[open]'), 'Esc did not close the reader');
});

test('the 412 cell drills in and waits for the crumbs, without the pan', () => {
    const p = pages().get('docs-flow-drill-412');
    assert.ok(p, 'docs-flow-drill-412');
    assert.equal(p.viewport, '412,900');
    const k = kinds(p);
    assert.ok(k.includes('click #dlg-read .pele-node[data-drill]'), k.join(' | '));
    assert.ok(p.act.some((s) => s.expect === '#dlg-read .dg-crumb[data-dg-go="top"]' && s.absent !== true), 'the crumbs are waited for');
    assert.ok(!k.some((s) => s.startsWith('drag')), 'no pan at 412');
});

test('render.json still parses, and the two cells follow docs-flow', () => {
    const t = parseTargets(text());
    for (const n of ['docs-flow-drill', 'docs-flow-drill-412']) assert.ok(t.pages.has(n), n);
    const names = JSON.parse(text()).pages.map((p) => p.name);
    assert.deepEqual(names.slice(names.indexOf('docs-flow'), names.indexOf('docs-flow') + 3), ['docs-flow', 'docs-flow-drill', 'docs-flow-drill-412']);
});
