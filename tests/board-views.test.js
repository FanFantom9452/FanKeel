'use strict';
// design 2026-11-08 §4, §6, §7 and 證明做完: every view drawn for the pane,
// a board with "to", lanes and forks checks clean and reads back to its bytes,
// and every legend adds up to its view's nodes.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { renderViews, checkBoard, load } = require('../lib/board.js');

const SAMPLE = path.join(__dirname, 'fixtures', 'design-flow.board');
const FORKS = path.join(__dirname, 'fixtures', 'lanes-fork.board');
const CLI = path.join(__dirname, '..', 'scripts', 'board.js');
const lines = (...l) => l.join('\n') + '\n';

test('the sample: nine views, root first, each drawn without the SVG legend, each legend adding up', async () => {
    const r = await renderViews(fs.readFileSync(SAMPLE, 'utf8'));
    assert.equal(r.root, 'overview');
    assert.equal(r.views.length, 9);
    assert.equal(r.views[0].id, 'overview');
    assert.equal(r.views.reduce((s, v) => s + v.nodes, 0), 91);
    assert.equal(r.views[0].details, 8);
    for (const v of r.views) {
        assert.match(v.svg, /^<svg /, v.id);
        assert.doesNotMatch(v.svg, /data-legend/, v.id);
        const lg = v.legend;
        assert.equal(lg.rows.reduce((s, x) => s + x.n, 0) + lg.uncategorized + lg.forks, v.nodes, v.id);
    }
    for (const v of r.views.slice(1)) assert.match(r.views[0].svg, new RegExp('data-view="' + v.id + '"'), 'the overview has a › into ' + v.id);
});

test('lanes and forks: the check is clean and the CLI prints ok and exits 0', async () => {
    const r = await checkBoard(fs.readFileSync(FORKS, 'utf8'));
    assert.deepEqual(r.problems, []);
    assert.equal(r.ok, true);
    const cli = spawnSync(process.execPath, [CLI, 'check', FORKS], { encoding: 'utf8' });
    assert.equal(cli.status, 0);
    assert.equal(cli.stdout, 'ok: 0 problems\n');
});

test('lanes and forks: same bytes back, same lane in one band, the branches after the fork in one layer', async () => {
    const text = fs.readFileSync(FORKS, 'utf8');
    const m = await load();
    const { serialize } = await import(pathToFileURL(path.join(__dirname, '..', 'lib', 'chartroom', 'core', 'format.js')).href);
    const doc = m.parse(text);
    assert.equal(serialize(doc), text);
    const sc = m.scene(doc, 'flow');
    const band = (name) => sc.items.find((it) => it.type === 'lane' && it.name === name);
    for (const it of sc.items.filter((x) => x.type === 'node' && typeof doc.recs[x.id].lane === 'string')) {
        const b = band(doc.recs[it.id].lane);
        assert.ok(it.x >= b.x && it.x + it.w <= b.x + b.w && it.y >= b.y && it.y + it.h <= b.y + b.h, it.id + ' in lane ' + b.name);
    }
    assert.equal(new Set(['r1', 'r2', 'r3'].map((id) => sc.boxes.get(id).y)).size, 1);
});

test('lanes and forks: the view counts them and marks the mockup blocks', async () => {
    const v = (await renderViews(fs.readFileSync(FORKS, 'utf8'))).views[0];
    assert.deepEqual([v.nodes, v.lanes, v.forks, v.details, v.dir], [8, 3, 2, 0, 'TB']);
    assert.equal((v.svg.match(/data-block="board-lanes"/g) || []).length, 1);
    assert.equal((v.svg.match(/data-block="board-fork"/g) || []).length, 2);
});

test('a fork with no edge out, and a lane that is not a string, are errors on their lines', async () => {
    const r = await checkBoard(lines('{"chartroom":1,"root":"v"}', '{"view":"v"}', '{"node":"a","in":"v","to":["f"]}', '{"node":"f","in":"v","shape":"fork"}', '{"node":"b","in":"v","lane":3}'));
    assert.equal(r.ok, false);
    const fork = r.problems.find((p) => p.code === 'fork-ends');
    assert.deepEqual([fork.id, fork.line, fork.level], ['f', 4, 'error']);
    assert.ok(fork.fix.length > 0);
    assert.ok(r.problems.some((p) => p.code === 'bad-field' && p.id === 'b' && p.line === 5));
});

test('"to" a missing node is a bad-ref on the node\'s own line', async () => {
    const r = await checkBoard(lines('{"chartroom":1,"root":"v"}', '{"view":"v"}', '{"node":"a","in":"v","to":["ghost"]}'));
    const p = r.problems.find((x) => x.code === 'bad-ref');
    assert.deepEqual([p.id, p.line], ['a->ghost', 3]);
});

test('fk:step and fk:gate are known; the unknown-category fix names all seven', async () => {
    const r = await checkBoard(lines('{"chartroom":1,"root":"v"}', '{"view":"v"}', '{"node":"a","in":"v","icon":"fk:step"}', '{"node":"b","in":"v","icon":"fk:gate"}', '{"node":"c","in":"v","icon":"fk:robot"}'));
    const bad = r.problems.filter((p) => p.code === 'unknown-category');
    assert.deepEqual(bad.map((p) => p.id), ['c']);
    assert.match(bad[0].fix, /fk:step, fk:gate, fk:ui, fk:service, fk:store, fk:queue, fk:external/);
});
