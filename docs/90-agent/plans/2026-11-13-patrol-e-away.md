---
status: design-intent
last_verified: 2026-11-13
---

# 交棒後停點全走推薦 Implementation Plan

**Goal:** 交棒（plan gate 的第一個選項）或 `task.js away` 之後，沒有任何停點等人：問題走 `(Recommended)` 或被拒絕並說明怎麼改，硬停與鄰居檔案的寫入一律排隊進收工清單；並交出近期停點盤點表與一段跑過真 hook 的 build→land 模擬。

**Architecture:** `lib/guard.js` 新增 `awayInForce`（有預答且交棒或 away）與 `awayVerdict`（碰撞 ask 改成排隊的 deny），`hooks/guard.js` 與 `hooks/gate.js` 讀它：gate 在 away 時把單選且唯一 `(Recommended)` 的題目作答，其他題目以 `away-unanswered` 拒絕，不再落到使用者或 HOLD。`lib/stages.js` 的三段注入規則改寫成同一套說法；`hooks/wrap-up.js` 在交棒／away 中拒絕下一步框時不再叫 controller 改問使用者，而是取推薦選項、記進收工清單。盤點表 `docs/90-agent/reference/away-stops.md` 以攔截日誌與 transcript 計數，方法寫在頁內可重跑。

**Tech Stack:** Node.js ≥ 22.13（`package.json` engines），CommonJS，`node:test`，無任何相依套件。

**Spec:** [../records/task-20261112T194201/survey.md](../records/task-20261112T194201/survey.md)（Ready away-12；條目 `docs/90-agent/todo/away-12.md`）

## Global Constraints

- Node `>=22.13`（`package.json` 的 `engines.node`）；不加任何相依套件——`package.json` 沒有 `dependencies`，CONTRIBUTING.md:41 寫明 no new dependency。
- 每個 hook 在每條路徑都 exit `0`，連自己的錯誤也是（CONTRIBUTING.md:22）；hook 裡的副作用一律包在 `try { … } catch (e) { /* housekeeping */ }`，照 `hooks/guard.js`、`hooks/gate.js` 現有寫法。
- `lib/` 不 require `scripts/` 或 `hooks/`，只能反向（CONTRIBUTING.md:20）。`hooks/gate.js` 可以 require `lib/guard.js`。
- 每個匯出的名字都要有 importer；新測試檔要先 `git add` 才會被 `tests/source.test.js` 看到（CONTRIBUTING.md:24）。
- 新文件頁要在同一個變更裡加索引列（CONTRIBUTING.md:25）——`docs/README.md` 在本組 owns，Task 3 在同一個 commit 加 `away-stops.md` 那一列。
- 4 空格縮排、檔首 `'use strict';`、`require` 載入，照 `hooks/*.js`、`lib/*.js` 現有檔案。
- 測試：實作者只跑自己的 `node --test tests/<file>`；父 session 在 commit 一組前跑 `node scripts/suite.js --fast`（fankeel-plan SKILL）。
- 這些不屬本組的測試釘住現有行為，必須原封不動保持綠：`tests/gate-handover.test.js`、`tests/gate-preanswer.test.js`、`tests/away-hold.test.js`、`tests/stages-preanswer.test.js`、`tests/queued.test.js`、`tests/guard-preanswer.test.js`、`tests/enforcement-handover.test.js`、`tests/wrap-up.test.js`。
- `tests/stages-preanswer.test.js:85-86` 釘住兩句：`after the plan-gate handover or \`task.js away\` they are denied and queued for the 收工清單` 與 `exactly one \`(Recommended)\` option is answered with it`；`:82` 釘住 away 規則含 `denied and queued`。改寫 `lib/stages.js` 時三句都要留著。
- Commit 照 `f6e7078b9`：`fix: <一句>`，內文逐檔一條 `- path: 做了什麼`，結尾 `Co-Authored-By:` 行。版本號由父 session 在 land 後用 `scripts/version.js` 動，任務不動。
- 只能 `Modify:`／`Test:` 本組 owns 的路徑：`hooks/inject.js`、`hooks/gate.js`、`hooks/guard.js`、`lib/guard.js`、`lib/stagegate.js`、`lib/stages.js`、`docs/90-agent/reference/away-stops.md`、`docs/README.md`、`hooks/wrap-up.js`、`tests/wrap-up-away.test.js`、`tests/away-stops.test.js`、`tests/away-sim.test.js`、`docs/90-agent/todo/away-12.md`。

## Risks

- `tests/gate-handover.test.js:66-75` 要求交棒中、`preanswer` 為 undefined 的 stage gate 原樣送出（`{}`）——Task 1 會碰到——`awayInForce` 必須要求有預答；Task 1 先跑這支測試確認仍綠。
- `tests/gate-handover.test.js:77-95` 要求判官的 `ask human:` 題目交棒中仍原樣問人、不寫攔截列——Task 1——`emit` 的 `opts.judged` 分支不進 `awayMiss`；這一處等人的停點留著，Task 3 的盤點表列為未解。
- `tests/away-hold.test.js` 要求只有 `leavingAt`（答了 要離開、沒選自動）時題目被 HOLD——Task 1——`awayInForce` 在沒預答時回 false，HOLD 照舊；Task 1 跑這支確認。
- `docs/90-agent/reference/enforcement.md` 的 scope 表 away 欄寫 in-stage 問題 `held`；Task 1 後有預答的 away 會作答，該格變舊。它的測試只比對文件字樣，不會紅，但頁面不在 owns——Task 3——寫進盤點頁的未解段並在回報點名。
- 碰撞 ask（`decide()` 回 `ask`）的端到端測試需要一個 live 鄰居，`lib/live.js` 的存活判斷不好在暫存目錄偽造——Task 1——只對 `awayVerdict` 做單元測試，hook 內的接線照程式碼審。
- 模擬測試的攔截列要靠子程序從 `CLAUDE_PROJECT_DIR` 找到 root 才會寫——Task 2——`tests/gate-handover.test.js:41` 已證明 gate 這條會寫；Task 2 先斷言列數 ≥ 7 再看內容。
- `tests/wrap-up.test.js:36-41` 要求人在時的拒絕以 `fankeel: the next-step box` 開頭且含 `AskUserQuestion`——Task 2——away 分支保留同一個開頭，只在 `registry.handedOver` 或 `awayInForce` 時換後半句；只答 要離開（沒有預答）時照舊叫人用 AskUserQuestion，因為 hooks/gate.js 會 HOLD 那題。`hooks/wrap-up.js` 新 require `lib/guard.js`（Task 1 已匯出 `awayInForce`），所以 Task 2 必須在 Task 1 commit 後才開始。
- 盤點表的 ask 次數來自 transcript，判斷「交棒後」靠 tool_result 裡的交棒答案字樣——Task 3——頁內寫明來源、方法與腳本，次數以重跑結果為準。

## Task 1: away 時 gate 作答或拒絕、碰撞 ask 改排隊

**Files:**
- Modify: `lib/guard.js:855-975` — 在 `stopReason` 後加 `awayInForce`、`awayVerdict`，並加進 `module.exports`
- Modify: `hooks/guard.js:15-360` — 第 17 行的 import 與碰撞判決經 `awayVerdict`；排隊時寫 `registry.setStopped`
- Modify: `hooks/gate.js:55-290` — import、`handoverFor` 在 away 也作答；新增 `awayMiss`；`emit` 在 away 時拒絕作答不了的題目
- Read: `lib/registry.js` — `preanswerOf`、`handedOver`、`setStopped(root, sessionId, kind, command, extra)` 的形狀，不改
- Read: `lib/intercepts.js` — `read(root, day)` 與列的 `hook`／`rule`／`decision`／`mode`，不改
- Read: `tests/gate-handover.test.js` — seed 與 `ask()` 的寫法，照抄形狀，不改
- Read: `tests/gate-preanswer.test.js` — verify 報告與 `json gate` 區塊的 fixture，不改
- Read: `tests/plain-fixture.js` — gate 報告的 `plain` 四段
- Read: `tests/tmp.js` — 暫存目錄
- Test: `tests/away-stops.test.js`

