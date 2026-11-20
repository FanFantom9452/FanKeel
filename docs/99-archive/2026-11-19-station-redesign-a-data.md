---
status: current
task: task-20261119T031644
---

# station 版面重新設計 — A data Implementation Plan

**Goal:** session 結束時，registry 的 `spend[stage].subagents` 多帶每種 agent 類型的花費（`types`）與每次派工的花費（`dispatches`），transcript 不在之後也能做跨版本、跨任務比較。
**Architecture:** `lib/usage.js` 的 `agentsOf` 已經逐一讀每個 agent 檔、用同一組 stage 窗分桶；在同一輪裡順手查出該檔的類型（`.meta.json` 或 workflow run 檔，經 `agentTypeKey` 正規化）並用 `lib/prices.js` 的 `costOf` 計價，掛到每個 stage 桶的 `types`、`dispatches`。`hooks/leave.js` 的 `stageSpend` 把這兩個欄位原樣抄進 `spend[stage].subagents`。不多讀一次 transcript，`registry.spendOf`、`lib/spend.js` `rowFor`、`lib/station.js` 只讀 `models`，形狀不動。
**Tech Stack:** Node >= 22.13（`package.json` `engines`），CommonJS，`node:test`；沒有新相依。
**Spec:** [2026-11-19-station-redesign-design.md](2026-11-19-station-redesign-design.md)
**Planned at:** cd81a774d

## Global Constraints

- `lib/*.js` 是純函式、直接測；`lib/` 不得 require `scripts/` 或 `hooks/`（CONTRIBUTING.md 第 20 行）。`lib/prices.js` 不 require 任何檔，`lib/usage.js` require 它不會成環。
- 每個 hook 在每條路徑都 exit 0、不寫 stdout（CONTRIBUTING.md 第 22 行；`hooks/leave.js` 第 20–21 行）。`main()` 的 `registry.update` 已包在 try 裡，不要拿掉。
- 每個 export 的名字都要有 importer；新檔要先 `git add` 才看得到（CONTRIBUTING.md 第 24 行，`tests/source.test.js`）。新 export：`DISPATCH_CAP` 由 `tests/spend-types.test.js` import。
- 測試用 `node --test`，暫存資料夾一律經 `tests/tmp.js`（`tmp('<prefix>')`），不用 `os.tmpdir()` 自己開。
- 沒有新相依、沒有新 hook 檔（CONTRIBUTING.md 第 41 行）。
- 版號只用 `scripts/version.js` 動（CONTRIBUTING.md 第 29 行）；這組不 bump，落地時由主 session 處理。
- 共用介面形狀照 index 一字不改：`types` = `{ [agentType]: { usd, n, models: { [model]: { input, output, cacheRead, cacheWrite } } } }`；`dispatches` = `Array<{ type, model: string|null, usd, ms: number|null }>`，依 usd 由大到小，最多 `DISPATCH_CAP` = 40 筆；沒有類型是 `'unknown'`。`cacheWrite` 是 token 數，等於 `cacheWrite5m + cacheWrite1h`。
- 「一次派工」在這裡是一個 agent 檔在一個 stage 窗裡的那一段：一次 Workflow 派出的每個 agent 各是一列；同一個 agent 跨兩個窗就在兩個桶各一列，金額各算各的，所以每個桶 `dispatches` 的 usd 加總（截斷前）等於 `types` 的 usd 加總。
- 縮排 4 格、`'use strict'`、單引號，照 `lib/usage.js` 與 `tests/leave.test.js` 現有寫法。

## Risks

- `agentsOf` 每個 stage 桶多了 `types`、`dispatches`，會出現在 `summariseTree(...).usage.subagents.stages`；若哪個測試對整個桶做 `deepEqual` 就會紅 — Task 1 — 先跑 `grep -rn "subagents.stages\|staged.stages\|\.stages\.[a-z]*\b[^.]" tests/usage.test.js tests/dispatches.test.js tests/record.test.js tests/pane.test.js`，計畫撰寫時看到的都只比 `.models`（`tests/usage.test.js:184`、`:212`），有比整桶的就改成比 `.models` 以外另加斷言而不是改形狀。
- Workflow agent 檔旁可能沒有 `.meta.json`，類型只在 run 檔的 `workflow_agent.agentType` — Task 1 — 測試夾具裡的 workflow agent 刻意不放 meta，斷言它讀成 `reviewer`。
- `costOf` 對 `billedAs` 產生的 `>100k` 價目列依 `rateFor` 退回同家族價，和 `lib/station.js:765` 為 stage 曲線計價用的是同一個函式 — Task 1 — 不另寫計價，直接用 `costOf(bucket.models).usd`。
- `hooks/leave.js` 在寫入前刪掉 `d.usage.subagents.stages`；`types`、`dispatches` 掛在 `stageSpend` 建的新物件上，靠的是同一個引用不被 delete 碰到（`hooks/leave.js` 第 139–147 行註解）— Task 2 — 測試斷言 `d.usage.subagents.stages === undefined` 而 `d.spend.build.subagents.types` 仍在。

