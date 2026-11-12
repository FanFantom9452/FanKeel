---
status: design-intent
last_verified: 2026-11-13
---

# retro 重寫倍數 Implementation Plan

**Goal:** 讓 retro 從 transcript 算出每個 agent 的 cache 重寫倍數（與 pane 的 ♻×N 同一算法、同一個 1.5 門檻），定位每次整段重寫的那一輪並歸因，fankeel-retro 報告列出、fankeel-retro-all 跨任務統計。
**Architecture:** 新增純函式模組 `lib/rewrite.js`：照 `hooks/pane-agents.ts` 的 `agentSpend` 讀同一批行算 peak 與 written，再找「第一個請求之後、寫入大於讀取」的請求，看前一個請求的工具呼叫與其間的 task-notification 歸因，用當下請求的 cache 寫入 TTL 判斷是否過期。`hooks/pane-agents.ts` 是 mod，只能 import 同層檔（`hooks/pane-agents.ts:117`），所以不 require lib，而是照 `RATES` 的作法保留自己的 `REWRITE_AT`，由 `tests/rewrite.test.js` 把兩邊（常數與 ♻ 數字）釘成相等。`scripts/conversation.js` 加 `--rewrites` 印報告，retro agent 與 retro-all skill 改讀它。
**Tech Stack:** Node >=22.13（`package.json` engines），CommonJS，`node:test`；pane 端是 TypeScript mod，測試用 `import(pathToFileURL(...))` 直接載入（`tests/pane-agents.test.js:7`）。
**Spec:** [../records/task-20261112T194201/survey.md](../records/task-20261112T194201/survey.md)

範圍：survey 的 Ready retro-1（條目全文 `docs/90-agent/todo/retro-1.md`）。

## Global Constraints

- 本 repo 沒有 `CLAUDE.md`；慣例在 `CONTRIBUTING.md`：`lib/*.js` 是純函式、直接測，`lib/` 永不 require `scripts/` 或 `hooks/`（`CONTRIBUTING.md:20`）；`scripts/*.js` 是 lib 的薄包裝（`:21`）。
- 每個 export 都要有 importer（測試算），新檔要先 `git add` 才會被 `tests/source.test.js` 看到（`CONTRIBUTING.md:24`）。
- 不加相依套件（`CONTRIBUTING.md:41`；`package.json` 沒有 dependencies）。
- `hooks/pane-agents.ts` 不做 engine call，`tests/pane-agents.test.js` 用純 node 跑它（`hooks/pane-agents.ts:9`）；mod 只 import 同層檔（`hooks/pane-agents.ts:117`），所以它不能 require `lib/rewrite.js`。TS 檔兩格縮排、無分號；`lib/`、`scripts/`、`tests/` 四格縮排、`'use strict';` 開頭、有分號。
- `REWRITE_AT = 1.5`、`spendLabel` 的倍數是 `s.peak > 0 ? s.written / s.peak : 0`，`>= REWRITE_AT` 才顯示 `♻×${times.toFixed(1)}`（`hooks/pane-agents.ts:187-192`）；peak 是單一請求 `input_tokens + cache_read_input_tokens + cache_creation_input_tokens` 的最大值，written 是各請求 `cache_creation_input_tokens` 的總和，一個 `requestId` 只算一次、最後一行為準，沒有 requestId 的行各自算（`hooks/pane-agents.ts:143-180`）。
- 「寫入大於讀取」是 `lib/conversation.js:202` 判斷 cache 過期的同一條規則。
- transcript 的解析一律走 `lib/usage.js` 的 `entriesOf`；task-notification 用它的 `notificationOf`（`lib/usage.js:456`），文字用 `textOf`（`:445`）；agent 檔用 `agentFiles`、`sessionDirOf`、`agentTypeOf`（`:187`、`:181`、`:518`）。
- 測試用 `node:test` 與 `node:assert/strict`，暫存目錄用 `tests/tmp.js`（`tmp(prefix)`）；CLI 測試用 `execFileSync(process.execPath, [SCRIPT, ...], { encoding: 'utf8' })`（`tests/conversation-bundle.test.js:40`）。
- 實作者只跑自己的測試檔，不跑整套；整套由 build 的父 session 在 commit 前跑 `suite.js --fast`。
- 版本號只經 `scripts/version.js` 改（`CONTRIBUTING.md:29`），skill 的 `version:` 不手改；TODO 條目只經 `scripts/todo.js`（`CONTRIBUTING.md:27`）。
- 只能 Modify/Test 本組 owns 的路徑：`lib/rewrite.js`、`hooks/pane-agents.ts`、`scripts/conversation.js`、`agents/fankeel-retro.md`、`skills/fankeel-retro-all/SKILL.md`、`tests/rewrite.test.js`、`tests/conversation-rewrite.test.js`、`docs/90-agent/todo/retro-1.md`。

## Risks

