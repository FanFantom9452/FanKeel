'use strict';
// design 2026-11-08 §4: the gate page's board JSON carries every view, so the
// pane opens a detail view in place, and an edit in a detail view comes back in it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');

const SID = 'cccccccc-3333-4333-8333-333333333333';
const T0 = '2026-11-08T10:00:00.000Z';
const SAMPLE = fs.readFileSync(path.join(__dirname, 'fixtures', 'design-flow.board'), 'utf8');

function fixture(text) {
    const base = tmp('fankeel-board-views-serve-');
    const cfg = path.join(base, 'cfg');
    const root = path.join(base, 'ws');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    registry.ensureLayout(root);
    registry.writeSession(root, SID, { task: 't', started: T0, stage: 'design', route: ['design'], active: true, claims: [], updated: new Date().toISOString(), configDir: cfg, gateAt: Date.now() });
    const dir = path.join(root, '.fankeel', 'build', 'task-20261108T100000');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'flow.board'), text);
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    fs.writeFileSync(path.join(cfg, 'fankeel', 'roots.json'), JSON.stringify({ [path.resolve(root)]: T0 }) + '\n');
    return { cfg, root };
}

async function served(f, fn) {
    const { serve } = require('../scripts/station.js');
    const s = await serve({ configDir: f.cfg, roots: [f.root], port: 0, idleMs: 60e3, open: false });
    try {
        const data = await (await fetch(s.url + 'station/station-data.js')).text();
        const nonce = JSON.parse(data.replace(/^window\.STATION = /, '').replace(/;\n$/, '')).nonce;
        await fn(s.url, nonce);
    } finally {
        s.close();
    }
}

test('GET .json carries the nine views, the root first, each drawn', async () => {
    await served(fixture(SAMPLE), async (url) => {
        const j = await (await fetch(url + 'station/board/' + SID + '/flow.json')).json();
        assert.equal(j.root, 'overview');
        assert.equal(j.views.length, 9);
        assert.equal(j.views[0].id, 'overview');
        for (const v of j.views) assert.match(v.svg, /^<svg /, v.id);
    });
});

test('a node added in a detail view comes back in that view', async () => {
    await served(fixture(SAMPLE), async (url, nonce) => {
        const before = (await (await fetch(url + 'station/board/' + SID + '/flow.json')).json()).views.find((v) => v.id === 'design').nodes;
        const r = await fetch(url + 'station/board/' + SID + '/flow', { method: 'POST', body: new URLSearchParams({ nonce, op: 'edit', text: 'add',
            batch: JSON.stringify({ ops: [{ op: 'add', rec: { node: 'n1', in: 'design', label: 'new', x: 0, y: 0, w: 160, h: 64 } }] }) }) });
        assert.equal(r.status, 200);
        assert.equal((await r.json()).views.find((v) => v.id === 'design').nodes, before + 1);
    });
});

test('a board whose check fails has no views', async () => {
    await served(fixture('{"chartroom":1,"root":"v"}\n{"view":"v"}\n{"node":"a","in":"v","to":["ghost"]}\n'), async (url) => {
        const j = await (await fetch(url + 'station/board/' + SID + '/flow.json')).json();
        assert.equal(j.check.ok, false);
        assert.equal(j.views, null);
    });
});
