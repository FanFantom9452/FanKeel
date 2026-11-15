---
status: design-intent
last_verified: 2026-11-16
---

# 交棒中的 stop hook（group F）Implementation Plan

**Goal:** 交棒中 stop hook 不看 `stop_hook_active`，沒看到 stuck 紀錄就推它繼續、同 stage 同 HEAD 第 3 次自己記 stuck 放行；StopFailure 只記成 stuck。
**Architecture:** `lib/stop.js` 多一個交棒判斷 `inHandover(data)`、`refusal()` 的交棒分支與純函式 `nudgeStep()`；`hooks/stop.js` 在交棒中改走 `data.nudge` 計數，否則照舊。新檔 `hooks/stop-failure.js` 在 `.claude-plugin/plugin.json` 註冊為 `StopFailure`，只呼叫 group B 的 `registry.addStuck` 並寫一列攔截日誌；Task 3 讓數 hook 的兩頁文件、`tests/hook.test.js` 的註解、`tests/contract.test.js` 的數字表與 hooks flow 圖跟著第 17 個 hook。
**Tech Stack:** Node >=22.13（`package.json` `engines`），無相依套件，`node:test`。
**Spec:** [2026-11-16-away-stuck-design.md](2026-11-16-away-stuck-design.md)
**Planned at:** f0d5061e9

## Global Constraints

- Node `>=22.13`（`package.json:7-9`），不得新增任何 dependency（CONTRIBUTING.md「Maintenance — no new dependency」）。
- `lib/` 不得 require `scripts/` 或 `hooks/`，只能反向（CONTRIBUTING.md Scope 表 Core logic 列）。`lib/stop.js` 新 require 的 `./guard.js`、`./registry.js` 都在 `lib/`。
- 每個 hook 讀 stdin、每條路徑都 exit 0，包含自己的錯誤（CONTRIBUTING.md Hooks 列；`lib/hook.js:22-43` `run()` 吞掉 `main` 的例外，不呼叫 `process.exit`）。新 hook 一律走 `run(main)`。
- `hooks/` 下新增檔案是 Behavior／Maintenance 等級的改動（CONTRIBUTING.md「Issue first」：no new file under `hooks/`），合併說明要寫它。
- 測試用 `node --test`（`package.json` `scripts.test`）；實作者只跑自己的測試檔。
- 每個匯出名稱都要有 importer；新檔要先 `git add` 才看得到（CONTRIBUTING.md Tests 列，`tests/source.test.js`）。
- `'use strict'`；`lib/`、`hooks/` 4 格縮排；`tests/stop.test.js` 沿用該檔現有的 2 格縮排，新測試檔 `tests/stop-failure.test.js` 也用 2 格（與 `tests/stop-hook.test.js` 同）。
- `hooks/` 每個 `.js` 都要被 `plugin.json` 參照，反之亦然（`tests/inventory.test.js:74-104`、`tests/contract.test.js:321-323`）。
- 攔截日誌的 decision 只取 `lib/intercepts.js:14` `DECISIONS` 裡的值（`deny`、`ask`、`block`、`queued`、`answered`、`pass`），否則 `scripts/sessions.js:191` 不列。

## Risks