**Interfaces:**
- Consumes: `registry.preanswerOf(data) → object|null`、`registry.handedOver(data) → boolean`、`registry.setStopped(root, sessionId, kind, command, extra) → boolean`（`lib/registry.js`）；`QUEUE_PREFIX`、`HANDOVER_PREFIX`（`lib/guard.js` 既有）；`lib/stages.js` 的 `controlling`、`nextStage`、`normaliseRoute`、`FULL_ROUTE`（既有，本組只改三個規則字串，這四個名字不動）
- Produces: `awayInForce`, `awayVerdict`, `away-unanswered`. `awayInForce(data: object|null) → boolean`——有 `preanswer` 且（`leavingAt` 為有限數字或 `handoverAt` 為非空字串）；`awayVerdict(data, verdict: {decision: string, reason: string}|null) → verdict`——away 中的 `ask` 變成 `{ decision: 'deny', queued: true, reason: <QUEUE_PREFIX 或 HANDOVER_PREFIX 開頭> + 原 reason }`，其餘原物件返回；兩者由 `lib/guard.js` 匯出。`hooks/gate.js` 的新攔截列：`hook: 'gate'`、`rule: 'away-unanswered'`、`decision: 'deny'`；拒絕理由開頭 `fankeel: the user is away (`。away（非交棒）時的作答理由開頭 `fankeel: answered while the user is away (task.js away): `。

**Dispatch:** implementer, sonnet — 程式碼都在 plan 裡；照抄加測試。

1. Write the failing test

    In `tests/away-stops.test.js`, create the file:

    ```js
    'use strict';

    // away-12: while the user is away on purpose — the plan-gate handover or
    // `task.js away`, with this task's pre-answers — nothing waits on a person.
    // lib/guard.js awayInForce says when; awayVerdict turns a collision ask into a
    // queued deny; hooks/gate.js answers or refuses every question it can.

    const test = require('node:test');
    const assert = require('node:assert/strict');
    const fs = require('node:fs');
    const path = require('node:path');
    const { execFileSync } = require('node:child_process');
    const tmp = require('./tmp.js');
    const lib = require('../lib/intercepts.js');
    const { awayInForce, awayVerdict, HANDOVER_PREFIX, QUEUE_PREFIX } = require('../lib/guard.js');
    const PLAIN = require('./plain-fixture.js');

    const SID = 'aaaaaaaa-0000-4000-8000-0000000000e1';
    const TICKS = '`'.repeat(3);
    const AT = '2026-11-13T03:00:00.000Z';
    const PRE = { answers: { build: 'Recommended', verify: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 };
    const HANDED = { handoverAt: AT, preanswer: PRE };

    function seed(over) {
        const root = tmp('fankeel-away-stops-');
        fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
        fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify(Object.assign({
            task: 't', stage: 'build', route: ['plan', 'build', 'verify', 'land'], active: true,
            started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(), configDir: tmp('fankeel-cfg-'),
        }, over)) + '\n');
        fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'survey' }));
        return root;
    }
    const entry = (root) => JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), 'utf8'));
    function ask(root, questions) {
        const out = execFileSync(process.execPath, [path.join(__dirname, '..', 'hooks', 'gate.js')], {
            input: JSON.stringify({ session_id: SID, cwd: root, tool_name: 'AskUserQuestion', tool_input: { questions } }),
            encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
        }).trim();
        return out ? JSON.parse(out) : {};
    }
    const q = (labels) => [{ question: '用哪個 port？', header: 'port', multiSelect: false, options: labels.map((label) => ({ label, description: 'd' })) }];
    const today = () => new Date().toISOString().slice(0, 10);

    test('awayInForce: a pre-answer plus a handover or leavingAt, nothing less', () => {
        assert.equal(awayInForce({ preanswer: PRE, handoverAt: AT }), true);
        assert.equal(awayInForce({ preanswer: PRE, leavingAt: 1 }), true);
        assert.equal(awayInForce({ preanswer: PRE }), false);
        assert.equal(awayInForce({ leavingAt: 1 }), false, '要離開 alone is held by hooks/gate.js, not answered');
        assert.equal(awayInForce({ handoverAt: AT }), false);
        assert.equal(awayInForce(null), false);
    });

    test('awayVerdict: a collision ask becomes a queued deny while away; anything else is unchanged', () => {
        const asked = { decision: 'ask', reason: 'fankeel: src/a.js is claimed by another session.' };
        const handed = awayVerdict({ preanswer: PRE, handoverAt: AT }, asked);
        assert.equal(handed.decision, 'deny');
        assert.equal(handed.queued, true);
        assert.ok(handed.reason.startsWith(HANDOVER_PREFIX), handed.reason);
        assert.ok(handed.reason.includes(asked.reason), 'the neighbour decide() named stays in the reason');
        assert.ok(awayVerdict({ preanswer: PRE, leavingAt: 1 }, asked).reason.startsWith(QUEUE_PREFIX));
        assert.equal(awayVerdict({ preanswer: PRE }, asked), asked);
        const deny = { decision: 'deny', reason: 'r' };
        assert.equal(awayVerdict({ preanswer: PRE, leavingAt: 1 }, deny), deny);
        assert.equal(awayVerdict({ preanswer: PRE, leavingAt: 1 }, null), null);
    });

    test('after the handover a question with no (Recommended) mark is refused, not left waiting', () => {
        const root = seed(HANDED);
        const out = ask(root, q(['3000', '8080'])).hookSpecificOutput;
        assert.equal(out.permissionDecision, 'deny');
        assert.match(out.permissionDecisionReason, /the user is away \(the plan-gate handover\), so this question is not asked/);
        assert.match(out.permissionDecisionReason, /note "later: /);
        const rows = lib.read(root, today());
        assert.deepEqual([rows[0].hook, rows[0].rule, rows[0].decision, rows[0].mode], ['gate', 'away-unanswered', 'deny', 'handover']);
    });

    test('under task.js away an in-stage question takes its (Recommended) option instead of being held', () => {
        const root = seed({ leavingAt: Date.now() - 1000, preanswer: PRE });
        const out = ask(root, q(['3000 (Recommended)', '8080'])).hookSpecificOutput;
        assert.equal(out.permissionDecision, 'allow');
        assert.deepEqual(out.updatedInput.answers, { '用哪個 port？': '3000 (Recommended)' });
        assert.match(out.permissionDecisionReason, /^fankeel: answered while the user is away \(task\.js away\): /);
        assert.equal(entry(root).awayAt, undefined, 'nothing was held, so nothing compacts or asks again');
    });

    test('after the handover a stage gate its report cannot pre-answer is refused, naming the report', () => {
        const root = seed(Object.assign({ stage: 'verify' }, HANDED));
        const gate = [{ question: 'Verify -> Land | fankeel : t　驗過了，進 land？', header: 'Verify→Land', multiSelect: false, options: [
            { label: 'Go to Land', description: 'a' }, { label: 'Stay in Verify', description: 'b' }, { label: '暫停', description: 'c' }] }];
        const file = path.join(root, '.fankeel', 'build', 'task-20260919T093012', 'verify.md');
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, '# verify\n\n' + TICKS + 'json gate\n' + JSON.stringify({ plain: PLAIN, questions: gate, next: 'n' }) + '\n' + TICKS + '\n');
        const out = ask(root, gate).hookSpecificOutput;
        assert.equal(out.permissionDecision, 'deny');
        assert.match(out.permissionDecisionReason, /`json gate` block in .*verify\.md/);
    });
    ```

2. Run it and watch it fail

    ```sh
    node --test tests/away-stops.test.js
    ```

    預期：`awayInForce is not a function`，以及 gate 的三個案例回 `{}` 或 HOLD。

3. Write the minimal implementation — `lib/guard.js`

    In `lib/guard.js`, directly after the closing `}` of `stopReason` (above the `// guard-14:` comment that opens `PROFILE_PATH`), add:

    ```js
    // away-12: the user is away on purpose — the plan gate's handover, or
    // `task.js away` — and this task carries its pre-answers. Then nothing may
    // wait on a person: a question takes its (Recommended) option or is refused
    // (hooks/gate.js), and a collision ask is denied and queued like a hard stop
    // (hooks/guard.js). leavingAt with no pre-answer (要離開 alone) is not it:
    // hooks/gate.js holds that question, as tests/away-hold.test.js pins.
    function awayInForce(data) {
        if (!preanswerOf(data)) return false;
        return Number.isFinite(data.leavingAt) || (typeof data.handoverAt === 'string' && data.handoverAt !== '');
    }

    // A collision verdict from decide(), as it stands while awayInForce: an `ask`
    // would wait at a permission prompt nobody answers, so it becomes a deny with
    // the queue's words and `queued: true` for registry.setStopped. Anything else
    // comes back unchanged.
    function awayVerdict(data, verdict) {
        if (!verdict || verdict.decision !== 'ask' || !awayInForce(data)) return verdict;
        const prefix = Number.isFinite(data.leavingAt) ? QUEUE_PREFIX : HANDOVER_PREFIX;
        return {
            decision: 'deny',
            queued: true,
            reason: prefix + ' — `claim` (writing a file a neighbour claims) did not run; it is on the 收工清單. '
                + 'Skip this edit, carry on with the work that does not need it, and name it under 還剩什麼 in your handoff. '
                + verdict.reason,
        };
    }
    ```

    In `lib/guard.js`, in the final `module.exports = { … }` line, add the two names after `preanswerFileStop,`:

    ```js
    module.exports = { brainGitReason, READ_ONLY_AGENTS, WORKTREE_SEGMENT, AGENT_WORKTREE_SEGMENT, guardMode, relPath, covers, targetOf, claimedFirst, blockers, reasonFor, readOnlyAgentType, writesFiles, STOP_PREFIX, QUEUE_PREFIX, HANDOVER_PREFIX, headAt, preanswerHit, preanswerStop, preanswerFileStop, awayInForce, awayVerdict, brainWriteReason, decide, worktreeOf, effectiveClaims, sharedWith, logicalFile, gitTimeout, writesOnlyUnder, shellSegments };
    ```

