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
const fs = require('node:fs');
const { flowBoard, shortOf } = require('../lib/gateflow.js');
const { readGate, gateMatches } = require('../lib/handoff.js');
const { gateReportRule, GATE_SHORT_RULE } = require('../lib/stages.js');

const VERIFY = fs.readFileSync(path.join(__dirname, '..', 'docs', '90-agent', 'records', 'task-20261126T085711', 'verify.md'), 'utf8');
const FENCE = '`'.repeat(3);
const gateOf = (text) => JSON.parse([...text.matchAll(/`{3}json gate\r?\n([\s\S]*?)\r?\n`{3}/g)].pop()[1]);
const recsOf = (text) => text.trim().split('\n').map((l) => JSON.parse(l));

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

test('shortOf takes the clause between the last ， and the closing ？ of the real verify gate', () => {
    assert.equal(shortOf(gateOf(VERIFY).questions[0].question), '進 land 還是退回 build');
});

test('shortOf prefers short, falls back to after |, and cuts past 20 to 19 plus …', () => {
    assert.equal(shortOf('Verify -> Land | fankeel : x，很長很長？', '自己的短句'), '自己的短句');
    assert.equal(shortOf('Plan -> Build | fankeel : 照計畫做'), 'fankeel : 照計畫做');
    const long = '一二三四五六七八九十一二三四五六七八九十一二';
    const cut = shortOf('Plan -> Build | p : t，' + long + '？');
    assert.equal(Array.from(cut).length, 20);
    assert.equal(cut, long.slice(0, 19) + '…');
    assert.equal(shortOf('Plan -> Build | p : t，' + long.slice(0, 20) + '？'), long.slice(0, 20));
});

test('flowBoard draws the real verify gate: build → verify (bold) → diamond → one line per option', () => {
    const q = gateOf(VERIFY).questions[0];
    const recs = recsOf(flowBoard({ stage: 'verify', prev: 'build', question: q.question, short: q.short, options: q.options }));
    assert.deepEqual(recs[0], { chartroom: 1, title: 'Verify 關卡', root: 'flow' });
    assert.deepEqual(recs[1], { view: 'flow', title: 'Verify 關卡', dir: 'TB', render: 'mermaid' });
    assert.equal(recs.filter((r) => r.view).length, 1);
    const node = (id) => recs.find((r) => r.node === id);
    assert.deepEqual(recs.filter((r) => r.node).map((r) => r.node), ['s-build', 's-verify', 'q', 's-land', 'pause']);
    assert.equal(node('s-verify').strokeWidth, 3);
    assert.deepEqual(node('q'), { node: 'q', in: 'flow', label: '進 land 還是退回 build', shape: 'diamond' });
    assert.equal(node('pause').label, '暫停');
    const edges = recs.filter((r) => r.edge).map((e) => [e.from, e.to, e.label || '', e.strokeWidth || 1]);
    assert.deepEqual(edges, [
        ['s-build', 's-verify', '', 1],
        ['s-verify', 'q', '', 1],
        ['q', 's-land', 'Go to Land', 1],
        ['q', 's-build', 'Back to Build (Recommended)', 3],
        ['q', 's-verify', 'Stay in Verify', 1],
        ['q', 'pause', '暫停 Verify', 1],
    ]);
});

test('flowBoard with no prev starts at this stage, and Wrap up goes to 收工', () => {
    const recs = recsOf(flowBoard({ stage: 'land', prev: null, question: 'Land -> 收工 | p : t，收工嗎？',
        options: [{ label: 'Wrap up — 收工 (Recommended)' }, { label: 'Stay in Land' }, { label: '暫停 Land' }, { label: '別的' }] }));
    assert.deepEqual(recs.filter((r) => r.node).map((r) => r.node), ['s-land', 'q', 'done', 'pause', 'x3']);
    const toDone = recs.find((r) => r.edge && r.to === 'done');
    assert.equal(toDone.strokeWidth, 3);
    assert.equal(recs.find((r) => r.node === 'x3').label, '別的');
});

test('the real verify gate\'s flow board comes out of pele with its diamond text', async () => {
    const q = gateOf(VERIFY).questions[0];
    const svg = await board.renderBoard(flowBoard({ stage: 'verify', prev: 'build', question: q.question, options: q.options }));
    assert.match(svg, /class="pele pele-flowchart"/);
    assert.match(svg, /data-id="q"/);
    assert.match(svg, /進 land 還是退回 build/);
    const r = await board.checkBoard(flowBoard({ stage: 'verify', prev: 'build', question: q.question, options: q.options }));
    assert.equal(r.ok, true);
});

function gateFile(short) {
    const g = gateOf(VERIFY);
    if (short !== undefined) g.questions[0].short = short;
    const file = path.join(tmp('fankeel-gateflow-'), 'verify.md');
    fs.writeFileSync(file, '# verify\n\n' + FENCE + 'json gate\n' + JSON.stringify(g, null, 2) + '\n' + FENCE + '\n');
    return file;
}

test('readGate takes a short of 20 characters and refuses an empty one or one of 21', () => {
    const twenty = '一二三四五六七八九十一二三四五六七八九十';
    assert.equal(readGate(gateFile(twenty)).questions[0].short, twenty);
    assert.equal(readGate(gateFile(twenty + '一')).invalid, 'questions[0].short');
    assert.equal(readGate(gateFile('')).invalid, 'questions[0].short');
    assert.equal(readGate(gateFile()).invalid, undefined);
});

test('gateMatches reads a question with short and the same question without it as one gate', () => {
    const filed = gateOf(VERIFY).questions.map((q) => Object.assign({}, q, { short: '進 land 還是退回', multiSelect: false }));
    const asked = gateOf(VERIFY).questions.map((q) => Object.assign({}, q, { multiSelect: false }));
    assert.equal(gateMatches(asked, filed), true);
    assert.equal(gateMatches(filed, filed), true);
    asked[0].question += '！';
    assert.equal(gateMatches(asked, filed), false);
});

test('gateReportRule tells the gate writer about short and its fallback', () => {
    const rule = gateReportRule('verify', { 'stage.agents': [] }, '.fankeel/build/task-x/verify.md');
    assert.ok(rule.includes(GATE_SHORT_RULE));
    assert.match(GATE_SHORT_RULE, /`short`/);
    assert.match(GATE_SHORT_RULE, /20/);
});
