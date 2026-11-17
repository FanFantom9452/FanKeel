---
status: design-intent
last_verified: 2026-11-18
---

# TODO 全表盤點 A 組：await 四條小修 Implementation Plan

**Goal:** await.js 不再把證據裡的 `workflow:` 當交接、認得出「交過報告後被叫醒又停下」的 agent、`already awaiting` 列出誰還在外面、busy 不再把站 agent 自己寫檔算進去。
**Architecture:** 兩個任務，各改 `lib/handoff.js` 與 `scripts/await.js`。Task 1 是兩條判讀修正（`workflowOf` 略過 code fence；`awaitHandoff` 的 busy 快照排除 `o.own`）；Task 2 加一個純判斷 `wokenAndStopped`，接到 await.js 的 `returned`，並在 `already awaiting` 那一行後面加名單。`handedBack(file, since)` 的簽名與語意不動（共用介面，B 組使用）。
**Tech Stack:** Node.js >=22.13（`package.json` engines），CommonJS，`node:test` + `node:assert/strict`，無外部依賴。
**Spec:** [../../../.fankeel/build/task-20261117T162222/design.md](../../../.fankeel/build/task-20261117T162222/design.md)
**Planned at:** 20fa06391

這一組的規格不是 design.md 的編號段（那些屬 P1、P2），而是四條 TODO 的「修法」與「完成條件」：`docs/90-agent/todo/await-27.md`、`await-28.md`、`agent-3.md`、`await-29.md`。agent-3 寫明與 await-28 同一個判斷（某 agent 相對於 mark 的狀態），所以兩條在 Task 2。

## Global Constraints

- 每個 JS 檔開頭 `'use strict';`，CommonJS `require`，四格縮排、單引號——照 `lib/handoff.js`、`scripts/await.js` 現狀。
- 不加依賴：`package.json` 沒有 `dependencies`；只用 `node:` 內建模組。
- 測試用 `node:test` 與 `node:assert/strict`，暫存目錄一律 `require('./tmp.js')`（`tests/await-handed-back.test.js:12` 的寫法），不用系統 temp 直寫。
- 實作者只跑自己的測試檔：`node --test tests/<file>.test.js`；整套 `suite.js --fast` 由上層在 commit 前跑。
- commit 訊息符合 profile 的 `commit.format`：`^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`。
- `handedBack(file, since)`（`lib/handoff.js:1057`）簽名、回傳 boolean 的語意不改——B 組只呼叫它（index `## 共用介面`）。
- `tests/await.test.js:405` 斷言 `already awaiting a1 — another await is waiting on this agent already: end your turn; its line will come.` 全文相等：沒有人在外面（讀不到任何 transcript）時，這一行必須一字不變。
- `tests/await.test.js:455-461` 斷言 `workflowOf` 取 fence 外最後一行 `workflow:`、並修掉尾端空白——取最後一行的語意保留。
- 不加新的規則文字到 `lib/stages.js`：controlled block 上限 2400 字（`lib/stages.js:812-824`），agent-3 的修法就是因此把名單放進 await 的輸出。
- `READ_CAP` 1500（`lib/plantasks.js`）算的是一個任務全部 `Modify:` 的行數：`lib/handoff.js`（1370 行）加 `scripts/await.js`（353 行）超過，所以 `lib/handoff.js` 寫成行號範圍——Task 1 `:810-1202`（`workflowOf` 到 `awaitHandoff`），Task 2 `:1052-1370`（`handedBack` 到 `module.exports`）。範圍外不改。

## Risks

- `tests/await-timeout.test.js:56-66` 的 busy 測試移動的正是站 agent 自己的 `agent-a2.jsonl`，await-29 改完它會印 timeout 而不是 busy — Task 1 — step 8 把 :61 改成移動子 agent 的 `agent-c7.jsonl`、:60 的註解跟著改，step 9 跑它確認綠。
- `wokenAndStopped` 依 `readEnds` 的停止時間晚於 mark；若 SendMessage 叫醒時 SubagentStart 沒有清掉舊的停止紀錄（`hooks/agent-end.js:121-122`），舊紀錄早於 mark（mark 在 SendMessage 時重設，`scripts/await.js:102-104` 的註解），條件仍不成立 — Task 2 — 第三個測試的「停止早於 mark」斷言鎖住這一點。
- 收到 gate 答案後仍在做事的 brain 也曾 handback，不能被提早結束 — Task 2 — 第二個測試：沒有 mark 之後的停止紀錄時不得回 `returned`。
- `already awaiting` 的新名單會讓 guard 的拒絕訊息（`hooks/guard.js:210`）與 await.js 的輸出不同；guard 不在本組，也不需要名單（它擋的是重複開 await，不是 interim 通知）— Task 2 — 不動 guard，`tests/await-handed-back.test.js:120` 只比對開頭，仍綠。

