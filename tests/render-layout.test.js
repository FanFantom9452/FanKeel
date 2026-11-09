'use strict';
// scripts/render.js --layout (docs/90-agent/plans/2026-11-03-saas-user-map-design.md §7):
// the top-level data-blocks of a rendered page are measured in the page and
// judged here — overflow that shows, a cut with no ellipsis, two blocks that cross.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { classify, EXPRESSION } = require('../lib/layout.js');
const board = require('../lib/board.js');
const { findBrowser } = require('../scripts/render.js');
const tmp = require('./tmp.js');

const RENDER = path.join(__dirname, '..', 'scripts', 'render.js');
const box = (o) => Object.assign({ block: 'b', sw: 100, cw: 100, sh: 50, ch: 50, ox: 'visible', oy: 'visible', cut: false, act: [], rect: [0, 0, 100, 50] }, o);
const fit = { sw: 1600, cw: 1600, vh: 1000 };

test('classify: visible overflow is overflow, hidden with no ellipsis is clipped, a scroller is neither', () => {
    assert.deepEqual(classify({ page: fit, blocks: [
        box({ block: 'wide', sw: 300 }),
        box({ block: 'cut', sw: 300, ox: 'hidden', rect: [0, 60, 100, 50] }),
        box({ block: 'dots', sw: 300, ox: 'hidden', cut: true, rect: [0, 120, 100, 50] }),
        box({ block: 'roll', sw: 300, ox: 'auto', rect: [0, 180, 100, 50] }),
        box({ block: 'tall', sh: 90, rect: [0, 240, 100, 50] }),
    ] }), { overflow: ['wide x', 'tall y'], clipped: ['cut x'], overlap: [], largest: 'wide', firstScreen: [] });
});

test('classify: an ellipsis marks only a cut across, so a block cut downward with one is clipped; line-clamp marks a cut downward', () => {
    assert.deepEqual(classify({ page: fit, blocks: [
        box({ block: 'dots', sh: 90, oy: 'hidden', cut: true }),
        box({ block: 'clamp', sh: 90, oy: 'hidden', cut: true, clamp: true, rect: [0, 60, 100, 50] }),
    ] }).clipped, ['dots y']);
});

test('classify: a page wider than its viewport and two crossing boxes say so; a 1px seam and an empty box do not', () => {
    assert.deepEqual(classify({ page: { sw: 1700, cw: 1600, vh: 1000 }, blocks: [
        box({ block: 'a', rect: [0, 0, 100, 100], act: ['answer'] }),
        box({ block: 'b', rect: [50, 50, 100, 100] }),
        box({ block: 'c', rect: [300, 0, 120, 100] }),
        box({ block: 'd', rect: [419, 0, 100, 100] }),
        box({ block: 'gone', rect: [0, 0, 0, 0] }),
    ] }), { overflow: ['page'], clipped: [], overlap: ['a|b'], largest: 'c', firstScreen: ['answer'] });
});

test('EXPRESSION calls the in-page collector', () => {
    assert.match(EXPRESSION, /^\(function collect\(\)/);
    assert.match(EXPRESSION, /\)\(\)$/);
});

test('--layout shoots the page and writes what does not fit @slow', { skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }, () => {
    const dir = tmp('fankeel-render-layout-');
    const page = path.join(dir, 'p.html');
    const long = 'x'.repeat(80);
    const words = Array(40).fill('word').join(' ');
    fs.writeFileSync(page, '<!doctype html><html><body style="margin:0;font:16px monospace">'
        + '<div data-block="wide" style="width:200px;white-space:nowrap">' + long + '</div>'
        + '<div data-block="cut" style="width:200px;white-space:nowrap;overflow:hidden">' + long + '</div>'
        + '<div data-block="dots" style="width:200px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + long + '</div>'
        + '<div data-block="tall" style="width:200px;height:20px">' + words + '</div>'
        + '<div data-block="dotsy" style="width:200px;height:20px;overflow:hidden;text-overflow:ellipsis">' + words + '</div>'
        + '<div data-block="clamp" style="width:200px;height:20px;overflow:hidden;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:1">' + words + '</div>'
        + '<div data-block="a" style="position:absolute;left:600px;top:0;width:100px;height:100px"></div>'
        + '<div data-block="b" style="position:absolute;left:650px;top:50px;width:100px;height:100px"><button data-action="go">go</button></div>'
        + '<div data-block="low" style="position:absolute;left:0;top:2000px;width:50px;height:30px"><button data-action="later">later</button></div>'
        + '</body></html>');
    const out = path.join(dir, 'out');
    const r = spawnSync(process.execPath, [RENDER, page, '--layout', '--out', out], { encoding: 'utf8', windowsHide: true, timeout: 90000 });
    assert.equal(r.status, 0, r.stderr);
    const file = path.join(out, 'render.layout.json');
    assert.ok(r.stdout.split(/\r?\n/).includes(file), r.stdout);
    assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf8')), { overflow: ['wide x', 'tall y'], clipped: ['cut x', 'dotsy y'], overlap: ['a|b'], largest: 'a', firstScreen: ['go'] });
});