4. Write the minimal implementation — `hooks/guard.js`

    In `hooks/guard.js`, replace line 17's destructure so it also takes `awayVerdict`:

    ```js
    const { decide, guardMode, targetOf, readOnlyAgentType, writesFiles, writesOnlyUnder, preanswerStop, preanswerFileStop, preanswerHit, headAt, brainWriteReason, brainGitReason, relPath, awayVerdict } = require('../lib/guard.js');
    ```

    In `hooks/guard.js`, replace the block from `const verdict = decide({ mine, sessionId: payload.session_id, others, root, file, liveState });` through the `intercept('claim', …)` line (lines 348-358) with:

    ```js
        // away-12: while the user is away on purpose a collision ask would wait on
        // nobody — awayVerdict makes it a deny, queued for the 收工清單 like a hard stop.
        const verdict = awayVerdict(mine, decide({ mine, sessionId: payload.session_id, others, root, file, liveState }));
        if (!verdict) return;

        process.stdout.write(JSON.stringify({
            hookSpecificOutput: {
                hookEventName: 'PreToolUse',
                permissionDecision: verdict.decision,
                permissionDecisionReason: verdict.reason,
            },
        }));
        if (verdict.decision === 'ask' || verdict.decision === 'deny') intercept('claim', verdict.queued ? 'queued' : verdict.decision, { digest: payload.tool_name + ' ' + file });
        if (verdict.queued) {
            try {
                registry.setStopped(root, payload.session_id, 'claim', payload.tool_name + ' ' + file, { cwd: payload.cwd, head: payload.cwd ? headAt(payload.cwd) : null, queued: true });
            } catch (e) { /* housekeeping */ }
        }
    ```

