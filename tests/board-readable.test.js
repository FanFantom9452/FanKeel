'use strict';

// station-75: the sample's fork (a yes-branch that skips a node, a no-branch
// through it) draws with no label on a node, and a back edge draws as a loop.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { checkBoard, renderBoard } = require('../lib/board.js');

const CLI = path.join(__dirname, '..', 'scripts', 'board.js');

// design-flow.board's init view, cut to its shape: init_e4 skips init_i6.
const FORK = [
    '{"chartroom":1,"title":"fork","root":"v"}',
    '{"view":"v","title":"v","dir":"TB"}',
    '{"node":"a","in":"v","label":"start step one","icon":"fk:ui"}',
    '{"node":"b","in":"v","label":"clear task?","shape":"diamond","icon":"fk:service"}',
    '{"node":"c","in":"v","label":"ask which TODO to take, listing every title","icon":"fk:ui"}',
    '{"node":"d","in":"v","label":"write the registry entry","icon":"fk:store"}',
    '{"edge":"e1","in":"v","from":"a","to":"b","arrow":"end"}',
    '{"edge":"e2","in":"v","from":"b","to":"d","label":"yes","arrow":"end"}',
    '{"edge":"e3","in":"v","from":"b","to":"c","label":"no","arrow":"end"}',
    '{"edge":"e4","in":"v","from":"c","to":"d","arrow":"end"}',
].join('\n') + '\n';
const LOOP = FORK + '{"edge":"e5","in":"v","from":"d","to":"a","arrow":"end"}\n';

test('the fork draws with no label-overlap warning', async () => {
    const r = await checkBoard(FORK);
    assert.equal(r.ok, true);
    assert.deepEqual(r.problems.filter((p) => p.code === 'label-overlap'), []);
});

test('the CLI exits 0 and prints no warning for the fork', () => {
    const file = path.join(tmp('fankeel-board-readable-'), 'fork.board');
    fs.writeFileSync(file, FORK);
    const r = spawnSync(process.execPath, [CLI, 'check', file], { encoding: 'utf8' });
    assert.equal(r.status, 0);
    assert.equal(r.stdout.trim(), 'ok: 0 problems');
});

test('a back edge is drawn dashed, and a board with no cycle has no dashes', async () => {
    assert.match(await renderBoard(LOOP), /stroke-dasharray="6 4"/);
    assert.doesNotMatch(await renderBoard(FORK), /stroke-dasharray="6 4"/);
});

test('a loop keeps the check clean', async () => {
    const r = await checkBoard(LOOP);
    assert.equal(r.ok, true);
    assert.deepEqual(r.problems, []);
});
