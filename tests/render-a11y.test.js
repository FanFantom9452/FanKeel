'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { classify, ratio } = require('../lib/probes/a11y.js');
const { findBrowser } = require('../lib/browser.js');
const tmp = require('./tmp.js');

const raw = (o) => Object.assign({ reflow: { sw: 320, cw: 320 }, focus: [], contrast: [], targets: [], motion: { declared: 0, media: false } }, o);

test('a page wider than 320 at 320 is a reflow error', () => {
    assert.deepEqual(classify(raw({ reflow: { sw: 400, cw: 320 } })).errors.map((e) => e.check), ['reflow']);
    assert.deepEqual(classify(raw({ reflow: { sw: 321, cw: 320 } })).errors, []);
});

test('a focusable with no indicator is a focus-visible error', () => {
    const got = classify(raw({ focus: [{ sel: 'button#go', indicator: false }, { sel: 'a#ok', indicator: true }] }));
    assert.deepEqual(got.errors, [{ check: 'focus-visible', sel: 'button#go', detail: 'no outline, shadow or colour change when focused' }]);
    assert.deepEqual(got.findings, ['focus-visible button#go: no outline, shadow or colour change when focused']);
});

test('contrast below 4.5:1 (3:1 for large text) is an error, per state', () => {
    assert.ok(Math.abs(ratio([0, 0, 0], [255, 255, 255]) - 21) < 0.01);
    const got = classify(raw({ contrast: [
        { sel: 'p#a', state: 'default', fg: [119, 119, 119], bg: [255, 255, 255], large: false },
        { sel: 'h1#b', state: 'default', fg: [119, 119, 119], bg: [255, 255, 255], large: true },
    ] }));
    assert.deepEqual(got.errors.map((e) => [e.check, e.sel]), [['contrast', 'p#a']]);
});

test('a target under 44x44 is a tap-target error; two targets under 8px apart are tap-spacing', () => {
    const t = (sel, x, y, w, h) => ({ sel, x, y, w, h });
    const got = classify(raw({ targets: [t('a', 0, 0, 30, 30), t('b', 0, 100, 44, 44), t('c', 50, 100, 44, 44)] }));
    assert.deepEqual(got.errors.map((e) => [e.check, e.sel]), [['tap-target', 'a'], ['tap-spacing', 'b|c']]);
});

test('motion declared over 200ms with no prefers-reduced-motion rule is an error', () => {
    assert.deepEqual(classify(raw({ motion: { declared: 2, media: false } })).errors.map((e) => e.check), ['reduced-motion']);
    assert.deepEqual(classify(raw({ motion: { declared: 2, media: true } })).errors, []);
});

// Before the probe existed the same run wrote no `a11y` key at all, so the two
// entries below were never in index.json (the condition's "before" half).
test('a button with outline:none and a 400px block at width 320 give two errors in index.json @slow', { skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }, () => {
    const dir = tmp('fankeel-a11y-');
    const page = path.join(dir, 'p.html');
    fs.writeFileSync(page, '<!doctype html><meta charset="utf-8"><body><button id="b" style="outline:none;border:0;background:#eee">go</button><div data-block="wide" style="width:400px;height:20px;background:#ccc"></div></body>');
    const cfg = path.join(dir, 'render.json');
    fs.writeFileSync(cfg, JSON.stringify({ pages: [{ name: 'p', url: page }], roles: [{ name: 'guest' }] }));
    const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'render.js'), '--config', cfg, '--out', dir, '--a11y'], { encoding: 'utf8', windowsHide: true, timeout: 120000 });
    assert.equal(r.status, 0, r.stderr + r.stdout);
    const checks = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8')).cells[0].a11y.errors.map((e) => e.check);
    assert.ok(checks.includes('focus-visible') && checks.includes('reflow'), checks.join(','));
});

test('targets at 43 and 44, and gaps at 7 and 8, sit on the right side of the line', () => {
    const t = (sel, x, y, w, h) => ({ sel, x, y, w, h });
    assert.deepEqual(classify(raw({ targets: [t('a', 0, 0, 43, 44)] })).errors.map((e) => e.check), ['tap-target']);
    assert.deepEqual(classify(raw({ targets: [t('a', 0, 0, 44, 43)] })).errors.map((e) => e.check), ['tap-target']);
    assert.deepEqual(classify(raw({ targets: [t('a', 0, 0, 44, 44)] })).errors, []);
    assert.deepEqual(classify(raw({ targets: [t('a', 0, 0, 44, 44), t('b', 51, 0, 44, 44)] })).errors.map((e) => e.check), ['tap-spacing']);
    assert.deepEqual(classify(raw({ targets: [t('a', 0, 0, 44, 44), t('b', 52, 0, 44, 44)] })).errors, []);
});

test('contrast just over the line passes and just under fails, 4.5 for text and 3 for large text', () => {
    const grey = (g, large) => classify(raw({ contrast: [{ sel: 'p', state: 'default', fg: [g, g, g], bg: [255, 255, 255], large }] })).errors.length;
    assert.ok(ratio([118, 118, 118], [255, 255, 255]) >= 4.5 && ratio([119, 119, 119], [255, 255, 255]) < 4.5);
    assert.equal(grey(118, false), 0);
    assert.equal(grey(119, false), 1);
    assert.ok(ratio([148, 148, 148], [255, 255, 255]) >= 3 && ratio([149, 149, 149], [255, 255, 255]) < 3);
    assert.equal(grey(148, true), 0);
    assert.equal(grey(149, true), 1);
});

