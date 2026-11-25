'use strict';
// The stall report: docs/99-archive/2026-11-15-stall-watch-design.md §5.
// It reads the jsonl snapshots lib/stall.js writes straight off disk, in the
// shape the 快照紀錄 and 快照檔位置 rows of
// docs/99-archive/2026-11-15-stall-watch-index.md fix, picks the record
// to cite and the calm baseline, and writes one markdown report beside them.
// It proposes; nothing here runs, kills or changes anything. Its 可疑的長命程序
// section (stall-3) ranks with lib/stall.js's suspectsOf and rankSuspects, the
// same functions the snapshot's suspects field is written with.
const fs = require('node:fs');
const path = require('node:path');
const { localDir } = require('./localdir.js');
const { suspectsOf, rankSuspects } = require('./stall.js');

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
        // Only a missing dir means no snapshots yet; a file or an unreadable
        // dir at that path would otherwise pass as "nothing recorded".
        if (e.code !== 'ENOENT') throw e;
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

const KINDS = ['station', 'tune serve', 'fixture', 'await', 'suite', 'other'];
const WORKTREES = {
    agentWorktrees: '.claude/worktrees/agent-* worktree',
    tempWorktrees: '暫存 worktree（fankeel-ab-pin／fankeel-base）',
};
const round1 = (n) => Math.round(n * 10) / 10;
const signed = (n) => (n >= 0 ? '+' : '') + n;

// cpu summed per process name, with its pids and the command line of its
// busiest process: one program is often many processes.
function byName(top) {
    const m = new Map();
    for (const p of top || []) {
        const cpu = typeof p.cpu === 'number' ? p.cpu : 0;
        const e = m.get(p.name) || { name: p.name, cpu: 0, pids: [], cmd: '', peak: -1 };
        e.cpu = round1(e.cpu + cpu);
        e.pids.push(p.pid);
        if (cpu > e.peak) {
            e.peak = cpu;
            e.cmd = p.cmd || '';
        }
        m.set(p.name, e);
    }
    return m;
}

// Per process name, cited cpu minus baseline cpu, largest first. A name
// missing from the baseline's top list ran below its last entry, so 0 stands
// in for it and the line says so. With no baseline every name is kept and
// delta is its own cpu, so the list runs by cpu.
function rankProcs(rec, base) {
    const was = byName(base ? base.top : []);
    const out = [];
    for (const e of byName(rec.top).values()) {
        const known = was.has(e.name);
        const then = known ? was.get(e.name).cpu : 0;
        const delta = round1(e.cpu - then);
        if (!base || delta > 0) out.push(Object.assign({}, e, { base: then, known, delta }));
    }
    return out.sort((a, b) => b.delta - a.delta || a.name.localeCompare(b.name));
}

// The fankeel categories whose count is above the baseline's, then the two
// worktree counts. null when the cited record has no fankeel field at all.
// A null fankeel or tempWorktrees means sampling failed (the index's 快照紀錄
// row), so a baseline without it is unknown, not 0: such a row comes back with
// base null whenever its count is above 0, and is never compared.
function fankeelRise(rec, base) {
    if (!rec.fankeel) return null;
    const was = (base && base.fankeel) || null;
    const out = [];
    const add = (kind, label, count, then, oldest) => {
        if (then === null ? count > 0 : count > then) out.push({ kind, label, count, base: then, oldest });
    };
    for (const kind of KINDS) {
        const now = (rec.fankeel.procs && rec.fankeel.procs[kind]) || { count: 0, oldest: null };
        const then = !was ? null : was.procs && was.procs[kind] ? was.procs[kind].count : 0;
        add(kind, kind, now.count, then, now.oldest);
    }
    for (const kind of Object.keys(WORKTREES)) {
        const then = !was || (kind === 'tempWorktrees' && was[kind] === null) ? null : was[kind] || 0;
        add(kind, WORKTREES[kind], rec.fankeel[kind] || 0, then, null);
    }
    return out;
}

