'use strict';
// lib/gateflow.js and lib/board.js's `"render":"mermaid"` view: the flow board a
// verify, design or ask gate draws, through the vendored pele in Node, with
// renderBoard's own drawing when pele cannot load
// (docs/90-agent/plans/2026-11-27-gate-diagram-fix-design.md §4).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const board = require('../lib/board.js');
const tmp = require('./tmp.js');

const line = (o) => JSON.stringify(o) + '\n';
const FLOW = line({ chartroom: 1, title: 'Flow', root: 'flow' })
    + line({ view: 'flow', title: 'Verify 關卡', dir: 'TB', render: 'mermaid' })
    + line({ node: 's-build', in: 'flow', label: 'Build' })
    + line({ node: 's-verify', in: 'flow', label: 'Verify', strokeWidth: 3 })
    + line({ node: 'q', in: 'flow', label: '進 land 還是退回 build', shape: 'diamond' })
    + line({ edge: 'e1', in: 'flow', from: 's-build', to: 's-verify' })
    + line({ edge: 'e2', in: 'flow', from: 's-verify', to: 'q' })
    + line({ edge: 'e3', in: 'flow', from: 'q', to: 's-build', label: 'Back to Build (Recommended)', strokeWidth: 3 })
    + line({ edge: 'e4', in: 'flow', from: 'q', to: 's-verify', label: 'Stay in Verify', dash: true });

test('toMermaid writes a flowchart with one line per node and edge, ids swapped for n<i>', async () => {
    const m = await board.load();
    const { code, ids } = board.toMermaid(m.parse(FLOW), 'flow');
    assert.equal(code.split('\n')[0], 'flowchart TB');
    assert.match(code, /n2\{"進 land 還是退回 build"\}/);
    assert.match(code, /n2 ==>\|"Back to Build \(Recommended\)"\| n0/);
    assert.match(code, /n2 -\.->\|"Stay in Verify"\| n1/);
    assert.match(code, /class n1 here/);
    assert.deepEqual([...ids.entries()], [['n0', 's-build'], ['n1', 's-verify'], ['n2', 'q']]);
});

test('renderBoard draws a "render":"mermaid" root view with pele, one .pele-node per board node', async () => {
    const svg = await board.renderBoard(FLOW);
    assert.match(svg, /^<svg[^>]* class="pele pele-flowchart"/);
    for (const id of ['s-build', 's-verify', 'q']) assert.match(svg, new RegExp('class="pele-node[^"]*" data-id="' + id + '"'));
    assert.match(svg, /進 land 還是退回 build/);
});

test('a label handed to pele cannot put markup into the svg', async () => {
    const svg = await board.renderBoard(FLOW.replace('"label":"Build"', '"label":"a <script>alert(1)</script> & b"'));
    assert.match(svg, /class="pele/);
    assert.doesNotMatch(svg, /<script/);
});

test('renderViews hands the mermaid view pele\'s svg and keeps its counts', async () => {
    const out = await board.renderViews(FLOW);
    assert.equal(out.root, 'flow');
    assert.equal(out.views[0].nodes, 3);
    assert.match(out.views[0].svg, /class="pele pele-flowchart"/);
});

test('when pele cannot load, renderBoard and renderViews draw the same board the ordinary way', async () => {
    const keep = { file: board.pele.file, api: board.pele.api };
    board.pele.file = path.join(tmp('fankeel-gateflow-'), 'missing-pele.js');
    board.pele.api = null;
    try {
        const svg = await board.renderBoard(FLOW);
        assert.doesNotMatch(svg, /class="pele/);
        assert.equal((svg.match(/data-type="node"/g) || []).length, 3);
        const out = await board.renderViews(FLOW);
        assert.doesNotMatch(out.views[0].svg, /class="pele/);
    } finally {
        board.pele.file = keep.file;
        board.pele.api = keep.api;
    }
});

test('a failed pele load is recorded in lastError and not read again on the next render', async () => {
    const fs = require('node:fs');
    const keep = { file: board.pele.file, api: board.pele.api };
    const missing = path.join(tmp('fankeel-gateflow-'), 'missing-pele.js');
    const read = fs.readFileSync;
    let reads = 0;
    fs.readFileSync = function (f, ...rest) {
        if (f === missing) reads++;
        return read.call(this, f, ...rest);
    };
    board.pele.file = missing;
    board.pele.api = null;
    try {
        await board.renderBoard(FLOW);
        assert.match(String(board.pele.lastError), /ENOENT/);
        await board.renderViews(FLOW);
        await board.renderBoard(FLOW);
        assert.equal(reads, 1);
        board.pele.file = keep.file;
        board.pele.api = keep.api;
        assert.match(await board.renderBoard(FLOW), /class="pele/);
        assert.equal(board.pele.lastError, null);
    } finally {
        fs.readFileSync = read;
        board.pele.file = keep.file;
        board.pele.api = keep.api;
    }
});

test('an error in toMermaid itself throws instead of hiding behind the fallback', async () => {
    // an edge label String() cannot convert stands in for a bug in toMermaid
    const bad = FLOW.replace('"label":"Stay in Verify"', '"label":{"toString":1}');
    await assert.rejects(board.renderBoard(bad), TypeError);
    await assert.rejects(board.renderViews(bad), TypeError);
});

test('checkBoard takes "render":"mermaid" on a view without an unknown-key warning', async () => {
    const r = await board.checkBoard(FLOW);
    assert.equal(r.problems.filter((p) => p.code === 'unknown-key').length, 0);
});
