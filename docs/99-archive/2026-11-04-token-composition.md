---
status: current
last_verified: 2026-11-04
---

# Token composition and per-turn cost Implementation Plan

**Goal:** 花費's 總覽 shows the same usage by token count and by USD side by side, the session page's 經過 shows what each turn cost against its context with every compaction marked, the five token-kind colours change site-wide, and (tune r-0076) the session head's dispatch pips become one bar while 總覽's day columns get a per-account tooltip and the accounts a name kept in the machine profile.
**Architecture:** The detail cache (`lib/detail.js`, VERSION 11 → 12) gains a USD figure on every context point and a `compacts` list built from `lib/conversation.js` `spendOf`'s compaction marks, which gain `pre`/`post`. Both new blocks are drawn by the page modules that own their screens — `token-vs-usd` inside `assets/station/days-page.js` from the sessions' `days` rows the header total already reads, `turn-cost` inside `assets/station/session-page.js` from the detail — because `tests/station-modules.test.js` pins index.html's script and stylesheet lists exactly. Account names are one free-text profile key, `station.accounts`, posted with `scope=machine` to the existing `POST /profile`.
**Tech Stack:** Node `>=22.13` (`package.json` `engines`), `node:test`; the station is plain ES5 JavaScript and CSS under `assets/station/`, SVG strings, no framework, no chart library, no dependency.
**Spec:** 2026-11-04-token-composition-design.md

## Global Constraints

- `package.json`: `"engines": { "node": ">=22.13" }`, no `dependencies` block; nothing may be added (CONTRIBUTING.md, Issue first → Maintenance: "no new dependency").
- `lib/` never requires `scripts/` or `hooks/` (CONTRIBUTING.md, Core logic).
- Tests are `node --test`. `npm test` is `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`; `npm run test:fast` adds `--test-skip-pattern=@slow`. An implementer runs only its own test command, `node --test tests/<its file>`, never the full suite; the parent runs `npm run test:fast` before committing a group.
- A new test file has to be staged (`git add`) before `tests/source.test.js` can see it, and every exported name needs an importer (CONTRIBUTING.md, Tests).
- Four-space indentation; `'use strict';` heads every `lib/` and `tests/` file. A station module is an ES5 IIFE over `(w, doc)` (`var`, `function`, no arrow functions) that sets `window.FK_*` and `module.exports`.
- No station page module touches an element or adds a listener at load (`tests/station-modules.test.js` "touch no element and add no listener at load", `tests/station-days-module.test.js` "adds no listener at load"); listeners go on lazily, from `page()` or `FK_DAYS.arm()`.
- `assets/station/index.html`'s `<script>` and `<link rel="stylesheet">` lists are asserted exactly (`tests/station-modules.test.js:58-64`): no new file under `assets/station/`; new code goes into the module and sheet of the screen it draws on.
- `tests/station-module.js:37-60` `stringsLeft`: in `days-page.js` and `session-page.js` every string literal holding CJK — `/[\u3400-\u9fff\uf900-\ufaff\u3000-\u303f\uff00-\uffef]/`, so fullwidth `（）：＝` count — is the Chinese of a `loc('<prefix>.<key>', '…')` opened on the same line; each key has an `EN` entry with no CJK; every `EN` entry is used. Prefixes: `q.` in days-page.js, `spage.` in session-page.js.
- `assets/station/station.css` is copied verbatim beside every page: nothing in it references the plugin directory or fetches anything (station.css:1-4).
- Unit prices are read from `lib/prices.js` (`STATION.prices`, `perMillion`), never typed into a station file (design §1 "由 `prices` 算，不寫死").
- `docs/01-guide/profile.md`'s key table is generated: `node scripts/profile-table.js` (`tests/profile-table.test.js` fails on a stale table).
- `lib/plantasks.js`: `READ_CAP` 1500 lines, `FILE_CAP` 3 `Modify:` files a task.
- The three tests another session is editing — `tests/station-docs-page.test.js`, `tests/station-gate-mark.test.js`, `tests/station-mobile-shell.test.js` — are touched by no task.
- Version and release (`scripts/version.js`) are the parent's, after the plan lands; no task moves the version.

## Risks

- Bumping `VERSION` re-extracts every cached detail on the next write, and `tests/detail-cache.test.js:82-83,100,140`, `tests/agent-type.test.js:57`, `tests/detail-segments.test.js:51` assert `11` — Task 1 — updates the three to `12` in the same change and runs them.
- A session whose transcript is gone keeps its v11 cache, whose points carry no `usd` — Task 5 — `turnCost` returns null when no point has a number `usd`, and the block is not drawn.
- `tests/station-days-tabs.test.js:107-108` matches `</i>04:00 帳號 \$4\.00</span>` and `:116` `<span><i class="sw" …></i>NAME \$`: a pencil or input inside the account span breaks both — Task 4 — puts the rename button after the closing `</span>`, and keeps `<title>…</title></rect><g class="bar">` on every column.
- `tests/station-days-tabs.test.js:121` forbids `估` in a plain 總覽 and `:63` any `class="chart` — Task 4 — no `token-vs-usd` string holds `估`, and its classes are `tvu-*`.
- 總覽's header counts a kept v1 `days` row (`lib/station.js` `keptDays`: `tokens: null, cost: null, usd: <n>`) that has no split by kind — Task 4 — `tokenUsd` carries that USD as `rest`, so `total` still equals the header.
- The 3 s re-read redraws 總覽 under a rename in progress and the page under a hover — Task 4 — keeps `renaming`/`renameVal` and the hovered day across draws and restores them in `arm()`; a `blur` from an input already removed is ignored (`isConnected`).
- `tests/station-session-redesign.test.js:47-68` asserts pip tooltips by dispatch text and `:206` the `.sv-pips` rule — Task 5 — rewrites those two tests and the CSS name list for the bar.

## Task 1: Per-turn USD and compactions in the detail

**Files:**
- Modify: `lib/conversation.js` — `spendOf`'s compaction mark carries `pre` and `post`
- Modify: `lib/detail.js` — `contextPoints` adds `usd`; `compactsOf`; `extract` returns `compacts`; `VERSION` 12
- Read: `lib/usage.js` — `summarise(…, { series: true })` rows `{ id, at, model, billed, context, output, tokens }`, `turnIndex`
- Read: `lib/prices.js` — `costOf(models)`
- Read: `tests/detail-compact.test.js` — the transcript-on-disk fixture this test copies
- Test: `tests/detail-turn-cost.test.js`
- Test: `tests/detail-cache.test.js` — `11` → `12` at :82-83, :100, :140
- Test: `tests/agent-type.test.js` — `11` → `12` at :54 and :57
- Test: `tests/detail-segments.test.js` — `11` → `12` at :51

**Interfaces:**
- Consumes: none
- Produces: `detail.points[].usd` — a number, the request's cost priced at `prices.costOf({ [billed || model]: tokens }).usd`, present when the series row has `tokens`; `detail.compacts` — `[{ n: number|null, t: number|null, pre: number|null, post: number|null, trigger: string|null }]`, main session only, `n` the first request after the boundary (null when none came after), `t` the boundary's epoch ms

**Dispatch:** implementer, opus — two lib functions and a cache version, with a fixture that has to price four requests exactly.

1. Write the failing test.

In `tests/detail-turn-cost.test.js`:

```js
'use strict';
// token-composition design §3 and §4: every point of the context curve carries
// what its request cost, and the detail lists each compaction of the main
// session with the tokens before and after it, so the session page can draw
// 每輪成本. Σ points[].usd is the main session's own USD.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const detail = require('../lib/detail.js');
const conversation = require('../lib/conversation.js');
const usage = require('../lib/usage.js');
const prices = require('../lib/prices.js');
const tmp = require('./tmp.js');

const SID = 'dddddddd-0000-4000-8000-000000001104';
const T = (s) => '2026-11-04T10:00:' + String(s).padStart(2, '0') + '.000Z';
const ask = (s, text) => ({ type: 'user', timestamp: T(s), message: { role: 'user', content: text } });
// A request that read `read` tokens from the cache, wrote `write` to the 1h cache and output `out`.
const said = (rid, s, read, write, out) => ({ type: 'assistant', requestId: rid, timestamp: T(s),
    message: { id: 'msg_' + rid, model: 'claude-opus-5-5', content: [{ type: 'text', text: rid }],
        usage: { input_tokens: 10, output_tokens: out, cache_read_input_tokens: read, cache_creation_input_tokens: write,
            cache_creation: { ephemeral_1h_input_tokens: write, ephemeral_5m_input_tokens: 0 } } } });
const boundary = (s, pre, post) => ({ type: 'system', subtype: 'compact_boundary', timestamp: T(s), content: '', isMeta: false,
    compactMetadata: Object.assign({ trigger: 'auto', preTokens: pre }, post == null ? {} : { postTokens: post }) });
const summary = (s) => ({ type: 'user', timestamp: T(s), isCompactSummary: true, isVisibleInTranscriptOnly: true,
    message: { role: 'user', content: 'This session is being continued from a previous conversation that ran out of context.' } });

const LINES = [
    ask(1, 'start'),
    said('r1', 2, 100000, 20000, 500),
    said('r2', 4, 120000, 5000, 800),
    boundary(5, 125810, 18000),
    summary(6),
    ask(7, 'go on'),
    said('r3', 8, 0, 18000, 300),
    said('r4', 10, 18000, 2000, 400),
];
// The same session, compacted on its last line: no request after the boundary.
const LAST = LINES.slice(0, 3).concat([boundary(5, 125810)]);

function write(lines) {
    const cfg = tmp('fankeel-turn-cost-');
    const dir = path.join(cfg, 'projects', 'F--some-project');
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, SID + '.jsonl');
    fs.writeFileSync(file, lines.map((l) => JSON.stringify(l)).join('\n') + '\n');
    return { cfg, file };
}
const read = (lines) => detail.detailOf(write(lines).cfg, SID, { route: ['build'], stage: 'build' }).detail;
const costOf = (line) => {
    const u = line.message.usage;
    return prices.costOf({ 'claude-opus-5-5': { input: u.input_tokens, output: u.output_tokens, cacheRead: u.cache_read_input_tokens,
        cacheWrite5m: 0, cacheWrite1h: u.cache_creation.ephemeral_1h_input_tokens } }).usd;
};

test('every point carries its own request\'s USD, and they add up to the main session\'s USD', () => {
    const d = read(LINES);
    assert.equal(d.v, 12);
    const want = [LINES[1], LINES[2], LINES[6], LINES[7]].map(costOf);
    assert.equal(d.points.length, 4);
    d.points.forEach((p, i) => assert.ok(Math.abs(p.usd - want[i]) < 1e-12, 'point ' + p.n + ': ' + p.usd + ' vs ' + want[i]));
    const sum = d.points.reduce((n, p) => n + p.usd, 0);
    assert.ok(Math.abs(sum - d.ownUsd) < 0.01, sum + ' vs ownUsd ' + d.ownUsd);
    assert.ok(Math.abs(sum - d.ownUsd) < 1e-9, 'the same requests priced the same way');
});

test('compacts lists the boundary with the request after it and its pre and post tokens', () => {
    const d = read(LINES);
    assert.deepEqual(d.compacts, [{ n: 3, t: Date.parse(T(5)), pre: 125810, post: 18000, trigger: 'auto' }]);
});

test('a compaction on the last line has no request after it, and no post when the metadata has none', () => {
    const d = read(LAST);
    assert.deepEqual(d.compacts, [{ n: null, t: Date.parse(T(5)), pre: 125810, post: null, trigger: 'auto' }]);
});

test('spendOf\'s compaction mark carries pre and post; an expiry mark does not', () => {
    const { file } = write(LINES);
    const sp = conversation.spendOf(usage.entriesOf(file), usage.summarise(file, { series: true }));
    assert.deepEqual(sp.marks.map((m) => [m.kind, m.n, m.pre, m.post]), [['compact', 3, 125810, 18000]]);
});

test('a series row with no tokens gets no usd, so contextPoints keeps its old shape for it', () => {
    assert.deepEqual(detail.contextPoints([{ at: 10, context: 5, model: 'm1' }]).points, [{ n: 1, t: 10, y: 5, model: 'm1' }]);
});
```

2. Run it and watch it fail: `node --test tests/detail-turn-cost.test.js` — `d.v` is 11, points carry no `usd`, `d.compacts` is undefined.

3. In `lib/conversation.js`, in `spendOf`, replace the compaction `marks.push`:

```js
        const m = e.compactMetadata || {};
        marks.push({ kind: 'compact', trigger: typeof m.trigger === 'string' ? m.trigger : null,
            at: typeof e.timestamp === 'string' ? e.timestamp : null, n,
            pre: Number.isFinite(m.preTokens) ? m.preTokens : null, post: Number.isFinite(m.postTokens) ? m.postTokens : null });
```

4. In `lib/detail.js`, beside the other requires at the top, add:

```js
const conversation = require('./conversation.js');
```

5. In `lib/detail.js`, replace `contextPoints` and add `compactsOf` under it:

```js
// The curve's points: request n's context at its own time. A request with no
// timestamp cannot be placed on a time axis, so it is counted instead, and
// points plus that count is the request count. Each point also carries what
// its request cost, priced under the id `models` files it under
// (lib/usage.js `billedAs`), so the points add up to `ownUsd`.
function contextPoints(series) {
    const points = [];
    let noTime = 0;
    (series || []).forEach((r, i) => {
        if (!Number.isFinite(r.at)) { noTime += 1; return; }
        const p = { n: i + 1, t: r.at, y: r.context, model: r.model };
        if (r.tokens) p.usd = prices.costOf({ [r.billed || r.model]: r.tokens }).usd;
        points.push(p);
    });
    return { points, noTime };
}

// Every compaction of the main session (token-composition design §3): `n` is
// the first request after it, null when none came after; `t` its own time.
// A sidechain line is an agent's, not this session's.
function compactsOf(entries, seen) {
    const main = (entries || []).filter((e) => !e || e.isSidechain !== true);
    return conversation.spendOf(main, seen).marks.filter((m) => m.kind === 'compact').map((m) => {
        const t = m.at ? Date.parse(m.at) : NaN;
        return { n: m.n, t: Number.isFinite(t) ? t : null, pre: m.pre, post: m.post, trigger: m.trigger };
    });
}
```

6. In `lib/detail.js`, replace the VERSION comment and line:

```js
// 7 carries the main session's `effort`; 8 adds per-day `estimated`; 9 stops reading a compaction summary as a prompt; 10 files agents' days rows by agent type; 11 adds `segments`, `bins` and a `task` on days rows; 12 adds each point's `usd` and `compacts`.
const VERSION = 12;
```

7. In `lib/detail.js`, in `extract`'s returned object, replace the `points, noTime, …` line:

```js
        points, noTime, compacts: compactsOf(entries, seen), peak: peak ? peak.y : 0, peakN: peak ? peak.n : null,
```

8. In `tests/detail-cache.test.js`, change :82-83 to `[true, 12, true]` and `.v, 12,`, and the `[true, 11]` assertions at :100 and :140 (`got.detail.v`, `read.detail.v`) to `[true, 12]`; in `tests/agent-type.test.js`, the title's `at VERSION 11` → `at VERSION 12` and `assert.equal(got.detail.v, 11)` → `12`; in `tests/detail-segments.test.js`, `assert.equal(d.v, 11)` → `12`.

9. Run `node --test tests/detail-turn-cost.test.js tests/detail-cache.test.js tests/agent-type.test.js tests/detail-segments.test.js tests/detail.test.js tests/detail-compact.test.js tests/conversation-spend.test.js` and watch it pass. `git add tests/detail-turn-cost.test.js`.

## Task 2: The five kind colours, both themes