- 註冊第 17 個 hook 會讓五個檔的數字與快照過期 — Task 3 — 都歸本組，Task 3 一次改完：`tests/contract.test.js:303-304` 的 `WORDS` 加 `'seventeen'`；`docs/01-guide/development.md:179` `all sixteen` → `all seventeen`、`:185` `The other eight` → `The other nine`（StopFailure 不在 `BLOCKING`，`tests/contract.test.js:327-329`）；`tests/hook.test.js:3` `all sixteen hooks` → `all seventeen hooks`；`tests/fixtures/flows/hooks.mmd` 在 `Stop` subgraph（`:22-24`）後多一個 `StopFailure` subgraph；`docs/02-architecture/pipeline.md:366-406` 的 `flow:hooks` 區塊以 `node scripts/flows.js gen docs/02-architecture/pipeline.md` 重產。
- Task 2 commit 之後、Task 3 commit 之前，`tests/contract.test.js`、`tests/flows.test.js`、`tests/docs-audit-flows.test.js` 是紅的 — Task 2、Task 3 — Task 3 依賴 Task 2，同一個 build 內接著做；Task 3 第 1 步就是確認這三個檔紅在預期的地方，第 4 步全綠。
- StopFailure payload 欄位名稱沒有對官方文件驗證 — Task 2 — 本機只有 `.fankeel/build/research/2026-11-15-claude-code-stop-resume.md:11` 轉述官方 hooks 頁：`error` 的值有 `rate_limit`、`billing_error`、`unknown` 等，且輸出被忽略；`session_id`、`cwd`、`hook_event_name` 沿用其他事件的共同欄位，**未驗證**。hook 對缺欄位一律安靜返回，`error` 缺時記 `unknown`。
- `lib/stop.js` 新 require `lib/guard.js`（它再拉 `registry`、`handoff`、`live`、`overlap` 等）— Task 1 — 先 grep 確認沒有 `lib/` 檔 require `./stop.js`（plan 時只有 `hooks/stop.js:26`），所以沒有循環。
- `registry.addStuck`、`registry.unseenStuck` 是 group B 的產出；本組在 B、C 完成後才 build（index 的 build order）— Task 1、Task 2 — 開工前先跑 `node -e "const r=require('./lib/registry.js');console.log(typeof r.addStuck, typeof r.unseenStuck)"`，兩個都要是 `function`。
- `headAt()` 在不是 git repo 的暫存目錄回 `null` — Task 1 — hook 把它當 `''`，同一個測試裡每次都一樣，計數照樣累加；「HEAD 變了」用預先寫入不同的 `nudge.head` 來測。
- `registry.update` 失敗時 `nudge` 不會增加，交棒中會一直推直到 Claude Code 自己的連續 8 次上限 — Task 1 — 可接受，測試確認正常路徑有寫入。

## Task 1: 交棒中的 stop 分支與 nudge 計數

**Files:**
- Modify: `lib/stop.js` — `inHandover()`、`nudgeStep()`、`NUDGE_LIMIT`、`NUDGE_WHY`，`refusal()` 加交棒分支與第三參數 `sessionId`
- Modify: `hooks/stop.js` — 交棒中改看 `data.nudge`，不看 `stop_hook_active`；第 3 次寫 stuck 放行
- Test: `tests/stop.test.js`
- Read: `lib/guard.js` — `awayInForce(data)`（`:931-934`）、`headAt(cwd)`（`:850-856`）
- Read: `lib/registry.js` — `addStuck`、`unseenStuck`（group B）、`update`（`:468-476`）
- Read: `lib/hook.js` — `intercept(rule, decision, extra)`（`:92-111`）
- Read: `tests/stop-hook.test.js` — 子程序跑 hook 的 `fire()` 寫法（`:26-32`），本 task 不改它

**Interfaces:**
- Consumes: `registry.addStuck(projectRoot, sessionId, { why, run?, by }) → boolean`；`registry.unseenStuck(data) → Array<{ at, why, run, by }>`；`awayInForce(data) → boolean`（`lib/guard.js`）；`data.spokeAt`（毫秒數字，group G 寫，測試自己種）
- Produces: `data.nudge = { count: number, stage: string, head: string }`，只有 `hooks/stop.js` 讀寫；`lib/stop.js` 匯出 `inHandover(data) → boolean`、`nudgeStep(prev, stage, head) → { release: boolean, nudge: { count, stage, head } }`、`NUDGE_LIMIT = 3`、`NUDGE_WHY = '交棒中推了 3 次沒有進展'`；`refusal(data, transcriptPath, sessionId?) → string | null`

**Dispatch:** implementer, opus — 交棒分支、nudge 計數與 `stop_hook_active` 的互動要推理，不是照抄。

1. Write the failing test. 在 `tests/stop.test.js` 的 require 行改成並在檔尾加入：

In `tests/stop.test.js`, replace line 10 and append at the end of the file:

```js
const { refusal, pendingWork, STALE_MS, inHandover, nudgeStep, NUDGE_LIMIT, NUDGE_WHY } = require('../lib/stop.js');
const { execFileSync } = require('node:child_process');

// docs/90-agent/plans/2026-11-16-away-stuck-design.md §6: the handover branch.
const PRE = { answers: { build: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 };
const HANDED = { active: true, stage: 'build', preanswer: PRE, handoverAt: '2026-11-16T01:00:00.000Z' };
const idle = () => transcript([user('交棒'), asst({ type: 'text', text: '等人回來' })]);

test('handed over and silent since: inHandover is true; spokeAt at or after the handover clears it', () => {
  assert.equal(inHandover(HANDED), true);
  assert.equal(inHandover({ ...HANDED, spokeAt: Date.parse(HANDED.handoverAt) - 1 }), true);
  assert.equal(inHandover({ ...HANDED, spokeAt: Date.parse(HANDED.handoverAt) + 1 }), false);
  assert.equal(inHandover({ active: true, stage: 'build' }), false);
  assert.equal(inHandover({ ...HANDED, active: false }), false);
});

test('spokeAt is measured against the later of handoverAt and leavingAt', () => {
  const leaving = Date.parse(HANDED.handoverAt) + 60000;
  const data = { ...HANDED, leavingAt: leaving, spokeAt: leaving - 1 };
  assert.equal(inHandover(data), true);
  assert.equal(inHandover({ ...data, spokeAt: leaving }), false);
});

test('the handover refusal names task.js stuck and the session, and drops the end-again line', () => {
  const r = refusal(HANDED, idle(), 'sid-1');
  assert.match(r, /交棒中，路線還沒走完：做下一步。真的沒有能做的/);
  assert.match(r, /task\.js" stuck "<卡在哪>" --run "<要人打的那一行>" --session sid-1/);
  assert.doesNotMatch(r, /end the turn again/);
});

test('an unseen stuck lets a handed-over stop through; a seen one does not', () => {
  const stuck = { at: '2026-11-16T02:00:00.000Z', why: 'rm 未列清單', run: 'rm a.js', by: 'model' };
  assert.equal(refusal({ ...HANDED, stuck: [stuck] }, idle(), 'sid-1'), null);
  assert.match(refusal({ ...HANDED, stuck: [{ ...stuck, seen: '2026-11-16T03:00:00.000Z' }] }, idle(), 'sid-1'), /交棒中/);
});

test('handed over, background work or awayAt still let the stop through', () => {
  const file = transcript([user('go'), bg('toolu_h'), user([{ type: 'tool_result', tool_use_id: 'toolu_h', content: 'Command running in background' }])]);
  assert.equal(refusal(HANDED, file, 'sid-1'), null);
  assert.equal(refusal({ ...HANDED, awayAt: Date.now() }, idle(), 'sid-1'), null);
});

test('a user who spoke since the handover gets the ordinary idle-stage text', () => {
  const r = refusal({ ...HANDED, spokeAt: Date.parse(HANDED.handoverAt) + 1 }, idle(), 'sid-1');
  assert.match(r, /build is open/);
});

test('nudgeStep: same stage and HEAD counts up, the third releases, a change starts over', () => {
  assert.equal(NUDGE_LIMIT, 3);
  const a = nudgeStep(undefined, 'build', 'abc');
  assert.deepEqual(a, { release: false, nudge: { count: 1, stage: 'build', head: 'abc' } });
  const b = nudgeStep(a.nudge, 'build', 'abc');
  assert.deepEqual(b, { release: false, nudge: { count: 2, stage: 'build', head: 'abc' } });
  const c = nudgeStep(b.nudge, 'build', 'abc');
  assert.deepEqual(c, { release: true, nudge: { count: 0, stage: 'build', head: 'abc' } });
  assert.equal(nudgeStep(b.nudge, 'verify', 'abc').nudge.count, 1);
  assert.equal(nudgeStep(b.nudge, 'build', 'def').nudge.count, 1);
  assert.equal(nudgeStep({ count: 'x', stage: 'build', head: 'abc' }, 'build', 'abc').nudge.count, 1);
});

// hooks/stop.js end to end, handed over.
const HOOK = path.join(__dirname, '..', 'hooks', 'stop.js');
const SID = 'aaaaaaaa-0000-4000-8000-0000000000f6';

function handedProject(extra) {
  const root = mkTmp('fankeel-stop-away-');
  fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
  const file = path.join(root, '.fankeel', 'sessions', SID + '.json');
  fs.writeFileSync(file, JSON.stringify(Object.assign({
    task: 't', claims: [], stage: 'build', active: true, started: '2026-11-16T00:00:00.000Z',
    updated: new Date().toISOString(), preanswer: PRE, handoverAt: HANDED.handoverAt,
  }, extra)));
  const tp = path.join(root, 'transcript.jsonl');
  fs.writeFileSync(tp, JSON.stringify(asst({ type: 'text', text: '等人回來' })) + '\n');
  return { root, file, tp };
}

function fireStop(p, active) {
  return execFileSync(process.execPath, [HOOK], {
    input: JSON.stringify({ session_id: SID, cwd: p.root, hook_event_name: 'Stop', stop_hook_active: active, transcript_path: p.tp }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: p.root, CLAUDE_CONFIG_DIR: mkTmp('fankeel-cfg-') }),
  });
}

const record = (p) => JSON.parse(fs.readFileSync(p.file, 'utf8'));

test('hook: handed over, stop_hook_active true and no stuck is still blocked', () => {
  const p = handedProject();
  const out = JSON.parse(fireStop(p, true));
  assert.equal(out.decision, 'block');
  assert.match(out.reason, /交棒中，路線還沒走完/);
  assert.equal(record(p).nudge.count, 1);
});

test('hook: the third push at one stage and one HEAD writes a stop stuck and lets it through', () => {
  const p = handedProject();
  assert.equal(JSON.parse(fireStop(p, false)).decision, 'block');
  assert.equal(JSON.parse(fireStop(p, true)).decision, 'block');
  assert.equal(fireStop(p, true), '');
  const data = record(p);
  assert.equal(data.stuck.length, 1);
  assert.equal(data.stuck[0].by, 'stop');
  assert.equal(data.stuck[0].why, NUDGE_WHY);
  assert.equal(data.nudge.count, 0);
  assert.equal(fireStop(p, true), '', 'the unseen stuck now lets every stop through');
});

test('hook: a nudge left at another stage or HEAD starts over at one', () => {
  const p = handedProject({ nudge: { count: 2, stage: 'plan', head: 'zzzzzzz' } });
  assert.equal(JSON.parse(fireStop(p, true)).decision, 'block');
  assert.equal(record(p).nudge.count, 1);
  assert.equal(record(p).nudge.stage, 'build');
});

test('hook: spokeAt after handoverAt lets a stop_hook_active stop through', () => {
  const p = handedProject({ spokeAt: Date.parse(HANDED.handoverAt) + 1000 });
  assert.equal(fireStop(p, true), '');
  assert.equal(record(p).nudge, undefined);
});

test('hook: not handed over, stop_hook_active true still goes through (idle-stage unchanged)', () => {
  const p = handedProject({ preanswer: undefined, handoverAt: undefined });
  assert.equal(fireStop(p, true), '');
});
```

