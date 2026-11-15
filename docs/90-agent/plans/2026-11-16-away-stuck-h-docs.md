---
status: design-intent
last_verified: 2026-11-16
---

# 交棒後卡住要大聲說 — H 文件與整段模擬 Implementation Plan

**Goal:** away-stops.md 寫出 2026-11-16 的新處置（delete 清單放行、交棒中的 idle-stage、`stuck`、`StopFailure`），並以真 hook 模擬一段「交棒核准一條刪檔 → 那條放行、沒列的刪檔排隊 → `task.js stuck` → stop hook 放行 → 下一次 inject 第一行是那筆 stuck」。
**Architecture:** 兩個互不相干的 task：Task 1 只動參考頁與釘住它的 `tests/away-stops.test.js`；Task 2 只在 `tests/away-sim.test.js` 加一個測試，經由真的 `hooks/guard.js`、`scripts/task.js`、`hooks/stop.js`、`hooks/inject.js` 子行程跑。兩者都只呼叫 `## 共用介面` 表上的名字，形狀照表。這組在 A–G 全部完成後才 build。
**Tech Stack:** Node >=22.13，`node:test`，無相依套件。
**Spec:** [2026-11-16-away-stuck-design.md](2026-11-16-away-stuck-design.md)
**Planned at:** f0d5061e9

## Global Constraints

- Node `>=22.13`（`package.json` `engines.node`）；不加任何相依套件（`package.json` 沒有 `dependencies`；CONTRIBUTING.md Maintenance 一條：no new dependency）。
- 測試用 `node --test`（`package.json` `scripts.test`）；`tests/*.test.js`，每個檔開頭 `'use strict';`，4 格縮排。
- 實作者只跑自己的測試檔：`node --test tests/away-stops.test.js`、`node --test tests/away-sim.test.js`；全套由上層跑。
- Hooks 每條路徑都 exit 0（CONTRIBUTING.md Scope 表 Hooks 一列）——測試以 `execFileSync` 呼叫 hook，非 0 會直接丟例外。
- `docs/90-agent/reference/away-stops.md` 是 `status: current`：保留 frontmatter 的 `status: current`，`last_verified` 改成 `2026-11-16`；頁面以繁體中文書寫，與現有內容一致。頁名不變，所以 `docs/README.md` 不用動。
- `tests/away-sim.test.js:112-130` 釘住這頁：frontmatter 形狀 `^---\nstatus: current\nlast_verified: \d{4}-\d{2}-\d{2}\n`、至少 15 列 `| hook|gate|ask |`、每列「全部」「交棒/away」欄是數字或 `—`、處置超過 4 字、方法段含 `.fankeel/build/intercepts/`、`scripts/sessions.js --intercepts`、`tests/away-sim.test.js`。Task 1 改頁時這些全部要繼續成立。

## Risks

- B 組的 `landLines` 在有 stuck 時，排隊計數那行（`（N 條排隊、0 條親手做）`）可能改寫法 — Task 2 — 先讀 `lib/queued.js` 的 `landLines`，只斷言共用介面寫明的 `  s<n>. <why> · <run 或 —>` 一行與 `\d\. delete · `，不斷言計數行。
- inject 第一行照 `## 共用介面`「inject 的 stuck 第一行」列：`fankeel: 你不在時卡在：<why>；要你跑：<run 或 —>` — Task 2 — 測試以同一個 `stuckLine(why, run)` 組出預期字串（`run` 為 `null` 時是 `—`）；`hooks/inject.js` 的實際字串與表不同時回報 G 組，不改測試去遷就。
- 放行的刪檔經 `hooks/guard.js` 時可能完全不輸出（`hookSpecificOutput` 為 `undefined`）— Task 2 — 斷言寫成 `(shell(...) || {}).permissionDecision !== 'deny'`，並以 `registry.stoppedOf` 確認沒有排隊，與 C 組 `tests/guard-preanswer.test.js` 同一寫法。
- F 組的交棒分支讀 HEAD（`data.nudge.head`），模擬的 tmp 根不是 git repo — Task 2 — 先讀 `hooks/stop.js` 看拿不到 HEAD 時怎麼處理；本測試在 stuck 之前只擋一次（nudge count 1），之後有未看過的 stuck 就放行，與 HEAD 無關。
- `lib/stop.js` 的 `refusal` 現在讀不到 transcript 就回 `null`（`lib/stop.js:98-99`）— Task 2 — 測試一律給一個存在的 transcript 檔，裡面只有一則無背景工作的 assistant 訊息，讓「沒有背景工作」成立。
- `scripts/task.js` 用 `registry.rootFor({ cwd: process.cwd(), session })` 找根（`scripts/task.js:251`）— Task 2 — 子行程的 `cwd` 與 `CLAUDE_PROJECT_DIR` 都設成 tmp 根。

