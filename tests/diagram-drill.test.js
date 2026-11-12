'use strict';
// assets/station/diagram.js drill (spec §6, bullet 5): a route diagram (first line `%% flow:route`, lib/flows.js)
// opens a stage's hook and agent subgraph from flows.json in the same frame, with breadcrumbs
// (data-block="dg-crumbs") and Esc back up. The fixture is the shape the index's 共用介面 table gives flows.json.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { FULL_ROUTE } = require('../lib/stages.js');
const { page, stringsLeft } = require('./station-module.js');

const ASSETS = path.join(__dirname, '..', 'assets', 'station');
const ROUTE = '%% flow:route\nflowchart LR\n  survey --> design --> plan --> build --> verify --> audit --> land';
const FLOWS = { version: 1, route: ROUTE, stages: Object.fromEntries(FULL_ROUTE.map((s) => [s, '%% flow:drill:' + s + '\nflowchart TD\n  h1["UserPromptSubmit"] --> a1["fankeel-reader"]'])) };
// one node whose id is the stage, one whose label is, one that is neither
const ROUTE_NODES = [['survey', 'survey'], ['n5', 'verify'], ['legend', 'bounded 沒有 plan']];
const DRILL_NODES = [['h1', 'UserPromptSubmit'], ['a1', 'fankeel-reader']];

function loaded() { return page(['diagram.js'], {}).win; }

// Just enough DOM for draw(): one figure with its code, pan, crumbs and error line; the fake pele
// records each source it is given and gives back the nodes of that level.
function fake(code) {
    const handlers = {}, renders = [], destroyed = [], attrs = {};
    let current = [];
    const node = (id, text) => {
        const cls = new Set(), a = { 'data-id': id };
        const n = { focused: 0, focus() { n.focused++; },
            classList: { toggle: (c, on) => (on ? cls.add(c) : cls.delete(c)), contains: (c) => cls.has(c) },
            getAttribute: (k) => (k in a ? a[k] : null), setAttribute(k, v) { a[k] = String(v); },
            querySelector: (s) => (s === 'text' ? { textContent: text } : null), closest: (s) => (s === '.pele-node[data-id]' ? n : null) };
        return n;
    };
    const up = { focused: 0, focus() { up.focused++; } };
    const crumbs = { innerHTML: '', hidden: true, querySelector: (s) => (s === '[data-dg-go]' ? up : null) };
    const codeEl = { textContent: code };
    const err = { textContent: '', hidden: true };
    const pan = { innerHTML: '', addEventListener() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }),
        querySelectorAll: (s) => (s === '.pele-node.is-marked' ? current.filter((n) => n.classList.contains('is-marked')) : current) };
    const els = { code: codeEl, '[data-dg-pan]': pan, '[data-dg-crumbs]': crumbs, '[data-dg-err]': err, '[data-dg-scale]': { textContent: '' }, '[data-dg-count]': { textContent: '' } };
    const fig = { querySelector: (s) => els[s] || null, querySelectorAll: () => [],
        setAttribute(k, v) { attrs[k] = String(v); }, getAttribute: (k) => attrs[k], removeAttribute(k) { delete attrs[k]; },
        addEventListener(t, f) { handlers[t] = f; } };
    const pele = {
        render: (src) => {
            renders.push(src);
            current = (src.startsWith('%% flow:route') ? ROUTE_NODES : DRILL_NODES).map(([id, t]) => node(id, t));
            return { svg: '<svg></svg>' };
        },
        enableZoom: () => { const c = { scale: 1, fit: 1, zoomTo() {}, zoomBy() {}, reset() {}, destroy() { destroyed.push(c); } }; return c; },
    };
    return { fig, root: { querySelectorAll: () => [fig] }, pele, handlers, crumbs, codeEl, renders, destroyed, attrs, err, up, nodes: () => current };
}
const at = (f, id) => f.nodes().find((n) => n.getAttribute('data-id') === id);
const go = (el) => ({ closest: (q) => (q === '[data-dg-go]' ? el : null) });
const key = (k, target) => ({ key: k, target, preventDefault() {}, stopPropagation() {} });
const nowhere = { closest: () => null };

