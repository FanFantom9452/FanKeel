'use strict';
// lib/browsers.js: the background-browser recorder
// (docs/90-agent/plans/2026-11-14-browser-recorder-design.md §1-§3, §5),
// and the ppid and ws columns lib/reap.js processes() now returns.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const browsers = require('../lib/browsers.js');
const reap = require('../lib/reap.js');
const tmp = require('./tmp.js');

const NOW = Date.parse('2026-11-14T12:00:00Z');
const MIB = 1048576;
const P = (pid, ppid, cmd, mb, ageMin = 5) => ({ pid, ppid, name: 'msedge.exe', started: NOW - ageMin * 60000, cmd, ws: mb * MIB });
const dayOf = (ms) => {
    const d = new Date(ms);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
};

test('processes() carries ppid and ws, read off the machine itself', () => {
    const name = process.platform === 'win32' ? 'node.exe' : 'node';
    const me = reap.processes([name]).find((p) => p.pid === process.pid);
    assert.ok(me, 'this test process is listed');
    assert.equal(me.ppid, process.ppid);
    assert.ok(me.ws > 0, 'ws is the working set in bytes');
});

test('each --user-data-dir rule names its tool, first match wins', () => {
    const cases = [
        ['msedge.exe --headless=new --user-data-dir=C:\\T\\fankeel-render-AbC123', 'fankeel-render'],
        ['chrome.exe --user-data-dir=C:\\T\\playwright_chromiumdev_profile-x1', 'playwright-test'],
        ['chrome.exe --user-data-dir="C:\\Users\\u\\AppData\\Local\\ms-playwright\\mcp-chrome-abc"', 'playwright-mcp'],
        ['chrome.exe --headless --user-data-dir=C:\\T\\ms-playwright-mcp\\p', 'playwright-mcp'],
        ['chrome.exe --user-data-dir=/tmp/agent-browser/x --headless', 'agent-browser'],
        ['chrome.exe --headless=new --user-data-dir=C:\\T\\something', 'headless-other'],
        ['msedge.exe --profile-directory=Default', 'windowed'],
    ];
    for (const [cmd, tool] of cases) assert.equal(browsers.toolOf(cmd), tool, cmd);
});

test('children go to their root up the ppid chain, a child with no root is orphan, and total is the sum', () => {
    const procs = [
        P(10, 1, 'msedge.exe --headless=new --user-data-dir=C:\\T\\fankeel-render-AbC123', 100),
        P(11, 10, 'msedge.exe --type=renderer', 50),
        P(12, 11, 'msedge.exe --type=utility', 25),
        P(20, 2, 'msedge.exe --profile-directory=Default', 300),
        P(21, 20, 'msedge.exe --type=gpu-process', 30),
        P(30, 999, 'msedge.exe --type=renderer', 10),
    ];
    const rec = browsers.summarize(procs, [], NOW);
    assert.deepEqual(rec.byTool, {
        'fankeel-render': { roots: 1, procs: 3, mb: 175 },
        windowed: { roots: 1, procs: 2, mb: 330 },
        orphan: { roots: 0, procs: 1, mb: 10 },
    });
    assert.equal(rec.ts, new Date(NOW).toISOString());
    assert.equal(rec.total, 6);
    assert.equal(rec.total, Object.values(rec.byTool).reduce((n, t) => n + t.procs, 0));
    assert.equal(rec.roots, undefined);
});

test('40 headless processes or more and the record lists its roots with their parent; 39 and it does not', () => {
    const procs = [P(100, 7, 'chrome.exe --headless --user-data-dir=C:\\T\\agent-browser\\a', 10, 30)];
    for (let i = 0; i < 39; i++) procs.push(P(200 + i, 100, 'chrome.exe --type=renderer', 1));
    procs.push(P(50, 2, 'msedge.exe --profile-directory=Default', 5));
    const long = 'node ' + 'x'.repeat(300);
    const parents = [{ pid: 7, name: 'node.exe', cmd: long }];
    const rec = browsers.summarize(procs, parents, NOW);
    assert.deepEqual(rec.roots, [{
        tool: 'agent-browser', pid: 100, ageMin: 30, procs: 40, mb: 49,
        dir: 'C:\\T\\agent-browser\\a', parent: { name: 'node.exe', cmd: long.slice(0, 200) },
    }]);
    const fewer = browsers.summarize(procs.slice(0, 39).concat(procs.slice(40)), parents, NOW);
    assert.equal(fewer.roots, undefined);
});

test('write appends to the day file and deletes files more than 14 days old', () => {
    const dir = path.join(tmp('fankeel-browsers-'), 'browsers');
    fs.mkdirSync(dir, { recursive: true });
    const old = path.join(dir, dayOf(NOW - 15 * 86400e3) + '.jsonl');
    const kept = path.join(dir, dayOf(NOW - 14 * 86400e3) + '.jsonl');
    fs.writeFileSync(old, '{}\n');
    fs.writeFileSync(kept, '{}\n');
    const rec = { ts: new Date(NOW).toISOString(), total: 0, byTool: {} };
    browsers.write(dir, rec, NOW);
    browsers.write(dir, rec, NOW);
    const lines = fs.readFileSync(path.join(dir, dayOf(NOW) + '.jsonl'), 'utf8').trim().split('\n');
    assert.deepEqual(lines.map((l) => JSON.parse(l)), [rec, rec]);
    assert.equal(fs.existsSync(old), false);
    assert.equal(fs.existsSync(kept), true);
    assert.deepEqual(browsers.read(dir, NOW - 1000), [rec, rec]);
});

