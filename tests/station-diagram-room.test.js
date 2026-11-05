'use strict';
// assets/station/diagram.js: the gate page's 收合 / 全螢幕 buttons in the bar, and what 收合 does to a drawn figure.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'diagram.js'), 'utf8');

function boot() {
    const win = {};
    const box = vm.createContext({ window: win, document: { head: { appendChild() {} } }, module: { exports: {} } });
    vm.runInContext(SRC, box, { filename: 'diagram.js' });
    return win.FK_DIAGRAM;
}

function figure() {
    const attrs = {}, handlers = {};
    const pan = { innerHTML: '', style: { height: '120px' }, querySelectorAll: () => [], addEventListener() {} };
    const fig = {
        querySelector: (s) => (s === 'code' ? { textContent: 'flowchart TD\n  A-->B' } : s === '[data-dg-pan]' ? pan : s === '[data-dg-scale]' ? { textContent: '' } : s === '[data-dg-err]' ? { hidden: true } : null),
        querySelectorAll: () => [], setAttribute(k, v) { attrs[k] = String(v); }, getAttribute: (k) => attrs[k],
        removeAttribute(k) { delete attrs[k]; }, addEventListener(t, f) { handlers[t] = f; } };
    const ctl = { scale: 1, fit: 1, zoomTo() {}, zoomBy() {}, reset() {} };
    const pele = { render: () => ({ svg: '<svg></svg>' }), enableZoom: () => ctl };
    return { fig, pan, attrs, handlers, pele };
}

test('fence puts 收合 and 全螢幕 in the bar and names the block', () => {
    const h = boot().fence('flowchart TD\n  A-->B', 3);
    assert.match(h, /<div class="dg-room" role="group" aria-label="圖框大小">/);
    assert.match(h, /<button type="button" class="btn" data-dg-fold aria-pressed="false" title="[^"]+">收合<\/button>/);
    assert.match(h, /<button type="button" class="btn" data-dg-full aria-haspopup="dialog">全螢幕<\/button>/);
    assert.match(h, /data-view="source" data-block="gate-diagram">/);
});

test('a click on 收合 holds the frame to one window and a second click lets it follow the drawing again', () => {
    const D = boot(), f = figure();
    D.draw({ querySelectorAll: () => [f.fig] }, { pele: f.pele });
    const btn = { attrs: {}, textContent: '收合', title: '', setAttribute(k, v) { this.attrs[k] = v; } };
    const click = () => f.handlers.click({ target: { closest: (s) => (s === '[data-dg-fold]' ? btn : null) } });
    click();
    assert.equal(f.attrs['data-fold'], '1');
    assert.equal(btn.attrs['aria-pressed'], 'true');
    assert.equal(btn.textContent, '展開全部');
    assert.equal(f.pan.style.height, '', 'a hand-dragged height is dropped');
    click();
    assert.equal(f.attrs['data-fold'], undefined);
    assert.equal(btn.attrs['aria-pressed'], 'false');
    assert.equal(btn.textContent, '收合');
});