test('fence carries a hidden crumbs nav with data-block="dg-crumbs" between the bar and the drawing', () => {
    const h = loaded().FK_DIAGRAM.fence(ROUTE, 3);
    assert.match(h, /<\/figcaption><nav class="dg-crumbs" data-dg-crumbs data-block="dg-crumbs" aria-label="[^"]+" hidden><\/nav><div class="dg-pan"/);
});

test('a route fence marks each stage node data-drill, by id or by label, and shows the crumbs at the top level', () => {
    const f = fake(ROUTE);
    loaded().FK_DIAGRAM.draw(f.root, { pele: f.pele, flows: FLOWS });
    assert.equal(at(f, 'survey').getAttribute('data-drill'), 'survey');
    assert.equal(at(f, 'n5').getAttribute('data-drill'), 'verify');
    assert.equal(at(f, 'legend').getAttribute('data-drill'), null);
    assert.match(at(f, 'n5').getAttribute('aria-label'), /verify/);
    assert.equal(at(f, 'n5').getAttribute('aria-pressed'), null, 'a drill node is not a toggle');
    assert.equal(f.crumbs.hidden, false);
    assert.match(f.crumbs.innerHTML, /<span aria-current="page">stage 路線<\/span>/);
    assert.match(f.crumbs.innerHTML, /data-dg-go="top" disabled>/);
    assert.match(f.crumbs.innerHTML, /<code>lib\/flows\.js<\/code>/);
    assert.equal(f.attrs['data-dg-at'], 'top');
});

test('clicking a stage draws that stage\'s subgraph from flows.stages and the crumbs name it', () => {
    const f = fake(ROUTE);
    loaded().FK_DIAGRAM.draw(f.root, { pele: f.pele, flows: FLOWS });
    f.handlers.click({ target: at(f, 'n5') });
    assert.equal(f.renders.at(-1), FLOWS.stages.verify);
    assert.equal(f.codeEl.textContent, FLOWS.stages.verify, 'the source view follows the level');
    assert.equal(f.attrs['data-dg-at'], 'verify');
    assert.equal(f.destroyed.length, 1, 'the route\'s zoom is let go before the subgraph gets its own');
    assert.match(f.crumbs.innerHTML, /<button type="button" class="dg-crumb" data-dg-go="top">stage 路線<\/button>/);
    assert.match(f.crumbs.innerHTML, /<span aria-current="page">verify<\/span>/);
    assert.doesNotMatch(f.crumbs.innerHTML, /disabled/);
    assert.equal(f.up.focused, 1, 'focus moves to the crumbs');
    assert.ok(f.nodes().every((n) => n.getAttribute('data-drill') === null), 'the subgraph does not drill further');
});

test('the crumb back to the route redraws the fence\'s own source and puts focus on the stage it came from', () => {
    const f = fake(ROUTE);
    loaded().FK_DIAGRAM.draw(f.root, { pele: f.pele, flows: FLOWS });
    f.handlers.click({ target: at(f, 'n5') });
    f.handlers.click({ target: go({ disabled: false }) });
    assert.equal(f.renders.at(-1), ROUTE);
    assert.equal(f.codeEl.textContent, ROUTE);
    assert.equal(f.attrs['data-dg-at'], 'top');
    assert.equal(at(f, 'n5').focused, 1);
    assert.equal(f.destroyed.length, 2);
});

test('Esc at the top does nothing; Enter on a stage node drills; Esc in a subgraph goes back up', () => {
    const f = fake(ROUTE);
    loaded().FK_DIAGRAM.draw(f.root, { pele: f.pele, flows: FLOWS });
    const n = f.renders.length;
    let stopped = 0;
    f.handlers.keydown(Object.assign(key('Escape', nowhere), { stopPropagation() { stopped++; } }));
    assert.equal(f.renders.length, n);
    assert.equal(stopped, 0, 'at the top Esc is left to the reader dialog');
    f.handlers.keydown(key('Enter', at(f, 'survey')));
    assert.equal(f.renders.at(-1), FLOWS.stages.survey);
    f.handlers.keydown(Object.assign(key('Escape', nowhere), { stopPropagation() { stopped++; } }));
    assert.equal(f.renders.at(-1), ROUTE);
    assert.equal(stopped, 1);
});

