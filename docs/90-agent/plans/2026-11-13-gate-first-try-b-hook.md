---
status: design-intent
last_verified: 2026-11-13
---

# Gate 一次寫對 — B 組（hooks/gate.js）Implementation Plan

**Goal:** `hooks/gate.js` 把報告檔的四行白話接進題目卡片、機械差異與抄走樣由 hook 代送、非退不可時一次列完，並在每個 stage gate 放行時記一筆 `gate-pass`；注入給 controller 與 stage agent 的「先印四行」說法跟著改掉。
**Architecture:** `emit` 改成從一份 `final`（代送前的 `base` 加上四行）組出所有輸出：沒有答案時只回 `updatedInput`、不帶 `permissionDecision`；預答／監控站／交棒答案以 `final` 的題目句為 key；gate.away 的離開題接在 `final` 後面。翻 transcript 的 `plainUnprinted` 一整套刪掉。session 自己打的 gate 先過 A 組的 `fixGate`，再把所有問題收進一封退件；controlled 站的抄走樣改以檔案的 `questions` 代送。`scripts/await.js`、`agents/fankeel-brain.md`、`docs/90-agent/reference/subagents.md` 改說四行由 hook 放進卡片。
**Tech Stack:** Node >=22.13（`package.json` `engines`），零依賴，`node:test`；A 組的 `withPlain`、`stripPlain`、`fixGate`、`intercept` 的 `fixed`。
**Spec:** [2026-11-13-gate-first-try-design.md](2026-11-13-gate-first-try-design.md)

索引：[2026-11-13-gate-first-try-index.md](2026-11-13-gate-first-try-index.md)。本組是 Task 4-6，依賴 A 組（`lib/plain.js`、`lib/handoff.js`、`lib/hook.js` 的新函式），A 落地後才開工；C 組等本組刪掉 `tests/gate-plain.test.js` 裡斷言 controller 印四行的兩行。Task 6 與 Task 5 檔案不相交，可以同時跑。

## Global Constraints

- `hooks/gate.js:13`：「exit 0 on every path, and cost nothing for a session that is not in the mode」。每個新步驟包在 `try { … } catch (e) { /* housekeeping */ }` 裡，出錯就讓題目照原樣出去；最後一行 `run(main);` 不動。
- `.fankeel/map.md`（由 `docs/02-architecture/layout.md` 產生）：`hooks/` 「every hook Claude Code runs; each reads stdin, exits 0 on every path and leaves the work to lib/」— 判斷邏輯（`withPlain`、`stripPlain`、`fixGate`、`formatProblems`）都在 `lib/`，本組只接線。
- `package.json`：`"engines": { "node": ">=22.13" }`，沒有 `dependencies`；不得新增任何套件。
- 縮排：`hooks/gate.js`、`scripts/await.js`、`lib/`、`tests/gate-plain.test.js`、`tests/gate-format.test.js`、`tests/gate-preanswer.test.js`、`tests/gate-handover.test.js`、`tests/gate-report.test.js`、`tests/gate-batch.test.js`、`tests/away-sim.test.js`、`tests/await.test.js` 用 4 空白；`tests/gate.test.js`、`tests/gate-patrol.test.js` 用 2 空白。
- 測試從 `tests/tmp.js` 取暫存目錄（`.fankeel/map.md`：「tmp.js is where every scratch directory comes from」），一個行為一個測試檔。
- 實作者只跑自己的測試檔：`node --test --test-force-exit tests/<file>.test.js`；全套由 parent 在 commit 前跑 `suite.js --fast`。
- 版本 bump（`0.217.0`）屬 C 組，本組不動 `package.json`、`.claude-plugin/plugin.json`、`skills/`。
- `scripts/station.js:1324`：監控站 POST `/answer` 要求 `answers` 的 key 等於 pending 檔的題目句 — pending 檔與 key 都用 `final`。
- `hooks/gate.js:312` 的現行做法（只回 `updatedInput`、不帶 `permissionDecision`）是代送的唯一形狀，設計 §0 在桌面 app auto 模式實測過。
- `gate-pass` 列（索引 `## 共用介面`）：stage gate（`isGate` 或 `backGate`）放行就記，受控站與非受控站都記，受控站上 controller 自己打、不是抄檔案的 stage gate 也記；沒有有效的 `plain` 可接時照樣記，只是不接四行。

## Risks

- 第二個在 AskUserQuestion 上回 `updatedInput` 的 PreToolUse hook 會蓋掉本 hook 的改寫（設計「不解決的」）— Task 4 — 開工先看 plugin manifest（C 組擁有，步驟 1 的 grep 只讀不改）裡的 PreToolUse 清單，確認 AskUserQuestion 只掛 `hooks/gate.js`；若有第二個，停下回報，不要合併兩者輸出。
- transcript 的 tool_use 區塊記的是原題還是改寫版沒有實測過 — Task 4 — 本組不靠 transcript 讀題（`plainUnprinted` 刪掉後 gate.js 不再讀 transcript 的文字），兩種情況由 A 組的 `answerKeyed` 對上；Task 4 只確認 `grep -n tailEntries hooks/gate.js` 刪完後為空。
- A 組還沒落地時 `withPlain`／`stripPlain`／`fixGate` 是 `undefined`，呼叫會丟例外、被 housekeeping 吞掉，測試會看到「沒接四行」而不是錯誤 — Task 4、Task 5 — 開工先跑 Task 4 步驟 1 的檢查指令，三個都要印 `function`。
- `intercept` 的 `fixed` 欄位是 A 組加的；A 沒加時 `gate-pass` 列沒有 `fixed`，Task 5 的 `rows[0].fixed === true` 會紅 — Task 5 — 同上檢查。
- `readGate` 會替沒寫 `multiSelect` 的題目補 `multiSelect: false`（`lib/handoff.js:627`），所以 controller 送 `multiSelect: false` 的逐字抄本仍算 match；`final` 以檔案那份為準 — Task 4 — 測試的期望值用檔案寫進去的題目（都帶 `multiSelect: false`）加四行。
- uncontrolled／controlled 站裡現在被當成 stage gate、而且報告有效的測試，全部會從「沒有輸出」變成「有 `updatedInput`」— Task 4 — 下面列出已知的每一處（含 `tests/gate-report.test.js:68`、`tests/gate-batch.test.js:90`、`tests/gate-patrol.test.js:60`、`tests/away-sim.test.js:82`）；跑完後，任何還紅的「stage gate 沒有輸出」斷言照同樣方式改成檢查 `updatedInput.questions`／沒有 `permissionDecision`，若它在本組 owns 之外，停下回報。
- `agents/fankeel-brain.md` 與 `docs/90-agent/reference/subagents.md` 被很多文件測試讀（`tests/agents.test.js`、`tests/inflight-text.test.js`、`tests/gate-rewrite.test.js`、`tests/init-docs.test.js`、`tests/skills.test.js`）— Task 6 — 改完跑這五個檔；本 plan 寫的替換只動被點名的句子，grep 過這些測試沒有斷言被換掉的字面。

## Task 4: 四行接進題目卡片、放行記一筆

**Files:**
- Modify: `hooks/gate.js` — 刪 `saidThisTurn`、`waitForPlain`、`plainUnprinted`、`PLAIN_WAIT_MS`／`PLAIN_STEP_MS` 與 `plain-<session>.json` 狀態檔和兩處呼叫；新增 `finalOf`；`emit` 從 `final` 組輸出並記 `gate-pass`；三個放行出口都帶 `pass`；`repeatOf` 剝四行；gate-2 用 `hashOf(base)`；改寫檔頭註解
- Read: `lib/plain.js` — `withPlain`、`stripPlain`、`plainLines`（A 組）
- Read: `lib/handoff.js` — `answeredOf`（A 組剝四行）、`readGate` 補 `multiSelect`（:627）
- Read: `lib/hook.js` — `intercept(rule, decision, extra)`、`refuse(reason, rule)`
- Read: `lib/intercepts.js` — `read(root, day)` 讀回當天的列；`modeOf`（:98）
- Read: `scripts/station.js` — :1324 key 必須等於 pending 檔題目句
- Read: `tests/plain-fixture.js` — `PLAIN` 四部分
- Read: `tests/away-stops.test.js` — 只跑、不改（它的題目都不是 stage gate）
- Test: `tests/gate-plain.test.js`
- Test: `tests/gate.test.js`
- Test: `tests/gate-preanswer.test.js`
- Test: `tests/gate-handover.test.js`
- Test: `tests/gate-report.test.js`
- Test: `tests/gate-batch.test.js`
- Test: `tests/gate-patrol.test.js`
- Test: `tests/away-sim.test.js`

**Interfaces:**
- Consumes: `withPlain(question: string, plain: object) → string`、`stripPlain(text: string) → string`（`lib/plain.js`，A 組）；`answeredOf(root, data) → { stage, question, answer, stale, lead }[]`，`question` 已剝四行（`lib/handoff.js`，A 組）；`intercept(rule, decision, extra?: { reason?, digest?, fixed? }) → boolean`（`lib/hook.js`，A 組）
- Produces: `gate-pass` 列 — `intercept('gate-pass', 'pass', { digest: <第一題代送前的題目句>, fixed: <boolean> })`，列的 `hook` 是 `gate`；`emit(out, payload, root, mine, values, opts?: { judged?: boolean, base?: object[], plain?: object|null, pass?: boolean, fixed?: boolean })`；`finalOf(base: object[], plain: object|null) → object[]`（Task 5 用）

**Dispatch:** implementer, opus — `emit` 的輸出順序（預答、交棒、離開題、監控站、gateOpen 的 hash）要一起推理，不是照抄。

1. 確認 A 組已落地，而且 AskUserQuestion 只有這一個 PreToolUse hook：

   ```
   node -e "const p=require('./lib/plain.js'),h=require('./lib/handoff.js');console.log(typeof p.withPlain,typeof p.stripPlain,typeof h.fixGate)"
   grep -n -A12 '"PreToolUse"' .claude-plugin/plugin.json
   ```

   第一行要印 `function function function`；第二段裡 matcher 含 `AskUserQuestion` 的只能有 `hooks/gate.js`。