2. Run it and watch it fail.

```sh
node --test tests/stop.test.js
```

預期：`inHandover is not a function` 等，以及 hook 測試 `stop_hook_active true` 時輸出空字串而非 block。

3. Write the implementation in `lib/stop.js`.

In `lib/stop.js`, after line 10 (`const fs = require('node:fs');`), add:

```js
const path = require('node:path');
const { awayInForce } = require('./guard.js');
const { unseenStuck } = require('./registry.js');

// docs/90-agent/plans/2026-11-16-away-stuck-design.md §6: while handed over,
// a stop with no stuck record is pushed on — at most NUDGE_LIMIT times at one
// stage and one HEAD; the last push writes a stuck itself and lets it through.
// Claude Code's own cap of 8 consecutive blocks sits outside this.
const NUDGE_LIMIT = 3;
const NUDGE_WHY = '交棒中推了 3 次沒有進展';
const TASK_JS = path.join(__dirname, '..', 'scripts', 'task.js').replace(/\\/g, '/');
```

In `lib/stop.js`, replace `refusal()` (lines 92-103) and the `module.exports` line (105) with:

```js
// The later of handoverAt (an ISO string) and leavingAt (ms), or null.
function awaySince(data) {
    const marks = [];
    if (typeof data.handoverAt === 'string') marks.push(Date.parse(data.handoverAt));
    if (Number.isFinite(data.leavingAt)) marks.push(data.leavingAt);
    const ok = marks.filter(Number.isFinite);
    return ok.length ? Math.max(...ok) : null;
}

// Handed over (lib/guard.js awayInForce) with an open stage, and the user has
// not spoken since: data.spokeAt (hooks/inject.js) earlier than the later of
// handoverAt and leavingAt, or never written.
function inHandover(data) {
    if (!data || data.active !== true || !data.stage) return false;
    if (!awayInForce(data)) return false;
    const since = awaySince(data);
    if (since === null) return true;
    return !(Number.isFinite(data.spokeAt) && data.spokeAt >= since);
}

// What hooks/stop.js does with a handover refusal, given the record's nudge:
// block with the next nudge, or — the NUDGE_LIMIT-th push at one stage and one
// HEAD — release with the count back at 0. A new stage or HEAD is progress.
function nudgeStep(prev, stage, head) {
    const same = !!prev && typeof prev === 'object' && prev.stage === stage && prev.head === head
        && Number.isInteger(prev.count) && prev.count > 0;
    const count = same ? prev.count + 1 : 1;
    if (count >= NUDGE_LIMIT) return { release: true, nudge: { count: 0, stage, head } };
    return { release: false, nudge: { count, stage, head } };
}

function handoverText(sessionId) {
    return 'fankeel: 交棒中，路線還沒走完：做下一步。真的沒有能做的，跑 `node "' + TASK_JS
        + '" stuck "<卡在哪>" --run "<要人打的那一行>" --session ' + (sessionId || '<id>') + '` 再結束。';
}