test('on the gate page a stage node marks rather than drills', () => {
    const f = fake(ROUTE), got = [];
    loaded().FK_DIAGRAM.draw(f.root, { pele: f.pele, flows: FLOWS, mark: true, onMark: (m) => got.push(m.length) });
    assert.equal(at(f, 'n5').getAttribute('data-drill'), null);
    f.handlers.click({ target: at(f, 'n5') });
    assert.equal(f.renders.length, 1);
    assert.deepEqual(got, [1]);
    assert.equal(f.crumbs.hidden, true);
});

test('a fence that is not the route, or flows that are missing or the wrong version, draws as before with no drill', () => {
    for (const [code, flows] of [['flowchart TD\n  survey --> verify', FLOWS], [ROUTE, null], [ROUTE, { version: 2, route: ROUTE, stages: FLOWS.stages }]]) {
        const f = fake(code);
        loaded().FK_DIAGRAM.draw(f.root, { pele: f.pele, flows });
        assert.equal(f.attrs['data-drawn'], '1', code);
        assert.ok(f.nodes().every((x) => x.getAttribute('data-drill') === null), code);
        assert.equal(f.crumbs.hidden, true, code);
        assert.equal(f.attrs['data-dg-at'], undefined, code);
    }
});

test('without o.flows, draw fetches flows.json beside diagram.js once and drills when it arrives; a failed fetch leaves the route plain', async () => {
    const win = loaded(), urls = [];
    win.fetch = (u) => { urls.push(u); return Promise.resolve({ ok: true, json: () => Promise.resolve(FLOWS) }); };
    const a = fake(ROUTE), b = fake(ROUTE);
    win.FK_DIAGRAM.draw(a.root, { pele: a.pele });
    win.FK_DIAGRAM.draw(b.root, { pele: b.pele });
    await new Promise((r) => setImmediate(r));
    assert.deepEqual(urls, ['/station/flows.json']);
    assert.equal(at(a, 'n5').getAttribute('data-drill'), 'verify');
    assert.equal(at(b, 'survey').getAttribute('data-drill'), 'survey');
    const bad = loaded(), c = fake(ROUTE);
    bad.fetch = () => Promise.resolve({ ok: false });
    bad.FK_DIAGRAM.draw(c.root, { pele: c.pele });
    await new Promise((r) => setImmediate(r));
    assert.equal(c.attrs['data-drawn'], '1');
    assert.equal(at(c, 'survey').getAttribute('data-drill'), null);
    assert.equal(c.crumbs.hidden, true);
});

// one transient failure must not switch drill off for the rest of the page's life
for (const [name, first] of [
    ['a rejected fetch', () => Promise.reject(new Error('offline'))],
    ['r.json() throwing', () => Promise.resolve({ ok: true, json() { throw new SyntaxError('Unexpected token <'); } })],
]) {
    test(`after ${name} the route draws plain, and a later draw on the same page fetches again and drills`, async () => {
        const win = loaded(), urls = [];
        win.fetch = (u) => { urls.push(u); return urls.length === 1 ? first() : Promise.resolve({ ok: true, json: () => Promise.resolve(FLOWS) }); };
        const c = fake(ROUTE), d = fake(ROUTE);
        win.FK_DIAGRAM.draw(c.root, { pele: c.pele });
        await new Promise((r) => setImmediate(r));
        assert.equal(c.attrs['data-drawn'], '1');
        assert.equal(at(c, 'survey').getAttribute('data-drill'), null);
        assert.equal(c.crumbs.hidden, true);
        win.FK_DIAGRAM.draw(d.root, { pele: d.pele });
        await new Promise((r) => setImmediate(r));
        assert.equal(urls.length, 2, 'the failure was not kept');
        assert.equal(at(d, 'n5').getAttribute('data-drill'), 'verify');
        assert.equal(d.crumbs.hidden, false);
    });
}

