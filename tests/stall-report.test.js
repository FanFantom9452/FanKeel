'use strict';
// lib/stall-report.js: the stall report
// (docs/90-agent/plans/2026-11-15-stall-watch-design.md §5). Records are
// built field by field from the 快照紀錄 row of
// docs/90-agent/plans/2026-11-15-stall-watch-index.md and written where the
// 快照檔位置 row says, so this file never needs lib/stall.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');

process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-stall-report-cfg-');
const { report } = require('../lib/stall-report.js');

const NOW = Date.parse('2026-11-15T12:00:00Z');
const MIN = 60000;
const HOUR = 60 * MIN;
const iso = (ms) => new Date(ms).toISOString();

function fk(procs, agentWorktrees = 0, tempWorktrees = 0) {
    const all = {};
    for (const k of ['station', 'tune serve', 'fixture', 'await', 'suite', 'other']) {
        all[k] = procs[k] || { count: 0, oldest: null };
    }
    return { procs: all, agentWorktrees, tempWorktrees };
}

const P = (pid, name, cpu, cmd) => ({ pid, ppid: 1, name, cpu, mem: 100000000, started: NOW - HOUR, cmd: cmd || name });

function rec(at, cpu, extra) {
    return Object.assign({
        at,
        platform: 'win32',
        repo: 'C:\\work\\repo',
        uptimeS: 86400,
        cpu,
        mem: { free: 8000000000, total: 17079869440, pct: 53.2 },
        top: [],
        fankeel: fk({}),
        gitMs: 120,
        gitTimeout: false,
        netMs: 30,
        remote: { chromoting: { running: false, connection: null, port3478: null }, rustdesk: false, rdp: false },
        alert: false,
        errors: [],
    }, extra || {});
}

function write(dir, recs) {
    for (const r of recs) {
        const file = path.join(dir, new Date(r.at).toISOString().slice(0, 10) + '.jsonl');
        fs.appendFileSync(file, JSON.stringify(r) + '\n');
    }
}

function head(text) {
    const cpu = /^全機 CPU：(\S+)%$/m.exec(text);
    const mem = /^記憶體：已用 (\S+)%，可用 (\d+) \/ 共 (\d+) bytes$/m.exec(text);
    const cited = /^引用快照：(\S+?)（/m.exec(text);
    const base = /^基線快照：(\S+?)，/m.exec(text);
    return {
        cpu: cpu && cpu[1],
        mem: mem && mem.slice(1),
        cited: cited && cited[1],
        base: base && base[1],
    };
}

test('no record in range is { empty: true } and writes nothing', () => {
    const missing = path.join(tmp('fankeel-stall-report-'), 'none');
    assert.deepEqual(report({ dir: missing, sinceMs: 2 * HOUR, now: NOW }), { empty: true });
    assert.equal(fs.existsSync(missing), false);

    const dir = tmp('fankeel-stall-report-');
    assert.deepEqual(report({ dir, sinceMs: 2 * HOUR, now: NOW }), { empty: true });
    write(dir, [rec(NOW - 5 * HOUR, 20)]);
    assert.deepEqual(report({ dir, sinceMs: 2 * HOUR, now: NOW }), { empty: true });
    assert.deepEqual(fs.readdirSync(dir).filter((n) => n.startsWith('report-')), []);
});