// The reason to refuse this stop, or null. No active task, no stage, a user
// marked away (hooks/gate.js held the question and this turn is meant to end),
// an unreadable transcript or work still pending all let it through. Handed
// over, an unseen stuck lets it through too, and the text has no "end the
// turn again" line: nobody is there to be waited on.
function refusal(data, transcriptPath, sessionId) {
    if (!data || data.active !== true || !data.stage) return null;
    if (typeof data.awayAt === 'number') return null;
    const handover = inHandover(data);
    if (handover && unseenStuck(data).length > 0) return null;
    const list = entries(transcriptPath);
    if (!list || pendingWork(list)) return null;
    if (handover) return handoverText(sessionId);
    return 'fankeel: ' + data.stage + ' is open and nothing in the background will wake this session.'
        + ' Do the next step now: dispatch it (then run await.js in the background), or ask the stage\'s gate with AskUserQuestion.'
        + ' If you are answering the user or waiting on them, end the turn again; this is asked once.';
}

module.exports = { STALE_MS, NUDGE_LIMIT, NUDGE_WHY, pendingWork, refusal, inHandover, nudgeStep };
```

4. Write the hook change in `hooks/stop.js`.

In `hooks/stop.js`, replace the header's first paragraph (lines 4-8) with:

```js
// Stop, main thread only: a controller that ends its turn while its stage is
// open and nothing in the background will wake the session is refused once,
// with lib/stop.js's reason. stop_hook_active says this stop already followed
// a refusal, so it passes — a turn really waiting on the user ends on its
// second try. Handed over (lib/stop.js inHandover), stop_hook_active is not
// read: data.nudge counts the pushes at one stage and one HEAD, and the third
// writes a `by: 'stop'` stuck and lets the stop through
// (docs/90-agent/plans/2026-11-16-away-stuck-design.md §6).
```

In `hooks/stop.js`, replace line 26 (`const { refusal } = require('../lib/stop.js');`) with:

```js
const { refusal, inHandover, nudgeStep, NUDGE_WHY } = require('../lib/stop.js');
const { headAt } = require('../lib/guard.js');
```

In `hooks/stop.js`, replace the block at lines 89-102 (`if (payload.stop_hook_active !== true) { … }`) with:

```js
    if (inHandover(mine)) {
        let reason = null;
        try { reason = refusal(mine, payload.transcript_path, sid); } catch (e) { /* let it through */ }
        if (reason) {
            const cwd = typeof payload.cwd === 'string' && payload.cwd ? payload.cwd : root;
            const step = nudgeStep(mine.nudge, mine.stage, headAt(cwd) || '');
            try { registry.update(root, sid, (d) => { d.nudge = step.nudge; }); } catch (e) { /* housekeeping */ }
            if (!step.release) {
                process.stdout.write(JSON.stringify({ decision: 'block', reason }));
                intercept('idle-stage', 'block', { digest: reason });
                return;
            }
            try { registry.addStuck(root, sid, { why: NUDGE_WHY, by: 'stop' }); } catch (e) { /* housekeeping */ }
            intercept('idle-stage', 'queued', { digest: NUDGE_WHY });
        }
    } else if (payload.stop_hook_active !== true) {
        let reason = refusal(mine, payload.transcript_path, sid);
        let rule = reason ? 'idle-stage' : null;
        // judge-12: a turn that filed a judgement reports it in record's block.
        if (!reason) {
            try { reason = askReplyReason(payload.transcript_path, payload.last_assistant_message); } catch (e) { /* housekeeping */ }
            if (reason) rule = 'judgement-reply';
        }
        if (reason) {
            process.stdout.write(JSON.stringify({ decision: 'block', reason }));
            intercept(rule, 'block', { digest: reason });
            return;
        }
    }
