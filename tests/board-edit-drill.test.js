'use strict';
// design 2026-11-08 §4 and 證明做完: the board pane opens a detail view in place
// from its "›" badge, by click or Enter, goes back with Esc or a breadcrumb,
// jumps from a menu, and edits the view it shows.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { page, stringsLeft } = require('./station-module.js');
const { renderViews } = require('../lib/board.js');

const S = { id: 'bbbbbbbb-2222-4222-8222-222222222222', boards: [{ name: 'flow', updated: 1 }] };
const ROOT_SVG = '<svg viewBox="0 0 400 300"><g data-id="a" data-type="node"><rect class="cr-shape"/><g class="cr-badge" data-badge="a" data-view="d" tabindex="0" role="button" aria-label="Detail ›"></g></g></svg>';
const D_SVG = '<svg viewBox="0 0 200 100"><g data-id="x" data-type="node"><rect class="cr-shape"/></g></svg>';
const VIEWS = [
    { id: 'v', title: 'Root', dir: 'LR', nodes: 1, lanes: 0, forks: 0, details: 1, svg: ROOT_SVG, legend: null },
    { id: 'd', title: 'Detail', dir: 'TB', nodes: 1, lanes: 2, forks: 1, details: 0, svg: D_SVG, legend: null },
];
const state = (editable, views) => ({ svg: (views || VIEWS)[0].svg, check: { ok: true, problems: [] }, changes: [], editable, root: (views || VIEWS)[0].id, dir: 'LR', views: views || VIEWS });

function rig(editable, views) {
    const { M, win } = page(['board-edit.js']);
    const P = M['board-edit.js'];
    const sent = [];
    win.fetch = (url, opts) => {
        sent.push({ url, form: opts && opts.body });
        return Promise.resolve({ ok: true, status: 200, text: () => Promise.resolve(JSON.stringify(state(editable, views))) });
    };
    P._seed(S.id, 'flow', state(editable, views));
    const on = {};
    P.listen({ addEventListener: (t, f) => { on[t] = f; } }, 'N1');
    const pane = { getAttribute: (k) => (k === 'data-bd' ? S.id + '/flow' : null) };
    const view = { getAttribute: (k) => (k === 'data-bd-view' ? '' : null), querySelector: () => null, querySelectorAll: () => [],
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 300 }), focus() {} };
    view.closest = (s) => (s === '[data-bd-view]' ? view : s === '[data-bd]' ? pane : null);
    const badge = (to, id) => { const b = { getAttribute: (k) => (k === 'data-view' ? to : k === 'data-badge' ? id || 'a' : null) };
        b.closest = (s) => (s === '[data-badge]' ? b : s === '[data-bd-view]' ? view : s === '[data-bd]' ? pane : null); return b; };
    const crumb = (i) => { const b = { getAttribute: (k) => (k === 'data-bd-crumb' ? String(i) : null) };
        b.closest = (s) => (s === '[data-bd-crumb]' ? b : s === '[data-bd]' ? pane : null); return b; };
    const jump = (value) => { const j = { value }; j.closest = (s) => (s === '[data-bd-jump]' ? j : s === '[data-bd]' ? pane : null); return j; };
    const dirSel = (value) => { const d = { value }; d.closest = (s) => (s === '[data-bd-dir]' ? d : s === '[data-bd]' ? pane : null); return d; };
    const svg = { createSVGPoint: () => ({ x: 0, y: 0, matrixTransform() { return { x: 5, y: 6 }; } }), getScreenCTM: () => ({ inverse: () => ({}) }), querySelectorAll: () => [] };
    const onSvg = { closest: (s) => (s === '[data-bd]' ? pane : s === 'svg' ? svg : null) };
    const toolBtn = (name) => { const b = { getAttribute: (k) => (k === 'data-bd-tool' ? name : null) };
        b.closest = (s) => (s === '[data-bd]' ? pane : s === '[data-bd-tool]' ? b : null); return b; };
    const key = (target, k) => on.keydown({ target, key: k, preventDefault() {} });
    return { P, on, sent, view, badge, crumb, jump, dirSel, onSvg, toolBtn, key, html: () => P.paneHtml(S) };
}

test('at the root: breadcrumbs, the view\'s counts, a jump menu', () => {
    const r = rig(false);
    const html = r.html();
    assert.match(html, /<nav class="bd-crumbs" data-block="board-crumbs"/);
    assert.match(html, /<span class="bd-here" aria-current="page">總覽<\/span>/);
    assert.match(html, /<b>1<\/b> 個節點/);
    assert.match(html, /<b>1<\/b> 個細節 view/);
    assert.match(html, /<select class="bd-cat" data-bd-jump=""[^>]*><option value="v" selected>總覽 · 1<\/option><option value="d">Detail · 1<\/option>/);
    assert.match(html, /data-badge="a"/);
});

