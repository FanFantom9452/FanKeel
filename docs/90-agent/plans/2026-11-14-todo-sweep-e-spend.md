---
status: design-intent
last_verified: 2026-11-14
---

# 主控花費 Implementation Plan

**Goal:** 主 session（主控）在 pane 有自己一列模型、effort 與金額，且已結束 task 的主控花費可依 model 加 effort 分組並排比較。
**Architecture:** `hooks/leave.js` 的 `stageSpend` 在每個 stage 的花費桶上多記一個 `effort`（主控在該 stage 視窗內最後說的 effort），`scripts/spend.js --main` 讀這些桶，只算主控那一半，依「寫最多的 model · effort」分組印表；pane 端 `agentSpend` 多一個略過 sidechain 的參數拿來算主控自己的對話紀錄，`pane-status.ts` 在 task 區塊尾加一列 `main · <model> · <effort><spendLabel>`。
**Tech Stack:** Node >=22.13（`package.json` engines），`node --test`；`.ts` 由 node 型別剝除直接 import（`tests/pane-spend.test.js:9`）；無任何相依套件。
**Spec:** [2026-11-14-todo-sweep-index.md](2026-11-14-todo-sweep-index.md)
**Planned at:** ce8a70565

調查結論（index 留下的開放問題）：主控的 effort 沒有記在任何地方。`lib/usage.js:116` 的 `summarise` 讀到 effort 並在 `lib/usage.js:157` 放進回傳，但 `lib/usage.js:393` 的 `summariseTree` 只回 `{ model, usage }`，把它丟了；`hooks/leave.js:105-108` 只寫 `model`、`usage`、`spend`。所以 Task 1 在 `hooks/leave.js` 裡自己從 `entries` 讀 effort，寫進 `stageSpend` 的輸出，不碰 `lib/usage.js` 與 `lib/registry.js`。

## Global Constraints

- Node 版本下限 `>=22.13`（`package.json` 的 `engines.node`）；`package.json` 沒有 `dependencies`，不得新增相依（`CONTRIBUTING.md` Issue first 一節：「no new dependency」）。
- 測試是 `node --test`（`package.json` 的 `test` script：`node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`）；被派出的 implementer 只跑自己的測試檔，不跑全套。
- `lib/*.js`：「Pure functions, tested directly. Nothing in `lib/` reaches into `scripts/` or `hooks/` — only the other direction.」（`CONTRIBUTING.md` Scope and ownership 表）
- `scripts/*.js`：「Thin wrappers over `lib/`.」（同表）——本組不擁有 `lib/spend.js`，所以 Task 2 的彙總函式放在 `scripts/spend.js`，見 Risks。
- Hooks：「Every hook exits `0` on every path, including its own errors」（同表）；`hooks/leave.js:20-21`：「exit 0 on every path, and no stdout」。
- Tests：「Every exported name needs an importer, and a new file has to be staged (`git add`) before `tests/source.test.js` can see it.」（同表）——`tests/spend-by-model.test.js` 與 `tests/pane-main-spend.test.js` 建好就 `git add`。
- 測試的暫存目錄一律從 `tests/tmp.js` 取（`.fankeel/map.md` tree：「tmp.js is where every scratch directory comes from」）。
- `hooks/pane-agents.ts:8-9`：「No engine call here, so tests/pane-agents.test.js runs it under plain node.」；`hooks/pane-agents.ts:116-117`：mod 只 import 同層檔案，`RATES` 由 `tests/pane-spend.test.js` 釘成等於 `lib/prices.js` 的 `perMillion`，不得改 `RATES`。
- `hooks/pane.ts:699`：「the engine refuses a module that hands $ to a closure」；`hooks/pane.ts:96-97`：「the engine follows $ only into a function of this file, never across an import」。
- 版本號只用 `scripts/version.js` 動（`CONTRIBUTING.md` 表最後一列），不是任何任務的步驟。
- 計畫放在 `docs/90-agent/plans`（`.fankeel/map.md` filing：`docs/90-agent/plans — plan`）。

## Risks

- 主控的對話紀錄可達十幾 MB（`hooks/leave.js:14-18`），`$.fs.read` 一次讀整檔，pane 每秒 tick 四次 — Task 3 — `mainOf` 先 `stat`，檔案沒動就用快取，動了也至少隔 `MAIN_POLL_MS`（15000）才重讀。
- 11-14 以前結束的 entry 的 spend 桶沒有 `effort` — Task 2 — 這些 task 歸在 `<model> · ?` 組並照常列出，不藏；並排比較只對 Task 1 落地後結束的 task 有效。
- 一個 task 中途換主控模型或 effort — Task 2 — 依輸出 token 最多的 `model · effort` 歸組，其餘組合列在 `also` 欄，不把混合的 task 當純的。
- `scripts/spend.js` 裝了彙總邏輯，違反「Thin wrappers over `lib/`」 — Task 2 — `lib/spend.js` 不在本組 owns；若 index 願意把它給 E 組，`mainOf`、`mainRowsOf`、`groupsOf` 原樣搬過去即可，測試只改 require 路徑。
- `effort` 是 spend 桶上新增的選填欄位，`lib/spend.js` 的 `rowFor` 與 `lib/station.js` 會讀到它 — Task 1 — 兩者只讀 `requests`、`models`、`subagents`，多一個欄位不影響；`tests/leave.test.js` 的 fixture 行沒有 `effort`，不會多出欄位。