2. 寫會失敗的測試。`tests/gate-plain.test.js`：刪掉 :114-115 兩行（`/\`plain\` lines printed above/` 與 `block.template` 含 `plain` 的斷言 — C 組改 controller 規則字面與 CONTROL_TEMPLATE 後，在它自己的 stages 測試裡斷言新字面）。

   In `tests/gate-plain.test.js`, the test `the rule rides every stage rule list and the controller block` becomes:

   ```js
   test('the rule rides every stage rule list', () => {
       assert.match(PLAIN_RULE, /`plain`[\s\S]*Subject beside verb/);
       const out = render({ mine: { sessionId: SESSION, data: { task: 't', stage: 'plan', claims: [], route: ['plan', 'build'] } }, others: [], now: Date.now(), profile: { values: {} } });
       assert.match(out, /Subject beside verb/);
   });
   ```

   `controlRulesFor` 不再被用到，從 :14 的 import 拿掉：

   In `tests/gate-plain.test.js`, line 14:

   ```js
   const { render } = require('../lib/render.js');
   ```

3. 同一檔，把 :128-147（`unprinted is refused once…` 兩個測試與 `no transcript to read: the question goes out`）換成下面這段，並刪掉 :149 的 `const { spawn } = …` 與 :157-208（200ms 寫入、`fastest`、`printedBaseline` 與兩個計時測試）：

   In `tests/gate-plain.test.js`, in place of lines 128-147:

   ```js
   const intercepts = require('../lib/intercepts.js');
   const today = () => new Date().toISOString().slice(0, 10);

   for (const [name, profile] of [['a session typing its own gate', null], ['a controller', { 'stage.agents': 'all' }]]) {
       test(name + ': no plain printed still passes, and updatedInput.questions[0].question ends with plainLines(GOOD)', () => {
           const root = project('plan', profile);
           report(root, GOOD, handoffOf(root, 'plan'));
           const out = ask(root, transcriptSaying(root, '路徑在這裡。'));
           assert.ok(!denied(out));
           assert.equal(out.hookSpecificOutput.permissionDecision, undefined, 'updatedInput alone: the user still answers');
           const sent = out.hookSpecificOutput.updatedInput.questions[0].question;
           assert.ok(sent.startsWith(QUESTIONS[0].question), sent);
           assert.ok(sent.endsWith(plainLines(GOOD)), sent);
           const rows = intercepts.read(root, today()).filter((r) => r.rule === 'gate-pass');
           assert.equal(rows.length, 1, 'one pass row per gate let out');
           assert.equal(rows[0].hook, 'gate');
           assert.equal(rows[0].decision, 'pass');
           assert.equal(rows[0].fixed, undefined, 'nothing was set right, so no fixed field');
       });
   }

   test('no transcript to read: the question goes out with the four lines', () => {
       const root = project('plan');
       report(root, GOOD, handoffOf(root, 'plan'));
       const out = ask(root);
       assert.ok(!denied(out));
       assert.ok(out.hookSpecificOutput.updatedInput.questions[0].question.endsWith(plainLines(GOOD)));
   });

   test('a question that already carries the four lines gets them once', () => {
       const root = project('plan');
       report(root, GOOD, handoffOf(root, 'plan'));
       const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'hooks', 'gate.js')], {
           cwd: root, encoding: 'utf8',
           input: JSON.stringify({ session_id: SESSION, cwd: root, hook_event_name: 'PreToolUse', tool_name: 'AskUserQuestion', tool_input: { questions: QUESTIONS.map((q) => ({ ...q, multiSelect: false, question: q.question + '\n\n' + plainLines(GOOD) })) } }),
       });
       const out = r.stdout ? JSON.parse(r.stdout) : {};
       assert.ok(!denied(out));
       assert.equal(out.hookSpecificOutput, undefined, 'withPlain left it as typed, so nothing is substituted');
   });

   test('a broken plain part in the report is still refused', () => {
       const root = project('plan');
       report(root, { ...GOOD, risk: '  ' }, handoffOf(root, 'plan'));
       const out = ask(root);
       assert.ok(denied(out));
       assert.match(out.hookSpecificOutput.permissionDecisionReason, /plain\.risk/);
   });
   ```

4. `tests/gate.test.js`：在 :142 `agentsOn` 之後加輔助函式。

   In `tests/gate.test.js`, after `const agentsOn = …` (line 142):

   ```js
   const { withPlain } = require('../lib/plain.js');
   const intercepts = require('../lib/intercepts.js');
   // A stage gate goes out with its report's four plain lines under the first
   // question (hooks/gate.js finalOf); every fixture report here carries PLAIN.
   const withLines = (questions) => questions.map((q, i) => (i ? q : Object.assign({}, q, { question: withPlain(q.question, PLAIN) })));
   // What the hook printed, parsed; {} when it printed nothing.
   const outOf = (stdout) => (stdout.trim() ? JSON.parse(stdout) : {});
   // The questions the hook sent in place of the typed ones, or undefined.
   const sentOf = (stdout) => {
     const out = outOf(stdout);
     return out.hookSpecificOutput && out.hookSpecificOutput.updatedInput ? out.hookSpecificOutput.updatedInput.questions : undefined;
   };
   const decisionOf = (stdout) => {
     const out = outOf(stdout);
     return out.hookSpecificOutput ? out.hookSpecificOutput.permissionDecision : undefined;
   };
   const passRows = (root) => intercepts.read(root, new Date().toISOString().slice(0, 10)).filter((r) => r.rule === 'gate-pass');
   ```

   :144 的測試整個換成：

   In `tests/gate.test.js`, in place of the test at line 144:

   ```js
   test('stage.agents at survey: a verbatim copy of the handoff gate goes out with the four plain lines and no decision, and stamps gateAt', () => {
     const root = tmp('fankeel-gate-');
     seed(root, MINE, { stage: 'survey', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
     agentsOn(root);
     handoff(root, { plain: PLAIN, questions: QUESTIONS, next: 'n' });
     const out = run(GATE, root, { tool_input: askOf(QUESTIONS) });
     assert.equal(decisionOf(out), undefined, 'updatedInput alone: the user still answers');
     assert.deepEqual(sentOf(out), withLines(QUESTIONS));
     assert.equal(Number.isFinite(readEntry(root, MINE).gateAt), true);
     const rows = passRows(root);
     assert.equal(rows.length, 1);
     assert.equal(rows[0].decision, 'pass');
   });
   ```

5. 同一檔，下列每一處「stage gate 沒有輸出」的斷言改成「送出的是加了四行的題目、沒有 permissionDecision」。每一處的新寫法：

   In `tests/gate.test.js`, line 162 (the TODO-unreadable test):

   ```js
     assert.equal(out.hookSpecificOutput.permissionDecision, undefined);
     assert.deepEqual(out.hookSpecificOutput.updatedInput.questions, withLines(QUESTIONS));
   ```

   In `tests/gate.test.js`, the test at line 190 becomes:

   ```js
   test('stage.agents off: a stage gate on disk goes out with its report\'s four plain lines, no decision', () => {
     const root = tmp('fankeel-gate-');
     seed(root, MINE, { stage: 'survey', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
     handoff(root, { plain: PLAIN, questions: QUESTIONS, next: 'n' });
     const out = run(GATE, root, { tool_input: askOf(QUESTIONS) });
     assert.equal(decisionOf(out), undefined);
     assert.deepEqual(sentOf(out), withLines(QUESTIONS));
   });
   ```

   In `tests/gate.test.js`, line 618 (`the stage's own gate, copied word for word`):

   ```js
     assert.deepEqual(sentOf(run(GATE, root, { tool_input: askOf(DESIGN_GATE) })), withLines(DESIGN_GATE));
   ```

   In `tests/gate.test.js`, lines 698, 721, 722, 730 and 735 — each `assert.equal(run(GATE, root, { tool_input: askOf(QUESTIONS) }).trim(), '', <msg>)` becomes, keeping its message:

   ```js
     assert.deepEqual(sentOf(run(GATE, root, { tool_input: askOf(QUESTIONS) })), withLines(QUESTIONS), 'the first ask goes out');
   ```

   In `tests/gate.test.js`, line 713:

   ```js
     assert.deepEqual(sentOf(run(GATE, root, { tool_input: askOf(changed) })), withLines(changed));
   ```

   In `tests/gate.test.js`, line 776:

   ```js
     assert.deepEqual(sentOf(run(GATE, root, { tool_input: askOf(QUESTIONS) })), withLines(QUESTIONS), 'the verbatim copy goes out');
   ```

   In `tests/gate.test.js`, lines 812-813 (two-option uncontrolled gate):

   ```js
     assert.equal(out.systemMessage, 'fankeel: this gate has 2 options — three at least, never dropping the pause.');
     assert.equal(out.hookSpecificOutput.permissionDecision, undefined, 'a message, not a deny');
     assert.deepEqual(out.hookSpecificOutput.updatedInput.questions, withLines(THIN));
   ```

   In `tests/gate.test.js`, line 824 (three options):

   ```js
     assert.deepEqual(sentOf(run(GATE, root, { tool_input: askOf(three) })), withLines(three), 'three options');
   ```

   In `tests/gate.test.js`, line 869:

   ```js
     assert.equal(out.hookSpecificOutput.permissionDecision, undefined);
   ```

   In `tests/gate.test.js`, lines 885-886 (the gate-19 `good` gate):

   ```js
     const ok = run(GATE, root, { tool_input: askOf(good) });
     assert.equal(decisionOf(ok), undefined);
     assert.deepEqual(sentOf(ok), withLines(good));
   ```

   In `tests/gate.test.js`, line 959 (gate.away ask):

   ```js
     assert.deepEqual(qs[0], withLines(PLAN_Q)[0]);
   ```

   In `tests/gate.test.js`, line 969 (four questions):

   ```js
     assert.equal(out.hookSpecificOutput.permissionDecision, undefined);
     assert.equal(out.hookSpecificOutput.updatedInput.questions.length, 4, 'no 離開 question past three');
     assert.ok(!out.hookSpecificOutput.updatedInput.questions.some((q) => q.header === '離開'));
   ```