- pane 與 lib 各留一份門檻與算法，日後一邊改了另一邊沒跟上 — Task 1 — 先寫 `tests/rewrite.test.js` 的對照測試：同一份 transcript 餵給 `agentSpend`/`spendLabel` 與 `rewritesOf`，peak、written、♻ 是否出現與其數字逐一相等，含剛好 1.5 的邊界。
- `lib/bundle.js` 的 `redact` 可能改到工具名或時間戳，讓 bundle 模式的歸因與 session 模式不同 — Task 2 — bundle 測試斷言同一個 agent 印出同一個倍數與三個原因。
- 這台機器上可能找不到 ♻×≥1.5 的真 session，完成條件就驗不了 — Task 3 — 先用 `--rewrites` 掃本次 plan session 與 `record.js sessions --list` 列出的 bundle；一個都沒有就不關條目，回報原因。
- `Agent` 與舊名 `Task` 都是派 agent 的工具名（`lib/usage.js:523`），漏掉其一會把等子 agent 判成其他 — Task 1 — `AGENT_TOOLS` 同時含 `Agent`、`Task`、`Workflow`。

## Task 1: lib/rewrite.js 與 pane 對照

**Files:**
- Modify: `lib/rewrite.js` — 新檔：`REWRITE_AT`、`CAUSES`、`rewriteTimes`、`rewritesOf`、`gapLabel`、`reportOf`
- Modify: `hooks/pane-agents.ts:183-187` — 只改 `REWRITE_AT` 上方註解，說明它是 `lib/rewrite.js` 的副本、由 `tests/rewrite.test.js` 釘住
- Read: `lib/usage.js` — `notificationOf`、`textOf` 的形狀
- Test: `tests/rewrite.test.js`

**Interfaces:**
- Consumes: `lib/usage.js` 的 `notificationOf(entry) → { toolUseId, chars, at } | null`、`textOf(content) → string`；`hooks/pane-agents.ts` 的 `REWRITE_AT`、`agentSpend(text) → { peak, usd, written } | null`、`spendLabel(s) → string`（只在測試裡）
- Produces: `lib/rewrite.js` 的 `module.exports = { REWRITE_AT, CAUSES, rewriteTimes, rewritesOf, gapLabel, reportOf }`：
  - `REWRITE_AT: 1.5`
  - `CAUSES: { agent: '等子 agent', background: '等背景指令', user: '等使用者答關卡', other: '其他' }`
  - `rewriteTimes(written: number, peak: number) → number`（peak 不大於 0 回 0）
  - `rewritesOf(entries: object[], opts?: { sidechain?: boolean }) → null | { requests, peak, written, times, flagged, events: Array<{ turn, at, write, read, gapMs: number|null, ttl: '5m'|'1h', expired: boolean, cause: 'agent'|'background'|'user'|'other', label: string, tools: string[] }> }`
  - `gapLabel(ms: number|null) → string`（`?`、`30s`、`7m01s`）
  - `reportOf(rows: Array<{ name: string, r: ReturnType<rewritesOf> }>) → string`，第一行 `rewrites: <n> transcripts read, <k> at ×1.5 or more`，每個 flagged 的列一行 `<name> ×<N> — peak <p>, written <w>, <e> rewrites`，其下每次重寫一行 `  request <t> — gap <gap> — <label>[ (<tools>)] — <ttl> cache expired|still live`，以換行結尾

**Dispatch:** implementer, sonnet — 計畫附完整程式碼；照抄加測試。

