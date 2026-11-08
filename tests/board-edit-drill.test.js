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

// Render review 2026-11-08: fitting the 15-node overview into the pane drew its
// 14-unit labels at ~5px. A view opens at 80% from its left edge when a fit
// would be smaller; the fit button still shows the whole board.
test('a view too wide to read when fitted opens at 80% from its left edge', () => {
    const { M } = page(['board-edit.js']);
    const start = M['board-edit.js']._start;
    assert.equal(start([0, 0, 400, 300], { width: 400, height: 300 }), null, 'a board that fits readable is fitted');
    assert.equal(start([0, 0, 400, 300], { width: 0, height: 0 }), null, 'a pane not laid out decides nothing');
    const vb = JSON.parse(JSON.stringify(start([10, 20, 4000, 120], { width: 1380, height: 540 })));
    assert.deepEqual(vb, { x: 10, y: 20 - (540 / 0.8 - 120) / 2, w: 1380 / 0.8, h: 540 / 0.8, s: 0.8 });
    assert.equal(start([0, 0, 4000, 2000], { width: 380, height: 300 }).y, 0, 'a board taller than the pane starts at its top');
});

test('a loaded board settles into the readable view; the next drawing keeps it', async () => {
    const { M, win, doc } = page(['board-edit.js']);
    const P = M['board-edit.js'];
    const wide = '<svg viewBox="0 0 4000 120"><g data-id="a" data-type="node"><rect class="cr-shape"/></g></svg>';
    win.fetch = () => Promise.resolve({ ok: true, status: 200, text: () => Promise.resolve(JSON.stringify({ svg: wide, check: { ok: true, problems: [] }, changes: [], editable: false, root: 'v',
        views: [{ id: 'v', title: 'Root', dir: 'LR', nodes: 1, lanes: 0, forks: 0, details: 0, svg: wide, legend: null }] })) });
    const set = {}, pct = { textContent: '' };
    const svg = { getAttribute: (k) => (k === 'viewBox' ? '0 0 4000 120' : null), setAttribute: (k, v) => { set[k] = v; }, querySelectorAll: () => [] };
    const view = { querySelector: (s) => (s === 'svg' ? svg : s === '.bd-pct' ? pct : null), getBoundingClientRect: () => ({ left: 0, top: 0, width: 1380, height: 540 }) };
    const pane = { getAttribute: (k) => (k === 'data-bd' ? S.id + '/flow' : null), querySelector: (s) => (s === '[data-bd-view]' ? view : null) };
    doc.querySelectorAll = (s) => (s === '[data-bd]' ? [pane] : []);
    let done;
    const drawn = new Promise((res) => { done = res; });
    P.load(S, 'N1', () => done());
    await drawn;
    await new Promise((res) => setImmediate(res));
    assert.equal(set.viewBox, '0 -277.5 1725 675');
    assert.equal(pct.textContent, '80%');
    const html = P.paneHtml(S);
    assert.match(html, /viewBox="0 -277.5 1725 675"/, 'a later redraw draws the same view');
    assert.match(html, />80%<\/button>/);
});

