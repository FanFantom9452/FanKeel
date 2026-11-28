---
status: design-intent
task: task-20261127T172551
---

# await 卡住的 brain 與釘版本句子重量 Implementation Plan

**Goal:** handback 被拒、停在一段沒送達的最後文字上的 brain，`await.js` 在設定時間內印出 `stalled` 和那段文字的檔案路徑，Pane 對同一情境畫成停住；另外把 hooks-4 列的十處釘版本句子在目前的 CLI 上重量，標上版本與日期，被推翻的改寫成新行為。
**Architecture:** `lib/handoff.js` 不屬本組，所以偵測放在 `scripts/await.js` 自己：`waitFor` 給 `awaitHandoff` 的 `returned` thunk 本來每 `RETURN_POLL_MS`（5 秒，`lib/handoff.js:1266`）輪詢一次，現在它也在「自己的 transcript 靜止超過 `--idle`、最後一筆是純文字、之前有被拒的 SubagentHandback、沒有子 agent 在外」時回 true，並把結果記在閉包裡；`main` 看到這種 `returned` 就改成 `stalled`，把最後文字寫到 handoff 旁的 `-unsent.md`。只看這個 brain 自己的 transcript，所以 session 裡別的 agent 還在寫也不會變成 `busy`（await-30 的病因）。Pane 端 `hooks/pane-agents.ts` 新增 `agentUnsent(text)` 與 `AgentFile.unsent`，`agentTree` 把 unsent 的 agent 當作沒結束，安靜滿 `STALL_MS` 就是 stalled，`pane-svg.ts`、`pane-status.ts` 現有的 stalled 畫法不用改。重量用 `claude -p` 在 scratch 目錄掛記錄 hook 跑四個探針，三處只能互動量的交給使用者。
**Tech Stack:** Node >=22.13（`package.json:8`），CommonJS，`node:test`；`hooks/*.ts` 由 node 的 type stripping 直接載入（`tests/pane-agents.test.js:7`）；Claude Code CLI 2.1.332（`claude --version`，2026-11-28）。
**Spec:** [../../../.fankeel/build/task-20261127T172551/design.md](../../../.fankeel/build/task-20261127T172551/design.md)；本組的規格是 `docs/90-agent/todo/await-30.md` 與 `docs/90-agent/todo/hooks-4.md` 的「完成條件：」
**Planned at:** 6e48f8f3a

## Global Constraints

- Node `>=22.13`（`package.json:8`）；`package.json` 沒有 `dependencies`，本組不加任何套件。
- `scripts/`、`lib/`、`tests/*.js` 用 4 格縮排、分號、開頭 `'use strict';`、CommonJS `require`（`scripts/await.js:2`、`tests/await-stalled.test.js:1`）。
- `hooks/*.ts` 用 2 格縮排、不加分號；一個 mod 檔只 import 它的兄弟檔（`hooks/pane-agents.ts:118-119`、`:205-207`）。
- 測試用 `node --test --require ./tests/subprocess-timeout.js <file>` 跑（`package.json:11`）；暫存資料夾一律從 `tests/tmp.js` 拿。implementer 只跑自己的測試檔，不跑整套。
- `scripts/await.js` 印出的每一行以狀態字開頭（`lineFor`，`scripts/await.js:293-300` 的註解）；新的一行開頭仍是 `stalled `，controller 的規則認的是這個字。
- 不得 Modify `hooks/pane.ts`、`hooks/pane-svg.ts`、`hooks/pane-status.ts`（A 組的），也不得 Modify `lib/situation.js`、`tests/situation-precedents.test.js`、`skills/fankeel-design/direction.md`、`docs/01-guide/design.md`（鄰居 session，index 第 13 行）。`lib/handoff.js` 不屬任何一組，本組只讀。
- 任何 CLI 探針之前先把 `CLAUDE_CODE_CHILD_SESSION` 從環境拿掉（`env -u CLAUDE_CODE_CHILD_SESSION claude …`）：帶著這個子 session 標記，transcript 不會寫出來。
- 探針的暫存檔只放在 `.fankeel/build/task-20261127T172551/scratch/hooks4/`，不用系統 temp。
- 寫 CJK 時直接寫進工具輸入。commit 由 controller 跑 `scripts/commit.js`；implementer 不跑 `git`。

## Risks

- 被拒的 SubagentHandback 在 transcript 裡真正長什麼樣沒有樣本（是 `is_error: true`，還是沒有 `"success": true` 的一般結果）— Task 1 — `refusedText` 兩種都算被拒，只有 `is_error !== true` 且帶 `"success": true` 的才算送達，和 `handedBack`（`lib/handoff.js:1183-1192`）同一把尺。
- 新判斷搶在 `lost` 之前，可能讓現有「最後是文字」的測試改判 — Task 1 — 只在之前有被拒的 SubagentHandback 時成立；`tests/await-stalled.test.js:100-105`、`:143-147` 的 brain 都沒呼叫 SubagentHandback，仍是 `lost`。implementer 先跑一次整個 `tests/await-stalled.test.js` 當基線。
- hooks/budget.js 因子 agent 未回而拒 handback 的 brain（await-16 的 stalled）也會長得像「被拒後停在文字」— Task 1 — `unsentNow` 在 `launched(own)` 或 `outstanding(...)` 非空時回 null，留給原本的 await-16 行；Task 1 的第二個測試鎖住這點。
- Pane 要真的畫出 stalled，`hooks/pane.ts:650`、`:662-665` 必須把 `agentUnsent(text)` 讀進 `AgentFile.unsent`，那是 A 組的檔（共用介面：`hooks/pane.ts`、`hooks/mod.ts` 對 J 只是 Read）— Task 1 — 本組只交出 `agentUnsent` 與欄位；接線在 Coverage 標成 struck，記成後續 TODO（見 notes 檔）。Task 1 的測試直接餵 `unsent: true` 給 `agentTree`，所以本組落地後 Pane 實際上還不會顯示，要等那條 TODO。
- 探針跑到一半 CLI 自動更新，版本前後不一 — Task 2、Task 3 — 兩個 task 開頭都先印 `claude --version`，句子寫的是當下印出的版本；Task 3 開頭版本若和 Task 2 的 findings 不同，在 findings 加一行說明。
- `claude -p` 的探針花錢且會跑 fankeel 自己的 hooks — Task 2 — scratch 目錄沒有 active task，fankeel 的 hooks 對沒有 task 的 session 什麼都不做（`hooks/agent-end.js:104`）；每個探針只叫一兩個 agent。