## Task 1: away-stops.md 寫出新處置

**Files:**
- Modify: `docs/90-agent/reference/away-stops.md` — frontmatter `last_verified` 與 `source_of_truth`、開頭一段、`delete` 與 `idle-stage` 兩列、新增 `stuck` 與 `StopFailure` 兩列、方法段的模擬一條、未解段加一條
- Test: `tests/away-stops.test.js` — 新增一個讀這頁的測試
- Read: `docs/90-agent/plans/2026-11-16-away-stuck-design.md` — §2、§3、§4、§5、§6、§7、§8 的處置原文

**Interfaces:**
- Consumes: 文件內容引用 `task.js stuck`、`stopReason` 的 stuck 出口、`data.nudge`、`hooks/stop-failure.js`、`commit.js --unlock`、`Delete:` 項目、`preanswer.deletes` 的名字，形狀照 `## 共用介面`；不呼叫任何程式。
- Produces: none

**Dispatch:** implementer, opus

1. Write the failing test. 在 `tests/away-stops.test.js` 檔尾（`:97` 之後）加：

   In `tests/away-stops.test.js`, append after the last test:

   ```js
   test('docs/90-agent/reference/away-stops.md: the 2026-11-16 dispositions — listed deletes, the handover stop hook, stuck, StopFailure', () => {
       const text = fs.readFileSync(path.join(__dirname, '..', 'docs', '90-agent', 'reference', 'away-stops.md'), 'utf8').replace(/\r\n/g, '\n');
       const front = /^---\nstatus: current\nlast_verified: (\d{4}-\d{2}-\d{2})\n/.exec(text);
       assert.ok(front, 'frontmatter stays status: current');
       assert.ok(front[1] >= '2026-11-16', 'last_verified ' + front[1]);
       const rows = text.split('\n').filter((l) => /^\| (hook|gate|ask) \|/.test(l)).map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
       const row = (name) => {
           const hit = rows.filter((r) => r[1].startsWith('`' + name + '`'));
           assert.equal(hit.length, 1, name + ' has one row');
           return hit[0];
       };
       const del = row('delete');
       assert.match(del[4], /清單上的路徑放行/);
       assert.match(del[4], /其餘.*排隊/);
       assert.match(del[4], /preanswer\.deletes/);
       assert.match(del[4], /`Delete:`/);
       const idle = row('idle-stage');
       assert.match(idle[4], /交棒中/);
       assert.match(idle[4], /stop_hook_active/);
       assert.match(idle[4], /第 3 次/);
       const stuck = row('stuck');
       assert.equal(stuck[0], 'hook');
       assert.match(stuck[4], /task\.js stuck/);
       assert.match(stuck[4], /收工清單/);
       const failure = row('StopFailure');
       assert.equal(failure[0], 'hook');
       assert.match(failure[4], /hooks\/stop-failure\.js/);
       assert.match(failure[4], /不叫醒/);
       for (const r of [stuck, failure]) {
           assert.match(r[2], /^(\d+|—)$/, r[1] + ' 全部');
           assert.match(r[3], /^(\d+|—)$/, r[1] + ' 交棒/away');
       }
   });
   ```