5. Write the minimal implementation — `hooks/gate.js`

    In `hooks/gate.js`, below the line `const { askSlip } = require('../lib/cjk.js');`, add:

    ```js
    const { awayInForce } = require('../lib/guard.js');
    ```

    In `hooks/gate.js`, replace the whole `handoverFor` function (and keep its comment above, adding the last line) with:

    ```js
    // away-12: `task.js away` with its pre-answers takes these questions too.
    function handoverFor(mine, questions) {
        if (!(registry.handedOver(mine) || awayInForce(mine)) || !Array.isArray(questions) || questions.length !== 1) return null;
        const q = questions[0];
        if (!q || q.multiSelect === true || !Array.isArray(q.options)) return null;
        if (isGate(mine, questions) || backGate(mine, questions)) return null;
        const marked = q.options.map((o) => String((o && o.label) || '')).filter((l) => RECOMMENDED.test(l));
        if (marked.length !== 1) return null;
        return { label: marked[0], answers: { [q.question]: marked[0] } };
    }

    // away-12: while the user is away on purpose (lib/guard.js awayInForce) a
    // question nobody answers is a run stopped for nothing. One the pre-answer
    // and the handover could not take is refused with what would let it
    // through, never left waiting. A judgement's question (`ask human:`) is not
    // refused: emit skips this for it, and tests/gate-handover.test.js pins it.
    const TASK_SCRIPT = path.join(__dirname, '..', 'scripts', 'task.js').replace(/\\/g, '/');
    function awayMiss(mine, questions, file, sessionId) {
        if (!awayInForce(mine)) return null;
        const why = registry.handedOver(mine) ? 'the plan-gate handover' : '`task.js away`';
        const head = 'fankeel: the user is away (' + why + '), so this question is not asked — nobody would answer it. ';
        if (isGate(mine, questions) || backGate(mine, questions)) {
            return head + 'A stage gate passes only as the last `json gate` block in ' + file
                + ', asked word for word, one question, exactly one option ending in `(Recommended)`; a second Back to at one stage is not taken.'
                + ' Fix that block — mark the Stay or pause option `(Recommended)` if the work cannot go on — and ask again.';
        }
        return head + 'Ask one single-choice question with exactly one option ending in `(Recommended)` and it is answered with that option;'
            + ' or take the option you would recommend yourself, run `node ' + TASK_SCRIPT + ' note "later: <the question> → <the option taken>" --session ' + sessionId
            + '` so it is on the 收工清單, and carry on.';
    }
    ```

    In `hooks/gate.js`, in `emit`, replace the lines from `let handed = null;` through the closing `} catch (e) { /* housekeeping: the question goes out as it was */ }` of the `holdsForAway` try (current lines 241-250) with:

    ```js
        let handed = null;
        if (!pre && !(opts && opts.judged)) {
            try { handed = handoverFor(mine, asked); } catch (e) { /* housekeeping: asked as usual */ }
        }
        if (!pre && !handed && !(opts && opts.judged)) {
            let miss = null;
            try { miss = awayMiss(mine, asked, handoffPath(root, mine, mine.stage), payload.session_id); } catch (e) { /* housekeeping: asked as usual */ }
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
    ```

    In `hooks/gate.js`, in `emit`, replace the `permissionDecisionReason:` expression with:

    ```js
                permissionDecisionReason: pre ? 'fankeel: pre-answered for this task (task.js preanswer): ' + pre.label
                    : handed ? (registry.handedOver(mine) ? 'fankeel: answered after the plan-gate handover: ' : 'fankeel: answered while the user is away (task.js away): ') + handed.label
                        : 'fankeel: answered on the station',
    ```

6. Run it and watch it pass

    ```sh
    node --test tests/away-stops.test.js tests/gate-handover.test.js tests/gate-preanswer.test.js tests/away-hold.test.js tests/guard-preanswer.test.js
    ```

    五支全綠；後四支一字未改。

7. Commit

    ```sh
    git add tests/away-stops.test.js lib/guard.js hooks/guard.js hooks/gate.js
    git commit -F <commit file>
    ```

    訊息：`fix: away answers or refuses, never waits`，內文三條 `- lib/guard.js: …`、`- hooks/guard.js: …`、`- hooks/gate.js: …` 與 `- tests/away-stops.test.js: …`，結尾 `Co-Authored-By:` 行。

## Task 2: 注入規則與下一步框同一套說法，並模擬交棒後的 build→land

（Task 1 commit 後才開始：`hooks/wrap-up.js` 要 require Task 1 匯出的 `awayInForce`。）

**Files:**
- Modify: `lib/stages.js` — `HANDOVER_ASK`、`PREANSWER_HOLD`、`AWAY_RULE` 三個常數的句子
- Modify: `hooks/wrap-up.js:19-37` — require `lib/guard.js` 的 `awayInForce`；交棒／away 中拒絕字句改成取推薦選項、記進收工清單，規則名 `away-wrap-up`
- Read: `hooks/inject.js` — 交棒中寫 `queued.sh`、不要求問、`clearAway` 清 `stopped`（`f6e7078b9`），模擬時呼叫，不改
- Read: `lib/queued.js` — `writeLandList(file, data, headOf)`、`landLines(file, list)`，land 寫收工清單的同一對函式
- Read: `scripts/task.js` — 1062-1075 行，`task.js stage land` 怎麼呼叫上面兩個函式
- Read: `lib/registry.js` — `handover(root, sessionId, answers, rules)`、`awayAnswers(route, stage)`、`readSession`、`handedOver(data)`
- Read: `lib/intercepts.js` — `read(root, day)` 與列的 `rule`／`decision`／`mode`，不改
- Read: `lib/guard.js` — Task 1 加的 `awayInForce`、`HANDOVER_PREFIX`，不改（Task 1 的 Modify，本任務排在它之後）
- Read: `lib/hook.js` — `refuse(reason, rule)` 寫攔截列，不改
- Read: `hooks/guard.js` — Task 1 後硬停與碰撞的 deny，模擬時呼叫，不改
- Read: `hooks/gate.js` — Task 1 後的作答與 `away-unanswered`，模擬時呼叫，不改
- Read: `tests/queued.test.js` — 呼叫 `hooks/inject.js` 的環境變數寫法
- Read: `tests/wrap-up.test.js` — `project()`／`call()` 的寫法，照抄形狀，不改
- Read: `tests/task-preanswer.test.js` — 第 5 步要保持綠，不改
- Read: `tests/task-away.test.js` — 第 5 步要保持綠，不改
- Read: `tests/plain-fixture.js`
- Read: `tests/tmp.js`
- Test: `tests/away-sim.test.js`
- Test: `tests/wrap-up-away.test.js`

**Interfaces:**
- Consumes: `away-unanswered`, `awayInForce`. Task 1 的 `HANDOVER_PREFIX` 開頭的 deny、`away-unanswered` 攔截列、`fankeel: answered after the plan-gate handover: ` 理由；`preanswerRule(data) → string|null`、`awayRule(taskScript, sessionId) → string`（`lib/stages.js` 既有）；`registry.handedOver(data) → boolean`、`refuse(reason, rule)`（`lib/hook.js` 既有）
- Produces: `away-wrap-up`. 三段注入規則新句——`anything else is refused by hooks/gate.js`、`any other question is refused rather than left waiting`、`a question it cannot take is refused rather than left waiting`；`hooks/wrap-up.js` 交棒／away 中的拒絕：開頭照舊 `fankeel: the next-step box`，接 `The user is away (<the plan-gate handover | \`task.js away\`>), so do not ask them`，含 `(Recommended)`、`task.js note "later: …" --session <id>` 與 `收工清單`，不含 `Put the question to the user`；攔截列 `rule: 'away-wrap-up'`、`decision: 'deny'`。沒有新匯出名。

**Dispatch:** implementer, sonnet — 程式碼都在 plan 裡；照抄加測試。

1. Write the failing test

    In `tests/away-sim.test.js`, create the file:

    ```js
    'use strict';

    // away-12, done conditions 2 and 3: a build→land run after the plan-gate
    // handover, driven through the real hooks, where no stop waits on a person,
    // and land's 收工清單 carries every command deferred on the way — including
    // the ones a mid-run prompt already moved from `stopped` into queued.sh.

    const test = require('node:test');
    const assert = require('node:assert/strict');
    const fs = require('node:fs');
    const path = require('node:path');
    const { execFileSync } = require('node:child_process');
    const tmp = require('./tmp.js');
    const registry = require('../lib/registry.js');
    const intercepts = require('../lib/intercepts.js');
    const { writeLandList, landLines } = require('../lib/queued.js');
    const { HANDOVER_PREFIX } = require('../lib/guard.js');
    const { preanswerRule, awayRule } = require('../lib/stages.js');
    const PLAIN = require('./plain-fixture.js');

    const HOOKS = path.join(__dirname, '..', 'hooks');
    const SID = 'aaaaaaaa-0000-4000-8000-0000000000e2';
    const ROUTE = ['plan', 'build', 'verify', 'land'];
    const TICKS = '`'.repeat(3);
    const DIR = (root) => path.join(root, '.fankeel', 'build', 'task-20260919T093012');

    function hook(root, name, payload, extraEnv) {
        const out = execFileSync(process.execPath, [path.join(HOOKS, name)], {
            input: JSON.stringify(Object.assign({ session_id: SID, cwd: root }, payload)),
            encoding: 'utf8',
            env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, FANKEEL_SERVE: 'off' }, extraEnv),
        }).trim();
        return out ? JSON.parse(out) : {};
    }
    const shell = (root, command, description) => hook(root, 'guard.js', { tool_name: 'Bash', tool_input: { command, description } }).hookSpecificOutput;
    const ask = (root, questions) => hook(root, 'gate.js', { tool_name: 'AskUserQuestion', tool_input: { questions } }).hookSpecificOutput;
    function setStage(root, stage) {
        const file = path.join(root, '.fankeel', 'sessions', SID + '.json');
        const data = JSON.parse(fs.readFileSync(file, 'utf8'));
        data.stage = stage;
        fs.writeFileSync(file, JSON.stringify(data) + '\n');
    }

    test('build → land after the handover: every stop is answered or queued, and the 收工清單 lists them all', () => {
        const root = tmp('fankeel-away-sim-');
        fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
        fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify({
            task: 't', stage: 'build', route: ROUTE, active: true,
            started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(), configDir: tmp('fankeel-cfg-'),
        }) + '\n');
        fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'survey' }));
        // What hooks/resume.js writes when the plan gate's option one is taken.
        assert.ok(registry.handover(root, SID, registry.awayAnswers(ROUTE, 'plan'), null));

        // build: two hard stops, the user types mid-run, then two more.
        for (const [command, why] of [['git push origin main', 'publish'], ['git branch -D fk/old', 'drop the old branch']]) {
            const out = shell(root, command, why);
            assert.equal(out.permissionDecision, 'deny', command);
            assert.ok(out.permissionDecisionReason.startsWith(HANDOVER_PREFIX), command);
        }
        const said = hook(root, 'inject.js', { prompt: 'continue' }, { CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-') }).hookSpecificOutput.additionalContext;
        assert.doesNotMatch(said, /while the user was away, \d+ hard-stop/);
        for (const [command, why] of [['node scripts/land.js merge', 'merge the branch'], ['Start-Process notepad.exe', 'open the log']]) {
            const out = shell(root, command, why);
            assert.equal(out.permissionDecision, 'deny', command);
            assert.ok(out.permissionDecisionReason.startsWith(HANDOVER_PREFIX), command);
        }

        // build: in-stage questions — one is answered, one is refused; neither waits.
        const port = (labels) => [{ question: '用哪個 port？', header: 'port', multiSelect: false, options: labels.map((label) => ({ label, description: 'd' })) }];
        assert.equal(ask(root, port(['3000 (Recommended)', '8080'])).permissionDecision, 'allow');
        assert.equal(ask(root, port(['3000', '8080'])).permissionDecision, 'deny');

        // verify's gate, pre-answered from its report.
        setStage(root, 'verify');
        const gate = [{ question: 'Verify -> Land | fankeel : t　驗過了，進 land？', header: 'Verify→Land', multiSelect: false, options: [
            { label: 'Go to Land (Recommended)', description: 'a' }, { label: 'Stay in Verify', description: 'b' }, { label: '暫停', description: 'c' }] }];
        fs.mkdirSync(DIR(root), { recursive: true });
        fs.writeFileSync(path.join(DIR(root), 'verify.md'), '# verify\n\n' + TICKS + 'json gate\n' + JSON.stringify({ plain: PLAIN, questions: gate, next: 'n' }) + '\n' + TICKS + '\n');
        const passed = ask(root, gate);
        assert.equal(passed.permissionDecision, 'allow');
        assert.deepEqual(passed.updatedInput.answers, { [gate[0].question]: 'Go to Land (Recommended)' });

        // land: what `task.js stage land` writes (scripts/task.js, name === 'land').
        setStage(root, 'land');
        const file = path.join(DIR(root), 'queued.sh');
        const lines = landLines(file, writeLandList(file, registry.readSession(root, SID), () => null));
        assert.match(lines, /（4 條排隊、0 條親手做）/);
        for (const kind of ['push', 'delete', 'merge', 'launch']) assert.match(lines, new RegExp('\\d\\. ' + kind + ' · '), kind);
        const text = fs.readFileSync(file, 'utf8');
        assert.ok(text.split('\n').every((l) => l === '' || l.startsWith('#')), 'nothing in queued.sh runs as written');

        // No stop waited on a person: no ask row, and every row is in handover mode.
        const rows = intercepts.read(root, new Date().toISOString().slice(0, 10));
        assert.ok(rows.length >= 7, rows.length + ' rows');
        assert.deepEqual(rows.filter((r) => r.decision === 'ask'), []);
        assert.deepEqual([...new Set(rows.map((r) => r.mode))], ['handover']);
    });

    test('the injected rules say a question the hook cannot take is refused, never left waiting', () => {
        const hold = preanswerRule({ stage: 'build', route: ROUTE, preanswer: { answers: { build: 'Recommended' } } });
        assert.match(hold, /anything else is refused by hooks\/gate\.js/);
        assert.match(hold, /task\.js note "later: /);
        assert.match(hold, /a file a neighbour claims/);
        assert.doesNotMatch(hold, /anything else waits/);
        assert.match(awayRule('task.js', 's1'), /any other question is refused rather than left waiting/);
        const handover = preanswerRule({ stage: 'plan', route: ROUTE });
        assert.match(handover, /a question it cannot take is refused rather than left waiting/);
    });
    ```

2. Write the failing test — `tests/wrap-up-away.test.js`

    In `tests/wrap-up-away.test.js`, create the file:

    ```js
    'use strict';

    // away-12: the controller's wrap_up was told to use AskUserQuestion after the
    // plan-gate handover. While the user is away on purpose — the handover, or
    // `task.js away` with its pre-answers — hooks/wrap-up.js still refuses the
    // next-step box's decision, but says take the (Recommended) option and put
    // it on the 收工清單 instead of asking. 要離開 alone, and a user who is
    // here, still get AskUserQuestion (tests/wrap-up.test.js).

    const test = require('node:test');
    const assert = require('node:assert/strict');
    const fs = require('node:fs');
    const path = require('node:path');
    const { execFileSync } = require('node:child_process');
    const tmp = require('./tmp.js');
    const intercepts = require('../lib/intercepts.js');

    const HOOK = path.join(__dirname, '..', 'hooks', 'wrap-up.js');
    const SESSION = 'aaaaaaaa-0000-4000-8000-0000000000e6';
    const TOOL = 'mcp__ccd_turn__wrap_up';
    const AT = '2026-11-13T03:00:00.000Z';
    const PRE = { answers: { build: 'Recommended', verify: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 };
    const DECISION = { recap: 'done', ask: 'Which fix first?', actions: [{ label: 'Fix 1' }] };

    function project(over) {
      const root = tmp('fankeel-wrap-up-away-');
      fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
      fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SESSION + '.json'), JSON.stringify(Object.assign({
        task: 't', claims: [], stage: 'build', route: ['plan', 'build', 'verify', 'land'], active: true,
        started: '2026-10-23T00:00:00.000Z', updated: new Date().toISOString(),
      }, over)));
      return root;
    }

    function call(root, input) {
      const out = execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify({ session_id: SESSION, cwd: root, hook_event_name: 'PreToolUse', tool_name: TOOL, tool_input: input }),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-') }),
      }).trim();
      return out ? JSON.parse(out).hookSpecificOutput : null;
    }

    test('after the handover the refusal takes the recommended option and defers it to the 收工清單', () => {
      const root = project({ handoverAt: AT, preanswer: PRE });
      const out = call(root, DECISION);
      assert.equal(out.permissionDecision, 'deny');
      const reason = out.permissionDecisionReason;
      assert.match(reason, /^fankeel: the next-step box/);
      assert.match(reason, /The user is away \(the plan-gate handover\), so do not ask them/);
      assert.match(reason, /\(Recommended\)/);
      assert.match(reason, /note "later: <the question> → <the option taken>" --session aaaaaaaa-0000-4000-8000-0000000000e6/);
      assert.match(reason, /收工清單/);
      assert.doesNotMatch(reason, /Put the question to the user/);
      const rows = intercepts.read(root, new Date().toISOString().slice(0, 10));
      assert.deepEqual([rows[0].rule, rows[0].decision], ['away-wrap-up', 'deny']);
    });

    test('under task.js away with pre-answers the refusal names it and does not ask either', () => {
      const out = call(project({ leavingAt: Date.now() - 1000, preanswer: PRE }), { recap: 'done', actions: [{ action: 'commit' }] });
      assert.equal(out.permissionDecision, 'deny');
      assert.match(out.permissionDecisionReason, /The user is away \(`task\.js away`\)/);
      assert.doesNotMatch(out.permissionDecisionReason, /Put the question to the user/);
    });

    test('要離開 alone, with no pre-answer, still sends the question to AskUserQuestion', () => {
      const out = call(project({ leavingAt: Date.now() - 1000 }), DECISION);
      assert.equal(out.permissionDecision, 'deny');
      assert.match(out.permissionDecisionReason, /Put the question to the user with AskUserQuestion/);
    });

    test('a recap alone still passes after the handover', () => {
      assert.equal(call(project({ handoverAt: AT, preanswer: PRE }), { recap: 'done, nothing pending' }), null);
    });
    ```

3. Run them and watch them fail

    ```sh
    node --test tests/away-sim.test.js tests/wrap-up-away.test.js
    ```

    預期：`away-sim` 第一個測試在 Task 1 已落地時就綠（它證明的是整條路），第二個測試紅在 `anything else is refused by hooks/gate.js`；`wrap-up-away` 前兩個測試紅在 `The user is away`，後兩個綠。`away-sim` 第一個若紅，停下回報是哪一步，不要改 `hooks/gate.js`／`hooks/guard.js`——它們屬 Task 1。

4. Write the minimal implementation — `lib/stages.js`

    In `lib/stages.js`, replace the whole `const HANDOVER_ASK = …;` line with:

    ```js
    const HANDOVER_ASK = 'This gate is the handover. Its options, in this order: `{{HANDOVER}}`, `{{EACH}}`, `{{STAY}}`, `{{PAUSE}}`. Option one hands the wheel over: every later gate and in-stage question takes its (Recommended) option, a question it cannot take is refused rather than left waiting, and push, deletions, merge, launches, rule edits and edits to a file a neighbour claims are queued for the 收工清單. No other question about it.';
    ```

    In `lib/stages.js`, replace the whole `const PREANSWER_HOLD = …;` line with:

    ```js
    const PREANSWER_HOLD = 'Pre-answered: this gate takes {{TAKES}} (task.js preanswer). Write the report and the gate as always, `(Recommended)` on exactly one option; hooks/gate.js answers it only when the gate asked is the report\'s `json gate` block — after the plan-gate handover or `task.js away` any other gate is refused, otherwise the user is asked, as with no option, or more than one, marked `(Recommended)`. Git push, deletions, land\'s merge, launching programs (Start-Process, start, COM, Office) and edits to a file a neighbour claims: after the plan-gate handover or `task.js away` they are denied and queued for the 收工清單 — skip them and carry on; otherwise they stop at a permission prompt. A means the spec and plan do not name — a new tool, a new file type — is not used: ask with AskUserQuestion mid-stage; after the handover or `task.js away` a single question with exactly one `(Recommended)` option is answered with it, and anything else is refused by hooks/gate.js — take the option you would recommend, record it with `task.js note "later: <the question> → <the option taken>"` for the 收工清單, and carry on. Under a stage agent, put this paragraph in its prompt.';
    ```

    In `lib/stages.js`, replace the whole `const AWAY_RULE = …;` line with:

    ```js
    const AWAY_RULE = 'When the user says they are leaving, run `node {{TASK}} away --session {{SESSION}}` — every gate on the route, and every single-choice question with exactly one (Recommended) option, takes that option; any other question is refused rather than left waiting; push, deletions, merge, launches and edits to a file a neighbour claims are denied and queued for the list shown when they are back. Never write that a gate passed, and never answer a gate yourself — hooks/gate.js does.';
    ```

5. Write the minimal implementation — `hooks/wrap-up.js`

    In `hooks/wrap-up.js`, replace everything from `const registry = require('../lib/registry.js');` through the closing `}` of `main` (lines 19-37) with:

    ```js
    const path = require('node:path');
    const registry = require('../lib/registry.js');
    const { run, parse, refuse } = require('../lib/hook.js');
    const { awayInForce } = require('../lib/guard.js');

    const HEAD = 'fankeel: the next-step box is for a recap, not a decision — its ask and buttons never reach the station gate, and the sidebar does not show the session as waiting. ';

    // away-12: after the plan-gate handover, or `task.js away` with this task's
    // pre-answers, nobody is there to answer AskUserQuestion either — sending
    // the controller there was a stop that waits on nobody. Then the refusal
    // says take the recommended option and put it on the 收工清單. 要離開 alone
    // (leavingAt, no pre-answer) is not it: hooks/gate.js holds that question.
    const TASK_SCRIPT = path.join(__dirname, '..', 'scripts', 'task.js').replace(/\\/g, '/');
    function awayWhy(mine) {
        if (registry.handedOver(mine)) return 'the plan-gate handover';
        if (awayInForce(mine)) return '`task.js away`';
        return null;
    }

    function asksDecision(input) {
        if (!input || typeof input !== 'object') return false;
        if (typeof input.ask === 'string' && input.ask.trim() !== '') return true;
        return Array.isArray(input.actions) && input.actions.length > 0;
    }

    function main(raw) {
        const payload = parse(raw);
        if (!payload) return;
        const root = registry.rootFor(payload);
        const mine = registry.readSession(root, payload.session_id);
        if (!mine || mine.active !== true) return;
        if (!asksDecision(payload.tool_input)) return;
        let why = null;
        try { why = awayWhy(mine); } catch (e) { /* housekeeping: refused as when the user is here */ }
        if (why) {
            refuse(HEAD + 'The user is away (' + why + '), so do not ask them, with AskUserQuestion or anywhere else: '
                + 'take the option you would recommend — the one you would mark (Recommended) — run `node ' + TASK_SCRIPT
                + ' note "later: <the question> → <the option taken>" --session ' + payload.session_id
                + '` so it is on the 收工清單, carry on, and call wrap_up again with the recap alone.', 'away-wrap-up');
            return;
        }
        refuse(HEAD + 'Put the question to the user with AskUserQuestion, and call wrap_up again with the recap alone.');
    }
    ```

    檔首的說明段（第 4-17 行）末尾加一句：`// After the plan-gate handover or \`task.js away\` the refusal says take the (Recommended) option and note it for the 收工清單 instead (away-12).`