**Files:**
- Modify: `assets/station/station.css:17-66` — the `--t-*` line of the light `:root`, the system-dark block and the `[data-theme=dark]` block
- Read: `assets/station/station.js` — `KIND_COLOR` maps each kind to its variable (:227) and does not change
- Test: `tests/station-kind-colours.test.js`

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, opus — three CSS lines and their test.

1. Write the failing test.

In `tests/station-kind-colours.test.js`:

```js
'use strict';
// token-composition design §5: the five token-kind colours, re-stepped so the
// five pass the dataviz validator in both themes, at the three places
// station.css sets them — light (:root), dark by the system's preference, and
// dark by the theme switch. station.js's KIND_COLOR names the variables only.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'station.css'), 'utf8');
const LIGHT = { 't-in': '#116bb5', 't-out': '#cf6139', 't-cr': '#118e7d', 't-cw1h': '#66339c', 't-cw': '#b570af' };
const DARK = { 't-in': '#4495ea', 't-out': '#dd6d45', 't-cr': '#1ea381', 't-cw1h': '#6e53c5', 't-cw': '#b576c3' };
// The body of the first rule opening with `head`, up to its first `}`.
function block(head) {
    const at = css.indexOf(head);
    assert.ok(at >= 0, head);
    return css.slice(at + head.length, css.indexOf('}', at));
}
const value = (body, name) => (new RegExp('--' + name + ':(#[0-9a-f]{6})').exec(body) || [])[1];

test('the light theme sets the five new kind colours', () => {
    const body = block(':root{');
    for (const [k, v] of Object.entries(LIGHT)) assert.equal(value(body, k), v, k);
});

test('the system-dark block and the theme-switch dark block both set the five new dark colours', () => {
    for (const head of ['@media(prefers-color-scheme:dark){:root:not([data-theme=light]){', ':root[data-theme=dark]{']) {
        const body = block(head);
        for (const [k, v] of Object.entries(DARK)) assert.equal(value(body, k), v, head + ' ' + k);
    }
});

test('no old kind colour is left in station.css', () => {
    for (const old of ['#246099', '#5e8dbe', '#2f5f92', '#9bbbdd', '#8bbcef', '#5b90c7', '#3b74ad', '#32669a']) assert.ok(!css.includes(old), old);
});
```

2. Run it and watch it fail: `node --test tests/station-kind-colours.test.js`.

3. In `assets/station/station.css`, replace line 17:

```css
  --t-in:#116bb5; --t-cw:#b570af; --t-cw1h:#66339c; --t-cr:#118e7d; --t-out:#cf6139;
```

4. In `assets/station/station.css`, replace line 47 and line 66, each with:

```css
  --t-in:#4495ea; --t-cw:#b576c3; --t-cw1h:#6e53c5; --t-cr:#1ea381; --t-out:#dd6d45;
```

5. Run `node --test tests/station-kind-colours.test.js tests/station-kind-notes.test.js tests/station-kinds.test.js` and watch it pass. `git add tests/station-kind-colours.test.js`.

## Task 3: `station.accounts`, account names in the machine profile

**Files:**
- Modify: `lib/profile.js` — the `station.accounts` key, `parseAccountNames`, its branch in `parseValue`
- Modify: `docs/01-guide/profile.md` — regenerated key table
- Read: `scripts/profile-table.js` — writes the table
- Read: `scripts/station.js` — `POST /profile` checks a key against `profile.KEYS` and writes `scope=machine` to `profile.machineFile`; an empty value calls `profile.unset`
- Read: `lib/quota.js` — `resetKey`'s `'<weekday> HH:MM'`, the account key
- Test: `tests/profile-station-accounts.test.js`

**Interfaces:**
- Consumes: none
- Produces: `station.accounts` — a profile key whose value is the normalized string `'<weekday> HH:MM=<name>;…'` (weekday 0-6, at most 20 pairs, a name 1-24 characters with no `=`, `;` or line break), read back as that string by `profile.read(null, configDir).values['station.accounts']` and shipped to the page as `STATION.profiles.machine.values['station.accounts']`

**Dispatch:** implementer, opus — one profile key with its parser and the generated table.

1. Write the failing test.

In `tests/profile-station-accounts.test.js`:

```js
'use strict';
// lib/profile.js: station.accounts, the names 花費's 總覽 shows for each
// account (docs/90-agent/plans/2026-11-04-token-composition-design.md §7),
// keyed by lib/quota.js resetKey and written by the page with scope=machine.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const profile = require('../lib/profile.js');
const tmp = require('./tmp.js');

test('station.accounts takes <weekday> HH:MM=name pairs and keeps them as one normalized string', () => {
    assert.deepEqual(profile.parseValue('station.accounts', ' 4 12:00 = 工作帳號 ; 5 03:00=個人 '), { value: '4 12:00=工作帳號;5 03:00=個人' });
    assert.deepEqual(profile.parseValue('station.accounts', '4 12:00=a;4 12:00=b'), { value: '4 12:00=b' }, 'the later name for one key wins');
});

test('station.accounts refuses a bad key, an empty or long name and more than twenty pairs', () => {
    const many = Array.from({ length: 21 }, (_, i) => '1 ' + String(i).padStart(2, '0') + ':00=n').join(';');
    for (const raw of ['', 'x=1', '7 12:00=a', '4 1200=a', '4 12:00=', '4 12:00=' + 'a'.repeat(25), '=a', many]) {
        const got = profile.parseValue('station.accounts', raw);
        assert.ok(got.error && got.error.startsWith('station.accounts is up to 20'), JSON.stringify(raw));
    }
});

test('a name written to the machine profile survives a fresh read, as a reload does', () => {
    const cfg = tmp('fankeel-accounts-cfg-');
    const res = profile.write(profile.machineFile(cfg), 'station.accounts', '4 12:00=工作帳號');
    assert.equal(res.ok, true, res.reason);
    const back = profile.read(null, cfg);
    assert.equal(back.values['station.accounts'], '4 12:00=工作帳號');
    assert.equal(back.sources['station.accounts'], 'machine');
    assert.equal(profile.unset(profile.machineFile(cfg), 'station.accounts').ok, true);
    assert.equal(profile.read(null, cfg).values['station.accounts'], undefined, 'cleared, it is unset again');
});

test('station.accounts is free text, off the wizard, unset by default, with a row in the guide', () => {
    const spec = profile.KEYS['station.accounts'];
    assert.ok(spec && spec.free && spec.desc && !spec.desc.includes('\n'));
    assert.equal(spec.builtin, null);
    assert.equal(Object.prototype.hasOwnProperty.call(profile.WIZARD_KEYS, 'station.accounts'), false);
    const page = fs.readFileSync(path.join(__dirname, '..', 'docs', '01-guide', 'profile.md'), 'utf8');
    assert.ok(page.includes('| `station.accounts` |'), 'no row on docs/01-guide/profile.md');
});
```

2. Run it and watch it fail: `node --test tests/profile-station-accounts.test.js`. Check `profile.unset`'s return shape (`lib/profile.js`) before relying on `.ok`; if it differs, assert what it returns.

3. In `lib/profile.js`, in `KEYS`, directly after the `'station.remote'` entry, add:

```js
    // docs/90-agent/plans/2026-11-04-token-composition-design.md §7: the name
    // 花費's 總覽 shows for each account, keyed by lib/quota.js resetKey's
    // '<weekday> HH:MM'. The page writes it with scope=machine and reads only
    // the machine layer; free text, checked by `parseAccountNames`.
    'station.accounts': { values: [], builtin: null, free: '分號分隔的 `<星期> HH:MM=名稱`，如 `4 12:00=工作`', desc: '監控站花費頁每個帳號顯示的名稱，以帳號的 7d 重置時間為鍵；頁面寫在機器層 profile' },
```

4. In `lib/profile.js`, after `parseFacets`, add:

```js
// `station.accounts`: 1 to 20 `<weekday> HH:MM=名稱` pairs, `;`-separated. The
// key is lib/quota.js resetKey's shape; a name is 1 to 24 characters with no
// `=` or line break (a `;` would end it). Kept as the normalized string, so
// `display` prints it and the page splits it the same way; one key named
// twice keeps the later name.
function parseAccountNames(raw) {
    const bad = { error: 'station.accounts is up to 20 <weekday> HH:MM=name pairs, ;-separated, such as 4 12:00=work;5 03:00=home' };
    const items = String(raw).split(';').map((s) => s.trim()).filter(Boolean);
    if (!items.length || items.length > 20) return bad;
    const names = new Map();
    for (const item of items) {
        const i = item.indexOf('=');
        if (i < 1) return bad;
        const key = item.slice(0, i).trim().replace(/\s+/g, ' ');
        const name = item.slice(i + 1).trim();
        if (!/^[0-6] \d\d:\d\d$/.test(key) || !name || [...name].length > 24 || /[=\r\n]/.test(name)) return bad;
        names.set(key, name);
    }
    return { value: [...names].map(([k, v]) => k + '=' + v).join(';') };
}
```

5. In `lib/profile.js`, in `parseValue`, beside `if (key === 'station.remote') return parseFlag(key, raw);`, add:

```js
    if (key === 'station.accounts') return parseAccountNames(raw);
```

6. Run `node scripts/profile-table.js` to regenerate `docs/01-guide/profile.md`.

7. Run `node --test tests/profile-station-accounts.test.js tests/profile.test.js tests/profile-table.test.js` and watch it pass. `git add tests/profile-station-accounts.test.js`.

## Task 4: 花費 總覽 — `token-vs-usd`, the day tooltip and account renaming

**Files:**
- Modify: `assets/station/days-page.js` — `tokenUsd`, the `token-vs-usd` block under 總覽's chart and top 5, its drawing in `arm()`; the per-day tooltip; account names from `station.accounts`, the rename button and its `POST /profile`
- Modify: `assets/station/days-page.css` — `.tvu*`, `.ova*`, `.fk-tip.ovtip`
- Read: `assets/station/spend-kinds.js` — `FK_KINDS.rates(table).opus`, the newest Opus row
- Read: `assets/station/tip.js` — `FK_TIP.attr(label, values)`, one label and at most two values
- Read: `assets/station/station.js` — `FK_KIT` (`KIND_KEYS`, `KIND_LABEL`, `KIND_COLOR`, `comma`), `daysCtx()`, `draw()` calling `FK_DAYS.arm()` after every draw on 花費, `S.nonce`
- Read: `assets/station/chart.js` — `ovBarsSvg`: one `rect.hit` a day, in `bars.days` order, then `<g class="bar">`
- Read: `lib/profile.js` — `station.accounts` (Task 3), `write`, `read`, `machineFile`
- Read: `tests/station-module.js` — `page(names, station, extra)`, `stringsLeft`
- Read: `tests/station-days-tabs.test.js` — the 總覽 markup it matches (:44-63, :97-140)
- Test: `tests/station-token-usd.test.js`

**Interfaces:**
- Consumes: `station.accounts` (Task 3)
- Produces: `token-vs-usd` — `<section class="tvu" data-block="token-vs-usd" data-usd="<total>">` at the end of 總覽's `.ov`; `FK_DAYS.tokenUsd(sessions, days, only) → { rows: [main, agent, all], all, rest, total }`, each row `{ k, name, tokens: {kind: n}, usd: {kind: n}, T, U }`; `FK_DAYS.dayTipHtml(i) → string`; `FK_DAYS.rename(key, name, ctx) → Promise|null`

**Dispatch:** implementer, opus — the block must agree to the cent with the header it sits under, and the rename has to survive the 3 s redraw.

1. Write the failing test.

In `tests/station-token-usd.test.js`:

