'use strict';
// The stall report: docs/90-agent/plans/2026-11-15-stall-watch-design.md §5.
// It reads the jsonl snapshots lib/stall.js writes straight off disk, in the
// shape the 快照紀錄 and 快照檔位置 rows of
// docs/90-agent/plans/2026-11-15-stall-watch-index.md fix, picks the record
// to cite and the calm baseline, and writes one markdown report beside them.
// It proposes; nothing here runs, kills or changes anything.
const fs = require('node:fs');
const path = require('node:path');
const { localDir } = require('./localdir.js');

const DAY = 24 * 3600 * 1000;
const FILE = /^(\d{4}-\d{2}-\d{2})\.jsonl$/;
const FOOTER = '以上建議都沒有執行；要做哪一條，請在對話裡明確說，一次一條。';

const iso = (ms) => new Date(ms).toISOString();
const dayOf = (ms) => iso(ms).slice(0, 10);
const stampOf = (ms) => iso(ms).replace(/\.\d{3}Z$/, 'Z').replace(/[-:]/g, '');
const cpuOf = (rec) => (typeof rec.cpu === 'number' ? rec.cpu : -1);

// Every record with `at` in [from, now], oldest first, and how many lines
// would not parse. The file name is the record's UTC date, so only the files
// from dayOf(from) to dayOf(now) can hold one.
function readRecords(dir, from, now) {
    let names;
    try {
        names = fs.readdirSync(dir);
    } catch (e) {
        return { recs: [], bad: 0 };
    }
    const lo = dayOf(from);
    const hi = dayOf(now);
    const recs = [];
    let bad = 0;
    for (const name of names) {
        const m = FILE.exec(name);
        if (!m || m[1] < lo || m[1] > hi) continue;
        for (const line of fs.readFileSync(path.join(dir, name), 'utf8').split('\n')) {
            if (!line.trim()) continue;
            let rec;
            try {
                rec = JSON.parse(line);
            } catch (e) {
                bad++;
                continue;
            }
            if (!rec || typeof rec.at !== 'number') {
                bad++;
                continue;
            }
            if (rec.at >= from && rec.at <= now) recs.push(rec);
        }
    }
    recs.sort((a, b) => a.at - b.at);
    return { recs, bad };
}

// The record the report cites: of the alert records in range, the one with
// the highest cpu (the newer on a tie, since recs run oldest first); with no
// alert in range, the newest record. alerts is every alert record in range,
// oldest first, so the header can list the others.
function pickCited(inRange) {
    const alerts = inRange.filter((r) => r.alert === true);
    if (!alerts.length) return { rec: inRange[inRange.length - 1], alert: false, alerts };
    let best = alerts[0];
    for (const r of alerts) if (cpuOf(r) >= cpuOf(best)) best = r;
    return { rec: best, alert: true, alerts };
}

// Which of design §1's three alert conditions a record meets, recomputed from
// its own fields. uptimeS plays no part, here or anywhere in this file.
function causes(r) {
    const why = [];
    if (typeof r.cpu === 'number' && r.cpu >= 85) why.push('cpu ≥ 85');
    if (r.gitTimeout === true) why.push('git 逾時');
    if (typeof r.netMs === 'number' && r.netMs > 2000) why.push('netMs > 2000');
    return why.length ? why.join('、') : '紀錄沒寫原因';
}

// The calm baseline: of the last 24 hours' records other than the cited one,
// the one with the lowest cpu, the earliest on a tie. The design's "lowest
// median" reads as this: one record carries one cpu. A record with no cpu
// reading is no evidence of calm and is passed over.
function pickBaseline(day, cited) {
    let best = null;
    for (const r of day) {
        if (r === cited || typeof r.cpu !== 'number') continue;
        if (!best || r.cpu < best.cpu) best = r;
    }
    return best;
}

// The header. Its cpu and mem numbers are the cited record's own fields,
// concatenated as they are: tests/stall-report.test.js parses them back.
function header(now, sinceMs, cited, base, bad) {
    const rec = cited.rec;
    const lines = ['# 卡頓報告 ' + iso(now), ''];
    lines.push('範圍：' + iso(now - sinceMs) + ' 到 ' + iso(now));
    lines.push('引用快照：' + iso(rec.at)
        + (cited.alert ? '（alert 中 CPU 最高的一筆）' : '（範圍內沒有 alert，取最新一筆）'));
    lines.push('全機 CPU：' + (typeof rec.cpu === 'number' ? rec.cpu + '%' : '無資料'));
    lines.push('記憶體：' + (rec.mem
        ? '已用 ' + rec.mem.pct + '%，可用 ' + rec.mem.free + ' / 共 ' + rec.mem.total + ' bytes'
        : '無資料'));
    lines.push('基線快照：' + (base
        ? iso(base.at) + '，CPU ' + base.cpu + '%（最近 24 小時 CPU 最低的一筆）'
        : '沒有，最近 24 小時沒有另一筆有 CPU 讀數的紀錄'));
    if (rec.errors && rec.errors.length) lines.push('取樣錯誤：' + rec.errors.join('；'));
    if (cited.alert) {
        const others = cited.alerts.filter((r) => r !== rec);
        if (!others.length) lines.push('其他 alert 紀錄：沒有');
        else lines.push('其他 alert 紀錄（' + others.length + ' 筆）：');
        for (const r of others) {
            lines.push('- ' + iso(r.at) + '，CPU ' + (typeof r.cpu === 'number' ? r.cpu + '%' : '無資料')
                + '，原因：' + causes(r));
        }
    }
    if (bad) lines.push('略過 ' + bad + ' 行無法解析的紀錄');
    lines.push('');
    return lines;
}

// Everything after the header. Task 2 of
// docs/90-agent/plans/2026-11-15-stall-watch-c-report.md replaces this with
// the ranked sections; until then the report has only its closing section.
function sections(rec, base) {
    return ['## 建議', '', '- 沒有要動的程序或設定：這筆快照沒有比基線差的項目。', '', FOOTER];
}

// opts: dir (where the jsonl files are and the report goes; localDir('stall')
// when omitted), sinceMs (the range, 2 h when omitted), now (ms epoch).
function report(opts) {
    const o = opts || {};
    const dir = o.dir || localDir('stall');
    const now = typeof o.now === 'number' ? o.now : Date.now();
    const sinceMs = o.sinceMs > 0 ? o.sinceMs : 2 * 3600 * 1000;
    const { recs, bad } = readRecords(dir, now - Math.max(sinceMs, DAY), now);
    const inRange = recs.filter((r) => r.at >= now - sinceMs);
    // No snapshot in range: the index's report(opts) row; scripts/stall.js prints watch status.
    if (!inRange.length) return { empty: true };
    const cited = pickCited(inRange);
    const base = pickBaseline(recs.filter((r) => r.at >= now - DAY), cited.rec);
    const text = header(now, sinceMs, cited, base, bad).concat(sections(cited.rec, base)).join('\n') + '\n';
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, 'report-' + stampOf(now) + '.md');
    fs.writeFileSync(file, text);
    return { file, text };
}

module.exports = { report };
