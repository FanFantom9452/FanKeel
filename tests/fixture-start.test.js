'use strict';
// Judgement 2026-11-10-land-close-agent-residue: a fixture started on a port
// somebody holds says so at once, and port 0 serves on whatever port is free.
const test = require('node:test');
const assert = require('node:assert/strict');
const net = require('node:net');
const { startFixture } = require('./fixtures/start-fixture.js');

test('a held port rejects well inside 60s and names EADDRINUSE', async () => {
    const holder = net.createServer();
    await new Promise((r) => holder.listen(0, '127.0.0.1', r));
    const t0 = Date.now();
    try {
        await assert.rejects(startFixture('focus-station.js', { port: holder.address().port }), /EADDRINUSE/);
        assert.ok(Date.now() - t0 < 20000, 'rejected after ' + (Date.now() - t0) + 'ms');
    } finally {
        holder.close();
    }
});

test('port 0 serves on a port the system picked', async () => {
    const { child, port } = await startFixture('focus-station.js');
    try {
        assert.ok(port > 0);
        const r = await fetch('http://127.0.0.1:' + port + '/station/station-data.js');
        assert.equal(r.status, 200);
        // .fankeel/render.json f-gate-board shoots this board; the gate page draws the one named `gate` first.
        const g = await fetch('http://127.0.0.1:' + port + '/station/board/f0c05000-0000-4000-8000-000000000015/gate.json');
        assert.equal(g.status, 200, 'GATEBOARD serves gate.board');
    } finally {
        child.kill();
    }
});

// A render of #/pm/tasks found the 專案 column empty in every row: the fixture's sessions named no project.
test('the fixture tasks name several distinct projects', async () => {
    const { child, port } = await startFixture('focus-station.js');
    try {
        const r = await fetch('http://127.0.0.1:' + port + '/station/v3/tasks');
        assert.equal(r.status, 200);
        const rows = (await r.json()).rows;
        assert.ok(rows.length > 0);
        assert.ok(rows.every((t) => t.project), 'a task with no project');
        assert.ok(new Set(rows.map((t) => t.project)).size >= 3, 'fewer than three projects');
    } finally {
        child.kill();
    }
});