## Task 1: agentsOf 每個 stage 桶帶 types 與 dispatches

**Files:**
- Modify: `lib/usage.js` — 加 `DISPATCH_CAP`、`fileTypeOf`、`addTypeTokens`，改 `agentsOf` 的迴圈，export `DISPATCH_CAP`
- Read: `lib/prices.js` — `costOf(models) → { usd, priced, unpriced, estimated }`
- Read: `tests/tmp.js` — `tmp(prefix) → dir`
- Test: `tests/spend-types.test.js`

**Interfaces:**
- Consumes: none
- Produces: `usage.agentsOf(transcriptPath, { stages })` 的 `out.stages[stage]` = `{ requests, models, types, dispatches }`，`types`、`dispatches` 形狀見 Global Constraints；`usage.DISPATCH_CAP` = 40

**Dispatch:** implementer, opus, high — class architectural 的 floor（profile 的 dispatchFor 解出 opus、high）。

1. Write the failing test。建立 `tests/spend-types.test.js`：

   In `tests/spend-types.test.js`, the whole file:

   ```js
   'use strict';
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const usage = require('../lib/usage.js');
   const { costOf } = require('../lib/prices.js');
   const tmp = require('./tmp.js');

   // spend-types (design 2026-11-19 §6): what each agent type and each
   // dispatch cost, per stage window, so the figure outlives the transcript.
   const WINDOWS = [
       { stage: 'survey', from: -Infinity, to: 3000 },
       { stage: 'build', from: 3000, to: Infinity },
   ];

   const line = (requestId, at, model, u) => JSON.stringify({
       type: 'assistant', isSidechain: true, requestId, timestamp: new Date(at).toISOString(), message: { model, usage: u },
   }) + '\n';

   const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-12, a + ' != ' + b);

   // One session directory: an implementer (Agent tool, meta says
   // `fankeel:fankeel-implementer`) in survey; in build another implementer
   // (meta says bare `implementer`), an agent with no meta at all, and a
   // Workflow reviewer whose type is only in the run file.
   function session() {
       const base = tmp('fankeel-spend-types-');
       const transcript = path.join(base, 't.jsonl');
       fs.writeFileSync(transcript, JSON.stringify({
           type: 'assistant', requestId: 'p1', timestamp: new Date(1000).toISOString(),
           message: { model: 'claude-sonnet-5', usage: { input_tokens: 1, output_tokens: 1 } },
       }) + '\n');
       const sub = path.join(base, 't', 'subagents');
       fs.mkdirSync(path.join(sub, 'workflows', 'run1'), { recursive: true });
       fs.mkdirSync(path.join(base, 't', 'workflows'), { recursive: true });
       fs.writeFileSync(path.join(sub, 'agent-aaaa.jsonl'), [
           line('a1', 1500, 'claude-opus-5', { input_tokens: 100, output_tokens: 200,
               cache_creation: { ephemeral_5m_input_tokens: 10, ephemeral_1h_input_tokens: 5 } }),
           line('a2', 1600, 'claude-opus-5', { input_tokens: 1, output_tokens: 1 }),
       ].join(''));
       fs.writeFileSync(path.join(sub, 'agent-aaaa.meta.json'), JSON.stringify({ agentType: 'fankeel:fankeel-implementer' }));
       fs.writeFileSync(path.join(sub, 'agent-bbbb.jsonl'), line('b1', 3500, 'claude-opus-5', { input_tokens: 10, output_tokens: 10 }));
       fs.writeFileSync(path.join(sub, 'agent-bbbb.meta.json'), JSON.stringify({ agentType: 'implementer' }));
       fs.writeFileSync(path.join(sub, 'agent-cccc.jsonl'), line('c1', 3600, 'claude-opus-5', { input_tokens: 1, output_tokens: 1 }));
       fs.writeFileSync(path.join(sub, 'workflows', 'run1', 'agent-dddd.jsonl'),
           line('d1', 3700, 'claude-sonnet-5', { input_tokens: 1000, output_tokens: 1000 }));
       fs.writeFileSync(path.join(base, 't', 'workflows', 'run1.json'), JSON.stringify({
           runId: 'run1', workflowName: 'w',
           workflowProgress: [{ type: 'workflow_agent', agentId: 'dddd', agentType: 'fankeel-reviewer', model: 'sonnet' }],
       }));
       return { base, transcript };
   }

   test('each stage bucket carries the cost of every agent type that ran in it', () => {
       const { transcript } = session();
       const out = usage.agentsOf(transcript, { stages: WINDOWS });
       const survey = out.stages.survey;
       assert.deepEqual(Object.keys(survey.types), ['implementer'], 'fankeel:fankeel-implementer is normalised by agentTypeKey');
       assert.equal(survey.types.implementer.n, 1);
       assert.deepEqual(survey.types.implementer.models,
           { 'claude-opus-5': { input: 101, output: 201, cacheRead: 0, cacheWrite: 15 } },
           'cacheWrite is the 5m and 1h writes summed');
       close(survey.types.implementer.usd, costOf(survey.models).usd);

       const build = out.stages.build;
       assert.deepEqual(Object.keys(build.types).sort(), ['implementer', 'reviewer', 'unknown'],
           'a workflow agent reads its type off the run file; no meta at all is unknown');
       assert.equal(build.types.implementer.n, 1);
       const sum = Object.values(build.types).reduce((n, t) => n + t.usd, 0);
       close(sum, costOf(build.models).usd);
   });

   test('each stage bucket lists its dispatches dearest first', () => {
       const { transcript } = session();
       const out = usage.agentsOf(transcript, { stages: WINDOWS });
       assert.deepEqual(out.stages.build.dispatches.map((d) => d.type), ['reviewer', 'implementer', 'unknown']);
       const [first] = out.stages.build.dispatches;
       assert.equal(first.model, 'claude-sonnet-5');
       assert.equal(first.ms, 0, 'a one-line agent spans no time');
       const [only] = out.stages.survey.dispatches;
       assert.deepEqual(Object.keys(only).sort(), ['ms', 'model', 'type', 'usd']);
       assert.equal(only.type, 'implementer');
       assert.equal(only.ms, 100);
       close(only.usd, out.stages.survey.types.implementer.usd);
   });

   test('dispatches stop at DISPATCH_CAP while types still count every agent', () => {
       const base = tmp('fankeel-spend-types-');
       const transcript = path.join(base, 't.jsonl');
       fs.writeFileSync(transcript, '');
       const sub = path.join(base, 't', 'subagents');
       fs.mkdirSync(sub, { recursive: true });
       const many = usage.DISPATCH_CAP + 1;
       for (let i = 0; i < many; i++) {
           const id = (0x100 + i).toString(16);
           fs.writeFileSync(path.join(sub, 'agent-' + id + '.jsonl'),
               line('r' + id, 3500 + i, 'claude-opus-5', { input_tokens: 10 + i, output_tokens: 1 }));
           fs.writeFileSync(path.join(sub, 'agent-' + id + '.meta.json'), JSON.stringify({ agentType: 'fankeel-implementer' }));
       }
       const build = usage.agentsOf(transcript, { stages: WINDOWS }).stages.build;
       assert.equal(usage.DISPATCH_CAP, 40);
       assert.equal(build.dispatches.length, 40);
       assert.equal(build.types.implementer.n, many);
       for (let i = 1; i < build.dispatches.length; i++) {
           assert.ok(build.dispatches[i - 1].usd >= build.dispatches[i].usd, 'sorted by usd, largest first');
       }
   });

   test('without stage windows agentsOf keeps the shape it always had', () => {
       const { transcript } = session();
       const out = usage.agentsOf(transcript);
       assert.deepEqual(Object.keys(out).sort(), ['agents', 'models', 'requests', 'wallMs']);
   });
   ```