6. 同一檔，在 :608（`a question the user already answered at an earlier gate is denied`）後面加五個測試：兩個重問、受控站上 controller 自己的 stage gate 也記 pass、監控站的 pending 檔與答案 key 帶四行。`runAsync`、`stationOn`、`taskDir`（:462-472）與 `DESIGN_GATE`（:587）都在它前面定義。

   In `tests/gate.test.js`, after the test ending at line 608:

   ```js
   test('stage.agents: a re-ask carrying the four plain lines under its question is still denied as already answered', () => {
     const { root } = reaskRoot();
     const lined = [Object.assign({}, REASK[0], { question: withPlain(PALETTE, PLAIN) })];
     const out = JSON.parse(run(GATE, root, { tool_input: askOf(lined) }));
     assert.equal(out.hookSpecificOutput.permissionDecision, 'deny');
     assert.match(out.hookSpecificOutput.permissionDecisionReason, /already answered/);
   });

   test('stage.agents: an answer keyed by a question with the four lines still settles the bare question', () => {
     const { root, dir } = reaskRoot();
     fs.writeFileSync(path.join(dir, 'survey-answer.md'), JSON.stringify({ questions: [], answers: { [withPlain(PALETTE, PLAIN)]: 'OKLCH' } }));
     const out = JSON.parse(run(GATE, root, { tool_input: askOf(REASK) }));
     assert.equal(out.hookSpecificOutput.permissionDecision, 'deny');
     assert.match(out.hookSpecificOutput.permissionDecisionReason, /already answered/);
   });

   test('stage.agents: the controller\'s own stage gate, not a copy of the file\'s, goes out as typed and still writes its pass row', () => {
     const root = tmp('fankeel-gate-');
     seed(root, MINE, { stage: 'survey', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
     agentsOn(root);
     handoff(root, { plain: PLAIN, questions: QUESTIONS, next: 'n' });
     const own = [{ question: '要不要先把 README 改完再走？', header: '另一題', multiSelect: false, options: [{ label: 'Go to Design', description: 'a' }, { label: '先改 README', description: 'b' }, { label: '暫停', description: 'c' }] }];
     const out = run(GATE, root, { tool_input: askOf(own) });
     assert.equal(decisionOf(out), undefined);
     assert.equal(sentOf(out), undefined, 'the file\'s plain lines belong to the file\'s gate, so nothing is added');
     const rows = passRows(root);
     assert.equal(rows.length, 1, 'a stage gate let out is recorded, controlled or not');
     assert.equal(rows[0].fixed, undefined);
   });

   test('gate.station on a stage gate: the pending file and the answer key carry the four plain lines', async () => {
     const root = tmp('fankeel-gate-');
     seed(root, MINE, { stage: 'design', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
     stationOn(root, 5);
     const TICKS = '`'.repeat(3);
     fs.mkdirSync(taskDir(root), { recursive: true });
     fs.writeFileSync(path.join(taskDir(root), 'design.md'), '# report\n\n' + TICKS + 'json gate\n' + JSON.stringify({ plain: PLAIN, questions: DESIGN_GATE, next: 'n' }) + '\n' + TICKS + '\n');
     const pending = path.join(taskDir(root), 'design-pending.json');
     const answer = path.join(taskDir(root), 'design-answer.md');
     const final = withLines(DESIGN_GATE);
     const done = runAsync(GATE, root, { tool_input: askOf(DESIGN_GATE) });
     let seen = null;
     for (let i = 0; i < 50 && !seen; i++) {
       await new Promise((r) => setTimeout(r, 100));
       if (fs.existsSync(pending)) seen = JSON.parse(fs.readFileSync(pending, 'utf8'));
     }
     assert.ok(seen, 'the hook never wrote the pending file');
     assert.equal(seen.questions[0].question, final[0].question, 'the station shows the question the user will see');
     fs.writeFileSync(answer, JSON.stringify({ answers: { [final[0].question]: '暫停' } }));
     const out = JSON.parse(await done);
     assert.equal(out.hookSpecificOutput.permissionDecision, 'allow');
     assert.deepEqual(out.hookSpecificOutput.updatedInput.answers, { [final[0].question]: '暫停' });
     assert.deepEqual(out.hookSpecificOutput.updatedInput.questions, final);
     assert.equal(passRows(root).length, 1);
   });
   ```

7. `tests/gate-preanswer.test.js`：答案的 key 是加了四行的題目句。在 :53 `entry` 之後加：

   In `tests/gate-preanswer.test.js`, after `const entry = …` (line 53):

   ```js
   const { withPlain } = require('../lib/plain.js');
   // The question as the hook sends it, with the report's four plain lines under
   // it: the key the answer carries, so the station and the answer file agree.
   const keyOf = (questions) => withPlain(questions[0].question, PLAIN);
   // The answers a gate went out carrying, or undefined when it is asked.
   const answersOf = (out) => (out.hookSpecificOutput && out.hookSpecificOutput.updatedInput ? out.hookSpecificOutput.updatedInput.answers : undefined);
   ```

   In `tests/gate-preanswer.test.js`, lines 62-63:

   ```js
       assert.deepEqual(out.updatedInput.answers, { [keyOf(LAND)]: 'Go to Land (Recommended)' });
       assert.deepEqual(out.updatedInput.questions, [Object.assign({}, LAND[0], { question: keyOf(LAND) })]);
   ```

   In `tests/gate-preanswer.test.js`, line 81:

   ```js
       assert.deepEqual(out.updatedInput.answers, { [keyOf(back)]: 'Back to Build (Recommended)' });
   ```

   In `tests/gate-preanswer.test.js`, line 112:

   ```js
       assert.deepEqual(ask(root, back).hookSpecificOutput.updatedInput.answers, { [keyOf(back)]: 'Back to Build (Recommended)' });
   ```

   In `tests/gate-preanswer.test.js`, line 118:

   ```js
       assert.deepEqual(ask(root, LAND).hookSpecificOutput.updatedInput.answers, { [keyOf(LAND)]: '暫停' });
   ```

   In `tests/gate-preanswer.test.js`, line 153:

   ```js
       assert.deepEqual(out.updatedInput.answers, { [keyOf(BQ)]: 'Back to Build (Recommended)' });
   ```

   「照常詢問」的斷言（:71、:89、:97、:104、:125、:161、:168、:180 的 `assert.equal(ask(root, X).hookSpecificOutput, undefined…)`）改成只看有沒有答案，保留各自的 message：

   In `tests/gate-preanswer.test.js`, each of those lines, e.g. line 71:

   ```js
       assert.equal(answersOf(ask(root, LAND)), undefined);
   ```

8. `tests/gate-handover.test.js` :72 的 stage gate 現在會帶四行出去；交棒仍不答它：

   In `tests/gate-handover.test.js`, line 72:

   ```js
       const out = ask(root, STAGE_GATE).hookSpecificOutput;
       assert.equal(out.permissionDecision, undefined, 'not answered by the handover');
       assert.equal(out.updatedInput.answers, undefined);
       assert.ok(out.updatedInput.questions[0].question.startsWith(STAGE_GATE[0].question));
   ```

   :74 的 Back-to gate 沒有報告檔，不接四行，`{}` 照舊。

9. 另外四個 spawn `hooks/gate.js`、問的是帶有效報告的 stage gate 的測試，斷言照下面改。

   `tests/gate-report.test.js`：:15 之後加 import，:68 換成檢查四行。

   In `tests/gate-report.test.js`, after line 15 (`const { gateReportRule } = …`):

   ```js
   const { withPlain } = require('../lib/plain.js');
   ```

   In `tests/gate-report.test.js`, in place of line 68 (`assert.equal(ask(root, GATE_Q).hookSpecificOutput, undefined);`):

   ```js
       const out = ask(root, GATE_Q).hookSpecificOutput;
       assert.equal(out.permissionDecision, undefined, 'updatedInput alone: the user still answers');
       assert.equal(out.updatedInput.questions[0].question, withPlain(GATE_Q[0].question, PLAIN));
   ```

   `tests/gate-batch.test.js`：:14 之後加 import，:90 換掉（controlled verify 站逐字相符，檔案的題目加四行出去）。

   In `tests/gate-batch.test.js`, after line 14 (`const { handoffPath } = …`):

   ```js
   const { withPlain } = require('../lib/plain.js');
   ```

   In `tests/gate-batch.test.js`, in place of line 90 (`assert.equal(ask(root, q).hookSpecificOutput, undefined);`):

   ```js
       const out = ask(root, q).hookSpecificOutput;
       assert.equal(out.permissionDecision, undefined);
       assert.deepEqual(out.updatedInput.questions, [Object.assign({}, q[0], { question: withPlain(q[0].question, PLAIN) })]);
   ```

   `tests/gate-patrol.test.js`（2 空白）：:16 之後加 import，:60 換掉。

   In `tests/gate-patrol.test.js`, after line 16 (`const { handoffPath } = …`):

   ```js
   const { withPlain } = require('../lib/plain.js');
   ```

   In `tests/gate-patrol.test.js`, in place of line 60 (`assert.equal(out ? JSON.parse(out).hookSpecificOutput : undefined, undefined, out);`):

   ```js
     const sent = JSON.parse(out).hookSpecificOutput;
     assert.equal(sent.permissionDecision, undefined, out);
     assert.equal(sent.updatedInput.questions[0].question, withPlain(QUESTIONS[0].question, PLAIN));
   ```

   `tests/away-sim.test.js`：verify 的 gate 由預答放行，answers 的 key 是加了四行的題目句。:19 之後加 import，:82 換掉。

   In `tests/away-sim.test.js`, after line 19 (`const PLAIN = require('./plain-fixture.js');`):

   ```js
   const { withPlain } = require('../lib/plain.js');
   ```

   In `tests/away-sim.test.js`, in place of line 82:

   ```js
       assert.deepEqual(passed.updatedInput.answers, { [withPlain(gate[0].question, PLAIN)]: 'Go to Land (Recommended)' });
   ```

   :94-97 的列斷言不動：新的 `gate-pass` 列 `decision` 是 `pass`、`mode` 由 `lib/intercepts.js` `modeOf` 從同一份記錄算出，仍是 `handover`。

10. 跑，看它們紅：

    ```
    node --test --test-force-exit tests/gate-plain.test.js tests/gate.test.js tests/gate-preanswer.test.js tests/gate-handover.test.js tests/gate-report.test.js tests/gate-batch.test.js tests/gate-patrol.test.js tests/away-sim.test.js tests/away-stops.test.js
    ```

    預期：新的四行斷言、`gate-pass` 列、re-ask 帶四行兩個測試、監控站 key、preanswer 的 key、gate-report／gate-batch／gate-patrol／away-sim 改過的那一處紅；away-stops 綠。

11. 實作。`hooks/gate.js` 的 import（:50-62）：`crypto` 留著（`hashOf` 用），`tailEntries`、`plainLines`、`plainPrinted` 拿掉，加 `withPlain`、`stripPlain`。

    In `hooks/gate.js`, line 60:

    ```js
    const { handoffPath, answerPath, pendingPath, answersSince, answeredOf, handedOffSince, writeAnswer, readGate, patrolEntries, reportProblem, formatProblem, PAUSE, skipReason, gateMatches, withCheckout } = require('../lib/handoff.js');
    ```

    In `hooks/gate.js`, line 62:

    ```js
    const { plainProblem, PLAIN_SHAPE, todoIds, withPlain, stripPlain } = require('../lib/plain.js');
    ```

12. 檔頭註解 :13-43（從 `// Same two rules as guard.js` 到 `// this, and only the time is noted.`）換成下面這段；:45-48 的 `gate.station` 段不動。

    In `hooks/gate.js`, in place of the comment at lines 13-43:

    ```js
    // Same two rules as guard.js: exit 0 on every path, and cost nothing for a
    // session that is not in the mode. It refuses a stage gate when
    // AskUserQuestion would reject a stage agent's filed gate (naming the
    // field), when the report is not at its handoff path with a `json gate`
    // block (so the station's gate page is never blank), when a gate this
    // session typed is out of the gate-19 format, and when the report's `plain`
    // part is broken.
    //
    // It substitutes, too, through `updatedInput` with no permission decision:
    // measured on 2026-11-13 in the desktop app under auto mode
    // (docs/90-agent/plans/2026-11-13-gate-first-try-design.md §0), the user
    // sees the rewritten questions, answers them keyed by the rewritten text,
    // and PostToolUse receives the rewritten input. A stage gate goes out with
    // its report's four plain lines under the first question (lib/plain.js
    // withPlain): the desktop app shows no systemMessage before the card, so
    // the card is where they go, and nobody has to print them first.
    // Pre-answers, the station's answers and gate.away's 離開 question all work
    // on that final list, so an answer is keyed by the question as the user saw
    // it. Every stage gate let out — controlled or not, the plain lines added
    // or not — writes one `gate-pass` intercept row, which
    // `sessions.js --intercepts` counts toward the first-try rate.
    //
    // With `stage.agents` naming the task's own stage, a valid gate on disk is
    // compared against what the controller asked (`gateMatches` in
    // lib/handoff.js). A match is the real gate: the in-flight mark clears and
    // the file's questions go out with the plain lines. A mismatch whose first
    // question is headed with the stage's name or the file gate's own first
    // header, and whose content — question text and option labels — overlaps
    // the gate's first question past ATTEMPT_THRESHOLD, is a botched copy and
    // is denied, pointing the controller back at the file. A header match with
    // low overlap is the controller's own question and goes out as written,
    // with a message saying so when there is something worth saying; every
    // other session gets none of this, and only the time is noted.
    ```