6. Run them and watch them pass

    ```sh
    node --test tests/away-sim.test.js tests/wrap-up-away.test.js tests/wrap-up.test.js tests/stages-preanswer.test.js tests/task-preanswer.test.js tests/task-away.test.js
    ```

    六支全綠；後四支一字未改。

7. Commit

    ```sh
    git add tests/away-sim.test.js tests/wrap-up-away.test.js lib/stages.js hooks/wrap-up.js
    git commit -F <commit file>
    ```

    訊息：`fix: away rules and wrap-up say refused, never waits`，內文 `- lib/stages.js: …`、`- hooks/wrap-up.js: …`、`- tests/away-sim.test.js: …`、`- tests/wrap-up-away.test.js: …`，結尾 `Co-Authored-By:` 行。

## Task 3: 近期停點盤點表，並關掉 away-12

**Files:**
- Modify: `docs/90-agent/reference/away-stops.md` — 新頁：來源 hook／gate／ask 的停點、次數、處置，與可重跑的方法
- Modify: `docs/README.md` — 在 `docs/90-agent/reference` 那幾列裡、`enforcement.md` 那列下面加一列指向 `away-stops.md`
- Modify: `docs/90-agent/todo/away-12.md` — 由 `node scripts/todo.js done away-12` 關掉
- Read: `scripts/sessions.js` — `--intercepts` 的輸出格式（`hook  rule  n  decision=n`），不改
- Read: `lib/intercepts.js` — 列的 `mode`（`modeOf`：away／handover／preanswer／present），不改
- Read: `hooks/wrap-up.js` — Task 2 改過的拒絕字句（`away-wrap-up`），不改
- Read: `scripts/docs-check.js` — 第 6 步跑它查索引列，不改
- Read: `scripts/todo.js` — 第 7 步的 `done`，只動 `docs/90-agent/todo/away-12.md`，不改
- Read: `tests/away-stops.test.js` — Task 1 的測試，第 6 步跑它確認仍綠，不改
- Read: `hooks/stop.js` — `idle-stage` 的用意，不改
- Read: `hooks/budget.js` — `other` 的拒絕是子 agent 的 token 上限，不改
- Read: `docs/90-agent/reference/enforcement.md` — 102-110 行 scope 表，away 欄 in-stage 寫 `held`，不改（不在 owns）
- Test: `tests/away-sim.test.js` — 在 Task 2 的檔尾加一個頁面檢查