test('a listing that fails is written as { ts, error } and nothing is thrown', () => {
    const dir = path.join(tmp('fankeel-browsers-'), 'browsers');
    const saved = { bin: process.env.FANKEEL_REAP_BIN, fix: process.env.FANKEEL_BROWSERS_FIXTURE };
    process.env.FANKEEL_REAP_BIN = path.join(dir, 'no-such-program.exe');
    delete process.env.FANKEEL_BROWSERS_FIXTURE;
    let rec;
    try {
        rec = browsers.record(dir, NOW);
    } finally {
        if (saved.bin === undefined) delete process.env.FANKEEL_REAP_BIN; else process.env.FANKEEL_REAP_BIN = saved.bin;
        if (saved.fix !== undefined) process.env.FANKEEL_BROWSERS_FIXTURE = saved.fix;
    }
    assert.equal(rec.ts, new Date(NOW).toISOString());
    assert.ok(rec.error, 'the record names why');
    const line = JSON.parse(fs.readFileSync(path.join(dir, dayOf(NOW) + '.jsonl'), 'utf8').trim());
    assert.deepEqual(line, rec);
});

test('table keeps the busiest record of each ten minutes, then the peak roots and the failures', () => {
    const at = (min, total, roots) => Object.assign({ ts: new Date(NOW + min * 60000).toISOString(), total,
        byTool: { 'fankeel-render': { roots: 1, procs: total, mb: total * 10 } } }, roots ? { roots } : {});
    const peakRoots = [{ tool: 'fankeel-render', pid: 7, ageMin: 3, procs: 44, mb: 440,
        dir: 'C:\\T\\fankeel-render-AbC123', parent: { name: 'node.exe', cmd: 'node render.js' } }];
    const lines = browsers.table([at(0, 5), at(1, 9), at(12, 44, peakRoots), { ts: new Date(NOW).toISOString(), error: 'powershell exited 1' }]);
    assert.match(lines[0], /^時間\s+fankeel-render\s+total$/);
    assert.match(lines[1], /9\/90MB\s+9$/);
    assert.match(lines[2], /44\/440MB\s+44$/);
    assert.ok(lines.some((l) => l.includes('pid 7') && l.includes('node.exe')), lines.join('\n'));
    const d = new Date(NOW + 12 * 60000), two = (n) => String(n).padStart(2, '0');
    const local = two(d.getMonth() + 1) + '-' + two(d.getDate()) + ' ' + two(d.getHours()) + ':' + two(d.getMinutes());
    assert.ok(lines.includes('峰值 ' + local + '：total 44'), 'peak in the table\'s local time:\n' + lines.join('\n'));
    assert.ok(lines.some((l) => l.includes('取樣失敗 1 次')), lines.join('\n'));
    assert.deepEqual(browsers.table([]), []);
});

test('record keeps a parents-listing failure on the record and table says so', () => {
    const base = tmp('fankeel-browsers-');
    const fix = path.join(base, 'f.json');
    fs.writeFileSync(fix, JSON.stringify({ procs: [P(1, 9, 'chrome.exe --headless')], parents: [], parentsError: 'powershell exited 1' }));
    const saved = process.env.FANKEEL_BROWSERS_FIXTURE;
    process.env.FANKEEL_BROWSERS_FIXTURE = fix;
    let rec;
    try { rec = browsers.record(path.join(base, 'b'), NOW); } finally {
        if (saved === undefined) delete process.env.FANKEEL_BROWSERS_FIXTURE; else process.env.FANKEEL_BROWSERS_FIXTURE = saved;
    }
    assert.equal(rec.parentsError, 'powershell exited 1');
    assert.ok(browsers.table([rec]).some((l) => l.includes('parent listing failed')));
});

test('roots are capped at the 20 largest, total stays true, and a root with no start reads ? not null', () => {
    const procs = [];
    for (let i = 0; i < 30; i++) procs.push(P(100 + i, 1, 'chrome.exe --headless --user-data-dir=C:\\T\\agent-browser\\' + i, 1));
    for (let i = 0; i < 20; i++) procs.push(P(300 + i, 100, 'chrome.exe --type=renderer', 1));
    delete procs[0].started;
    const rec = browsers.summarize(procs, [], NOW);
    assert.equal(rec.total, 50);
    assert.equal(rec.roots.length, 20);
    assert.equal(rec.roots[0].pid, 100);
    assert.equal(rec.roots[0].ageMin, null);
    const text = browsers.table([rec]).join('\n');
    assert.ok(!text.includes('null'), text);
    assert.match(text, /pid 100  \? 分/);
});

test('all parents already exited', () => {
    const { spawnSync } = require('node:child_process');
    const dead = spawnSync(process.execPath, ['-e', '0']).pid;
    const why = [];
    assert.deepEqual(browsers.owners([dead], (w) => why.push(w)), []);
    assert.deepEqual(why, []);
});