test('the header numbers are the cited alert record\'s own cpu and mem', () => {
    const dir = tmp('fankeel-stall-report-');
    const hot = rec(NOW - 10 * MIN, 91.4, {
        alert: true,
        mem: { free: 1234567890, total: 17079869440, pct: 92.8 },
    });
    write(dir, [
        rec(NOW - 6 * HOUR, 12.3),
        rec(NOW - 3 * HOUR, 40),
        rec(NOW - 70 * MIN, 30, { alert: true, gitTimeout: true, gitMs: null, netMs: 2400 }),
        rec(NOW - 50 * MIN, 88.1, { alert: true }),
        hot,
    ]);
    const out = report({ dir, sinceMs: 2 * HOUR, now: NOW });
    const lines = out.text.split('\n');
    const h = head(out.text);
    assert.equal(h.cpu, String(hot.cpu));
    assert.deepEqual(h.mem, [String(hot.mem.pct), String(hot.mem.free), String(hot.mem.total)]);
    assert.equal(h.cited, iso(hot.at));
    assert.match(out.text, /alert 中 CPU 最高的一筆/);
    assert.ok(lines.includes('其他 alert 紀錄（2 筆）：'), 'every other alert in range is listed');
    assert.ok(lines.includes('- ' + iso(NOW - 70 * MIN) + '，CPU 30%，原因：git 逾時、netMs > 2000'));
    assert.ok(lines.includes('- ' + iso(NOW - 50 * MIN) + '，CPU 88.1%，原因：cpu ≥ 85'));
    assert.equal(lines.filter((l) => l.startsWith('- ' + iso(hot.at))).length, 0, 'the cited one is not repeated');
    assert.equal(out.file, path.join(dir, 'report-20261115T120000Z.md'));
    assert.equal(fs.readFileSync(out.file, 'utf8'), out.text);
});

test('the baseline is the lowest cpu of the last 24 hours, the earliest on a tie', () => {
    const dir = tmp('fankeel-stall-report-');
    write(dir, [
        rec(NOW - 25 * HOUR, 1.0),
        rec(NOW - 20 * HOUR, 5.0),
        rec(NOW - 8 * HOUR, 5.0),
        rec(NOW - 2 * HOUR, null, { mem: null, errors: ['cpu: sample failed'] }),
        rec(NOW - 30 * MIN, 90, { alert: true }),
    ]);
    assert.ok(fs.existsSync(path.join(dir, '2026-11-14.jsonl')), 'a record sits in the previous UTC day');
    const out = report({ dir, sinceMs: 2 * HOUR, now: NOW });
    assert.equal(head(out.text).base, iso(NOW - 20 * HOUR));
    assert.match(out.text, /最近 24 小時 CPU 最低的一筆/);
});

test('with no alert in range the newest record is cited and the report says so', () => {
    const dir = tmp('fankeel-stall-report-');
    write(dir, [rec(NOW - 90 * MIN, 50), rec(NOW - 20 * MIN, 20)]);
    const out = report({ dir, sinceMs: 2 * HOUR, now: NOW });
    assert.equal(head(out.text).cited, iso(NOW - 20 * MIN));
    assert.equal(head(out.text).cpu, '20');
    assert.equal(head(out.text).base, iso(NOW - 90 * MIN));
    assert.match(out.text, /範圍內沒有 alert，取最新一筆/);
    assert.equal(out.text.includes('其他 alert 紀錄'), false);
});

test('a record with no cpu, mem or uptime prints 無資料, and a bad line is skipped and counted', () => {
    const dir = tmp('fankeel-stall-report-');
    write(dir, [rec(NOW - 10 * MIN, null, {
        uptimeS: null, mem: null, alert: true, gitTimeout: true, errors: ['cpu: sample failed', 'uptimeS: failed'],
    })]);
    fs.appendFileSync(path.join(dir, '2026-11-15.jsonl'), 'not json\n');
    const out = report({ dir, sinceMs: 2 * HOUR, now: NOW });
    assert.match(out.text, /^全機 CPU：無資料$/m);
    assert.match(out.text, /^記憶體：無資料$/m);
    assert.match(out.text, /^基線快照：沒有/m);
    assert.match(out.text, /^取樣錯誤：cpu: sample failed；uptimeS: failed$/m);
    assert.match(out.text, /^其他 alert 紀錄：沒有$/m);
    assert.match(out.text, /^略過 1 行無法解析的紀錄$/m);
    assert.equal(out.text.includes('NaN'), false);
});
