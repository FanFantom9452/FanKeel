---
status: design-intent
last_verified: 2026-11-18
---

# E compare — 前後對照依改檔數分組 Implementation Plan

**Goal:** `scripts/usage-compare.js` 的表在現有列之後，依「改了幾個不重複的檔」分成沒改檔／小改／大改三組，每組印筆數、中位數與 p25–p75，兩段都滿 20 筆才印之後÷之前倍率與固定種子的 95% bootstrap 區間，表下印一句「不能證明差別是 fankeel 造成的」（TODO spend-8，判決 `docs/90-agent/judgements/2026-11-18-before-after-cost-stat.md` §5–§8）。
**Architecture:** 全部在 `lib/compare.js`：`sessionOf` 多回傳 `edited`，`median` 換成 `quantile`，`compare` 先用兩段合併的 session 算一條切線再傳給兩個 `summary`，每組的倍率在 `compare` 算好後放在兩列同一個物件上；`format` 只多印列，現有列的標籤與順序不動。`lib/spend-verdict.js` 的 subagent 佔比門檻留著，只把理由寫明它只管 1h cache write 佔比那一行。
**Tech Stack:** Node >=22.13（`package.json:8`），CommonJS，`node:test`，無外部依賴。
**Spec:** [../../../.fankeel/build/task-20261118T051205/design.md](../../../.fankeel/build/task-20261118T051205/design.md)（本組的依據是 survey 的 spend-8 列與判決 §8，不在 design 的編號章節裡）
**Planned at:** d33c7abd4

## Global Constraints

- 本 repo 沒有 `CLAUDE.md`；規則取自 `CONTRIBUTING.md`、`package.json`、`.fankeel/map.md`（generated at HEAD d33c7abd4）。
- `lib/*.js` 是純函式，`lib/` 不 require `scripts/` 或 `hooks/`（`CONTRIBUTING.md:20`）。
- 不加依賴：`package.json` 沒有 `dependencies`，`CONTRIBUTING.md:41`「no new dependency」。
- 測試是 `node --test`，一個行為一個檔（`.fankeel/map.md:89`）；新測試檔要先 `git add` 才會被 `tests/source.test.js` 看到（`CONTRIBUTING.md:24`）。
- 每個 export 的名字都要有人 import（`tests/source.test.js:144`）；測試 import 也算（`tests/source.test.js:141-143`）。本組新 export 的 `editCountOf`、`quantile`、`cutOf`、`ratioOf` 都由 `tests/compare-groups.test.js` 用解構 `require` 引入。
- `lib/compare.js` 刻意不讀 registry（`lib/compare.js:9-10`）：分組只看 transcript，裝之前與裝之後同一條規則。
- 現有釘住的輸出不能動（兩個測試檔不歸本組）：`tests/usage-compare.test.js:91-96`（`median usd per session $12.00` 等）、`:107`；`tests/spend-verdict.test.js:29` 的整行 `verdict: measurable, ...`、`:39` 的整行 `^verdict: cannot be measured — sessions 400 vs 100 differ by more than 2x$`。
- 風格照 `lib/compare.js`：`'use strict';`、4 格縮排、單引號、`module.exports = { ... }` 放檔尾。
- 版號只用 `scripts/version.js` 動（`CONTRIBUTING.md:29`），本組任務不碰版號。
- 實作者只跑自己的測試檔（`node --test tests/compare-groups.test.js`）與下面每個任務點名的既有測試檔，不跑整套。

## Risks