```js
'use strict';
// token-composition design §1 and §7 (tune r-0076): 花費's 總覽 gets 按 token 數
// vs 按 USD under its chart and top 5, read from the same `days` rows its total
// reads; each day column gets a tooltip of every account's figure; each
// account a name kept in the machine profile (`station.accounts`).
const test = require('node:test');
const assert = require('node:assert/strict');
const { page, stringsLeft } = require('./station-module.js');
const profile = require('../lib/profile.js');
const tmp = require('./tmp.js');

const T = (h, m) => new Date(2026, 9, 30, h, m || 0).getTime();
const NOW = T(12);
const DAY = '2026-10-30';
const KK = ['input', 'output', 'cacheRead', 'cacheWrite1h', 'cacheWrite5m'];
const RATE = { input: 4, output: 20, cacheRead: 0.2, cacheWrite1h: 8, cacheWrite5m: 5 };
// One days row priced at Opus 5.5's rates, as lib/detail.js daysOf writes it.
function day(who, tok, d) {
    const tokens = Object.fromEntries(KK.map((k) => [k, tok[k] || 0]));
    const cost = Object.fromEntries(KK.map((k) => [k, tokens[k] * RATE[k] / 1e6]));
    return { day: d || DAY, stage: 'build', model: 'claude-opus-5-5', who, type: null, tokens, cost, usd: KK.reduce((n, k) => n + cost[k], 0) };
}
const row = (id, account, days) => ({ id, root: 'F:\\ws', project: 'ws', pkey: 'F:\\ws/ws', task: id, state: 'down', account,
    started: new Date(T(9)).toISOString(), updated: new Date(T(10)).toISOString(), days, spans: [], segments: [], bins: [] });
const S1 = row('s1', '4 04:00', [day('main', { input: 1000, output: 5e4, cacheRead: 9e6, cacheWrite1h: 4e5 }), day('agent', { output: 2e4, cacheRead: 2e6, cacheWrite5m: 3e5 })]);
const S2 = row('s2', '4 19:00', [day('main', { output: 1e4, cacheRead: 3e6 }), day('workflow', { output: 5000, cacheWrite5m: 1e5 }), day('main', { cacheRead: 7e6 }, '2026-08-01')]);
// A kept v1 row (lib/station.js keptDays): spend with no split by kind.
const S3 = row('s3', null, [{ day: DAY, stage: null, model: 'claude-opus-5-5', who: 'main', tokens: null, cost: null, usd: 0.75 }]);
const ACCOUNTS = [{ key: '4 04:00', wd: 4, hm: '04:00', span: null, forecast: null, steps7: [], windows: [] },
    { key: '4 19:00', wd: 4, hm: '19:00', span: null, forecast: null, steps7: [], windows: [] }];
function boot(more, extra) {
    const { V, M, win } = page([], Object.assign({ generatedAt: new Date(NOW).toISOString(), sessions: [S1, S2, S3], quota: { accounts: ACCOUNTS } }, more), extra);
    const ctx = V.daysCtx();
    let draws = 0;
    ctx.draw = () => { draws++; };
    return { D: M['days-page.js'], ctx, win, draws: () => draws };
}
const overview = (html) => html.slice(html.indexOf('data-panel="overview"'), html.indexOf('data-panel="quota7"'));
const headTotal = (ov) => Number(ov.match(/<div class="ovnum">\$([\d.]+)/)[1]);
const tvu = (ov) => ov.slice(ov.indexOf('data-block="token-vs-usd"'));

test('合計 USD is the header total for the same range, with and without an account picked', () => {
    const { D, ctx } = boot();
    let ov = overview(D.page({ view: 'days', day: null }, ctx));
    let sec = ov.match(/<section class="tvu" data-block="token-vs-usd" data-usd="([\d.e-]+)"/);
    assert.ok(sec, 'the block is drawn in 總覽');
    assert.ok(ov.indexOf('class="ovtop"') < ov.indexOf('data-block="token-vs-usd"'), 'under the chart and the top 5');
    assert.ok(Math.abs(Number(sec[1]) - headTotal(ov)) < 0.005, sec[1] + ' vs ' + headTotal(ov));
    assert.match(tvu(ov), /沒有成分明細/, 'the kept row has no split, and says so');
    ctx.view.ovacc = '4 19:00';
    ov = overview(D.page({ view: 'days', day: null }, ctx));
    sec = ov.match(/data-block="token-vs-usd" data-usd="([\d.e-]+)"/);
    assert.ok(Math.abs(Number(sec[1]) - 1.4) < 1e-9 && Math.abs(headTotal(ov) - 1.4) < 0.005, sec[1] + ' vs ' + headTotal(ov));
});

test('each row\'s token shares and USD shares sum to 100, and a USD share is cost[k] / Σcost', () => {
    const { D, ctx } = boot();
    D.page({ view: 'days', day: null }, ctx);
    const M = D.tokenUsd([S1, S2, S3], [DAY], null);
    assert.deepEqual(M.rows.map((r) => r.k), ['main', 'agent', 'all']);
    assert.equal(M.rows[1].tokens.cacheWrite5m, 4e5, 'a workflow\'s agents are agents');
    assert.ok(Math.abs(M.rest - 0.75) < 1e-12);
    for (const r of M.rows) {
        const t = KK.reduce((n, k) => n + r.tokens[k] / r.T * 100, 0);
        const u = KK.reduce((n, k) => n + r.usd[k] / r.U * 100, 0);
        assert.ok(Math.abs(t - 100) <= 0.1 && Math.abs(u - 100) <= 0.1, r.k + ': ' + t + ' / ' + u);
    }
    const all = M.all;
    const cost = KK.reduce((n, k) => n + all.usd[k], 0);
    assert.ok(Math.abs(all.usd.output / all.U - all.usd.output / cost) < 1e-12);
    const legend = [...tvu(overview(D.page({ view: 'days', day: null }, ctx))).matchAll(/<b>([\d.<]+)% → ([\d.<]+)%<\/b>/g)];
    assert.equal(legend.length, 5, 'every kind is in the key');
    assert.ok(Math.abs(legend.reduce((n, m) => n + Number(m[2]), 0) - 100) <= 0.3, 'the key\'s USD shares');
});

test('the key names each kind\'s unit price over cache read from the price table, and the headline the largest USD part', () => {
    const { D, ctx } = boot();
    const block = tvu(overview(D.page({ view: 'days', day: null }, ctx)));
    for (const x of ['20×', '100×', '1×', '40×', '25×']) assert.ok(block.includes('<span class="m">' + x + '</span>'), x);
    assert.match(block, /最大的一塊是 cache write：53\.6%/);
});

test('no agent usage says so in its row; a range with no usage is one empty state', () => {
    const solo = boot({ sessions: [row('m', '4 04:00', [day('main', { output: 10, cacheRead: 100 })])] });
    assert.match(tvu(overview(solo.D.page({ view: 'days', day: null }, solo.ctx))), /<p class="tvu-none">沒有子 agent 用量<\/p>/);
    const none = boot({ sessions: [] });
    const block = tvu(overview(none.D.page({ view: 'days', day: null }, none.ctx)));
    assert.match(block, /這段期間沒有用量/);
    assert.doesNotMatch(block, /tvu-row/);
});

test('a day column\'s tooltip lists every account with its figure and share, then the total; an empty day says so', () => {
    const { D, ctx } = boot();
    D.page({ view: 'days', day: null }, ctx);
    const i = ctx.DAYS.indexOf(DAY);
    const html = D.dayTipHtml(i);
    assert.match(html, /04:00 帳號<\/span><em>\$8\.30<\/em><em>79%<\/em>/);
    assert.match(html, /19:00 帳號<\/span><em>\$1\.40<\/em><em>13%<\/em>/);
    assert.match(html, /未知<\/span><em>\$0\.75<\/em>/);
    assert.match(html, /合計<\/span><em>\$10\.45<\/em>/);
    assert.match(D.dayTipHtml(i - 1), /這天沒有花費/);
});

test('a renamed account survives a reload: the name read back from the machine profile labels its split and its 帳號 button', () => {
    const cfg = tmp('fankeel-tvu-names-');
    assert.equal(profile.write(profile.machineFile(cfg), 'station.accounts', '4 04:00=工作帳號').ok, true);
    const { D, ctx } = boot({ serve: true, profiles: { machine: profile.read(null, cfg), projects: {} } });
    const ov = overview(D.page({ view: 'days', day: null }, ctx));
    assert.match(ov.match(/<p class="ovsplit">([\s\S]*?)<\/p>/)[1], /<\/i>工作帳號 \$8\.30<\/span>/);
    assert.match(ov, /data-v="4 04:00" aria-pressed="false">工作帳號<\/button>/);
    assert.match(ov, /data-ren="4 04:00"/);
    assert.match(ov, /data-ren="4 19:00"/);
    assert.doesNotMatch(ov, /data-ren="unknown"/, 'the unknown sessions have no name to give');
    const plain = boot();
    assert.doesNotMatch(overview(plain.D.page({ view: 'days', day: null }, plain.ctx)), /data-ren=/, 'no server, no rename');
});

test('renaming posts station.accounts with scope=machine, shows it at once, and offers 復原', async () => {
    const calls = [];
    const fetch = (url, init) => { calls.push([url, String(init.body)]); return Promise.resolve({ ok: true }); };
    const { D, ctx, draws } = boot({ serve: true, nonce: 'n1' }, { fetch });
    D.page({ view: 'days', day: null }, ctx);
    await D.rename('4 19:00', '個人', ctx);
    assert.equal(calls.length, 1);
    assert.equal(calls[0][0], 'profile');
    const body = new URLSearchParams(calls[0][1]);
    assert.deepEqual([body.get('nonce'), body.get('scope'), body.get('key'), body.get('value')], ['n1', 'machine', 'station.accounts', '4 19:00=個人']);
    assert.equal(ctx.S.profiles.machine.values['station.accounts'], '4 19:00=個人');
    assert.ok(draws() >= 2);
    const ov = overview(D.page({ view: 'days', day: null }, ctx));
    assert.match(ov, /<\/i>個人 \$1\.40<\/span>/);
    assert.match(ov, /<p class="ova-said" role="status">已記住：<b>個人<\/b>[^<]*<button type="button" data-ren-undo>復原<\/button><\/p>/);
});

test('every string has English, and the new classes have rules in days-page.css', () => {
    const { D } = boot();
    assert.deepEqual(stringsLeft('days-page.js', D.EN), []);
    const css = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'assets', 'station', 'days-page.css'), 'utf8');
    for (const name of ['.tvu-row', '.tvu-plot', '.tvu-none', '.tvu-empty', '.ova-ren', '.ova-in', '.ova-said', '.fk-tip.ovtip', 'font-variant-numeric:tabular-nums']) {
        assert.ok(css.includes(name), name);
    }
});
```

2. Run it and watch it fail: `node --test tests/station-token-usd.test.js`.

3. In `assets/station/days-page.js`, in `EN`, after the `'q.unknown'` entry (make that line end in a comma), add:

```js
        'q.renameAcc': 'Rename {name}',
        'q.renameIn': 'Account name ({reset}); Enter saves, Esc cancels, empty goes back to {name}',
        'q.renamed': 'Saved: {name} is the account that resets {reset}; the page uses it from now on.',
        'q.renamedBack': 'Back to the default name {name}.',
        'q.renameFailed': 'The name was not saved; the page still shows the old one.',
        'q.undo': 'Undo',
        'q.tipDay': '{md} ({wd})',
        'q.noSpendDay': 'Nothing spent this day',
        'q.total': 'Total',
        'q.tvuTitle': 'By tokens vs by USD',
        'q.tvuSub': 'one usage, measured two ways · {from} — {to}',
        'q.tvuMain': 'Main session',
        'q.tvuAgent': 'Agents',
        'q.tvuAll': 'Total',
        'q.tvuNoAgent': 'No agent usage',
        'q.tvuEmpty': 'No usage in this range',
        'q.tvuEmptyHint': 'Pick a range a session ran in, with the range control above.',
        'q.tvuLead': 'By cost the largest part is {kind}: {share} ({usd}).',
        'q.tvuLead2': 'Cache read is {crT} of the tokens and only {crU} of the cost; output goes from {outT} to {outU}. The difference is the unit price: an output token costs {x} times a cache-read one.',
        'q.tvuRowAria': '{row}: its kinds by tokens and by USD',
        'q.tvuKeyAria': 'Kinds, the total\'s token share → USD share',
        'q.tvuNote': 'The upper bar counts tokens, the lower one USD, each kind joined by a band; the key is the total\'s token share → USD share. Unit prices are the newest Opus row\'s, cache read 1×.',
        'q.tvuRest': '{usd} more has no split by kind (a session kept from an older cache).',
        'q.tvuTable': 'Figures',
        'q.tvuTableSub': 'each kind\'s tokens and USD',
        'q.tvuKind': 'Kind',
        'q.tvuPrice': 'Unit price',
        'q.tvuByTok': 'by tokens',
        'q.tvuByUsd': 'by USD',
        'q.tvuShare': '{share}, unit price {x}×'
```

4. In `assets/station/days-page.js`, replace `accName` and `accShort` (the account-name helpers above `allSegs`) with:

```js
    // An account is named by its 7d reset (design §0), never by its uuid: the key is
    // lib/quota.js resetKey's '<weekday> HH:MM'. A name the reader gave it
    // (token-composition design §7) is `station.accounts` in the machine profile.
    function accNames(S) {
        var mp = S && S.profiles && S.profiles.machine && S.profiles.machine.values;
        var out = {};
        String((mp && mp['station.accounts']) || '').split(';').forEach(function (p) {
            var i = p.indexOf('=');
            if (i > 0) out[p.slice(0, i).trim()] = p.slice(i + 1).trim();
        });
        return out;
    }
    function customName(key) { var m = accNames(C && C.S); return has(m, key) ? m[key] : ''; }
    function resetName(a) {
        var wd = loc('q.weekdays', '日,一,二,三,四,五,六').split(',');
        return loc('q.accReset', '週{wd} {hm} 重置', { wd: wd[a.wd] || a.wd, hm: a.hm });
    }
    function accName(a) { return customName(a.key) || resetName(a); }
    function defaultShort(key) { return loc('q.accShort', '{hm} 帳號', { hm: String(key).split(' ')[1] || key }); }
    function accShort(key) { return customName(key) || defaultShort(key); }
    function resetOf(key) {
        var a = ((C.S.quota && C.S.quota.accounts) || []).filter(function (x) { return x.key === key; })[0];
        return a ? resetName(a) : key;
    }
```

5. In `assets/station/days-page.js`, directly above `// 總覽 (design §2)`, add the block, the tooltip and the rename:

```js
    function kit() { return (w && w.FK_KIT) || {}; }
    // ---- 按 token 數 vs 按 USD (token-composition design §1) ----
    // Every `days` row of the sessions the header counts, inside the range, as the
    // main session or its agents (a workflow's agents are agents). USD is the row's
    // own `cost`, so the total is the header's `r.usd` sum; a kept row with `usd`
    // and no `cost` (lib/station.js keptDays) cannot be split and is `rest`.
    function tokenUsd(sessions, days, only) {
        var KK = kit().KIND_KEYS, inRange = {}, rest = 0;
        (days || []).forEach(function (d) { inRange[d] = true; });
        var zero = function () { var o = {}; KK.forEach(function (k) { o[k] = 0; }); return o; };
        var part = function (k, name) { return { k: k, name: name, tokens: zero(), usd: zero(), T: 0, U: 0 }; };
        var main = part('main', loc('q.tvuMain', '主 session')), agent = part('agent', loc('q.tvuAgent', '子 agent')), all = part('all', loc('q.tvuAll', '合計'));
        (sessions || []).forEach(function (s) {
            if (only && (s.account || null) !== only) return;
            (s.days || []).forEach(function (r) {
                if (!inRange[r.day]) return;
                if (!r.cost && r.usd) rest += r.usd;
                var to = r.who === 'main' ? main : agent;
                KK.forEach(function (k) {
                    var t = (r.tokens && r.tokens[k]) || 0, u = (r.cost && r.cost[k]) || 0;
                    to.tokens[k] += t; to.usd[k] += u; all.tokens[k] += t; all.usd[k] += u;
                });
            });
        });
        [main, agent, all].forEach(function (p) { KK.forEach(function (k) { p.T += p.tokens[k]; p.U += p.usd[k]; }); });
        return { rows: [main, agent, all], all: all, rest: rest, total: all.U + rest };
    }
    function pctOf(v) { return !(v > 0) ? '0%' : v < 0.0001 ? '<0.01%' : (v * 100).toFixed(v < 0.01 ? 2 : 1) + '%'; }
    // A kind's unit price over cache read's, from the newest Opus row of the price
    // table the data file carries (FK_KINDS.rates); '—' with no table.
    function mult(k) {
        var o = w.FK_KINDS && C.S.prices ? w.FK_KINDS.rates(C.S.prices).opus : null;
        return o && o.cacheRead ? String(Math.round(o[k] / o.cacheRead)) : '—';
    }
    var GROUP = { input: 'input', output: 'output', cacheRead: 'cache read', cacheWrite1h: 'cache write', cacheWrite5m: 'cache write' };
    function tvuLead(all) {
        var g = {}, gt = {};
        kit().KIND_KEYS.forEach(function (k) { g[GROUP[k]] = (g[GROUP[k]] || 0) + all.usd[k]; gt[GROUP[k]] = (gt[GROUP[k]] || 0) + all.tokens[k]; });
        var top = Object.keys(g).sort(function (a, b) { return g[b] - g[a]; })[0];
        var su = function (n) { return pctOf(all.U ? g[n] / all.U : 0); }, st = function (n) { return pctOf(all.T ? gt[n] / all.T : 0); };
        return '<b>' + loc('q.tvuLead', '按錢算，最大的一塊是 {kind}：{share}（{usd}）。', { kind: top, share: su(top), usd: C.H.usd(g[top]) }) + '</b>'
            + loc('q.tvuLead2', 'cache read 佔 token 的 {crT}，只佔錢的 {crU}；output 從 {outT} 變 {outU}。差的是單價倍數：output 一個 token 是 cache read 的 {x} 倍。',
                { crT: st('cache read'), crU: su('cache read'), outT: st('output'), outU: su('output'), x: mult('output') });
    }
    function tvuRowHtml(r) {
        var H = C.H, K = kit();
        var head = '<div class="tvu-row' + (r.k === 'all' ? ' all' : '') + '" data-row="' + r.k + '" data-usd="' + r.U + '"><div class="tvu-name">' + H.esc(r.name) + '</div>';
        if (!r.T) return head + '<p class="tvu-none">' + loc('q.tvuNoAgent', '沒有子 agent 用量') + '</p></div>';
        return head + '<span class="tvu-u t">token</span><span class="tvu-v t">' + K.comma(r.T) + '</span>'
            + '<span class="tvu-u d">USD</span><span class="tvu-v d">' + H.usd(r.U) + '</span>'
            + '<div class="tvu-plot"><svg role="img" aria-label="' + H.esc(loc('q.tvuRowAria', '{row}：按 token 數與按 USD 的成分', { row: r.name })) + '"></svg></div></div>';
    }
    function tvuTableHtml(M) {
        var H = C.H, K = kit(), m = M.rows[0], a = M.rows[1], all = M.all;
        return '<details class="csmore" data-block="tvu-table"><summary>' + loc('q.tvuTable', '數字表') + ' <small>' + loc('q.tvuTableSub', '每種成分的 token 與 USD') + '</small></summary>'
            + '<div class="tbl-wrap"><table class="t"><thead><tr><th>' + loc('q.tvuKind', '成分') + '</th><th class="r">' + loc('q.tvuPrice', '單價') + '</th>'
            + '<th class="r wide">' + H.esc(m.name) + ' token</th><th class="r wide">' + H.esc(m.name) + ' USD</th><th class="r wide">' + H.esc(a.name) + ' token</th><th class="r wide">' + H.esc(a.name) + ' USD</th>'
            + '<th class="r">' + H.esc(all.name) + ' token</th><th class="r">' + H.esc(all.name) + ' USD</th></tr></thead><tbody>'
            + K.KIND_KEYS.map(function (k) {
                return '<tr><td>' + H.esc(K.KIND_LABEL[k]) + '</td><td class="r">' + mult(k) + '×</td>'
                    + '<td class="r wide">' + K.comma(m.tokens[k]) + '</td><td class="r wide">' + H.usd(m.usd[k]) + '</td>'
                    + '<td class="r wide">' + K.comma(a.tokens[k]) + '</td><td class="r wide">' + H.usd(a.usd[k]) + '</td>'
                    + '<td class="r">' + pctOf(all.T ? all.tokens[k] / all.T : 0) + '</td><td class="r">' + pctOf(all.U ? all.usd[k] / all.U : 0) + '</td></tr>';
            }).join('') + '</tbody></table></div></details>';
    }
    var tvuModel = null;
    function tvuHtml(R, rng, only) {
        var H = C.H, K = kit(), M = tokenUsd(R, rng.days, only), all = M.all;
        tvuModel = M;
        var head = '<section class="tvu" data-block="token-vs-usd" data-usd="' + M.total + '"><div class="h2">' + loc('q.tvuTitle', '按 token 數 vs 按 USD')
            + ' <small>' + loc('q.tvuSub', '同一份用量，兩種量法 · {from} — {to}', { from: rng.from.slice(5), to: rng.to.slice(5) }) + '</small></div>';
        var rest = M.rest > 0.005 ? '<p class="xc-note">' + loc('q.tvuRest', '另有 {usd} 沒有成分明細（舊快取留下的 session）。', { usd: H.usd(M.rest) }) + '</p>' : '';
        if (!all.T) {
            return head + '<p class="tvu-empty"><b>' + loc('q.tvuEmpty', '這段期間沒有用量') + '</b>' + loc('q.tvuEmptyHint', '換一段有 session 跑過的區間，上面的「區間」可以選。') + '</p>' + rest + '</section>';
        }
        return head + (all.U ? '<p class="tvu-lead" data-block="tvu-headline">' + tvuLead(all) + '</p>' : '')
            + '<div class="tvu-rows" data-block="tvu-rows">' + M.rows.map(tvuRowHtml).join('') + '</div>'
            + '<ul class="xc-key" data-block="tvu-key" aria-label="' + H.esc(loc('q.tvuKeyAria', '成分，合計的 token 佔比 → USD 佔比')) + '">' + K.KIND_KEYS.map(function (k) {
                return '<li style="--c:var(' + K.KIND_COLOR[k] + ')">' + H.esc(K.KIND_LABEL[k]) + ' <span class="m">' + mult(k) + '×</span> <b>'
                    + pctOf(all.tokens[k] / all.T) + ' → ' + pctOf(all.U ? all.usd[k] / all.U : 0) + '</b></li>';
            }).join('') + '</ul>'
            + '<p class="xc-note">' + loc('q.tvuNote', '上條按 token 數、下條按 USD，同一種成分用色帶連起來；圖例是合計的 token 佔比 → USD 佔比。單價倍數以最新的 Opus 計，cache read 為 1×。') + '</p>'
            + rest + tvuTableHtml(M) + '</section>';
    }
    // A label inside a coloured fill is near-white or near-black by the fill's luminance.
    function onFill(name) {
        var h = w.getComputedStyle ? w.getComputedStyle(doc.documentElement).getPropertyValue(name).trim().replace('#', '') : '';
        if (h.length !== 6) return 'var(--ink)';
        var c = [0, 2, 4].map(function (i) { var v = parseInt(h.substr(i, 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
        return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] > 0.3 ? '#18202c' : '#f3f5f8';
    }
    function tipAttr(label, vals) {
        return w.FK_TIP ? w.FK_TIP.attr(label, vals) : ' tabindex="0" title="' + C.H.esc([label].concat(vals).join(' · ')) + '"';
    }
    // The two bars a row draws once the block is in the page and has a width: tokens
    // above, USD below, each kind's two segments joined by a faint band.
    function drawTvu() {
        var M = tvuModel, K = kit();
        if (!M || !C || !doc || !doc.querySelectorAll) return;
        [].forEach.call(doc.querySelectorAll('[data-block="token-vs-usd"] .tvu-row'), function (rowEl) {
            var r = M.rows.filter(function (x) { return x.k === rowEl.getAttribute('data-row'); })[0], svg = rowEl.querySelector('svg');
            if (!r || !svg || !r.T) return;
            var W = Math.max(svg.getBoundingClientRect().width, 60), BH = 18, Y2 = 44, G = 2, f = function (v) { return v.toFixed(1); };
            var segs = function (part, total) {
                var live = K.KIND_KEYS.filter(function (k) { return total > 0 && part[k] / total * W >= 0.5; });
                var room = W - G * Math.max(live.length - 1, 0), x = 0, out = {};
                live.forEach(function (k) { var wd = part[k] / total * room; out[k] = { x: x, w: wd }; x += wd + G; });
                return out;
            };
            var st = segs(r.tokens, r.T), su = segs(r.usd, r.U), id = 'tvu-' + r.k;
            var out = '<defs><clipPath id="' + id + 'a"><rect x="0" y="0" width="' + f(W) + '" height="' + BH + '" rx="3"/></clipPath>'
                + '<clipPath id="' + id + 'b"><rect x="0" y="' + Y2 + '" width="' + f(W) + '" height="' + BH + '" rx="3"/></clipPath></defs>';
            K.KIND_KEYS.forEach(function (k) {
                var a = st[k], b = su[k];
                if (!a || !b) return;
                out += '<path d="M' + f(a.x) + ' ' + BH + 'L' + f(a.x + a.w) + ' ' + BH + 'L' + f(b.x + b.w) + ' ' + Y2 + 'L' + f(b.x) + ' ' + Y2
                    + 'Z" style="fill:var(' + K.KIND_COLOR[k] + ');opacity:.2"/>';
            });
            var bar = function (s, y, clip, part, total, unit) {
                var g = '<g clip-path="url(#' + clip + ')">';
                K.KIND_KEYS.forEach(function (k) {
                    var p = s[k];
                    if (!p) return;
                    var v = unit === 'usd' ? C.H.usd(part[k]) : K.comma(part[k]) + ' token';
                    var by = unit === 'usd' ? loc('q.tvuByUsd', '按 USD') : loc('q.tvuByTok', '按 token 數');
                    g += '<rect x="' + f(p.x) + '" y="' + y + '" width="' + f(Math.max(p.w, 0.5)) + '" height="' + BH + '" style="fill:var(' + K.KIND_COLOR[k] + ')"'
                        + tipAttr(K.KIND_LABEL[k] + ' · ' + r.name + ' · ' + by, [v, loc('q.tvuShare', '{share}，單價 {x}×', { share: pctOf(part[k] / total), x: mult(k) })]) + '/>';
                });
                g += '</g>';
                K.KIND_KEYS.forEach(function (k) {
                    var p = s[k];
                    if (!p) return;
                    // the kind's short name rides with its share where both fit
                    var share = pctOf(part[k] / total), full = SHORT[k] + ' ' + share;
                    var text = full.length * 7.4 + 14 <= p.w ? full : share.length * 7.4 + 12 <= p.w ? share : '';
                    if (text) g += '<text class="lab" x="' + f(p.x + p.w / 2) + '" y="' + (y + 13) + '" text-anchor="middle" style="fill:' + onFill(K.KIND_COLOR[k]) + '">' + text + '</text>';
                });
                return g;
            };
            out += bar(st, 0, id + 'a', r.tokens, r.T, 'token') + bar(su, Y2, id + 'b', r.usd, r.U, 'usd');
            svg.setAttribute('viewBox', '0 0 ' + f(W) + ' 62');
            svg.innerHTML = out;
        });
    }
    var SHORT = { input: 'input', output: 'output', cacheRead: 'read', cacheWrite1h: 'write 1h', cacheWrite5m: 'write 5m' };

    // ---- a day column's tooltip (tune r-0076): every account's figure that day ----
    var ovBars = null, ovNames = null, tipEl = null, dayAt = null;
    function dayTipHtml(i) {
        var H = C.H, b = ovBars && ovBars.days ? ovBars.days[i] : null;
        if (!b) return '';
        var wd = loc('q.weekdays', '日,一,二,三,四,五,六').split(','), dt = new Date(Number(b.day.slice(0, 4)), Number(b.day.slice(5, 7)) - 1, Number(b.day.slice(8, 10)));
        var rows = (ovBars.keys || []).filter(function (k) { return b.parts[k]; }).map(function (k) {
            return '<div class="ot-r"><i style="background:' + H.colorOf('account', k, ovBars.keys) + '"></i><span class="nm">' + H.esc(ovNames[k] || k) + '</span><em>'
                + H.usd(b.parts[k]) + '</em><em>' + Math.round(b.parts[k] / b.total * 100) + '%</em></div>';
        }).join('');
        return '<b>' + loc('q.tipDay', '{md}（週{wd}）', { md: b.day.slice(5), wd: wd[dt.getDay()] }) + '</b>'
            + (rows ? rows + '<div class="ot-r ot-t"><i></i><span class="nm">' + loc('q.total', '合計') + '</span><em>' + H.usd(b.total) + '</em><em></em></div>'
                : '<div class="ot-0">' + loc('q.noSpendDay', '這天沒有花費') + '</div>');
    }
    function dayTip(hit, cls, i) {
        if (!tipEl || !tipEl.isConnected) {
            tipEl = doc.createElement('div');
            tipEl.className = 'fk-tip ovtip';
            tipEl.setAttribute('role', 'tooltip');
            doc.body.appendChild(tipEl);
        }
        [].forEach.call(doc.querySelectorAll('.ovsvg .hit.on'), function (x) { x.classList.remove('on'); });
        hit.classList.add('on');
        dayAt = { cls: cls, i: i };
        tipEl.innerHTML = dayTipHtml(i);
        tipEl.hidden = false;
        var r = hit.getBoundingClientRect(), tw = tipEl.offsetWidth, cx = r.left + r.width / 2;
        cx = Math.max(tw / 2 + 8, Math.min(doc.documentElement.clientWidth - tw / 2 - 8, cx));
        tipEl.style.left = Math.round(cx + w.scrollX) + 'px';
        tipEl.style.top = Math.round(Math.max(r.top + 8, tipEl.offsetHeight + 16) + w.scrollY) + 'px';
    }
    function dayTipHide() {
        dayAt = null;
        if (tipEl) tipEl.hidden = true;
        [].forEach.call(doc.querySelectorAll('.ovsvg .hit.on'), function (x) { x.classList.remove('on'); });
    }

    // ---- account names (tune r-0076, design §7): saved to the machine profile ----
    // `renaming` is the key whose name is being typed, `renameVal` what is typed:
    // both outlive the 3 s redraw, which draws the input again from them.
    var renaming = null, renameVal = '', said = null;
    // A Lucide (ISC) pencil, the one mobile.js ships as #i-pencil.
    var PENCIL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/><path d="m15 5 4 4"/></svg>';
    function renameBtn(k) {
        if (!C.S.serve || k === 'unknown') return '';
        var label = C.H.esc(loc('q.renameAcc', '重新命名 {name}', { name: accShort(k) }));
        return '<button type="button" class="ova-ren" data-ren="' + C.H.esc(k) + '" aria-label="' + label + '" title="' + label + '">' + PENCIL + '</button>';
    }
    function renameHtml(k, color) {
        var H = C.H;
        return '<span class="ova-edit"><i class="sw" style="background:' + color + '"></i><input class="ova-in" data-ren-in="' + H.esc(k) + '" maxlength="24" value="' + H.esc(renameVal)
            + '" aria-label="' + H.esc(loc('q.renameIn', '帳號名稱（{reset}）；Enter 存，Esc 取消，清空改回 {name}', { reset: resetOf(k), name: defaultShort(k) })) + '"></span>';
    }
    function saidHtml() {
        if (!said) return '';
        var H = C.H;
        var text = said.ok === false ? loc('q.renameFailed', '名稱沒有存成功，頁面仍是舊的名字。')
            : said.name ? loc('q.renamed', '已記住：{name} 是{reset}的帳號，之後都用這個名字。', { name: '<b>' + H.esc(said.name) + '</b>', reset: H.esc(resetOf(said.key)) })
            : loc('q.renamedBack', '已改回預設名稱 {name}。', { name: '<b>' + H.esc(defaultShort(said.key)) + '</b>' });
        var undo = said.ok === false ? '' : '<button type="button" data-ren-undo>' + loc('q.undo', '復原') + '</button>';
        return '<p class="ova-said" role="status">' + text + undo + '</p>';
    }
    // Writes the whole map back as one `station.accounts` value with scope=machine;
    // an empty map clears the key (POST /profile unsets on ''). The page shows the
    // name at once and puts the old value back if the write is refused.
    function saveName(k, raw) {
        var S = C.S, m = accNames(S), before = has(m, k) ? m[k] : '';
        var name = String(raw || '').replace(/[=;\r\n]/g, ' ').trim().slice(0, 24);
        if (name === defaultShort(k)) name = '';
        if (name === before) { C.draw(); return null; }
        if (name) m[k] = name; else delete m[k];
        var value = Object.keys(m).map(function (x) { return x + '=' + m[x]; }).join(';');
        var mv = S.profiles && S.profiles.machine ? (S.profiles.machine.values || (S.profiles.machine.values = {})) : null;
        var prev = mv ? mv['station.accounts'] : undefined;
        if (mv) mv['station.accounts'] = value;
        said = { key: k, name: name, before: before, ok: null };
        C.draw();
        var form = new URLSearchParams();
        form.set('nonce', S.nonce || '');
        form.set('scope', 'machine');
        form.set('key', 'station.accounts');
        form.set('value', value);
        var failed = function () {
            if (mv) { if (prev === undefined) delete mv['station.accounts']; else mv['station.accounts'] = prev; }
            said.ok = false;
            C.draw();
        };
        return fetch('profile', { method: 'POST', body: form }).then(function (res) {
            if (!res || !res.ok) return failed();
            said.ok = true;
            C.draw();
        }, failed);
    }
    function renameEnd(keep) {
        var k = renaming;
        if (k === null) return;
        renaming = null;
        if (keep) saveName(k, renameVal); else C.draw();
        var b = doc.querySelector('[data-ren="' + k + '"]');
        if (b) b.focus();
    }
    // After every draw on 花費 (station.js draw → FK_DAYS.arm): the rename controls,
    // the day columns' tooltip and the token-vs-usd bars, all on this draw's elements.
    var resized = false;
    function ovArm() {
        if (!doc || !doc.querySelector) return;
        var root = doc.querySelector('[data-block="tab-overview"]');
        if (!root) return;
        [].forEach.call(root.querySelectorAll('[data-ren]'), function (b) {
            b.onclick = function () { renaming = b.getAttribute('data-ren'); renameVal = accShort(renaming); C.draw(); };
        });
        var inp = root.querySelector('[data-ren-in]');
        if (inp) {
            inp.focus();
            inp.setSelectionRange(inp.value.length, inp.value.length);
            inp.oninput = function () { renameVal = inp.value; };
            inp.onkeydown = function (e) {
                if (e.key === 'Enter') { e.preventDefault(); renameEnd(true); }
                if (e.key === 'Escape') { e.preventDefault(); renameEnd(false); }
            };
            // a blur from an input the redraw already took away is not the reader leaving it
            inp.onblur = function () { if (inp.isConnected) renameEnd(true); };
        }
        var undo = root.querySelector('[data-ren-undo]');
        if (undo) undo.onclick = function () { if (said) saveName(said.key, said.before); };
        [].forEach.call(root.querySelectorAll('.ovsvg'), function (svg) {
            var cls = svg.classList.contains('qnar') ? 'qnar' : 'qwid';
            var hits = [].slice.call(svg.querySelectorAll('.hit'));
            hits.forEach(function (h, i) {
                // the tooltip says what <title> said, and more; the native one would sit on top of it
                var t = h.querySelector('title');
                if (t) { h.setAttribute('aria-label', t.textContent); t.remove(); }
                h.setAttribute('tabindex', '0');
                h.onmouseenter = function () { dayTip(h, cls, i); };
                h.onfocus = function () { dayTip(h, cls, i); };
                h.onblur = dayTipHide;
                h.onkeydown = function (e) {
                    var n = e.key === 'ArrowRight' ? hits[i + 1] : e.key === 'ArrowLeft' ? hits[i - 1] : null;
                    if (n) { e.preventDefault(); n.focus(); }
                    if (e.key === 'Escape') dayTipHide();
                };
            });
            svg.onmouseleave = dayTipHide;
            if (dayAt && dayAt.cls === cls && hits[dayAt.i]) dayTip(hits[dayAt.i], cls, dayAt.i);
        });
        drawTvu();
        if (!resized && w.addEventListener) {
            resized = true;
            w.addEventListener('resize', function () { if (C && C.route.view === 'days') drawTvu(); });
        }
    }
```

