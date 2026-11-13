'use strict';
// scripts/station.js serve: one background-browser sample per timer tick, in
// a child process, under the station's own config dir
// (docs/90-agent/plans/2026-11-14-browser-recorder-design.md §4).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const { serve } = require('../scripts/station.js');

const size = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.jsonl'))
    .reduce((n, f) => n + fs.statSync(path.join(dir, f)).size, 0) : 0);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const has = (dir) => fs.existsSync(dir) && fs.readdirSync(dir).some((f) => f.endsWith('.jsonl'));

test('serve writes a browser record under its config dir on its timer, and close() stops the timer', async () => {
    const base = tmp('fankeel-station-browsers-');
    const cfg = path.join(base, 'cfg');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    const fixture = path.join(base, 'procs.json');
    fs.writeFileSync(fixture, JSON.stringify({ procs: [], parents: [] }));
    const saved = process.env.FANKEEL_BROWSERS_FIXTURE;
    process.env.FANKEEL_BROWSERS_FIXTURE = fixture;
    const dir = path.join(cfg, 'fankeel', 'browsers');
    const s = await serve({ configDir: cfg, port: 0, idleMs: 60e3, open: false, browsersMs: 200 });
    try {
        const until = Date.now() + 15000;
        while (Date.now() < until && !has(dir)) await new Promise((r) => setTimeout(r, 100));
        assert.ok(has(dir), 'no record under ' + dir);
        s.close();
        await sleep(1000); // let an in-flight child finish
        const after = size(dir);
        await sleep(800); // 4x browsersMs
        assert.equal(size(dir), after, 'records kept growing after close()');
    } finally {
        s.close();
        if (saved === undefined) delete process.env.FANKEEL_BROWSERS_FIXTURE; else process.env.FANKEEL_BROWSERS_FIXTURE = saved;
    }
});

test('serve with browsersMs: 0 writes no browser record', async () => {
    const base = tmp('fankeel-station-browsers-off-');
    const cfg = path.join(base, 'cfg');
    fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
    const s = await serve({ configDir: cfg, port: 0, idleMs: 60e3, open: false, browsersMs: 0 });
    try {
        await sleep(1500);
        assert.equal(has(path.join(cfg, 'fankeel', 'browsers')), false);
    } finally { s.close(); }
});
