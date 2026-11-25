'use strict';
// scripts/render.js --clip (render-12, docs/90-agent/todo/render-12.md:19): one shot of a region — a rectangle or
// a selector's box — so the render reviewer reads small text, icons and rules off a crop rather than a shrunk page
// (cookbook multimodal-crop-tool: uncropped 36 of 40 wrong, cropped 40 of 40 right).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { findBrowser, parseClip, clipRect, pngSize } = require('../scripts/render.js');
const tmp = require('./tmp.js');

const RENDER = path.join(__dirname, '..', 'scripts', 'render.js');
const run = (args) => spawnSync(process.execPath, [RENDER, ...args], { encoding: 'utf8', windowsHide: true, timeout: 120000 });

test('parseClip reads a rectangle or a selector and refuses the rest', () => {
    assert.equal(parseClip(undefined), null);
    assert.deepEqual(parseClip('10,20,300,40'), { rect: [10, 20, 300, 40] });
    assert.deepEqual(parseClip(' 0, 0, 50, 40 '), { rect: [0, 0, 50, 40] });
    assert.deepEqual(parseClip('[data-block="survey-picks"]'), { sel: '[data-block="survey-picks"]' });
    for (const bad of ['1,2,3', '1,2,0,4', '1,2,3,0', '-1,2,3,4', '1,2,3,4,5', '   ']) assert.ok(parseClip(bad).error, bad);
});

test('a bad --clip, and --clip with --config, exit 2 before any browser is looked for', () => {
    const bad = run(['page.html', '--clip', '1,2,0,4']);
    assert.equal(bad.status, 2, bad.stderr);
    assert.match(bad.stderr, /^render: --clip takes x,y,w,h/);
    const cfg = run(['--config', '--clip', '1,2,3,4']);
    assert.equal(cfg.status, 2, cfg.stderr);
    assert.match(cfg.stderr, /^render: --clip takes one page, not --config/);
});

test('clipRect: a rectangle as given; a selector is its box in page coordinates; nothing matched or no size throws', async () => {
    assert.equal(await clipRect(null, null), null);
    assert.deepEqual(await clipRect(null, { rect: [1, 2, 3, 4] }), { x: 1, y: 2, width: 3, height: 4, scale: 1 });
    const cdp = (value) => ({ send: async () => ({ result: { value } }) });
    assert.deepEqual(await clipRect(cdp([5, 600, 120, 30]), { sel: '#t' }), { x: 5, y: 600, width: 120, height: 30, scale: 1 });
    await assert.rejects(clipRect(cdp(null), { sel: '#t' }), /--clip: no element matches #t/);
    await assert.rejects(clipRect(cdp([0, 0, 0, 10]), { sel: '#t' }), /--clip: #t has no size/);
    await assert.rejects(clipRect({ send: async () => ({ exceptionDetails: { text: 'x' } }) }, { sel: '##' }), /--clip: bad selector ##/);
});

test('with a browser, --clip shoots only the named region @slow', { skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }, () => {
    const dir = tmp('fankeel-render-clip-');
    const page = path.join(dir, 'page.html');
    fs.writeFileSync(page, '<!doctype html><meta charset="utf-8"><body style="margin:0">'
        + '<div id="t" style="position:absolute;left:40px;top:60px;width:120px;height:30px;background:#c00;font-size:9px">small</div>');
    for (const [clip, w, h] of [['#t', 120, 30], ['0,0,50,40', 50, 40]]) {
        const out = path.join(dir, 'out-' + w);
        const r = run([page, '--clip', clip, '--out', out]);
        assert.equal(r.status, 0, r.stderr);
        assert.deepEqual(pngSize(path.join(out, 'render.png')), { width: w, height: h }, clip);
        assert.ok(fs.existsSync(path.join(out, 'render.html')), clip);
    }
});

test('the render reviewer crops a named block before judging it, and cites the crop', () => {
    const text = fs.readFileSync(path.join(__dirname, '..', 'agents', 'fankeel-render-reviewer.md'), 'utf8');
    assert.match(text, /--clip '\[data-block="<block>"\]'/);
    assert.match(text, /clip-<block>\/render\.png/);
});