2. Run it and watch it fail：

   ```
   node --test tests/spend-types.test.js
   ```

   預期前三個測試失敗（`survey.types` 是 undefined、`usage.DISPATCH_CAP` 是 undefined），第四個通過。

3. Write the minimal implementation。

   In `lib/usage.js`, below `const { readObject: readJson } = require('./json.js');` (line 22), add:

   ```js
   const { costOf } = require('./prices.js');
   ```

   In `lib/usage.js`, directly above the comment block that opens `// \`opts.stages\` is forwarded to each agent's own \`summarise\`` (just before `function agentsOf`), add:

   ```js
   // spend-types (design 2026-11-19 §6): at most this many dispatch rows in one
   // stage bucket, the dearest kept, so one wide fan-out cannot swell the
   // registry entry; `types` still sums every agent.
   const DISPATCH_CAP = 40;

   // One agent file's type. A Workflow agent's is on its run file's
   // `workflow_agent` row — the row `dispatchesOf` reads — since its own
   // `.meta.json` may not exist; anything else reads the `.meta.json` beside
   // it. Both go through `agentTypeKey`, so no type at all is `unknown`.
   function fileTypeOf(file, runs) {
       const parent = path.dirname(file);
       if (path.basename(path.dirname(parent)) === 'workflows') {
           const r = runs.get(path.basename(parent));
           const p = r ? r.agents.get(path.basename(file, '.jsonl').slice('agent-'.length)) : null;
           if (p && typeof p.agentType === 'string' && p.agentType.trim()) return agentTypeKey(p.agentType);
       }
       return agentTypeOf(file);
   }

   // The token map the station's review reads per type: the two cache-write
   // kinds summed into one `cacheWrite`, as `lib/spend.js`'s `priceModel`
   // reports them.
   function addTypeTokens(into, models) {
       for (const [id, m] of Object.entries(models || {})) {
           const t = into[id] || (into[id] = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 });
           t.input += m.input || 0;
           t.output += m.output || 0;
           t.cacheRead += m.cacheRead || 0;
           t.cacheWrite += (m.cacheWrite5m || 0) + (m.cacheWrite1h || 0);
       }
   }
   ```

   In `lib/usage.js`, replace the whole of `function agentsOf(transcriptPath, opts) { … }` (lines 350–373 at cd81a774d) with:

   ```js
   function agentsOf(transcriptPath, opts) {
       const dir = sessionDirOf(transcriptPath);
       if (!dir) return null;
       const stages = Array.isArray(opts && opts.stages) && opts.stages.length ? opts.stages : null;
       const out = { agents: 0, requests: 0, models: {}, wallMs: 0 };
       const perStage = {};
       // Only with windows: the run files are read for a Workflow agent's
       // type, and nothing without windows needs a type.
       const runs = stages ? runsOf(dir) : null;
       for (const file of agentFiles(dir)) {
           const seen = summarise(file, stages ? { sidechain: true, stages } : { sidechain: true });
           if (!seen) continue;
           out.agents += 1;
           out.requests += seen.usage.requests;
           addModels(out.models, seen.usage.models);
           const span = spanOf(file);
           if (span) out.wallMs += span.last - span.first;
           const type = stages ? fileTypeOf(file, runs) : null;
           for (const [name, bucket] of Object.entries(seen.usage.stages || {})) {
               const t = perStage[name] || (perStage[name] = { requests: 0, models: {}, types: {}, dispatches: [] });
               t.requests += bucket.requests;
               addModels(t.models, bucket.models);
               // The share of this agent that fell in this window, priced by
               // the same `costOf` lib/station.js prices the stage curve with.
               const usd = costOf(bucket.models).usd;
               const ty = t.types[type] || (t.types[type] = { usd: 0, n: 0, models: {} });
               ty.usd += usd;
               ty.n += 1;
               addTypeTokens(ty.models, bucket.models);
               t.dispatches.push({ type, model: seen.model || null, usd, ms: span ? span.last - span.first : null });
           }
       }
       if (!out.agents) return null;
       for (const t of Object.values(perStage)) {
           t.dispatches.sort((a, b) => b.usd - a.usd);
           if (t.dispatches.length > DISPATCH_CAP) t.dispatches.length = DISPATCH_CAP;
       }
       if (Object.keys(perStage).length) out.stages = perStage;
       return out;
   }
   ```

   In `lib/usage.js`, in `module.exports`, change the last line `agentTypeKey, agentTypeOf,` to:

   ```js
       agentTypeKey, agentTypeOf, DISPATCH_CAP,
   ```

