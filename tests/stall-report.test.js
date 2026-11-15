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

test('a dir that exists but is not a directory throws instead of reading as no snapshots', () => {
    const file = path.join(tmp('fankeel-stall-report-'), 'not-a-dir');
    fs.writeFileSync(file, 'x');
    assert.throws(() => report({ dir: file, sinceMs: 2 * HOUR, now: NOW }), { code: 'ENOTDIR' });
});

function section(text, name) {
    const start = text.indexOf('\n## ' + name + '\n');
    assert.ok(start >= 0, 'section ' + name);
    const rest = text.slice(start + 1);
    const next = rest.indexOf('\n## ');
    return next < 0 ? rest : rest.slice(0, next);
}

function pair(dir) {
    const calm = rec(NOW - 6 * HOUR, 12.3, {
        top: [P(10, 'msedge.exe', 10), P(20, 'OneDrive.exe', 1)],
        fankeel: fk({ station: { count: 1, oldest: NOW - 30 * HOUR } }, 2, 0),
    });
    const hot = rec(NOW - 10 * MIN, 91.4, {
        alert: true,
        top: [
            P(20, 'OneDrive.exe', 45, 'C:\\Program Files\\Microsoft OneDrive\\OneDrive.exe /background'),
            P(10, 'msedge.exe', 20),
            P(11, 'msedge.exe', 10),
            P(30, 'node.exe', 5, 'node F:/p/scripts/tune.js serve'),
        ],
        fankeel: fk({
            station: { count: 1, oldest: NOW - 30 * HOUR },
            'tune serve': { count: 3, oldest: NOW - 5 * HOUR },
        }, 14, 0),
        gitMs: null,
        gitTimeout: true,
        netMs: 2400,
        remote: { chromoting: { running: true, connection: 'relay', port3478: true }, rustdesk: false, rdp: false },
    });
    write(dir, [calm, hot]);
    return { calm, hot };
}

test('the process whose cpu rose most over the baseline ranks first; fankeel categories are listed apart', () => {
    const dir = tmp('fankeel-stall-report-');
    pair(dir);
    const out = report({ dir, sinceMs: 2 * HOUR, now: NOW });
    const ranked = section(out.text, '程序').split('\n').filter((l) => /^\d+\. /.test(l));
    assert.match(ranked[0], /^1\. OneDrive\.exe \+44%（卡頓時 45%，基線 1%；pid 20）$/);
    assert.match(ranked[1], /^2\. msedge\.exe \+20%（卡頓時 30%，基線 10%；pid 10, 11）$/);
    assert.match(ranked[2], /^3\. node\.exe \+5%（卡頓時 5%，基線 不在前幾名；pid 30）$/);
    assert.equal(section(out.text, '程序').includes('tune serve：'), false);
    const mine = section(out.text, 'fankeel 留下的東西');
    assert.match(mine, /^- tune serve：3 個（基線 0），最老的從 2026-11-15T07:00:00\.000Z 開始$/m);
    assert.match(mine, /^- \.claude\/worktrees\/agent-\* worktree：14 個（基線 2）$/m);
    assert.equal(mine.includes('station：'), false, 'station did not grow');
});

test('sections run in the design\'s order, 建議 is last and names each process or setting', () => {
    const dir = tmp('fankeel-stall-report-');
    pair(dir);
    const out = report({ dir, sinceMs: 2 * HOUR, now: NOW });
    const order = ['程序', 'fankeel 留下的東西', 'git', '網路', '遠端桌面', '建議']
        .map((name) => out.text.indexOf('\n## ' + name + '\n'));
    assert.ok(order.every((at) => at > 0), 'every section present');
    assert.deepEqual([...order].sort((a, b) => a - b), order, 'in the design\'s order');
    assert.match(section(out.text, 'git'), /逾時/);
    assert.match(section(out.text, '網路'), /2400 ms（基線 30 ms），超過 2000 ms/);
    assert.match(section(out.text, '遠端桌面'), /relay/);
    const advice = section(out.text, '建議');
    assert.match(advice, /OneDrive\.exe（pid 20）/);
    assert.match(advice, /tune\.js serve/);
    assert.match(advice, /C:\\work\\repo/);
    assert.match(advice, /3478/);
    for (const line of advice.split('\n').filter((l) => l.startsWith('- '))) {
        assert.match(line, /：/, 'each item says what it touches, then its effect: ' + line);
    }
    assert.equal(out.text.trimEnd().split('\n').pop(), '以上建議都沒有執行；要做哪一條，請在對話裡明確說，一次一條。');
});