test('unmeasured items come through classify as notes, not errors', () => {
    const got = classify(raw({ unmeasured: [{ check: 'contrast', sel: 'p#a', why: 'gradient' }] }));
    assert.deepEqual(got.errors, []);
    assert.deepEqual(got.unmeasured, ['contrast p#a: gradient']);
    assert.deepEqual(classify(raw({})).unmeasured, []);
});

function cells(pages) {
    const dir = tmp('fankeel-a11y-');
    const list = pages.map(([name, html, extra]) => {
        const page = path.join(dir, name + '.html');
        fs.writeFileSync(page, '<!doctype html><meta charset="utf-8">' + html);
        if (extra) fs.writeFileSync(path.join(dir, extra[0]), extra[1]);
        return { name, url: page };
    });
    const cfg = path.join(dir, 'render.json');
    fs.writeFileSync(cfg, JSON.stringify({ pages: list, roles: [{ name: 'guest' }] }));
    const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'render.js'), '--config', cfg, '--out', dir, '--a11y'], { encoding: 'utf8', windowsHide: true, timeout: 240000 });
    assert.equal(r.status, 0, r.stderr + r.stdout);
    const rows = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8')).cells;
    return (name) => rows.find((c) => c.page === name).a11y;
}

test('in a browser: a clean page has no error, body text and motion are measured, unreadable things are listed @slow', { skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }, () => {
    const btn = '<button style="width:60px;height:50px;outline:2px solid #00f;border:0;background:#eee;color:#000">go</button>';
    const get = cells([
        ['clean', '<body style="margin:0"><p style="color:#000">hello</p>' + btn + '</body>'],
        ['bodytext', '<body><p style="color:#bbb">pale paragraph</p><h1 style="color:#ccc">pale head</h1>' + btn + '</body>'],
        ['m199', '<style>.x{transition:color 199ms}</style><body>' + btn + '</body>'],
        ['m201', '<style>.x{transition:color 201ms}</style><body>' + btn + '</body>'],
        ['oklch', '<body><p style="color:oklch(0.9 0 0)">odd colour</p><p style="color:#000;background-image:linear-gradient(red,blue)">on gradient</p>' + btn + '</body>'],
        ['inline', '<body><p>see <a href="#x" style="outline:1px solid">this link</a></p></body>'],
        ['sheet', '<link rel="stylesheet" href="o.css"><body>' + btn + '</body>', ['o.css', '.y{transition:all 2s}']],
    ]);
    assert.deepEqual(get('clean').errors, []);
    assert.deepEqual(get('clean').unmeasured, []);
    const body = get('bodytext').errors.filter((e) => e.check === 'contrast').map((e) => e.sel);
    assert.ok(body.includes('p') && body.includes('h1'), body.join(','));
    assert.deepEqual(get('m199').errors, []);
    assert.deepEqual(get('m201').errors.map((e) => e.check), ['reduced-motion']);
    assert.equal(get('oklch').unmeasured.filter((u) => u.startsWith('contrast p:')).length, 2, get('oklch').unmeasured.join(';'));
    assert.ok(get('inline').unmeasured.some((u) => u.startsWith('tap-target a')), get('inline').unmeasured.join(';'));
    assert.ok(get('sheet').unmeasured.some((u) => u.startsWith('reduced-motion')), get('sheet').unmeasured.join(';'));
});

test('run turns focus emulation on before it evaluates the page, so :focus-visible matches a scripted focus', async () => {
    const { run } = require('../lib/probes/a11y.js');
    const sent = [];
    const cdp = { send: async (method, params) => { sent.push(method + ':' + ((params && params.expression) || '').slice(0, 2)); return { result: { value: { reflow: {}, sw: 0, cw: 0, focus: [], contrast: [], targets: [], motion: { declared: 0, media: false }, unmeasured: [] } } }; } };
    await run(cdp, { size: [412, 680] });
    const emu = sent.findIndex((s) => s.startsWith('Emulation.setFocusEmulationEnabled'));
    const collect = sent.findIndex((s) => s.startsWith('Runtime.evaluate:(f'));
    assert.ok(emu >= 0 && collect > emu, sent.join(' | '));
});

test('run sends a key event before it evaluates the page, so a click earlier in the act does not hide :focus-visible', async () => {
    const { run } = require('../lib/probes/a11y.js');
    const sent = [];
    const cdp = { send: async (method, params) => { sent.push(method + ':' + ((params && params.expression) || '').slice(0, 2)); return { result: { value: { reflow: {}, sw: 0, cw: 0, focus: [], contrast: [], targets: [], motion: { declared: 0, media: false }, unmeasured: [] } } }; } };
    await run(cdp, { size: [412, 680] });
    const key = sent.findIndex((s) => s.startsWith('Input.dispatchKeyEvent'));
    const collect = sent.findIndex((s) => s.startsWith('Runtime.evaluate:(f'));
    assert.ok(key >= 0 && collect > key, sent.join(' | '));
});