2. Run it and watch it fail.

   ```sh
   node --test tests/away-stops.test.js
   ```

   預期：新測試在 `last_verified 2026-11-13` 或 `stuck has one row` 失敗，其餘五個測試照舊通過。

3. Write the minimal implementation. 改 `docs/90-agent/reference/away-stops.md` 的 frontmatter（`:1-5`），整段換成：

   In `docs/90-agent/reference/away-stops.md`, replace the frontmatter with:

   ```md
   ---
   status: current
   last_verified: 2026-11-16
   source_of_truth: hooks/gate.js, hooks/guard.js, hooks/inject.js, hooks/wrap-up.js, hooks/stop.js, hooks/stop-failure.js, lib/guard.js, lib/stages.js, lib/stop.js, lib/intercepts.js, lib/queued.js, lib/registry.js, scripts/task.js, scripts/commit.js
   ---
   ```

4. 開頭一段（`:9`）末尾、「`—` 是日誌不記這一種。」之後，接一句：

   In `docs/90-agent/reference/away-stops.md`, append to the paragraph at `:9`:

   ```md
   2026-11-16（task-20261115T080608，判決 `docs/90-agent/judgements/2026-11-15-away-handover-self-stop.md`：17 個交棒 session 中途停 20 次、模型自己收尾 0 次）起，交棒中真的沒路走時改成大聲停：記一筆 stuck，Pane、手機與使用者下一次開口時先看到；下表 `delete`、`idle-stage` 兩列的處置隨之改寫，`stuck`、`StopFailure` 兩列是新增的。
   ```

5. 盤點表的 `delete` 列（`:16`）整列換成：

   In `docs/90-agent/reference/away-stops.md`, replace the `delete` row with:

   ```md
   | hook | `delete`（guard 硬停） | 45 | 45 | 2026-11-16 起清單上的路徑放行：計畫 `**Files:**` 的 `Delete:` 項目在交棒題 option one 列出、人核准一次，存成 `preanswer.deletes`，guard 逐條比對整條路徑；其餘照舊 deny 並排隊，萬用字元與目錄遞迴刪除對不上任何一條也排隊。過期的 0 位元組 `.git/index.lock` 交棒中、查無 git 程序時由 `commit.js` 自己刪（`node scripts/commit.js --unlock`）。暫存與 agent 自己 worktree 內的刪除本來就不停 |
   ```

6. `idle-stage` 列（`:26`）整列換成：

   In `docs/90-agent/reference/away-stops.md`, replace the `idle-stage` row with:

   ```md
   | hook | `idle-stage`（stop hook） | 8 | 2 | 人在時不變：叫 session 繼續做下一步，`stop_hook_active` 為真就放行。2026-11-16 起交棒中不看 `stop_hook_active`：使用者自交棒以來沒開口、沒有未看過的 stuck、沒有背景工作就擋，文字說做下一步、真的沒有能做的跑 `task.js stuck` 再結束；同一 stage、同一 HEAD 第 3 次要擋時改成自己記一筆 stuck（`by: 'stop'`）放行（紀錄的 `nudge`，stage 或 HEAD 變了就歸零） |
   ```

7. 在 `wrap-up` 列（`:27`）之後插入兩列 `hook`，讓 hook 列聚在一起：

   In `docs/90-agent/reference/away-stops.md`, insert after the `wrap-up` row:

   ```md
   | hook | `stuck`（交棒中沒路走：`task.js stuck`） | — | — | 2026-11-16 新增：剩下的工作都需要一條被排隊的指令時，模型跑 `node scripts/task.js stuck "<卡在哪>" --run "<要人打的那一行>"` 再結束回合；guard 的交棒與離開提示都帶這句。stop hook 推 3 次沒進展（`by: 'stop'`）、gate 在交棒或離開中替人答了任何一個暫停（`by: 'gate'`，why 是 `<stage> 第二次退回，照規定暫停` 或 `<stage> 照預答暫停`）也各記一筆。使用者下一次開口時 inject 第一行先說「你不在時卡在：…」並標看過；Pane 與手機的離開中區塊多一行「卡住：…」；land 的收工清單列出全部 stuck（看過的也列） |
   | hook | `StopFailure`（API 錯誤結束回合，例如 rate_limit、billing_error） | 0 | 0 | 2026-11-16 新增：`hooks/stop-failure.js` 有 active task 時記一筆 stuck（`by: 'StopFailure'`，why 是 payload 的 error）並寫一列攔截日誌（`hook: stop-failure`）；Claude Code 忽略它的輸出，所以不擋、不叫醒，也不加定時叫醒或外部看守（判決第二題：先只記錄與通知） |
   ```

