---
status: design-intent
last_verified: 2026-11-15
---

# 卡頓取證 C 組：報告 Implementation Plan

**Goal:** `lib/stall-report.js` 的 `report({ dir, sinceMs, now })` 讀快照 jsonl，挑出要引用的那筆與平靜基線，寫出一份依設計 §5 排序、最後一段是「建議」的繁體中文報告。
**Architecture:** 一個只讀磁碟、不 require `lib/stall.js` 的模組：直接依 `## 共用介面` 的「快照檔位置」打開 `<YYYY-MM-DD>.jsonl`，依「快照紀錄」的欄位比較。Task 1 做讀檔、挑引用與基線、報告頭與寫檔；Task 2 做程序排名、fankeel 類別、git／網路／遠端桌面段落與「建議」。報告只提議，不執行任何事。
**Tech Stack:** Node.js >=22.13，只用 `node:` 內建模組；測試用 `node:test` 與 `node:assert/strict`。
**Spec:** [2026-11-15-stall-watch-design.md](2026-11-15-stall-watch-design.md)
**Planned at:** b1d84cc

索引：[2026-11-15-stall-watch-index.md](2026-11-15-stall-watch-index.md)，本組是 C 報告，擁有 `lib/stall-report.js`、`tests/stall-report.test.js`。

本 plan 定下、設計沒寫死的細節：

- 「基線」：最近 24 小時（`[now - 24h, now]`）的紀錄中，排除被引用的那筆、`cpu` 不是數字的也排除，取 `cpu` 最小的一筆；同分取 `at` 最早的。設計寫「`cpu` 中位數最低」，但一筆紀錄只有一個 `cpu`，所以就是最低那筆，報告頭也這樣寫明。
- 「引用的紀錄」：範圍 `[now - sinceMs, now]` 內 `alert: true` 的紀錄中 `cpu` 最高的一筆（同分取較新的）；範圍內沒有 alert 時取最新一筆，報告頭寫「範圍內沒有 alert，取最新一筆」。
- 「其他 alert」：範圍內被引用那筆以外的每一筆 alert 紀錄，報告頭逐筆列一行：時間、`cpu`、觸發的原因（`cpu ≥ 85`、`git 逾時`、`netMs > 2000`，依設計 §1 的三個條件從該筆欄位重算）；引用那筆不是 alert 時不列這段。
- 範圍內沒有任何快照（目錄不存在、空的、或紀錄都在範圍外）就是 `{ empty: true }`，不寫檔（索引 `## 共用介面`「`report(opts)`」）；E 組印 `watch status`，只有未安裝時才再印安裝指令。
- `uptimeS` 可能是 `null`；報告不印也不計算 `uptimeS`，所以沒有任何地方對它做運算。
- 程序排名以 `top[].name` 分組加總 `cpu`；基線的 `top` 裡沒有的名字以 0 計，並註明「不在基線前幾名」。
- 報告檔名用 `now`：`report-<YYYYMMDDTHHMMSSZ>.md`（UTC），寫在 `dir`；`dir` 省略時用 `localDir('stall')`。

## Global Constraints

- `package.json:8` — `"node": ">=22.13"`；`package.json` 沒有 `dependencies`，只能用 `node:` 內建模組。
- `package.json:11` — `npm test` 是 `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`；實作者只跑自己的 `node --test tests/stall-report.test.js`。
- `tests/source.test.js:144` — 每個 `module.exports` 的名字都必須被另一個 tracked 檔案 import（測試也算）。本模組只匯出 `report`，由 `tests/stall-report.test.js` 與 E 組的 `scripts/stall.js` import；不要為了測試多匯出內部函式。
- `tests/tmp.js:27` — 測試的暫存目錄一律用 `tmp(prefix)`，結束時自動刪除；不要自己 `mkdtemp`。
- `lib/localdir.js:14-23` — `localDir(...sub)` 經 `profile.configDirOf(process.env)` 讀 `CLAUDE_CONFIG_DIR`；測試必須在 `require('../lib/stall-report.js')` 之前把 `process.env.CLAUDE_CONFIG_DIR` 設成 `tmp()` 目錄。
- 程式風格照 `lib/localdir.js`、`tests/browsers.test.js`：`'use strict';`、CommonJS、四格縮排、檔頭註解指向設計段落。
- 快照檔名比對 `/^(\d{4}-\d{2}-\d{2})\.jsonl$/`，日期是 `new Date(at).toISOString().slice(0, 10)`（UTC，不是本地日期；`tests/browsers.test.js:16` 的 `dayOf` 用本地日期，這裡不能照抄）——索引 `## 共用介面`「快照檔位置」。
- 紀錄欄位只用索引 `## 共用介面`「快照紀錄」列出的名字；`cpu`、`mem`、`fankeel`、`gitMs`、`netMs`、`remote` 都可能是 `null`。
- 報告內文是繁體中文，程式與識別字是英文。
- 不 require `lib/stall.js`（A 組同時在寫）。