## Task 1: leave.js 在每個 stage 的花費桶記下主控 effort

**Files:**
- Modify: `hooks/leave.js` — 新增 `effortsOf(entries, windows)`；`stageSpend(usage, efforts)` 在每個 stage 桶寫 `effort`；`main()` 傳入
- Read: `lib/registry.js` — `windowsFrom(clock)`（`lib/registry.js:694`）的視窗形狀 `{ stage, from, to }`，不改
- Read: `lib/usage.js` — `entriesOf`（`lib/usage.js:400`）回傳已 parse 的行；`summarise` 怎麼讀 effort（`lib/usage.js:114-116`），不改
- Read: `tests/leave.test.js` — 跑 hook 子行程的 fixture 寫法（`tests/leave.test.js:16-82`），不改
- Read: `tests/tmp.js` — 暫存目錄
- Test: `tests/spend-by-model.test.js`

**Interfaces:**
- Consumes: `registry.windowsFrom(clock) → Array<{ stage: string, from: number, to: number }>`；`usage.entriesOf(path) → Array<object> | null`
- Produces: 登錄項 `spend[stage]` 變成 `{ requests, models, effort?, subagents? }`，`effort` 是字串（`low`、`medium`、`high`、`xhigh` 等 transcript 原樣），只有該 stage 視窗內主控的 assistant 行帶過 effort 時才有；Task 2 讀它。

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:455).

1. 寫失敗的測試。建立 `tests/spend-by-model.test.js`：

   In `tests/spend-by-model.test.js`, write the whole file:

   ```js
   'use strict';
   // spend-7: the main session's spend by model and effort. Task 1's half: what
   // hooks/leave.js records — the main session's effort on each stage's spend
   // bucket. Every fixture lives under a scratch root from tests/tmp.js.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { execFileSync } = require('node:child_process');
   const registry = require('../lib/registry.js');
   const tmp = require('./tmp.js');

   const HOOK = path.join(__dirname, '..', 'hooks', 'leave.js');
   const SID = 'cccccccc-1111-4111-8111-111111111111';

   // An entry with this clock, a transcript of these lines, and the hook run over them; the entry as it reads after.
   function ended(clock, lines) {
       const base = tmp('fankeel-spend-model-');
       const cfg = path.join(base, 'cfg');
       const root = path.join(base, 'ws');
       fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
       registry.ensureLayout(root);
       const now = new Date().toISOString();
       registry.writeSession(root, SID, { task: 'the ramp', stage: 'build', route: ['plan', 'build'], active: true,
           started: now, updated: now, configDir: cfg, clock });
       const transcript = path.join(base, 't.jsonl');
       fs.writeFileSync(transcript, lines.map((l) => JSON.stringify(l) + '\n').join(''));
       execFileSync(process.execPath, [HOOK], {
           input: JSON.stringify({ session_id: SID, transcript_path: transcript, cwd: root, reason: 'clear', hook_event_name: 'SessionEnd' }),
           env: { ...process.env, CLAUDE_CONFIG_DIR: cfg },
           encoding: 'utf8',
       });
       return registry.readSession(root, SID);
   }

   const said = (requestId, at, effort, extra) => Object.assign({
       type: 'assistant', requestId, timestamp: new Date(at).toISOString(),
       message: { model: 'claude-opus-5-5', usage: { input_tokens: 10, output_tokens: 20 } },
   }, effort ? { effort } : {}, extra || {});

   test('leave records the main session\'s effort on each stage\'s spend, the last one said in that window', () => {
       const d = ended({ plan: [1000, 2000], build: [3000, 4000] }, [
           said('r1', 1500, 'high'),
           said('r2', 3200, 'medium'),
           said('r3', 3500, 'low'),
       ]);
       assert.equal(d.spend.plan.effort, 'high');
       assert.equal(d.spend.build.effort, 'low');
       assert.equal(d.spend.build.requests, 2);
   });

   test('an agent\'s sidechain line does not set the main effort, and a transcript that never says one leaves the field off', () => {
       const d = ended({ build: [1000, 4000] }, [
           said('r1', 1500, 'medium'),
           said('r2', 1600, 'xhigh', { isSidechain: true }),
       ]);
       assert.equal(d.spend.build.effort, 'medium');
       const none = ended({ build: [1000, 4000] }, [said('r1', 1500, null)]);
       assert.equal('effort' in none.spend.build, false);
   });
   ```