```

5. Run it and watch it pass.

```sh
node --test tests/stop.test.js
```

全部通過。`tests/stop-hook.test.js` 不在本組，但非交棒路徑沒改，順手跑 `node --test tests/stop-hook.test.js` 確認仍綠。

6. Commit.

```sh
git add lib/stop.js hooks/stop.js tests/stop.test.js
git commit -m "feat: handover stop hook pushes on until a stuck, three times at most"
```

## Task 2: StopFailure 只記錄

**Files:**
- Modify: `hooks/stop-failure.js` — 新檔：StopFailure → `addStuck(..., { by: 'StopFailure' })` 與一列攔截日誌
- Modify: `.claude-plugin/plugin.json` — 在 `Stop`（`:112-123`）後註冊 `StopFailure`
- Test: `tests/stop-failure.test.js`
- Read: `lib/registry.js` — `rootFor`（`:181`）、`readSession`（`:209`）、`addStuck`（group B）
- Read: `lib/hook.js` — `run`、`parse`、`intercept`（`:27-111`）
- Read: `lib/intercepts.js` — `dirFor`（`:18-20`）、`DECISIONS`（`:14`）

**Interfaces:**
- Consumes: `registry.addStuck(projectRoot, sessionId, { why: string, by: 'StopFailure' }) → boolean`（group B）
- Produces: `hooks/stop-failure.js` — StopFailure hook：stdin 是 Claude Code 的 payload（`session_id`、`cwd`、`error`），有 active task 時 `addStuck(..., { by: 'StopFailure', why: String(payload.error || 'unknown') })`，並寫一列攔截日誌（`hook: 'stop-failure'`、`rule: 'stop-failure'`、`decision: 'queued'`）；stdout 什麼都不輸出，exit 0

**Dispatch:** implementer, opus — 新 hook 事件與 manifest 契約，payload 欄位未驗證，缺欄位時的行為要推理。

1. Write the failing test.

In `tests/stop-failure.test.js` (new file), write:

```js
'use strict';

// hooks/stop-failure.js: a turn that ended on an API error is only recorded —
// one stuck with `by: 'StopFailure'` and one intercept row; nothing printed,
// nothing woken (docs/90-agent/plans/2026-11-16-away-stuck-design.md §8).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const mkTmp = require('./tmp.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'stop-failure.js');
const SID = 'aaaaaaaa-0000-4000-8000-0000000000fa';

function project(active) {
  const root = mkTmp('fankeel-stop-failure-');
  fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
  const file = path.join(root, '.fankeel', 'sessions', SID + '.json');
  fs.writeFileSync(file, JSON.stringify({
    task: 't', claims: [], stage: 'build', active, started: '2026-11-16T00:00:00.000Z', updated: new Date().toISOString(),
  }));
  return { root, file };
}

function fire(root, input) {
  return execFileSync(process.execPath, [HOOK], {
    input: typeof input === 'string' ? input : JSON.stringify(Object.assign({ session_id: SID, cwd: root, hook_event_name: 'StopFailure' }, input)),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: mkTmp('fankeel-cfg-') }),
  });
}

const record = (p) => JSON.parse(fs.readFileSync(p.file, 'utf8'));

function interceptRows(root) {
  const dir = path.join(root, '.fankeel', 'build', 'intercepts');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).flatMap((f) => fs.readFileSync(path.join(dir, f), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)));
}

test('error rate_limit adds one StopFailure stuck, prints nothing and logs one intercept row', () => {
  const p = project(true);
  assert.equal(fire(p.root, { error: 'rate_limit' }), '');
  const stuck = record(p).stuck;
  assert.equal(stuck.length, 1);
  assert.equal(stuck[0].by, 'StopFailure');
  assert.equal(stuck[0].why, 'rate_limit');
  assert.equal(stuck[0].run, null);
  const rows = interceptRows(p.root).filter((r) => r.hook === 'stop-failure');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].rule, 'stop-failure');
  assert.equal(rows[0].decision, 'queued');
});

test('a payload with no error is recorded as unknown', () => {
  const p = project(true);
  assert.equal(fire(p.root, {}), '');
  assert.equal(record(p).stuck[0].why, 'unknown');
});

test('no active task: nothing recorded, nothing printed', () => {
  const p = project(false);
  assert.equal(fire(p.root, { error: 'billing_error' }), '');
  assert.equal(record(p).stuck, undefined);
  assert.deepEqual(interceptRows(p.root), []);
});