// A loaded pane whose repaint draws P.paneHtml into a stub svg, so settle() reads what was drawn.
async function live(size, views, extra) {
    const { M, win, doc } = page(['board-edit.js']);
    const P = M['board-edit.js'];
    const st = { svg: views[0].svg, check: { ok: true, problems: [] }, changes: [], editable: false, root: views[0].id, dir: 'LR', views };
    win.fetch = () => Promise.resolve({ ok: true, status: 200, text: () => Promise.resolve(JSON.stringify(st)) });
    Object.assign(win, extra);
    const attr = {}, pct = { textContent: '' };
    const svg = { getAttribute: (k) => (k in attr ? attr[k] : null), setAttribute: (k, v) => { attr[k] = v; }, querySelectorAll: () => [] };
    const view = { querySelector: (s) => (s === 'svg' ? svg : s === '.bd-pct' ? pct : null), getBoundingClientRect: () => ({ left: 0, top: 0, width: size.width, height: size.height }), focus() {} };
    const pane = { getAttribute: (k) => (k === 'data-bd' ? S.id + '/flow' : null), querySelector: (s) => (s === '[data-bd-view]' ? view : null) };
    view.closest = (s) => (s === '[data-bd-view]' ? view : s === '[data-bd]' ? pane : null);
    doc.querySelectorAll = (s) => (s === '[data-bd]' ? [pane] : []);
    const near = (b, sel) => { b.closest = (s) => (s === sel ? b : s === '[data-bd-view]' ? view : s === '[data-bd]' ? pane : null); return b; };
    let done;
    const drawn = new Promise((res) => { done = res; });
    P.load(S, 'N1', () => {
        const html = P.paneHtml(S);
        attr.viewBox = /data-bd-view=""[\s\S]*?<svg viewBox="([^"]*)"/.exec(html)[1];
        delete attr.preserveAspectRatio;
        pct.textContent = /class="bd-pct"[^>]*>([^<]*)</.exec(html)[1];
        done();
    });
    const on = {};
    P.listen({ addEventListener: (t, f) => { on[t] = f; } }, 'N1');
    await drawn;
    await new Promise((res) => setImmediate(res));
    return {
        attr, pct, size,
        click: (b) => on.click({ target: b }),
        badge: (to) => near({ getAttribute: (k) => (k === 'data-view' ? to : k === 'data-badge' ? 'a' : null) }, '[data-badge]'),
        crumb: (i) => near({ getAttribute: (k) => (k === 'data-bd-crumb' ? String(i) : null) }, '[data-bd-crumb]'),
        zoom: (z) => near({ getAttribute: (k) => (k === 'data-bd-zoom' ? z : null) }, '[data-bd-zoom]'),
        tool: (t) => near({ getAttribute: (k) => (k === 'data-bd-tool' ? t : null) }, '[data-bd-tool]'),
        key: (k) => on.keydown({ target: view, key: k, preventDefault() {} }),
    };
}
const WIDE = '<svg viewBox="0 0 4000 120"><g data-id="a" data-type="node"><rect class="cr-shape"/><g class="cr-badge" data-badge="a" data-view="d" tabindex="0" role="button"></g></g></svg>';
const WIDE_D = '<svg viewBox="0 0 3000 100"><g data-id="x" data-type="node"><rect class="cr-shape"/></g></svg>';
const WIDE_VIEWS = [
    { id: 'v', title: 'Root', dir: 'LR', nodes: 1, lanes: 0, forks: 0, details: 1, svg: WIDE, legend: null },
    { id: 'd', title: 'Detail', dir: 'TB', nodes: 1, lanes: 0, forks: 0, details: 0, svg: WIDE_D, legend: null },
];
const PANE = { width: 1380, height: 540 };
const AT80 = '0 -277.5 1725 675', D_AT80 = '0 -287.5 1725 675';

test('a click on "›" or a crumb re-settles the view it opens at 80%', async () => {
    const r = await live(PANE, WIDE_VIEWS);
    assert.equal(r.attr.viewBox, AT80);
    r.click(r.badge('d'));
    assert.equal(r.attr.viewBox, D_AT80, 'the detail view opens readable, not fitted');
    assert.equal(r.pct.textContent, '80%');
    r.click(r.crumb(0));
    assert.equal(r.attr.viewBox, AT80, 'back at the root it opens readable again');
});

for (const [how, act] of [['the fit button', (r) => r.click(r.zoom('fit'))], ['key 0', (r) => r.key('0')]]) {
    test(how + ' shows the whole board, and the next repaint keeps it', async () => {
        const r = await live(PANE, WIDE_VIEWS);
        assert.equal(r.attr.viewBox, AT80);
        act(r);
        assert.equal(r.attr.viewBox, '0 0 4000 120');
        r.click(r.tool('select'));
        assert.equal(r.attr.viewBox, '0 0 4000 120', 'a repaint does not put 80% back');
        assert.equal(r.pct.textContent, '符合');
    });
}

for (const [how, size] of [['no width', { width: 0, height: 540 }], ['no height', { width: 1380, height: 0 }]]) {
    test('a pane with ' + how + ' decides nothing; the first repaint with a size settles it', async () => {
        const r = await live(size, WIDE_VIEWS);
        assert.equal(r.attr.viewBox, '0 0 4000 120');
        Object.assign(r.size, PANE);
        r.click(r.tool('select'));
        assert.equal(r.attr.viewBox, AT80);
        assert.equal(r.pct.textContent, '80%');
    });
}