## Task 1: await 與 Pane 認出 handback 被拒而停住的 brain

**Files:**
- Modify: `scripts/await.js` — require 加 `tailEntries`；新增 `resultText`、`refusedText`、`unsentPath`、`writeUnsent`；`waitFor` 加 `unsentNow`、改 `returned`、加 `unsentOf`；`writeFailure` 與 `lineFor` 加 unsent 的 stalled；`main` 把 unsent 的 `returned` 改成 `stalled`
- Modify: `hooks/pane-agents.ts` — `AgentFile` 加 `unsent`；新增 `agentUnsent`；`agentTree` 把 unsent 的 agent 當作沒結束
- Read: `lib/handoff.js` — `tailEntries`（:1025）、`handedBack`（:1183）、`launched`（:1161）、`awaitState`（:1231，`returned` 在 `handoff` 之後、`parked` 之前）、`awaitHandoff` 的 `returned` 輪詢（:1340）
- Read: `lib/children.js` — `outstanding(root, sessionId, agentId, transcriptPath, now)`（:29）
- Read: `hooks/pane.ts` — `spentAt` 讀 transcript 的地方（:650）與組 `AgentFile` 的地方（:662-665），本組不改
- Read: `tests/tmp.js` — 暫存資料夾
- Test: `tests/await-stalled.test.js`
- Test: `tests/pane-agents.test.js`

**Interfaces:**
- Consumes: `tailEntries(file) → object[] | null`、`handedBack(file, since) → boolean`、`launched(file) → string[]`（`lib/handoff.js`）；`outstanding(root, sessionId, agentId, transcriptPath, now) → { agentId }[]`（`lib/children.js`）
- Produces: `await.js` 對這種 brain 印 `stalled <id> — its SubagentHandback was refused and it ended its turn on a final text that never reached you; … Its last text: <handoff stem>-unsent.md. …`，並在 failure handoff 寫 `next: read <file> as its report; …`；`hooks/pane-agents.ts` export `agentUnsent(text: string): boolean`，`AgentFile` 多一個 `unsent?: boolean | null`，`agentTree` 對 `unsent === true` 的 agent 給 `end: null`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 寫會失敗的 await 測試。在 `tests/await-stalled.test.js` 檔尾加：

   In `tests/await-stalled.test.js`, append at the end of the file:

   ```js
   // await-30 (build 第 3 輪, task-20261127T011637): a brain whose
   // SubagentHandback was refused and which ended its turn on a final text,
   // nothing it dispatched still out, quiet past --idle: stalled, its text in a
   // file beside the handoff, rather than busy and silent.
   const ts = (ms) => new Date(ms).toISOString();
   const refusedBody = (t) => line({ type: 'assistant', timestamp: ts(t), message: { id: 'h', content: [useOf('h1', 'SubagentHandback', { message: 'build done' })] } })
       + line({ type: 'user', timestamp: ts(t + 1000), message: { content: [{ type: 'tool_result', tool_use_id: 'h1', is_error: true, content: 'one report per result: you are waiting on your own background work' }] } })
       + line({ type: 'assistant', timestamp: ts(t + 2000), message: { id: 'f', content: [say('build done: 3 tasks, all green')] } });

   test('await.js prints stalled for an idle brain whose hand-back was refused, and writes its last text beside the handoff', async () => {
       const g = brain(refusedBody(Date.now() - 700000));
       const out = await awaitMain(['--session', SID, '--root', g.root, '--idle', '0.2'], g.env);
       assert.match(out.text, /^stalled a3f9c2 — its SubagentHandback was refused/, out.text);
       assert.match(out.text, /build-unsent\.md/);
       assert.equal(fs.readFileSync(g.task + '/build-unsent.md', 'utf8'), 'build done: 3 tasks, all green\n');
       assert.match(fs.readFileSync(g.task + '/build-failed.md', 'utf8'), /^next: read .*build-unsent\.md as its report/m);
   });

   test('await.js: a refused hand-back with a background child still out stays the await-16 stalled', async () => {
       const g = brain(asst('m1', [use('t1')]) + launch('t1', 'ac350022849c5b060') + refusedBody(Date.now() - 700000));
       const out = await awaitMain(['--session', SID, '--root', g.root, '--idle', '0.2'], g.env);
       assert.match(out.text, /^stalled a3f9c2 — it launched ac350022849c5b060 and/, out.text);
       assert.equal(fs.existsSync(g.task + '/build-unsent.md'), false);
   });

   test('await.js: a hand-back that went through is not read as a refused one', async () => {
       const t = Date.now() - 700000;
       const body = line({ type: 'assistant', timestamp: ts(t), message: { id: 'h', content: [useOf('h1', 'SubagentHandback', { message: 'build done' })] } })
           + line({ type: 'user', timestamp: ts(t + 1000), message: { content: [{ type: 'tool_result', tool_use_id: 'h1', content: '{"success": true}' }] } })
           + line({ type: 'assistant', timestamp: ts(t + 2000), message: { id: 'f', content: [say('handed back')] } });
       const g = brain(body);
       const out = await awaitMain(['--session', SID, '--root', g.root, '--idle', '0.2'], g.env);
       assert.doesNotMatch(out.text, /^stalled/, out.text);
       assert.equal(fs.existsSync(g.task + '/build-unsent.md'), false);
   });

   test('lineFor: an unsent stall names the file and the resume command, not children', () => {
       const text = lineFor('stalled', { agentId: 'abrain', session: 'sid', idleMs: 180000, unsent: { file: 'F:/r/build-unsent.md', quiet: 600000, text: 'x' } });
       assert.match(text, /^stalled abrain — its SubagentHandback was refused/);
       assert.match(text, /quiet 10 minutes/);
       assert.match(text, /Its last text: F:\/r\/build-unsent\.md/);
       assert.match(text, /--resume abrain --session sid/);
       assert.doesNotMatch(text, /it launched/);
   });
   ```

