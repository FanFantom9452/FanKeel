---
status: design-intent
task: task-20261120T223132
---

# TODO 全表盤點 J away-guard Implementation Plan

**Goal:** 離開模式下，背景子 agent 觸發 fankeel guard 詢問的呼叫立刻得到拒絕和排隊理由，不再停在沒人按的權限視窗；然後關掉 away-13。
**Architecture:** 查明的原因：離開入口 `registry.leave`（`lib/registry.js:928-936`）一次寫下 `leavingAt` 和帶 `deletes: []` 的 pre-answer，但使用者下一個不是 `<task-notification>` 的 prompt 會讓 `hooks/inject.js:411` 呼叫 `registry.clearAway`（`lib/registry.js:852-859`），把 `leavingAt` 刪掉，pre-answer 留著。task-20261119T031644 的 intercept 紀錄顯示 11:50:34Z 與 11:53:11Z 兩列 `mode: away`，11:58:22Z 起每一列都是 `mode: preanswer`（`.fankeel/build/intercepts/2026-11-19.jsonl` 第 311、316、320 列）；`handoverAt` 從頭到尾沒寫，因為那次走的是離開入口，不是 plan 關卡的 handover。所以 `hooks/guard.js:265` 的 `away` 讀成假，之後子 agent 的每個 `delete` / `launch` hard stop 都送出 `ask`。修法只在 `hooks/guard.js`：新增 `childAway(mine, payload)`，對子 agent（`payload.agent_id` 存在）在「離開入口留下的 pre-answer 還在、`leavingAt` 已被清」時，回傳一份補上 `leavingAt` 的 session 視圖；shell hard stop、profile 的 Edit/Write stop 與 collision 三處都用它判 away，主 thread（說過話的使用者就在那裡）照舊詢問。
**Tech Stack:** Node >=22.13（`package.json:8`）、CommonJS、`node:test` + `node:assert/strict`，不加依賴。
**Spec:** [survey.md](../records/task-20261120T223132/survey.md)
**Planned at:** 3dfa3bc99

## Global Constraints

- Node `>=22.13`（`package.json:8`）；不加新依賴、`hooks/` 下不加新檔（`CONTRIBUTING.md:41`）。
- 每個 hook 在每條路徑都 exit `0`，包括自己出錯時（`CONTRIBUTING.md:22`）：新加的判斷不能丟例外到 `run(main)` 之外。
- `lib/` 不 require `scripts/` 或 `hooks/`（`CONTRIBUTING.md:20`）；這組只改 `hooks/guard.js`，`lib/guard.js`、`lib/registry.js` 只讀。
- `'use strict'` 的 CommonJS，四格縮排、單引號；新測試放 `tests/<name>.test.js`，暫存目錄一律用 `tests/tmp.js`（`const tmp = require('./tmp.js')`）。
- `tests/away-queue.test.js:56-62` 釘住：主 thread、有 pre-answer、沒有 `leavingAt` 時 hard stop 仍是 `ask`，entry 沒有 `queued`。這組不能改變主 thread 的行為。
- `tests/intercepts.test.js:317-325` 釘住：子 agent（`agent_id: 'a1'`）在 `task.js preanswer` 形狀的 pre-answer（`preanswer` 沒有 `deletes`）下 Edit profile 是 `ask`。所以「離開入口留下的 pre-answer」以 `Array.isArray(preanswer.deletes)` 認：`registry.leave`（`lib/registry.js:933`）與 `registry.handover`（`:950`）寫它，`registry.setPreanswer`（`:888`）不寫。
- implementer 只跑自己的測試命令：`node --test tests/guard-away-child.test.js tests/away-queue.test.js tests/intercepts.test.js tests/guard-approved.test.js`，不跑整套。
- commit 訊息用 `fix:` 前綴；版本號不在 task 裡加，land 時統一跑 version.js。
- 關 TODO：在 `F:/ymlab/fankeel` 下跑 `node F:/ymlab/fankeel-dist/scripts/todo.js done <id> --sha <sha>`（`--sha` 必填）；CJK 直接寫進參數。

## Risks