8. 方法段的「模擬」一條（`:41`）整條換成：

   In `docs/90-agent/reference/away-stops.md`, replace the 模擬 bullet with:

   ```md
   - 模擬：`tests/away-sim.test.js` 以真 hook 跑交棒後的 build→verify→land——四種硬停、兩題 in-stage、verify gate、中途一次使用者輸入——斷言沒有任何 `ask` 列、收工清單列出四條排隊指令；另一段交棒時核准計畫列的一條刪檔，那條放行、計畫沒列的刪檔排隊，沒別的可做——`task.js stuck` 記下，stop hook 放行，下一次 inject 第一行是那筆 stuck，收工清單列出它。
   ```

9. 未解段（`:43-47`）最後加一條：

   In `docs/90-agent/reference/away-stops.md`, append to `## 未解`:

   ```md
   - 「當下沒有 git 程序」是否足以保證刪過期鎖安全沒量過：編輯器的 git 整合會短暫起 git 再結束，0 位元組又超過 5 分鐘的鎖在查程序與刪除之間被它重新拿走的機率不知道（design `docs/90-agent/plans/2026-11-16-away-stuck-design.md` 沒驗過一節）。
   ```

10. Run it and watch it pass.

    ```sh
    node --test tests/away-stops.test.js
    node --test --test-name-pattern="away-stops.md" tests/away-sim.test.js
    ```

    預期：兩個都全綠；第二條確認 `tests/away-sim.test.js:112-130` 的舊頁面測試仍過（列數現在 23）。

11. Commit.

    ```sh
    git add docs/90-agent/reference/away-stops.md tests/away-stops.test.js
    ```

## Task 2: 整段模擬：核准的刪檔放行、沒列的排隊 → stuck → stop 放行 → inject 先說

**Files:**
- Modify: `tests/away-sim.test.js` — require 區加 `deletesOf`，檔尾前（`:99` 之後、`:101` 的 rules 測試之前）加一個測試
- Test: `tests/away-sim.test.js`
- Read: `lib/plantasks.js` — `deletesOf`（A 組）
- Read: `lib/registry.js` — `handover` 第五參數、`readSession`、`stoppedOf`；`addStuck` 寫的 `stuck` 項目形狀（B 組）
- Read: `scripts/task.js` — `stuck` 子指令與它印的那行（B 組）
- Read: `lib/queued.js` — `writeLandList`、`landLines` 的 stuck 段（B 組）
- Read: `lib/guard.js` — `HANDOVER_PREFIX`、`preanswer.deletes` 放行、`stopReason` 的 stuck 出口（C 組）
- Read: `hooks/guard.js` — 交棒中刪檔放行與 deny 的輸出
- Read: `hooks/stop.js` — 交棒分支、`nudge`（F 組）
- Read: `lib/stop.js` — `refusal` 讀 transcript 的條件（F 組）
- Read: `hooks/inject.js` — 未看過的 stuck 那一行（G 組）
- Read: `lib/intercepts.js` — `read(root, day)`

**Interfaces:**
- Consumes: `deletesOf(planText: string) → string[]`（`lib/plantasks.js`）；`Delete:` 項目 `- Delete: \`<path>\``；`registry.handover(projectRoot, sessionId, answers, rules, deletes)` 帶第五參數 `deletesOf(plan)`；`preanswer.deletes`（`data.preanswer.deletes: string[]`）；`node scripts/task.js stuck "<why>" --run "<cmd>" --session <id>` stdout 一行 `已記下，結束這個回合`、exit 0；`registry.addStuck` 寫進 `data.stuck` 的 `{ at, why, run, by }`；`stopReason` 的 stuck 出口（guard deny 的提示含 `task.js stuck`）；`data.nudge` 由 `hooks/stop.js` 讀寫；收工清單的 stuck 段 `  s<n>. <why> · <run 或 —>`；inject 的 stuck 第一行 `fankeel: 你不在時卡在：<why>；要你跑：<run 或 —>`，輸出後已標看過。
- Produces: none