test('--config --layout gives the guest row and a login role their layout @slow', { skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }, () => {
    const dir = tmp('fankeel-render-layout-config-');
    fs.writeFileSync(path.join(dir, 'p.html'), '<!doctype html><html><body style="margin:0;font:16px monospace">'
        + '<div data-block="wide" style="width:200px;white-space:nowrap">' + 'x'.repeat(80) + '<button data-action="go">go</button></div>'
        + '</body></html>');
    const conf = path.join(dir, 'render.json');
    fs.writeFileSync(conf, JSON.stringify({ pages: [{ name: 'a', url: 'p.html' }], roles: [{ name: 'guest' }, { name: 'admin' }] }));
    const r = spawnSync(process.execPath, [RENDER, '--config', conf, '--layout', '--out', path.join(dir, 'out'), '--size', '800,600'], { encoding: 'utf8', windowsHide: true, timeout: 90000 });
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, path.join(dir, 'out', 'index.json') + '\n');
    const by = Object.fromEntries(JSON.parse(fs.readFileSync(r.stdout.trim(), 'utf8')).cells.map((c) => [c.role, c]));
    assert.deepEqual(by.guest.layout, { overflow: ['wide x'], clipped: [], overlap: [], largest: 'wide', firstScreen: ['go'] });
    assert.equal(by.admin.ok, true);
    assert.deepEqual(by.admin.layout, by.guest.layout);
});

function layoutConfig(pages) {
    const dir = tmp('fankeel-render-layout-load-');
    fs.writeFileSync(path.join(dir, 'p.html'), '<!doctype html><div data-block="a">a</div>');
    const conf = path.join(dir, 'render.json');
    fs.writeFileSync(conf, JSON.stringify({ pages, roles: [{ name: 'guest' }] }));
    const r = spawnSync(process.execPath, [RENDER, '--config', conf, '--layout', '--out', path.join(dir, 'out'), '--size', '800,600'], { encoding: 'utf8', windowsHide: true, timeout: 25000 });
    const index = path.join(dir, 'out', 'index.json');
    return { r, by: fs.existsSync(index) ? Object.fromEntries(JSON.parse(fs.readFileSync(index, 'utf8')).cells.map((c) => [c.page, c])) : null };
}

test('--config --layout fails a cell whose page did not load instead of measuring the error page @slow', { skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }, () => {
    // A missing file, not a closed port: an http page is polled for 60 s before
    // the browser is ever asked (lib/pageload.js), a file is navigated at once.
    const { r, by } = layoutConfig([{ name: 'down', url: 'missing.html' }, { name: 'up', url: 'p.html' }]);
    assert.ok(by, 'no index.json: ' + r.stderr);
    assert.equal(r.status, 1, r.stderr);
    assert.equal(by.down.ok, false);
    assert.match(by.down.error, /^screenshot: page did not load: net::ERR_FILE_NOT_FOUND/);
    assert.equal(by.down.layout, null);
    assert.equal(by.up.ok, true);
    assert.equal(by.up.layout.largest, 'a');
});