4. Run it and watch it pass：

   ```
   node --test tests/spend-types.test.js tests/usage.test.js tests/dispatches.test.js
   ```

   四個新測試全過；`tests/usage.test.js`、`tests/dispatches.test.js` 照舊全過（它們只比 `.models`，見 Risks 第一點）。

5. Commit：

   ```
   git add lib/usage.js tests/spend-types.test.js
   git commit -m "feat(usage): per-stage agent types and dispatches in agentsOf"
   ```

## Task 2: leave.js 把 types 與 dispatches 寫進 registry spend

**Files:**
- Modify: `hooks/leave.js` — `stageSpend` 抄 `types`、`dispatches` 到 `spend[stage].subagents`，改上方註解
- Modify: `docs/90-agent/reference/registry.md` — `spend` 條目寫明兩個新欄位
- Read: `lib/registry.js` — `spendOf(data, stage)`、`readSession`、`writeSession`、`ensureLayout`，不改
- Read: `lib/prices.js` — `costOf`
- Read: `tests/leave.test.js` — `run()` 與 `fixtureWithClock()` 的寫法，照抄夾具樣式
- Test: `tests/spend-types.test.js`

**Interfaces:**
- Consumes: `usage.agentsOf(transcriptPath, { stages })` 的 `out.stages[stage].types`、`.dispatches`（Task 1）
- Produces: registry 條目的 `spend[stage].subagents.types`、`spend[stage].subagents.dispatches`，形狀照 index `## 共用介面`；`requests`、`models` 不變