6. In `assets/station/days-page.js`, in `overviewHtml`, replace from `var names = { unknown: … }` through the `split` assignment with:

```js
        var names = { unknown: loc('q.unknownAcc', '未知') };
        keys.forEach(function (k) { if (k !== 'unknown') names[k] = accShort(k); });
        ovBars = bars;
        ovNames = names;
        // The pencil sits after the account's span, so the span still reads
        // `name $amount` to the end, as the split always has.
        var split = keys.filter(function (k) { return sums[k]; })
            .map(function (k) {
                var color = H.colorOf('account', k, keys);
                if (renaming === k) return renameHtml(k, color);
                return '<span><i class="sw" style="background:' + color + '"></i>' + H.esc(names[k]) + ' ' + H.usd(sums[k], true) + mark(k) + '</span>' + renameBtn(k);
            })
            .join('<span class="dot" aria-hidden="true">·</span>');
```

7. In `assets/station/days-page.js`, in `overviewHtml`'s `return`, put the status line after the split and the block after `.ovgrid`: replace `'<p class="ovsplit">' + split + '</p></div>'` with `'<p class="ovsplit">' + split + '</p>' + saidHtml() + '</div>'`, and replace the final `+ '</div></div></div>';` with:

```js
            + '</div></div>' + tvuHtml(R, rng, only) + '</div>';
```

8. In `assets/station/days-page.js`, in `api`, replace `arm: function () { legendArm(); },` and add the three new names after `pick`:

```js
        arm: function () { legendArm(); ovArm(); },
        tokenUsd: tokenUsd,
        dayTipHtml: function (i) { return dayTipHtml(i); },
        rename: function (key, name, ctx) { C = ctx; return saveName(key, name); },
```

9. In `assets/station/days-page.css`, append:

```css
/* 按 token 數 vs 按 USD (token-composition design §1): the same usage measured twice */
.tvu{container-type:inline-size;border-top:1px solid var(--rule);margin-top:18px;padding-top:18px;min-width:0}
.tvu .h2{flex-wrap:wrap;row-gap:2px}
.tvu-lead{margin:8px 0 0;max-width:72ch;font-size:13.5px;line-height:1.55;color:var(--ink2)}
.tvu-lead b{color:var(--ink);font-weight:600}
.tvu-rows{margin-top:16px;display:grid}
.tvu-row{display:grid;grid-template-columns:104px 48px minmax(0,1fr) 128px;grid-template-rows:18px 26px 18px;column-gap:12px;padding:12px 0;border-top:1px solid var(--rule)}
.tvu-row:first-child{border-top:0}
.tvu-row.all{border-top-color:var(--rule2)}
.tvu-name{grid-column:1;grid-row:1/4;align-self:center;font-size:13px;font-weight:600;color:var(--ink)}
.tvu-row.all .tvu-name{font-weight:700}
.tvu-u{grid-column:2;font-size:12px;color:var(--muted);line-height:18px}
.tvu-u.t,.tvu-v.t{grid-row:1}
.tvu-u.d,.tvu-v.d{grid-row:3}
.tvu-v{grid-column:4;text-align:right;font:500 12.5px/18px var(--f-mono);font-variant-numeric:tabular-nums;color:var(--ink);white-space:nowrap}
.tvu-plot{grid-column:3;grid-row:1/4;min-width:0;position:relative}
.tvu-plot svg{display:block;width:100%;height:62px;overflow:visible}
.tvu-plot rect:focus-visible{outline:none;stroke:var(--ink);stroke-width:2}
.tvu-plot .lab{font:600 12px var(--f-mono);font-variant-numeric:tabular-nums;pointer-events:none}
.tvu-none{grid-column:2/5;grid-row:1/4;align-self:center;margin:0;font-size:13px;color:var(--muted)}
.tvu .xc-key{display:flex;flex-wrap:wrap;gap:8px 22px;margin:16px 0 0;padding:0;list-style:none;font-size:12.5px;color:var(--ink2)}
.tvu .xc-key li{display:inline-flex;align-items:center;gap:7px;white-space:nowrap}
.tvu .xc-key li::before{content:"";width:10px;height:10px;border-radius:2px;background:var(--c);flex:none}
.tvu .xc-key .m{color:var(--muted);font:12px var(--f-mono)}
.tvu .xc-key b{font:600 12px var(--f-mono);font-variant-numeric:tabular-nums;color:var(--ink)}
.tvu .xc-note{margin:8px 0 0;font-size:12px;color:var(--muted);max-width:72ch}
.tvu-empty{margin:14px 0 0;padding:18px 0;font-size:13px;color:var(--ink2)}
.tvu-empty b{display:block;color:var(--ink);font-weight:600;margin-bottom:2px}
.tvu table.t td,.tvu table.t th{font-size:12.5px;white-space:nowrap}
.tvu table.t td.r,.tvu table.t th.r{text-align:right;font-family:var(--f-mono);font-variant-numeric:tabular-nums}
.tvu .csmore{margin-top:16px}
@container (max-width:560px){
  .tvu-row{grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto 62px auto;row-gap:6px}
  .tvu-name{grid-column:1/3;grid-row:1}
  .tvu-u{display:none}
  .tvu-plot{grid-column:1/3;grid-row:2}
  .tvu-v{grid-row:3 !important;text-align:left}
  .tvu-v.t{grid-column:1}
  .tvu-v.d{grid-column:2;text-align:right}
  .tvu-none{grid-column:1/3;grid-row:2}
  .tvu .xc-key{flex-direction:column;gap:6px}
  .tvu .wide{display:none}
}
@media (prefers-reduced-motion:reduce){.tvu-plot *{transition:none}}

/* account names and the per-day tooltip (tune r-0076) */
.ova-ren{display:inline-grid;place-items:center;width:28px;height:28px;margin:0 -2px 0 2px;padding:0;border:0;border-radius:var(--r-sm);background:transparent;color:var(--muted);cursor:pointer;vertical-align:middle}
.ova-ren svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.ova-ren:hover{color:var(--ink);background:var(--wash)}
.ova-ren:focus-visible{outline:2px solid var(--keel);outline-offset:1px}
@media (pointer:coarse){.ova-ren{width:44px;height:44px;margin:0 -8px}}
.ova-edit{display:inline-flex;align-items:center;gap:6px}
.ova-in{width:14ch;height:28px;padding:0 8px;border:0;border-radius:var(--r-sm);box-shadow:inset 0 0 0 1px var(--rule2);background:var(--ground);font:13px var(--f-ui);color:var(--ink)}
.ova-in:focus{outline:2px solid var(--keel);outline-offset:0}
.ova-said{margin:6px 0 0;min-height:18px;font-size:12px;color:var(--muted)}
.ova-said b{color:var(--ink2);font-weight:600}
.ova-said button{margin-left:6px;padding:0;border:0;background:none;font:inherit;color:var(--ink2);text-decoration:underline;cursor:pointer}
.ova-said button:focus-visible{outline:2px solid var(--keel);outline-offset:2px;border-radius:2px}
.ovsvg .hit{cursor:crosshair}
.ovsvg .hit.on{fill:var(--wash)}
.ovsvg .hit:focus{outline:none}
.ovsvg .hit:focus-visible{fill:var(--wash);stroke:var(--keel);stroke-width:2}
.fk-tip.ovtip{max-width:320px;padding:8px 12px 9px}
.fk-tip.ovtip .ot-r{display:grid;grid-template-columns:10px minmax(0,1fr) auto 40px;column-gap:8px;align-items:center;margin-top:3px}
.fk-tip.ovtip .ot-r i{width:10px;height:10px;border-radius:2px}
.fk-tip.ovtip .ot-r em{font:12px var(--f-mono);font-style:normal;font-variant-numeric:tabular-nums;text-align:right;white-space:nowrap}
.fk-tip.ovtip .ot-r em+em{opacity:.75}
.fk-tip.ovtip .ot-r .nm{font:12px var(--f-ui);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fk-tip.ovtip .ot-t{margin-top:6px;padding-top:5px;border-top:1px solid color-mix(in srgb,var(--panel) 25%,transparent);font-weight:700}
.fk-tip.ovtip .ot-0{margin-top:3px;opacity:.75}
```

10. Run `node --test tests/station-token-usd.test.js tests/station-days-tabs.test.js tests/station-days-module.test.js tests/station-days-scroll.test.js tests/station-spend-page.test.js tests/station-quota-chart.test.js` and watch it pass. `git add tests/station-token-usd.test.js`. If `tvuLead`'s `53.6%` or a tooltip figure differs, recompute from the fixture rather than loosening the assertion: cache write is 3.2 + 1.5 + 0.5 = $5.20 of $9.704.

## Task 5: Session page — `turn-cost` under 經過, and the dispatch bar in the head

**Files:**
- Modify: `assets/station/session-page.js` — `turnCost`, the `turn-cost` card under 經過 drawn after insert, `dispBar` replacing `pips`
- Modify: `assets/station/session-page.css` — `.sv-disp`, the head wrapping and its phone stack, `.tc*`
- Read: `assets/station/tip.js` — `FK_TIP.attr(label, values)`
- Read: `assets/station/station.js` — `FK_KIT` (`icon`, `comma`, `family`, `sessionHash`); `DETAIL[s.id]` handed to `FK_SESSION.page`
- Read: `assets/station/detail-html.js` — `ctxSection`'s 240-point rule this curve repeats
- Read: `tests/station-module.js` — `page`, `stringsLeft`
- Test: `tests/station-turn-cost.test.js`
- Test: `tests/station-session-redesign.test.js` — the head test, the pip tooltip test and the CSS name list move to the bar

**Interfaces:**
- Consumes: `detail.points[].usd`, `detail.compacts` (Task 1)
- Produces: `turn-cost` — `<section class="dcard tc" data-block="turn-cost">` after `.ss-grid` on 經過; `FK_SESSION.turnCost(x) → { T: [{ n, t, ctx, usd, med }], C: [{ j, t, at, pre, post, trigger, idx, b, a, drop, last }], top, rebuild, gaps } | null`; `FK_SESSION.downsample(pts, max, key)`

**Dispatch:** implementer, opus — two panels on one time axis with compaction marks, a drop statistic and a hover that survives the 3 s redraw.

1. Write the failing test.

In `tests/station-turn-cost.test.js`:

```js
'use strict';
// token-composition design §2 and §6 (tune r-0076): 經過 gets 每輪成本 — context
// and each turn's USD on one time axis, a mark at every compaction — and the
// head's dispatch pips become one bar split by model.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { page, stringsLeft } = require('./station-module.js');

const MIN = 60e3;
const T0 = Date.parse('2026-11-04T10:00:00.000Z');
const SID = 'eeeeeeee-1111-4111-8111-111111111104';
const session = () => ({ id: SID, root: 'F:\\ws', project: 'fankeel', pkey: 'F:\\ws/fankeel', task: 'Turn cost', state: 'down', stage: 'build',
    route: ['build'], started: new Date(T0).toISOString(), usd: 4, agentUsd: 3, hasDetail: true,
    stages: [{ stage: 'build', from: T0, to: T0 + 40 * MIN, burn: null, usd: 7, waited: null }] });
// Thirty turns a minute apart: $0.50 each to turn 20, a compaction before turn
// 21, which rebuilds the cache at $2, then $0.20 each.
const POINTS = Array.from({ length: 30 }, (_, i) => ({ n: i + 1, t: T0 + i * MIN, y: i < 20 ? 100000 + i * 10000 : 30000 + (i - 20) * 2000,
    model: 'claude-opus-5-5', usd: i < 20 ? 0.5 : i === 20 ? 2 : 0.2 }));
const COMPACT = { n: 21, t: T0 + 19.5 * MIN, pre: 290000, post: 28000, trigger: 'auto' };
const ROWS = [{ id: 'a1', model: 'claude-sonnet-5-5', usd: 1 }, { id: 'a2', model: 'claude-opus-5-5', usd: 1 }, { id: 'a3', model: 'claude-sonnet-5-5', usd: 1 }];
const detail = (more) => Object.assign({ rows: ROWS, dispatches: [], events: [], tasks: [], points: POINTS, compacts: [COMPACT] }, more);
function boot() {
    const p = page(['session-page.js'], { sessions: [session()] });
    p.win.FK_TIP = { attr(label, vals) { return ' data-t="' + label + '|' + vals.join('|') + '"'; } };
    return p.M['session-page.js'];
}
const block = (html, name) => {
    const i = html.indexOf('data-block="' + name + '"');
    return i < 0 ? null : html.slice(i, html.indexOf('</section>', i));
};

test('a compaction splits the turns: 10 before against turns 2-11 after, the rebuild turn left out', () => {
    const M = boot().turnCost(detail());
    assert.equal(M.T.length, 30);
    assert.equal(M.C.length, 1);
    const c = M.C[0];
    assert.deepEqual([c.idx, c.pre, c.post, c.last, c.b, c.a], [20, 290000, 28000, false, 0.5, 0.2]);
    assert.ok(Math.abs(c.drop - 0.6) < 1e-12);
    assert.equal(M.top.n, 21);
    assert.equal(M.rebuild, true);
});

test('經過 draws 每輪成本 under the run card, with its tally and the method in the table summary', () => {
    const html = boot().page(session(), detail(), { tab: 'timeline', names: {} });
    assert.ok(html.indexOf('data-block="session-run"') < html.indexOf('data-block="turn-cost"'));
    const tc = block(html, 'turn-cost');
    assert.match(tc, /<p class="tally" data-block="turn-cost-tally">壓縮 <b>1<\/b> 次/);
    assert.match(tc, /壓縮後單輪成本平均降 <b>60%<\/b>/);
    assert.match(tc, /最貴一輪 <b>\$2\.00<\/b>（回合 21，壓縮後重建 cache）/);
    assert.match(tc, /30 輪/);
    assert.match(tc, /降幅＝壓縮前 10 輪與壓縮後第 2–11 輪的單輪成本中位數相比/);
    assert.match(tc, /<td class="r">290k→28k<\/td>/);
    assert.match(tc, /<svg role="img"/);
});

test('a compaction on the last line is marked at the last turn and has nothing to compare', () => {
    const M = boot().turnCost(detail({ compacts: [{ n: null, t: T0 + 45 * MIN, pre: 300000, post: null, trigger: 'manual' }] }));
    assert.equal(M.C[0].last, true);
    assert.equal(M.C[0].t, POINTS[29].t);
    const tc = block(boot().page(session(), detail({ compacts: [{ n: null, t: T0 + 45 * MIN, pre: 300000, post: null, trigger: 'manual' }] }), { tab: 'timeline' }), 'turn-cost');
    assert.match(tc, /（最後一次之後沒有回合）/);
    assert.doesNotMatch(tc, /平均降/);
});

test('no compaction says so; one turn is drawn; a cache with no per-turn USD draws nothing', () => {
    const S = boot();
    assert.match(block(S.page(session(), detail({ compacts: [] }), { tab: 'timeline' }), 'turn-cost'), /<b>沒有壓縮<\/b>/);
    assert.match(block(S.page(session(), detail({ compacts: [], points: [POINTS[0]] }), { tab: 'timeline' }), 'turn-cost'), /只有一輪/);
    const old = POINTS.map(({ usd, ...p }) => p);
    assert.equal(block(S.page(session(), detail({ points: old }), { tab: 'timeline' }), 'turn-cost'), null);
    assert.equal(S.turnCost(null), null);
});

test('a stretch over 30 minutes with no turn is a break, and over 240 points the curve keeps its peaks', () => {
    const S = boot();
    const gap = POINTS.slice(0, 2).concat([Object.assign({}, POINTS[2], { t: POINTS[1].t + 31 * MIN })]);
    assert.equal(S.turnCost(detail({ points: gap, compacts: [] })).gaps, 1);
    const many = Array.from({ length: 1000 }, (_, i) => ({ t: i, usd: i === 637 ? 9 : 0.1 }));
    const ds = S.downsample(many, 240, 'usd');
    assert.equal(ds.length, 240);
    assert.ok(ds.some((p) => p.usd === 9));
});

test('the head\'s dispatch is one bar split by model, its count in the label, each segment a tooltip', () => {
    const head = block(boot().page(session(), detail(), { tab: 'timeline', names: {} }), 'session-head');
    assert.match(head, /<span class="sv-bar sv-disp">/);
    assert.match(head, /style="flex:1;background:var\(--dx-opus\)" data-t="opus\|1 個 agent\|佔 33%"/);
    assert.match(head, /style="flex:2;background:var\(--dx-sonnet\)" data-t="sonnet\|2 個 agent\|佔 67%"/);
    assert.match(head, /派工 <b class="sv-n">3<\/b><\/a>/);
    assert.doesNotMatch(head, /sv-pips/);
    assert.match(block(boot().page(session(), detail({ rows: [] }), { tab: 'timeline' }), 'session-head'), /<span class="sv-bar sv-disp none"><\/span>/);
});

test('every string has English, and the new classes have rules in session-page.css', () => {
    assert.deepEqual(stringsLeft('session-page.js', boot().EN), []);
    const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'session-page.css'), 'utf8');
    for (const name of ['.sv-disp', '.sv-n', '.tc-chart', '.tc-lead', '.tc .tally', '@media (max-width:720px){.sh-viz']) assert.ok(css.includes(name), name);
    assert.doesNotMatch(css, /\.sv-pips/);
});
```