2. 跑它，看它失敗：

   ```
   node --test tests/spend-by-model.test.js
   ```

   預期兩個測試都在 `d.spend.plan.effort` / `d.spend.build.effort` 為 `undefined` 處失敗。接著 `git add tests/spend-by-model.test.js`。

3. 寫實作。

   In `hooks/leave.js`, replace the whole `stageSpend` function (lines 45-72) with:

   ```js
   function stageSpend(usage, efforts) {
       // Both sides are read for keys rather than for presence. `summarise`
       // allocates its `stages` object before the per-request loop, so
       // `usage.stages` is `{}` — present, and truthy — when windows were given
       // and no request could be placed in one, and `main()`'s `if (spend)` would
       // write that straight into the entry as `spend: {}`.
       //
       // The agents' side cannot be `{}` today: `agentsOf` attaches `stages` only
       // once it has a key, so `usage.subagents.stages` is either absent or has
       // one. It is read the same way regardless, because which of the two
       // `lib/usage.js` does is `lib/usage.js`'s business and this hook should not
       // hold an opinion that breaks quietly when it changes. The consequence is
       // worth writing down: no mutation of the agents' half reddens a test, and
       // that is the expected result rather than a gap somebody should go and fill.
       const keyed = (o) => (o && Object.keys(o).length ? o : null);
       const own = keyed(usage.stages);
       const theirs = keyed(usage.subagents && usage.subagents.stages);
       if (!own && !theirs) return null;
       const spend = {};
       for (const [stage, bucket] of Object.entries(own || {})) {
           spend[stage] = { requests: bucket.requests, models: bucket.models };
       }
       for (const [stage, bucket] of Object.entries(theirs || {})) {
           const at = spend[stage] || (spend[stage] = { requests: 0, models: {} });
           at.subagents = { requests: bucket.requests, models: bucket.models };
       }
       // spend-7: the main session's effort in that stage, beside its models,
       // so scripts/spend.js --main can group ended tasks by model and effort.
       // Only where the transcript said one: an entry that never did keeps
       // the shape every reader already expects.
       for (const stage of Object.keys(spend)) {
           const said = efforts && efforts[stage];
           if (typeof said === 'string' && said) spend[stage].effort = said;
       }
       return spend;
   }

   // spend-7: the effort the main session ran at in each stage window — the
   // last one an assistant line of its own carried there. Claude Code stamps
   // `effort` at the top level of every assistant line (lib/usage.js
   // `summarise` reads the same field), but `summariseTree` hands back only
   // `{ model, usage }`, so it is read here off the entries this hook already
   // has. An agent's sidechain line is not the main session's, and a line
   // with no timestamp cannot be placed in a window.
   function effortsOf(entries, windows) {
       const out = {};
       if (!Array.isArray(entries) || !Array.isArray(windows) || !windows.length) return out;
       for (const e of entries) {
           if (!e || e.type !== 'assistant' || e.isSidechain === true) continue;
           if (typeof e.effort !== 'string' || !e.effort) continue;
           const at = typeof e.timestamp === 'string' ? Date.parse(e.timestamp) : NaN;
           if (!Number.isFinite(at)) continue;
           const w = windows.find((x) => at >= x.from && at < x.to);
           if (w) out[w.stage] = e.effort;
       }
       return out;
   }
   ```

   In `hooks/leave.js`, in `main()`, replace the line `const spend = stageSpend(seen.usage);` with:

   ```js
                       const spend = stageSpend(seen.usage, effortsOf(entries, windows));
   ```

   In `hooks/leave.js`, in the comment block above `stageSpend` (line 34), change its first sentence to read:

   ```js
   // `spend[stage]` carries the parent's own `{requests, models}` — and its
   // `effort` where the transcript said one (spend-7) — and, when agents
   ```

4. 跑它，看它通過：

   ```
   node --test tests/spend-by-model.test.js
   node --test tests/leave.test.js
   ```

   兩個都綠；`tests/leave.test.js` 不改一行仍綠，證明沒帶 effort 的 transcript 桶形狀不變。

5. Commit：

   ```
   git add hooks/leave.js tests/spend-by-model.test.js
   git commit -m "feat: leave records the main session's effort on each stage's spend"
   ```

## Task 2: scripts/spend.js --main 依 model · effort 分組列出已結束 task 的主控花費

**Files:**
- Modify: `scripts/spend.js` — `--main` 旗標；新增並匯出 `mainOf`、`mainRowsOf`、`groupsOf`；`main()` 在 `--main` 時印主控表
- Read: `lib/registry.js` — `spendOf(data, stage)`（`lib/registry.js:684`）與 `readAll(root, { shelf: true })`，只讀
- Read: `lib/prices.js` — `costOf(models) → { usd, priced, unpriced, estimated }`（`lib/prices.js:75`）
- Read: `lib/spend.js` — `median(values)`（`lib/spend.js:149`，已匯出）
- Read: `tests/spend.test.js` — 既有 `main(['--root', r])` 的輸出斷言（`tests/spend.test.js:199-211`），不改
- Read: `tests/tmp.js` — 暫存目錄
- Test: `tests/spend-by-model.test.js`