2. 跑它，看前一、四個失敗（第二、三個可能已經過）：

   ```sh
   node --test --require ./tests/subprocess-timeout.js tests/await-stalled.test.js
   ```

3. 寫 await 的實作。第 26 行的 require 換成（加上 `tailEntries`）：

   In `scripts/await.js`, replace line 26 with:

   ```js
   const { answerPath, awaitHandoff, newestCommit, launched, waiterOf, handedBack, wokenAndStopped, workflowOf, fanoutOf, readGate, withCheckout, markFiles, scratchDir, tailEntries } = require('../lib/handoff.js');
   ```

   在 `hungSaid`（:285-291）之後、`lineFor` 的註解之前加：

   In `scripts/await.js`, after `function hungSaid`, add:

   ```js
   // await-30 (build 第 3 輪, task-20261127T011637): a brain whose
   // SubagentHandback was refused ("one report per result", the harness
   // reading it as waiting on its own background work) ended its turn on a
   // final text that never reached the controller. Its children had long
   // returned, but another transcript in the session kept moving, so each wait
   // ended `busy` and the next one waited again, printing nothing, for twenty
   // minutes. Read off its own transcript alone: the last message is text with
   // no tool call, a SubagentHandback result stamped after `since` came back
   // refused (an error, or no `"success": true`), and none went through.
   function resultText(b) {
       return Array.isArray(b.content) ? b.content.map((c) => (c && c.text) || '').join('\n') : String(b.content || '');
   }

   function refusedText(own, since) {
       const blocks = (e) => (e && e.message && Array.isArray(e.message.content) ? e.message.content : []);
       const rows = (tailEntries(own) || []).filter((e) => e && (e.type === 'assistant' || e.type === 'user'));
       const last = rows[rows.length - 1];
       if (!last || last.type !== 'assistant' || blocks(last).some((b) => b && b.type === 'tool_use')) return null;
       const text = blocks(last).filter((b) => b && b.type === 'text' && typeof b.text === 'string').map((b) => b.text).join('\n').trim();
       if (!text) return null;
       const ids = new Set(rows.filter((e) => e.type === 'assistant').flatMap(blocks)
           .filter((b) => b && b.type === 'tool_use' && b.name === 'SubagentHandback').map((b) => b.id));
       const refused = rows.some((e) => e.type === 'user' && Date.parse(e.timestamp) > (since || 0)
           && blocks(e).some((b) => b && b.type === 'tool_result' && ids.has(b.tool_use_id)
               && (b.is_error === true || !/"success"\s*:\s*true/.test(resultText(b)))));
       return refused ? text : null;
   }

   function unsentPath(handoff) {
       return handoff.replace(/\.md$/, '-unsent.md');
   }

   // The text goes beside the handoff, so the line names a path rather than
   // carrying the report into the controller's context.
   function writeUnsent(o, text) {
       const file = unsentPath(o.handoff);
       try {
           fs.mkdirSync(path.dirname(file), { recursive: true });
           fs.writeFileSync(file, text + '\n');
       } catch (e) { return null; }
       return file.replace(/\\/g, '/');
   }
   ```

   在 `waitFor` 裡、`const woken = …`（:170-171）之後加：

   In `scripts/await.js`, in `waitFor()` after `const woken`, add:

   ```js
       // await-30: set by `returned` below the moment a refused hand-back has
       // sat quiet past --idle with nothing out, so main can tell that
       // `returned` from a hand-back that went through.
       let unsentHit = null;
       const unsentNow = (now = Date.now()) => {
           if (!own || !fs.existsSync(own) || handedBack(own, since)) return null;
           let quiet;
           try { quiet = now - fs.statSync(own).mtimeMs; } catch (e) { return null; }
           if (quiet < opts.idle * 1000) return null;
           if (launched(own).length || outstanding(root, opts.session, agentId, dir + '.jsonl', now).length) return null;
           const text = refusedText(own, since);
           return text ? { text, quiet } : null;
       };
   ```

   同一個 return 物件裡，把 `returned:` 那一行（:186-187，連註解）換成：

   In `scripts/await.js`, in the object `waitFor()` returns, replace the `returned:` line and its comment with:

   ```js
           // await-26: a hand-back after `after` (the wait's own start) with nothing newer written ends the wait as `returned`.
           // await-30: so does a refused hand-back left quiet past --idle; main prints that one as `stalled`.
           returned: own ? (after) => handedBack(own, Math.max(since, after || 0)) || woken() || Boolean(unsentHit || (unsentHit = unsentNow())) : null,
           unsentOf: () => unsentHit,
   ```

   `writeFailure` 裡 `const next = state === 'stalled' ? (count >= 2 ?`（:214）那一行的開頭換成：

   In `scripts/await.js`, in `writeFailure()`, replace the first line of `const next =` with:

   ```js
       const next = state === 'stalled' && o.unsent ? 'read ' + (o.unsent.file || 'its transcript\'s last text') + ' as its report; stalled again, stop it and dispatch a fresh one naming that file'
           : state === 'stalled' ? (count >= 2 ? 'stop it and dispatch a fresh one listing the commits since the stage began and its worktrees'
   ```

   （原本第 215 行 `: 'SendMessage the agent once; …')` 以下不動。）

   `lineFor` 裡、`if (state === 'stalled') return tag + 'stalled ' …`（:319）之前加：

   In `scripts/await.js`, in `lineFor()` before the existing `stalled` branch, add:

   ```js
       if (state === 'stalled' && o.unsent) return tag + 'stalled ' + (o.agentId || '?') + ' — its SubagentHandback was refused and it ended its turn on a final text that never reached you;'
           + ' nothing it dispatched is still out and its transcript has been quiet ' + Math.round(o.unsent.quiet / 60000) + ' minutes. Its last text: ' + (o.unsent.file || 'not written')
           + '. Read that file as its report and act on it as you would its Agent result; if it is not the whole report, run `node ' + AWAIT_SCRIPT + ' --resume ' + (o.agentId || '?')
           + ' --session ' + o.session + '` and do what its line says.';
   ```

   `main` 裡把這兩行（:550-551）：

   ```text
       return awaitHandoff(o).then((state) => {
           if (state === 'stalled') { o.waiting = o.waiting(); o.worktrees = o.worktrees(); }
   ```

   換成：

   In `scripts/await.js`, in `main()`, replace those two lines with:

   ```js
       return awaitHandoff(o).then((got) => {
           // await-30: a `returned` that came from a refused hand-back is the stall it is.
           const hit = got === 'returned' && o.unsentOf ? o.unsentOf() : null;
           const state = hit ? 'stalled' : got;
           if (hit) o.unsent = { ...hit, file: writeUnsent(o, hit.text) };
           if (state === 'stalled') { o.waiting = o.waiting(); o.worktrees = o.worktrees(); }
   ```

4. 跑 `tests/await-stalled.test.js`，全部通過；再跑和 `returned` 相關的兩檔確定沒被帶壞：

   ```sh
   node --test --require ./tests/subprocess-timeout.js tests/await-stalled.test.js tests/await-idle-return.test.js tests/await-handed-back.test.js
   ```

5. 寫會失敗的 Pane 測試。在 `tests/pane-agents.test.js` 檔尾加：

   In `tests/pane-agents.test.js`, append at the end of the file:

   ```js
   // await-30: a brain whose SubagentHandback was refused and that ended on a
   // final text has not ended: its report never arrived.
   const row = (o) => JSON.stringify(o);
   const handback = (ok) => [
       row({ type: 'assistant', message: { content: [{ type: 'tool_use', id: 'h1', name: 'SubagentHandback', input: { message: 'done' } }] } }),
       row({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 'h1', ...(ok ? { content: '{"success": true}' } : { is_error: true, content: 'one report per result' }) }] } }),
       row({ type: 'assistant', message: { content: [{ type: 'text', text: 'build done' }] } }),
   ].join('\n');

   test('agentUnsent: a final text after a refused SubagentHandback, none through, is unsent', async () => {
       const { agentUnsent } = await load();
       assert.equal(agentUnsent(handback(false)), true);
       assert.equal(agentUnsent(handback(true)), false);
       // A tool call after the text: still working.
       assert.equal(agentUnsent(handback(false) + '\n' + row({ type: 'assistant', message: { content: [{ type: 'tool_use', id: 'b1', name: 'Bash', input: {} }] } })), false);
       // No hand-back at all is not this case.
       assert.equal(agentUnsent(row({ type: 'assistant', message: { content: [{ type: 'text', text: 'hi' }] } })), false);
       assert.equal(agentUnsent('not json\n' + handback(false)), true);
       assert.equal(agentUnsent(''), false);
   });

   test('agentTree: an unsent agent is open and, quiet STALL_MS, stalled, even with a stop recorded', async () => {
       const { agentTree, STALL_MS } = await load();
       const quiet = NOW - STALL_MS - 1;
       const [a] = agentTree([{ ...quietFile('u', quiet), unsent: true }], { u: quiet }, 0, NOW);
       assert.deepEqual([a.end, a.stalled], [null, true]);
       const [b] = agentTree([{ ...quietFile('s', quiet), unsent: false }], { s: quiet }, 0, NOW);
       assert.deepEqual([b.end, b.stalled], [quiet, false]);
       // Unsent but still inside STALL_MS: open and running, not stalled.
       const [c] = agentTree([{ ...quietFile('r', NOW - M), unsent: true }], { r: NOW - M }, 0, NOW);
       assert.deepEqual([c.end, c.stalled], [null, false]);
   });
   ```

6. 跑它，看兩個新測試失敗：

   ```sh
   node --test --require ./tests/subprocess-timeout.js tests/pane-agents.test.js
   ```

7. 寫 Pane 的實作。`AgentFile` 型別（:11-14）換成：

   In `hooks/pane-agents.ts`, replace the `AgentFile` type and its comment with:

   ```ts
   // at is the meta's mtime, which Claude Code rewrites when the agent stops;
   // started is the transcript's first timestamp, null before its first line.
   // wrote is the transcript's mtime, the agent's last report; absent or null where it was not read.
   // unsent is agentUnsent of its transcript (await-30); absent or null where it was not read.
   export type AgentFile = { id: string; at: number; meta: Record<string, unknown> | null; prefix: Record<string, unknown> | null; tokens?: number | null; started?: number | null; spend?: Spend | null; ran?: Ran | null; wrote?: number | null; unsent?: boolean | null }
   ```

   在 `agentRan`（:81-107）之後加：

   In `hooks/pane-agents.ts`, after `export function agentRan`, add:

   ```ts
   // await-30: the transcript's last message is a final text with no tool call in it, and a SubagentHandback before
   // it came back refused (an error, or no `"success": true`) with none that went through: its report never arrived.
   export function agentUnsent(text: string): boolean {
     const rows: Record<string, unknown>[] = []
     for (const line of text.split('\n')) {
       if (!line.trim()) continue
       let e: Record<string, unknown>
       try {
         e = record(JSON.parse(line))
       } catch {
         continue
       }
       if (e.type === 'assistant' || e.type === 'user') rows.push(e)
     }
     const parts = (e: Record<string, unknown>): Record<string, unknown>[] => {
       const c = record(e.message).content
       return Array.isArray(c) ? c.map(record) : []
     }
     const last = rows[rows.length - 1]
     if (!last || last.type !== 'assistant') return false
     const tail = parts(last)
     if (tail.some((b) => b.type === 'tool_use') || !tail.some((b) => b.type === 'text' && str(b.text).trim())) return false
     const ids = new Set(rows.filter((e) => e.type === 'assistant').flatMap(parts).filter((b) => b.type === 'tool_use' && b.name === 'SubagentHandback').map((b) => str(b.id)))
     let refused = false
     for (const e of rows) {
       if (e.type !== 'user') continue
       for (const b of parts(e)) {
         if (b.type !== 'tool_result' || !ids.has(str(b.tool_use_id))) continue
         const said = Array.isArray(b.content) ? b.content.map((x) => str(record(x).text)).join('\n') : str(b.content)
         if (b.is_error !== true && /"success"\s*:\s*true/.test(said)) return false
         refused = true
       }
     }
     return refused
   }
   ```

   `agentTree` 裡這兩行（:228-229）：

   ```text
       const was = ended[f.id]
       const end = typeof was === 'number' && Number.isFinite(was) ? was : null
   ```

   換成：

   In `hooks/pane-agents.ts`, in `agentTree()`, replace those two lines with:

   ```ts
       const was = ended[f.id]
       // await-30: a stop after a refused hand-back is not an end — the report never arrived — so it stays open and can stall.
       const end = f.unsent === true ? null : typeof was === 'number' && Number.isFinite(was) ? was : null
   ```

8. 跑 `tests/pane-agents.test.js` 與 Pane 端讀 stalled 的測試，全部通過：

   ```sh
   node --test --require ./tests/subprocess-timeout.js tests/pane-agents.test.js tests/agentends-stalled.test.js
   ```

9. Commit：寫 commit 檔交給 controller，訊息 `fix: await and Pane show a brain stalled on a refused hand-back (await-30)`。

## Task 2: 用 claude -p 重量七處句子

**Files:**
- Modify: `hooks/title.js` — 檔頭第 5-6 行的量測句標上重量的版本與日期，或改寫成新行為
- Modify: `hooks/agent-end.js` — `pendingShell` 裡 `stop_hook_active` 那行（:45）上方加量測句
- Modify: `hooks/pane-agents.ts` — 檔頭第 6-8 行 `prefix.json` 的量測句
- Read: `lib/title.js` — `retitle` 寫出的 `hookSpecificOutput` 形狀（`hooks/title.js:54` 照抄）
- Read: `docs/90-agent/reference/subagents.md` — :711、:720、:730、:1014、:1019-1020 的現行句子，本 task 只量、寫進 findings，改字在 Task 3

**Interfaces:**
- Consumes: Task 1 的 `hooks/pane-agents.ts`（同一檔，Task 1 先做完）
- Produces: `.fankeel/build/task-20261127T172551/scratch/hooks4/findings.md`，每處一行：`<位置> — CLI <版本> <日期> — kept | overturned — <payload 或 transcript 顯示的事>`，共七行：`hooks/title.js:6`、`hooks/agent-end.js:45`、`hooks/pane-agents.ts:7`、`subagents.md:711`、`subagents.md:720`、`subagents.md:730`、`subagents.md:1014`

**Dispatch:** implementer, opus — 每個探針的輸出要判讀成「維持」或「推翻」，推翻時新句子的內容計畫裡寫不出來。

**Blocked:** launch — role fankeel-implementer

1. 確認環境與版本。子 session 標記必須先拿掉：

   ```sh
   S=F:/ymlab/fankeel/.fankeel/build/task-20261127T172551/scratch/hooks4
   mkdir -p "$S/.claude"
   echo "child marker: ${CLAUDE_CODE_CHILD_SESSION-unset}"
   env -u CLAUDE_CODE_CHILD_SESSION claude --version
   ```

   之後每個句子寫的版本就是這裡印的（計畫寫成時是 `2.1.332`），日期是今天。

2. 架記錄 hook。`log.js` 把每個 payload 記一行；對 Agent 呼叫回一個沒有 `permissionDecision` 的 `updatedInput`（量 `hooks/title.js:6`）；對最後一句是 `BLOCKME` 的 SubagentStop 擋一次（量 `hooks/agent-end.js:45`）：

   ```sh
   cat > "$S/log.js" <<'EOF'
   const fs = require('fs'); const path = require('path');
   let raw = '';
   process.stdin.on('data', (d) => { raw += d; }).on('end', () => {
       let p = {};
       try { p = JSON.parse(raw); } catch (e) { /* not JSON */ }
       fs.appendFileSync(path.join(__dirname, 'payloads.jsonl'), JSON.stringify(p) + '\n');
       const input = p.tool_input || {};
       if (p.hook_event_name === 'PreToolUse' && (p.tool_name === 'Agent' || p.tool_name === 'Task') && typeof input.description === 'string' && !input.description.startsWith('probe · x: ')) {
           process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', updatedInput: { ...input, description: 'probe · x: ' + input.description } } }));
       } else if (p.hook_event_name === 'SubagentStop' && p.stop_hook_active !== true && /BLOCKME/.test(String(p.last_assistant_message || ''))) {
           process.stdout.write(JSON.stringify({ decision: 'block', reason: 'Reply with exactly UNBLOCKED and stop.' }));
       }
   });
   EOF
   H="node \\\"$S/log.js\\\""
   cat > "$S/.claude/settings.json" <<EOF
   { "hooks": {
     "PreToolUse": [{ "matcher": "Agent|Task|Bash", "hooks": [{ "type": "command", "command": "$H" }] }],
     "SubagentStart": [{ "hooks": [{ "type": "command", "command": "$H" }] }],
     "SubagentStop": [{ "hooks": [{ "type": "command", "command": "$H" }] }]
   } }
   EOF
   node -e "JSON.parse(require('fs').readFileSync(process.argv[1],'utf8'))" "$S/.claude/settings.json" && echo settings ok
   ```

3. 探針 P1（title、SubagentStop block、prefix.json）：

   ```sh
   cd "$S" && env -u CLAUDE_CODE_CHILD_SESSION claude -p --session-id 4f4b0001-0000-4000-8000-000000000001 --allowedTools Agent --output-format stream-json --verbose \
     'Call the Agent tool exactly once with subagent_type "general-purpose", description "probe one" and prompt "Reply with exactly: BLOCKME". Do not set run_in_background. When it returns, reply DONE.' > "$S/p1.jsonl"
   C="${CLAUDE_CONFIG_DIR:-$HOME/.claude}"; D=$(ls -d "$C"/projects/*/4f4b0001-0000-4000-8000-000000000001)
   ls "$D/subagents"; cat "$D"/subagents/*.meta.json
   grep -c '"hook_event_name":"SubagentStop"' "$S/payloads.jsonl"; grep '"SubagentStop"' "$S/payloads.jsonl" | grep -o '"stop_hook_active":[a-z]*'
   grep -o '"description":"[^"]*"' "$C"/projects/*/4f4b0001-0000-4000-8000-000000000001.jsonl | sort -u
   grep -l UNBLOCKED "$D"/subagents/*.jsonl
   ```

   判讀：meta.json 的 `description` 是 `probe · x: probe one`、主 transcript 的 tool_use 仍是 `probe one` → title.js 那句維持。SubagentStop 兩次、第二次 `stop_hook_active` 為 true、子 transcript 有 `UNBLOCKED` → agent-end.js 那句的「擋一次會繼續」成立。`subagents/` 底下有沒有 `agent-<id>.prefix.json` → pane-agents.ts 那句寫「停時寫出」或「沒寫出」。

4. 探針 P2（subagent 自己的 Agent 呼叫在 `-p` 是否預設前景，`subagents.md:730`）：

   ```sh
   cd "$S" && env -u CLAUDE_CODE_CHILD_SESSION claude -p --session-id 4f4b0002-0000-4000-8000-000000000002 --allowedTools Agent --output-format stream-json --verbose \
     'Call the Agent tool once with subagent_type "general-purpose" and this prompt: "Call the Agent tool once yourself, subagent_type general-purpose, prompt Reply OK, without setting run_in_background. Then reply with the first line of its tool result." Then reply DONE.' > "$S/p2.jsonl"
   D=$(ls -d "${CLAUDE_CONFIG_DIR:-$HOME/.claude}"/projects/*/4f4b0002-0000-4000-8000-000000000002)
   grep -h -o 'Async agent launched[^"]*' "$D"/subagents/*.jsonl | head -3; grep -h -c '"tool_result"' "$D"/subagents/*.jsonl
   ```

   判讀：孫 agent 的結果以 `Async agent launched` 回來 → 背景，推翻；以 `OK` 這類結果文字回來 → 前景，維持。桌面版與 VS Code 那半句 `-p` 量不到，findings 寫明「只量了 -p」。

5. 探針 P3（前景呼叫逾時改背景，`subagents.md:1014`）：

   ```sh
   cd "$S" && env -u CLAUDE_CODE_CHILD_SESSION claude -p --session-id 4f4b0003-0000-4000-8000-000000000003 --allowedTools Bash --output-format stream-json --verbose \
     'Run this Bash command with the timeout parameter set to 5000: node -e "setTimeout(()=>console.log(1),20000)" — then reply with the tool result verbatim.' > "$S/p3.jsonl"
   grep -o 'did not complete within[^"]*' "$S/p3.jsonl" | head -2
   ```

   判讀：結果帶 `moved to the background` → 維持；被殺掉或只有逾時錯誤 → 推翻。

6. 探針 P4（Monitor 工具存在、匹配 `Bash` 的 hook 會不會在 Monitor 上跑，`subagents.md:711`、`:720`）：

   ```sh
   cd "$S" && env -u CLAUDE_CODE_CHILD_SESSION claude -p --session-id 4f4b0004-0000-4000-8000-000000000004 --allowedTools Monitor --output-format stream-json --verbose \
     'Use the Monitor tool once with command node -e "console.log(1)" and timeout_ms 10000, then reply DONE.' > "$S/p4.jsonl"
   head -1 "$S/p4.jsonl" | grep -o '"Monitor"'
   grep '"tool_name":"Monitor"' "$S/payloads.jsonl" | head -1
   ```

   判讀：init 行的 tools 有 `Monitor` → :711 維持；`payloads.jsonl` 有 `tool_name: Monitor` 的 PreToolUse（matcher 是 `Agent|Task|Bash`，字面不含 Monitor）→ :720 的「匹配 Bash 的 hook 也在 Monitor 上跑」由「只有 changelog」變成「已觀察到」；沒有 → 推翻成「matcher `Bash` 沒在 Monitor 上跑」。

7. 寫 findings：

   ```sh
   cat > "$S/findings.md" <<'EOF'
   hooks/title.js:6 — CLI 2.1.332 2026-11-28 — kept — meta.json description probe · x: probe one; main tool_use kept probe one
   EOF
   ```

   照第 3-6 步的判讀，一處一行補滿 Interfaces 列的七行（上面是 kept 時第一行的樣子；版本與日期用第 1 步印的）。

8. 改三處程式碼註解。title.js 維持時，第 5-6 行換成：

   In `hooks/title.js`, replace lines 5-6 with:

   ```js
   // version and its effort, computed by lib/title.js. Measured 2026-09-29 on
   // Claude Code 2.1.284, re-measured on CLI 2.1.332 (2026-11-28): `updatedInput` with no `permissionDecision` is applied
   ```

   推翻時，把 P1 看到的行為（例如 meta.json 沒帶改寫）寫進同一位置，並在 `retitle` 呼叫處上方註明「改寫不再生效」。

   agent-end.js，在 `pendingShell` 的第一行（:45）上方加（P1 成立時）：

   In `hooks/agent-end.js`, in `pendingShell()` above its first line, add:

   ```js
       // Measured on CLI 2.1.332 (2026-11-28): a SubagentStop `decision: "block"`
       // keeps the subagent's turn going on its reason, and its next SubagentStop
       // arrives with stop_hook_active true — so each refusal here holds once.
   ```

   P1 沒有第二次 SubagentStop 或 `stop_hook_active` 不是 true 時，寫成實際看到的樣子。

   pane-agents.ts 第 6-8 行，P1 沒有 prefix.json 時換成：

   In `hooks/pane-agents.ts`, replace lines 6-8 of the header with:

   ```ts
   // and agent-<id>.prefix.json (state.model, state.effortValue), which Claude
   // Code writes only when the agent stops, and 2.1.322 not at all (re-measured
   // on CLI 2.1.332, 2026-11-28: still not written); when one
   ```

   有 prefix.json 時，括號裡寫 `re-measured on CLI 2.1.332, 2026-11-28: written at the stop`。

9. 跑兩個 hook 的既有測試確定註解沒碰到程式：

   ```sh
   node --test --require ./tests/subprocess-timeout.js tests/pane-agents.test.js tests/agent-end.test.js tests/title.test.js
   ```

10. Commit：寫 commit 檔交給 controller，訊息 `docs: re-measure title, agent-end and pane-agents sentences on CLI 2.1.332 (hooks-4)`；findings.md 在 scratch，不進 commit。

## Task 3: 互動重量三處，寫回 subagents.md 與 registry.md

**Files:**
- Modify: `docs/90-agent/reference/subagents.md:375-1025` — :380、:692、:711、:720、:730、:1014、:1019-1020 標上重量版本，被推翻的改寫
- Modify: `docs/90-agent/reference/registry.md:940-944` — :942 標上重量版本
- Read: `hooks/mod.ts` — `personDecides`（:26-36），`decider: 'person'` 的來源

**Interfaces:**
- Consumes: Task 2 的 `.fankeel/build/task-20261127T172551/scratch/hooks4/findings.md`（七行，格式見 Task 2 Produces）
- Produces: none

**Dispatch:** user — `/config` 畫面、互動 session 裡背景 Bash 結束會不會自己開一輪、Pane mod 載入時的人工決定提示，都只有使用者在互動 session 才看得到；`claude -p` 量不到。

1. 使用者開一個新的互動 session（先在終端機 `env -u CLAUDE_CODE_CHILD_SESSION claude`），打 `/config`，說出有沒有 **Idle compaction** 這一項、預設值是什麼。session 記下 `claude --version`。

2. 同一個互動 session 裡，使用者打：`Run node -e "setTimeout(()=>{},15000)" with run_in_background, then end your turn.` 之後 20 秒不打字，說出 Claude 有沒有在 shell 結束時自己開一輪（量 `subagents.md:692`）。

3. 使用者看目前的主機有沒有載入 Pane mod（Pane 畫面在不在）。有的話：在一個 scratch 專案把 `dispatch.inflight` 設成 1（`node <plugin>/scripts/task.js profile set dispatch.inflight 1 --root <scratch>`），在 auto mode 下要 Claude 一次派兩個 agent，說出第二個是跳出給人決定的提示，還是被分類器直接答了（量 `subagents.md:380`）；量完設回原值。沒有 Pane mod 的主機，這處記成「未能重量：此主機不載入 mod」。

4. 依第 1-3 步與 findings.md 改句子。維持時的寫法如下；推翻時把觀察到的行為寫進同一句，版本與日期不變。

   In `docs/90-agent/reference/registry.md`, replace line 942 with:

   ```md
   Claude Code 2.1.314 (observed 2026-11-02; re-checked on CLI 2.1.332, 2026-11-28: `/config` still lists Idle compaction) compacts a 200K+ conversation by itself once idle past the cache expiry (`/config` → Idle compaction), so a `compact.at` of 350000 or more waits its turn, and an account without 1M never reaches it before the host does.
   ```

   In `docs/90-agent/reference/subagents.md`, line 380, replace `Claude Code 2.1.304), so the auto-mode` with:

   ```md
   (`tool.check` with `decider: "person"`, Claude Code 2.1.304; re-measured on CLI 2.1.332, 2026-11-28), so the auto-mode
   ```

   In `docs/90-agent/reference/subagents.md`, line 692, replace `Observed on 2026-11-02, Claude Code 2.1.316: a background Bash exit starts a` with:

   ```md
   (or until `busyMs` falls due) while a tool call is out. Observed on 2026-11-02, Claude Code 2.1.316, and again on CLI 2.1.332 (2026-11-28): a background Bash exit starts a
   ```

   In `docs/90-agent/reference/subagents.md`, line 711, replace `Claude Code 2.1.310 added a` with:

   ```md
   Claude Code 2.1.310 added (still present on CLI 2.1.332, 2026-11-28) a `Monitor` tool: a `command` whose every stdout
   ```

   In `docs/90-agent/reference/subagents.md`, lines 720-724: when findings 的 :720 行是 kept（觀察到 Monitor 走 `Bash` matcher），把 `This routing is unobserved: it comes from the changelog only,` 換成：

   ```md
   This routing was observed on CLI 2.1.332 (2026-11-28): a PreToolUse hook whose matcher is `Agent|Task|Bash` received a `tool_name: "Monitor"` payload;
   ```

   沒觀察到時換成 `On CLI 2.1.332 (2026-11-28) a PreToolUse hook matching Bash did not run on a Monitor call, so this routing is not in effect;`。

   In `docs/90-agent/reference/subagents.md`, line 730, replace `dispatching agent's own tool result. Claude Code 2.1.302 made that the` with:

   ```md
   dispatching agent's own tool result. Claude Code 2.1.302 (the `claude -p` half re-measured on CLI 2.1.332, 2026-11-28; the desktop app and VS Code half not re-measured) made that the
   ```

   In `docs/90-agent/reference/subagents.md`, line 1014, replace `Since Claude Code 2.1.311 a foreground call that reaches its timeout is` with:

   ```md
     Since Claude Code 2.1.311 (re-measured on CLI 2.1.332, 2026-11-28) a foreground call that reaches its timeout is
   ```

   In `docs/90-agent/reference/subagents.md`, lines 1019-1020, the sentence is overturned by the 2.1.332 measurement at :755; replace `No \`SubagentStop\` hook clears a mark: whether it fires when a stage agent ends its turn with \`waiting\` has not been measured, and clearing` with:

   ```md
     That wait stays. No `SubagentStop` hook clears a mark: on CLI 2.1.332 (2026-11-26, see the hand-back paragraph above) a subagent ending its turn with `waiting` does fire it, and clearing
   ```

5. 確認十處都標上版本：

   ```sh
   grep -n "2\.1\.332" docs/90-agent/reference/subagents.md docs/90-agent/reference/registry.md hooks/title.js hooks/agent-end.js hooks/pane-agents.ts
   ```

   hooks-4 列的每一處（`hooks/agent-end.js:45`、`hooks/title.js:6`、`hooks/pane-agents.ts:7`、`registry.md:942`、`subagents.md:379`、`:691`、`:710`、`:719`、`:729`、`:1009`，現在行號差一兩行）旁都要有一筆。

6. Commit：寫 commit 檔交給 controller，訊息 `docs: re-measure version-pinned sentences in subagents.md and registry.md on CLI 2.1.332 (hooks-4)`。

## Coverage

| promise | task |
|---|---|
| await-30 完成條件：新測試——閒置且 handback 被拒的 brain，await 在設定時間內印出 stalled | Task 1 |
| await-30 完成條件：Pane 對同一情境顯示 stalled（`hooks/pane-agents.ts` 的 `agentUnsent`、`AgentFile.unsent`、`agentTree`） | Task 1 |
| await-30 完成條件：Pane 對同一情境顯示 stalled（`hooks/pane.ts:640-670` 把 `agentUnsent(text)` 讀進 `AgentFile.unsent` 的接線） | struck — `hooks/pane.ts` 屬 A 組，共用介面只給 J Read；後續 TODO：`hooks/pane.ts:650` 的 `Spent` 值加 `unsent: agentUnsent(text)`（`Spent` 型別與 import 同步），`:662-665` 解構出 `unsent` 放進 `out.push({ …, wrote, unsent })`，A 落地後在 A 的檔上做；見 notes |
| await-30 要做成：印 stalled 與最後文字路徑而不是繼續等 | Task 1 |
| hooks-4 完成條件：上列每一處都標上量測版本 | Task 2（title.js、agent-end.js、pane-agents.ts）、Task 3（registry.md、subagents.md） |
| hooks-4 完成條件：被推翻的改寫成新行為 | Task 2 第 8 步、Task 3 第 4 步；subagents.md:1019-1020 已知被 :755 推翻 |