1. Write the failing test.

   In `tests/rewrite.test.js`, write the whole file:

   ```js
   'use strict';
   // lib/rewrite.js: the pane's ♻×N read off a transcript, and each request
   // that wrote the context whole again, with the gap and what it waited on.
   // hooks/pane-agents.ts keeps its own REWRITE_AT — a mod imports only its
   // siblings — so the tests below hold the two equal on the same lines.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const path = require('node:path');
   const { pathToFileURL } = require('node:url');
   const { REWRITE_AT, CAUSES, rewriteTimes, rewritesOf, gapLabel, reportOf } = require('../lib/rewrite.js');

   const pane = () => import(pathToFileURL(path.join(__dirname, '..', 'hooks', 'pane-agents.ts')).href);
   const T = (m, s) => new Date(Date.UTC(2026, 10, 13, 10, m, s)).toISOString();
   const use = (write, read, input) => ({ input_tokens: input || 0, output_tokens: 10, cache_read_input_tokens: read, cache_creation_input_tokens: write });
   const ask = (id, m, s, u, content) => ({ type: 'assistant', isSidechain: true, requestId: id, timestamp: T(m, s),
       message: { model: 'claude-sonnet-5-5', content: content || [{ type: 'text', text: 'ok' }], usage: u } });
   const tool = (id, name, input) => ({ type: 'tool_use', id, name, input: input || {} });
   const result = (id, m, s) => ({ type: 'user', isSidechain: true, timestamp: T(m, s),
       message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: 'done' }] } });

   // Three rewrites: after a foreground Agent, after a gate, after a background
   // Bash whose task-notification woke it. Peak 22500 (q7), written 86300: ×3.8.
   const AGENT = [
       ask('q1', 0, 0, use(20000, 0, 10), [tool('tu1', 'Agent', { description: 'read' })]),
       result('tu1', 7, 0),
       ask('q2', 7, 1, use(21000, 0, 10)),
       ask('q3', 7, 30, use(500, 21000), [tool('tu2', 'AskUserQuestion')]),
       result('tu2', 20, 0),
       ask('q4', 20, 5, use(22000, 0)),
       ask('q5', 20, 10, use(200, 22000), [tool('tu3', 'Bash', { command: 'npm test', run_in_background: true })]),
       result('tu3', 20, 11),
       ask('q6', 20, 12, use(100, 22200)),
       { type: 'user', isSidechain: true, timestamp: T(40, 0), origin: { kind: 'task-notification' },
           message: { role: 'user', content: '<task-notification><tool-use-id>tu3</tool-use-id><status>completed</status></task-notification>' } },
       ask('q7', 40, 1, use(22500, 0)),
   ];
   // Written 12000 over a peak of 12000: ×1.0, below the bar.
   const LOW = [ask('l1', 0, 0, use(10000, 0)), ask('l2', 0, 30, use(2000, 10000))];
   // Written 15000 over a peak of 10000: exactly ×1.5, which the pane shows.
   const EDGE = [ask('e1', 0, 0, use(10000, 0)), ask('e2', 0, 30, use(5000, 0))];
   const text = (lines) => lines.map((l) => JSON.stringify(l)).join('\n') + '\n';

   test('REWRITE_AT is the pane\'s', async () => {
       const { REWRITE_AT: shown } = await pane();
       assert.equal(REWRITE_AT, 1.5);
       assert.equal(shown, REWRITE_AT);
   });

   test('peak, written and the ♻ figure are what the pane computes from the same lines', async () => {
       const { agentSpend, spendLabel } = await pane();
       for (const lines of [AGENT, LOW, EDGE]) {
           const s = agentSpend(text(lines));
           const r = rewritesOf(lines, { sidechain: true });
           assert.equal(r.peak, s.peak);
           assert.equal(r.written, s.written);
           assert.equal(r.times, rewriteTimes(s.written, s.peak));
           const shown = /♻×([\d.]+)/.exec(spendLabel(s));
           assert.equal(Boolean(shown), r.flagged);
           if (shown) assert.equal(shown[1], r.times.toFixed(1));
       }
       assert.deepEqual([rewritesOf(AGENT, { sidechain: true }).times.toFixed(1), rewritesOf(EDGE, { sidechain: true }).flagged, rewritesOf(LOW, { sidechain: true }).flagged], ['3.8', true, false]);
       assert.equal(rewriteTimes(500, 0), 0);
   });

   test('each request after the first that wrote more than it read is a rewrite, with its gap, cause and TTL', () => {
       const r = rewritesOf(AGENT, { sidechain: true });
       assert.equal(r.requests, 7);
       assert.deepEqual(r.events.map((e) => [e.turn, e.gapMs, e.cause, e.label, e.tools, e.ttl, e.expired]), [
           [2, 421000, 'agent', CAUSES.agent, ['Agent'], '5m', true],
           [4, 755000, 'user', CAUSES.user, ['AskUserQuestion'], '5m', true],
           [7, 1189000, 'background', CAUSES.background, [], '5m', true],
       ]);
       assert.deepEqual(rewritesOf(LOW, { sidechain: true }).events, []);
   });

   test('a typed reply is waiting on the user; nothing to blame is other; a 1h write still live is not expired', () => {
       const typed = [
           ask('t1', 0, 0, use(9000, 0)),
           { type: 'user', isSidechain: true, timestamp: T(6, 0), message: { role: 'user', content: 'go on' } },
           ask('t2', 6, 5, use(9500, 0)),
       ];
       assert.deepEqual(rewritesOf(typed, { sidechain: true }).events.map((e) => [e.cause, e.expired]), [['user', true]]);
       const hour = (w, r) => ({ ...use(w, r), cache_creation: { ephemeral_5m_input_tokens: 0, ephemeral_1h_input_tokens: w } });
       const quiet = [ask('o1', 0, 0, hour(8000, 0)), ask('o2', 0, 30, hour(9000, 0))];
       assert.deepEqual(rewritesOf(quiet, { sidechain: true }).events.map((e) => [e.cause, e.gapMs, e.ttl, e.expired]), [['other', 30000, '1h', false]]);
   });

   test('sidechain lines are skipped unless asked for, and a transcript with no usage is null', () => {
       assert.equal(rewritesOf(AGENT), null);
       assert.equal(rewritesOf([{ type: 'user', message: { content: 'hi' } }], { sidechain: true }), null);
       assert.equal(rewritesOf(null), null);
   });

   test('gapLabel and reportOf print the lines the retro copies', () => {
       assert.deepEqual([gapLabel(null), gapLabel(30000), gapLabel(59999), gapLabel(421000)], ['?', '30s', '59s', '7m01s']);
       const out = reportOf([
           { name: 'reader 0a1b', r: rewritesOf(AGENT, { sidechain: true }) },
           { name: 'main', r: rewritesOf(LOW, { sidechain: true }) },
           { name: 'empty', r: null },
       ]);
       assert.equal(out, [
           'rewrites: 2 transcripts read, 1 at ×1.5 or more',
           'reader 0a1b ×3.8 — peak 22500, written 86300, 3 rewrites',
           '  request 2 — gap 7m01s — 等子 agent (Agent) — 5m cache expired',
           '  request 4 — gap 12m35s — 等使用者答關卡 (AskUserQuestion) — 5m cache expired',
           '  request 7 — gap 19m49s — 等背景指令 — 5m cache expired',
           '',
       ].join('\n'));
   });
   ```

