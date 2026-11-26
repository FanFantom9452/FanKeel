'use strict';
// render-14: the stress probe measures at root font 20px (125%) and 32px (200%, WCAG 1.4.4);
// a problem is listed only under the first level where it appears.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { run, union, LEVELS } = require('../lib/probes/stress.js');
const { findBrowser } = require('../lib/browser.js');
const tmp = require('./tmp.js');

const RENDER = path.join(__dirname, '..', 'scripts', 'render.js');

test('LEVELS are 125% at 20px then 200% at 32px', () => {
    assert.deepEqual(LEVELS, [{ level: '125%', root: '20px' }, { level: '200%', root: '32px' }]);
});

test('union keeps each item once, per kind', () => {
    const a = { overflow: ['a'], clipped: [], overlap: [], cutNoTitle: [] };
    const b = { overflow: ['a', 'b'], clipped: ['c'], overlap: [], cutNoTitle: [] };
    assert.deepEqual(union(a, b), { overflow: ['a', 'b'], clipped: ['c'], overlap: [], cutNoTitle: [] });
});

test('run lists a problem under the level it first appears at, and sets 32px after the 125% measure', async () => {
    const seq = [
        { overflow: [], clipped: [], overlap: [] },
        { overflow: [], clipped: ['a x'], overlap: [] },
        { overflow: [], clipped: ['a x', 'b x'], overlap: [] },
    ];
    let n = 0;
    const layout = { EXPRESSION: 'LAYOUT', classify: () => seq[n++] };
    const sent = [];
    const cdp = { send: async (m, p) => {
        sent.push(p.expression);
        return { result: { value: p.expression.includes('textOverflow') ? [] : {} } };
    } };
    const got = await run(cdp, { layout });
    assert.deepEqual(got.added.clipped, ['a x']);
    assert.deepEqual(got.levels.map((l) => [l.level, l.root, l.added.clipped]), [['125%', '20px', ['a x']], ['200%', '32px', ['b x']]]);
    assert.deepEqual(got.findings, ['clipped a x', 'at 200% clipped b x']);
    assert.equal(got.count, 2);
    const mutate = sent.findIndex((x) => x.includes('createTreeWalker'));
    const big = sent.findIndex((x) => x.includes('"32px"'));
    const layouts = sent.map((x, i) => (x === 'LAYOUT' ? i : -1)).filter((i) => i >= 0);
    assert.equal(layouts.length, 3);
    assert.ok(mutate > layouts[0] && layouts[1] > mutate && big > layouts[1] && layouts[2] > big, sent.join(' | '));
});

test('run throws naming the root font when the page refuses the 200% level', async () => {
    const layout = { EXPRESSION: 'LAYOUT', classify: () => ({ overflow: [], clipped: [], overlap: [] }) };
    const cdp = { send: async (m, p) => (p.expression.includes('"32px"')
        ? { result: { description: 'TypeError: nope' }, exceptionDetails: { text: 'x' } }
        : { result: { value: p.expression.includes('textOverflow') ? [] : {} } }) };
    await assert.rejects(run(cdp, { layout }), /root font 32px failed: TypeError/);
});

test('in a browser: a cell that holds 9,999,999 at 125% and clips at 200% is listed only at 200% @slow', { skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }, () => {
    const dir = tmp('fankeel-stress-levels-');
    const pages = {
        late: '<div data-block="num" style="width:120px;overflow:hidden;white-space:nowrap;font-size:1rem">5</div>',
        early: '<div data-block="cell" style="width:80px;overflow:hidden;white-space:nowrap">Bob</div>',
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
    const stress = (n) => rows.find((c) => c.page === n).stress;
    assert.deepEqual(stress('late').levels[0].added.clipped, []);
    assert.deepEqual(stress('late').levels[1].added.clipped, ['num x']);
    assert.deepEqual(stress('late').added.clipped, []);
    assert.ok(stress('late').findings.includes('at 200% clipped num x'), stress('late').findings.join('; '));
    assert.deepEqual(stress('early').levels[0].added.clipped, ['cell x']);
    assert.deepEqual(stress('early').levels[1].added.clipped, []);
});