13. `repeatOf`（:105-115）換成剝四行再比：

    In `hooks/gate.js`, in place of `repeatOf` and its comment:

    ```js
    // The answered question (lib/handoff.js answeredOf, its plain lines already
    // cut off) that a question in `asked` repeats, judged by charOverlap past
    // REPEAT_THRESHOLD on the question with its own plain lines cut off
    // (lib/plain.js stripPlain) — four lines under a question would otherwise
    // drag the ratio below the threshold — or null. Question text only: option
    // labels are what a re-ask changes.
    function repeatOf(asked, answered) {
        for (const q of Array.isArray(asked) ? asked : []) {
            const text = q && typeof q.question === 'string' ? stripPlain(q.question) : '';
            if (!text) continue;
            const hit = answered.find((a) => charOverlap(text, a.question) > REPEAT_THRESHOLD);
            if (hit) return hit;
        }
        return null;
    }
    ```

14. `preanswerFor` 的程式不動，註解（:180-189）最後加一句，說明它收到的是 `final`：

    In `hooks/gate.js`, appended to the comment above `const RECOMMENDED`:

    ```js
    // `questions` is the final list emit sends — the four plain lines under the
    // first question — so the answer's key is the question the user sees and
    // the station's pending file holds (scripts/station.js:1324 wants them equal).
    ```

15. 在 `emit` 前面加 `finalOf`，並把 `emit`（:249-319，含它上面的註解）整個換掉：

    In `hooks/gate.js`, in place of the comment and body of `emit`:

    ```js
    // The questions that go out: `base` with the report's four plain lines under
    // the first question's text (lib/plain.js withPlain), or `base` itself when
    // there is no plain to add. A copy: `base` is not changed. withPlain hands
    // the question back as it was when the lines are already in it, so a
    // controller that pasted them gets them once.
    function finalOf(base, plain) {
        if (!plain || !Array.isArray(base) || !base.length || !base[0] || typeof base[0].question !== 'string') return base;
        const out = base.slice();
        out[0] = Object.assign({}, base[0], { question: withPlain(base[0].question, plain) });
        return out;
    }

    // What this hook has to say, once the station has had its chance. `opts`:
    // `judged`, a judgement's own questions; `base`, the questions to send before
    // the plain lines (the file's own on a controlled stage; `asked` when
    // absent); `plain`, the report's four parts for under the first question;
    // `pass`, a stage gate, so one `gate-pass` row is written once it is let
    // out; `fixed`, set when `base` is not what was asked. Every output comes
    // from one list, `final` — the questions as the user will see them: with no
    // answer it goes out as `updatedInput` alone, no permission decision
    // (design §0), and only when it differs from what was asked; an answer is
    // keyed by `final`'s text; gate.away's 離開 question goes after it.
    //
    // The gate opens here and nowhere earlier: every `refuse()` in `main` returns
    // before `emit`, and a refused question never reaches PostToolUse's
    // `gateClose` (hooks/resume.js), so a stamp left by a refusal would read as a
    // gate still waiting on the station's gate tab and waiting cards. It is
    // stamped before `stationAnswers` waits, so the page sees the gate for that
    // wait too, and with `hashOf(base)` — the list gate-2 compares in `main`.
    function emit(out, payload, root, mine, values, opts) {
        const o = opts || {};
        const asked = payload.tool_input && payload.tool_input.questions;
        const base = Array.isArray(o.base) ? o.base : asked;
        let final = base;
        try { final = finalOf(base, o.plain); } catch (e) { /* housekeeping: the questions go out without the plain lines */ }
        // A pre-answer is read first, so a gate this task already answered is
        // neither held for an away user nor left waiting on the station.
        let pre = null;
        try { pre = preanswerFor(mine, final, handoffPath(root, mine, mine.stage)); } catch (e) { /* housekeeping: asked as usual */ }
        let handed = null;
        if (!pre && !o.judged) {
            try { handed = handoverFor(mine, final); } catch (e) { /* housekeeping: asked as usual */ }
        }
        if (!pre && !handed && !o.judged) {
            let miss = null;
            try { miss = awayMiss(mine, final, handoffPath(root, mine, mine.stage), payload.session_id); } catch (e) { /* housekeeping: asked as usual */ }
            if (miss) {
                refuse(miss, 'away-unanswered');
                return;
            }
        }
        try {
            if (!pre && !handed && holdsForAway(mine, values) && registry.setAway(root, payload.session_id)) {
                refuse(HOLD, 'away-hold');
                return;
            }
        } catch (e) { /* housekeeping: the question goes out as it was */ }
        try {
            registry.gateOpen(root, payload.session_id, { stage: mine.stage, hash: hashOf(base) });
        } catch (e) { /* housekeeping */ }
        let answers = pre ? pre.answers : handed ? handed.answers : null;
        if (pre) {
            try { registry.markPreanswered(root, payload.session_id, mine.stage, pre.label); } catch (e) { /* housekeeping */ }
        } else if (!handed) {
            try {
                answers = stationAnswers(root, mine, values, final);
            } catch (e) { /* housekeeping: the question goes to the terminal */ }
        }
        // `gate.away`: past AWAY tokens in play, a hint line, and with `ask` one
        // more question after `final`. Not on a question already answered.
        let sent = final;
        try {
            const mode = values ? values['gate.away'] : 'off';
            const line = mode === 'hint' || mode === 'ask' ? awayLine(inspect(payload.transcript_path)) : null;
            if (line) {
                out.systemMessage = out.systemMessage ? out.systemMessage + ' ' + line : line;
                if (mode === 'ask' && !answers && Array.isArray(final) && final.length < 4 && isGate(mine, final)) sent = [...final, AWAY_QUESTION];
            }
        } catch (e) { /* housekeeping: the question goes out as it was */ }
        if (answers) {
            out.hookSpecificOutput = {
                hookEventName: 'PreToolUse',
                permissionDecision: 'allow',
                permissionDecisionReason: pre ? 'fankeel: pre-answered for this task (task.js preanswer): ' + pre.label
                    : handed ? (registry.handedOver(mine) ? 'fankeel: answered after the plan-gate handover: ' : 'fankeel: answered while the user is away (task.js away): ') + handed.label
                        : 'fankeel: answered on the station',
                updatedInput: Object.assign({}, payload.tool_input, { questions: final, answers }),
            };
        } else if (!isDeepStrictEqual(sent, asked)) {
            out.hookSpecificOutput = {
                hookEventName: 'PreToolUse',
                updatedInput: Object.assign({}, payload.tool_input, { questions: sent }),
            };
        }
        if (Object.keys(out).length) process.stdout.write(JSON.stringify(out));
        const lead = Array.isArray(base) && base[0] ? String(base[0].question || '') : '';
        if (pre || handed) intercept(pre ? 'preanswer' : 'handover', 'answered', { digest: (pre || handed).label + ' ← ' + lead });
        if (o.pass) intercept('gate-pass', 'pass', { digest: lead, fixed: o.fixed === true });
    }
    ```

16. 刪掉 `saidThisTurn`、`PLAIN_WAIT_MS`、`PLAIN_STEP_MS`、`waitForPlain`、`plainUnprinted` 五個定義與它們上面的註解（:379-431），以及 `main` 裡的 `const hash = hashOf(payload.tool_input && payload.tool_input.questions);`（:474）— `hash` 只剩 gate-2 一個讀者，它改用 `hashOf(base)`（步驟 19）。