- `lib/usage.js` 不在本組 owns，判決 §8 第 1 步要放在 `lib/usage.js:350` 旁的改檔數函式改放在 `lib/compare.js`（`editCountOf`），只用 `usage.js` 已 export 的 `entriesOf`、`agentFiles`、`sessionDirOf`（`lib/usage.js:676-677`）— Task 1 — 先確認這三個名字仍在 `lib/usage.js` 的 `module.exports`。
- `median` 換成 `quantile(xs, 0.5)` 後，奇數筆與偶數筆的結果必須和舊 `median`（`lib/compare.js:89-94`）一樣 — Task 1 — 改完先跑 `node --test tests/usage-compare.test.js`，`:93` 的 `$12.00` 要仍然過。
- `lib/replay.js:30` 的 `EDITS` 沒有 export，`lib/compare.js` 只能抄一份同樣的四個工具名 — Task 1 — 抄之前讀 `lib/replay.js:30` 確認仍是 `Edit`、`Write`、`NotebookEdit`、`MultiEdit`。
- bootstrap 2000 次 × 3 組，每次排序一組 session；一組數千筆時 `compare()` 會多花幾秒。`lib/spendrange.js:96` 只用 `compare.transcripts`，`scripts/station.js:755` 只用 `compare.parseRange`，所以站台不受影響 — Task 1 — 讀這兩處確認沒有別的 `compare.compare` 呼叫者（`tests/spendrange.test.js:55` 是小 fixture）。
- `tests/spend-verdict.test.js` 不歸本組，它釘住 `format` 的整行；本組只改 subagent 佔比那條理由的字，`:23` 只比 `sessions 4307 vs 475` — Task 2 — 改完跑 `node --test tests/spend-verdict.test.js`。
- `scripts/usage-compare.js:25` 的 help 仍說 `--verdict` 是「whether the two ranges can be compared」，不歸本組，本組不改；新理由文字已說明這道門只管 1h cache write 佔比 — Task 2 — 無需先查。
- TODO spend-8 的兩個待決問題（一般使用者機器上改檔數是否仍優於 request 數；三組湊不到 20 筆時降成兩組）照判決不在這輪做：三組固定，不滿 20 筆就印「too few sessions」— Task 2 — 無需先查。

## Task 1: 每 session 改檔數、四分位、切線與倍率

**Files:**
- Modify: `lib/compare.js` — 加 `EDITS`、`MIN_GROUP`、`RESAMPLES`、`SEED`、`editCountOf`、`quantile`、`cutOf`、`groupKey`、`rng`、`ratioOf`；`sessionOf` 多回傳 `edited`；`median` 改由 `quantile` 算；`summary` 多回傳 `cut`、`groups`；`compare` 先算切線、再填每組 `ratio`；`module.exports` 加四個名字
- Read: `lib/usage.js` — `entriesOf(file)`（:400）、`agentFiles(sessionDir)`（:187）、`sessionDirOf(file)`（:181），不改
- Read: `lib/replay.js` — `:30` 的 `EDITS` 四個工具名，不改
- Read: `lib/prices.js` — `claude-sonnet-5` 每百萬 output token $10（`tests/usage-compare.test.js:103` 的註解），fixture 金額由此算，不改
- Read: `tests/tmp.js` — 暫存目錄的來源
- Test: `tests/compare-groups.test.js`

**Interfaces:**
- Consumes: `usage.entriesOf(file: string) → object[] | null`、`usage.agentFiles(sessionDir: string) → string[]`、`usage.sessionDirOf(file: string) → string | null`（`lib/usage.js`，既有）
- Produces: `editCountOf(file: string) → number`；`quantile(xs: number[], q: number) → number`（空陣列回 0）；`cutOf(sessions: { edited: number }[]) → number`（≥ 1）；`ratioOf(before: number[], after: number[]) → { x: number, lo: number, hi: number } | null`；`sessionOf(file).edited: number`；`compare(configDir, a, b)` 回傳的兩列各多 `cut: number` 與 `groups: { key: 'none' | 'small' | 'large', n: number, p25: number, median: number, p75: number, usds: number[], ratio: { x, lo, hi } | null }[]`（順序固定 none、small、large，兩列的 `groups[i].ratio` 是同一個物件）；模組內常數 `MIN_GROUP = 20`

**Flows:** none

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; transcription plus tests.

1. Write the failing test. Create `tests/compare-groups.test.js`:

In `tests/compare-groups.test.js`, the whole file as Task 1 leaves it:

```js
'use strict';
// spend-8: the before-after table grouped by how many files a session edited
// (docs/90-agent/judgements/2026-11-18-before-after-cost-stat.md §5-§8).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { quantile, editCountOf, cutOf, ratioOf, sessionOf, compare, parseRange } = require('../lib/compare.js');
const tmp = require('./tmp.js');

// Local wall-clock, the clock parseRange cuts whole days with.
const at = (y, mo, d, h, mi) => new Date(y, mo - 1, d, h, mi || 0).toISOString();
const line = (o) => JSON.stringify(o) + '\n';
// One assistant request costing `usd` on claude-sonnet-5 ($10 per million
// output tokens) and making the tool calls in `uses`, each [name, input].
const request = (requestId, timestamp, usd, uses, extra) => line(Object.assign({
    type: 'assistant', requestId, timestamp,
    message: {
        model: 'claude-sonnet-5',
        usage: { output_tokens: Math.round(usd * 1e5) },
        content: (uses || []).map(([name, input], i) => ({ type: 'tool_use', id: requestId + '_' + i, name, input })),
    },
}, extra || {}));
const A = '2026-09-01..2026-09-07';
const B = '2026-09-15..2026-09-21';

// 25 sessions before and 21 after: 20 and 20 that edit nothing ($2 before,
// $1 after), three before and one after that edit 2 files ($5), two before
// that edit 10 ($30). The cut is the median of 2,2,2,2,10,10: 2.
function fixture() {
    const cfg = tmp('fankeel-groups-');
    const dir = path.join(cfg, 'projects', 'p');
    fs.mkdirSync(dir, { recursive: true });
    const edits = (k) => Array.from({ length: k }, (_, i) => ['Edit', { file_path: 'src/f' + i + '.js' }]);
    const put = (name, day, minute, usd, k) => fs.writeFileSync(path.join(dir, name + '.jsonl'), request(name, at(2026, 9, day, 9, minute), usd, edits(k)));
    for (let i = 0; i < 20; i++) put('a-none-' + i, 2, i, 2, 0);
    for (let i = 0; i < 3; i++) put('a-small-' + i, 3, i, 5, 2);
    for (let i = 0; i < 2; i++) put('a-large-' + i, 4, i, 30, 10);
    for (let i = 0; i < 20; i++) put('b-none-' + i, 16, i, 1, 0);
    put('b-small-0', 17, 0, 5, 2);
    return cfg;
}

test('quantile: the middle value, the mean of the middle two, the quartiles between ranks', () => {
    assert.equal(quantile([3, 1, 2], 0.5), 2);
    assert.equal(quantile([4, 1, 3, 2], 0.5), 2.5, 'an even count: the mean of the middle two, as median did');
    assert.equal(quantile([], 0.5), 0);
    // Skewed: one large session moves the mean, not the median or the quartiles.
    const xs = [1, 1, 2, 3, 5, 900];
    assert.equal(quantile(xs, 0.5), 2.5);
    assert.equal(quantile(xs, 0.25), 1.25);
    assert.equal(quantile(xs, 0.75), 4.5);
});

test('editCountOf counts distinct files the session and its agents edited, none under .fankeel/', () => {
    const cfg = tmp('fankeel-groups-');
    const dir = path.join(cfg, 'projects', 'p');
    fs.mkdirSync(path.join(dir, 's1', 'subagents'), { recursive: true });
    const file = path.join(dir, 's1.jsonl');
    fs.writeFileSync(file, request('r1', at(2026, 9, 2, 9), 1, [
        ['Edit', { file_path: 'F:\\repo\\lib\\a.js' }],
        ['MultiEdit', { file_path: 'F:/repo/lib/a.js' }],
        ['Write', { file_path: 'F:/repo/.fankeel/build/x.md' }],
        ['Read', { file_path: 'F:/repo/lib/c.js' }],
        ['NotebookEdit', { notebook_path: 'F:/repo/n.ipynb' }],
    ]));
    fs.writeFileSync(path.join(dir, 's1', 'subagents', 'agent-ab12.jsonl'),
        request('r2', at(2026, 9, 2, 9, 5), 1, [['Write', { file_path: 'F:/repo/lib/b.js' }]], { isSidechain: true }));
    assert.equal(editCountOf(file), 3, 'a.js once across both slashes, n.ipynb, and b.js from the agent');
    assert.equal(sessionOf(file).edited, 3);
});

test('cutOf is the median edit count over sessions that edited, floored, at least 1', () => {
    const s = (edited) => ({ edited });
    assert.equal(cutOf([0, 0, 3, 5, 12, 40].map(s)), 8);
    assert.equal(cutOf([0, 0].map(s)), 1);
    assert.equal(cutOf([1].map(s)), 1);
});

test('ratioOf: null under 20 in either range, else after over before with a seeded 95% interval', () => {
    const n = (k, v) => Array.from({ length: k }, () => v);
    assert.equal(ratioOf(n(19, 2), n(20, 1)), null);
    assert.equal(ratioOf(n(20, 2), n(19, 1)), null);
    assert.equal(ratioOf(n(20, 0), n(20, 1)), null, 'a zero before median has no ratio');
    assert.deepEqual(ratioOf(n(20, 2), n(20, 1)), { x: 0.5, lo: 0.5, hi: 0.5 });
    const same = Array.from({ length: 30 }, (_, i) => i + 1);
    const r = ratioOf(same, same);
    assert.equal(r.x, 1);
    assert.ok(r.lo < 1 && r.hi > 1, 'the same sessions in both ranges: the interval spans 1');
    assert.deepEqual(ratioOf(same, same), r, 'a fixed seed: the same input gives the same interval');
});

test('compare: one cut from both ranges, three groups with n, quartiles, and one shared ratio', () => {
    const [a, b] = compare(fixture(), parseRange(A), parseRange(B));
    assert.equal(a.cut, 2, 'median of 2,2,2,2,10,10');
    assert.equal(b.cut, 2);
    assert.deepEqual(a.groups.map((g) => [g.key, g.n]), [['none', 20], ['small', 3], ['large', 2]]);
    assert.deepEqual(b.groups.map((g) => [g.key, g.n]), [['none', 20], ['small', 1], ['large', 0]]);
    assert.equal(a.groups[0].median, 2);
    assert.equal(b.groups[0].median, 1);
    assert.equal(a.groups[2].p75, 30);
    assert.deepEqual(a.groups[0].ratio, { x: 0.5, lo: 0.5, hi: 0.5 });
    assert.equal(b.groups[0].ratio, a.groups[0].ratio, 'one object on both rows');
    assert.equal(a.groups[1].ratio, null, '3 and 1: under 20');
    assert.equal(a.medianUsd, 2, 'the pooled median row is unchanged');
});
```