2. Run it and watch it fail.

   ```
   node --test tests/rewrite.test.js
   ```

   Expected: `Cannot find module '../lib/rewrite.js'`.

3. Write the minimal implementation.

   In `lib/rewrite.js`, write the whole file:

   ```js
   'use strict';
   // Where a transcript wrote its whole context into the cache again, and what
   // it had been waiting on just before. The ratio is the pane's ♻×N
   // (hooks/pane-agents.ts spendLabel): every request's cache writes over the
   // largest single request's context, read off the same lines — an assistant
   // line with a non-empty `message.usage`, one per `requestId` with the last
   // line winning, a line with none counted on its own. A rewrite is a request
   // after the first that wrote more than it read from the cache, the test
   // lib/conversation.js spendOf uses for its hour-away breaks.
   const { notificationOf, textOf } = require('./usage.js');

   // hooks/pane-agents.ts keeps its own copy — a mod imports only its
   // siblings — and tests/rewrite.test.js holds the two equal.
   const REWRITE_AT = 1.5;
   const TTL_MS = { '5m': 5 * 60e3, '1h': 3600e3 };
   const AGENT_TOOLS = new Set(['Agent', 'Task', 'Workflow']);
   const BACKGROUND_TOOLS = new Set(['BashOutput', 'Monitor']);
   const CAUSES = { agent: '等子 agent', background: '等背景指令', user: '等使用者答關卡', other: '其他' };

   const record = (v) => (v && typeof v === 'object' ? v : {});
   const count = (u, k) => (typeof u[k] === 'number' && Number.isFinite(u[k]) ? u[k] : 0);

   function rewriteTimes(written, peak) {
       return peak > 0 ? written / peak : 0;
   }

   // One row per request in the order first met: the index of its first and
   // last line, their timestamps, its last usage and every tool_use it made.
   function requestsOf(entries, sidechain) {
       const by = new Map();
       entries.forEach((e, i) => {
           if (!e || e.type !== 'assistant') return;
           if (!sidechain && e.isSidechain === true) return;
           const message = record(e.message);
           const u = record(message.usage);
           if (!Object.keys(u).length) return;
           const key = typeof e.requestId === 'string' && e.requestId ? e.requestId : 'line-' + i;
           const at = typeof e.timestamp === 'string' ? Date.parse(e.timestamp) : NaN;
           let r = by.get(key);
           if (!r) {
               r = { first: i, last: i, firstAt: at, lastAt: at, usage: u, tools: [] };
               by.set(key, r);
           }
           r.last = i;
           r.usage = u;
           if (Number.isFinite(at)) {
               if (!Number.isFinite(r.firstAt)) r.firstAt = at;
               r.lastAt = at;
           }
           for (const b of Array.isArray(message.content) ? message.content : []) {
               if (b && b.type === 'tool_use' && typeof b.name === 'string') {
                   r.tools.push({ id: typeof b.id === 'string' ? b.id : '', name: b.name, input: record(b.input) });
               }
           }
       });
       return [...by.values()];
   }

   // What the transcript waited on between `prev` and `cur`: a task-notification
   // in between names the tool_use it answers; else the tools `prev` called; else
   // a line the user typed; else other.
   function causeOf(entries, prev, cur, uses) {
       for (let i = prev.last + 1; i < cur.first; i++) {
           const note = notificationOf(entries[i]);
           if (!note) continue;
           const use = uses.get(note.toolUseId);
           if (!use) return 'other';
           return AGENT_TOOLS.has(use.name) ? 'agent' : 'background';
       }
       if (prev.tools.some((t) => t.name === 'AskUserQuestion')) return 'user';
       if (prev.tools.some((t) => AGENT_TOOLS.has(t.name))) return 'agent';
       if (prev.tools.some((t) => BACKGROUND_TOOLS.has(t.name) || (t.name === 'Bash' && t.input.run_in_background === true))) return 'background';
       for (let i = prev.last + 1; i < cur.first; i++) {
           const e = entries[i];
           if (!e || e.type !== 'user' || !e.message) continue;
           const c = e.message.content;
           const typed = typeof c === 'string' ? c
               : Array.isArray(c) && !c.some((b) => b && b.type === 'tool_result') ? textOf(c) : '';
           if (typed.trim()) return 'user';
       }
       return 'other';
   }

   function rewritesOf(entries, opts) {
       const list = Array.isArray(entries) ? entries : [];
       const reqs = requestsOf(list, Boolean(opts && opts.sidechain));
       if (!reqs.length) return null;
       const uses = new Map();
       for (const r of reqs) for (const t of r.tools) if (t.id) uses.set(t.id, t);
       let peak = 0;
       let written = 0;
       const events = [];
       reqs.forEach((r, k) => {
           const write = count(r.usage, 'cache_creation_input_tokens');
           const read = count(r.usage, 'cache_read_input_tokens');
           peak = Math.max(peak, count(r.usage, 'input_tokens') + read + write);
           written += write;
           if (k === 0 || !(write > read)) return;
           const prev = reqs[k - 1];
           const gapMs = Number.isFinite(r.firstAt) && Number.isFinite(prev.lastAt) ? r.firstAt - prev.lastAt : null;
           const ttl = count(record(r.usage.cache_creation), 'ephemeral_1h_input_tokens') > 0 ? '1h' : '5m';
           const cause = causeOf(list, prev, r, uses);
           events.push({
               turn: k + 1, at: r.firstAt, write, read, gapMs, ttl,
               expired: gapMs !== null && gapMs > TTL_MS[ttl],
               cause, label: CAUSES[cause], tools: prev.tools.map((t) => t.name),
           });
       });
       const times = rewriteTimes(written, peak);
       return { requests: reqs.length, peak, written, times, flagged: times >= REWRITE_AT, events };
   }

   function gapLabel(ms) {
       if (ms === null || !Number.isFinite(ms)) return '?';
       const s = Math.floor(ms / 1000);
       return s < 60 ? s + 's' : Math.floor(s / 60) + 'm' + String(s % 60).padStart(2, '0') + 's';
   }

   // The lines `conversation.js --rewrites` prints and the retro copies: the
   // transcripts read, then each one at REWRITE_AT or more, highest first, with
   // every rewrite under it.
   function reportOf(rows) {
       const read = (Array.isArray(rows) ? rows : []).filter((x) => x && x.r);
       const high = read.filter((x) => x.r.flagged).sort((a, b) => b.r.times - a.r.times);
       const out = ['rewrites: ' + read.length + ' transcripts read, ' + high.length + ' at ×' + REWRITE_AT + ' or more'];
       for (const { name, r } of high) {
           out.push(name + ' ×' + r.times.toFixed(1) + ' — peak ' + r.peak + ', written ' + r.written + ', ' + r.events.length + ' rewrites');
           for (const e of r.events) {
               out.push('  request ' + e.turn + ' — gap ' + gapLabel(e.gapMs) + ' — ' + e.label
                   + (e.tools.length ? ' (' + e.tools.join(', ') + ')' : '')
                   + ' — ' + e.ttl + ' cache ' + (e.expired ? 'expired' : 'still live'));
           }
       }
       return out.join('\n') + '\n';
   }

   module.exports = { REWRITE_AT, CAUSES, rewriteTimes, rewritesOf, gapLabel, reportOf };
   ```