**Interfaces:**
- Consumes: `away-unanswered`, `awayVerdict`, `away-wrap-up`. Task 1 的攔截規則名 `away-unanswered`、`claim` 的 `queued`；Task 2 的模擬測試檔名 `tests/away-sim.test.js` 與 `hooks/wrap-up.js` 的 `away-wrap-up`
- Produces: `docs/90-agent/reference/away-stops.md` 與它在 `docs/README.md` 的索引列，表頭 `| 來源 | 停點 | 全部 | 交棒/away | 處置 |`，每列來源是 `hook`、`gate` 或 `ask`；沒有程式介面

（Task 1、Task 2 都 commit 後才開始：第 6 步要兩支測試都在。）

**Dispatch:** implementer, sonnet — 頁面草稿在 plan 裡；重跑兩個計數、換上實際數字加測試。

1. Write the failing test

    In `tests/away-sim.test.js`, append at the end of the file (its `fs`, `path`, `test`, `assert` are already required at the top):

    ```js
    test('docs/90-agent/reference/away-stops.md: every stop has a source, counts and a disposition', () => {
        const text = fs.readFileSync(path.join(__dirname, '..', 'docs', '90-agent', 'reference', 'away-stops.md'), 'utf8').replace(/\r\n/g, '\n');
        assert.match(text, /^---\nstatus: current\nlast_verified: \d{4}-\d{2}-\d{2}\n/);
        const rows = text.split('\n').filter((l) => /^\| (hook|gate|ask) \|/.test(l)).map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
        assert.ok(rows.length >= 15, rows.length + ' rows');
        for (const [source, stop, all, away, fate] of rows) {
            assert.ok(['hook', 'gate', 'ask'].includes(source), stop);
            assert.match(all, /^(\d+|—)$/, stop + ' 全部');
            assert.match(away, /^(\d+|—)$/, stop + ' 交棒/away');
            assert.ok(fate.length > 4, stop + ' has no disposition');
        }
        const named = rows.map((r) => r[1]).join(' ');
        for (const rule of ['push', 'delete', 'merge', 'launch', 'rules', 'claim', 'away-unanswered', 'away-hold', 'judgement', 'queued-line']) {
            assert.ok(named.includes('`' + rule + '`'), rule);
        }
        assert.ok(text.includes('.fankeel/build/intercepts/'), 'the method names the log it counted');
        assert.ok(text.includes('scripts/sessions.js --intercepts'), 'and the command');
        assert.ok(text.includes('tests/away-sim.test.js'), 'and the simulation');
    });
    ```