test('--config --layout survives a navigate the browser refuses and still writes index.json @slow', { skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }, () => {
    const { r, by } = layoutConfig([{ name: 'bad', url: 'http://[/' }, { name: 'up', url: 'p.html' }]);
    assert.doesNotMatch(r.stderr, /closed the DevTools connection|did not come within/);
    assert.ok(by, 'no index.json: ' + r.stderr);
    assert.equal(r.status, 1, r.stderr);
    assert.equal(by.bad.ok, false);
    assert.match(by.bad.error, /^screenshot: /);
    assert.equal(by.up.ok, true);
});

test('classify: a drawn board adds svgText for a label past its shape and svgOverlap for two shapes that cross, per svg', () => {
    const got = classify({ page: fit, blocks: [], svg: [
        { sv: 0, id: 'a', shape: [0, 0, 100, 40], texts: [[10, 10, 80, 16]] },
        { sv: 0, id: 'b', shape: [50, 20, 100, 40], texts: [[40, 30, 200, 16]] },
        { sv: 1, id: 'c', shape: [0, 0, 100, 40], texts: [] },
        { sv: 0, id: 'img', shape: null, texts: [] },
    ] });
    assert.deepEqual([got.svgText, got.svgOverlap], [['b'], ['a|b']]);
});

test('classify: a page with no drawn board keeps the old five keys', () => {
    assert.deepEqual(Object.keys(classify({ page: fit, blocks: [], svg: [] })).sort(), ['clipped', 'firstScreen', 'largest', 'overflow', 'overlap']);
});

test('--layout on drawn boards: no label spills its node, and only the pinned pair crosses @slow', { skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }, async () => {
    const dir = tmp('fankeel-render-board-');
    const want = { 'levelmark.board': [], 'long-label.board': [], 'emoji-width.board': [], 'pinned-overlap.board': ['a|b'] };
    for (const [name, overlap] of Object.entries(want)) {
        const page = path.join(dir, name + '.html');
        const svg = await board.renderBoard(fs.readFileSync(path.join(__dirname, 'fixtures', name), 'utf8'));
        fs.writeFileSync(page, '<!doctype html><html><body style="margin:0">' + svg + '</body></html>');
        const out = path.join(dir, name + '-out');
        const r = spawnSync(process.execPath, [RENDER, page, '--layout', '--out', out], { encoding: 'utf8', windowsHide: true, timeout: 90000 });
        assert.equal(r.status, 0, r.stderr);
        const got = JSON.parse(fs.readFileSync(path.join(out, 'render.layout.json'), 'utf8'));
        assert.deepEqual([got.svgText, got.svgOverlap], [[], overlap], name);
    }
});

test('classify: jobBelow lists first and find blocks below the first screen, and is absent with no jobs', () => {
    const jobs = [{ job: 'first', block: 'kpi', below: true }, { job: 'find', block: 'tools', below: true }, { job: 'first', block: 'ok', below: false }, { job: 'compare', block: 'plans', below: true }];
    assert.deepEqual(classify({ page: fit, blocks: [box({ jobs })] }).jobBelow, ['first:kpi', 'find:tools']);
    assert.deepEqual(classify({ page: fit, blocks: [box({ jobs: [{ job: 'first', block: 'ok', below: false }] })] }).jobBelow, []);
    assert.equal('jobBelow' in classify({ page: fit, blocks: [box({})] }), false);
});

test('--layout measures a job against its data-kind frame @slow', { skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }, () => {
    const dir = tmp('fankeel-render-jobs-');
    const page = path.join(dir, 'p.html');
    fs.writeFileSync(page, '<!doctype html><html><body style="margin:0">'
        + '<div data-kind="dashboard" data-block="one" style="position:absolute;top:0;left:0;width:300px;height:100px"><div data-job="first" data-block="top" style="height:20px">top</div></div>'
        + '<div data-kind="integrations" data-block="two" style="position:absolute;top:3000px;left:0;width:300px;height:2000px"><div data-job="first" data-block="near" style="height:20px"></div><div data-job="find" data-block="late" style="position:absolute;top:1500px;height:20px;width:20px"></div></div>'
        + '</body></html>');
    const out = path.join(dir, 'out');
    const r = spawnSync(process.execPath, [RENDER, page, '--layout', '--out', out, '--size', '800,600'], { encoding: 'utf8', windowsHide: true, timeout: 90000 });
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(out, 'render.layout.json'), 'utf8')).jobBelow, ['find:late']);
});
