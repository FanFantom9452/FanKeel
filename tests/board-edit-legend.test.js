'use strict';
// design 2026-11-08 §6, §7 and 證明做完: the legend is an HTML strip under the
// canvas whose counts add up to the view's nodes, and lane headings stay at
// the canvas edge while the board pans (LR the left edge, TB the top).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { page, stringsLeft } = require('./station-module.js');
const { renderViews } = require('../lib/board.js');

const S = { id: 'dddddddd-4444-4444-8444-444444444444', boards: [{ name: 'flow', updated: 1 }] };
const fixture = (name) => fs.readFileSync(path.join(__dirname, 'fixtures', name), 'utf8');

function rig(views) {
    const { M } = page(['board-edit.js']);
    const P = M['board-edit.js'];
    P._seed(S.id, 'flow', { svg: views[0].svg, check: { ok: true, problems: [] }, changes: [], editable: false, root: views[0].id, dir: views[0].dir, views });
    const on = {};
    P.listen({ addEventListener: (t, f) => { on[t] = f; } }, 'N1');
    const pane = { getAttribute: (k) => (k === 'data-bd' ? S.id + '/flow' : null) };
    const jump = (value) => { const j = { value }; j.closest = (s) => (s === '[data-bd-jump]' ? j : s === '[data-bd]' ? pane : null); return j; };
    return { P, on, pane, jump, html: () => P.paneHtml(S) };
}

// The legend's numbers: each category, the uncategorised, and the fork bars.
function counted(html) {
    const legend = /<div class="bd-legend" data-block="board-legend">([\s\S]*?)<\/div><\/div>/.exec(html)[1];
    const n = (re) => [...legend.matchAll(re)].reduce((s, m) => s + Number(m[1]), 0);
    return n(/<li data-cat="[^"]*"[^>]*>(?:(?!<\/li>).)*?<span class="lg-n">(\d+)<\/span>/g) + n(/<li data-mark="fork">(?:(?!<\/li>).)*?<span class="lg-n">(\d+)<\/span>/g);
}

test('every view of the sample: the legend adds up to its nodes, with the five marks', async () => {
    const views = (await renderViews(fixture('design-flow.board'))).views;
    const r = rig(views);
    for (const v of views) {
        r.on.change({ target: r.jump(v.id) });
        const html = r.html();
        assert.match(html, /data-block="board-legend"/, v.id);
        assert.equal(counted(html), v.nodes, v.id);
        for (const m of ['solid', 'dash', 'badge', 'lane', 'fork']) assert.match(html, new RegExp('<li data-mark="' + m + '">'), v.id + ' ' + m);
        assert.ok(html.indexOf('data-block="board-legend"') > html.indexOf('data-block="board"'), 'under the canvas');
    }
});

test('the lanes fixture: seven categories, two fork bars, every count in its row', async () => {
    const views = (await renderViews(fixture('lanes-fork.board'))).views;
    const html = rig(views).html();
    assert.equal((html.match(/<li data-cat="[a-z]+"/g) || []).length, 7);
    assert.match(html, /<li data-cat="external"><span class="lg-chip"[^>]*>.*?<span class="lg-n">3<\/span>/);
    assert.match(html, /<li data-mark="fork">.*?<span class="lg-n">2<\/span>/);
    assert.equal(counted(html), 8);
});

test('a lane heading in the drawn SVG is moved to the edge the view has panned past, no further than its band', async () => {
    const svg = (await renderViews(fixture('lanes-fork.board'))).views[0].svg;
    const P = rig([{ id: 'v', svg, nodes: 0, legend: null }]).P;
    const m = /<g class="cr-lane-head" data-lane-head="user" data-stick="y" data-at="(-?[\d.]+)" data-max="([\d.]+)"/.exec(svg);
    assert.ok(m, 'TB lane heads stick along y');
    const at = Number(m[1]), max = Number(m[2]);
    assert.match(P._stick(svg, { x: 0, y: at + 50, w: 400, h: 300, s: 1 }), new RegExp(m[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' transform="translate\\(0 50\\)"'));
    assert.match(P._stick(svg, { x: 0, y: at + 1e6, w: 400, h: 300, s: 1 }), new RegExp('transform="translate\\(0 ' + max + '\\)"'));
    assert.doesNotMatch(P._stick(svg, { x: 0, y: at - 10, w: 400, h: 300, s: 1 }), /cr-lane-head[^>]*transform=/);
    assert.equal(P._stick(svg, null), svg, 'a fitted view moves nothing');
});

test('an LR heading moves along x; a pan on the live board moves the heading with it', () => {
    const { M } = page(['board-edit.js']);
    const P = M['board-edit.js'];
    const head = { attrs: { 'data-stick': 'x', 'data-at': '10', 'data-max': '500' }, getAttribute(k) { return this.attrs[k]; }, setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; } };
    const svgEl = { querySelectorAll: (s) => (s === '[data-lane-head]' ? [head] : []) };
    P._stickHeads(svgEl, { x: 30, y: 0, w: 400, h: 300, s: 1 });
    assert.equal(head.attrs.transform, 'translate(20 0)');
    P._stickHeads(svgEl, { x: 0, y: 0, w: 400, h: 300, s: 1 });
    assert.equal(head.attrs.transform, undefined);

    // ArrowDown pans the focused board by 40 units at 100%; the TB heading follows.
    const yHead = { attrs: { 'data-stick': 'y', 'data-at': '0', 'data-max': '500' }, getAttribute(k) { return this.attrs[k]; }, setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; } };
    P._seed(S.id, 'flow', { svg: '<svg viewBox="0 0 400 300"></svg>', check: { ok: true, problems: [] }, changes: [], editable: false, root: 'v' });
    const on = {};
    P.listen({ addEventListener: (t, f) => { on[t] = f; } }, 'N1');
    const pane = { getAttribute: (k) => (k === 'data-bd' ? S.id + '/flow' : null) };
    const live = { getAttribute: (k) => (k === 'viewBox' ? '0 0 400 300' : null), setAttribute() {}, querySelectorAll: (s) => (s === '[data-lane-head]' ? [yHead] : []) };
    const view = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 300 }), classList: { add() {}, remove() {} },
        querySelector: (s) => (s === 'svg' ? live : null), getAttribute: (k) => (k === 'data-bd-view' ? '' : null), focus() {} };
    view.closest = (s) => (s === '[data-bd-view]' ? view : s === '[data-bd]' ? pane : null);
    on.keydown({ target: view, key: 'ArrowDown', preventDefault() {} });
    assert.equal(yHead.attrs.transform, 'translate(0 40)');
});

test('every Chinese string goes through loc() with an English entry', () => {
    assert.deepEqual(stringsLeft('board-edit.js', require('../assets/station/board-edit.js').EN), []);
});