## Risks

- A 組寫出的紀錄某欄是 `null` 或缺 `top` — Task 1、Task 2 — 每個讀欄位的地方先判斷型別（`typeof rec.cpu === 'number'`、`rec.mem ?`、`rec.top || []`），測試的假紀錄照「快照紀錄」那列逐欄建構，並有一筆 `cpu: null`。
- 檔名日期誤用本地時間，跨日的紀錄讀不到 — Task 1 — 基線測試放一筆在前一天 UTC 檔（`2026-11-14.jsonl`），驗它被讀到。
- 報告頭數字被格式化（例如 `toFixed`）後和紀錄不一致 — Task 1 — 一律用 `String(rec.cpu)` 等原值串接；測試以正規表示式解析報告頭再和紀錄欄位比對。
- `tests/source.test.js:144` 抓到沒人 import 的匯出 — Task 1 — 只匯出 `report`。
- `uptimeS` 是 `null`（索引「快照紀錄」）時被拿去運算得到 `NaN` — Task 1、Task 2 — 兩個任務的程式都不讀 `uptimeS`；Task 1 的無資料測試把它設成 `null`，報告照常產生。

## Task 1: 讀快照、挑引用與基線、報告頭與寫檔

**Files:**
- Modify: `lib/stall-report.js` — 新檔：`readRecords`、`pickCited`、`causes`、`pickBaseline`、`header`、暫時版 `sections`、`report`
- Read: `lib/localdir.js` — `localDir('stall')` 當 `dir` 的預設值
- Read: `tests/tmp.js` — `tmp(prefix)` 暫存目錄
- Read: `docs/90-agent/plans/2026-11-15-stall-watch-index.md` — `## 共用介面` 的「快照檔位置」「快照紀錄」「`report(opts)`」三列
- Test: `tests/stall-report.test.js`

**Interfaces:**
- Consumes: 「快照檔位置」與「快照紀錄」兩種格式（索引 `## 共用介面`，A 組產出，只讀檔不 require）；`require('./localdir.js').localDir(...sub) → string`
- Produces: `require('./lib/stall-report.js').report({ dir, sinceMs, now? }) → { empty: true } | { file: <dir>/report-<YYYYMMDDTHHMMSSZ>.md, text: <string> }`；模組內部給 Task 2 用的 `sections(rec, base) → string[]`（回傳報告頭之後的所有行）與 `iso(ms) → string`

**Dispatch:** implementer, opus, high — architectural class: its floor is opus at high effort; the baseline comparison is a judgement, not transcription.

1. 寫失敗的測試。在 `tests/stall-report.test.js` 建立：

```js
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
```

2. 跑它，看它失敗（`Cannot find module '../lib/stall-report.js'`）：

```
node --test tests/stall-report.test.js
```

3. 寫最小實作。建立 `lib/stall-report.js`：

```js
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
```

4. 跑它，看它通過：

```
node --test tests/stall-report.test.js
```

5. Commit：

```
git add lib/stall-report.js tests/stall-report.test.js
git commit -m "feat: stall report header, cited record and calm baseline"
```

## Task 2: 程序排名、fankeel 類別、git／網路／遠端桌面與「建議」

**Files:**
- Modify: `lib/stall-report.js` — 以完整的 `sections(rec, base)` 取代 Task 1 的暫時版，新增 `byName`、`rankProcs`、`fankeelRise`、`KINDS`、`round1`、`signed`
- Read: `docs/90-agent/plans/2026-11-15-stall-watch-index.md` — 「快照紀錄」的 `top`、`fankeel`、`gitMs`、`gitTimeout`、`netMs`、`remote` 欄
- Test: `tests/stall-report.test.js`

**Interfaces:**
- Consumes: Task 1 在 `lib/stall-report.js` 裡的 `sections(rec, base) → string[]`（同名取代）、`iso(ms) → string`、`FOOTER`；「快照紀錄」格式
- Produces: none（`report(opts)` 的簽名不變，報告內文多出 `## 程序`、`## fankeel 留下的東西`、`## git`、`## 網路`、`## 遠端桌面` 五段，`## 建議` 仍在最後）

**Dispatch:** implementer, opus, high — architectural class: its floor is opus at high effort; the baseline comparison is a judgement, not transcription.

1. 寫失敗的測試。在 `tests/stall-report.test.js` 檔尾加入：

```js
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
```

2. 跑它，看三條新測試失敗（`section 程序` 斷言不成立）：

```
node --test tests/stall-report.test.js
```

3. 寫實作。在 `lib/stall-report.js`，把 Task 1 的整個 `sections` 函式（連同它上方的註解）換成下面這段：