**Dispatch:** implementer, opus, high — class architectural 的 floor（profile 的 dispatchFor 解出 opus、high）。

1. Write the failing test。在 `tests/spend-types.test.js` 檔頭的 require 之後加 hook 需要的 require 與 runner，檔尾加一個測試。

   In `tests/spend-types.test.js`, below `const tmp = require('./tmp.js');`, add:

   ```js
   const { execFileSync } = require('node:child_process');
   const registry = require('../lib/registry.js');

   const HOOK = path.join(__dirname, '..', 'hooks', 'leave.js');
   const SID = 'bbbbbbbb-2222-4222-8222-222222222222';

   function runLeave(payload, claudeDir) {
       return execFileSync(process.execPath, [HOOK], {
           input: JSON.stringify(payload),
           env: { ...process.env, CLAUDE_CONFIG_DIR: claudeDir },
           encoding: 'utf8',
       });
   }
   ```

   In `tests/spend-types.test.js`, at the end of the file, add:

   ```js
   test('leave writes types and dispatches into spend and keeps every older field', () => {
       const { base, transcript } = session();
       const cfg = path.join(base, 'cfg');
       const root = path.join(base, 'ws');
       fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
       registry.ensureLayout(root);
       registry.writeSession(root, SID, { task: 'types', stage: 'build', route: ['survey', 'build'], active: true,
           claims: [], started: new Date().toISOString(), updated: new Date().toISOString(), configDir: cfg,
           clock: { survey: [1000, 2000], build: [3000, 4000] } });
       const out = runLeave({ session_id: SID, transcript_path: transcript, cwd: root, reason: 'clear', hook_event_name: 'SessionEnd' }, cfg);
       assert.equal(out, '', 'a SessionEnd hook says nothing');
       const d = registry.readSession(root, SID);

       const build = d.spend.build.subagents;
       assert.deepEqual(Object.keys(build.types).sort(), ['implementer', 'reviewer', 'unknown']);
       assert.deepEqual(build.dispatches.map((x) => x.type), ['reviewer', 'implementer', 'unknown']);
       assert.equal(build.requests, 3, 'requests and models are what they were');
       assert.deepEqual(d.spend.survey.subagents.models,
           { 'claude-opus-5': { input: 101, output: 201, cacheRead: 0, cacheWrite5m: 10, cacheWrite1h: 5 } });
       const sum = Object.values(build.types).reduce((n, t) => n + t.usd, 0);
       close(sum, costOf(build.models).usd);

       assert.ok(registry.spendOf(d, 'build'), 'spendOf still finds the stage');
       assert.equal(d.usage.subagents.stages, undefined, 'the buckets are still cleared from usage');
   });
   ```

2. Run it and watch it fail：

   ```
   node --test tests/spend-types.test.js
   ```

   預期新測試在 `Object.keys(build.types)` 失敗（`types` 是 undefined），Task 1 的四個照舊通過。