4. Point the pane's copy at it.

   In `hooks/pane-agents.ts`, replace the comment above `export const REWRITE_AT = 1.5` (lines 183-186) with:

   ```ts
   // ` · ctx 214k · $2.50 ♻×4.7`: the peak in whole k, the cost, and — once the
   // cache writes reach REWRITE_AT times the peak — how many times over the
   // context was written, which is what a cache that expired while the agent
   // waited looks like. REWRITE_AT is lib/rewrite.js's, copied because a mod
   // imports only its siblings, and held equal to it by tests/rewrite.test.js;
   // the retro reads the same figure through `conversation.js --rewrites`.
   ```

   `export const REWRITE_AT = 1.5` and `spendLabel` stay exactly as they are.

5. Run it and watch it pass.

   ```
   node --test tests/rewrite.test.js tests/pane-agents.test.js
   ```

   Expected: every test passes.

6. Commit.

   ```
   git add lib/rewrite.js tests/rewrite.test.js hooks/pane-agents.ts
   git commit -m "feat(retro): lib/rewrite.js reads the pane's cache rewrite multiple off a transcript"
   ```

## Task 2: conversation.js --rewrites

**Files:**
- Modify: `scripts/conversation.js` — 新旗標 `--rewrites`：session 模式讀主 transcript 與每個 agent 檔，bundle 模式讀每個 part，印 `reportOf` 的輸出
- Read: `lib/usage.js` — `entriesOf`、`agentFiles`、`sessionDirOf`、`agentTypeOf`
- Read: `lib/bundle.js` — 測試用 `filesOf`、`pack`
- Read: `tests/tmp.js` — `tmp(prefix)`
- Test: `tests/conversation-rewrite.test.js`

**Interfaces:**
- Consumes: Task 1 的 `rewritesOf(entries, { sidechain })`、`reportOf(rows)`；`lib/usage.js` 的 `agentFiles(sessionDir) → string[]`、`sessionDirOf(transcriptPath) → string|null`、`agentTypeOf(agentFile) → string`、`entriesOf(file) → object[]|null`；`lib/bundle.js` 的 `filesOf(configDir, sessionId)`、`pack(sessions, files, words, counts) → Buffer`
- Produces: CLI `node scripts/conversation.js --session <id> [--config-dir <dir>] --rewrites` 與 `node scripts/conversation.js --bundle <file> --rewrites`，stdout 是 `reportOf` 的整段文字、exit 0；session 模式的名稱是 `main` 與 `<agentTypeOf> <agent id>`（如 `reader 0a1b`），bundle 模式的名稱是 part 路徑（如 `<session>/subagents/agent-0a1b.jsonl`）

**Dispatch:** implementer, sonnet — 計畫附完整程式碼；照抄加測試。