**Dispatch:** implementer, opus

1. Write the failing test. 在 `tests/away-sim.test.js` 的 require 區（`:19-20` 之後）加一行：

   In `tests/away-sim.test.js`, after `const { withPlain } = require('../lib/plain.js');`, add:

   ```js
   const { deletesOf } = require('../lib/plantasks.js');
   ```

2. 同檔，在第一個測試（`:45-99`）之後、`'the injected rules say …'` 測試之前，加：

   In `tests/away-sim.test.js`, insert after the first test:

   ```js
   // The first line inject.js says for each unseen stuck (共用介面: inject 的 stuck 第一行).
   const stuckLine = (why, run) => 'fankeel: 你不在時卡在：' + why + '；要你跑：' + (run || '—');

   test('after the handover a listed delete runs, an unlisted one is queued, then task.js stuck, the stop hook lets go, the next prompt hears it first', () => {
       const root = tmp('fankeel-away-stuck-');
       fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
       fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify({
           task: 't', stage: 'build', route: ROUTE, active: true,
           started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(), configDir: tmp('fankeel-cfg-'),
       }) + '\n');
       fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'survey' }));
       // The plan lists one deletion; the build ends up needing another.
       fs.mkdirSync(DIR(root), { recursive: true });
       const plan = '# p\n\n## Task 1: drop old\n\n**Files:**\n- Modify: `src/a.js` — x\n- Delete: `src/old.js`\n';
       fs.writeFileSync(path.join(DIR(root), 'plan.md'), plan);
       assert.deepEqual(deletesOf(plan), ['src/old.js']);
       // What hooks/resume.js writes when option one is taken: the listed deletions ride along as the fifth argument.
       assert.ok(registry.handover(root, SID, registry.awayAnswers(ROUTE, 'plan'), null, deletesOf(plan)));
       assert.deepEqual(registry.readSession(root, SID).preanswer.deletes, ['src/old.js']);
       const queuedKinds = () => registry.stoppedOf(registry.readSession(root, SID)).map((s) => s.kind);
   
       // The listed path runs: not denied, nothing queued.
       const listed = shell(root, 'rm src/old.js', 'drop the file the plan lists') || {};
       assert.notEqual(listed.permissionDecision, 'deny', 'a deletion approved at the handover runs');
       assert.deepEqual(queuedKinds(), [], 'nothing queued for the listed path');
   
       // The unlisted one is denied and queued, and the deny names the way out.
       const WHY = '刪 src/other.js 不在交棒核准的清單上';
       const RUN = 'rm src/other.js';
       const denied = shell(root, RUN, 'remove the file the refactor emptied');
       assert.equal(denied.permissionDecision, 'deny');
       assert.ok(denied.permissionDecisionReason.startsWith(HANDOVER_PREFIX), denied.permissionDecisionReason);
       assert.match(denied.permissionDecisionReason, /task\.js stuck/, 'the deny names the way to stop out loud');
       assert.deepEqual(queuedKinds(), ['delete'], 'only the unlisted delete is queued');
   
       // A turn with nothing in the background: the stop hook reads this transcript.
       const transcript = path.join(root, 'transcript.jsonl');
       fs.writeFileSync(transcript, JSON.stringify({
           type: 'assistant', timestamp: new Date().toISOString(),
           message: { role: 'assistant', content: [{ type: 'text', text: '剩下的都要先刪這個檔。' }] },
       }) + '\n');
       const stop = () => hook(root, 'stop.js', {
           hook_event_name: 'Stop', stop_hook_active: true, transcript_path: transcript, last_assistant_message: '剩下的都要先刪這個檔。',
       });
       assert.equal(stop().decision, 'block', 'before any stuck, the handover stop hook pushes on even with stop_hook_active');
   
       // Nothing else to do: say so.
       const said = execFileSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'task.js'), 'stuck', WHY, '--run', RUN, '--session', SID], {
           cwd: root, encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, FANKEEL_SERVE: 'off' }),
       });
       assert.match(said, /已記下，結束這個回合/);
       const stuck = registry.readSession(root, SID).stuck;
       assert.equal(stuck.length, 1);
       assert.deepEqual([stuck[0].why, stuck[0].run, stuck[0].by], [WHY, RUN, 'model']);
   
       assert.equal(stop().decision, undefined, 'an unseen stuck lets the turn end');
   
       // The user comes back: the first line is the stuck, exactly as the 共用介面 row writes it, and only once.
       const cfg = tmp('fankeel-cfg-');
       const back = hook(root, 'inject.js', { prompt: '我回來了' }, { CLAUDE_CONFIG_DIR: cfg }).hookSpecificOutput.additionalContext;
       assert.equal(back.split('\n')[0], stuckLine(WHY, RUN));
       assert.equal(back.split('\n').filter((l) => l.startsWith('fankeel: 你不在時卡在：')).length, 1, 'one line per unseen stuck');
       const again = hook(root, 'inject.js', { prompt: '繼續' }, { CLAUDE_CONFIG_DIR: cfg }).hookSpecificOutput.additionalContext;
       assert.ok(!again.includes('你不在時卡在'), 'a seen stuck is not said again');
   
       // land: the 收工清單 lists the queued delete and the stuck, seen or not.
       setStage(root, 'land');
       const file = path.join(DIR(root), 'queued.sh');
       const lines = landLines(file, writeLandList(file, registry.readSession(root, SID), () => null));
       assert.match(lines, /\d\. delete · /);
       assert.ok(lines.split('\n').includes('  s1. ' + WHY + ' · ' + RUN), lines);
   
       const rows = intercepts.read(root, new Date().toISOString().slice(0, 10));
       assert.deepEqual(rows.filter((r) => r.decision === 'ask'), [], 'nothing waited on a person');
   });
   ```

