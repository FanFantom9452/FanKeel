---
status: design-intent
task: task-20261119T071043
---

# 派工量測 C guard Implementation Plan

**Goal:** 任務進行中，`hooks/guard.js` 拒絕沒帶 `model` 的 general-purpose 類派工，拒絕訊息與 index `## 共用介面` 的「guard 拒絕訊息」一字不差。
**Architecture:** 在 `hooks/guard.js` 既有的 `Agent|Task` 分支開頭加一道檢查：`subagent_type` 經 `baseAgent` 後落在 `''`／`general-purpose`／`claude`，且 `tool_input.model` 不是字串，就用 `refuse()` 送 PreToolUse deny。這個分支在 `mine.active !== true` 時早已 return（`hooks/guard.js:169`），所以「有進行中的任務」不需另外判斷。只拒絕、不改寫：auto 模式會拒絕被 hook 改寫過的輸入（`hooks/title.js:22`）。
**Tech Stack:** Node >=22.13（`package.json` engines），`node:test`，無新依賴。
**Spec:** [2026-11-19-dispatch-measures-design.md](2026-11-19-dispatch-measures-design.md)
**Planned at:** c6588d8

## Global Constraints

- Hooks 在每條路徑都 exit 0，包括自己的錯誤（`CONTRIBUTING.md` Scope 表 Hooks 列）；`hooks/guard.js` 用 `run(main)`（`lib/hook.js:27`）包住，拋錯被吞。新程式碼不得在 `run` 外拋錯：profile 讀取包在 try 內。
- 拒絕走 `refuse(reason)`（`lib/hook.js:114`），它寫出 `{ hookSpecificOutput: deny(reason) }` 並記 intercept；不得寫 `updatedInput`。
- 拒絕訊息精確為 `fankeel: 帶 model 重派 — 批次與讀檔用 sonnet，要下判斷的用 opus（dispatch.floor <值>）`，`<值>` 是 `profileLib.profileFor(root, mine).values['dispatch.floor']`，讀不到時用 `profileLib.KEYS['dispatch.floor'].builtin`（`'sonnet'`，`lib/profile.js:34`）。全形括號 `（` `）`、破折號 `—` 前後各一個半形空格。
- `hooks/guard.js` 縮排 4 個空格，`'use strict'`，CommonJS `require`。
- 測試：`node --test`，每個測試檔 `require('./tmp.js')` 取暫存目錄（`tests/guard-situation.test.js:12`）。新測試檔要 `git add` 後 `tests/source.test.js` 才看得到（`CONTRIBUTING.md` Tests 列）。
- 不新增 export（`CONTRIBUTING.md`：每個 exported name 都要有 importer）。
- 實作者只跑本組的測試檔：`node --test tests/guard-model.test.js tests/guard.test.js`。
- 不擋：`fork`、其他任何 `subagent_type`（fankeel 各 agent、`Explore`、`Plan`…）；沒有 session 紀錄或 `active !== true` 的 session。

## Risks

- `tests/guard.test.js:721` 斷言任務中 `dispatch(root, 'general-purpose')`（沒帶 model）放行，本組上線後它會失敗 — Task 1 — 本組 owns 已含該檔，Task 1 第 6 步把這一行改成帶 `model: 'sonnet'` 的派工（只動第 721 行），第 7 步連同 `tests/guard.test.js` 一起跑。
- Workflow 腳本裡的 `agent()` 是否經過 PreToolUse Agent hook 未驗證（設計「沒驗過的」）— Task 1 — 不影響本組實作，只在回報中保留這句不確定。

## Task 1: guard 拒絕沒帶 model 的 general-purpose 派工

**Files:**
- Modify: `hooks/guard.js` — 新增 `MODEL_LESS` 常數與 `modelReason()`；`Agent|Task` 分支開頭加拒絕
- Read: `lib/hook.js` — `refuse(reason, rule, fields)` 的輸出形狀
- Read: `lib/profile.js` — `profileFor(root, entry).values`、`KEYS['dispatch.floor'].builtin`
- Read: `lib/agentfile.js` — `baseAgent(type)` 去掉 `fankeel:` 與 `-high`/`-xhigh`
- Read: `tests/guard-situation.test.js` — 驅動 hook 的寫法
- Modify: `tests/guard.test.js` — 只改第 721 行：既有放行斷言改成帶 `model: 'sonnet'` 的派工（見 Risks）
- Test: `tests/guard-model.test.js`