1. Write the failing test.

   In `tests/conversation-rewrite.test.js`, write the whole file:

   ```js
   'use strict';
   // conversation.js --rewrites: the report lib/rewrite.js reportOf prints, read
   // off a session's own transcript and its agents', or off a bundle's parts.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { execFileSync } = require('node:child_process');
   const tmp = require('./tmp.js');
   const bundle = require('../lib/bundle.js');

   const ROOT = path.join(__dirname, '..');
   const SCRIPT = path.join(ROOT, 'scripts', 'conversation.js');
   const A = 'bbbbbbbb-1111-2222-3333-444444444444';
   const T = (m, s) => new Date(Date.UTC(2026, 10, 13, 10, m, s)).toISOString();
   const use = (write, read, input) => ({ input_tokens: input || 0, output_tokens: 10, cache_read_input_tokens: read, cache_creation_input_tokens: write });
   const ask = (id, m, s, u, content, side) => ({ type: 'assistant', ...(side === false ? {} : { isSidechain: true }), requestId: id, timestamp: T(m, s),
       message: { model: 'claude-sonnet-5-5', content: content || [{ type: 'text', text: 'ok' }], usage: u } });
   const tool = (id, name, input) => ({ type: 'tool_use', id, name, input: input || {} });
   const result = (id, m, s) => ({ type: 'user', isSidechain: true, timestamp: T(m, s),
       message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: 'done' }] } });
   const MAIN = [
       { type: 'user', timestamp: T(0, 0), message: { role: 'user', content: 'go' } },
       ask('m1', 0, 1, use(100, 0, 10), null, false),
   ];
   const AGENT = [
       ask('q1', 0, 0, use(20000, 0, 10), [tool('tu1', 'Agent', { description: 'read' })]),
       result('tu1', 7, 0),
       ask('q2', 7, 1, use(21000, 0, 10)),
       ask('q3', 7, 30, use(500, 21000), [tool('tu2', 'AskUserQuestion')]),
       result('tu2', 20, 0),
       ask('q4', 20, 5, use(22000, 0)),
       ask('q5', 20, 10, use(200, 22000), [tool('tu3', 'Bash', { command: 'npm test', run_in_background: true })]),
       result('tu3', 20, 11),
       ask('q6', 20, 12, use(100, 22200)),
       { type: 'user', isSidechain: true, timestamp: T(40, 0), origin: { kind: 'task-notification' },
           message: { role: 'user', content: '<task-notification><tool-use-id>tu3</tool-use-id><status>completed</status></task-notification>' } },
       ask('q7', 40, 1, use(22500, 0)),
   ];
   const EVENTS = [
       '  request 2 — gap 7m01s — 等子 agent (Agent) — 5m cache expired',
       '  request 4 — gap 12m35s — 等使用者答關卡 (AskUserQuestion) — 5m cache expired',
       '  request 7 — gap 19m49s — 等背景指令 — 5m cache expired',
   ];
   const jsonl = (lines) => lines.map((l) => JSON.stringify(l)).join('\n') + '\n';

   function seed() {
       const cfg = tmp('fankeel-convr-');
       const dir = path.join(cfg, 'projects', 'p');
       const sub = path.join(dir, A, 'subagents');
       fs.mkdirSync(sub, { recursive: true });
       fs.writeFileSync(path.join(dir, A + '.jsonl'), jsonl(MAIN));
       fs.writeFileSync(path.join(sub, 'agent-0a1b.jsonl'), jsonl(AGENT));
       fs.writeFileSync(path.join(sub, 'agent-0a1b.meta.json'), JSON.stringify({ agentType: 'fankeel:fankeel-reader', description: 'read' }));
       return cfg;
   }

   test('--session --rewrites reads the main transcript and each agent, and lists the one at ×1.5 or more', () => {
       const out = execFileSync(process.execPath, [SCRIPT, '--session', A, '--config-dir', seed(), '--rewrites'], { encoding: 'utf8' });
       assert.equal(out, [
           'rewrites: 2 transcripts read, 1 at ×1.5 or more',
           'reader 0a1b ×3.8 — peak 22500, written 86300, 3 rewrites',
           ...EVENTS,
           '',
       ].join('\n'));
   });

   test('--bundle --rewrites names each part and finds the same rewrites', () => {
       const cfg = seed();
       const file = path.join(cfg, 'b.jsonl.gz');
       fs.writeFileSync(file, bundle.pack([A], bundle.filesOf(cfg, A), [], {}));
       const out = execFileSync(process.execPath, [SCRIPT, '--bundle', file, '--rewrites'], { encoding: 'utf8' });
       const lines = out.split('\n');
       assert.equal(lines[0], 'rewrites: 2 transcripts read, 1 at ×1.5 or more');
       assert.equal(lines[1], A + '/subagents/agent-0a1b.jsonl ×3.8 — peak 22500, written 86300, 3 rewrites');
       assert.deepEqual(lines.slice(2, 5), EVENTS);
   });

   test('--help names --rewrites', () => {
       const out = execFileSync(process.execPath, [SCRIPT, '--help'], { encoding: 'utf8' });
       assert.match(out, /--rewrites/);
   });
   ```

2. Run it and watch it fail.

   ```
   node --test tests/conversation-rewrite.test.js
   ```

   Expected: `conversation: Unknown option '--rewrites'` on stderr and the first two tests fail; the `--help` test fails on the missing match.