test('a click on "›" opens its view in place, even read-only; a breadcrumb goes back', () => {
    const r = rig(false);
    r.on.click({ target: r.badge('d') });
    let html = r.html();
    assert.match(html, /data-id="x"/);
    assert.doesNotMatch(html, /data-badge="a"/);
    assert.match(html, /<button type="button" class="bd-crumb" data-bd-crumb="0">總覽<\/button>/);
    assert.match(html, /aria-current="page">Detail</);
    assert.match(html, /<b>2<\/b> 條泳道/);
    assert.match(html, /<b>1<\/b> 個分岔條/);
    r.on.click({ target: r.crumb(0) });
    assert.match(r.html(), /data-badge="a"/);
});

test('Enter on "›" opens; Esc on the board goes back a level', () => {
    const r = rig(false);
    r.key(r.badge('d'), 'Enter');
    assert.match(r.html(), /data-id="x"/);
    r.key(r.view, 'Escape');
    assert.match(r.html(), /data-badge="a"/);
    r.key(r.view, 'Escape');
    assert.match(r.html(), /data-badge="a"/, 'Esc at the root stays');
});

test('the jump menu goes to any view and back to the root', () => {
    const r = rig(false);
    r.on.change({ target: r.jump('d') });
    assert.match(r.html(), /data-id="x"/);
    r.on.change({ target: r.jump('v') });
    const html = r.html();
    assert.match(html, /data-badge="a"/);
    assert.doesNotMatch(html, /class="bd-crumb"/, 'the root is the whole path');
    assert.match(html, /<span class="bd-here" aria-current="page">總覽<\/span>/);
});

test('Enter on the board with a node selected opens that node\'s view', () => {
    const r = rig(true);
    const svg = { querySelectorAll: () => [] };
    const node = { getAttribute: (k) => (k === 'data-id' ? 'a' : null), setAttribute() {}, ownerSVGElement: svg,
        querySelector: () => ({ getBBox: () => ({ x: 0, y: 0, width: 10, height: 10 }) }) };
    node.closest = (s) => (s === '[data-type="node"]' ? node : s === 'svg' ? svg : s === '[data-bd]' ? r.view.closest('[data-bd]') : null);
    r.on.click({ target: node });
    r.view.querySelectorAll = (s) => (s === '[data-badge]' ? [r.badge('d', 'a')] : []);
    r.key(r.view, 'Enter');
    assert.match(r.html(), /data-id="x"/);
    assert.match(r.html(), /aria-current="page">Detail</);
});

test('in the select tool a press on "›" starts no node drag, so its click still drills', () => {
    const r = rig(true);
    const captured = [];
    const node = { getAttribute: () => null, setPointerCapture: (id) => captured.push(id), ownerSVGElement: r.onSvg.closest('svg'),
        querySelector: () => ({ getBBox: () => ({ x: 0, y: 0, width: 10, height: 10 }) }) };
    const b = r.badge('d');
    const near = b.closest;
    b.closest = (s) => (s === '[data-type="node"]' ? node : near(s));
    r.on.pointerdown({ target: b, button: 0, pointerId: 1, clientX: 5, clientY: 6 });
    assert.deepEqual(captured, [], 'a captured pointer retargets the click to the node <g>');
    r.on.click({ target: b });
    assert.match(r.html(), /aria-current="page">Detail</);
});

test('in a detail view a new node and the direction go to that view', () => {
    const r = rig(true);
    r.on.click({ target: r.badge('d') });
    r.on.click({ target: r.toolBtn('add-node') });
    r.on.click({ target: r.onSvg });
    assert.equal(JSON.parse(r.sent[0].form.get('batch')).ops[0].rec.in, 'd');
    r.on.change({ target: r.dirSel('LR') });
    assert.deepEqual(JSON.parse(r.sent[1].form.get('batch')), { ops: [{ op: 'set', id: 'd', f: { dir: 'LR', flip: false } }] });
});

test('design-flow.board: every one of the nine views is reachable from the overview', async () => {
    const views = (await renderViews(fs.readFileSync(path.join(__dirname, 'fixtures', 'design-flow.board'), 'utf8'))).views;
    const r = rig(false, views);
    const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const reached = new Set([views[0].id]);
    for (const v of views.slice(1)) {
        const m = new RegExp('data-badge="([^"]+)" data-view="' + v.id + '"').exec(views[0].svg);
        assert.ok(m, 'a › into ' + v.id);
        r.on.click({ target: r.badge(v.id, m[1]) });
        assert.ok(r.html().includes('aria-current="page">' + esc(v.title) + '<'), v.id);
        reached.add(v.id);
        r.on.click({ target: r.crumb(0) });
    }
    assert.equal(reached.size, 9);
});

test('every Chinese string goes through loc() with an English entry', () => {
    assert.deepEqual(stringsLeft('board-edit.js', require('../assets/station/board-edit.js').EN), []);
});

test('station.css no longer sets the board\'s SVG text to 11px muted', () => {
    const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'station.css'), 'utf8');
    assert.match(css, /^:where\(:not\(\.bd-svg\)\)>svg text\{font-family:var\(--f-ui\);fill:var\(--muted\);font-size:11px\}$/m);
    assert.doesNotMatch(css, /^svg text\{/m);
});