**Interfaces:**
- Consumes: `refuse(reason: string)` from `lib/hook.js`; `profileLib.profileFor(root: string, mine: object) → { values: object }`; `profileLib.KEYS['dispatch.floor'].builtin: string`; `baseAgent(type: string) → string`
- Produces: PreToolUse deny，`permissionDecisionReason` = `fankeel: 帶 model 重派 — 批次與讀檔用 sonnet，要下判斷的用 opus（dispatch.floor <值>）`（index `## 共用介面`「guard 拒絕訊息」，D 組引用）

**Dispatch:** implementer, opus, high — architectural floor (dispatchFor)

1. Write the failing test. Create `tests/guard-model.test.js`:

In `tests/guard-model.test.js`, the whole file:

```js
'use strict';

// Design §4 (docs/90-agent/plans/2026-11-19-dispatch-measures-design.md):
// while this session has an active fankeel task, hooks/guard.js denies an
// Agent or Task call whose subagent_type is missing, general-purpose or
// claude and whose model is not a string. Denied, never rewritten: auto mode
// denies a call whose input a hook rewrote (hooks/title.js:22). fork and any
// agent file that pins its own model go through.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'guard.js');
const SID = 'aaaaaaaa-0000-4000-8000-0000000000f7';
const STARTED = '2026-11-19T07:10:43.000Z';

function project({ task = true, active = true, floor = null } = {}) {
    const root = tmp('fankeel-guard-model-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    if (task) {
        fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify({
            task: 'x', claims: [], stage: 'build', active, started: STARTED, updated: STARTED,
        }));
    }
    if (floor) fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'dispatch.floor': floor }));
    return root;
}

function dispatch(root, input, extra) {
    const out = execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify(Object.assign({
            session_id: SID, cwd: root, tool_name: 'Agent',
            tool_input: Object.assign({ description: 'look', prompt: 'read the files' }, input),
        }, extra)),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-guard-model-cfg-') }),
    });
    return out ? JSON.parse(out).hookSpecificOutput : null;
}

const reasonFor = (floor) => 'fankeel: 帶 model 重派 — 批次與讀檔用 sonnet，要下判斷的用 opus（dispatch.floor ' + floor + '）';

test('during a task, a model-less general-purpose, claude or untyped dispatch is denied with the exact message', () => {
    for (const input of [{}, { subagent_type: '' }, { subagent_type: 'general-purpose' }, { subagent_type: 'claude' }, { subagent_type: 'general-purpose', model: null }]) {
        const h = dispatch(project(), input);
        assert.ok(h, JSON.stringify(input));
        assert.equal(h.permissionDecision, 'deny', JSON.stringify(input));
        assert.equal(h.permissionDecisionReason, reasonFor('sonnet'), JSON.stringify(input));
        assert.equal(h.updatedInput, undefined, 'denied, never rewritten');
    }
});

test('the Task tool name and a dispatch from inside a subagent are denied the same way', () => {
    assert.equal(dispatch(project(), { subagent_type: 'general-purpose' }, { tool_name: 'Task' }).permissionDecision, 'deny');
    const inner = dispatch(project(), { subagent_type: 'general-purpose' }, { agent_id: 'agt_01', agent_type: 'fankeel:fankeel-brain' });
    assert.equal(inner.permissionDecision, 'deny');
});

test('the message names the profile\'s dispatch.floor', () => {
    assert.equal(dispatch(project({ floor: 'opus' }), { subagent_type: 'general-purpose' }).permissionDecisionReason, reasonFor('opus'));
});

test('a dispatch that carries a model goes through', () => {
    for (const type of [undefined, 'general-purpose', 'claude']) {
        assert.equal(dispatch(project(), { subagent_type: type, model: 'sonnet' }), null, String(type));
        assert.equal(dispatch(project(), { subagent_type: type, model: 'opus' }), null, String(type));
    }
});

test('with no task, or a task that is not active, nothing is denied', () => {
    assert.equal(dispatch(project({ task: false }), { subagent_type: 'general-purpose' }), null);
    assert.equal(dispatch(project({ active: false }), { subagent_type: 'general-purpose' }), null);
});

test('fork and agents that pin their own model go through without one', () => {
    for (const type of ['fork', 'fankeel:fankeel-reader', 'fankeel:fankeel-implementer', 'Explore', 'Plan']) {
        assert.equal(dispatch(project(), { subagent_type: type }), null, type);
    }
});
```

2. Run it and watch it fail:

```
node --test tests/guard-model.test.js
```

Expected: the first three tests fail (the hook prints nothing for a general-purpose dispatch, so `h` is `null`); the last three pass.

3. Write the minimal implementation. In `hooks/guard.js`, below `const SHELL_TOOLS = new Set(['Bash', 'PowerShell', 'Monitor']);`, add:

In `hooks/guard.js`, after the `SHELL_TOOLS` constant:

```js

// docs/90-agent/plans/2026-11-19-dispatch-measures-design.md §4: the subagent
// types that run on the main session's model when the call names none — opus,
// in a session on opus. `fork` ignores `model` and every agent file pins its
// own, so only these are asked. Read after `baseAgent`; '' is a missing type.
const MODEL_LESS = new Set(['', 'general-purpose', 'claude']);
```

4. In `hooks/guard.js`, inside `if (payload.tool_name === 'Agent' || payload.tool_name === 'Task') {`, directly after the line `const type = baseAgent((payload.tool_input && payload.tool_input.subagent_type) || '');` and before `if (type === 'fankeel-mockup') {`, add:

In `hooks/guard.js`, in the `Agent|Task` branch after `const type = …`:

```js
        // Design §4: only reached with an active task (the `mine.active` return
        // above). Denied, never rewritten: auto mode denies a call whose input a
        // hook rewrote (hooks/title.js:22), so a rewrite would not take there.
        if (MODEL_LESS.has(type) && typeof (payload.tool_input || {}).model !== 'string') {
            refuse(modelReason(root, mine));
            return;
        }
```

5. In `hooks/guard.js`, after the `noteDispatch` function and before the `mockupSituationReason` comment, add:

In `hooks/guard.js`, a new function beside `noteDispatch`:

```js
// Design §4: the refusal names the floor this task's profile sets, as
// lib/profile.js resolves it; a profile that cannot be read names the builtin.
function modelReason(root, mine) {
    let floor = profileLib.KEYS['dispatch.floor'].builtin;
    try {
        floor = profileLib.profileFor(root, mine).values['dispatch.floor'] || floor;
    } catch (e) { /* the builtin floor */ }
    return 'fankeel: 帶 model 重派 — 批次與讀檔用 sonnet，要下判斷的用 opus（dispatch.floor ' + floor + '）';
}
```

6. In `tests/guard.test.js`, test 'any other subagent is let through on a stage nobody controls', replace line 721 only. Its `dispatch` helper (`tests/guard.test.js:672-677`) sends no `model`, which §4 now denies; the test's point (a non-brain subagent passes the brain check) stays, and the model-less case lives in `tests/guard-model.test.js`.

Replace, in `tests/guard.test.js` line 721:

```js
  assert.equal(run(root, dispatch(root, 'general-purpose')), '');
```

with, in `tests/guard.test.js` line 721:

```js
  assert.equal(run(root, Object.assign(dispatch(root, 'general-purpose'), { tool_input: { subagent_type: 'general-purpose', model: 'sonnet', description: 'stage agent', prompt: 'design' } })), '');
```

7. Run both and watch them pass:

```
node --test tests/guard-model.test.js tests/guard.test.js
```

Expected: `tests/guard-model.test.js` 6 tests, 6 pass; `tests/guard.test.js` all pass, including 'any other subagent is let through on a stage nobody controls'.

8. Commit, staging the new test file so `tests/source.test.js` sees it:

```
git add hooks/guard.js tests/guard-model.test.js tests/guard.test.js
git commit -m "feat(guard): deny a model-less general-purpose dispatch during a task"
```

## Coverage

| promise | task |
|---|---|
| `hooks/guard.js` 的 Agent 分支在以下三個條件同時成立時拒絕派工： | Task 1 |
| 拒絕訊息：`fankeel: 帶 model 重派 — 批次與讀檔用 sonnet，要下判斷的用 opus（dispatch.floor <值>）`。 | Task 1 |
| 用拒絕，不用改寫：auto 模式會拒絕被 hook 改寫過的輸入（`hooks/title.js:22`），改寫在 auto 模式不會生效。 | Task 1 |
| 以下兩種不擋： | Task 1 |
| 範圍只限 fankeel 任務進行中，這是使用者 2026-11-19 在 design 選的。 | Task 1 |
| `tests/guard-model.test.js`：任務中 general-purpose 沒帶 model 被拒；帶了就放行；沒有任務時放行；`fork` 放行。 | Task 1 |
