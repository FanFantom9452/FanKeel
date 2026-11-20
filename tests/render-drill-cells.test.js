'use strict';
// station-96 held two cells that drilled into the route diagram inside the #/docs reader
// (docs-flow-drill, docs-flow-drill-412, both following docs-flow). The 2026-11-19 station redesign
// (docs/90-agent/plans/2026-11-19-station-redesign-design.md §1) sends #/docs to 檔案
// (#/files?…&mode=doc), which renders the .md without the reader dialog, its search box or the
// pan-and-drill figure, so the three cells went with it. What stays true is that no cell may still
// wait on, type into, drag or click a piece of that reader: such a cell would only time out at verify.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { parseTargets } = require('../lib/shots.js');

const FILE = path.join(__dirname, '..', '.fankeel', 'render.json');
const text = () => fs.readFileSync(FILE, 'utf8');
const pages = () => JSON.parse(text()).pages;
// The old reader's pieces: the dialog, its title, the search box and hits, and the diagram figure.
const READER = /#dlg-read|#rd-t|#dq\b|\[data-dk-hit|\[data-dg-|\.dg-crumb|\.pele-node/;

test('the drill cells are gone with the docs reader', () => {
    const names = pages().map((p) => p.name);
    for (const n of ['docs-flow', 'docs-flow-drill', 'docs-flow-drill-412']) assert.ok(!names.includes(n), n + ' is still declared');
});

test('no cell waits on, types into, drags or clicks a piece of the old docs reader', () => {
    for (const p of pages()) {
        const sels = [p.ready, ...(p.act || []).flatMap((s) => [s.click, s.expect, s.type, s.drag])].filter((s) => typeof s === 'string');
        for (const s of sels) assert.doesNotMatch(s, READER, p.name + ': ' + s);
    }
});

// f-board-drill drills into a detail view while the edge tool is on (› works under every tool), then
// goes back to select. The board toolbar names its buttons data-action="board-tool" data-tool=<tool>
// (Board.tsx), and 新增連線 sits in the 更多工具 menu (board-more), so the cell opens that first; the
// pre-React data-bd-tool is gone, and a click on it stops the cell at step 1. It drills through the
// SURVEY badge, which sits inside the board at 1600 px (the first badge, AUDIT, is cut by the board's
// edge and a click on its centre lands outside it), and expects the crumb back to 總覽 to prove it went.
test('the board drill cell picks its tools by the toolbar names Board.tsx draws', () => {
    const p = pages().find((x) => x.name === 'f-board-drill');
    assert.ok(p, 'f-board-drill');
    const tool = (t) => 'button[data-action="board-tool"][data-tool="' + t + '"]';
    assert.deepEqual(p.act.filter((s) => s.click).map((s) => s.click), ['button[data-action="board-more"]', tool('add-edge'), '[data-badge][data-view="survey"]', tool('select')]);
    assert.ok(p.act.some((s) => s.expect === '[data-block="board-crumbs"] button[data-action="board-view"]'), 'the drill is not checked');
    const board = fs.readFileSync(path.join(__dirname, '..', 'station-ui', 'src', 'components', 'Board.tsx'), 'utf8');
    assert.match(board, /data-action="board-tool" data-tool={t}/);
    assert.match(board, /role="menuitem"[^>]*data-action="board-tool" data-tool="add-edge"/);
});

test('render.json still parses', () => {
    assert.ok(parseTargets(text()).pages.size > 0);
});