3. Write the minimal implementation.

   In `scripts/conversation.js`, replace the four requires at lines 9-14 (`const fs` through `const { entriesOf }`) with:

   ```js
   const fs = require('node:fs');
   const path = require('node:path');
   const { parseArgs } = require('node:util');
   const conversation = require('../lib/conversation.js');
   const bundle = require('../lib/bundle.js');
   const { transcriptOf } = require('../lib/detail.js');
   const { entriesOf, agentFiles, sessionDirOf, agentTypeOf } = require('../lib/usage.js');
   const { rewritesOf, reportOf } = require('../lib/rewrite.js');
   ```

   In `scripts/conversation.js`, in `HELP`, replace the first two `usage:` lines with:

   ```js
       'usage: node scripts/conversation.js --session <id> [--format md|jsonl] [--out <file>] [--config-dir <dir>] [--sidechain] [--rewrites]',
       '       node scripts/conversation.js --bundle <file.jsonl.gz> [--part <rel>] [--list] [--tools] [--sidechain] [--rewrites] [--format md|jsonl] [--out <file>]',
   ```

   In `scripts/conversation.js`, in `HELP`, after the line `'transcript of one agent and is read whole; --sidechain reads subagent lines in any other transcript too.',`, add:

   ```js
       '--rewrites prints, for the transcript and each agent, cache writes over its largest context (the pane\'s ♻×N,',
       'lib/rewrite.js) and, for each at x1.5 or more, every request that wrote it whole again: gap, cause, cache TTL.',
   ```

   In `scripts/conversation.js`, in the `parseArgs` options, after `sidechain: { type: 'boolean' },`, add:

   ```js
               rewrites: { type: 'boolean' },
   ```

   In `scripts/conversation.js`, in the `if (values.bundle)` branch, right after the `if (values.list) { ... }` block closes, add:

   ```js
           if (values.rewrites) {
               const rows = head.files.map((rel) => ({
                   name: rel,
                   r: rewritesOf(parts.get(rel) || [], { sidechain: /(^|\/)subagents\//.test(rel) }),
               }));
               process.stdout.write(reportOf(rows));
               return 0;
           }
   ```

   In `scripts/conversation.js`, in the `else` branch, right after the `if (!entries) { ... return 1; }` block closes, add:

   ```js
           if (values.rewrites) {
               const rows = [{ name: 'main', r: rewritesOf(entries, { sidechain: side }) }];
               for (const f of agentFiles(sessionDirOf(file))) {
                   const id = path.basename(f, '.jsonl').slice('agent-'.length);
                   rows.push({ name: agentTypeOf(f) + ' ' + id, r: rewritesOf(entriesOf(f) || [], { sidechain: true }) });
               }
               process.stdout.write(reportOf(rows));
               return 0;
           }
   ```

4. Run it and watch it pass.

   ```
   node --test tests/conversation-rewrite.test.js tests/conversation-bundle.test.js tests/conversation.test.js
   ```

   Expected: every test passes.

5. Commit.

   ```
   git add scripts/conversation.js tests/conversation-rewrite.test.js
   git commit -m "feat(retro): conversation.js --rewrites prints each agent's cache rewrites and their causes"
   ```

## Task 3: retro 與 retro-all 讀重寫報告，關掉 retro-1

**Files:**
- Modify: `agents/fankeel-retro.md` — Job 加跑 `--rewrites`，Return 加 `rewrite:` 行
- Modify: `skills/fankeel-retro-all/SKILL.md` — Rank 加跨 bundle 統計 `rewrite-cause:` 行
- Modify: `docs/90-agent/todo/retro-1.md` — 由 `node scripts/todo.js done retro-1` 關掉，不手改
- Read: `scripts/conversation.js` — Task 2 的 `--rewrites` 輸出格式
- Test: `tests/conversation-rewrite.test.js` — 加一個文件測試

**Interfaces:**
- Consumes: Task 2 的 `conversation.js --bundle <path> --rewrites` 與 `--session <id> --rewrites` 及其輸出行
- Produces: retro 回傳的一行格式 `rewrite: <agent> ×<N> — request <t> — gap <gap> — <cause> — <ttl> cache expired|still live`（沒有 ≥1.5 的 agent 時是 `rewrite: none`）；retro-all 報告的一行格式 `rewrite-cause: <cause> — <k>/<n> bundles — <id8> <agent> ×<N>, <id8> <agent> ×<N>`

**Dispatch:** implementer, sonnet — 計畫附完整文字；照抄加一個文件測試。

1. Write the failing test.

   In `tests/conversation-rewrite.test.js`, append at the end of the file:

   ```js
   test('the retro runs --rewrites and returns rewrite: lines; retro-all counts their causes across bundles', () => {
       const agent = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-retro.md'), 'utf8');
       assert.match(agent, /conversation\.js --bundle <path> --rewrites/);
       assert.ok(agent.includes('`rewrite: <agent> ×<N> — request <t> — gap <gap> — <cause> — <ttl> cache expired|still live`'));
       assert.ok(agent.includes('`rewrite: none`'));
       const skill = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-retro-all', 'SKILL.md'), 'utf8');
       assert.ok(skill.includes('rewrite-cause: <cause> — <k>/<n> bundles — <id8> <agent> ×<N>'));
   });
   ```

2. Run it and watch it fail.

   ```
   node --test tests/conversation-rewrite.test.js
   ```

   Expected: the new test fails on the first `assert.match`; the three from Task 2 pass.