test('nothing worse than the baseline leaves no advice', () => {
    const dir = tmp('fankeel-stall-report-');
    const top = [P(10, 'msedge.exe', 4)];
    write(dir, [rec(NOW - 90 * MIN, 10, { top }), rec(NOW - 20 * MIN, 10, { top })]);
    const out = report({ dir, sinceMs: 2 * HOUR, now: NOW });
    assert.match(section(out.text, '程序'), /沒有程序的 CPU 比基線多/);
    assert.match(section(out.text, 'fankeel 留下的東西'), /沒有比基線多的類別/);
    assert.match(section(out.text, '建議'), /^- 沒有要動的程序或設定：這筆快照沒有比基線差的項目。$/m);
});

test('a baseline whose fankeel is null is unknown, not 0, and gets no advice', () => {
    const dir = tmp('fankeel-stall-report-');
    write(dir, [
        rec(NOW - 6 * HOUR, 10, { fankeel: null, errors: ['fankeel: sample failed'] }),
        rec(NOW - 10 * MIN, 90, { alert: true, fankeel: fk({ station: { count: 3, oldest: NOW - 5 * HOUR } }) }),
    ]);
    const out = report({ dir, sinceMs: 2 * HOUR, now: NOW });
    const mine = section(out.text, 'fankeel 留下的東西');
    assert.match(mine, /^- station：3 個（基線沒有 fankeel 資料，無法比較），最老的從 2026-11-15T07:00:00\.000Z 開始$/m);
    assert.equal(mine.includes('（基線 0）'), false);
    assert.equal(section(out.text, '建議').includes('station'), false);
});

test('a baseline whose tempWorktrees is null leaves only that row uncompared', () => {
    const dir = tmp('fankeel-stall-report-');
    write(dir, [
        rec(NOW - 6 * HOUR, 10, { fankeel: Object.assign(fk({}, 2), { tempWorktrees: null }) }),
        rec(NOW - 10 * MIN, 90, { alert: true, fankeel: fk({}, 5, 4) }),
    ]);
    const out = report({ dir, sinceMs: 2 * HOUR, now: NOW });
    const mine = section(out.text, 'fankeel 留下的東西');
    assert.match(mine, /^- 暫存 worktree（fankeel-ab-pin／fankeel-base）：4 個（基線沒有 fankeel 資料，無法比較）$/m);
    assert.match(mine, /^- \.claude\/worktrees\/agent-\* worktree：5 個（基線 2）$/m);
    const advice = section(out.text, '建議');
    assert.equal(advice.includes('fankeel-ab-pin'), false);
    assert.match(advice, /agent-\* worktree（現在 5 個）/);
});

test('with no baseline record at all the fankeel rows say there is no baseline and get no advice', () => {
    const dir = tmp('fankeel-stall-report-');
    write(dir, [rec(NOW - 10 * MIN, 90, { alert: true, fankeel: fk({ station: { count: 3, oldest: NOW - 5 * HOUR } }) })]);
    const out = report({ dir, sinceMs: 2 * HOUR, now: NOW });
    const mine = section(out.text, 'fankeel 留下的東西');
    assert.match(mine, /^- station：3 個（沒有基線快照，無法比較），最老的從 2026-11-15T07:00:00\.000Z 開始$/m);
    assert.equal(mine.includes('（基線 0）'), false);
    assert.equal(mine.includes('基線沒有 fankeel 資料'), false);
    assert.equal(section(out.text, '建議').includes('station'), false);
});

test('with no baseline record and nothing left over the section says there is no baseline', () => {
    const dir = tmp('fankeel-stall-report-');
    write(dir, [rec(NOW - 10 * MIN, 90, { alert: true })]);
    const out = report({ dir, sinceMs: 2 * HOUR, now: NOW });
    assert.match(section(out.text, 'fankeel 留下的東西'), /^沒有基線快照，無法比較。$/m);
});

test('with no baseline record the 程序 section lists the cited snapshot\'s processes by cpu, with no baseline numbers', () => {
    const dir = tmp('fankeel-stall-report-');
    const top = [P(10, 'msedge.exe', 30), P(11, 'msedge.exe', 15), P(20, 'OneDrive.exe', 50)];
    write(dir, [rec(NOW - 10 * MIN, 90, { alert: true, top })]);
    const out = report({ dir, sinceMs: 2 * HOUR, now: NOW });
    const procs = section(out.text, '程序');
    const ranked = procs.split('\n').filter((l) => /^\d+\. /.test(l));
    assert.deepEqual(ranked, ['1. OneDrive.exe 50%（pid 20）', '2. msedge.exe 45%（pid 10, 11）']);
    assert.equal(procs.includes('基線'), false, procs);
    assert.equal(procs.includes('+'), false, procs);
    assert.match(section(out.text, '建議'), /OneDrive\.exe（pid 20）：CPU 可望少約 50%/);

    const bare = tmp('fankeel-stall-report-');
    write(bare, [rec(NOW - 10 * MIN, 90, { alert: true })]);
    const empty = section(report({ dir: bare, sinceMs: 2 * HOUR, now: NOW }).text, '程序');
    assert.equal(empty.includes('基線'), false, empty);
    assert.match(empty, /^這筆快照沒有程序資料。$/m);
});
