'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { newOnly, stressText, run } = require('../lib/probes/stress.js');
const { findBrowser } = require('../lib/browser.js');
const tmp = require('./tmp.js');

const RENDER = path.join(__dirname, '..', 'scripts', 'render.js');
const none = { overflow: [], clipped: [], overlap: [], cutNoTitle: [] };

test('stressText: numbers become 9,999,999, short names 60 characters, long text 2.5 times', () => {
    assert.equal(stressText('1,234'), '9,999,999');
    assert.equal(stressText('Bob').length, 60);
    assert.equal(stressText('x'.repeat(100)).length, 250);
});

test('newOnly keeps only what the stress added', () => {
    const base = Object.assign({}, none, { clipped: ['a x'], overlap: ['a|b'] });
    const stressed = Object.assign({}, none, { clipped: ['a x', 'cell x'], overlap: ['a|b'], cutNoTitle: ['name'] });
    assert.deepEqual(newOnly(base, stressed), { overflow: [], clipped: ['cell x'], overlap: [], cutNoTitle: ['name'] });
});

test('a fixed-width cell that fits "Bob" is clipped by --stress and not before @slow', { skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }, () => {
    const dir = tmp('fankeel-stress-');
    const page = path.join(dir, 'p.html');
    fs.writeFileSync(page, '<!doctype html><meta charset="utf-8"><body><div data-block="cell" style="width:80px;overflow:hidden;white-space:nowrap">Bob</div></body>');
    const cfg = path.join(dir, 'render.json');
    fs.writeFileSync(cfg, JSON.stringify({ pages: [{ name: 'p', url: page }], roles: [{ name: 'guest' }] }));
    const r = spawnSync(process.execPath, [RENDER, '--config', cfg, '--out', dir, '--layout', '--stress'], { encoding: 'utf8', windowsHide: true, timeout: 120000 });
    assert.equal(r.status, 0, r.stderr + r.stdout);
    const cell = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8')).cells[0];
    assert.deepEqual(cell.layout.clipped, []);
    assert.deepEqual(cell.stress.added.clipped, ['cell x']);
});

test('stressText at the 40 and 41 character line, and on "Room 12", "-" and blanks', () => {
    assert.equal(stressText('a'.repeat(40)).length, 60);
    assert.equal(stressText('a'.repeat(41)).length, Math.round(41 * 2.5));
    assert.equal(stressText('Room 12').length, 60);
    assert.ok(stressText('Room 12').startsWith('Room 12 Room 12'));
    assert.equal(stressText('-').length, 60);
    assert.equal(stressText('   ').trim(), '');
    assert.equal(stressText('12.5%'), '9,999,999');
});

const fake = (fail) => ({
    send: async (m, p) => {
        const ex = p.expression;
        if (fail === 'mutate' && ex.includes('createTreeWalker')) return { result: { description: 'EvalError: no eval' }, exceptionDetails: { text: 'x' } };
        if (fail === 'cut' && ex.includes('textOverflow')) return { result: { description: 'TypeError: cut' }, exceptionDetails: { text: 'x' } };
        return { result: { value: ex.includes('textOverflow') ? [] : {} } };
    },
});
const layoutStub = { EXPRESSION: '1', classify: () => ({ overflow: [], clipped: [], overlap: [] }) };

test('run throws naming mutate when the page refuses it, and cutNoTitle when that fails', async () => {
    await assert.rejects(run(fake('mutate'), { layout: layoutStub }), /mutate failed: EvalError/);
    await assert.rejects(run(fake('cut'), { layout: layoutStub }), /cutNoTitle failed: TypeError/);
    assert.equal((await run(fake(null), { layout: layoutStub })).count, 0);
});

test('in a browser: overflow, overlap and cutNoTitle appear only when the stress causes them; a base clipping stays unreported; root font 20px counts @slow', { skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }, () => {
    const dir = tmp('fankeel-stress-');
    const pages = {
        over: '<div data-block="w" style="width:80px;white-space:nowrap">Bob</div>',
        overlap: '<div data-block="a" style="position:absolute;left:0;top:0;white-space:nowrap">Bob</div><div data-block="b" style="position:absolute;left:100px;top:0;width:50px;height:20px">x</div>',
        cut: '<div data-block="n" style="width:80px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">Bob</div>',
        titled: '<div title="Bob" data-block="n" style="width:80px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">Bob</div>',
        base: '<div data-block="cell" style="width:80px;overflow:hidden;white-space:nowrap">' + 'long text '.repeat(10) + '</div>',
        rem: '<div data-block="num" style="width:70px;overflow:hidden;white-space:nowrap;font-size:1rem">5</div>',
        calm: '<div data-block="ok" style="width:2000px;overflow:hidden">Bob</div>',
    };
    const list = Object.entries(pages).map(([name, html]) => {
        const page = path.join(dir, name + '.html');
        fs.writeFileSync(page, '<!doctype html><meta charset="utf-8"><body style="margin:0">' + html + '</body>');
        return { name, url: page };
    });
    const cfg = path.join(dir, 'render.json');
    fs.writeFileSync(cfg, JSON.stringify({ pages: list, roles: [{ name: 'guest' }] }));
    const r = spawnSync(process.execPath, [RENDER, '--config', cfg, '--out', dir, '--layout', '--stress'], { encoding: 'utf8', windowsHide: true, timeout: 240000 });
    assert.equal(r.status, 0, r.stderr + r.stdout);
    const rows = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8')).cells;
    const add = (n) => rows.find((c) => c.page === n).stress.added;
    assert.deepEqual(add('over').overflow, ['w x']);
    assert.deepEqual(add('overlap').overlap, ['a|b']);
    assert.deepEqual(add('cut').cutNoTitle, ['n']);
    assert.deepEqual(add('titled').cutNoTitle, []);
    assert.deepEqual(add('base').clipped, []);
    assert.deepEqual(rows.find((c) => c.page === 'base').layout.clipped, ['cell x']);
    assert.deepEqual(add('rem').clipped, ['num x']);
    assert.equal(rows.find((c) => c.page === 'calm').stress.count, 0);
});