2. Run it and watch it fail: `node --test tests/station-turn-cost.test.js`.

3. In `assets/station/session-page.js`, in `EN`, delete the `'spage.noAgent'` entry (its only user, `pips`, goes in step 4) and add before the closing `};`:

```js
        'spage.tc': 'Cost per turn',
        'spage.tcUsd': 'USD per turn',
        'spage.tcMed': 'median of 15 turns',
        'spage.tcMark': 'compaction: tokens before → after',
        'spage.tcAria': 'Context and USD per turn on one time axis',
        'spage.tcLead': 'The longer the context, the more each turn costs; it drops the moment a compaction lands.',
        'spage.tcLeadAB': 'Median turn before a compaction {b}, after it {a}.',
        'spage.tcOne': 'One turn: context {ctx}, this turn {usd}. Too few turns to show how cost follows context.',
        'spage.tcNoAfter': 'No turn came after the compaction to compare.',
        'spage.tcNone': 'This session never compacted.',
        'spage.tcGrow': 'Context grew from {a} to {b}; the median turn went from {f} over the first 10 turns to {l} over the last 10.',
        'spage.tcN': '{n} compactions',
        'spage.tcLastOnly': ' (no turn after the last one)',
        'spage.tcNoCompact': 'No compaction',
        'spage.tcDrop': 'Turn cost after a compaction down {p} on average',
        'spage.tcTop': 'Costliest turn {usd} (turn {n})',
        'spage.tcTopRebuild': 'Costliest turn {usd} (turn {n}, rebuilding the cache after a compaction)',
        'spage.tcThis': 'This turn {usd}',
        'spage.tcTurns': '{n} turns',
        'spage.tcDown': ', over 240 points, downsampled keeping the peaks',
        'spage.tcGaps': '; {n} stretches over 30 minutes with no turn, where the line breaks',
        'spage.tcTable': 'Each compaction',
        'spage.tcHow': 'Drop = the median turn cost of the 10 turns before against turns 2-11 after; the first turn after rebuilds the cache and is left out',
        'spage.tcWhen': 'Time',
        'spage.tcBefore': '10 before',
        'spage.tcAfter': '10 after',
        'spage.tcDropCol': 'Drop',
        'spage.tcTrigger': 'Trigger',
        'spage.tcManual': 'manual',
        'spage.tcAuto': 'auto',
        'spage.tcMarkTip': 'Compaction {j} · {at}',
        'spage.tcMarkLast': 'Compaction {j} · last line · {at}',
        'spage.tcNoTurnAfter': 'no turn after it',
        'spage.tcCmp': 'Turn {b} → {a}, down {p}',
        'spage.tcNoCmp': 'No turn after it to compare',
        'spage.tcOver': 'Turn {n} is off the scale',
        'spage.tcTurnAt': 'Turn {n} · {at}',
        'spage.tcThisTurn': 'This turn {usd}, median of 15 {med}',
        'spage.tcHit': 'Pointer or left/right keys walk the turns',
        'spage.tcSpan': '{span} in all',
```

4. In `assets/station/session-page.js`, replace `pips` (its comment and function) with:

```js
    // Every agent the session brought back, one segment a model family sized by
    // how many (tune r-0076: 67 pips in one row ran past the card); each agent is
    // still one click away on 派工.
    var FAMS = ['fable', 'opus', 'sonnet', 'haiku', 'other'];
    function dispBar(x) {
        var n = {}, total = 0;
        ((x && x.rows) || []).forEach(function (r) { var f = fam(r.model); n[f] = (n[f] || 0) + 1; total++; });
        if (!total) return { n: 0, html: '<span class="sv-bar sv-disp none"></span>' };
        return { n: total, html: '<span class="sv-bar sv-disp">' + FAMS.filter(function (f) { return n[f]; }).map(function (f) {
            return '<i class="d-' + f + '" style="flex:' + n[f] + ';background:var(--dx-' + f + ')"'
                + tip(f, [loc('spage.nAgents', '{n} 個 agent', { n: n[f] }), loc('spage.share', '佔 {p}', { p: pct(n[f], total) })]) + '></i>';
        }).join('') + '</span>' };
    }
```

5. In `assets/station/session-page.js`, in `head`, replace the `session-head-dispatch` line with:

```js
            + (function (d) {
                return '<div class="sv" data-block="session-head-dispatch"><a class="sv-l" href="' + k.sessionHash(s.id, 'dispatch') + '">' + loc('spage.disp', '派工')
                    + (d.n ? ' <b class="sv-n">' + d.n + '</b>' : '') + '</a>' + d.html + '</div>';
            }(dispBar(x)))
```

6. In `assets/station/session-page.js`, directly above `// ---- what landed ----`, add:

```js
    // ---- 每輪成本 (token-composition design §2) ----
    // Each request's context and USD (lib/detail.js points[].usd) on one time axis,
    // a mark at every compaction (compacts[]). The drop is the median turn of the 10
    // before against turns 2-11 after: the first turn after rebuilds the cache.
    var GAP_MS = 30 * 60e3;
    function median(a) {
        if (!a.length) return NaN;
        var s = a.slice().sort(function (x, y) { return x - y; }), m = s.length >> 1;
        return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
    }
    function niceTop(v) {
        if (!(v > 0)) return 1;
        var p = Math.pow(10, Math.floor(Math.log10(v))), f = v / p;
        return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
    }
    // Buckets of the series, each keeping its highest point, as the context curve
    // does past 240 points (assets/station/detail-html.js ctxSection).
    function downsample(pts, max, key) {
        if (pts.length <= max) return pts;
        var out = [], size = pts.length / max;
        for (var b = 0; b < max; b++) {
            var lo = Math.floor(b * size), hi = Math.min(Math.floor((b + 1) * size), pts.length), best = pts[lo];
            for (var i = lo + 1; i < hi; i++) if (pts[i][key] > best[key]) best = pts[i];
            out.push(best);
        }
        return out;
    }
    function money(v) { return '$' + (v >= 0.1 ? v.toFixed(2) : v.toFixed(3)); }
    function tok(v) { return v >= 1e6 ? (v / 1e6).toFixed(v >= 1e7 ? 0 : 1) + 'M' : v >= 1e3 ? Math.round(v / 1e3) + 'k' : String(Math.round(v)); }
    function md(ms) { var d = new Date(ms); return String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
    function usdOf(p) { return p.usd; }
    function turnCost(x) {
        var T = ((x && x.points) || []).filter(function (p) { return num(p.t) && num(p.usd); })
            .map(function (p) { return { n: p.n, t: p.t, ctx: p.y, usd: p.usd }; });
        if (!T.length) return null;
        T.forEach(function (p, i) { p.med = median(T.slice(Math.max(0, i - 7), Math.min(T.length, i + 8)).map(usdOf)); });
        var C = ((x && x.compacts) || []).map(function (c, j) {
            var i = 0;
            if (num(c.n)) { while (i < T.length && T[i].n < c.n) i++; } else i = T.length;
            var last = i >= T.length;
            var b = median(T.slice(Math.max(0, i - 10), i).map(usdOf)), after = T.slice(i + 1, i + 11).map(usdOf);
            var a = after.length >= 3 ? median(after) : NaN;
            return { j: j + 1, t: last ? T[T.length - 1].t : num(c.t) ? c.t : T[i].t, at: num(c.t) ? c.t : null,
                pre: num(c.pre) ? c.pre : null, post: num(c.post) ? c.post : last ? null : T[i].ctx, trigger: c.trigger || null,
                idx: i, b: b, a: a, drop: num(a) && b > 0 ? 1 - a / b : NaN, last: last };
        });
        var gaps = 0;
        for (var g = 1; g < T.length; g++) if (T[g].t - T[g - 1].t > GAP_MS) gaps++;
        var top = T.reduce(function (m, p) { return p.usd > m.usd ? p : m; }, T[0]);
        return { T: T, C: C, top: top, rebuild: C.some(function (c) { return !c.last && T[c.idx] === top; }), gaps: gaps };
    }
    function tcLead(M) {
        var T = M.T, ok = M.C.filter(function (c) { return num(c.drop); });
        if (T.length === 1) return loc('spage.tcOne', '只有一輪：context {ctx}，這一輪 {usd}。輪數不夠，看不出每輪成本怎麼隨 context 走。', { ctx: tok(T[0].ctx), usd: money(T[0].usd) });
        if (!ok.length) {
            return (M.C.length ? loc('spage.tcNoAfter', '壓縮之後沒有回合可比。') : loc('spage.tcNone', '這個 session 沒有壓縮。'))
                + loc('spage.tcGrow', 'context 從 {a} 長到 {b}，單輪成本中位數從頭 10 輪的 {f} 到末 10 輪的 {l}。', { a: tok(T[0].ctx),
                    b: tok(Math.max.apply(null, T.map(function (p) { return p.ctx; }))),
                    f: '<b>' + money(median(T.slice(0, 10).map(usdOf))) + '</b>', l: '<b>' + money(median(T.slice(-10).map(usdOf))) + '</b>' });
        }
        return '<b>' + loc('spage.tcLead', 'context 越長，每一輪越貴；壓縮那一刻單輪成本掉下來。') + '</b>'
            + loc('spage.tcLeadAB', '壓縮前 10 輪的單輪中位數 {b}，壓縮後 {a}。', { b: money(median(ok.map(function (c) { return c.b; }))), a: money(median(ok.map(function (c) { return c.a; }))) });
    }
    function tcTally(M) {
        var ok = M.C.filter(function (c) { return num(c.drop); }), s = '<span class="sep">·</span>';
        var avg = ok.length ? ok.reduce(function (n, c) { return n + c.drop; }, 0) / ok.length : NaN;
        var lastOnly = M.C.length && M.C[M.C.length - 1].last, top = '<b>' + money(M.top.usd) + '</b>';
        return (M.C.length ? loc('spage.tcN', '壓縮 {n} 次', { n: '<b>' + M.C.length + '</b>' }) + (lastOnly ? loc('spage.tcLastOnly', '（最後一次之後沒有回合）') : '')
                : '<b>' + loc('spage.tcNoCompact', '沒有壓縮') + '</b>')
            + (ok.length ? s + loc('spage.tcDrop', '壓縮後單輪成本平均降 {p}', { p: '<b>' + Math.round(avg * 100) + '%</b>' }) : '')
            + s + (M.T.length === 1 ? loc('spage.tcThis', '這一輪 {usd}', { usd: top })
                : M.rebuild ? loc('spage.tcTopRebuild', '最貴一輪 {usd}（回合 {n}，壓縮後重建 cache）', { usd: top, n: M.top.n })
                : loc('spage.tcTop', '最貴一輪 {usd}（回合 {n}）', { usd: top, n: M.top.n }))
            + s + loc('spage.tcTurns', '{n} 輪', { n: M.T.length }) + (M.T.length > 240 ? loc('spage.tcDown', '，超過 240 點，降取樣並保留峰值') : '')
            + (M.gaps ? loc('spage.tcGaps', '；{n} 段超過 30 分鐘沒有回合，線在那裡斷開', { n: M.gaps }) : '');
    }
    function tcTable(M) {
        if (!M.C.length) return '';
        return '<details class="csmore" data-block="turn-cost-table"><summary>' + loc('spage.tcTable', '每次壓縮') + ' <small>'
            + loc('spage.tcHow', '降幅＝壓縮前 10 輪與壓縮後第 2–11 輪的單輪成本中位數相比；壓縮後第一輪要重建 cache，不算') + '</small></summary>'
            + '<div class="tbl-wrap"><table class="t"><thead><tr><th>#</th><th class="wide">' + loc('spage.tcWhen', '時間') + '</th><th class="r">context</th><th class="r">'
            + loc('spage.tcBefore', '前 10 輪') + '</th><th class="r">' + loc('spage.tcAfter', '後 10 輪') + '</th><th class="r">' + loc('spage.tcDropCol', '降幅') + '</th><th class="wide">'
            + loc('spage.tcTrigger', '觸發') + '</th></tr></thead><tbody>'
            + M.C.map(function (c) {
                var at = c.at === null ? c.t : c.at;
                return '<tr><td>' + c.j + '</td><td class="wide">' + md(at) + ' ' + hm(at) + '</td><td class="r">' + (c.pre === null ? '—' : tok(c.pre)) + '→' + (c.post === null ? '—' : tok(c.post)) + '</td>'
                    + '<td class="r">' + (num(c.b) ? money(c.b) : '—') + '</td><td class="r">' + (num(c.a) ? money(c.a) : '—') + '</td><td class="r">' + (num(c.drop) ? Math.round(c.drop * 100) + '%' : '—') + '</td>'
                    + '<td class="wide">' + (c.trigger === 'manual' ? loc('spage.tcManual', '手動') : loc('spage.tcAuto', '自動')) + '</td></tr>';
            }).join('') + '</tbody></table></div></details>';
    }
    // The latest model, the turn under the pointer, whether the pointer is in, and
    // the one tooltip box: a redraw draws the chart again from TC and puts the
    // hover back where the pointer still is.
    var TC = null, tcCur = -1, tcHot = false, tcBox = null;
    function turnCard(x) {
        var M = turnCost(x), k = kit();
        TC = M;
        if (!M) return '';
        return '<section class="dcard tc" data-block="turn-cost"><div class="dcard-h">' + k.icon('days') + '<b>' + loc('spage.tc', '每輪成本') + '</b>'
            + '<span class="gt-hr tc-key"><span><i style="--c:var(--ctx)"></i>context</span><span><i style="--c:var(--faint)"></i>' + loc('spage.tcUsd', '每輪 USD') + '</span>'
            + '<span><i style="--c:var(--keel)"></i>' + loc('spage.tcMed', '近 15 輪中位數') + '</span><span><i class="mk"></i>' + loc('spage.tcMark', '壓縮：前→後 token') + '</span></span></div>'
            + '<p class="tc-lead">' + tcLead(M) + '</p>'
            + '<div class="tc-chart" data-block="turn-cost-chart"><svg role="img" aria-label="' + loc('spage.tcAria', '每輪 context 與每輪 USD，共用時間軸') + '"></svg></div>'
            + '<p class="tally" data-block="turn-cost-tally">' + tcTally(M) + '</p>' + tcTable(M) + '</section>';
    }
    function tcDrawAll() {
        if (!TC || !doc || !doc.querySelectorAll) return;
        [].forEach.call(doc.querySelectorAll('[data-block="turn-cost"]'), function (el) { tcDraw(el, TC); });
    }
    function tcDraw(el, M) {
        var svg = el.querySelector('.tc-chart svg');
        if (!svg) return;
        var W = Math.max(svg.getBoundingClientRect().width, 200), narrow = W < 520;
        var L = narrow ? 46 : 56, R = 12, TOP = 38, CH = narrow ? 110 : 140, GAP = 22, UH = narrow ? 96 : 120;
        var c0 = TOP, c1 = TOP + CH, u0 = c1 + GAP, u1 = u0 + UH, H = u1 + 26;
        var T = M.T, t0 = T[0].t, t1 = Math.max(T[T.length - 1].t, t0 + 1), single = T.length === 1;
        var X = function (t) { return single ? (L + W - R) / 2 : L + (Math.min(Math.max(t, t0), t1) - t0) / (t1 - t0) * (W - L - R); };
        var cTop = niceTop(Math.max.apply(null, T.map(function (p) { return p.ctx; })) * 1.05);
        var sorted = T.map(usdOf).sort(function (a, b) { return a - b; });
        var p99 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.99))];
        var uTop = niceTop(Math.max(p99, Math.max.apply(null, T.map(function (p) { return p.med; }))) * 1.05);
        var Yc = function (v) { return c1 - Math.min(v, cTop) / cTop * CH; };
        var Yu = function (v) { return u1 - Math.min(v, uTop) / uTop * UH; };
        var f = function (n) { return n.toFixed(1); };
        var out = '';
        var ticks = function (top, y, fmt) {
            var s = '';
            for (var i = 0; i <= 2; i++) {
                var v = top * i / 2;
                s += '<line class="' + (i ? 'grid' : 'base') + '" x1="' + L + '" x2="' + (W - R) + '" y1="' + f(y(v)) + '" y2="' + f(y(v)) + '"/>'
                    + '<text class="axis" x="' + (L - 6) + '" y="' + f(y(v) + 4) + '" text-anchor="end">' + fmt(v) + '</text>';
            }
            return s;
        };
        out += ticks(cTop, Yc, tok) + ticks(uTop, Yu, function (v) { return v ? money(v) : '$0'; });
        // compaction marks; a label takes one of two rows, else leaves its figure to the tooltip and the table
        var rows = [[], []];
        M.C.forEach(function (c) {
            var x = X(c.t), text = (c.pre === null ? '—' : tok(c.pre)) + '→' + (c.post === null ? '—' : tok(c.post));
            out += '<line class="cmk" x1="' + f(x) + '" x2="' + f(x) + '" y1="' + (c0 - 4) + '" y2="' + u1 + '"/>';
            var wd = text.length * 7.4, a = x - wd / 2, anchor = 'middle', tx = x;
            if (a < L) { a = x - 2; anchor = 'start'; tx = x - 2; }
            if (a + wd > W - R) { a = x - wd + 2; anchor = 'end'; tx = x + 2; }
            for (var r = 0; r < 2; r++) {
                if (rows[r].every(function (b) { return a + wd + 8 < b[0] || a > b[1] + 8; })) {
                    rows[r].push([a, a + wd]);
                    out += '<text class="clab" x="' + f(tx) + '" y="' + (r ? 30 : 14) + '" text-anchor="' + anchor + '">' + text + '</text>';
                    break;
                }
            }
            var at = c.at === null ? c.t : c.at, when = md(at) + ' ' + hm(at);
            out += '<circle class="cdot" r="4" cx="' + f(x) + '" cy="' + (c0 - 4) + '"'
                + tip(c.last ? loc('spage.tcMarkLast', '壓縮 {j} · 最後一行 · {at}', { j: c.j, at: when }) : loc('spage.tcMarkTip', '壓縮 {j} · {at}', { j: c.j, at: when }),
                    ['context ' + (c.pre === null ? '—' : tok(c.pre)) + ' → ' + (c.post === null ? loc('spage.tcNoTurnAfter', '之後沒有回合') : tok(c.post)),
                        num(c.drop) ? loc('spage.tcCmp', '單輪 {b} → {a}，降 {p}', { b: money(c.b), a: money(c.a), p: Math.round(c.drop * 100) + '%' }) : loc('spage.tcNoCmp', '沒有壓縮後的回合可比')]) + '/>';
        });
        if (single) {
            out += '<circle class="one" r="5" cx="' + f(X(t0)) + '" cy="' + f(Yc(T[0].ctx)) + '"/><circle class="one u" r="5" cx="' + f(X(t0)) + '" cy="' + f(Yu(T[0].usd)) + '"/>';
        } else {
            var dc = downsample(T, 240, 'ctx'), du = downsample(T, 240, 'usd');
            // a stretch with no request for over 30 minutes is a break in the line, not a slope across it
            var line = function (pts, y, key) { return pts.map(function (p, j) { return (j && p.t - pts[j - 1].t <= GAP_MS ? 'L' : 'M') + f(X(p.t)) + ' ' + f(y(p[key])); }).join(''); };
            var runs = [[]];
            dc.forEach(function (p, j) { if (j && p.t - dc[j - 1].t > GAP_MS) runs.push([]); runs[runs.length - 1].push(p); });
            runs.forEach(function (r) { out += '<path class="ctxw" d="' + line(r, Yc, 'ctx') + 'L' + f(X(r[r.length - 1].t)) + ' ' + c1 + 'L' + f(X(r[0].t)) + ' ' + c1 + 'Z"/>'; });
            out += '<path class="ctx" d="' + line(dc, Yc, 'ctx') + '"/><path class="raw" d="' + line(du, Yu, 'usd') + '"/>';
            var step = Math.max(1, Math.round(T.length / 240));
            out += '<path class="med" d="' + line(T.filter(function (p, j) { return j % step === 0 || j === T.length - 1; }), Yu, 'med') + '"/>';
            du.forEach(function (p) {
                if (p.usd <= uTop) return;
                var x = X(p.t);
                out += '<path class="over" d="M' + f(x - 4) + ' ' + (u0 + 1) + 'L' + f(x + 4) + ' ' + (u0 + 1) + 'L' + f(x) + ' ' + (u0 - 5) + 'Z"'
                    + tip(loc('spage.tcOver', '回合 {n} 超出刻度', { n: p.n }), [money(p.usd), 'context ' + tok(p.ctx)]) + '/>';
            });
        }
        var days = md(t0) !== md(t1), stamp = function (t) { return (days ? md(t) + ' ' : '') + hm(t); };
        if (single) out += '<text class="axis" x="' + f(X(t0)) + '" y="' + (H - 6) + '" text-anchor="middle">' + md(t0) + ' ' + hm(t0) + '</text>';
        else {
            var mins = Math.round((t1 - t0) / 60000), span = mins >= 60 ? Math.floor(mins / 60) + 'h' + (mins % 60) + 'm' : mins + 'm';
            out += '<text class="axis" x="' + L + '" y="' + (H - 6) + '">' + stamp(t0) + '</text>'
                + '<text class="axis" x="' + (W - R) + '" y="' + (H - 6) + '" text-anchor="end">' + stamp(t1) + '</text>'
                + (W > 360 ? '<text class="axis" x="' + f((L + W - R) / 2) + '" y="' + (H - 6) + '" text-anchor="middle">' + loc('spage.tcSpan', '共 {span}', { span: span }) + '</text>' : '');
        }
        out += '<g class="hov" hidden><line class="cross" y1="' + c0 + '" y2="' + u1 + '"/><circle class="hdot" r="4" style="fill:var(--ctx)"/><circle class="hdot" r="4" style="fill:var(--keel)"/></g>'
            + '<rect class="hitzone" x="' + L + '" y="' + c0 + '" width="' + (W - L - R) + '" height="' + (u1 - c0) + '" tabindex="0" aria-label="' + loc('spage.tcHit', '游標或左右鍵逐輪看 context 與 USD') + '"/>';
        svg.setAttribute('viewBox', '0 0 ' + f(W) + ' ' + H);
        svg.style.height = H + 'px';
        svg.innerHTML = out;
        tcHover(svg, M, X, Yc, Yu);
    }
    function tcHover(svg, M, X, Yc, Yu) {
        var zone = svg.querySelector('.hitzone'), g = svg.querySelector('.hov'), T = M.T, k = kit();
        if (!tcBox || !tcBox.isConnected) {
            tcBox = doc.createElement('div');
            tcBox.className = 'fk-tip';
            tcBox.setAttribute('role', 'tooltip');
            tcBox.hidden = true;
            doc.body.appendChild(tcBox);
        }
        var show = function (i) {
            tcCur = Math.max(0, Math.min(T.length - 1, i));
            var p = T[tcCur], x = X(p.t), d = g.querySelectorAll('circle'), ln = g.querySelector('line');
            g.hidden = false;
            ln.setAttribute('x1', x); ln.setAttribute('x2', x);
            d[0].setAttribute('cx', x); d[0].setAttribute('cy', Yc(p.ctx));
            d[1].setAttribute('cx', x); d[1].setAttribute('cy', Yu(p.usd));
            var r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal;
            tcBox.innerHTML = '<b>' + esc(loc('spage.tcTurnAt', '回合 {n} · {at}', { n: p.n, at: md(p.t) + ' ' + hm(p.t) })) + '</b><span>context ' + k.comma(p.ctx) + '</span><span>'
                + esc(loc('spage.tcThisTurn', '這一輪 {usd}，近 15 輪中位數 {med}', { usd: money(p.usd), med: money(p.med) })) + '</span>';
            tcBox.style.left = Math.round(r.left + x / vb.width * r.width + w.scrollX) + 'px';
            tcBox.style.top = Math.round(r.top + Yc(p.ctx) / vb.height * r.height + w.scrollY) + 'px';
            tcBox.hidden = false;
        };
        var hide = function () { tcHot = false; tcCur = -1; g.hidden = true; tcBox.hidden = true; };
        var nearest = function (clientX) {
            var r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, x = (clientX - r.left) / r.width * vb.width, lo = 0, hi = T.length - 1;
            while (hi - lo > 1) { var m = (lo + hi) >> 1; if (X(T[m].t) < x) lo = m; else hi = m; }
            return Math.abs(X(T[lo].t) - x) <= Math.abs(X(T[hi].t) - x) ? lo : hi;
        };
        zone.onmousemove = function (e) { tcHot = true; show(nearest(e.clientX)); };
        zone.onmouseleave = hide;
        zone.onblur = function () { if (zone.isConnected) hide(); };
        zone.onkeydown = function (e) {
            if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); tcHot = true; show((tcCur < 0 ? 0 : tcCur) + (e.key === 'ArrowRight' ? 1 : -1)); }
            if (e.key === 'Escape') hide();
        };
        if (tcHot && tcCur >= 0) show(tcCur); else tcBox.hidden = true;
    }
```

7. In `assets/station/session-page.js`, in `listen()`, after `heard = true;`, add:

```js
        if (w && w.addEventListener) w.addEventListener('resize', function () { if (w.requestAnimationFrame) w.requestAnimationFrame(tcDrawAll); });
```

8. In `assets/station/session-page.js`, in `page()`, replace the `else body = …` line and the line after it with:

```js
        else body = '<div class="ss-grid' + (planOf(x) ? ' with-landed' : '') + '">' + runCard(s, x) + landed(x) + '</div>' + turnCard(x);
        if (OPEN && tab === 'timeline' && w.setTimeout) w.setTimeout(show, 0);
        // the chart needs its width, which it has once station.js has put the page in
        if (tab === 'timeline' && TC && w && w.requestAnimationFrame) w.requestAnimationFrame(tcDrawAll);
```

9. In `assets/station/session-page.js`, replace the `api` line:

```js
    var api = { page: page, stagesOf: stagesOf, stageOf: stageOf, agentAt: agentAt, fam: fam, LETTER: LETTER, turnCost: turnCost, downsample: downsample, EN: EN };
```

10. In `assets/station/session-page.css`, replace the `.sh-viz{…}` line with:

```css
.sh-viz{grid-area:viz;display:flex;flex-wrap:wrap;align-items:stretch;row-gap:12px;min-width:0;max-width:100%}
```

11. In `assets/station/session-page.css`, replace the four `.sv-pips…` lines and the two `.sv-bar i:hover,…`/`.sv-bar i:focus-visible,…` lines with:

```css
.sv-disp{width:150px}
.sv-l .sv-n{font:600 12px var(--f-mono);font-variant-numeric:tabular-nums;color:var(--ink2)}
.sv-bar i:hover{filter:brightness(1.2)}
.sv-bar i:focus-visible{outline:2px solid var(--keel);outline-offset:2px}
```

12. In `assets/station/session-page.css`, directly after the `@media (max-width:1100px){.dcard.gt-head,…}` line, add the phone stack, and append the card's rules at the end of the file:

```css
@media (max-width:720px){.sh-viz{display:grid;grid-template-columns:minmax(0,1fr);row-gap:10px}.sv{margin:0;padding:0;border:0;display:grid;grid-template-columns:64px minmax(0,1fr);align-items:center;gap:10px}.sv-time,.sv-cost,.sv-disp{width:auto}}

/* ---- 每輪成本 (token-composition design §2): each turn's USD under the context curve ---- */
.tc{container-type:inline-size}
.tc .dcard-h .gt-hr{margin-left:auto;display:flex;flex-wrap:wrap;gap:4px 16px;font-size:12px;color:var(--ink2)}
.tc .gt-hr>span{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
.tc .gt-hr i{display:inline-block;width:14px;height:2px;border-radius:1px;background:var(--c)}
.tc .gt-hr i.mk{width:2px;height:12px;background:var(--muted)}
.tc-lead{margin:10px 0 0;max-width:72ch;font-size:13.5px;line-height:1.55;color:var(--ink2)}
.tc-lead b{color:var(--ink);font-weight:600}
.tc-chart{position:relative;margin-top:10px;min-width:0}
.tc-chart svg{display:block;width:100%;overflow:visible}
.tc-chart .grid{stroke:var(--grid);stroke-width:1}
.tc-chart .base{stroke:var(--rule2);stroke-width:1}
.tc-chart .axis{fill:var(--muted);font:12px var(--f-mono);font-variant-numeric:tabular-nums}
.tc-chart .ctx{fill:none;stroke:var(--ctx);stroke-width:2;stroke-linejoin:round;stroke-linecap:round}
.tc-chart .ctxw{fill:var(--ctx-wash)}
.tc-chart .raw{fill:none;stroke:var(--faint);stroke-width:1.5;stroke-linejoin:round}
.tc-chart .med{fill:none;stroke:var(--keel);stroke-width:2;stroke-linejoin:round;stroke-linecap:round}
.tc-chart .over{fill:var(--faint)}
.tc-chart .cmk{stroke:var(--muted);stroke-width:1}
.tc-chart .clab{fill:var(--ink2);font:600 12px var(--f-mono);font-variant-numeric:tabular-nums}
.tc-chart .cdot{fill:var(--panel);stroke:var(--muted);stroke-width:1.5}
.tc-chart .cross{stroke:var(--ink2);stroke-width:1}
.tc-chart .hdot{stroke:var(--panel);stroke-width:2}
.tc-chart .one{fill:var(--ctx);stroke:var(--panel);stroke-width:2}
.tc-chart .one.u{fill:var(--keel)}
.tc-chart .hitzone{fill:transparent;cursor:crosshair}
.tc-chart .hitzone:focus-visible{outline:none;stroke:var(--keel);stroke-width:2}
.tc .tally{font-size:12px;margin-top:10px}
.tc .tally .sep{color:var(--faint);margin:0 4px}
.tc .csmore{margin-top:16px}
.tc .csmore small{font-size:12px}
.tc table.t td,.tc table.t th{font-size:12.5px;white-space:nowrap}
.tc table.t td.r,.tc table.t th.r{text-align:right;font-family:var(--f-mono);font-variant-numeric:tabular-nums}
@container (max-width:560px){
  :root[data-style=keel] .tc .dcard-h{flex-wrap:wrap;height:auto;min-height:46px;padding-top:10px;padding-bottom:10px;row-gap:6px}
  .tc .dcard-h .gt-hr{margin-left:0;width:100%}
  .tc .wide{display:none}
}
@media (prefers-reduced-motion:reduce){.tc-chart *{transition:none}}
```

13. In `tests/station-session-redesign.test.js`, replace the first test's `--dx-sonnet`/`--dx-opus` count lines' title and the pip tooltip test, and swap `.sv-pips` for `.sv-disp` in the CSS name list (:206):

```js
test('the head draws time as 做事 and 等你回答, cost as main and agent, and dispatch as one bar split by model', () => {
    const { M } = boot();
    const head = section(M.page(session(), DETAIL, { tab: 'timeline', names: {} }), 'session-head');
    assert.match(head, /class="wk" style="flex:4080000"/);
    assert.match(head, /class="wt" style="flex:120000"/);
    assert.match(head, /class="m" style="flex:4" data-usd="4"/);
    assert.match(head, /class="a" style="flex:2" data-usd="2"/);
    assert.equal((head.match(/--dx-sonnet/g) || []).length, 1);
    assert.equal((head.match(/--dx-opus/g) || []).length, 1);
    assert.ok(head.includes('>Station redesign</h1>'));
    assert.ok(head.includes('href="#/p/' + encodeURIComponent('F:\\ws/fankeel') + '"'));
});

test('every tooltip is one label and at most two values; a dispatch segment names its model, its count and its share', () => {
    const { M, tips } = boot();
    M.page(session(), DETAIL, { tab: 'timeline', names: {} });
    assert.ok(tips.length > 8, tips.length + ' tooltips');
    for (const [label, v] of tips) assert.ok(v.length <= 2, label + ': ' + v.join('|'));
    assert.deepEqual(tips.find((t) => t[0] === 'sonnet')[1], ['1 個 agent', '佔 50%']);
    assert.deepEqual(tips.find((t) => t[0] === 'opus')[1], ['1 個 agent', '佔 50%']);
});
```

14. Run `node --test tests/station-turn-cost.test.js tests/station-session-redesign.test.js tests/station-redesign-routes.test.js tests/station-sessions-redesign.test.js tests/station-dispatch-redesign.test.js tests/station-modules.test.js` and watch it pass. `git add tests/station-turn-cost.test.js`.

## Task 6: The station reference describes both blocks, the bar and the names

**Files:**
- Modify: `docs/90-agent/reference/station.md:282-1000` — a paragraph under `### The session page`, one after 花費's 總覽 paragraph
- Read: `assets/station/days-page.js` — what Task 4 built
- Read: `assets/station/session-page.js` — what Task 5 built
- Read: `lib/detail.js` — `compacts`, `points[].usd`, `VERSION`
- Test: `tests/station-token-docs.test.js`

**Interfaces:**
- Consumes: `token-vs-usd` (Task 4), `turn-cost` (Task 5), `station.accounts` (Task 3), `detail.compacts` (Task 1)
- Produces: none

**Dispatch:** implementer, opus — two reference paragraphs checked against the code the two tasks before it landed.

1. Write the failing test.

In `tests/station-token-docs.test.js`:

```js
'use strict';
// token-composition design: the station reference says where 按 token 數 vs
// 按 USD, 每輪成本, the dispatch bar and the account names come from.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const md = fs.readFileSync(path.join(__dirname, '..', 'docs', '90-agent', 'reference', 'station.md'), 'utf8');

test('the session page section names turn-cost, its data and the dispatch bar', () => {
    const at = md.indexOf('### The session page');
    const end = md.indexOf('\n### ', at + 5);
    const part = md.slice(at, end);
    for (const s of ['`turn-cost`', '`points[].usd`', '`compacts`', '`.sv-disp`', 'VERSION 12']) assert.ok(part.includes(s), s);
});

test('花費\'s 總覽 paragraph names token-vs-usd, its source and station.accounts', () => {
    for (const s of ['`token-vs-usd`', '`days` rows', '`station.accounts`', '`scope=machine`', '`tokenUsd`']) assert.ok(md.includes(s), s);
});
```

2. Run it and watch it fail: `node --test tests/station-token-docs.test.js`.

3. In `docs/90-agent/reference/station.md`, directly after the paragraph that opens `### The session page` (the one ending `… while a request is in progress.` is a different section; this one ends where the old page's six tabs are described — insert before `### One session, opened`), add:

```md
經過 also carries `turn-cost`, 每輪成本 (`turnCard` in `assets/station/session-page.js`), under the run card and the landed card: the main session's context and each request's USD on one time axis, the USD as a faint line with a 15-turn median over it, and a vertical mark at every compaction labelled with its tokens before → after. The data is the detail's own: every point of the context curve carries `points[].usd`, its request priced by `costOf` at the model it is billed under, so the points add up to `ownUsd`; and `compacts`, one `{ n, t, pre, post, trigger }` per `compact_boundary` of the main session (`compactsOf` in `lib/detail.js`, from `spendOf`'s compaction marks, which carry `pre` and `post` from `compactMetadata`). Both arrived with detail cache VERSION 12; a cache kept at 11 after its transcript is gone has no per-turn USD, and the block is not drawn. A compaction with no request after it is marked at the last turn. The tally says how many compactions, the average drop — the median turn of the 10 before against turns 2–11 after, the first turn after left out because it rebuilds the cache — the costliest turn and the turn count; past 240 points both lines are downsampled keeping each bucket's peak, and a stretch of over 30 minutes with no request breaks the line. The head's third bar, beside 時間 and 花費, is the dispatch bar (`.sv-disp`, `dispBar`): one segment a model family sized by how many agents it ran, the count beside 派工, each agent still listed on 派工. The head wraps instead of running past its card, and on a phone its three bars stack.
```

4. In `docs/90-agent/reference/station.md`, directly after the 花費 paragraph that ends `… and where the two disagree the reset wins.`, add:

```md
Under 總覽's chart and 最貴的 5 個 task sits `token-vs-usd`, 按 token 數 vs 按 USD (`tvuHtml` in `assets/station/days-page.js`): the same usage as two 100% bars a row, tokens above and USD below, for the main session, its agents (a workflow's agents counted with them) and the total, each kind in its `--t-*` colour and joined to itself across the two bars. It is read from the sessions' `days` rows inside the range — the rows 總覽's total reads, and only the picked account's when one is picked — so its total is the header's figure (`tokenUsd`, whose `total` adds the USD of a kept row with no split by kind, said under the bars), not `/station/spend`'s report, which picks sessions by their first line. The key gives each kind's unit price as a multiple of cache read, from the newest Opus row of the data file's `prices`, and its token share → USD share; the headline names the kind that cost the most, the two cache writes as one. Each day column of 總覽's chart takes focus and, on hover or focus, a tooltip of every account's figure and share that day and the total, or 這天沒有花費; ← and → walk the days. On a served page each account but 未知 has a rename button: Enter saves, Esc cancels, an empty name goes back to the default, and the status line under the split offers 復原. The names are one profile key, `station.accounts` (`'<weekday> HH:MM=<name>;…'`, the account's `resetKey`), posted to `POST /profile` with `scope=machine`; the page reads them from `STATION.profiles.machine`, and they replace the account's label in the split, the tooltip and both 帳號 segs.
```

5. Run `node --test tests/station-token-docs.test.js tests/station-doc.test.js tests/record-docs.test.js` and watch it pass. `git add tests/station-token-docs.test.js`.

## Coverage

| promise | task |
|---|---|
| 傳達一句話：同一份用量，按 token 數看 cache read 佔九成五，按錢看只佔三成多；output 從不到 1% 變兩成——差的是單價倍數。 | Task 4 |
| 掛在 `#/days` 總覽分頁，圖與前 5 名之下；跟著頁面選的區間。 | Task 4 |
| 三列：主 session／子 agent／合計；每列兩條 100% 橫向堆疊條（token、USD），同一成分同色、上下對齊。 | Task 4 |
| 五種成分沿用 `KIND_KEYS`、`KIND_COLOR`（assets/station/station.js:224-227）與 `.xc-stack`／`.xc-key` 標記（assets/station/dash.js:113-115）；段內放「名稱 + 佔比」標籤（顏色對比不足的補償）。 | Task 4 |
| 圖例列每種成分的單價倍數（相對 cache read，由 `prices` 算，不寫死）與 token%→USD% 。 | Task 4 |
| 頭條句由資料算：USD 最大的成分（cache write 1h+5m 合計為一類）及其佔比。 | Task 4 |
| 資料源用每個 session 的 `days[]` 列（lib/detail.js:646-667，`who` 分 main/agent/workflow；workflow 併入子 agent），與頁首總額同源，靜態檔也能畫；不用 `/station/spend` 的 `rep`（該報表按 session 開始日選範圍，與頁首差 $7,443 vs $8,497）。 | Task 4 |
| 空狀態：區間零用量整塊顯示空狀態；沒有子 agent 時該列寫「沒有子 agent 用量」；0.00% 成分仍在圖例出現；10 位數 token 用 tabular figures。 | Task 4 |
| 傳達一句話：context 越長，每一輪越貴；壓縮那一刻單輪成本掉下來。 | Task 5 |
| 掛在 session 頁「經過」分頁，經過卡之下（`session-page.js` `runCard` 已不畫 context 曲線，所以本區塊自帶 context 面板）。 | Task 5 |
| 上下兩個面板共用時間軸：上 context（tokens），下每輪 USD（淡色原始線 + 15 輪中位數線）。 | Task 5 |
| 每次壓縮一條垂直標記，標 `pre→post` tokens；壓縮在最後一行時標在最後一輪。 | Task 5 |
| 統計列：壓縮 N 次 · 壓縮後單輪成本平均降 X% · 最貴一輪 $Y（回合 n）· 輪數；降幅＝壓縮前 10 輪 vs 壓縮後第 2–11 輪的單輪中位數（第 1 輪重建 cache 不算），方法寫在表的摘要列。 | Task 5 |
| 超過 240 點降取樣保留峰值（同 detail-html.js:151 作法）；超過 30 分鐘沒有回合時線斷開。 | Task 5 |
| 0 次壓縮：無標記、統計寫「沒有壓縮」；1 輪 session 正常顯示。 | Task 5 |
| `lib/conversation.js` `spendOf` 的 compact mark 加 `pre`、`post`（compactMetadata.preTokens/postTokens，:193）。 | Task 1 |
| `lib/detail.js` `contextPoints`（:235-243）每點加 `usd`（`prices.costOf` 於該 request 的 `tokens`）；`extract` 回傳新增 `compacts:[{n,t,pre,post,trigger}]`（:944 旁）。 | Task 1 |
| 只算主 session（不帶 sidechain），去重沿用 `requestId`（lib/usage.js:120）。 | Task 1 |
| 新測試：給一組 `days[]` fixture，`token-vs-usd` 各列 token% 與 USD% 各自加總 = 100（±0.1），USD% = cost[k]/Σcost；合計列總 USD 等於頁首同區間總額（同一來源兩個數字必須一致）。 | Task 4 |
| 新測試：含 `compact_boundary` 的 transcript fixture，`detail.extract` 回傳 `compacts[0].pre/post` 與 `points[].usd`；Σ`points[].usd` 等於該 session 主 session 的 USD（±$0.01）。 | Task 1 |
| 既有 station-spend-page、station-days-tabs、station-pages 等測試全綠。 | Task 4 and Task 5 run them in their last step; the parent's `npm run test:fast` before each group's commit |
| `assets/station/station.css:17`（淺色）、`:47`（深色，跟系統）、`:66`（深色，主題切換）的五個成分變數換成新色；`station.js:227` 只對應變數，不改。 | Task 2 |
| 淺色：input `#116bb5` · output `#cf6139` · cacheRead `#118e7d` · cacheWrite1h `#66339c` · cacheWrite5m `#b570af`。 | Task 2 |
| 深色：input `#4495ea` · output `#dd6d45` · cacheRead `#1ea381` · cacheWrite1h `#6e53c5` · cacheWrite5m `#b576c3`。 | Task 2 |
| dataviz 檢查相鄰兩兩比較兩套主題全 PASS；全兩兩比較時 CVD 落在 6–8 警告帶（input↔5m），靠圖例與段內標籤補足。 | Task 2 (the validated values); the compensation is Task 4's in-segment labels and key |
| `session-head` 的 67 個派工點換成與「時間」「花費」並列的第三條長條：依模型分段（如 sonnet 63／opus 9／fable 2），標「派工 N」，每段有 tooltip；逐一清單仍在派工分頁。 | Task 5 |
| 頂部改為換行而非溢出；手機寬度三條長條直向堆疊。 | Task 5 |
| 滑鼠移到或聚焦某一天：用 station 既有 tooltip 樣式列出每個帳號的金額與佔比、再列合計；空白日顯示「這天沒有花費」；左右方向鍵切換日期。 | Task 4 |
| 每個帳號名稱旁有改名按鈕（unknown 沒有）：Enter 存、Esc 取消、清空回復預設；狀態列附「復原」；新名稱同時替換帳號篩選按鈕的標籤；預設標籤改中文「12:00 帳號」。 | Task 4 (the default `{hm} 帳號` is already `q.accShort`'s Chinese; Task 4 keeps it as the fallback) |
| 名稱存在機器層 profile（`POST /profile scope=machine`），以帳號的重設 key（如 `4 12:00`）為鍵。 | Task 3 (the key) and Task 4 (the post) |
| 不改 `/station/spend` 報表的範圍規則。 | Task 4 — the block reads `days` rows; no task modifies `lib/spendrange.js` or `scripts/station.js` |