test('another event, an unknown session or a broken payload exits 0 and prints nothing', () => {
  const p = project(true);
  assert.equal(fire(p.root, { hook_event_name: 'Stop', error: 'rate_limit' }), '');
  assert.equal(fire(p.root, { session_id: 'bbbbbbbb-0000-4000-8000-0000000000fb', error: 'rate_limit' }), '');
  assert.equal(fire(p.root, 'not json'), '');
  assert.equal(record(p).stuck, undefined);
});

test('the manifest runs stop-failure.js on StopFailure', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '.claude-plugin', 'plugin.json'), 'utf8'));
  const commands = (manifest.hooks.StopFailure || []).flatMap((m) => m.hooks.map((h) => h.command));
  assert.ok(commands.some((c) => c.includes('hooks/stop-failure.js')));
});
```

2. Run it and watch it fail.

```sh
node --test tests/stop-failure.test.js
```

預期：`Cannot find module …hooks/stop-failure.js`，manifest 測試因 `StopFailure` 不存在而失敗。

3. Write the hook.

In `hooks/stop-failure.js` (new file), write:

```js
#!/usr/bin/env node
'use strict';

// StopFailure: a turn ended on an API error (rate_limit, billing_error, …)
// instead of a Stop. Claude Code ignores this hook's output and exit code, so
// it cannot block or wake anything; it only records the stop where the user
// will look — one stuck `{ by: 'StopFailure', why: <payload.error> }` on the
// session record and one intercept row
// (docs/90-agent/plans/2026-11-16-away-stuck-design.md §8). No timed wake-up
// and no outside watcher: the user chose "record and notify only".
//
// Same rules as every hook here: exit 0 on every path, nothing on stdout, and
// nothing at all for a session the registry does not know or one with no
// active task.

const registry = require('../lib/registry.js');
const { run, parse, intercept } = require('../lib/hook.js');

function main(raw) {
    const payload = parse(raw);
    if (!payload) return;
    if (payload.hook_event_name !== undefined && payload.hook_event_name !== 'StopFailure') return;
    const root = registry.rootFor(payload);
    const sid = payload.session_id;
    const mine = registry.readSession(root, sid);
    if (!mine || mine.active !== true) return;
    const why = String(payload.error || 'unknown');
    if (!registry.addStuck(root, sid, { why, by: 'StopFailure' })) return;
    intercept('stop-failure', 'queued', { digest: why });
}

run(main);
```

4. Register it.

In `.claude-plugin/plugin.json`, after the `"Stop": [ … ],` block (ends at line 123), insert:

```json
    "StopFailure": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "node \"${CLAUDE_PLUGIN_ROOT}/hooks/stop-failure.js\"",
            "timeout": 5,
            "statusMessage": "Recording why the turn ended on an error..."
          }
        ]
      }
    ],
```

5. Run it and watch it pass.

```sh
git add hooks/stop-failure.js tests/stop-failure.test.js
node --test tests/stop-failure.test.js tests/inventory.test.js
```

兩個都綠（`tests/inventory.test.js:74-104` 檢查 hooks/*.js 與 manifest 一一對應）。

6. Commit.

```sh
git add hooks/stop-failure.js .claude-plugin/plugin.json tests/stop-failure.test.js
git commit -m "feat: StopFailure hook records the error as a stuck"
```

## Task 3: hook 計數與 hooks flow 圖跟著第 17 個 hook

**Files:**
- Modify: `docs/01-guide/development.md:179-185` — `:179` `all sixteen` → `all seventeen`；`:185` `The other eight` → `The other nine`
- Modify: `docs/02-architecture/pipeline.md:366-406` — `flow:hooks` 區塊由 `scripts/flows.js gen` 重產
- Modify: `tests/fixtures/flows/hooks.mmd` — `Stop` subgraph（`:22-24`）後加 `StopFailure` subgraph
- Test: `tests/contract.test.js` — `:303-304` `WORDS` 加 `'seventeen'`
- Test: `tests/hook.test.js` — `:3` 註解 `all sixteen hooks` → `all seventeen hooks`
- Read: `tests/contract.test.js` — `:300-344` 數 hook 的斷言：`eventOf` 以檔名為鍵、取最後一個事件；`BLOCKING` 是 `UserPromptSubmit`、`PreToolUse`
- Read: `lib/flows.js` — `hooksFlow()`（`:80-95`）依 manifest 事件順序畫 subgraph
- Read: `tests/flows.test.js` — `:22-28` 把 `flow('hooks')` 與 `tests/fixtures/flows/hooks.mmd` 比對
- Read: `tests/docs-audit-flows.test.js` — `:130` `staleFlows` 對 `pipeline.md`

**Interfaces:**
- Consumes: Task 2 的 `.claude-plugin/plugin.json` `StopFailure` 項目（在 `Stop` 之後、`PreToolUse` 之前）
- Produces: none — 只讓既有的計數與快照跟上 manifest

**Dispatch:** implementer, sonnet — 五處照寫好的字面改，加一次重產指令，不用判斷。

1. Watch the counts fail. Task 2 已註冊 `StopFailure`：

```sh
node --test tests/contract.test.js tests/flows.test.js tests/docs-audit-flows.test.js
```

預期三處紅：`contract.test.js` 的 `the pages that count the hooks count as many as are registered`（`WORDS[17]` 是 `undefined`，訊息 `does not say "all undefined hooks"`）、`flows.test.js` 的 hooks 快照（少 `StopFailure` subgraph）、`docs-audit-flows.test.js` 的 `pipeline.md` stale。別處紅就停下回報。

2. Update the count words and the comment.

In `tests/contract.test.js`, replace lines 303-304 with:

```js
  const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven',
    'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen'];