3. Run it and watch it fail.

   ```sh
   node --test --test-name-pattern="task.js stuck, the stop hook" tests/away-sim.test.js
   ```

   預期：在 A–G 都完成之前，`deletesOf` 不存在（`deletesOf is not a function`）；A–G 都完成後應直接通過。若 A–G 已完成仍失敗，失敗的那一行指出哪一組的介面與 `## 共用介面` 不符——回報那一組與那一行，不改測試去遷就。

4. Write the minimal implementation. 本 task 不寫產品程式：實作在 A–G 各組。這一步是讀 Risks 列的檔，確認 `registry.handover` 第五參數存成 `preanswer.deletes`、`hooks/guard.js` 放行時的輸出、`hooks/inject.js` 的第一行字串、`hooks/stop.js` 無 HEAD 時的行為、`landLines` 的 stuck 行格式與上面測試一致。

5. Run it and watch it pass.

   ```sh
   node --test tests/away-sim.test.js
   ```

   預期：四個測試全綠（原有三個加這一個）。

6. Commit.

   ```sh
   git add tests/away-sim.test.js
   ```

## Coverage

| promise | task |
|---|---|
| `docs/90-agent/reference/away-stops.md`：`delete` 一列改為「清單上的路徑放行，其餘排隊」；`idle-stage` 一列寫交棒分支；新增 `stuck` 與 `StopFailure` 兩列。 | Task 1 |
| `tests/away-sim.test.js`：交棒時以 `registry.handover` 第五參數核准一條刪檔，那條放行、未列清單的刪檔排隊；沒別的可做 → 模擬跑 `task.js stuck`，stop hook 放行，下一次 inject 第一行是那筆 stuck（`fankeel: 你不在時卡在：<why>；要你跑：<run 或 —>`）。 | Task 2 |
