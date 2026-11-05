'use strict';
// assets/station/diagram.js: 全螢幕 draws the same figure again in a modal dialog on <body>;
// closing it removes the dialog and gives focus back to the button that opened it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'diagram.js'), 'utf8');

function boot(document) {
    const win = {};
    const box = vm.createContext({ window: win, document, module: { exports: {} } });
    vm.runInContext(SRC, box, { filename: 'diagram.js' });
    return win.FK_DIAGRAM;
}

function dialog() {
    const d = { attrs: {}, on: {}, innerHTML: '', className: '', shown: false, removed: false,
        setAttribute(k, v) { this.attrs[k] = v; }, addEventListener(t, f) { this.on[t] = f; },
        showModal() { this.shown = true; }, close() { this.on.close(); }, remove() { this.removed = true; },
        querySelector: () => null, querySelectorAll: () => [] };
    return d;
}

function figure() {
    const attrs = { 'data-l': '4' }, handlers = {};
    const pan = { innerHTML: '', style: {}, querySelectorAll: () => [], addEventListener() {} };
    const fig = {
        querySelector: (s) => (s === 'code' ? { textContent: 'flowchart TD\n  A["x < y"]-->B' } : s === '[data-dg-pan]' ? pan : s === '[data-dg-scale]' ? { textContent: '' } : s === '[data-dg-err]' ? { hidden: true } : null),
        querySelectorAll: () => [], setAttribute(k, v) { attrs[k] = String(v); }, getAttribute: (k) => attrs[k],
        removeAttribute(k) { delete attrs[k]; }, addEventListener(t, f) { handlers[t] = f; } };
    const ctl = { scale: 1, fit: 1, zoomTo() {}, zoomBy() {}, reset() {} };
    const pele = { render: () => ({ svg: '<svg></svg>' }), enableZoom: () => ctl };
    return { fig, handlers, pele };
}

test('a click on 全螢幕 opens a modal dialog on the body holding the same drawing, and closing it returns focus', () => {
    const made = [], body = [];
    const document = { head: { appendChild() {} }, body: { appendChild: (el) => body.push(el) }, createElement: () => { const d = dialog(); made.push(d); return d; } };
    const D = boot(document), f = figure();
    D.draw({ querySelectorAll: () => [f.fig] }, { pele: f.pele });
    let focused = 0;
    const from = { focus() { focused++; } };
    f.handlers.click({ target: { closest: (s) => (s === '[data-dg-full]' ? from : null) } });
    assert.equal(made.length, 1);
    const dlg = made[0];
    assert.equal(body[0], dlg);
    assert.equal(dlg.shown, true);
    assert.equal(dlg.className, 'dg-full');
    assert.match(dlg.innerHTML, /<div class="dg-full-h"><h2 id="dg-full-t\d+">mermaid 流程圖 · 全螢幕<\/h2><button type="button" class="btn dg-full-x" data-dg-close>關閉<\/button><\/div>/);
    assert.match(dlg.attrs['aria-labelledby'], /^dg-full-t\d+$/);
    assert.ok(dlg.innerHTML.includes('<div class="dg-full-b"><figure class="dg" data-mermaid data-l="4"'));
    assert.ok(dlg.innerHTML.includes('x &lt; y'), 'the source is escaped');
    dlg.on.click({ target: { closest: (s) => (s === '[data-dg-close]' ? {} : null) } });
    assert.equal(dlg.removed, true);
    assert.equal(focused, 1);
});

test('a click that is not on the close button leaves the dialog open', () => {
    const made = [];
    const document = { head: { appendChild() {} }, body: { appendChild() {} }, createElement: () => { const d = dialog(); made.push(d); return d; } };
    const D = boot(document), f = figure();
    D.draw({ querySelectorAll: () => [f.fig] }, { pele: f.pele });
    f.handlers.click({ target: { closest: (s) => (s === '[data-dg-full]' ? {} : null) } });
    made[0].on.click({ target: { closest: () => null } });
    assert.equal(made[0].removed, false);
});

test('diagram.js has English for the dialog title and the close button', () => {
    const D = boot({ head: { appendChild() {} } });
    assert.equal(D.EN['dg.fullT'], 'Mermaid diagram · full screen');
    assert.equal(D.EN['dg.close'], 'Close');
});