```

In `tests/hook.test.js`, replace line 3 with:

```js
// What all seventeen hooks do before they do anything of their own. The hooks
```

In `docs/01-guide/development.md`, replace line 179 with:

```md
`hooks/` is where stdin, stdout and process exit otherwise live, and all seventeen
```

In `docs/01-guide/development.md`, replace line 185 with:

```md
plugin. The other nine are not load-bearing that way, but a stack trace in front of
```

3. Update the flow snapshot and regenerate the page.

In `tests/fixtures/flows/hooks.mmd`, after line 24 (the `  end` closing `subgraph Stop["Stop"]`), insert:

```text
  subgraph StopFailure["StopFailure"]
    StopFailure_0["stop-failure.js"]
  end
```

Then regenerate the `flow:hooks` block in `docs/02-architecture/pipeline.md` from the manifest — it gets the same three lines after its `Stop` subgraph (`:389-391`):

```sh
node scripts/flows.js gen docs/02-architecture/pipeline.md
git diff --stat docs/02-architecture/pipeline.md
```

預期 `pipeline.md` 只多 3 行；有別的 flow 區塊也變了，表示別組改了它的來源，停下回報，不要一起提交。

4. Run it and watch it pass.

```sh
node --test tests/contract.test.js tests/flows.test.js tests/docs-audit-flows.test.js tests/hook.test.js tests/inventory.test.js tests/stop-failure.test.js
```

全部通過。

5. Commit.

```sh
git add docs/01-guide/development.md docs/02-architecture/pipeline.md tests/fixtures/flows/hooks.mmd tests/contract.test.js tests/hook.test.js
git commit -m "docs: hook counts and the hooks flow follow StopFailure"
```

## Coverage

| promise | task |
|---|---|
| `lib/stop.js` `refusal()` 新增交棒分支，條件全成立才擋：交棒中；使用者自交棒（或 `leavingAt`）以來沒開口 | Task 1 |
| 擋下的文字：「交棒中，路線還沒走完：做下一步。真的沒有能做的，跑 `task.js stuck …` 再結束。」 | Task 1 |
| `hooks/stop.js:89` 交棒分支不看 `stop_hook_active`，改看紀錄裡的 `nudge = { count, stage, head }` | Task 1 |
| 人在時（非交棒）的 `idle-stage` 行為不變：每次停推一次，`stop_hook_active` 為真就放行。 | Task 1 |
| `.claude-plugin/plugin.json` 註冊 `StopFailure`，指向新檔 `hooks/stop-failure.js`：有 active task 時寫一筆 stuck | Task 2 |
| 不加定時叫醒、不加外部看守：使用者在判決第二題選了「先只記錄與通知」。 | Task 2 |
| `tests/stop.test.js`：交棒中、`stop_hook_active: true`、沒有 stuck → hooks/stop.js 回 `decision: block`（現在放行） | Task 1 |
| `tests/stop-failure.test.js`（新）：payload `error: 'rate_limit'` → 紀錄多一筆 `by: 'StopFailure'` 的 stuck。 | Task 2 |
| 註冊 StopFailure 後，數 hook 的頁面、`tests/hook.test.js`、hooks flow 快照與 `pipeline.md` 跟著 17 個 hook | Task 3 |