2. Run it and watch it fail:

```
git add tests/compare-groups.test.js
node --test tests/compare-groups.test.js
```

Expected: every test fails on `quantile is not a function` / `editCountOf is not a function`.

3. Write the implementation in `lib/compare.js`.

In `lib/compare.js`, directly under `const prices = require('./prices.js');`, add:

```js

// lib/replay.js:30's set of tools that change a file; not exported there.
const EDITS = new Set(['Edit', 'Write', 'NotebookEdit', 'MultiEdit']);
// The before-after judgement (2026-11-18) §6: a median's bootstrap under 20
// sessions is not to be trusted, so a group short of 20 in either range is
// listed and not compared.
const MIN_GROUP = 20;
const RESAMPLES = 2000;
// Fixed, so the same transcripts print the same interval.
const SEED = 20261118;
```

In `lib/compare.js`, directly after the closing `}` of `transcripts()`, add:

```js

// How many distinct files a session changed: every path an Edit, Write,
// MultiEdit or NotebookEdit names, in its own transcript and its agents',
// leaving out anything under .fankeel/. Backslashes read as slashes, so one
// file written both ways counts once. It is the output side the judgement
// groups sessions by: request counts rise with the tool itself.
function editCountOf(file) {
    const seen = new Set();
    const dir = usage.sessionDirOf(file);
    const files = [file].concat(dir ? usage.agentFiles(dir) : []);
    for (const f of files) {
        for (const e of usage.entriesOf(f) || []) {
            if (!e || e.type !== 'assistant' || !e.message || !Array.isArray(e.message.content)) continue;
            for (const b of e.message.content) {
                if (!b || b.type !== 'tool_use' || !EDITS.has(b.name)) continue;
                const input = b.input && typeof b.input === 'object' ? b.input : {};
                const p = String(input.file_path || input.notebook_path || '').replace(/\\/g, '/');
                if (!p || /(^|\/)\.fankeel\//.test(p)) continue;
                seen.add(p);
            }
        }
    }
    return seen.size;
}
```

In `lib/compare.js`, replace the `return { ... };` of `sessionOf()` (`:77-86`) with:

```js
    return {
        file,
        start: span.first,
        requests: (own ? own.usage.requests : 0) + (agents ? agents.requests : 0),
        tokens: usage.tokensOf(usage.splitOf(models)),
        usd: prices.costOf(models).usd,
        agentUsd: agents ? prices.costOf(agents.models).usd : 0,
        agents: agents ? agents.agents : 0,
        edited: editCountOf(file),
        models,
    };
```

In `lib/compare.js`, replace the whole `median()` function (`:89-94`) with:

```js
// The q-th quantile, interpolated between the two nearest ranks; at q = 0.5
// it is the middle value, or the mean of the middle two, as median always was.
function quantile(xs, q) {
    if (!xs.length) return 0;
    const s = xs.slice().sort((a, b) => a - b);
    const pos = (s.length - 1) * q;
    const lo = Math.floor(pos);
    const hi = Math.ceil(pos);
    return s[lo] + (s[hi] - s[lo]) * (pos - lo);
}

function median(xs) {
    return quantile(xs, 0.5);
}

// The line between a small edit and a large one: the median edit count over
// the sessions of both ranges that edited anything, floored, at least 1.
// Worked out once and shared, so both ranges are cut by the same rule.
function cutOf(sessions) {
    const edited = sessions.filter((s) => s.edited > 0).map((s) => s.edited);
    return edited.length ? Math.max(1, Math.floor(quantile(edited, 0.5))) : 1;
}

const GROUPS = ['none', 'small', 'large'];

function groupKey(s, cut) {
    if (!s.edited) return 'none';
    return s.edited <= cut ? 'small' : 'large';
}

// mulberry32: a small seeded generator, so a bootstrap is repeatable.
function rng(seed) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6D2B79F5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

// After's median over before's, with a 95% bootstrap interval: resample each
// range with replacement RESAMPLES times, take the 2.5th and 97.5th
// percentiles of the ratios. Null when either range has under MIN_GROUP
// sessions or before's median is zero.
function ratioOf(before, after) {
    if (before.length < MIN_GROUP || after.length < MIN_GROUP) return null;
    const mb = quantile(before, 0.5);
    if (!(mb > 0)) return null;
    const next = rng(SEED);
    const pick = (xs) => {
        const out = new Array(xs.length);
        for (let i = 0; i < xs.length; i++) out[i] = xs[Math.floor(next() * xs.length)];
        return out;
    };
    const draws = [];
    for (let i = 0; i < RESAMPLES; i++) {
        const b = quantile(pick(before), 0.5);
        const a = quantile(pick(after), 0.5);
        if (b > 0) draws.push(a / b);
    }
    return { x: quantile(after, 0.5) / mb, lo: quantile(draws, 0.025), hi: quantile(draws, 0.975) };
}
```

In `lib/compare.js`, replace the whole `summary()` function (`:96-126`) with:

```js
// One range's figures over the sessions that start inside it, and the same
// sessions in three groups by how many files they edited, `cut` deciding
// small from large.
function summary(range, sessions, cut) {
    const inside = sessions.filter((s) => s.start >= range.from && s.start < range.to);
    const usd = inside.reduce((n, s) => n + s.usd, 0);
    const tokens = inside.reduce((n, s) => n + s.tokens, 0);
    const agentUsd = inside.reduce((n, s) => n + s.agentUsd, 0);
    const models = {};
    for (const s of inside) {
        for (const [id, m] of Object.entries(s.models)) models[id] = (models[id] || 0) + prices.costOf({ [id]: m }).usd;
    }
    // 1h cache write 的美元，用 lib/prices.js 的費率；費率表沒有的 model 不算。spend-6 比的就是這個佔比。
    let write1h = 0;
    for (const s of inside) {
        for (const [id, m] of Object.entries(s.models)) {
            const r = prices.rateFor(id);
            if (r) write1h += m.cacheWrite1h * r.cacheWrite1h / 1e6;
        }
    }
    const groups = GROUPS.map((key) => {
        const usds = inside.filter((s) => groupKey(s, cut) === key).map((s) => s.usd);
        return { key, n: usds.length, p25: quantile(usds, 0.25), median: quantile(usds, 0.5), p75: quantile(usds, 0.75), usds, ratio: null };
    });
    return {
        label: range.label,
        sessions: inside.length,
        usd,
        tokens,
        usdPerSession: inside.length ? usd / inside.length : 0,
        medianUsd: median(inside.map((s) => s.usd)),
        tokensPerSession: inside.length ? tokens / inside.length : 0,
        agentShare: usd ? agentUsd / usd : 0,
        write1hShare: usd ? write1h / usd : 0,
        models,
        cut,
        groups,
    };
}
```

In `lib/compare.js`, replace the whole `compare()` function (`:128-131`) with:

```js
function compare(configDir, a, b) {
    const sessions = transcripts(configDir, Math.min(a.from, b.from)).map(sessionOf).filter(Boolean);
    const within = (s, r) => s.start >= r.from && s.start < r.to;
    const cut = cutOf(sessions.filter((s) => within(s, a) || within(s, b)));
    const rows = [summary(a, sessions, cut), summary(b, sessions, cut)];
    for (let i = 0; i < GROUPS.length; i++) {
        const ratio = ratioOf(rows[0].groups[i].usds, rows[1].groups[i].usds);
        rows[0].groups[i].ratio = ratio;
        rows[1].groups[i].ratio = ratio;
    }
    return rows;
}
```

In `lib/compare.js`, replace the `module.exports` line (`:156`) with:

```js
module.exports = { parseRange, sessionOf, compare, format, transcripts, editCountOf, quantile, cutOf, ratioOf };
```

4. Run it and watch it pass, then the neighbours that read `lib/compare.js`:

```
node --test tests/compare-groups.test.js
node --test tests/usage-compare.test.js tests/spendrange.test.js tests/spendrange-models.test.js
```

Expected: all pass; `tests/usage-compare.test.js` still prints `median usd per session $12.00 $12.00`.

5. Commit:

```
git add lib/compare.js tests/compare-groups.test.js
git commit -m "feat: compare groups sessions by files edited, with quartiles and a seeded ratio interval (spend-8)"
```

## Task 2: 表上的分組列、表下那一句、verdict 門檻的說明

**Files:**
- Modify: `lib/compare.js` — `format()` 在現有列之後加每組三列，表下加 `CAVEAT`；加 `groupLabel`、`ratioText`、`CAVEAT`
- Modify: `lib/spend-verdict.js` — subagent 佔比那條理由寫明這道門只管 1h cache write 佔比；檔頭註解同步
- Read: `scripts/usage-compare.js` — `:41-42` 印 `compare.format` 與 `spend.format`，不改
- Read: `tests/spend-verdict.test.js` — `:29`、`:39` 釘住的整行，不改
- Test: `tests/compare-groups.test.js`

**Interfaces:**
- Consumes: `compare(configDir, a, b)` 的兩列帶 `cut: number` 與 `groups: { key, n, p25, median, p75, usds, ratio: { x, lo, hi } | null }[]`；`MIN_GROUP`（Task 1，`lib/compare.js` 模組內）；`fixture()`、`A`、`B`、`request`（Task 1，`tests/compare-groups.test.js`）
- Produces: `format(rows)` 的輸出多三列一組：`<label> sessions`、`<label> median usd (p25-p75)`、`<label> after / before`，`<label>` 是 `no files edited`、`small edit (1-<cut> files)`（cut 為 1 時 `small edit (1 file)`）、`large edit (<cut+1>+ files)`；輸出最後一段是 `CAVEAT`，以 `fankeel's.` 結尾；`spend-verdict.verdict()` 的 subagent 佔比理由以 `— this gate is for the 1h cache write share line only` 接在原句後

**Flows:** none

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; transcription plus tests.

1. Write the failing tests.

In `tests/compare-groups.test.js`, replace the line `const tmp = require('./tmp.js');` with:

```js
const tmp = require('./tmp.js');
const { spawnSync } = require('node:child_process');
const { format } = require('../lib/compare.js');
const { verdict } = require('../lib/spend-verdict.js');
```

In `tests/compare-groups.test.js`, append at the end of the file:

```js

test('format: group rows after the existing ones, the cut in the labels, the sentence last', () => {
    const out = format(compare(fixture(), parseRange(A), parseRange(B)));
    assert.match(out, /^sessions\s+25\s+21$/m);
    assert.match(out, /^no files edited sessions\s+20\s+20$/m);
    assert.match(out, /^no files edited median usd \(p25-p75\)\s+\$2\.00 \(\$2\.00-\$2\.00\)\s+\$1\.00 \(\$1\.00-\$1\.00\)$/m);
    assert.match(out, /^no files edited after \/ before\s+0\.50x \(95% 0\.50x-0\.50x\)$/m);
    assert.match(out, /^small edit \(1-2 files\) after \/ before\s+too few sessions \(1; needs 20 in each\), not compared$/m);
    assert.match(out, /^large edit \(3\+ files\) sessions\s+2\s+0$/m);
    assert.match(out, /^large edit \(3\+ files\) median usd \(p25-p75\)\s+\$30\.00 \(\$30\.00-\$30\.00\)\s+-$/m);
    assert.ok(out.indexOf('total usd') < out.indexOf('no files edited sessions'), 'existing rows keep their place; groups come after');
    assert.match(out, /cannot show that a difference is fankeel's\.$/);
});

test('format: an interval spanning 1 says no clear difference; a zero before median says no ratio', () => {
    const g = (key, ratio) => ({ key, n: 20, p25: 1, median: 1, p75: 1, usds: [], ratio });
    const row = (label, groups) => ({
        label, sessions: 60, usd: 60, tokens: 0, usdPerSession: 1, medianUsd: 1, tokensPerSession: 0,
        agentShare: 0, write1hShare: 0, models: {}, cut: 4, groups,
    });
    const groups = [g('none', { x: 1.1, lo: 0.8, hi: 1.5 }), g('small', null), g('large', { x: 2.21, lo: 1.53, hi: 3.6 })];
    const out = format([row(A, groups), row(B, groups)]);
    assert.match(out, /^no files edited after \/ before\s+1\.10x \(95% 0\.80x-1\.50x\), no clear difference$/m);
    assert.match(out, /^small edit \(1-4 files\) after \/ before\s+before median is \$0\.00, no ratio$/m);
    assert.match(out, /^large edit \(5\+ files\) after \/ before\s+2\.21x \(95% 1\.53x-3\.60x\)$/m);
});

test('the subagent-share gate says it is for the 1h cache write share line only', () => {
    const w = (agentShare) => ({ sessions: 100, usd: 100, agentShare, write1hShare: 0.2 });
    const v = verdict(w(0.59), w(0.73));
    assert.equal(v.measurable, false);
    assert.match(v.reasons.join(';'), /^subagent share 59% vs 73% differs by more than 10 points — this gate is for the 1h cache write share line only/);
});

test('usage-compare prints the grouped rows and the sentence under the table', () => {
    const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'usage-compare.js'),
        '--before', A, '--after', B, '--config-dir', fixture()], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /^no files edited sessions\s+20\s+20$/m);
    assert.match(r.stdout, /cannot show that a difference is fankeel's\.$/m);
});
```