**Interfaces:**
- Consumes: Task 1 的 `spend[stage].effort?: string`；`registry.spendOf(data, stage) → { requests, models, effort?, subagents? } | null`；`prices.costOf(models)`；`spend.median(values: number[]) → number | null`
- Produces:
  - `mainOf(data) → { key: string, also: string[], usd: number, requests: number, unpriced: string[] } | null` — `key` 是 `<去掉日期與 [1m]、>100k 的 model id> · <effort 或 ?>`；沒有 `ended`、沒有 `spend` 或主控零請求時回 `null`
  - `mainRowsOf(roots: string[]) → { rows: Array<{ sessionId, root, task, at } & mainOf 的欄位>, skipped: number }`，`rows` 依 `key` 再依 `at` 排序
  - `groupsOf(rows) → Array<{ key, tasks, total, median, mean }>`，依 `key` 排序
  - `node scripts/spend.js --main [--root <dir>]` 印 `<n> ended tasks priced, <m> ended with no main-session spend`、一張 `model · effort\ttasks\ttotal\tmedian\tmean` 表、一張 `model · effort\ttask\tsession\tended\trequests\tmain\talso\tunpriced` 表

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:455).

1. 寫失敗的測試。

   In `tests/spend-by-model.test.js`, append at the end of the file:

   ```js
   // Task 2's half: scripts/spend.js --main reads those buckets back, the parent's
   // half only, and groups ended tasks by the model that wrote most and its effort.
   const { mainOf, mainRowsOf, groupsOf, main: spendMain } = require('../scripts/spend.js');

   const mtok = (output) => ({ input: 0, output, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 });

   test('mainOf prices only the parent half of each stage and keys it by the model that wrote most and its effort', () => {
       const m = mainOf({ ended: { at: '2026-11-14T01:00:00.000Z' }, spend: {
           plan: { requests: 2, effort: 'medium', models: { 'claude-fable-5-2': mtok(1_000_000) } },
           build: { requests: 1, effort: 'medium', models: { 'claude-opus-5-5': mtok(100_000) },
               subagents: { requests: 9, models: { 'claude-sonnet-5-5': mtok(9_000_000) } } },
       } });
       assert.equal(m.key, 'claude-fable-5-2 · medium');
       assert.deepEqual(m.also, ['claude-opus-5-5 · medium']);
       assert.equal(m.requests, 3);
       // fable 5.2 output $40 per million, opus 5.5 $20: 40 + 2; the agents' $90 is not the main session's.
       assert.equal(Math.round(m.usd * 100) / 100, 42);
       assert.deepEqual(m.unpriced, []);
   });

   test('an entry not ended is skipped; one written before effort was recorded is keyed ?', () => {
       const spend = { build: { requests: 1, models: { 'claude-opus-5-5-20261001': mtok(1) } } };
       assert.equal(mainOf({ spend }), null);
       assert.equal(mainOf({ ended: { at: 'x' }, spend }).key, 'claude-opus-5-5 · ?');
       assert.equal(mainOf({ ended: { at: 'x' }, spend: { build: { requests: 0, models: {}, subagents: { requests: 3, models: { 'claude-opus-5-5': mtok(1) } } } } }), null);
   });

   test('two tasks run on two different main sessions sit side by side, one group each, in --main', () => {
       const r = tmp('fankeel-spend-model-');
       const entry = (task, model, effort, out, at) => ({ task, stage: 'land', route: ['land'], active: false,
           started: at, updated: at, ended: { at, reason: 'clear' },
           spend: { build: { requests: 4, effort, models: { [model]: mtok(out) } } } });
       registry.writeSession(r, 'dddddddd-1111-4111-8111-111111111111', entry('fable task', 'claude-fable-5-2', 'medium', 1_000_000, '2026-11-13T10:00:00.000Z'));
       registry.writeSession(r, 'dddddddd-2222-4222-8222-222222222222', entry('opus task', 'claude-opus-5-5', 'medium', 1_000_000, '2026-11-13T11:00:00.000Z'));
       const now = new Date().toISOString();
       registry.writeSession(r, 'dddddddd-3333-4333-8333-333333333333', { task: 'still running', stage: 'build', route: ['build'], active: true, started: now, updated: now });
       const { rows, skipped } = mainRowsOf([r]);
       assert.equal(skipped, 0);
       assert.deepEqual(rows.map((x) => [x.key, x.task]), [['claude-fable-5-2 · medium', 'fable task'], ['claude-opus-5-5 · medium', 'opus task']]);
       assert.deepEqual(groupsOf(rows).map((g) => [g.key, g.tasks, g.total, g.median, g.mean]),
           [['claude-fable-5-2 · medium', 1, 40, 40, 40], ['claude-opus-5-5 · medium', 1, 20, 20, 20]]);
       const { text } = spendMain(['--main', '--root', r]);
       assert.match(text, /^roots \(override\): /);
       assert.match(text, /^2 ended tasks priced, 0 ended with no main-session spend$/m);
       assert.match(text, /^claude-fable-5-2 · medium\t1\t\$40\.00\t\$40\.00\t\$40\.00$/m);
       assert.match(text, /^claude-opus-5-5 · medium\topus task\tdddddddd\t2026-11-13\t4\t\$20\.00\t—\t—$/m);
       assert.ok(!text.includes('still running'), text);
   });

   test('without --main the script prints the old session and bucket tables', () => {
       const r = tmp('fankeel-spend-model-');
       const { text } = spendMain(['--root', r]);
       assert.match(text, /buckets by request count/);
       assert.ok(!text.includes('main session by model · effort'), text);
   });
   ```