3. Write the retro's half.

   In `agents/fankeel-retro.md`, in the frontmatter, change `last_verified: 2026-11-03` to `last_verified: 2026-11-13` and `source_of_truth: scripts/conversation.js, lib/conversation.js` to `source_of_truth: scripts/conversation.js, lib/conversation.js, lib/rewrite.js`.

   In `agents/fankeel-retro.md`, under `## Job`, after the paragraph ending `Read that file in parts rather than running the script again.`, add this paragraph:

   ```md
   Then run `node <plugin>/scripts/conversation.js --bundle <path> --rewrites`
   (with no bundle, `--session <id> --rewrites`). It prints, for the main
   transcript and every agent, how many times over its largest context it was
   written into the cache — the pane's ♻×N, by the same `lib/rewrite.js` rule —
   and, for each at ×1.5 or more, every request that wrote the context whole
   again: the gap before it, what it waited on (等子 agent, 等背景指令,
   等使用者答關卡, 其他) and whether the cache TTL had run out. A cause a skill
   could have prevented — a gate left open past the TTL, an agent waited on in
   the foreground where the background would do — is a candidate like the four
   below; one that needs code is a `backlog:` line.
   ```

   In `agents/fankeel-retro.md`, under `## Return`, after the sentence ending `` `backlog: <what code would make this impossible> — <path>`. `` and before `Nothing found:`, add:

   ```md
   Then every request `--rewrites` lists, one line each, copied from its
   output: `rewrite: <agent> ×<N> — request <t> — gap <gap> — <cause> — <ttl> cache expired|still live`.
   No agent at ×1.5 or more is one line, `rewrite: none`. These lines come
   back with `clean` too: they are measurements, not hunks.
   ```

4. Write retro-all's half.

   In `skills/fankeel-retro-all/SKILL.md`, in the frontmatter, change `last_verified: 2026-11-03` to `last_verified: 2026-11-13` (leave `version:` alone; the version script moves it).

   In `skills/fankeel-retro-all/SKILL.md`, under `## 3. Rank`, after the sentence ending `Code fixes: `backlog:` line.`, add this paragraph:

   ```md
   Each retro also returns `rewrite:` lines, one per request that wrote an
   agent's context whole again, with its cause. A cause is **recurring** when
   two or more bundles carry a `rewrite:` line with it; it is one
   `rewrite-cause:` line, the agents and their ×N as evidence, ranked by
   bundles. It gets a hunk only when a skill or agent rule would have stopped
   the wait; otherwise it is a `backlog:` line. `rewrite: none` counts toward
   `<n>` and toward no cause.
   ```

   In `skills/fankeel-retro-all/SKILL.md`, in the indented report block under `The report, in this order:`, add this line after the `unverified:` line and before the `backlog:` line (four spaces of indent, as its neighbours):

   ```md
       rewrite-cause: <cause> — <k>/<n> bundles — <id8> <agent> ×<N>, <id8> <agent> ×<N>
   ```

5. Run it and watch it pass.

   ```
   node --test tests/conversation-rewrite.test.js
   ```

   Expected: all four tests pass.

6. Check the done condition on a real session.

   ```
   node scripts/conversation.js --session dc55dfdb-fa31-4c10-971d-632ddfeb99de --rewrites
   ```

   Expected: a `rewrites:` line, and at least one agent at ×1.5 or more with its `request` lines. If it lists none, try the newest bundles from `node scripts/record.js sessions --list` with `--bundle <path> --rewrites` until one does. Put the session or bundle id, the agent line and its request lines in your hand-back; the retro that land dispatches on 匯出並回顧 reads the same output. If none on this machine has an agent at ×1.5 or more, stop here, do not run step 7, and say so in the hand-back.

7. Close the entry and commit.

   ```
   node scripts/todo.js done retro-1
   git add agents/fankeel-retro.md skills/fankeel-retro-all/SKILL.md tests/conversation-rewrite.test.js
   git add -A docs/90-agent/todo
   git commit -m "feat(retro): retro lists cache rewrites at x1.5 or more, retro-all counts their causes"
   ```

## Coverage

| promise | task |
|---|---|
| retro-1 cache 重寫倍數進 retro — grep `lib/usage.js` 沒有 REWRITE_AT，只加總 cache 寫入 — do now | Task 1、Task 2、Task 3 |
| (1) 從 transcript 每輪 usage 算每個 agent 的重寫倍數（同 REWRITE_AT=1.5 門檻），並定位每次整段重寫的那一輪 | Task 1（`rewritesOf` 的 `times`、`flagged`、`events[].turn`）、Task 2（每個 agent 檔各算一次） |
| (2) 對每次重寫抓前一輪的工具呼叫與間隔時間，歸因（等子 agent、等背景指令、等使用者答關卡、其他），對照 cache TTL | Task 1（`tools`、`gapMs`、`cause`、`ttl`、`expired`） |
| (3) fankeel-retro 報告列出倍數 ≥1.5 的 agent 與每次重寫的原因，fankeel-retro-all 跨任務統計反覆出現的原因 | Task 3 |
| 完成條件：對一個已知有 ♻×≥1.5 的 session 跑 retro，報告列出該 agent、倍數與每次重寫的輪次、間隔與歸因 | Task 3 step 6（真 session 跑 `--rewrites`）；完整 retro 由 land 的 匯出並回顧 派出 |
| 完成條件：倍數算法與 pane 的 spendLabel 一致並有測試 | Task 1（`tests/rewrite.test.js` 對照 `agentSpend`/`spendLabel`） |