3. Write the minimal implementation。

   In `hooks/leave.js`, in `stageSpend`, replace the loop

   ```
   for (const [stage, bucket] of Object.entries(theirs || {})) {
       const at = spend[stage] || (spend[stage] = { requests: 0, models: {} });
       at.subagents = { requests: bucket.requests, models: bucket.models };
   }
   ```

   with, in `hooks/leave.js`:

   ```js
       for (const [stage, bucket] of Object.entries(theirs || {})) {
           const at = spend[stage] || (spend[stage] = { requests: 0, models: {} });
           at.subagents = { requests: bucket.requests, models: bucket.models };
           // spend-types (design 2026-11-19 §6): what each agent type and each
           // dispatch cost in this window, priced by lib/usage.js `agentsOf`.
           // The transcript is gone after a while; these are what the
           // station's review compares across versions and tasks.
           if (bucket.types) at.subagents.types = bucket.types;
           if (bucket.dispatches) at.subagents.dispatches = bucket.dispatches;
       }
   ```

   In `hooks/leave.js`, in the comment above `function stageSpend`, replace the sentence that begins `` // `spend[stage]` carries the parent's own `{requests, models}` `` through `` // `usage.subagents` also carries for the whole session. `` with:

   ```js
   // `spend[stage]` carries the parent's own `{requests, models}` — and its
   // `effort` where the transcript said one (spend-7) — and, when agents
   // ran in that stage, a `subagents` sub-object of that same pair plus
   // `types` and `dispatches` (spend-types) — not the `agents` count or the
   // `wallMs` that `usage.subagents` also carries for the whole session.
   ```

   In `docs/90-agent/reference/registry.md`, in the `spend` bullet, replace the three whole lines that begin `` de-duplicates a `requestId`. `subagents` is `{ requests, models }` too, and `` through `` bucket their transcripts, so a stage's real cost is the two added. A stage `` (lines 313–315 at cd81a774d) with:

   ```md
     de-duplicates a `requestId`. `subagents` is `{ requests, models, types,
     dispatches }` and is present when the session's agents ran in that window —
     the same windows bucket their transcripts, so a stage's real cost is the two
     added. `types` is `{ <agentType>: { usd, n, models: { <id>: { input,
     output, cacheRead, cacheWrite } } } }`: the type normalised by
     `agentTypeKey` (`lib/usage.js`; `unknown` when neither the agent's
     `.meta.json` nor its workflow run file names one), `n` the agents of that
     type with a request in the window, `usd` priced by `lib/prices.js`
     `costOf`, and `cacheWrite` the 5m and 1h writes summed. `dispatches` is one
     `{ type, model, usd, ms }` per agent per window, dearest first and cut at
     `DISPATCH_CAP` (40); `ms` is that agent's whole first-to-last span. Both
     are written by `lib/usage.js` `agentsOf` in the same pass as `models`, so
     `types` sums to what `models` prices to. Entries written before
     2026-11-19 have neither. A stage
   ```

   （第 312 行與第 316 行「where only agents ran carries a zero parent …」不動；末行的 `A stage` 接回第 316 行，句子照舊連得上。）

4. Run it and watch it pass：

   ```
   node --test tests/spend-types.test.js tests/leave.test.js tests/registry.test.js
   ```

   五個 spend-types 測試全過；`tests/leave.test.js`、`tests/registry.test.js` 照舊全過。

5. Commit：

   ```
   git add hooks/leave.js docs/90-agent/reference/registry.md tests/spend-types.test.js
   git commit -m "feat(leave): write per-stage agent types and dispatches into spend"
   ```

## Coverage

| promise | task |
|---|---|
| registry `spend` 補 agent 類型與每次派工的花費（今天只在 transcript 裡，`lib/usage.js:510`、`:539`）；transcript 不在就算不出，跨版本比較要靠它。 | Task 1（`agentsOf` 算出 `types`、`dispatches`）、Task 2（`hooks/leave.js` 寫進 registry、`registry.md` 記形狀） |
| 未收集的指標（verify 失敗、審查退回重做、改了幾行）先在畫面上標「未收集」；任務類別、gate 退回理由、改檔數由「補派工量測」任務補，plan 時對齊不重做。 | struck — 不在本組：畫面上的「未收集」由 B 組 `reviewData` 的 `missing` 與 H／I 組的畫面處理；「補派工量測」已在 0.246.0 落地（index 第 12 行），不重做 |