2. 跑它，看它失敗：

   ```
   node --test tests/spend-by-model.test.js
   ```

   預期 `mainOf is not a function`。

3. 寫實作。

   In `scripts/spend.js`, replace the usage line `//   node scripts/spend.js [--root <dir>]` (line 7) with:

   ```js
   //   node scripts/spend.js [--root <dir>]
   //   node scripts/spend.js --main [--root <dir>]
   //
   // `--main` prints the main session's own spend per ended task instead,
   // grouped by model · effort (spend-7), so two tasks run on two different
   // main sessions can be read side by side.
   ```

   In `scripts/spend.js`, replace the requires and `OPTIONS` / `parseArgs` (lines 16-27) with:

   ```js
   const path = require('node:path');
   const { parseArgs: parseArgv } = require('node:util');
   const spend = require('../lib/spend.js');
   const station = require('../lib/station.js');
   const live = require('../lib/live.js');
   const registry = require('../lib/registry.js');
   const prices = require('../lib/prices.js');

   const OPTIONS = { root: { type: 'string' }, main: { type: 'boolean' } };

   function parseArgs(argv) {
       const { values } = parseArgv({ args: argv, options: OPTIONS, allowPositionals: false, strict: true });
       return { root: values.root || null, main: values.main === true };
   }
   ```

   In `scripts/spend.js`, after `bucketsTable` and before `main`, add:

   ```js
   // A model id as one main session is grouped by: no date, no `[1m]`-style
   // suffix, and no `>100k` — that is lib/usage.js `billedAs`'s price row for
   // Haiku 5.5, not a model.
   const bare = (id) => String(id).replace(/>100k$/, '').replace(/\[[^\]]*\]$/, '').replace(/-\d{8}$/, '');

   // spend-7: one ended task's main-session spend — the parent's half of every
   // stage bucket hooks/leave.js wrote, the agents' `subagents` half left out —
   // keyed by the model · effort that wrote the most output. `?` is an entry
   // written before leave.js recorded effort. `also` names every other
   // model · effort the same task ran on, so a task that switched mid-way is
   // not read as pure. Null for an entry not ended, with no spend, or whose
   // main session made no request of its own.
   function mainOf(data) {
       if (!data || !data.ended || !data.spend || typeof data.spend !== 'object' || Array.isArray(data.spend)) return null;
       const weight = new Map();
       const unpriced = new Set();
       let usd = 0;
       let requests = 0;
       for (const stage of Object.keys(data.spend)) {
           const seen = registry.spendOf(data, stage);
           if (!seen) continue;
           if (Number.isFinite(seen.requests)) requests += seen.requests;
           const effort = typeof seen.effort === 'string' && seen.effort ? seen.effort : '?';
           const cost = prices.costOf(seen.models);
           usd += cost.usd;
           for (const id of cost.unpriced) unpriced.add(id);
           for (const [id, t] of Object.entries(seen.models)) {
               const key = bare(id) + ' · ' + effort;
               const out = t && Number.isFinite(t.output) ? t.output : 0;
               weight.set(key, (weight.get(key) || 0) + out);
           }
       }
       if (!requests || !weight.size) return null;
       const keys = [...weight.keys()].sort((a, b) => weight.get(b) - weight.get(a) || a.localeCompare(b));
       return { key: keys[0], also: keys.slice(1), usd, requests, unpriced: [...unpriced].sort() };
   }

   // Every ended task under every root, as a row; `skipped` counts the ended
   // ones mainOf had nothing for, so the table states its own denominator.
   function mainRowsOf(roots) {
       const rows = [];
       let skipped = 0;
       for (const root of roots || []) {
           const { entries } = registry.readAll(root, { shelf: true });
           for (const { sessionId, data } of entries) {
               if (!data || !data.ended) continue;
               const m = mainOf(data);
               if (!m) {
                   skipped += 1;
                   continue;
               }
               rows.push({
                   sessionId, root,
                   task: typeof data.task === 'string' && data.task ? data.task : '—',
                   at: typeof data.ended.at === 'string' ? data.ended.at : '',
                   ...m,
               });
           }
       }
       rows.sort((a, b) => a.key.localeCompare(b.key) || a.at.localeCompare(b.at));
       return { rows, skipped };
   }

   // One group per model · effort: how many tasks, their total, the median and
   // the mean task.
   function groupsOf(rows) {
       const by = new Map();
       for (const r of rows || []) {
           if (!by.has(r.key)) by.set(r.key, []);
           by.get(r.key).push(r);
       }
       return [...by.keys()].sort().map((key) => {
           const list = by.get(key);
           const total = list.reduce((n, r) => n + r.usd, 0);
           return { key, tasks: list.length, total, median: spend.median(list.map((r) => r.usd)), mean: total / list.length };
       });
   }

   function mainText(roots, via) {
       const { rows, skipped } = mainRowsOf(roots);
       const groups = ['model · effort\ttasks\ttotal\tmedian\tmean'];
       for (const g of groupsOf(rows)) groups.push([g.key, g.tasks, usd(g.total), usd(g.median), usd(g.mean)].join('\t'));
       const tasks = ['model · effort\ttask\tsession\tended\trequests\tmain\talso\tunpriced'];
       for (const r of rows) {
           tasks.push([
               r.key, r.task, r.sessionId.slice(0, 8), r.at.slice(0, 10) || '—', r.requests, usd(r.usd),
               r.also.length ? r.also.join(', ') : '—',
               r.unpriced.length ? r.unpriced.join(',') : '—',
           ].join('\t'));
       }
       return 'roots (' + via + '): ' + (roots.length ? roots.join(', ') : '(none found)') + '\n'
           + rows.length + ' ended tasks priced, ' + skipped + ' ended with no main-session spend\n\n'
           + 'main session by model · effort\n' + groups.join('\n') + '\n\n'
           + 'tasks\n' + tasks.join('\n');
   }
   ```

   In `scripts/spend.js`, replace the first two lines of `main(argv)` with:

   ```js
       const { root: overrideRoot, main: mainOnly } = parseArgs(argv);
       const { roots, via } = resolveRoots(overrideRoot);
       if (mainOnly) return { text: mainText(roots, via) };
   ```

   In `scripts/spend.js`, replace `module.exports = { main, resolveRoots, parseArgs };` with:

   ```js
   module.exports = { main, resolveRoots, parseArgs, mainOf, mainRowsOf, groupsOf };
   ```