## Task 1: workflowOf 略過 code fence；busy 不算站 agent 自己的檔

修 await-27 與 await-29。兩條都是 `lib/handoff.js` 的判讀，各一個測試檔。

**Files:**
- Modify: `lib/handoff.js:810-1202` — `workflowOf` 逐行掃、略過 ``` 與 ~~~ fence 內的行；`awaitHandoff` 的 `before`／`moved` 快照排除 `o.own`
- Modify: `scripts/await.js` — `lineFor('busy')` 的「last move」也排除 `o.own`
- Read: `tests/await.test.js` — `workflowOf` 既有斷言（:455-461）與 `already awaiting` 全文（:405），不改
- Read: `lib/usage.js` — `agentFiles(sessionDir)` 回傳含站 agent 自己的 `agent-<id>.jsonl`
- Test: `tests/await-workflow-fence.test.js`
- Test: `tests/await-busy-self.test.js`
- Test: `tests/await-timeout.test.js` — :60-61 的 busy 測試改成移動子 agent 的 `agent-c7.jsonl`，不再移動站 agent 自己的 `agent-a2.jsonl`

**Interfaces:**
- Consumes: none
- Produces: `workflowOf(file) → string | null`（簽名不變，只是 fence 內的行不算）；`awaitHandoff(o)` 讀新的可選欄位 `o.own: string | null`（站 agent 自己的 transcript 路徑；`scripts/await.js` 的 `waitFor` 已經回傳它）

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

### Steps

1. Write the failing test for await-27.

   In `tests/await-workflow-fence.test.js`, write:

   ```js
   'use strict';

   // await-27: a report that pastes a fanout.js run as evidence carries
   // `workflow: <path>` inside a code fence; await.js read it as the report's
   // own hand-over line and told the controller to open that script
   // (docs/90-agent/records/task-20261116T194526/verify.md:12).
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const tmp = require('./tmp.js');
   const { workflowOf, handoffPath } = require('../lib/handoff.js');
   const awaitCli = require('../scripts/await.js');

   const SID = 'aaaaaaaa-0000-4000-8000-000000000271';
   const FENCED = 'verify\n\n```\n$ node fanout.js write --stage design\nworkflow: /x/workflow-design-1.js\n```\n\nall green\n';

   function report(body) {
       const file = path.join(tmp('fankeel-await-fence-'), 'verify.md');
       fs.writeFileSync(file, body);
       return file;
   }

   test('a workflow: line inside a backtick or tilde fence is evidence, not a hand-over', () => {
       assert.equal(workflowOf(report(FENCED)), null);
       assert.equal(workflowOf(report('x\n\n~~~text\nworkflow: /x/a.js\n~~~\n')), null);
       assert.equal(workflowOf(report('x\n\n````md\n```\nworkflow: /x/a.js\n```\n````\n')), null, 'a longer fence closes only on one as long');
       assert.equal(workflowOf(report('x\n\n```\nworkflow: /x/a.js\n')), null, 'an unclosed fence runs to the end of the file');
   });

   test('the report\'s own workflow: line still counts beside fenced evidence', () => {
       assert.equal(workflowOf(report(FENCED + '\nworkflow: /x/workflow-verify-2.js\n')), '/x/workflow-verify-2.js');
       assert.equal(workflowOf(report('workflow: /x/b.js\n\n```\nworkflow: /x/a.js\n```\n')), '/x/b.js', 'a fence after the line does not hide it');
       assert.equal(workflowOf(report('r\r\n\r\n```\r\nworkflow: /x/a.js\r\n```\r\nworkflow: /x/c.js  \r\n')), '/x/c.js', 'CRLF, trailing blanks trimmed');
   });

   test('await.js hands a report whose only workflow: line is fenced evidence over as a handoff', async () => {
       const root = tmp('fankeel-await-fence-root-');
       const data = { active: true, stage: 'verify', started: '2026-11-16T19:45:26.000Z', moves: [['verify', 1]] };
       fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
       fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify(data));
       const file = handoffPath(root, data, 'verify');
       fs.mkdirSync(path.dirname(file), { recursive: true });
       fs.writeFileSync(file, FENCED);
       const out = await awaitCli.main(['--session', SID, '--root', root, '--timeout', '2'], { CLAUDE_CONFIG_DIR: tmp('fankeel-await-fence-config-') });
       assert.match(out.text, /^handoff .*verify\.md — /, out.text);
       assert.doesNotMatch(out.text, /workflow-design-1\.js/);
   });
   ```

2. Run it and watch it fail.

   ```
   node --test tests/await-workflow-fence.test.js
   ```

   Expected: the first and third tests fail (`workflowOf` returns `/x/workflow-design-1.js`; await prints `workflow /x/workflow-design-1.js — open it with`).

3. Write the fix for await-27.

   In `lib/handoff.js`, replace the whole `workflowOf` function (`:815-820`) and keep the comment above it, adding one line to it:

   ```js
   // await-27: a line inside a ``` or ~~~ fence is evidence a report quotes —
   // a fanout.js run pasted into verify.md — not the report's own hand-over.
   function workflowOf(file) {
       let text;
       try { text = fs.readFileSync(file, 'utf8'); } catch (e) { return null; }
       let fence = null;
       let found = null;
       for (const line of text.split(/\r?\n/)) {
           const f = /^ {0,3}(`{3,}|~{3,})/.exec(line);
           if (f) {
               if (!fence) fence = f[1];
               else if (f[1][0] === fence[0] && f[1].length >= fence.length && !line.trim().slice(f[1].length).trim()) fence = null;
               continue;
           }
           if (fence) continue;
           const m = /^workflow:[ \t]+(.+?)[ \t]*$/.exec(line);
           if (m) found = m[1];
       }
       return found;
   }
   ```

4. Run it and watch it pass, together with the existing `workflowOf` cases.

   ```
   node --test tests/await-workflow-fence.test.js tests/await.test.js tests/workflow-fanout.test.js tests/await-fanout.test.js
   ```

5. Write the failing test for await-29.

   In `tests/await-busy-self.test.js`, write:

   ```js
   'use strict';

   // await-29: the hard timer said busy whenever any activity file moved, the
   // stage agent's own transcript among them, so an agent writing in a loop of
   // its own was never timed out and no failure handoff was written. The busy
   // line says "its subagents are still writing": now only they count.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const awaitCli = require('../scripts/await.js');
   const { awaitHandoff } = require('../lib/handoff.js');
   const tmp = require('./tmp.js');

   const SID = 'aaaaaaaa-0000-4000-8000-000000000291';

   function at(file, ms) {
       fs.mkdirSync(path.dirname(file), { recursive: true });
       fs.writeFileSync(file, 'x\n');
       fs.utimesSync(file, ms / 1000, ms / 1000);
   }

   // A build group-2 brain with its mark; its own transcript moved a second ago.
   function fixture() {
       const root = tmp('fankeel-await-busy-self-');
       fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
       fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify({
           active: true, stage: 'build', started: '2026-09-23T10:00:00.000Z', moves: [['build', 1]],
           inflight: { stage: 'build', at: 1, agentId: 'a2', group: 2 },
       }));
       const config = tmp('fankeel-await-busy-self-config-');
       const sub = path.join(config, 'projects', 'F--x', SID, 'subagents');
       at(path.join(config, 'projects', 'F--x', SID + '.jsonl'), Date.now());
       at(path.join(sub, 'agent-a2.jsonl'), Date.now() - 1000);
       const task = path.join(root, '.fankeel', 'build', 'task-20260923T100000').replace(/\\/g, '/');
       return { root, sub, task, env: { CLAUDE_CONFIG_DIR: config } };
   }

   test('awaitHandoff leaves o.own out of the busy snapshot', async () => {
       const dir = tmp('fankeel-await-busy-self-unit-');
       const own = path.join(dir, 'subagents', 'agent-a1.jsonl');
       const child = path.join(dir, 'subagents', 'agent-c1.jsonl');
       at(own, Date.now());
       at(child, Date.now());
       const o = { handoff: path.join(dir, 'task', 'build.md'), commit: [], since: 0, idleMs: 180000, timeoutMs: 400, own, activity: () => [own, child] };
       setTimeout(() => at(own, Date.now() + 5000), 100);
       assert.equal(await awaitHandoff(o), 'timeout', 'only its own transcript moved');
       setTimeout(() => at(child, Date.now() + 5000), 100);
       assert.equal(await awaitHandoff(o), 'busy', 'a subagent of its own moved');
   });

   test('await.js: only the stage agent\'s own transcript moving is a timeout with a failure handoff', async () => {
       const f = fixture();
       const pending = awaitCli.main(['--session', SID, '--root', f.root, '--timeout', '0.5'], f.env);
       setTimeout(() => at(path.join(f.sub, 'agent-a2.jsonl'), Date.now() + 5000), 100);
       const out = await pending;
       assert.match(out.text, /^group 2, agent a2: timeout — /, out.text);
       assert.ok(out.text.endsWith(' Failure handoff: ' + f.task + '/build-g2-failed.md.'), out.text);
       assert.match(fs.readFileSync(f.task + '/build-g2-failed.md', 'utf8'), /^mode: timeout$/m);
   });

   test('await.js: a subagent moving is busy, its last move read off that file and not the agent\'s own', async () => {
       const f = fixture();
       const pending = awaitCli.main(['--session', SID, '--root', f.root, '--timeout', '0.5'], f.env);
       // Its own transcript is a second old; the child it dispatched wrote 30 seconds back, during the wait.
       setTimeout(() => at(path.join(f.sub, 'agent-c7.jsonl'), Date.now() - 30000), 100);
       const out = await pending;
       assert.match(out.text, /^group 2, agent a2: busy a2 — its subagents are still writing \(last move (29|30|31)s ago\)/, out.text);
       assert.equal(fs.existsSync(f.task + '/build-g2-failed.md'), false, 'busy is not a failure');
   });
   ```

6. Run it and watch it fail.

   ```
   node --test tests/await-busy-self.test.js
   ```

   Expected: the first test gets `busy` where it wants `timeout`; the second prints `busy a2`; the third prints `last move 0s ago` or `1s ago`.

7. Write the fix for await-29.

   In `lib/handoff.js`, inside `awaitHandoff`, replace the two lines `const before = new Map(files().map(...));` and `const moved = () => files().some(...);` (`:1189-1190`) with:

   ```js
           // await-29: the stage agent's own transcript is left out. It moving
           // alone is the agent writing in a loop of its own — the stuck case the
           // timeout exists for — and busy says its subagents are writing.
           const mine = o.own ? path.resolve(o.own) : null;
           const others = () => files().filter((f) => path.resolve(f) !== mine);
           const before = new Map(others().map((f) => [f, mtimeOf(f)]));
           const moved = () => others().some((f) => !before.has(f) || mtimeOf(f) !== before.get(f));
   ```

   In `lib/handoff.js`, in the comment above `awaitHandoff` (`:1125`), change `(\`busy\` if an activity file moved meanwhile)` to `(\`busy\` if an activity file other than \`o.own\` moved meanwhile)`.

   In `scripts/await.js`, in `lineFor`, replace the `if (state === 'busy') { ... }` block (`:203-206`) with:

   ```js
       if (state === 'busy') {
           const mine = o.own ? path.resolve(o.own) : null;
           const last = Math.max(0, ...(o.activity ? o.activity() : []).filter((f) => path.resolve(f) !== mine)
               .map((f) => { try { return fs.statSync(f).mtimeMs; } catch (e) { return 0; } }));
           return tag + 'busy ' + (o.agentId || '?') + ' — its subagents are still writing (last move ' + Math.max(0, Math.round((Date.now() - last) / 1000)) + 's ago); nothing is wrong: run await again.';
       }
   ```

8. Point the existing busy test at a child's transcript.

   `tests/await-timeout.test.js` `a timeout while a subagent file moved during the wait is busy` moves `agent-a2.jsonl`, the stage agent's own file (the mark's `agentId` is `a2`), so after step 7 it would print `timeout`. In `tests/await-timeout.test.js`, replace the comment and the `setTimeout` line (`:60-61`) with:

   ```js
       // Written after the wait began: a subagent the stage agent dispatched is working.
       setTimeout(() => at(path.join(config, 'projects', 'F--x', SID, 'subagents', 'agent-c7.jsonl'), Date.now() + 5000), 100);
   ```

9. Run it and watch it pass, with the neighbours that read the same timer.

   ```
   node --test tests/await-busy-self.test.js tests/await-timeout.test.js tests/await-handed-back.test.js tests/await.test.js
   ```

   Expected: all green.

10. Commit.

   ```
   git add lib/handoff.js scripts/await.js tests/await-workflow-fence.test.js tests/await-busy-self.test.js tests/await-timeout.test.js
   git commit -m "fix(await): workflow: in a code fence is evidence; busy leaves the agent's own transcript out"
   ```

## Task 2: 叫醒後又停下以 returned 結束；already awaiting 列出誰還在外面

修 await-28 與 agent-3。

**Files:**
- Modify: `lib/handoff.js:1052-1370` — 新增並匯出 `wokenAndStopped(own, markAt, endedAt, children)`
- Modify: `scripts/await.js` — `waitFor` 的 `returned` 加上 `wokenAndStopped`，回傳 `dir` 與 `marks`；新增 `stillOut(o, now)`、`outLine(list)`，接到 `already awaiting` 那一行；匯出 `stillOut`
- Read: `lib/children.js` — `outstanding(root, sessionId, agentId, transcriptPath, now) → [{ agentId, subagentType, at }]`，讀 `.fankeel/build/spawn/<id>.json` 的 `parentAgentId`
- Read: `lib/agentends.js` — `readEnds(root, sessionId) → { [agentId]: ms }`、`markEnded(root, sessionId, agentId, at)`
- Read: `lib/registry.js` — `inflights(data)`、`readSession(root, id)`
- Read: `hooks/agent-end.js` — :117-122，SubagentStop 寫停止、SubagentStart 清掉它
- Test: `tests/await-woken.test.js`

**Interfaces:**
- Consumes: `handedBack(file, since) → boolean`（不改）；`pendingTool(file)`、`owesReply(file)`、`backgroundRun(file)`、`backgroundedShell(file)` → boolean，`launched(file) → string[]`（皆在 `lib/handoff.js`，已存在）；Task 1 的 `awaitHandoff` 讀 `o.own`（本任務不碰那段）
- Produces: `wokenAndStopped(own: string, markAt: number, endedAt: number | undefined, children: Array<{ agentId: string }>) → boolean`（`lib/handoff.js` 匯出）；`stillOut(o, now = Date.now()) → Array<{ agentId: string, ago: number }>`（`scripts/await.js` 匯出）；`already awaiting` 那一行在名單不空時多出 ` Still out: <id> (last write <n>s ago), …. A notification that an agent is "waiting on its own background work" is interim, not a report.`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

### Steps

1. Write the failing test.

   In `tests/await-woken.test.js`, write:

   ```js
   'use strict';

   // await-28: an agent woken by a SendMessage after it had already handed back
   // answered in its transcript and stopped; with no newer hand-back, report or
   // commit file the wait ran its 30 minutes and wrote a failure handoff that
   // was none (docs/90-agent/judgements/2026-11-17-six-fixes-design.md, item 5a).
   // agent-3: a controller woken by an interim "waiting on its own background
   // work" notice runs await and reads `already awaiting`; that line now names
   // who is still out and how long since each last wrote (item 2a).
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const tmp = require('./tmp.js');
   const awaitCli = require('../scripts/await.js');
   const { agentTranscript, wokenAndStopped } = require('../lib/handoff.js');
   const { markEnded } = require('../lib/agentends.js');
   const registry = require('../lib/registry.js');

   const SID = 'aaaaaaaa-0000-4000-8000-000000000281';
   const AGENT = 'a93390c247a0ef130';
   const CHILD = 'c5d6e7f8a9b0c1d2e';
   const line = (o) => JSON.stringify(o) + '\n';
   const iso = (ms) => new Date(ms).toISOString();

   const prompt = (ms) => line({ type: 'user', timestamp: iso(ms), message: { role: 'user', content: 'survey' } });
   const handBack = (ms) => line({ type: 'assistant', timestamp: iso(ms - 1), message: { id: 'mh', role: 'assistant', content: [{ type: 'tool_use', id: 'hb', name: 'SubagentHandback', input: { message: 'done' } }] } })
       + line({ type: 'user', timestamp: iso(ms), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'hb', content: [{ type: 'text', text: '{"success":true,"message":"Report delivered to your caller."}' }] }] } });
   const woke = (ms) => line({ type: 'user', timestamp: iso(ms), message: { role: 'user', content: 'commit.js: committed 1a2b3c4' } });
   const reply = (ms) => line({ type: 'assistant', timestamp: iso(ms), message: { id: 'mr', role: 'assistant', content: [{ type: 'text', text: 'noted' }] } });
   const toolOut = (ms) => line({ type: 'assistant', timestamp: iso(ms), message: { id: 'mt', role: 'assistant', content: [{ type: 'tool_use', id: 'tu', name: 'Bash', input: { command: 'git log -1' } }] } });

   // A survey brain marked a minute ago (the SendMessage that woke it re-set the mark).
   function fixture() {
       const now = Date.now();
       const markAt = now - 60000;
       const root = tmp('fankeel-await-woken-');
       fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
       fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify({
           task: 'x', claims: [], active: true, stage: 'survey', started: '2026-11-16T16:34:17.000Z', updated: iso(now), moves: [['survey', 1]],
           inflight: { stage: 'survey', agentId: AGENT, at: markAt },
       }));
       const config = tmp('fankeel-await-woken-config-');
       const main = path.join(config, 'projects', 'F--x', SID + '.jsonl');
       fs.mkdirSync(path.join(config, 'projects', 'F--x', SID, 'subagents'), { recursive: true });
       fs.writeFileSync(main, '{}\n');
       const task = path.join(root, '.fankeel', 'build', 'task-20261116T163417').replace(/\\/g, '/');
       fs.mkdirSync(task, { recursive: true });
       return { now, markAt, root, main, own: agentTranscript(main, AGENT), task, env: { CLAUDE_CONFIG_DIR: config } };
   }

   test('woken after its hand-back and stopped again with nothing out: returned at once, no failure handoff, mark cleared', async () => {
       const f = fixture();
       fs.writeFileSync(f.own, prompt(f.now - 600000) + handBack(f.now - 120000) + woke(f.now - 50000) + reply(f.now - 40000));
       markEnded(f.root, SID, AGENT, f.now - 30000);
       const t0 = Date.now();
       const out = await awaitCli.main(['--session', SID, '--root', f.root, '--timeout', '5'], f.env);
       assert.ok(out.text.startsWith('returned ' + AGENT + ' — '), out.text);
       assert.ok(Date.now() - t0 < 3000, 'took ' + (Date.now() - t0) + ' ms');
       assert.equal(fs.existsSync(f.task + '/survey-failed.md'), false);
       assert.deepEqual(registry.inflights(registry.readSession(f.root, SID)), []);
   });

   test('a brain given its gate answer and still working is not ended early', async () => {
       const f = fixture();
       fs.writeFileSync(f.own, prompt(f.now - 600000) + handBack(f.now - 120000) + woke(f.now - 50000) + reply(f.now - 40000));
       // No stop since the mark: the SendMessage started it again (hooks/agent-end.js clears the stop on SubagentStart).
       const out = await awaitCli.main(['--session', SID, '--root', f.root, '--timeout', '1'], f.env);
       assert.doesNotMatch(out.text, /^returned /, out.text);
   });

   test('wokenAndStopped holds only with a hand-back before the mark, a stop after it, and nothing out', () => {
       const f = fixture();
       const body = prompt(f.now - 600000) + handBack(f.now - 120000) + woke(f.now - 50000);
       fs.writeFileSync(f.own, body + reply(f.now - 40000));
       assert.equal(wokenAndStopped(f.own, f.markAt, f.now - 30000, []), true);
       assert.equal(wokenAndStopped(f.own, f.markAt, f.markAt - 1000, []), false, 'the stop is the one before the wake');
       assert.equal(wokenAndStopped(f.own, f.markAt, undefined, []), false, 'no stop recorded');
       assert.equal(wokenAndStopped(f.own, f.markAt, f.now - 30000, [{ agentId: CHILD }]), false, 'a dispatched agent has not come back');
       fs.writeFileSync(f.own, body + toolOut(f.now - 40000));
       assert.equal(wokenAndStopped(f.own, f.markAt, f.now - 30000, []), false, 'a tool call is out');
       fs.writeFileSync(f.own, prompt(f.now - 600000) + woke(f.now - 50000) + reply(f.now - 40000));
       assert.equal(wokenAndStopped(f.own, f.markAt, f.now - 30000, []), false, 'never handed back');
       fs.writeFileSync(f.own, prompt(f.now - 600000) + handBack(f.now - 10000));
       assert.equal(wokenAndStopped(f.own, f.markAt, f.now - 5000, []), false, 'a hand-back after the mark is the ordinary returned');
   });

   test('already awaiting names the agents still out with seconds since each last wrote, and says an interim notice is no report', async () => {
       const f = fixture();
       fs.writeFileSync(f.own, prompt(f.now - 600000));
       fs.utimesSync(f.own, (f.now - 12000) / 1000, (f.now - 12000) / 1000);
       const spawn = path.join(f.root, '.fankeel', 'build', 'spawn');
       fs.mkdirSync(spawn, { recursive: true });
       fs.writeFileSync(path.join(spawn, CHILD + '.json'), JSON.stringify({ parentAgentId: AGENT, subagentType: 'fankeel:fankeel-reader', at: iso(f.now - 20000) }));
       const child = agentTranscript(f.main, CHILD);
       fs.writeFileSync(child, prompt(f.now - 20000));
       fs.utimesSync(child, (f.now - 3000) / 1000, (f.now - 3000) / 1000);
       const marker = f.task + '/survey.md.await';
       fs.writeFileSync(marker, JSON.stringify({ pid: process.pid, agentId: AGENT }));
       fs.utimesSync(marker, (f.now - 60000) / 1000, (f.now - 60000) / 1000);
       const out = await awaitCli.main(['--session', SID, '--root', f.root, '--timeout', '1'], f.env);
       assert.ok(out.text.startsWith('already awaiting ' + AGENT + ' — another await is waiting on this agent already: end your turn; its line will come.'), out.text);
       const m = new RegExp(' Still out: ' + AGENT + ' \\(last write (\\d+)s ago\\), ' + CHILD + ' \\(last write (\\d+)s ago\\)\\. ').exec(out.text);
       assert.ok(m, out.text);
       assert.ok(Number(m[1]) >= 11 && Number(m[1]) <= 20, 'own: ' + m[1]);
       assert.ok(Number(m[2]) >= 2 && Number(m[2]) <= 10, 'child: ' + m[2]);
       assert.match(out.text, /"waiting on its own background work" is interim, not a report\.$/);
   });
   ```

2. Run it and watch it fail.

   ```
   node --test tests/await-woken.test.js
   ```

   Expected: `wokenAndStopped` is not a function (third test); the first ends `timeout` after 5 s; the fourth has no `Still out:`.

3. Write `wokenAndStopped`.

   In `lib/handoff.js`, directly below `handedBack` (after `:1066`), add:

   ```js
   // await-28: an agent woken by a SendMessage after it had already handed back
   // replies in its own transcript and stops: no newer hand-back, report or
   // commit file, so `returned` never held and the wait ran out at 30 minutes.
   // A brain given its gate answer has handed back too and is still working, so
   // all three must hold: the hand-back came before the mark (the SendMessage
   // re-sets it), a stop is recorded at or after the mark (`endedAt`,
   // lib/agentends.js readEnds; SubagentStart clears the earlier one), and
   // nothing is still out — a tool call, a reply owed, a background shell, a
   // background child, or a dispatched agent not back (`children`,
   // lib/children.js outstanding()).
   function wokenAndStopped(own, markAt, endedAt, children) {
       if (!own || !Number.isFinite(markAt) || !Number.isFinite(endedAt) || endedAt < markAt) return false;
       if (!handedBack(own, 0) || handedBack(own, markAt)) return false;
       if (pendingTool(own) || owesReply(own) || backgroundRun(own) || backgroundedShell(own) || launched(own).length) return false;
       return !(Array.isArray(children) && children.length);
   }
   ```

   In `lib/handoff.js`, in the `module.exports` line (`:1370`), change `handedBack, liveAwait,` to `handedBack, wokenAndStopped, liveAwait,`.

4. Wire it into await.js.

   In `scripts/await.js`, change the line that requires lib/handoff.js (`:26`) to add `wokenAndStopped` after `handedBack`, and add under the `readEnds` require (`:32`):

   ```js
   const { outstanding } = require('../lib/children.js');
   ```

   In `scripts/await.js`, in `waitFor`, directly above `return {` (`:124`), add:

   ```js
       // await-28: woken by a SendMessage after it had already handed back,
       // then stopped again with nothing still out (lib/handoff.js wokenAndStopped).
       const woken = () => Boolean(own && mark && fs.existsSync(own))
           && wokenAndStopped(own, mark.at, readEnds(root, opts.session)[agentId], outstanding(root, opts.session, agentId, dir + '.jsonl'));
   ```

   In `scripts/await.js`, in the object `waitFor` returns, replace the `returned:` entry (`:137`) with these two lines:

   ```js
           returned: own ? (after) => handedBack(own, Math.max(since, after || 0)) || woken() : null,
           dir, marks: running,
   ```

5. Write the roster for `already awaiting`.

   In `scripts/await.js`, directly above `function main(argv, env) {` (`:285`), add:

   ```js
   // agent-3: a controller woken by an interim "waiting on its own background
   // work" notification runs await as AWAIT_RULE says and lands here. The line
   // names who is still out — every in-flight mark of this stage, and each one's
   // dispatched agents not back (lib/children.js outstanding()) — with the
   // seconds since its transcript last moved. One whose transcript is not on
   // disk is left off, so with nobody to name the line is as it always was.
   function stillOut(o, now = Date.now()) {
       if (!o.dir) return [];
       const out = [];
       const seen = new Set();
       const add = (id) => {
           if (typeof id !== 'string' || !id || seen.has(id)) return;
           seen.add(id);
           let at;
           try { at = fs.statSync(path.join(o.dir, 'subagents', 'agent-' + id + '.jsonl')).mtimeMs; } catch (e) { return; }
           out.push({ agentId: id, ago: Math.max(0, Math.round((now - at) / 1000)) });
       };
       for (const m of o.marks || []) {
           add(m.agentId);
           for (const c of outstanding(o.root, o.session, m.agentId, o.dir + '.jsonl', now)) add(c.agentId);
       }
       return out;
   }

   function outLine(list) {
       if (!list.length) return '';
       return ' Still out: ' + list.map((a) => a.agentId + ' (last write ' + a.ago + 's ago)').join(', ')
           + '. A notification that an agent is "waiting on its own background work" is interim, not a report.';
   }
   ```

   In `scripts/await.js`, in `main`, replace the `if (live) return ...` line (`:293`) with:

   ```js
       if (live) return Promise.resolve({ text: 'already awaiting ' + (live.agentId || o.agentId || '?') + ' — another await is waiting on this agent already: end your turn; its line will come.' + outLine(stillOut(o)) });
   ```

   In `scripts/await.js`, change the last line (`:352`) to:

   ```js
   module.exports = { main, already, questionsLine, lineFor, stillOut };
   ```

6. Run it and watch it pass, with every await test that reads `returned` or `already awaiting`.

   ```
   node --test tests/await-woken.test.js tests/await-handed-back.test.js tests/await.test.js tests/await-parked.test.js tests/await-stalled.test.js tests/guard-await.test.js
   ```

   Expected: all green; `tests/await.test.js:405` still equal, because its fixture writes no agent transcript.

7. Commit.

   ```
   git add lib/handoff.js scripts/await.js tests/await-woken.test.js
   git commit -m "fix(await): a woken agent that stops again with nothing out is returned; already awaiting lists who is still out"
   ```

## Coverage

design.md 的 §1–§4 與 `What proves it done` 是 Pane 的承諾，屬 P1、P2 組（index 的 groups 表），不在本組。本組的承諾是四條 TODO 的完成條件與修法：

| promise | task |
|---|---|
| await-27：一個測試證明 code fence 或證據段落裡的 workflow: 行不會被當成交接請求，報告唯一一行的 workflow: 仍會。 | Task 1 |
| await-29：一個測試讓只有站 agent 自己的 transcript 在動、等滿 --timeout，印 timeout 並寫 -failed.md | Task 1 |
| await-29 修法二選一：快照排除 o.agentId 自己的檔，或改訊息——選排除，訊息「its subagents are still writing」因此成真 | Task 1 |
| await-28：測試重現「handback 早於 mark、叫醒後又停下、沒有未完成工作」的情況，await 以 returned 類結束、不寫 failed 檔 | Task 2 |
| await-28：收到 gate 答案後仍在做事的 brain 照常等待，不會被提早結束。 | Task 2 |
| await-28 修法：三個條件同時成立——handback 早於 mark；mark 之後又停下；沒有未完成的 tool、背景 shell 或子 agent | Task 2 |
| agent-3：`already awaiting` 那一行列出仍在外面的 agent 和各自最後一次寫入的秒數，並寫明 interim 通知不是報告；有測試鎖住這個輸出。 | Task 2 |
| agent-3 修法：不加新的規則文字到 lib/stages.js 的 controlled block | Task 2（只改 await 輸出，不碰 `lib/stages.js`） |
| await-28「沒追的」：「group 28」和 g28 為甚麼對不上 g12；為甚麼沒有先以 lost 結束 | struck — 條目自己列為沒追的成因，不是完成條件；本組不查 |