17. uncontrolled（沒有檔案 gate）路徑：把 :564-582 的 plain 區塊（含 :575 的 `plainUnprinted` 呼叫）換掉，並讓 :590 的 `emit` 帶上 `plain` 與 `pass`。`staged` 不看 `controlled` 也不看 `values`：受控站上沒讀到檔案 gate 時（例如報告的區塊壞了，`brokenReport` 測試那種），放出去的 stage gate 一樣記 pass；四行只在非受控站、報告有效時接。

    In `hooks/gate.js`, in place of the block opening `// The four plain parts, from the same report the station reads.`:

    ```js
            // The four plain parts, from the same report the station reads: a
            // broken part on this stage's gate is refused; a sound one goes under
            // the first question (emit, finalOf). A Back-to gate (backGate) takes
            // the lines too but is not refused for them, as before. Every stage
            // gate let out writes its pass row (`staged`), controlled or not,
            // with the lines or without them.
            const typed = payload.tool_input && payload.tool_input.questions;
            let plain = null;
            let staged = false;
            try {
                staged = Boolean(isGate(mine, typed) || backGate(mine, typed));
                const filed = staged && values && !controlled && file ? readGate(file) : null;
                if (filed && !filed.invalid) {
                    const bad = plainProblem(filed.plain, todoIds(root).ids);
                    if (bad && isGate(mine, typed)) {
                        refuse('fankeel: this gate cannot go out — `' + bad.at + '`: ' + bad.detail + '. The block in ' + file + ' needs ' + PLAIN_SHAPE + '. Fix it and ask again.');
                        return;
                    }
                    if (!bad) plain = filed.plain;
                }
            } catch (e) { /* housekeeping */ }
    ```

    In `hooks/gate.js`, the last line of the `if (!gate)` branch:

    ```js
            return emit(withNote(said.length ? { systemMessage: said.join(' ') } : {}), payload, root, mine, values, { plain, pass: staged });
    ```

18. controlled 的 mismatch 路徑：低重疊、不是抄檔案的題目照原樣出去，但它若是 stage gate（controller 自己打的），一樣記 pass、不接四行（檔案的 `plain` 屬於檔案的 gate）。

    In `hooks/gate.js`, the `emit` at the end of the `if (!matches)` block (line 662):

    ```js
            return emit(withNote(skip ? { systemMessage: 'fankeel: gate not confirmed — ' + skip + '.' } : {}), payload, root, mine, values, { pass: Boolean(isGate(mine, asked) || backGate(mine, asked)) });
    ```

19. controlled 的 match 路徑：gate-2 比 `hashOf(base)`，刪掉 :679-685 的 `plainUnprinted` 區塊，`emit` 帶 `base`、`plain`、`pass`。

    In `hooks/gate.js`, in place of the gate-2 block through the final `emit` of `main` (lines 665-699):

    ```js
        // gate-2: the same stage, the same questions, and an answer written since
        // they were first asked — the stage agent rewrote its report and not its
        // gate. Refused, so it takes out what the answer settled rather than the
        // user answering it twice. Compared on the file's own questions before
        // the plain lines go under them: the list emit stamps on gateOpen.
        const base = gate.questions;
        const answer = answerPath(root, mine, mine.stage);
        let answeredAt = null;
        try { answeredAt = fs.statSync(answer).mtimeMs; } catch (e) { /* no answer yet */ }
        if (before && before.stage === mine.stage && before.hash === hashOf(base) && Number.isFinite(before.at)
            && answeredAt !== null && answeredAt > before.at) {
            refuse('fankeel: this gate is unchanged since the user answered it (' + answer + '). SendMessage the stage agent to'
                + ' rewrite the gate in ' + file + ', taking out the options that answer settled, then ask again when it returns the path.');
            return;
        }

        // The file's own questions go out, with its four plain lines under the
        // first. The stage agent has handed its gate back, so it is no longer in
        // flight. There is no SubagentStop hook in .claude-plugin/plugin.json;
        // this is the one place the mark is cleared. No `agentId`: every mark on
        // this record clears, not only the one that reported. Correct
        // specifically because a real, matched gate only ever comes from this
        // stage's closing brain (design §1, bullet 6) — by the time it is asked,
        // every group this stage ran has already returned, so nothing is left
        // standing to spare.
        try {
            registry.clearInflight(root, payload.session_id);
        } catch (e) { /* housekeeping */ }
        return emit(withNote(idsWarning ? { systemMessage: 'fankeel: ' + idsWarning + '.' } : {}), payload, root, mine, values, { base, plain: gate.plain, pass: true });
    }
    ```

20. 跑，看它們綠，並確認刪乾淨：

    ```
    node --test --test-force-exit tests/gate-plain.test.js tests/gate.test.js tests/gate-preanswer.test.js tests/gate-handover.test.js tests/gate-report.test.js tests/gate-batch.test.js tests/gate-patrol.test.js tests/away-sim.test.js tests/away-stops.test.js
    grep -n -E "saidThisTurn|waitForPlain|plainUnprinted|PLAIN_WAIT_MS|PLAIN_STEP_MS|plain-'|tailEntries|plainPrinted|plainLines" hooks/gate.js
    ```

    `grep` 應該沒有輸出。若還有別的測試紅，而且紅的是「stage gate 沒有輸出／hookSpecificOutput 是 undefined」，在上面八個檔裡就照步驟 5 的寫法改；在這八個檔之外，停下回報，不要改。

21. Commit：`git add hooks/gate.js tests/gate-plain.test.js tests/gate.test.js tests/gate-preanswer.test.js tests/gate-handover.test.js tests/gate-report.test.js tests/gate-batch.test.js tests/gate-patrol.test.js tests/away-sim.test.js`，訊息 `gate: four plain lines ride the gate card, pass rows recorded`。

## Task 5: 機械差異代送與一次列完

**Files:**
- Modify: `hooks/gate.js` — uncontrolled 路徑先 `fixGate` 再一封退件列完 `reportMissing`、每個 `formatProblems`、`plainProblem`；controlled 抄走樣改代送，`fixed: true`；import 換 `formatProblems`、`fixGate`；檔頭與 `main` 內註解跟著改
- Read: `lib/handoff.js` — `fixGate(questions, next, route) → { questions, fixed }`（A 組）、`formatProblems(gate, next, route)`（:311）
- Read: `lib/intercepts.js` — `read(root, day)`
- Read: `tests/plain-fixture.js` — `PLAIN`
- Read: `tests/tmp.js` — 暫存目錄
- Read: `tests/gate-plain.test.js` — :41 `ask()` 的 spawn 寫法，照抄成 `askHook`
- Test: `tests/gate-format.test.js`
- Test: `tests/gate.test.js`

**Interfaces:**
- Consumes: `fixGate(questions: object[], next: string|null, route: string[]) → { questions: object[], fixed: string[] }`（`lib/handoff.js`，A 組）；Task 4 的 `emit(…, opts: { base, plain, pass, fixed })` 與 `finalOf`；`intercept` 的 `fixed`（A 組）；Task 4 在 `tests/gate.test.js` 加的 `withLines`、`sentOf`、`decisionOf`、`passRows`
- Produces: 退件的 intercept 規則名 `no-report`、`gate19-format`、`plain-shape`（取第一個問題的）；代送放行的 `gate-pass` 列帶 `fixed: true`

**Dispatch:** implementer, opus — 三段退件合成一段、`fixGate` 之後再查格式的順序，要對照 `formatProblems` 的行為推理。