```js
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
// in for it and the line says so.
function rankProcs(rec, base) {
    const was = byName(base ? base.top : []);
    const out = [];
    for (const e of byName(rec.top).values()) {
        const known = was.has(e.name);
        const then = known ? was.get(e.name).cpu : 0;
        const delta = round1(e.cpu - then);
        if (delta > 0) out.push(Object.assign({}, e, { base: then, known, delta }));
    }
    return out.sort((a, b) => b.delta - a.delta || a.name.localeCompare(b.name));
}

// The fankeel categories whose count is above the baseline's, then the two
// worktree counts. null when the cited record has no fankeel field at all.
function fankeelRise(rec, base) {
    if (!rec.fankeel) return null;
    const was = (base && base.fankeel) || null;
    const out = [];
    for (const kind of KINDS) {
        const now = (rec.fankeel.procs && rec.fankeel.procs[kind]) || { count: 0, oldest: null };
        const then = was && was.procs && was.procs[kind] ? was.procs[kind].count : 0;
        if (now.count > then) out.push({ kind, label: kind, count: now.count, base: then, oldest: now.oldest });
    }
    for (const kind of Object.keys(WORKTREES)) {
        const now = rec.fankeel[kind] || 0;
        const then = was ? was[kind] || 0 : 0;
        if (now > then) out.push({ kind, label: WORKTREES[kind], count: now, base: then, oldest: null });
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

// Everything after the header, in the design's order: processes, fankeel's
// own leftovers, git, network, remote desktop, then 建議. Each section adds
// the advice it supports; the advice is printed, never carried out.
function sections(rec, base) {
    const out = [];
    const advice = [];

    out.push('## 程序', '', '卡頓當下 CPU 比基線多的程序，多的在前（同名程序加總）。', '');
    const procs = rankProcs(rec, base);
    if (!procs.length) out.push('沒有程序的 CPU 比基線多。');
    procs.slice(0, 10).forEach((e, i) => {
        out.push((i + 1) + '. ' + e.name + ' ' + signed(e.delta) + '%（卡頓時 ' + e.cpu + '%，基線 '
            + (e.known ? e.base + '%' : '不在前幾名') + '；pid ' + e.pids.join(', ') + '）');
        if (e.cmd) out.push('   `' + e.cmd.replace(/`/g, "'") + '`');
    });
    for (const e of procs.slice(0, 3)) {
        advice.push('- 結束或暫停 ' + e.name + '（pid ' + e.pids.join(', ') + '）：CPU 可望少約 '
            + e.delta + '%；如果這是你正在用的程式，沒存的工作會不見。');
    }
    out.push('');

    out.push('## fankeel 留下的東西', '');
    const rise = fankeelRise(rec, base);
    if (rise === null) out.push('這筆快照沒有 fankeel 資料。');
    else if (!rise.length) out.push('沒有比基線多的類別。');
    for (const r of rise || []) {
        out.push('- ' + r.label + '：' + r.count + ' 個（基線 ' + r.base + '）'
            + (r.oldest ? '，最老的從 ' + iso(r.oldest) + ' 開始' : ''));
        advice.push((FANKEEL_ADVICE[r.kind] || otherAdvice)(r));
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
```

4. 跑它，看全部通過：

```
node --test tests/stall-report.test.js
```

5. Commit：

```
git add lib/stall-report.js tests/stall-report.test.js
git commit -m "feat: stall report ranks processes and fankeel leftovers, ends in advice"
```

## Coverage

| promise | task |
|---|---|
| 讀時間範圍內的快照，找出 `alert` 那幾筆，和同一台機器最近 24 小時 `cpu` 中位數最低的那一筆（平靜基線）比較。 | Task 1（`readRecords`；`pickCited` 引用 CPU 最高的 alert，報告頭「其他 alert 紀錄」逐筆列出其餘每一筆 alert 的時間、`cpu` 與 `causes` 原因，測試驗第二、第三筆 alert 的時間都出現；`pickBaseline`，「中位數最低」定為 `cpu` 最小、同分取最早，見本檔開頭） |
| 依序列出：卡頓當下 CPU 差量比基線多最多的程序；fankeel 自己留下的東西（數量比基線多的類別）；git 是否逾時；網路延遲；遠端桌面是否走 relay。 | Task 2 |
| 報告頭的全機 CPU 與記憶體數字，必須和它引用那筆快照的 `cpu`、`mem` 欄一致。 | Task 1 |
| 報告最後一段是「建議」，每條寫清楚要動哪個程序或設定、會有什麼影響；不執行任何一條。 | Task 2（Task 1 先放只有結尾的版本） |
| 輸出寫成 `localDir('stall')/report-<time>.md` 並印出路徑；沒有任何快照時印出 `watch status` 的結果與安裝指令。 | Task 1（寫檔、回傳 `{ file, text }`；範圍內沒有任何快照就是 `{ empty: true }`）；印路徑、印 `watch status`、未安裝時再印安裝指令屬 E 組 `scripts/stall.js` |
| `tests/stall-report.test.js`：兩筆假快照（基線與 alert）下，CPU 差量最大的程序排第一，fankeel 類別另列；報告頭 CPU、記憶體數字等於該 alert 快照的欄位。 | Task 1（報告頭）、Task 2（排名與 fankeel 類別） |