const FANKEEL_ADVICE = {
    station: (r) => '- 結束多出來的 ' + (r.count - r.base) + ' 個 fankeel station 程序，留一個：省下它們的 CPU 與記憶體；station 是各 session 共用的，關錯那個會讓其他 session 的頁面斷線。',
    'tune serve': (r) => '- 結束多出來的 ' + (r.count - r.base) + ' 個 `tune.js serve` 程序：它們閒置 2 小時（FANKEEL_TUNE_IDLE，預設 7200 秒）才會自己結束，關掉後該任務的調整頁面不再回應。',
    agentWorktrees: (r) => '- 用 `git worktree remove` 移除沒在用的 .claude/worktrees/agent-* worktree（現在 ' + r.count + ' 個）：git 與防毒要掃的檔案變少；還沒合併的改動會一起刪掉。',
    tempWorktrees: (r) => '- 用 `git worktree remove` 移除系統暫存目錄裡的 fankeel-ab-pin／fankeel-base worktree（現在 ' + r.count + ' 個）：git 要追的 worktree 變少；它們只是比對用的暫存檔，刪掉不影響工作。',
};
const otherAdvice = (r) => '- 結束多出來的 ' + (r.count - r.base) + ' 個 fankeel ' + r.kind + ' 程序：省下它們的 CPU；正在跑的那個 ' + r.kind + ' 會中斷，要重跑。';

const WHY = { 'root-scan': '從根目錄掃', orphan: '父程序已不在', 'cpu-time': '累積 CPU 超過開機時數一半' };

// stall-3 (docs/90-agent/todo/stall-3.md): the suspects of every record in
// range, not only the cited one. In 2026-11-24.jsonl the cited alert record
// (17:27:57Z) has an empty top and the three orphan `find /` sit only in the
// 18:41:55Z record. A record written before stall-3 has no suspects field, so
// its top rows are ranked; a pid seen twice keeps its newest record's row.
function suspectsIn(inRange) {
    const byKey = new Map();
    for (const r of inRange) {
        const list = Array.isArray(r.suspects) ? r.suspects : suspectsOf(r.top, { now: r.at, uptimeS: r.uptimeS });
        for (const s of list) byKey.set(s.pid + ':' + s.started, s);
    }
    return rankSuspects([...byKey.values()]);
}