1. 寫會失敗的 hook 層測試。`tests/gate-format.test.js` 原本只測 `lib/handoff.js`；在檔尾加 spawn `hooks/gate.js` 的測試（4 空白縮排，沿用檔頭的 `ROUTE` 與 `assert`）。

   In `tests/gate-format.test.js`, appended at the end of the file:

   ```js
   // Hook level (design §2, §3): hooks/gate.js sets the mechanical differences
   // right and names every problem left in one refusal. Spawned as
   // tests/gate-plain.test.js's ask() does.
   const fs = require('node:fs');
   const path = require('node:path');
   const { spawnSync } = require('node:child_process');
   const tmp = require('./tmp.js');
   const PLAIN = require('./plain-fixture.js');
   const intercepts = require('../lib/intercepts.js');

   const SESSION = 'aaaaaaaa-0000-4000-8000-000000000001';
   const TICKS = '`'.repeat(3);
   const SURVEY = [{ header: 'Survey→Plan', question: 'Survey -> Plan | fankeel : t，要進 plan 嗎？', multiSelect: false, options: [
       { label: 'Go to Plan (Recommended)', description: 'd' }, { label: 'Stay in Survey', description: 'd' }, { label: '暫停', description: 'd' }] }];
   const today = () => new Date().toISOString().slice(0, 10);

   // A survey-stage session typing its own gate (no stage.agents), with the
   // report at its handoff path: `body` replaces the report when given.
   function project(body) {
       const root = tmp('fankeel-gate-format-');
       fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
       fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SESSION + '.json'), JSON.stringify({
           task: 't', claims: [], stage: 'survey', active: true, route: ROUTE,
           started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(),
       }));
       const file = path.join(root, '.fankeel', 'build', 'task-20260919T093012', 'survey.md');
       fs.mkdirSync(path.dirname(file), { recursive: true });
       fs.writeFileSync(file, body !== undefined ? body
           : '# report\n\n' + TICKS + 'json gate\n' + JSON.stringify({ plain: PLAIN, questions: SURVEY, next: 'n' }) + '\n' + TICKS + '\n');
       return root;
   }
   function askHook(root, questions) {
       const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'hooks', 'gate.js')], {
           cwd: root, encoding: 'utf8',
           input: JSON.stringify({ session_id: SESSION, cwd: root, hook_event_name: 'PreToolUse', tool_name: 'AskUserQuestion', tool_input: { questions } }),
       });
       return r.stdout ? JSON.parse(r.stdout) : {};
   }
   const typedWith = (change) => { const q = JSON.parse(JSON.stringify(SURVEY)); change(q[0]); return q; };

   test('hook: `Go to plan` goes out as `Go to Plan…`, with no decision, and its pass row says fixed', () => {
       const root = project();
       const out = askHook(root, typedWith((q) => { q.options[0].label = 'Go to plan (Recommended)'; })).hookSpecificOutput;
       assert.equal(out.permissionDecision, undefined);
       assert.equal(out.updatedInput.questions[0].options[0].label, 'Go to Plan (Recommended)');
       assert.match(out.updatedInput.questions[0].question, /^Survey -> Plan \| fankeel : t，要進 plan 嗎？\n\n/);
       const rows = intercepts.read(root, today()).filter((r) => r.rule === 'gate-pass');
       assert.equal(rows.length, 1);
       assert.equal(rows[0].decision, 'pass');
       assert.equal(rows[0].fixed, true);
   });

   test('hook: a wrong header is set right rather than refused', () => {
       const root = project();
       const out = askHook(root, typedWith((q) => { q.header = 'Survey'; })).hookSpecificOutput;
       assert.equal(out.permissionDecision, undefined);
       assert.equal(out.updatedInput.questions[0].header, 'Survey→Plan');
   });

   test('hook: a report with no json gate block and a wrong option two are named in one refusal', () => {
       const root = project('# report\n\nno block here\n');
       const out = askHook(root, typedWith((q) => { q.options[1].label = '再想想'; })).hookSpecificOutput;
       assert.equal(out.permissionDecision, 'deny');
       assert.match(out.permissionDecisionReason, /holds no `json gate` block/);
       assert.match(out.permissionDecisionReason, /`questions\[0\]\.options\[1\]\.label`/);
       const denies = intercepts.read(root, today()).filter((r) => r.decision === 'deny');
       assert.equal(denies.length, 1, 'one refusal, not one per problem');
       assert.equal(denies[0].rule, 'no-report', 'the first problem names the rule');
   });

   test('hook: two format problems are named in one refusal under gate19-format', () => {
       const root = project();
       const out = askHook(root, typedWith((q) => { q.options[0].label = 'Plan (Recommended)'; q.options[1].label = '再想想'; })).hookSpecificOutput;
       assert.equal(out.permissionDecision, 'deny');
       assert.match(out.permissionDecisionReason, /`questions\[0\]\.options\[0\]\.label`/);
       assert.match(out.permissionDecisionReason, /`questions\[0\]\.options\[1\]\.label`/);
       assert.equal(intercepts.read(root, today()).filter((r) => r.decision === 'deny')[0].rule, 'gate19-format');
   });

   test('hook: the old all-capitals form is still refused — fixGate cannot read its move', () => {
       const root = project();
       const out = askHook(root, typedWith((q) => { q.question = 'SURVEY -> PLAN | fankeel : t，要進 plan 嗎？'; q.header = 'SURVEY'; q.options[0].label = 'Go to PLAN'; })).hookSpecificOutput;
       assert.equal(out.permissionDecision, 'deny');
       assert.match(out.permissionDecisionReason, /questions\[0\]\.question/);
   });
   ```

   註：設計原說「缺區塊加 header 錯」；header 錯在 `fixGate` 之後一定被修好（`formatProblems` 只在題目句符合 move 時才查 header，而這時 `fixGate` 已換掉它），所以第二個問題改用修不了的 option two。

2. `tests/gate.test.js` :365-460 的逐字退件測試改成代送測試（`withLines`、`sentOf`、`decisionOf`、`passRows` 是 Task 4 步驟 4 加的）。

   In `tests/gate.test.js`, in place of the comment above line 365 and the tests at lines 365-414:

   ```js
   // design §2: the first question is headed with the stage's name (or the
   // file gate's own first header) and its content overlaps the gate's — an
   // attempt to copy the gate that is not word for word. The file's own
   // `questions` go out in its place, with the four plain lines, no decision.
   test('a question headed with the stage that does not match the file word for word is replaced by the file\'s questions', () => {
     const root = tmp('fankeel-gate-');
     seed(root, MINE, { stage: 'survey', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
     agentsOn(root);
     handoff(root, { plain: PLAIN, questions: QUESTIONS, next: 'n' });
     const paraphrased = JSON.parse(JSON.stringify(QUESTIONS));
     paraphrased[0].question = 'Survey -> Design | fankeel : t，要不要繼續往 design 走？'; // same header, reworded question
     const out = run(GATE, root, { tool_input: { questions: paraphrased } });
     assert.equal(decisionOf(out), undefined);
     assert.deepEqual(sentOf(out), withLines(QUESTIONS));
     const rows = passRows(root);
     assert.equal(rows.length, 1);
     assert.equal(rows[0].fixed, true, 'a substituted gate is a fixed pass');
   });

   test('two questions headed with the stage are replaced by the one-question gate', () => {
     const root = tmp('fankeel-gate-');
     seed(root, MINE, { stage: 'survey', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
     agentsOn(root);
     handoff(root, { plain: PLAIN, questions: QUESTIONS, next: 'n' });
     const one = QUESTIONS[0];
     const out = run(GATE, root, { tool_input: { questions: [one, one] } });
     assert.equal(decisionOf(out), undefined);
     assert.deepEqual(sentOf(out), withLines(QUESTIONS));
   });

   test('the header match deciding whether a mismatch is an attempted gate copy is case-insensitive', () => {
     const root = tmp('fankeel-gate-');
     seed(root, MINE, { stage: 'survey', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
     agentsOn(root);
     handoff(root, { plain: PLAIN, questions: QUESTIONS, next: 'n' });
     const lower = JSON.parse(JSON.stringify(QUESTIONS));
     lower[0].header = 'survey';
     const out = run(GATE, root, { tool_input: { questions: lower } });
     assert.equal(decisionOf(out), undefined, 'survey still reads as an attempt at the Survey gate');
     assert.deepEqual(sentOf(out), withLines(QUESTIONS));
   });

   test('a copy under a move header of the stage that differs from the filed gate\'s header is replaced', () => {
     const root = tmp('fankeel-gate-');
     seed(root, MINE, { stage: 'survey', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
     agentsOn(root);
     const filed = JSON.parse(JSON.stringify(QUESTIONS));
     filed[0].header = '→Design';
     handoff(root, { plain: PLAIN, questions: filed, next: 'n' });
     const moved = JSON.parse(JSON.stringify(filed));
     moved[0].header = 'Survey→Plan';
     moved[0].options.pop();
     const out = run(GATE, root, { tool_input: { questions: moved } });
     assert.equal(decisionOf(out), undefined);
     assert.deepEqual(sentOf(out), withLines(filed));
   });
   ```

   In `tests/gate.test.js`, in place of the test at line 439:

   ```js
   test('a copy under the gate\'s own header that drops an option is replaced by the file\'s questions, though the header is not the stage', () => {
     const root = tmp('fankeel-gate-');
     seed(root, MINE, { stage: 'survey', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
     agentsOn(root);
     handoff(root, { plain: PLAIN, questions: OWN_HEAD, next: 'n' });
     const thin = JSON.parse(JSON.stringify(OWN_HEAD));
     thin[0].options.pop();
     const out = run(GATE, root, { tool_input: { questions: thin } });
     assert.equal(decisionOf(out), undefined);
     assert.deepEqual(sentOf(out), withLines(OWN_HEAD));
   });
   ```

   :422 與 :451 兩個「低重疊的另一題照原樣出去」測試不動。

3. 同一檔，:766 的抄錯測試改成代送：

   In `tests/gate.test.js`, in place of the test at line 766:

   ```js
   test('a botched copy of the gate is replaced by the file\'s questions and stamps gateAt', () => {
     const root = tmp('fankeel-gate-');
     seed(root, MINE, { stage: 'survey', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
     agentsOn(root);
     handoff(root, { plain: PLAIN, questions: QUESTIONS, next: 'n' });
     const botched = JSON.parse(JSON.stringify(QUESTIONS));
     botched[0].options[0].description = 'retyped by the controller';
     const out = run(GATE, root, { tool_input: askOf(botched) });
     assert.equal(decisionOf(out), undefined, 'the botched copy is not refused');
     assert.deepEqual(sentOf(out), withLines(QUESTIONS));
     assert.equal(Number.isFinite(readEntry(root, MINE).gateAt), true, 'the gate that went out stamped gateAt');
   });
   ```

4. 同一檔，:874 的 gate-19 測試：header 錯現在被修好放行，option two 錯仍退件。

   In `tests/gate.test.js`, in place of the test at line 874:

   ```js
   test('an uncontrolled stage: a wrong header is set right and sent; a gate still out of the gate-19 format is denied, naming the field', () => {
     const root = tmp('fankeel-gate-');
     seed(root, MINE, { stage: 'plan', started: '2026-09-19T09:30:12.345Z', configDir: tmp('fankeel-cfg-') });
     agentsAt(root, 'survey');
     reportFor(root);
     const good = [{ question: 'Plan -> Build | fankeel : t，照這份計畫做？', header: 'Plan→Build', multiSelect: false, options: [{ label: 'Go to Build (Recommended)', description: 'a' }, { label: 'Stay in Plan', description: 'b' }, { label: '暫停', description: 'c' }] }];
     const header = JSON.parse(JSON.stringify(good));
     header[0].header = '下一站';
     const fixed = run(GATE, root, { tool_input: askOf(header) });
     assert.equal(decisionOf(fixed), undefined);
     assert.deepEqual(sentOf(fixed), withLines(good));
     const bad = JSON.parse(JSON.stringify(good));
     bad[0].options[1].label = '再想想';
     const out = JSON.parse(run(GATE, root, { tool_input: askOf(bad) }));
     assert.equal(out.hookSpecificOutput.permissionDecision, 'deny');
     assert.match(out.hookSpecificOutput.permissionDecisionReason, /questions\[0\]\.options\[1\]\.label/);
     const ok = run(GATE, root, { tool_input: askOf(good) });
     assert.equal(decisionOf(ok), undefined);
     assert.deepEqual(sentOf(ok), withLines(good));
   });
   ```

5. 跑，看它們紅：

   ```
   node --test --test-force-exit tests/gate-format.test.js tests/gate.test.js
   ```

6. 實作。import 換掉 `formatProblem`：

   In `hooks/gate.js`, the `lib/handoff.js` require line:

   ```js
   const { handoffPath, answerPath, pendingPath, answersSince, answeredOf, handedOffSince, writeAnswer, readGate, patrolEntries, reportProblem, formatProblems, fixGate, PAUSE, skipReason, gateMatches, withCheckout } = require('../lib/handoff.js');
   ```

7. uncontrolled（沒有檔案 gate）路徑：把從 `// §6: the report first` 起、到 Task 4 步驟 17 寫的 plain 區塊結尾（`} catch (e) { /* housekeeping */ }`）為止的三段（reportMissing、gate-19、plain）整個換成一段；`thinGate` 與其後的 `emit` 保留，`emit` 的 opts 加上 `base` 與 `fixed`。`staged` 照 Task 4 的規則：stage gate 就記 pass，受控與否都記。

   In `hooks/gate.js`, in place of the reportMissing, gate-19 and plain blocks of the `if (!gate)` branch:

   ```js
            // §6, gate-19 and the plain parts, in one refusal (design §3). A gate
            // this session typed is first set right where the difference is
            // mechanical — the header, option one's case (lib/handoff.js fixGate)
            // — and that corrected copy is what goes out. Then every problem left
            // is named at once: the report missing at the handoff path
            // (controlled or not, so the station's gate page has what the user
            // is about to be asked), each gate-19 format problem, a broken plain
            // part. The refusal's intercept rule is the first problem's. Only on
            // the stage's gate (`isGate`): a question mid-stage owes no report. A
            // Back-to gate (backGate) takes the plain lines but is not refused.
            // Every stage gate let out writes its pass row (`staged`).
            const typed = payload.tool_input && payload.tool_input.questions;
            let base = typed;
            let fixed = false;
            let plain = null;
            let staged = false;
            try {
                const gated = Boolean(isGate(mine, typed));
                const own = Boolean(values && !controlled);
                staged = gated || Boolean(backGate(mine, typed));
                const next = nextStage(mine.stage, mine.route);
                const route = normaliseRoute(mine.route) || FULL_ROUTE;
                if (own && gated) {
                    const mended = fixGate(typed, next, route);
                    base = mended.questions;
                    fixed = mended.fixed.length > 0;
                }
                const problems = [];
                const why = values && gated && file ? reportMissing(file) : null;
                if (why) {
                    problems.push({ rule: 'no-report', text: 'fankeel: this gate cannot go out — ' + why + '. ' + (controlled
                        ? 'Wait for the stage agent to return that path, then copy its `json gate` block word for word.'
                        : 'Write this stage\'s report there, ending in a `json gate` block holding these questions (the station\'s gate page reads it), then ask again.') });
                }
                if (own && gated) {
                    for (const bad of formatProblems({ questions: base }, next, route)) {
                        problems.push({ rule: 'gate19-format', text: 'fankeel: this gate cannot go out — `' + bad.at + '`: ' + bad.detail + '. Rewrite it in the gate-19 format and ask again.' });
                    }
                }
                const filed = own && staged && file && !why ? readGate(file) : null;
                if (filed && !filed.invalid) {
                    const bad = plainProblem(filed.plain, todoIds(root).ids);
                    if (bad && gated) {
                        problems.push({ rule: 'plain-shape', text: 'fankeel: this gate cannot go out — `' + bad.at + '`: ' + bad.detail + '. The block in ' + file + ' needs ' + PLAIN_SHAPE + '. Fix it and ask again.' });
                    }
                    if (!bad) plain = filed.plain;
                }
                if (problems.length) {
                    refuse(problems.map((p) => p.text).join('\n'), problems[0].rule);
                    return;
                }
            } catch (e) { /* housekeeping */ }
    ```

   In `hooks/gate.js`, the last line of the `if (!gate)` branch:

   ```js
            return emit(withNote(said.length ? { systemMessage: said.join(' ') } : {}), payload, root, mine, values, { base, plain, pass: staged, fixed });
    ```

8. controlled 路徑：`looksLikeAttempt` 不再退件。在 `const matches = gateMatches(asked, gate.questions);` 之後加 `let fixed = false;`，把 `if (looksLikeAttempt) { refuse(…not match…word for word…); return; }` 與其後到 `return emit(…gate not confirmed…)`（Task 4 步驟 18 改過、帶 `pass` 的那一行）的區塊換成：

   In `hooks/gate.js`, in place of the `if (looksLikeAttempt)` refusal and the rest of the `if (!matches)` block:

   ```js
            if (!looksLikeAttempt) {
                // A question the user already answered at an earlier stage's gate is
                // the user's to settle once. Answers whose stage report was rewritten
                // after them (`stale`) are exempt: the gate may be a new question. So
                // are the earlier laps of the stage being worked (gate-3): a stage
                // entered again asks its gate about new work, and its last visit's
                // question reads like this one — verify-5 overlapped verify-4's
                // answer 0.70 on 2026-10-01. `answeredOf` still returns them, for the
                // brief.
                let answered = [];
                // Nor is a multi-question gate's opening routing question (`lead`): it
                // was about that gate's moment. A single-question gate has none.
                try { answered = answeredOf(root, mine).filter((a) => !a.stale && !a.lead && a.stage !== mine.stage); } catch (e) { /* housekeeping */ }
                const again = repeatOf(asked, answered);
                if (again) {
                    refuse('fankeel: already answered (' + again.stage + '): ' + again.question + ' -> ' + again.answer
                        + '. The user settled this at the ' + again.stage + ' gate; act on that answer instead of asking again.');
                    return;
                }
                // The controller's own question goes out as typed; a stage gate
                // among them still writes its pass row, with no plain lines (the
                // file's `plain` belongs to the file's gate).
                skip = skipReason({ stage: mine.stage, controlled, matches: false, agents, inflight: runningMark(mine, mine.stage), handoff: file });
                return emit(withNote(skip ? { systemMessage: 'fankeel: gate not confirmed — ' + skip + '.' } : {}), payload, root, mine, values, { pass: Boolean(isGate(mine, asked) || backGate(mine, asked)) });
            }
            // design §2: a botched copy — a paraphrase, a dropped option, a stale
            // draft — is not sent back to be typed again. The file's own
            // `questions` go out in its place, as a match does below: the same
            // gate-2 check, the in-flight mark cleared, the plain lines added.
            fixed = true;
        }
    ```

   In `hooks/gate.js`, the final `emit` of `main`:

   ```js
        return emit(withNote(idsWarning ? { systemMessage: 'fankeel: ' + idsWarning + '.' } : {}), payload, root, mine, values, { base, plain: gate.plain, pass: true, fixed });
    ```

9. 註解跟著改。`main` 裡 `// \`stage.agents\`: validate rather than substitute.`（:477-480）換成：

   In `hooks/gate.js`, in place of the comment above `let gate = null;`:

   ```js
        // `stage.agents`: the controller typed this AskUserQuestion call, so what
        // reaches this hook copies the handoff's gate word for word, is a botched
        // copy the file's own questions replace, or is a question of its own.
        // docs/archive/2026-09-19-survey-brain-design.md §6;
        // docs/90-agent/plans/2026-11-13-gate-first-try-design.md §2.
    ```

   檔頭（Task 4 寫的）第一段的「when a gate this session typed is out of the gate-19 format, and when the report's `plain` part is broken.」改成下面三行，並把第三段「is a botched copy and is denied, pointing the controller back at the file.」改成「is a botched copy: the file's own `questions` go out in its place, as a match's do, and its pass row says `fixed`.」：

   In `hooks/gate.js`, the end of the header's first paragraph:

   ```js
    // session typed is out of the gate-19 format once lib/handoff.js fixGate has
    // set its header and option one's case right, and when the report's `plain`
    // part is broken — every one of these named in a single refusal.
    ```

   In `hooks/gate.js`, the sentence in the header's third paragraph:

   ```js
    // the gate's first question past ATTEMPT_THRESHOLD, is a botched copy: the
    // file's own `questions` go out in its place, as a match's do, and its pass
    // row says `fixed`. A header match with
    ```

10. 跑，看它們綠，並確認沒有殘留：

    ```
    node --test --test-force-exit tests/gate-format.test.js tests/gate.test.js tests/gate-plain.test.js tests/gate-preanswer.test.js tests/gate-handover.test.js tests/gate-report.test.js tests/gate-batch.test.js tests/gate-patrol.test.js tests/away-sim.test.js tests/away-stops.test.js
    grep -n -E "formatProblem\b|does not match .*word for word" hooks/gate.js
    ```

    `grep` 只該剩 `formatProblems`（`\b` 排除它）— 也就是沒有輸出。

11. Commit：`git add hooks/gate.js tests/gate-format.test.js tests/gate.test.js`，訊息 `gate: set mechanical gate differences right, replace botched copies, refuse once with every problem`。

## Task 6: 不再叫 controller 先印四行

**Files:**
- Modify: `scripts/await.js` — `questionsSaid`（:225）不再交出四行、不再說 print，改說 hook 把它們放進卡片；刪掉用不到的 `plainLines` import（:24）
- Modify: `agents/fankeel-brain.md` — :192 的 `The controller prints these lines above the gate.`
- Modify: `docs/90-agent/reference/subagents.md:620-630` — :626「the gate」那一列裡說 gate.js 只驗證、不代送的四句，與放行記 `gate-pass` 一句
- Read: `lib/plain.js` — `withPlain`（A 組；文件句子照它的行為寫）
- Read: `docs/90-agent/plans/2026-11-13-gate-first-try-design.md` — §1、§2、§4，文件句子的依據
- Test: `tests/await.test.js`

**Interfaces:**
- Consumes: 索引 `## 共用介面` 的「`hooks/gate.js` 的行為」與 `gate-pass` 列兩列（文件照它們寫，不讀 Task 4／5 的程式）
- Produces: `await.js` 在有 `plain` 的 gate 下印的那一行，字面 `\nplain: hooks/gate.js puts this gate's four plain lines under its first question in the card — do not print them above the gate.`

**Dispatch:** implementer, opus — 三處文件句子要對上 Task 4／5 改過的 hook 行為，`subagents.md` 那一列很長，換句時要守住前後文法。

1. 寫會失敗的測試。在 `tests/await.test.js` :671（`a CRLF handoff prints its gate questions on one line that parses` 結尾）之後加：

   In `tests/await.test.js`, after the test ending at line 671:

   ```js
   // gate first-try design §1: hooks/gate.js puts the plain lines into the
   // question card, so await tells the controller not to print them and no
   // longer hands the lines over.
   test('a gate with plain says hooks/gate.js puts its lines in the card, and never asks for them printed', async () => {
       const f = fixture({ stage: 'survey', moves: [['survey', 1]] });
       at(path.join(f.task, 'survey.md'), Date.now(), 'report\n\n' + GATE_TICKS + 'json gate\n' + JSON.stringify(CRLF_GATE) + '\n' + GATE_TICKS + '\n');
       const out = await awaitCli.main(['--session', SID, '--root', f.root], f.env);
       assert.ok(out.text.includes('\nplain: hooks/gate.js puts this gate\'s four plain lines under its first question in the card — do not print them above the gate.'), out.text);
       assert.doesNotMatch(out.text, /print these lines/);
       assert.ok(!out.text.includes(CRLF_GATE.plain.done), 'the lines themselves are not handed over');
   });
   ```

2. 跑，看它紅：

   ```
   node --test --test-force-exit tests/await.test.js
   ```

3. 實作 `scripts/await.js`。刪掉 :24 `const { plainLines } = require('../lib/plain.js');`（檔內只有 :225 用它）。把 :214-228 的註解與 `questionsSaid` 換成：

   In `scripts/await.js`, in place of the comment above `QUESTIONS_SAID` through the end of `questionsSaid`:

   ```js
   // 2026-10-21 await-gate-crlf judgement: the controller copies a gate's
   // `questions` and nothing else — hooks/gate.js compares only those — so they
   // are printed here, parsed by the readGate the hook uses: one line, CRLF
   // gone. A group brain's report or a workflow hand-over: nothing.
   // await-13: fs.watch can fire while the handoff is still being written, so a
   // gate that is missing or fails readGate is read once more after
   // GATE_SETTLE_MS; still not, and the line says so instead of saying nothing.
   // It never opens with `questions: `, so nobody parses it as the gate.
   // docs/90-agent/plans/2026-11-13-gate-first-try-design.md §1: the gate's four
   // plain lines are not handed over — hooks/gate.js puts them under the first
   // question in the card (lib/plain.js withPlain), so the controller is told
   // only not to print them.
   const QUESTIONS_SAID = ' Its `questions:` line below is the gate in that file now, as AskUserQuestion takes them.';
   const PLAIN_SAID = '\nplain: hooks/gate.js puts this gate\'s four plain lines under its first question in the card — do not print them above the gate.';
   const GATE_SETTLE_MS = 300;
   function questionsSaid(gate) {
       if (gate && !gate.invalid) return '\nquestions: ' + JSON.stringify(gate.questions) + (gate.plain ? PLAIN_SAID : '');
       const why = gate ? 'its gate fails `' + gate.invalid + '`: ' + gate.detail : 'it holds no `json gate` block that parses yet';
       return '\nno questions: ' + why + ' — read the last `json gate` block in that file yourself and ask its questions exactly as written.';
   }
   ```

4. `agents/fankeel-brain.md` :192，句子換掉（前半行 `abstract verb stand for a whole sentence.` 不動）：

   In `agents/fankeel-brain.md`, line 192:

   ```md
   abstract verb stand for a whole sentence. `hooks/gate.js` puts these lines under the gate's first question in the card, so nobody prints them above the gate.
   ```

5. `docs/90-agent/reference/subagents.md` :626（「the gate」那一列，一整行）裡，換下面五處；每處先列那一行裡的原字串（text 區塊），再列換上去的新字串，其餘字不動。

   第一處，原字串：

   ```text
   validates rather than substitutes: the controller itself reads the handoff file's last `json gate` block and copies its `questions` array into its own `AskUserQuestion` call, word for word — no placeholder, no swap.
   ```

   換成下面這段：
   In `docs/90-agent/reference/subagents.md`, line 626, the opening of the gate row's third cell:

   ```md
   validates, then substitutes through `updatedInput` alone, with no `permissionDecision` (measured in the desktop app under auto mode on 2026-11-13: the user sees the rewritten questions and answers them keyed by the rewritten text): the controller reads the handoff file's last `json gate` block and copies its `questions` array into its own `AskUserQuestion` call; the hook appends the report's four `plain` lines under the first question (`withPlain`, `lib/plain.js`), so nobody prints them above the gate, and a botched copy goes out as the file's own `questions` instead.
   ```

   第二處，原字串：

   ```text
   (no label-width cap — that only ever bounded a hook `updatedInput` substitution this file no longer performs)
   ```

   換成下面這段：
   In `docs/90-agent/reference/subagents.md`, line 626, the label-width parenthesis:

   ```md
   (no label-width cap: the hook's `updatedInput` adds lines under the first question, sets a header and option one's case right, or sends the file's own already-checked `questions`, and never widens a label)
   ```

   第三處，原字串：

   ```text
   any other match clears the in-flight mark and writes nothing — unless `gate.station` is set and the station's answer arrived in time, in which case it allows the call with `updatedInput.answers` (docs/station.md
   ```

   換成下面這段：
   In `docs/90-agent/reference/subagents.md`, line 626, the match clause:

   ```md
   any other match clears the in-flight mark and sends the file's `questions` with the four plain lines under the first — unless `gate.station` is set and the station's answer arrived in time, in which case it allows the call with `updatedInput.answers`, keyed by that rewritten question, the one the station's pending file holds (docs/station.md
   ```

   第四處，原字串：

   ```text
   and only denies it as a botched copy attempt (a paraphrase, a typo, a stale draft), naming the file and telling the controller to copy `questions` exactly, once that ratio passes `ATTEMPT_THRESHOLD` (0.5);
   ```

   換成下面這段：
   In `docs/90-agent/reference/subagents.md`, line 626, the botched-copy clause:

   ```md
   and only treats it as a botched copy (a paraphrase, a typo, a stale draft) once that ratio passes `ATTEMPT_THRESHOLD` (0.5) — the file's own `questions` then go out in its place, with the four plain lines and no `permissionDecision`, and its `gate-pass` row carries `fixed: true`;
   ```

   第五處，原字串：

   ```text
   it appends a `離開` question through `updatedInput` alone, no `permissionDecision`. A `fankeel-brain` dispatched
   ```

   換成下面這段：
   In `docs/90-agent/reference/subagents.md`, line 626, before the brain-dispatch sentence:

   ```md
   it appends a `離開` question through `updatedInput` alone, no `permissionDecision`. Every stage gate it lets out (`isGate` or `backGate`), controlled or not, writes one `gate-pass` row to the intercept log (`decision: pass`, `fixed: true` when the hook set something right or sent the file's questions instead), which `scripts/sessions.js --intercepts` counts as `stage gates N, first try M (P%)`. A `fankeel-brain` dispatched
   ```

6. 跑，看它綠，並確認舊說法都不在了：

   ```
   node --test --test-force-exit tests/await.test.js tests/agents.test.js tests/inflight-text.test.js tests/gate-rewrite.test.js tests/init-docs.test.js tests/skills.test.js
   grep -n -E "print these lines|plainLines" scripts/await.js
   grep -n "The controller prints these lines" agents/fankeel-brain.md
   grep -n -E "validates rather than substitutes|no placeholder, no swap|writes nothing — unless|no longer performs" docs/90-agent/reference/subagents.md
   ```

   三個 `grep` 都應該沒有輸出。

7. Commit：`git add scripts/await.js agents/fankeel-brain.md docs/90-agent/reference/subagents.md tests/await.test.js`，訊息 `docs: the gate hook puts the plain lines in the card; nobody prints them`。

## Coverage

| promise | task |
|---|---|
| PreToolUse 只回 `hookSpecificOutput.updatedInput`、不帶 `permissionDecision`，AskUserQuestion 的 `questions`（題目句與選項 label）被換掉 | Task 4（`emit` 只回 `updatedInput` 的代送形狀照這個實測）、Task 6（`subagents.md` 寫明這個實測） |
| 同一個 hook 輸出的 `systemMessage` 在桌面 app 的題目卡片前看不到（使用者截圖）。判決的「would flip」條件成立：四行不能靠 systemMessage。 | Task 4（四行改走題目句，不靠 systemMessage） |
| 使用者看過示範卡片後選「四行塞進題目卡片」：hook 把報告檔的四行接在 `questions[0].question` 下方（空一行，每部分一行）。 | Task 4（`finalOf` + A 組 `withPlain`） |
| stage gate（`isGate` 或 `backGate`）放行時，hook 從報告檔 json gate 的 `plain` 取四行，經 `updatedInput` 接在第一題的 `question` 後面；不再翻 transcript，`plainUnprinted`、`waitForPlain`、`saidThisTurn` 與 `plain-*.json` 狀態檔一併刪除。 | Task 4 |
| `plain` 欄位本身的格式檢查（`plainProblem`）照舊，壞了仍退件（併入第 3 節的一次列完）。 | Task 4（照舊退件）、Task 5（併入一次列完） |
| 題目已經帶著這四行（controller 自己貼了）時不重複接。 | Task 4 |
| 預答、監控站代答、gate.away 的離開題都作用在改寫後的題目上，`answers` 的 key 是改寫後的題目句。 | Task 4（含監控站 pending 檔與 key 的測試） |
| 注入給 controller 的「先印四行」規則（`lib/stages.js` 的 Every gate 行、controller 的 `its plain lines printed above it`）與 `skills/fankeel/SKILL.md:461`、`enforcement.md:96`、`plain-language.md` 改成「四行由 hook 放進題目卡片，session 不必另印」。 | Task 6（同一說法的另外三處：`scripts/await.js:225`、`agents/fankeel-brain.md:192`、`subagents.md:626`）；`lib/stages.js`、`skills/` 與兩份 reference 屬 C 組（c-rules），本組只刪 `tests/gate-plain.test.js` :114-115 的舊斷言（Task 4 步驟 2），讓 C 可以改字面 |
| session 自己打的 gate：`header` 不等於 `gateHeader(from, to)` 時換成正確值；option one 只差大小寫（不分大小寫等於 `Go to <Next>`／`Back to <Stage>`）時換成正確大小寫。換完再跑格式檢查，剩下的才退件。 | Task 5 |
| controlled 站：題目「看起來是在抄 json gate」（現行 `looksLikeAttempt`）卻不逐字相符時，改以檔案的 `questions` 原文代送，不再退件 `not-word-for-word`。 | Task 5、Task 6（`subagents.md` 的 botched-copy 一句） |
| 代送一律只回 `updatedInput`、不帶 `permissionDecision`。實測 auto 模式可用，所以不另做 auto 模式的退件分支（判決原本的退路）；若之後 auto 模式開始拒絕，退件訊息會一次列完（第 3 節）。 | Task 4（`emit` 的單一輸出形狀）、Task 5 |
| `lib/stages.js:125` 的 `{{NEXT}}` 改注入字面的 option one（`Go to Plan`），讓第一次就寫對的機會變高；hook 的大小寫修正是第二道。 | struck — C 組（c-rules）擁有 `lib/stages.js` 與 `lib/render.js`；hook 的第二道（大小寫修正）在 Task 5 |
| session 自己打的 gate：`reportMissing`、gate-19 格式（`formatProblems` 全部）、`plainProblem` 收在同一封退件裡，`hooks/gate.js:544-561` 不再先 return。 | Task 5 |
| 退件的 intercepts 規則名取第一個問題的規則。 | Task 5 |
| stage gate 放行時，`intercept('gate-pass', 'pass', …)` 記一筆；代送放行另帶 `fixed: true`。 | Task 4（三個放行出口都記，含受控站上 controller 自己打的 stage gate）、Task 5（`fixed: true`）、Task 6（`subagents.md` 記下這一列） |
| `lib/intercepts.js` 的 `summary()` 把 `pass` 列從 `total` 與 `byRule` 排除（監控站與任務卡讀 `total`，不能被灌大），另回 `gates: { n, firstTry }`：一筆 pass 之前、同 session 同 stage 自上一筆 pass 以來沒有 gate.js 的 deny，就算首次通過。 | struck — A 組（a-lib）擁有 `lib/intercepts.js`；本組產出它讀的 `gate-pass` 列（Task 4） |
| `node scripts/sessions.js --intercepts` 多印一行 `stage gates N, first try M (P%)`。 | struck — A 組（a-lib）擁有 `scripts/sessions.js`；Task 6 的 `subagents.md` 句子引用這一行 |