2. Run it and watch it fail

    ```sh
    node --test tests/away-sim.test.js
    ```

    預期：`ENOENT … away-stops.md`。

3. Count — 兩個來源，重跑取數

    攔截日誌（hook 與 gate 兩類，依 mode 分）：

    ```sh
    node scripts/sessions.js --intercepts --root F:/ymlab/fankeel
    node -e "const fs=require('fs');const d='F:/ymlab/fankeel/.fankeel/build/intercepts/';const m={};for(const f of fs.readdirSync(d))for(const l of fs.readFileSync(d+f,'utf8').split('\n')){if(!l)continue;let r;try{r=JSON.parse(l)}catch{continue}const k=[(r.mode==='handover'||r.mode==='away')?'away':'other',r.hook,r.rule,r.decision].join(' ');m[k]=(m[k]||0)+1}console.log(Object.entries(m).sort().map(e=>e.join(' = ')).join('\n'))"
    ```

    transcript（ask 一類：交棒答案之後的 AskUserQuestion）——把下面這段存成 `.fankeel/build/<本任務>/scratch/asks.js`——暫存檔，在 git 忽略的 `build/` 底下，不 commit，所以不列在 Files——以使用者的 projects 目錄跑：

    ```text
    // AskUserQuestion calls after the plan-gate handover answer, per transcript.
    const fs = require('fs'), path = require('path');
    const dir = process.argv[2], since = Date.parse(process.argv[3] || '2026-11-11');
    let total = { sessions: 0, asks: 0, denied: 0, passed: 0 };
    for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.jsonl'))) {
      const file = path.join(dir, f);
      if (fs.statSync(file).mtimeMs < since) continue;
      let handed = false; const ids = new Map(); let asks = 0, denied = 0, passed = 0;
      for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
        let r; try { r = JSON.parse(line); } catch { continue; }
        if (r.isSidechain) continue;
        const c = r.message && Array.isArray(r.message.content) ? r.message.content : [];
        for (const b of c) {
          if (b.type === 'tool_use' && b.name === 'AskUserQuestion' && handed) { ids.set(b.id, 1); asks++; }
          if (b.type === 'tool_result') {
            const t = typeof b.content === 'string' ? b.content : JSON.stringify(b.content);
            if (!handed && /交棒，之後全部走 Recommended \(Recommended\)/.test(t) && /answered/i.test(t)) handed = true;
            else if (ids.has(b.tool_use_id)) { if (b.is_error) denied++; else passed++; }
          }
        }
      }
      if (handed) { total.sessions++; total.asks += asks; total.denied += denied; total.passed += passed; console.log(f.slice(0, 8), asks, denied, passed); }
    }
    console.log(JSON.stringify(total));
    ```

    ```sh
    node .fankeel/build/<本任務>/scratch/asks.js "C:/Users/user/.claude/projects/F--ymlab-fankeel" 2026-11-11
    ```

    2026-11-13 寫 plan 時跑出：日誌 2026-11-11～12 共 303 列；transcript 4 個交棒 session、交棒後 38 次 AskUserQuestion（8 次被 hook 拒、其餘通過，其中 17 次是 hook 自己作答——日誌 `gate preanswer`＋`gate handover` 在 handover 模式的列數）。重跑的數字不同時，下一步頁面裡換成重跑的數字與日期範圍。