4. 跑它，看它通過：

   ```
   node --test tests/spend-by-model.test.js
   node --test tests/spend.test.js
   ```

   兩個都綠；`tests/spend.test.js` 不改一行。再用真資料看一次：`node scripts/spend.js --main`，確認印出兩張表。

5. Commit：

   ```
   git add scripts/spend.js tests/spend-by-model.test.js
   git commit -m "feat: spend.js --main groups ended tasks' main-session spend by model and effort"
   ```

## Task 3: pane 的主控列

**Files:**
- Modify: `hooks/pane-agents.ts:139-195` — `agentSpend(text, main = false)`：`main` 時略過 `isSidechain` 行
- Modify: `hooks/pane-status.ts` — `StatusInput.main`；`mainRow`；`statusRows` 把它接在 task 區塊尾
- Modify: `hooks/pane.ts` — `Seen.main`、`mainOf`、`look()` 與 `tick()` 帶 `main`、Pane 的 `StatusInput` 傳 `main`；改前讀 `look()`（`hooks/pane.ts:606-624`）、`agentsOf` 找 projects 目錄的寫法（`hooks/pane.ts:352-374`）、`Seen`（`hooks/pane.ts:32-62`）、Pane 的 `StatusInput`（`hooks/pane.ts:863-881`）
- Read: `tests/pane-spend.test.js` — `statusRows` 的 base 輸入與列文字取法（`tests/pane-spend.test.js:39-43`），不改
- Test: `tests/pane-main-spend.test.js`

**Interfaces:**
- Consumes: `agentSpend`、`spendLabel`、`Spend = { peak: number; usd: number | null; written: number }`（`hooks/pane-agents.ts:142-195`）
- Produces:
  - `agentSpend(text: string, main?: boolean): Spend | null`，`main` 為 true 時不算 `isSidechain === true` 的行；不給時行為不變
  - `StatusInput.main?: { model: string | null; effort: string | null; spend: Spend | null }`；有 model 或 spend 時，task 區塊最後一列是 `main · <model 或 ?>[ · <effort>]<spendLabel(spend)>`

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:455).