// Printed before ## 程序: a root scan or an orphan costs disk and antivirus
// time a cpu ranking never shows. Each entry ends with the one thing to do.
function suspectLines(suspects) {
    const out = ['## 可疑的長命程序', '', '不論 CPU 高低：從根目錄掃的、父程序已不在的、累積 CPU 秒數超過開機時數一半的，範圍內每筆快照合起來，最可疑的在前。', ''];
    if (!suspects.length) out.push('範圍內沒有可疑的長命程序。');
    suspects.forEach((s, i) => {
        out.push((i + 1) + '. ' + s.name + '（pid ' + s.pid + '，開始時間 ' + (s.started === null ? '不明' : iso(s.started))
            + '，' + (s.parent ? '父程序 ' + s.parent.name : 'parent 不在') + '；' + s.why.map((w) => WHY[w]).join('、') + '）');
        out.push('   ' + (s.cmd ? '`' + s.cmd.replace(/`/g, "'") + '`' : '讀不到命令列（可能要系統管理員權限）'));
        if (s.com) out.push('   COM 類別 ' + s.com);
        out.push('   處置：' + (s.why.includes('root-scan') ? '結束它，不影響工作。'
            : s.why.includes('orphan') ? '叫它的程式已經不在；不是你正在用的程式就結束它。'
                : '重開機會結束它；動手前先確認它在做什麼。'));
    });
    out.push('');
    return out;
}

// Everything after the header, in the design's order: processes, fankeel's
// own leftovers, git, network, remote desktop, then 建議. Each section adds
// the advice it supports; the advice is printed, never carried out.
function sections(rec, base, suspects) {
    const out = suspectLines(suspects);
    const advice = [];

    out.push('## 程序', '', base
        ? '卡頓當下 CPU 比基線多的程序，多的在前（同名程序加總）。'
        : '引用快照裡的程序，CPU 高的在前（同名程序加總）。', '');
    const procs = rankProcs(rec, base);
    if (!procs.length) out.push(base ? '沒有程序的 CPU 比基線多。' : '這筆快照沒有程序資料。');
    procs.slice(0, 10).forEach((e, i) => {
        out.push((i + 1) + '. ' + e.name + ' ' + (base
            ? signed(e.delta) + '%（卡頓時 ' + e.cpu + '%，基線 ' + (e.known ? e.base + '%' : '不在前幾名') + '；'
            : e.cpu + '%（') + 'pid ' + e.pids.join(', ') + '）');
        if (e.cmd) out.push('   `' + e.cmd.replace(/`/g, "'") + '`');
    });
    // With no baseline, delta is the process's own cpu (rankProcs subtracts 0).
    for (const e of procs.filter((p) => p.delta > 0).slice(0, 3)) {
        advice.push('- 結束或暫停 ' + e.name + '（pid ' + e.pids.join(', ') + '）：CPU 可望少約 '
            + e.delta + '%；如果這是你正在用的程式，沒存的工作會不見。');
    }
    out.push('');

    out.push('## fankeel 留下的東西', '');
    const rise = fankeelRise(rec, base);
    const unknown = base ? '基線沒有 fankeel 資料，無法比較' : '沒有基線快照，無法比較';
    if (rise === null) out.push('這筆快照沒有 fankeel 資料。');
    else if (!rise.length) out.push(base && base.fankeel ? '沒有比基線多的類別。' : unknown + '。');
    for (const r of rise || []) {
        out.push('- ' + r.label + '：' + r.count + ' 個'
            + (r.base === null ? '（' + unknown + '）' : '（基線 ' + r.base + '）')
            + (r.oldest ? '，最老的從 ' + iso(r.oldest) + ' 開始' : ''));
        if (r.base !== null) advice.push((FANKEEL_ADVICE[r.kind] || otherAdvice)(r));
    }
    out.push('');

    out.push('## git', '');
    const baseGit = base && typeof base.gitMs === 'number' ? '（基線 ' + base.gitMs + ' ms）' : '';
    if (rec.gitTimeout) {
        out.push('`git status --porcelain` 逾時（超過 30 秒）。');
        advice.push('- 把 repo ' + rec.repo + ' 排除在雲端同步與防毒即時掃描之外：git 不再逾時；排除防毒掃描會降低這個資料夾的保護。');
    } else if (typeof rec.gitMs === 'number') {
        out.push('`git status --porcelain` 花 ' + rec.gitMs + ' ms' + baseGit + '，沒有逾時。');
    } else {
        out.push('這筆快照沒有 git 資料。');
    }
    out.push('');

    out.push('## 網路', '');
    if (typeof rec.netMs === 'number') {
        const baseNet = base && typeof base.netMs === 'number' ? '（基線 ' + base.netMs + ' ms）' : '';
        const slow = rec.netMs > 2000;
        out.push('連 1.1.1.1:443 花 ' + rec.netMs + ' ms' + baseNet + (slow ? '，超過 2000 ms 的警戒線。' : '。'));
        if (slow) advice.push('- 檢查網路（Wi-Fi 訊號、VPN、正在大量下載的同步程式）：延遲回到基線後 Remote Control 與遠端桌面會跟著變順；暫停同步會讓檔案晚一點同步。');
    } else {
        out.push('沒有量到網路延遲（netMs 是 null），可能連不上 1.1.1.1:443。');
    }
    out.push('');

    out.push('## 遠端桌面', '');
    if (!rec.remote) {
        out.push('這筆快照沒有遠端桌面資料。');
    } else {
        const c = rec.remote.chromoting || {};
        out.push('- Chrome Remote Desktop：' + (c.running ? '執行中' : '沒有執行') + '，連線類型 '
            + (c.connection || '不明') + (c.port3478 === true ? '，連著 3478 埠' : ''));
        out.push('- RustDesk：' + (rec.remote.rustdesk ? '連線中' : '沒有連線'));
        out.push('- RDP：' + (rec.remote.rdp ? '連線中' : '沒有連線'));
        if (c.connection === 'relay') {
            out.push('', '走 relay：畫面繞經中繼伺服器，延遲會比直連高。');
            advice.push('- 在路由器或防火牆放行 Chrome Remote Desktop 的 UDP 對外連線（含 3478 埠）：連線類型變成 direct 或 stun 後延遲會降低；改防火牆設定要管理員權限，也多開一個對外埠。');
        }
    }
    out.push('');

    out.push('## 建議', '');
    if (!advice.length) out.push('- 沒有要動的程序或設定：這筆快照沒有比基線差的項目。');
    else out.push(...advice);
    out.push('', FOOTER);
    return out;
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
    const text = header(now, sinceMs, cited, base, bad).concat(sections(cited.rec, base, suspectsIn(inRange))).join('\n') + '\n';
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, 'report-' + stampOf(now) + '.md');
    fs.writeFileSync(file, text);
    return { file, text };
}

module.exports = { report };