2. Run it and watch the four new tests fail:

```
node --test tests/compare-groups.test.js
```

Expected: the five Task 1 tests pass; the four new ones fail (no group rows, no sentence, the old reason text).

3. Write the implementation.

In `lib/compare.js`, replace the whole `format()` function and its comment (`// The two summaries as aligned columns.` down to the closing `}` before `module.exports`) with:

```js
// What a group is called on the table, the shared cut written into it.
function groupLabel(key, cut) {
    if (key === 'none') return 'no files edited';
    if (key === 'small') return cut === 1 ? 'small edit (1 file)' : 'small edit (1-' + cut + ' files)';
    return 'large edit (' + (cut + 1) + '+ files)';
}

// The after-over-before cell: refused under MIN_GROUP in either range, and
// an interval that spans 1 is said to show no clear difference rather than
// read as cheaper or dearer.
function ratioText(ga, gb) {
    if (ga.n < MIN_GROUP || gb.n < MIN_GROUP) {
        return 'too few sessions (' + Math.min(ga.n, gb.n) + '; needs ' + MIN_GROUP + ' in each), not compared';
    }
    const r = ga.ratio;
    if (!r) return 'before median is $0.00, no ratio';
    const x = (n) => n.toFixed(2) + 'x';
    return x(r.x) + ' (95% ' + x(r.lo) + '-' + x(r.hi) + ')' + (r.lo <= 1 && r.hi >= 1 ? ', no clear difference' : '');
}

// The judgement's sentence for the user (§7), printed under every table.
const CAVEAT = 'This table only says what each group\'s sessions usually cost in these two ranges. '
    + 'The two ranges did different work, on different models and plans, so it cannot show that a difference is fankeel\'s.';

// The two summaries as aligned columns. A model's row is its share of that
// range's dollars; a model lib/prices.js cannot price shows 0%. The existing
// rows keep their labels and order; the grouped rows follow them, three to a
// group: how many sessions, the median with p25-p75, and after over before.
function format(rows) {
    const [a, b] = rows;
    const usd = (n) => '$' + n.toFixed(2);
    const pct = (n) => Math.round(n * 100) + '%';
    const share = (r, id) => pct(r.usd ? (r.models[id] || 0) / r.usd : 0);
    const table = [
        ['', a.label, b.label],
        ['sessions', String(a.sessions), String(b.sessions)],
        ['usd per session', usd(a.usdPerSession), usd(b.usdPerSession)],
        ['median usd per session', usd(a.medianUsd), usd(b.medianUsd)],
        ['tokens per session', String(Math.round(a.tokensPerSession)), String(Math.round(b.tokensPerSession))],
        ['subagent share of usd', pct(a.agentShare), pct(b.agentShare)],
        ['1h cache write share of usd', pct(a.write1hShare), pct(b.write1hShare)],
        ['total usd', usd(a.usd), usd(b.usd)],
    ];
    const ids = [...new Set(Object.keys(a.models).concat(Object.keys(b.models)))].sort();
    for (const id of ids) table.push([id, share(a, id), share(b, id)]);
    const span = (g) => (g.n ? usd(g.median) + ' (' + usd(g.p25) + '-' + usd(g.p75) + ')' : '-');
    for (let i = 0; i < a.groups.length; i++) {
        const ga = a.groups[i];
        const gb = b.groups[i];
        const label = groupLabel(ga.key, a.cut);
        table.push([label + ' sessions', String(ga.n), String(gb.n)]);
        table.push([label + ' median usd (p25-p75)', span(ga), span(gb)]);
        table.push([label + ' after / before', '', ratioText(ga, gb)]);
    }
    const widths = [0, 1, 2].map((i) => Math.max(...table.map((r) => r[i].length)));
    return table.map((r) => r.map((c, i) => c.padEnd(widths[i])).join('  ').trimEnd()).join('\n') + '\n\n' + CAVEAT;
}
```