1. 寫失敗的測試。

   In `tests/pane-main-spend.test.js`, write the whole file:

   ```js
   'use strict';
   // spend-7: the main session's own row on the Pane — its model, its effort and
   // what its transcript spent, in the label an agent row ends with.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { pathToFileURL } = require('node:url');

   const load = (f) => import(pathToFileURL(path.join(__dirname, '..', 'hooks', f)).href);
   const line = (rid, write, extra) => JSON.stringify(Object.assign({ type: 'assistant', requestId: rid,
       message: { model: 'claude-opus-5-5', usage: { input_tokens: 0, cache_creation_input_tokens: write, cache_read_input_tokens: 0, output_tokens: 0 } } }, extra || {}));
   const NOW = Date.parse('2026-11-14T00:00:00.000Z');
   const base = { id: 'f0a58f35-ae39-4954-89d6-e0b9129a4082', entry: { task: 't', stage: 'build', active: true, route: ['build'] }, others: [], plan: null, cols: 80, room: 80, now: NOW };
   const text = (r) => r.segs.map((s) => s.text).join('');

   test('agentSpend with main set leaves an agent\'s sidechain lines out; without it, as before', async () => {
       const { agentSpend } = await load('pane-agents.ts');
       const t = [line('a', 100000), line('b', 400000, { isSidechain: true })].join('\n');
       assert.deepEqual(agentSpend(t, true), { peak: 100000, usd: 0.5, written: 100000 });
       assert.equal(agentSpend(t).peak, 400000);
   });

   test('the task block ends with the main row: model, effort and the agent row\'s spend label', async () => {
       const { statusRows } = await load('pane-status.ts');
       const spend = { peak: 214000, usd: 2.5, written: 1000000 };
       const rows = statusRows({ ...base, main: { model: 'opus 5.5', effort: 'medium', spend } }).filter((r) => r.block === 'task' && r.segs.length).map(text);
       assert.ok(rows[rows.length - 1].endsWith('main · opus 5.5 · medium · ctx 214k · $2.50 ♻×4.7'), rows.join('\n'));
   });

   test('no main, or one with neither a model nor a spend, draws no main row; a model alone draws it bare', async () => {
       const { statusRows } = await load('pane-status.ts');
       for (const main of [undefined, { model: null, effort: 'medium', spend: null }]) {
           const rows = statusRows({ ...base, main }).map(text);
           assert.ok(!rows.some((r) => r.includes('main ·')), rows.join('\n'));
       }
       const bare = statusRows({ ...base, main: { model: 'fable 5.2', effort: null, spend: null } }).map(text);
       assert.ok(bare.some((r) => r.endsWith('main · fable 5.2')), bare.join('\n'));
   });
   ```

2. 跑它，看它失敗：

   ```
   node --test tests/pane-main-spend.test.js
   ```

   預期第一個測試 `peak` 是 400000 而非 100000，後兩個找不到 `main ·` 列。接著 `git add tests/pane-main-spend.test.js`。

3. 寫實作。

   In `hooks/pane-agents.ts`, replace the comment and signature above `agentSpend` (lines 139-143) with:

   ```ts
   // peak: the largest single request's context (input + cache read + cache
   // write); usd: what the requests cost, null when one is unpriced; written:
   // every request's cache writes added up. `main` reads the main session's own
   // transcript (spend-7): an agent's sidechain line there is the agent's, not its.
   export type Spend = { peak: number; usd: number | null; written: number }
   export function agentSpend(text: string, main = false): Spend | null {
   ```

   In `hooks/pane-agents.ts`, inside `agentSpend`, replace `if (e.type !== 'assistant') continue` with:

   ```ts
       if (e.type !== 'assistant') continue
       if (main && e.isSidechain === true) continue
   ```

   In `hooks/pane-status.ts`, replace `import type { AgentNode } from './pane-agents.ts'` (line 9) with:

   ```ts
   import type { AgentNode, Spend } from './pane-agents.ts'
   ```

   In `hooks/pane-status.ts`, in `StatusInput`, after the `version?: string | null` field, add:

   ```ts
     // spend-7: the main session itself — its model alias and effort as the band has them (hooks/pane.ts), and what its
     // own transcript spent (hooks/pane-agents.ts agentSpend, sidechain left out); absent, or neither a model nor a spend, draws no row.
     main?: { model: string | null; effort: string | null; spend: Spend | null }
   ```

   In `hooks/pane-status.ts`, after `taskBlock` and before `tasksBlock`, add:

   ```ts
   // spend-7: the main session's row, last in the task block — `main · opus 5.5 · medium · ctx 214k · $2.50` — ending
   // in the label an agent row ends with (spendLabel), so the main session and its agents read alike.
   function mainRow(main: StatusInput['main'], inner: number): Row[] {
     if (!main || (!main.model && !main.spend)) return []
     const text = `main · ${main.model || '?'}${main.effort ? ` · ${main.effort}` : ''}${main.spend ? spendLabel(main.spend) : ''}`
     return [row('task', dim(cut(text, inner)))]
   }
   ```

   In `hooks/pane-status.ts`, in `statusRows`, replace `const blocks: Row[][] = [taskBlock(entry, inner, !!folded.route)]` with:

   ```ts
     const blocks: Row[][] = [[...taskBlock(entry, inner, !!folded.route), ...mainRow(input.main, inner)]]
   ```