test('全螢幕 on a route figure opens a dialog whose drawing drills with the same flows', () => {
    const { win, doc } = page(['diagram.js'], {});
    const f = fake(ROUTE), g = fake(ROUTE), body = [];
    const dlg = { innerHTML: '', className: '', setAttribute() {}, addEventListener() {}, showModal() {},
        querySelector: () => null, querySelectorAll: (s) => (s === '[data-mermaid]' ? [g.fig] : []) };
    doc.body = { appendChild: (el) => body.push(el) };
    doc.createElement = () => dlg;
    win.FK_DIAGRAM.draw(f.root, { pele: f.pele, flows: FLOWS });
    // the dialog's figure is drawn with the pele the page's figure hands it: let that pele paint g's nodes
    Object.assign(f.pele, g.pele);
    f.handlers.click({ target: { closest: (s) => (s === '[data-dg-full]' ? {} : null) } });
    assert.deepEqual(body, [dlg]);
    assert.equal(at(g, 'n5').getAttribute('data-drill'), 'verify');
    assert.equal(g.attrs['data-dg-at'], 'top');
});

test('the generated assets/station/flows.json is the shape the drill reads: version 1, the route, one subgraph per FULL_ROUTE stage', () => {
    const got = JSON.parse(fs.readFileSync(path.join(ASSETS, 'flows.json'), 'utf8'));
    assert.equal(got.version, 1);
    assert.match(got.route, /^%% flow:route\r?\n/);
    assert.deepEqual(Object.keys(got.stages).sort(), [...FULL_ROUTE].sort());
    for (const s of FULL_ROUTE) assert.match(got.stages[s], new RegExp('^%% flow:drill:' + s + '\\r?\\n'));
});

test('diagram.js still has English for every Chinese string it shows, the drill\'s included', () => {
    assert.deepEqual(stringsLeft('diagram.js', loaded().FK_DIAGRAM.EN), []);
});

test('diagram.css lays out the crumbs: hidden until diagram.js fills them, a pointer on drill nodes, 44px targets on touch', () => {
    const css = fs.readFileSync(path.join(ASSETS, 'diagram.css'), 'utf8');
    assert.match(css, /\.dg-crumbs\{display:flex;/);
    assert.match(css, /\.dg-crumbs\[hidden\],\.dg:not\(\[data-drawn\]\) \.dg-crumbs\{display:none\}/);
    assert.match(css, /\.dg-pan \.pele-node\[data-drill\]\{cursor:pointer\}/);
    assert.match(css, /\.dg-crumb:focus-visible,\.dg-up:focus-visible\{outline:2px solid var\(--keel\)/);
    assert.match(css, /\.dg-pan \.pele-node\[data-drill\]:focus-visible>:is\(rect,path,polygon,circle,ellipse\)\{stroke:var\(--keel\)/);
    assert.match(css, /\.dg-up:disabled\{cursor:not-allowed;opacity:\.5\}/);
    assert.match(css, /\.dg-crumb:active,\.dg-up:active\{transform:scale\(\.97\)/);
    // 回上層 is a .btn: station.css's `:root[data-style=keel] .btn` (0,3,0) sets min-height:32px and padding,
    // so both of .dg-up's size rules need 0,4,0 or a phone keeps the 32px button.
    assert.match(fs.readFileSync(path.join(ASSETS, 'station.css'), 'utf8'), /:root\[data-style=keel\] \.btn\{[^}]*min-height:32px/);
    assert.match(css, /\.dg \.dg-crumbs \.btn\.dg-up\{margin-inline-start:auto;min-height:28px;height:28px;padding:0 10px;font-size:12px;/);
    assert.match(css, /@media \(pointer:coarse\)\{\.dg-crumb,\.dg \.dg-crumbs \.btn\.dg-up\{min-height:44px;height:auto\}\}/);
});