- 11:53:11Z 到 11:58:22Z 之間清掉 `leavingAt` 的是哪個 prompt，沒查到：session 紀錄裡的 transcript `C:\Users\user\.claude\projects\F--ymlab-fankeel\4496f155-b21c-4312-8c6e-6a26ca75ebf4.jsonl` 已不在磁碟上。能刪 `leavingAt` 的寫入只有 `clearAway`（`lib/registry.js:855-856`）與 `scripts/task.js:1277,1619`；後兩者同時刪 `preanswer`，而之後的列仍是 `mode: preanswer`，所以是 `clearAway` — Task 1 — 測試直接重演 `leave` 再 `clearAway` 這個順序，不靠那個 prompt 是誰。
- 使用者真的回來後，子 agent 的 hard stop 仍會被拒絕並排隊，直到 `task` / `down` 清掉 pre-answer — Task 1 — 這是取捨：子 agent 的權限視窗在背景 stage agent 底下沒人看得到（away-13：75、78、42 分鐘），排隊的條目會在使用者下一個 prompt 由 `hooks/inject.js:305-320` 列出；主 thread 不受影響。
- 別的測試可能重演 `leave` → `clearAway` → 子 agent hard stop 並期待 `ask` — Task 1 — 先 `grep -ln "clearAway" tests/*.test.js`，把列出的檔加進第 4 步的命令；有紅的就停下回報，不改那些測試（不在這組的 owns）。
- `preanswerHit` 若讀 `leavingAt`，視圖會改變命中 — Task 1 — 已查 `lib/guard.js` 只在 `stopReason`（`:1130`）、`awayInForce`（`:1152`）、`awayVerdict`（`:1161`）讀 `leavingAt`；`hit` 仍用原本的 `mine` 算，只有理由文字用視圖。
- away-13 的完成條件後半（await 點名懸著的子 agent 與分鐘數）是 G 的 Task 1 — Task 1 — 關 TODO 前先跑 `node --test tests/await-stuck-child.test.js`；檔案不在或不綠就不關，在報告寫明。

## Task 1: 離開入口的 pre-answer 還在時，子 agent 的 guard 詢問改成拒絕並排隊

**Files:**
- Modify: `hooks/guard.js` — 新增 `childAway(mine, payload)`；shell 分支 `:218-224` 與 `:257-266`、profile Edit 分支 `:328-336`、collision `:401-403` 改用它判 away
- Read: `lib/registry.js` — `leave`（`:928`）、`clearAway`（`:852`）、`preanswerOf`（`:872`）、`handedOver`（`:955`）、`stoppedOf`，不改
- Read: `lib/guard.js` — `preanswerStop`（`:1074`）、`stopReason`（`:1129`）、`awayVerdict`（`:1159`）、`preanswerFileStop`（`:1178`）、`QUEUE_PREFIX`、`STOP_PREFIX`，不改
- Read: `lib/intercepts.js` — `dirFor`（intercept 列寫在哪），不改
- Read: `tests/away-queue.test.js` — guard hook 的 spawn 與 session fixture 形狀
- Read: `tests/intercepts.test.js` — `:317-344` profile Edit 與 collision 的 fixture（鄰居 claim、空的 `CLAUDE_CONFIG_DIR`）
- Read: `docs/90-agent/todo/away-13.md` — 完成條件；由 `todo.js done` 改寫
- Test: `tests/guard-away-child.test.js`

**Interfaces:**
- Consumes: `registry.leave(root, sessionId, answers, rules) → boolean`、`registry.clearAway(root, sessionId) → boolean`、`registry.preanswerOf(data) → { answers, stops, at, rules, deletes? } | null`（`lib/registry.js`，既有）；G 的 `tests/await-stuck-child.test.js`（只跑，不讀）
- Produces: none（`childAway` 是 `hooks/guard.js` 內部函式，不 export）

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. In `tests/guard-away-child.test.js`:

```js
'use strict';
// away-13: the away entrance (registry.leave) writes leavingAt and a pre-answer
// with a `deletes` list; the user's next prompt (hooks/inject.js -> clearAway)
// deletes leavingAt and keeps the pre-answer. In task-20261119T031644 every
// subagent hard stop after that asked, and three waited 42-78 minutes on a
// permission window nobody saw. A subagent's guard ask under that pre-answer is
// refused and queued; the main thread, where the user is, still asks.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');
const registry = require('../lib/registry.js');
const intercepts = require('../lib/intercepts.js');
const { QUEUE_PREFIX, STOP_PREFIX } = require('../lib/guard.js');

const GUARD = path.join(__dirname, '..', 'hooks', 'guard.js');
const MINE = 'aaaaaaaa-0000-4000-8000-0000000000c9';
const OTHER = 'bbbbbbbb-0000-4000-8000-0000000000c9';
const CHILD = { agent_id: 'a1', agent_type: 'fankeel:fankeel-implementer' };

// design, not build: a controlled stage refuses the controller's rm before the
// hard stop is reached, which would hide the main-thread comparison.
function seed(over) {
    const root = tmp('fankeel-guard-away-child-');
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify(Object.assign({
        task: 't', stage: 'design', active: true, started: '2026-11-19T03:16:44.247Z',
        updated: new Date().toISOString(), configDir: tmp('fankeel-cfg-'),
    }, over)) + '\n');
    return root;
}

// The 11-19 sequence: the user leaves, then a prompt clears leavingAt.
function leftThenSpoke(root) {
    assert.equal(registry.leave(root, MINE, { build: 'Recommended' }, null), true);
    registry.clearAway(root, MINE);
    const data = registry.readSession(root, MINE);
    assert.equal(data.leavingAt, undefined);
    assert.ok(registry.preanswerOf(data));
    assert.equal(registry.handedOver(data), false);
}

function guard(root, payload, env) {
    const r = spawnSync(process.execPath, [GUARD], {
        cwd: root, encoding: 'utf8',
        input: JSON.stringify(Object.assign({ session_id: MINE, cwd: root }, payload)),
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }, env || {}),
    });
    assert.equal(r.status, 0);
    const out = r.stdout.trim();
    return out ? JSON.parse(out).hookSpecificOutput : {};
}

const shell = (root, command, extra) => guard(root, Object.assign({ tool_name: 'Bash', tool_input: { command, description: 'drop the old copy' } }, extra));
const stopped = (root) => registry.stoppedOf(registry.readSession(root, MINE));
const rows = (root) => {
    try {
        const dir = intercepts.dirFor(root);
        return fs.readdirSync(dir).flatMap((n) => fs.readFileSync(path.join(dir, n), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)));
    } catch (e) { return []; }
};

test('left, then spoke: a subagent hard stop is denied at once with the queue reason, and queued', () => {
    const root = seed({});
    leftThenSpoke(root);
    const out = shell(root, 'rm -rf src', CHILD);
    assert.equal(out.permissionDecision, 'deny');
    assert.ok(out.permissionDecisionReason.startsWith(QUEUE_PREFIX), out.permissionDecisionReason);
    const [entry] = stopped(root);
    assert.equal(entry.kind, 'delete');
    assert.equal(entry.queued, true);
    assert.equal(entry.why, 'drop the old copy');
    assert.deepEqual(rows(root).map((r) => [r.hook, r.rule, r.decision]), [['guard', 'delete', 'queued']]);
});

test('left, then spoke: the main thread still asks, and its entry is not queued', () => {
    const root = seed({});
    leftThenSpoke(root);
    const out = shell(root, 'rm -rf src');
    assert.equal(out.permissionDecision, 'ask');
    assert.ok(out.permissionDecisionReason.startsWith(STOP_PREFIX), out.permissionDecisionReason);
    assert.equal(stopped(root)[0].queued, undefined);
});

test('a task.js preanswer pre-answer (no deletes list): a subagent hard stop still asks', () => {
    const root = seed({ preanswer: { answers: { build: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 } });
    const out = shell(root, 'rm -rf src', CHILD);
    assert.equal(out.permissionDecision, 'ask');
    assert.equal(stopped(root)[0].queued, undefined);
});

test('leavingAt still set: a subagent hard stop is denied and queued as before', () => {
    const root = seed({});
    assert.equal(registry.leave(root, MINE, { build: 'Recommended' }, null), true);
    const out = shell(root, 'git push origin main', CHILD);
    assert.equal(out.permissionDecision, 'deny');
    assert.ok(out.permissionDecisionReason.startsWith(QUEUE_PREFIX));
    assert.equal(stopped(root)[0].queued, true);
});

test('left, then spoke: a subagent Edit of the profile is denied and queued, not asked', () => {
    const root = seed({});
    leftThenSpoke(root);
    const out = guard(root, Object.assign({ tool_name: 'Edit', tool_input: { file_path: path.join(root, '.fankeel', 'profile.json'), old_string: 'a', new_string: 'b' } }, CHILD));
    assert.equal(out.permissionDecision, 'deny');
    assert.ok(out.permissionDecisionReason.startsWith(QUEUE_PREFIX), out.permissionDecisionReason);
    const [entry] = stopped(root);
    assert.equal(entry.kind, 'rules');
    assert.equal(entry.queued, true);
});

test('left, then spoke: a subagent edit onto a neighbour claim is denied and queued, not asked', () => {
    const root = seed({});
    leftThenSpoke(root);
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', OTHER + '.json'), JSON.stringify({
        task: 'other', stage: 'build', active: true, claims: ['x.txt'], started: new Date().toISOString(), updated: new Date().toISOString(),
    }) + '\n');
    // An empty config dir: liveness cannot be measured, so every active claim blocks (lib/live.js).
    const out = guard(root, Object.assign({ tool_name: 'Edit', tool_input: { file_path: path.join(root, 'x.txt') } }, CHILD), { CLAUDE_CONFIG_DIR: tmp('fankeel-guard-away-child-live-') });
    assert.equal(out.permissionDecision, 'deny');
    assert.ok(out.permissionDecisionReason.startsWith(QUEUE_PREFIX), out.permissionDecisionReason);
    assert.equal(stopped(root)[0].kind, 'claim');
    assert.equal(stopped(root)[0].queued, true);
});
```