4. 跑它，看它通過：

   ```
   node --test tests/pane-main-spend.test.js
   node --test tests/pane-spend.test.js tests/pane-status.test.js tests/pane-agents.test.js
   ```

   全綠；後三個不改一行。

5. 接上 `hooks/pane.ts`。

   In `hooks/pane.ts`, in the `Seen` type, after `effort: string | null`, add:

   ```ts
     // spend-7: what the main session's own transcript spent (mainOf), null before it has a request or while it cannot be read.
     main?: Spend | null
   ```

   In `hooks/pane.ts`, after the `agentsOf` function, add:

   ```ts
   // spend-7: the main session's own transcript, <configDir>/projects/<slug>/<id>.jsonl, priced by
   // hooks/pane-agents.ts agentSpend with the sidechain left out. `$.fs.read` takes a file whole and a long
   // session's transcript runs to megabytes, so it is read again only when it moved and MAIN_POLL_MS has passed.
   const MAIN_POLL_MS = 15000
   async function mainOf($: EngineInterface, entry: Entry, id: string, cache: Cache): Promise<Spend | null> {
     try {
       const key = `main:${id}`
       const known = cache.get(key)
       let file = known && typeof known.value === 'string' ? known.value : ''
       if (!file) {
         if (known && Date.now() - Number(known.stamp) < SUB_RETRY_MS) return null
         const projects = `${await configDirOf($, entry)}/projects`
         if (await $.fs.exists(projects)) {
           for (const dir of await $.fs.list(projects)) {
             const at = `${projects}/${dir.name}/${id}.jsonl`
             if (await $.fs.exists(at)) {
               file = at
               break
             }
           }
         }
         cache.set(key, { stamp: String(Date.now()), value: file })
         if (!file) return null
       }
       const stat = await $.fs.stat(file)
       const moved = `${stat.mtimeMs}:${stat.size}`
       const hit = cache.get(file)
       const [was, readAt] = hit ? hit.stamp.split('@') : ['', '0']
       if (hit && (was === moved || Date.now() - Number(readAt) < MAIN_POLL_MS)) return (hit.value as Spend | null) ?? null
       const value = agentSpend(String(await $.fs.read(file)), true)
       cache.set(file, { stamp: `${moved}@${Date.now()}`, value })
       return value
     } catch {
       return null
     }
   }
   ```

   In `hooks/pane.ts`, in `look()`, after `const agents = await agentsOf($, entry, id, found.root, cache, logged)`, add:

   ```ts
     const main = await mainOf($, entry, id, cache)
   ```

   In `hooks/pane.ts`, in the same function's final `return { id, entry, init: false, ... }`, add `main,` after `agents,`:

   ```ts
     return { id, entry, init: false, others, pending, context, limits, plan, remote, probe, agents, main, shells: [], station, pkey, todos, model, effort: null, lang: 'zh', root: found.root }
   ```

   In `hooks/pane.ts`, in `tick()`, replace the `const now = JSON.stringify([...])` line with:

   ```ts
       const now = JSON.stringify([next.entry, next.others, next.context, next.limits, next.plan, next.remote, next.probe, next.agents, next.main ?? null, next.shells, next.station, next.pkey, next.todos, next.model, next.effort, next.lang, minute, second])
   ```

   In `hooks/pane.ts`, in the Pane's `const input: StatusInput = { ... }`, after `version,`, add:

   ```ts
         main: { model: seen.model, effort: seen.effort, spend: seen.main ?? null },
   ```

   In `tests/pane-main-spend.test.js`, append:

   ```js
   test('hooks/pane.ts reads the main transcript with the sidechain left out and hands the Pane its main row', () => {
       const src = fs.readFileSync(path.join(__dirname, '..', 'hooks', 'pane.ts'), 'utf8');
       assert.match(src, /agentSpend\(String\(await \$\.fs\.read\(file\)\), true\)/);
       assert.match(src, /main: \{ model: seen\.model, effort: seen\.effort, spend: seen\.main \?\? null \}/);
       assert.match(src, /const MAIN_POLL_MS = 15000/);
   });
   ```

   ```
   node --test tests/pane-main-spend.test.js tests/pane.test.js
   ```

   全綠。之後在真 session 開 pane 看一眼 task 區塊尾有 `main · ...$` 列（verify 的截圖會再看一次）。

6. Commit：

   ```
   git add hooks/pane-agents.ts hooks/pane-status.ts hooks/pane.ts tests/pane-main-spend.test.js
   git commit -m "feat: the pane draws a main-session row with model, effort and spend"
   ```

## Coverage

| promise | task |
|---|---|
| pane 出現主控列並顯示其模型與金額，沿用 `agentSpend`（`hooks/pane-agents.ts:143`）與 `spendLabel`。 | Task 3 |
| script 檢視（`scripts/spend.js`）列出已結束 task 的主控花費，依 model 加 effort 分組，兩個分別用兩種主控跑的 task 可以直接並排比較。 | Task 1（effort 落進 spend 桶）、Task 2（`--main` 表） |