test('a pane hidden at load settles when it first gets a size, with no repaint', async () => {
    const seen = [];
    class RO { constructor(f) { this.f = f; this.off = false; seen.push(this); } observe(el) { this.el = el; } disconnect() { this.off = true; } }
    const r = await live({ width: 0, height: 0 }, WIDE_VIEWS, { ResizeObserver: RO });
    assert.equal(r.attr.viewBox, '0 0 4000 120');
    const ro = seen[seen.length - 1];
    assert.ok(ro && ro.el && !ro.off, 'the hidden pane is watched');
    ro.f([]);
    assert.equal(r.attr.viewBox, '0 0 4000 120', 'still no size: still nothing');
    Object.assign(r.size, PANE);
    ro.f([]);
    assert.equal(r.attr.viewBox, AT80);
    assert.equal(r.pct.textContent, '80%');
    assert.ok(ro.off, 'once settled it stops watching');
});

test('at phone width a toolbar group wraps inside the pane instead of running past it', () => {
    const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'board-edit.css'), 'utf8');
    const phone = /@media \(max-width:640px\)\{([\s\S]*?)\n\}/.exec(css)[1];
    assert.match(phone, /^\s*\.bd-grp\{[^}]*flex-wrap:wrap[^}]*max-width:100%/m);
});

test('at phone width the zoom bar hangs below the drawing, in space the view reserves, never over it', () => {
    const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'board-edit.css'), 'utf8');
    const phone = /@media \(max-width:640px\)\{([\s\S]*?)\n\}/.exec(css)[1];
    const view = /^\s*\.bd-svg\.bd-view\{([^}]*)\}/m.exec(phone)[1];
    const zoom = /^\s*\.bd-zoom\{([^}]*)\}/m.exec(phone)[1];
    assert.match(view, /overflow:visible/);
    const band = Number(/margin-bottom:(\d+)px/.exec(view)[1]);
    const below = -Number(/bottom:(-\d+)px/.exec(zoom)[1]);
    // the bar is 44 + 2*3 padding tall: it must start under the view and end inside the band
    assert.ok(below >= 50, 'bar top is under the drawing: ' + below);
    assert.ok(below <= band, 'bar bottom stays in the band: ' + below + ' / ' + band);
});

test('at phone width the six edit tools sit in two rows of three, the other groups share a row', () => {
    const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'board-edit.css'), 'utf8');
    const phone = /@media \(max-width:640px\)\{([\s\S]*?)\n\}/.exec(css)[1];
    const edit = /^\s*\.bd-grp\[data-block="board-tools-edit"\]\{([^}]*)\}/m.exec(phone)[1];
    assert.match(edit, /display:grid/);
    assert.match(edit, /grid-template-columns:repeat\(3,auto\)/);
    assert.match(edit, /flex:1 1 100%/);
    assert.match(phone, /^\s*\.bd-grp\[data-block="board-tools-layout"\]\{[^}]*flex:1 1 auto/m);
    assert.match(phone, /^\s*\.bd-grp \.bd-tool,\.bd-zb\{[^}]*height:44px/m);
    assert.match(phone, /\.bd-grp \.bd-loop[^{]*\{height:44px/);
});

test('at phone width the jump menu and crumbs are 44px tall and the zoom buttons 8px apart; a pan selects no text', () => {
    const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'board-edit.css'), 'utf8');
    assert.match(css, /^@media \(max-width:640px\)\{\.bd-crumbs\{[^\n]*\.bd-jump \.bd-cat\{[^}]*height:44px\}\.bd-crumb\{height:44px\}/m);
    assert.match(/@media \(max-width:640px\)\{([\s\S]*?)\n\}/.exec(css)[1], /^\s*\.bd-zoom\{[^}]*gap:8px/m);
    assert.match(css, /^\.bd-svg\.bd-view\{user-select:none\}$/m);
    assert.match(css, /^\.bd-view input\{user-select:text\}$/m);
});