4. Write the page

    In `docs/90-agent/reference/away-stops.md`, create the file (numbers from step 3; replace them where the rerun differs):

    ```md
    ---
    status: current
    last_verified: 2026-11-13
    source_of_truth: hooks/gate.js, hooks/guard.js, hooks/inject.js, hooks/wrap-up.js, lib/guard.js, lib/stages.js, lib/intercepts.js, lib/queued.js
    ---

    # 交棒後的停點：盤點與處置

    away-12（2026-11-12 task-20261111T232250 build）：plan gate 已答「交棒，之後全部走 Recommended」，hook 仍要求以 AskUserQuestion 先問排隊的硬停指令，controller 的 wrap_up 也被要求改用 AskUserQuestion。這頁列出近期 session 每一種停點、次數與現在的處置。「交棒/away」欄是攔截列 `mode` 為 `handover` 或 `away` 的次數；「全部」含 `present` 與 `preanswer`。`—` 是日誌不記這一種。

    ## 盤點表

    | 來源 | 停點 | 全部 | 交棒/away | 處置 |
    |---|---|---|---|---|
    | hook | `push`（guard 硬停） | 0 | 0 | 交棒/away 中 deny 並排隊（`fankeel: queued after the plan-gate handover`），land 的收工清單列出 |
    | hook | `delete`（guard 硬停） | 44 | 44 | 同上；暫存與 agent 自己 worktree 內的刪除本來就不停 |
    | hook | `merge`（guard 硬停） | 1 | 1 | 同上 |
    | hook | `launch`（guard 硬停） | 1 | 1 | 同上 |
    | hook | `rules`（改 preanswer.rules 或 session 紀錄） | 0 | 0 | 同上，Edit/Write 也一樣排隊 |
    | hook | `claim`（寫鄰居宣告的檔案） | 4 | 4 | 原本 `ask` 等人；2026-11-13 起交棒/away 中 deny 並排隊（`awayVerdict`，lib/guard.js），收工清單列出 |
    | hook | `queued-line`（使用者回來時要求逐條問排隊指令） | — | — | 交棒中不再要求問，`queued.sh` 留給 land（`f6e7078b9`）；`task.js away` 後使用者真的回來時才問 |
    | hook | `read-only-agent` | 68 | 47 | 不等人：唯讀 agent 被拒後改走法 |
    | hook | `one-await` | 30 | 25 | 不等人：已有 await 在等，結束這個回合 |
    | hook | `controlled-stage` | 10 | 7 | 不等人：controller 改為派工 |
    | hook | `budget`（子 agent token 上限） | 88 | 49 | 不等人：子 agent 收尾交回 |
    | hook | `idle-stage`（stop hook） | 8 | 2 | 不等人：叫 session 繼續做下一步 |
    | hook | `wrap-up`（下一步框帶 ask 或按鈕） | 4 | 2 | 人在時拒絕後改問 AskUserQuestion；2026-11-13 起交棒/away 中拒絕改說取推薦選項、以 `task.js note "later: …"` 記進收工清單（規則 `away-wrap-up`），不再叫 controller 問使用者 |
    | gate | `preanswer`（stage gate 依報告的 Recommended 作答） | 14 | 13 | 自動走 Recommended |
    | gate | `handover`（單選、唯一 Recommended 的題目） | 4 | 4 | 自動走 Recommended；2026-11-13 起 `task.js away` 有預答時也作答 |
    | gate | `away-unanswered`（作答不了的題目） | 0 | 0 | 2026-11-13 新增：交棒/away 中拒絕並說明怎麼改，或自己取推薦選項、以 `task.js note "later: …"` 記進收工清單 |
    | gate | `away-hold`（答了 要離開 後的題目） | 0 | 0 | 有預答的 away 改為作答或拒絕；只答 要離開、沒選自動時照舊 HOLD |
    | gate | `plain-unprinted` | 21 | 11 | 不等人：agent 先把四段印出再問 |
    | gate | `gate19-format`、`no-report`、`unchanged` | 6 | 1 | 不等人：agent 補報告或改 gate 再問 |
    | ask | 交棒後的 AskUserQuestion（transcript） | 38 | 38 | 4 個交棒 session；8 次被 hook 拒、17 次 hook 作答，其餘到了使用者面前——2026-11-13 起這一類由 `away-unanswered` 擋下 |
    | ask | `judgement`（判官 `ask human:` 的題目） | — | — | 仍原樣問人（tests/gate-handover.test.js 釘住）；未解，見下 |

    ## 方法

    - hook 與 gate 兩類：攔截日誌 `.fankeel/build/intercepts/<UTC 日>.jsonl`（lib/intercepts.js，每個被攔的工具呼叫一列，含 `mode`）。總表用 `node scripts/sessions.js --intercepts --root <repo>`，依 mode 分的數字用同一批檔案逐列加總 `mode`、`hook`、`rule`、`decision`。範圍：2026-11-11～2026-11-12，共 303 列。
    - ask 一類：日誌只記 hook 作答或拒絕的題目，到了使用者面前的不記。改讀 `<config dir>/projects/F--ymlab-fankeel/*.jsonl`，從主線（非 sidechain）第一個含 `交棒，之後全部走 Recommended (Recommended)` 的作答 tool_result 起，數之後的 AskUserQuestion 呼叫與它們 tool_result 的 `is_error`。腳本全文在 plan `docs/90-agent/plans/2026-11-13-patrol-e-away.md` Task 3 第 3 步。
    - 模擬：`tests/away-sim.test.js` 以真 hook 跑交棒後的 build→verify→land——四種硬停、兩題 in-stage、verify gate、中途一次使用者輸入——斷言沒有任何 `ask` 列、收工清單列出四條排隊指令。

    ## 未解

    - 判官 `ask human:` 的題目在交棒中仍等人：`tests/gate-handover.test.js:77-95` 釘住原樣問人，改它不在這批範圍。
        - `docs/90-agent/reference/enforcement.md` 換站順序的 scope 表，away 欄 `in-stage and hands questions` 仍寫 `held`；有預答的 away 現在是作答或拒絕。
    ```

5. Add the index row — `docs/README.md`

    In `docs/README.md`, directly below the row
    `| Which injected rule a hook or a script enforces, and which are prose only | [enforcement.md](90-agent/reference/enforcement.md) |`
    (the lookup table rows that link reference pages), insert this one row:

    ```md
    | What stops a run after the plan-gate handover or `task.js away`, how often each stop fired, and what happens to it now | [away-stops.md](90-agent/reference/away-stops.md) |
    ```

6. Run it and watch it pass

    ```sh
    node --test tests/away-sim.test.js tests/away-stops.test.js tests/wrap-up-away.test.js
    node scripts/docs-check.js docs/90-agent/reference/away-stops.md
    ```

    三支測試全綠，`docs-check` 不再報缺索引列；仍報時，照原文修第 5 步那一列。

7. Close the entry — 只有完成條件三項都成立才做：盤點表已寫（本頁）、`tests/away-sim.test.js` 綠（交棒後 build→land 無等人的停點）、模擬裡收工清單列出全部四條排隊指令。

    ```sh
    node scripts/todo.js done away-12
    ```

8. Commit

    ```sh
    git add docs/90-agent/reference/away-stops.md docs/README.md tests/away-sim.test.js docs/90-agent/todo/away-12.md
    git commit -F <commit file>
    ```

    訊息：`docs: away-12 stop inventory`，內文逐檔一條，結尾 `Co-Authored-By:` 行。

## Coverage

| promise | task |
|---|---|
| away-12 交棒後停點全走推薦 — 查 git f6e7078b9，只修了 inject.js 的佇列，盤點表與模擬 build→land 都還沒做 — do now | Task 1、Task 2、Task 3 |
| 目標：分析近期 session 被 hook、gate、ask 停下的每一處，交棒後一律自動走推薦 | Task 1（gate 作答或拒絕、碰撞改排隊）、Task 2（注入規則） |
| push、刪除、merge、啟動程式與任務卡確認留到人回來時一次列出執行 | Task 1（`claim` 也排隊）、Task 2（模擬驗收工清單）；任務卡確認在程式裡沒有對應的停點，`hands` 題以 `晚點做，記到收工清單 (Recommended)` 由 gate 作答 |
| controller 的 wrap_up 在交棒後被要求改用 AskUserQuestion（設計抱怨之二） | Task 2（`hooks/wrap-up.js` 交棒／away 中改說取推薦選項、記進收工清單，`tests/wrap-up-away.test.js`） |
| 完成條件：盤點表列出近期 session 每個停點（來源 hook/gate/ask、次數、處置） | Task 3 |
| 交棒後的模擬 build→land 跑完無任何等人的停點 | Task 2 |
| 收工清單列出全部延後指令 | Task 2 |