In `lib/spend-verdict.js`, replace the header comment (`:2-6`) with:

```js
// spend-6: whether two weeks' 1h cache write shares can be compared. A share is
// a ratio over that week's total, so it only means something against another
// when the weeks did a similar amount of the same kind of work. 2026-10-27 and
// 2026-11-03 measured 28% -> 18% -> 15% over 4307 -> 475 -> 89 sessions and
// could attribute none of it. The gates here are for that one line: installing
// fankeel raises the subagent share by itself (59% -> 73% in the 2026-11-18
// before-after judgement §7), so the grouped rows of lib/compare.js's table
// are never held to them.
```

In `lib/spend-verdict.js`, replace the subagent-share `reasons.push(...)` (`:21`) with:

```js
            reasons.push('subagent share ' + Math.round(before.agentShare * 100) + '% vs ' + Math.round(after.agentShare * 100) + '% differs by more than ' + Math.round(MAX_AGENT_SHARE_GAP * 100) + ' points'
                + ' — this gate is for the 1h cache write share line only; installing fankeel raises the subagent share, so the grouped rows do not use it');
```

4. Run it and watch it pass, then the files that pin the old output:

```
node --test tests/compare-groups.test.js
node --test tests/usage-compare.test.js tests/spend-verdict.test.js tests/spendrange.test.js tests/spendrange-models.test.js tests/source.test.js
```

Expected: all pass.

5. Commit:

```
git add lib/compare.js lib/spend-verdict.js tests/compare-groups.test.js
git commit -m "feat: usage-compare prints grouped rows and the caveat; verdict gate scoped to 1h share (spend-8)"
```

## Coverage

| promise | task |
|---|---|
| 判決 §8-1 新增一個回傳「改了幾個不重複檔案」的函式，讀主 transcript 與 `agentFiles(dir)`，工具名稱用 `lib/replay.js:30` 那組，排除 `.fankeel/` 底下 | Task 1 — 放在 `lib/compare.js` 的 `editCountOf`，不在 `lib/usage.js`（不歸本組；見 Risks） |
| 判決 §8-2 `sessionOf` 多回傳一個改檔數欄位 | Task 1 |
| 判決 §8-3 `median` 擴成可取 0.25／0.5／0.75；0.5 在偶數筆時要和現在一樣取中間兩筆的平均 | Task 1 |
| 判決 §8-4 `summary` 多回傳各組的筆數、p25、中位數、p75；現有欄位不動 | Task 1 |
| 判決 §8-5 `compare` 先用兩段合併的資料算切線，再傳給兩個 `summary`；每組兩段都滿 20 筆時算倍率與區間，亂數用固定種子 | Task 1 |
| 判決 §8-6 `format` 在現有列之後加分組列，最後加第 7 節那一句；現有列的標籤與順序不動 | Task 2 |
| 判決 §8-7 `scripts/usage-compare.js:41` 不必改，表格仍由 `format` 印出 | Task 2 — 只讀，CLI 測試驗證輸出 |
| 判決 §8-8 現有釘住的數字不動；另加偶數筆、偏態、某組不滿 20 筆、切線共用的測試 | Task 1、Task 2 — 新測試在 `tests/compare-groups.test.js`（`tests/usage-compare.test.js` 不歸本組，維持原樣） |
| 判決 §6 區間跨過 1 就寫「看不出差別」，不寫變貴或變便宜 | Task 2 |
| 判決 §7 現有的 `--verdict` 的 subagent 佔比門檻不要拿來當這份對照的門檻（spend-8「要一併決定留不留」） | Task 2 — 留著，理由寫明只管 1h cache write 佔比 |
| spend-8 完成條件：usage-compare 輸出分組列與那一句，測試涵蓋偶數筆、偏態與不滿 20 筆 | Task 1、Task 2 |
| spend-8 待決：三組湊不到各 20 筆時是否降成兩組；一般機器上改檔數是否仍優於 request 數 | struck — 判決 pick 是三組、改檔數；降組與改用 request 數是 would-flip 條件，這輪不做 |