2. Run it and watch it fail:

```sh
cd F:/ymlab/fankeel && node --test tests/guard-away-child.test.js
```

Expected: the first, fifth and sixth tests fail with `'ask' !== 'deny'`; the other three pass.

3. Write the implementation in `hooks/guard.js`.

In `hooks/guard.js`, directly after `inScratch` (it ends at `:111`) and before the `emitCommit` comment, add:

```js
// away-13: the away entrance (registry.leave) writes leavingAt and a pre-answer
// carrying a `deletes` list in one write; the user's next prompt (hooks/inject.js,
// registry.clearAway) deletes leavingAt and keeps the pre-answer. After that every
// subagent hard stop asked — task-20261119T031644 had three wait 42 to 78 minutes on
// a permission window under a background stage agent that nobody saw. So for a
// subagent (agent_id set) under that pre-answer, the session reads as still away: a
// copy with leavingAt put back, for stopReason and awayVerdict. `task.js preanswer`
// writes no `deletes` (registry.setPreanswer) and is not this. The main thread,
// where the user who spoke is, gets null and still asks. Null when away already.
function childAway(mine, payload) {
    if (!mine || !payload || !payload.agent_id) return null;
    if (Number.isFinite(mine.leavingAt) || registry.handedOver(mine)) return null;
    const pre = registry.preanswerOf(mine);
    if (!pre || !Array.isArray(pre.deletes)) return null;
    return Object.assign({}, mine, { leavingAt: Number.isFinite(pre.at) ? pre.at : Date.now() });
}
```

In `hooks/guard.js`, in the shell branch, replace `:220-224`:

```js
        const extra = { values, sessionId: typeof payload.session_id === 'string' ? payload.session_id : null };
        try {
            hit = preanswerHit(mine, command, payload.cwd, rules, extra);
            stop = hit ? preanswerStop(mine, command, payload.cwd, rules, extra) : null;
        } catch (e) { /* housekeeping: the command goes to the user's own rules */ }
```

with, in `hooks/guard.js`:

```js
        const extra = { values, sessionId: typeof payload.session_id === 'string' ? payload.session_id : null };
        // away-13: a subagent under the away entrance's pre-answer reads as away; the hit is the same either way.
        let view = null;
        try { view = childAway(mine, payload); } catch (e) { view = null; }
        try {
            hit = preanswerHit(mine, command, payload.cwd, rules, extra);
            stop = hit ? preanswerStop(view || mine, command, payload.cwd, rules, extra) : null;
        } catch (e) { /* housekeeping: the command goes to the user's own rules */ }
```

In `hooks/guard.js`, in the same branch, replace `:261-265`:

```js
        // docs/03-decisions/2026-11-06-away-queue.md: while the user is away, or
        // after the plan gate's handover, the stop is a deny, and the entry is
        // queued for the list they are shown (hooks/inject.js); the scan's own deny still wins.
        const input = payload.tool_input || {};
        const away = Boolean(stop) && (Number.isFinite(mine.leavingAt) || registry.handedOver(mine));
```

with, in `hooks/guard.js`:

```js
        // docs/03-decisions/2026-11-06-away-queue.md: while the user is away, or
        // after the plan gate's handover, the stop is a deny, and the entry is
        // queued for the list they are shown (hooks/inject.js); the scan's own deny still wins.
        // away-13: and for a subagent whose leavingAt a prompt cleared (childAway).
        const input = payload.tool_input || {};
        const away = Boolean(stop) && (Boolean(view) || Number.isFinite(mine.leavingAt) || registry.handedOver(mine));
```

In `hooks/guard.js`, in the profile Edit/Write branch, replace `:328-334`:

```js
    if (payload.tool_name === 'Write' || payload.tool_name === 'Edit') {
        let stop = null;
        try {
            stop = preanswerFileStop(mine, targetOf(payload));
        } catch (e) { /* housekeeping: the edit goes to the user's own rules */ }
        if (stop) {
            const away = Number.isFinite(mine.leavingAt) || registry.handedOver(mine);
```

with, in `hooks/guard.js`:

```js
    if (payload.tool_name === 'Write' || payload.tool_name === 'Edit') {
        let stop = null;
        let view = null;
        try {
            view = childAway(mine, payload);
            stop = preanswerFileStop(view || mine, targetOf(payload));
        } catch (e) { /* housekeeping: the edit goes to the user's own rules */ }
        if (stop) {
            const away = Boolean(view) || Number.isFinite(mine.leavingAt) || registry.handedOver(mine);
```

In `hooks/guard.js`, at the collision verdict, replace `:401-403`:

```js
    // away-12: while the user is away on purpose a collision ask would wait on
    // nobody — awayVerdict makes it a deny, queued for the 收工清單 like a hard stop.
    const verdict = awayVerdict(mine, decide({ mine, sessionId: payload.session_id, others, root, file, liveState }));
```

with, in `hooks/guard.js`:

```js
    // away-12: while the user is away on purpose a collision ask would wait on
    // nobody — awayVerdict makes it a deny, queued for the 收工清單 like a hard stop.
    // away-13: a subagent whose leavingAt a prompt cleared is still away (childAway).
    let view = null;
    try { view = childAway(mine, payload); } catch (e) { view = null; }
    const verdict = awayVerdict(view || mine, decide({ mine, sessionId: payload.session_id, others, root, file, liveState }));
```

4. Run it and watch it pass, with the guard tests this change sits beside (add any file the `grep -ln "clearAway" tests/*.test.js` of Risks lists):

```sh
cd F:/ymlab/fankeel && node --test tests/guard-away-child.test.js tests/away-queue.test.js tests/intercepts.test.js tests/guard-approved.test.js
```

Expected: all pass. A red one outside `tests/guard-away-child.test.js` is reported, not edited.

5. Commit:

```sh
cd F:/ymlab/fankeel && git add hooks/guard.js tests/guard-away-child.test.js && git commit -q -F .fankeel/build/task-20261120T223132/scratch/j-commit.txt
```

with `.fankeel/build/task-20261120T223132/scratch/j-commit.txt` holding (write it with Write, CJK directly):

```text
fix: 離開後子 agent 的 guard 詢問改成拒絕並排隊（away-13）

離開入口寫的 leavingAt 會在使用者下一個 prompt 被 clearAway 清掉，
pre-answer 留著，於是 hooks/guard.js 把子 agent 的 hard stop 當成在場而詢問，
背景 stage agent 底下沒人看得到那個視窗。childAway 讓子 agent 在那份
pre-answer 還在時照離開處理；主 thread 照舊詢問。
```

6. Close away-13, only if G's half is in:

```sh
cd F:/ymlab/fankeel && node --test tests/await-stuck-child.test.js && node F:/ymlab/fankeel-dist/scripts/todo.js done away-13 --sha $(git rev-parse --short HEAD)
```

If `tests/await-stuck-child.test.js` is missing or red, do not run `todo.js done`; say so in the report.

## Coverage

| promise | task |
|---|---|
| away-13 離開模式｜子 agent 詢問懸著 — scripts/await.js:253 的訊息沒點出卡住的子 agent；先查是哪一層發出權限詢問 — do now | Task 1（guard 那一半：查明是 `hooks/guard.js` 的 `ask`，`leavingAt` 被 `clearAway` 清掉；await 點名那一半是 G 的 Task 1，第 6 步先確認它在才關） |
