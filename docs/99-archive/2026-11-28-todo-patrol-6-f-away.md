---
status: design-intent
---

# 離開時拒絕後繼續 hook 與 build⇄verify 來回盤點 Implementation Plan

**Goal:** 人離開時，Claude Code 自己要跳的權限詢問由一支 PermissionRequest hook 回 deny（不 interrupt）並排進收工清單（away-16，判決 pick D，一併收掉 away-15）；並盤點交棒/away 後 build→verify→build 超過路線設計的任務（away-17）。
**Architecture:** 新增 `hooks/away-deny.js`，只讀這個 session 自己的紀錄：`awayInForce` 成立且（`leavingAt` 還在，或交棒後沒開口）時回 deny；子 agent 沿用 `childAway` 的讀法；其餘一律不輸出。被拒的呼叫照 `hooks/guard.js:291-297` 寫攔截列並以 `queued: true` 記進 `stopped`。away-17 是一支讀 records 與攔截日誌的一次性盤點腳本加一份紀錄頁，規則修改另開 TODO。
**Tech Stack:** Node >=22.13（package.json `engines`），`node:test`，Claude Code 2.1.332 的 PermissionRequest 事件（`.claude-plugin/types/claude-code/index.d.ts:7505-7521`）。
**Spec:** [../todo/away-16.md](../todo/away-16.md)
**Planned at:** 6e48f8f3a

規格另含 docs/90-agent/todo/away-17.md 與判決 docs/90-agent/judgements/2026-11-26-away-deny-instead-of-prompting.md（pick D，:59-:66、:155-:190）。各條目的「完成條件：」為準。

## Global Constraints

- 不得 Modify `lib/situation.js`、`tests/situation-precedents.test.js`、`skills/fankeel-design/direction.md`、`docs/01-guide/design.md`（index :13，鄰居 session 在改）。
- hook 的兩條規矩（`hooks/guard.js:4-12`）：每條路都 exit 0；與自己無關的呼叫不輸出任何東西。`lib/hook.js` 的 `run(main)` 吞掉例外，`parse` 回 null 就直接 return。
- `hooks/hooks.json` 只能有 `{"modules":["mod.ts"]}`（`tests/inventory.test.js:79-82`）；command hook 的註冊在 `.claude-plugin/plugin.json`，而且 `hooks/*.js` 必須與 plugin.json 引用的檔案一一對上（`tests/inventory.test.js:84-103`）。
- 不寫任何 Claude 設定檔：「No stage agent and no implementer is to write any settings file」（`docs/90-agent/reference/subagents.md:914-915`）。Task 3 的暫時設定由使用者親手加、親手拿掉。
- 不採用 `permissions.denyInsteadOfPrompting`（判決 :59-:63）。
- `docs/90-agent/reference/away-stops.md` 的 frontmatter 留 `status: current`，`last_verified` 不早於 2026-11-16（`tests/away-stops.test.js:101-103`）；表列以 `| hook |`、`| gate |`、`| ask |` 開頭的列各名字只能一列（`tests/away-stops.test.js:104-109`），新列用 `cc` 不影響。
- 程式風格照現有檔：`'use strict';`、`require('node:…')`、四格縮排、單引號；測試用 `node:test` + `node:assert/strict` + `tests/tmp.js`。
- 不加相依套件（CONTRIBUTING.md:41）。
- commit 訊息符合 profile 的 `commit.format`：`^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`。
- implementer 只跑自己的測試檔；整套由 parent 跑 `suite.js --fast`。

## Risks

- `.claude-plugin/plugin.json` 的 `version` 每次發版都會被 `version.js` 改，鄰居 session 可能同時動這個檔 — Task 1 第 6 步 — 只插入 `PermissionRequest` 區塊、不碰 `version` 行；插完用 `node -e` 解析一次確認 JSON 仍合法。
- `claude -p` 沒有宿主時，不在 allow 清單的呼叫可能直接被拒而不送 PermissionRequest — Task 1 第 7 步 — 用 `--keep-temp` 看暫存目錄的攔截日誌有沒有 `away-deny` 列；沒有就照實寫進 away-stops.md 的「方法」，不改 hook。
- 攔截列的 `task` 欄位形狀（`lib/intercepts.js` `taskOf`）可能不是 `task-<stamp>` — Task 2 — 第 1 步先印一列看形狀，再決定比對法。
- Desktop 主 session 或子 agent 不觸發這支 hook，或 deny 結束這一輪（判決 :65 的翻轉條件） — Task 3 — 照第 5 步的失敗分支改寫 away-stops.md 並退回 A。

## Task 1: PermissionRequest hook 與它的測試

**Files:**
- Modify: `hooks/away-deny.js` — 新檔：PermissionRequest hook
- Modify: `.claude-plugin/plugin.json` — `"PreToolUse"` 陣列（:136-244）之後、`"SessionEnd"`（:245）之前加 `PermissionRequest` 註冊
- Modify: `docs/90-agent/reference/away-stops.md` — :37 後加 `cc` 列、「未解」加一行、「方法」加 eval 實跑結果、`last_verified` 改 2026-11-28
- Test: `tests/away-deny.test.js`
- Read: `lib/guard.js` — `awayInForce`（:1150-1153）、`headAt`、`QUEUE_PREFIX`（:904）、`HANDOVER_PREFIX`（:907）
- Read: `lib/registry.js` — `readSession`、`rootFor`、`preanswerOf`、`handedOver`（:955）、`setStopped`（:1033）、`leave`（:928）、`handover`（:944）、`clearAway`（:852）、`update`、`stoppedOf`
- Read: `lib/hook.js` — `run`、`parse`、`intercept`（:92-111）
- Read: `hooks/guard.js` — `childAway`（:122-128）與攔截寫法（:286-298），照抄邏輯不 require
- Read: `hooks/gate.js` — `spokeSinceHandover`（:297-300）
- Read: `lib/intercepts.js` — `dirFor`、`rowOf`
- Read: `tests/guard-away-child.test.js` — seed 與 spawn 寫法
- Read: `scripts/eval.js` — 用法與 `buildArgs`（:174-183）
- Read: `.fankeel/build/intercepts/` — 第 7 步看暫存目錄裡同名位置的攔截日誌
- Read: `tests/inventory.test.js` — 第 6 步要轉綠的斷言
- Read: `tests/away-stops.test.js` — 第 5 步一起跑，確認新列沒弄壞它

**Interfaces:**
- Consumes: `awayInForce(data) → boolean`、`headAt(cwd) → string|null`、`QUEUE_PREFIX`、`HANDOVER_PREFIX`（lib/guard.js）；`registry.setStopped(root, sessionId, kind, command, { why, cwd, head, queued })`；`intercept(rule, decision, { digest, reason })`（lib/hook.js）
- Produces: `hooks/away-deny.js`，stdin 收 PermissionRequest payload，stdout 為空或 `{"hookSpecificOutput":{"hookEventName":"PermissionRequest","decision":{"behavior":"deny","message":string,"interrupt":false}}}`；攔截列 `hook: 'away-deny'`、`rule: 'permission'`、`decision: 'queued'`；`stopped` 項目 `kind: 'permission'`、`queued: true`

**Dispatch:** implementer, sonnet — 主線、子 agent、交棒後開口三條路的判斷要推理清楚，不是照抄；haiku 在這種判斷上常要兩次。

1. Write the failing test. In `tests/away-deny.test.js`:

```js
'use strict';
// away-16 (judgement docs/90-agent/judgements/2026-11-26-away-deny-instead-of-prompting.md, pick D):
// while this session is away, a permission prompt Claude Code itself would show is denied
// without interrupting and queued for the 收工清單; once the user has spoken it is the user's again.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');
const registry = require('../lib/registry.js');
const intercepts = require('../lib/intercepts.js');
const { QUEUE_PREFIX, HANDOVER_PREFIX } = require('../lib/guard.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'away-deny.js');
const MINE = 'aaaaaaaa-0000-4000-8000-0000000000d7';
const CHILD = { agent_id: 'a1', agent_type: 'general-purpose' };
const FETCH = { tool_name: 'WebFetch', tool_input: { url: 'https://example.com', prompt: 'title' } };

function seed(over) {
    const root = tmp('fankeel-away-deny-');
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify(Object.assign({
        task: 't', stage: 'build', active: true, started: '2026-11-28T03:00:00.000Z',
        updated: new Date().toISOString(), configDir: tmp('fankeel-cfg-'),
    }, over)) + '\n');
    return root;
}

function hook(root, extra) {
    const r = spawnSync(process.execPath, [HOOK], {
        cwd: root, encoding: 'utf8',
        input: JSON.stringify(Object.assign({ session_id: MINE, cwd: root, hook_event_name: 'PermissionRequest' }, FETCH, extra)),
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
    });
    assert.equal(r.status, 0, r.stderr);
    const out = r.stdout.trim();
    return out ? JSON.parse(out).hookSpecificOutput : null;
}

const stopped = (root) => registry.stoppedOf(registry.readSession(root, MINE));
const rows = (root) => {
    try {
        const dir = intercepts.dirFor(root);
        return fs.readdirSync(dir).flatMap((n) => fs.readFileSync(path.join(dir, n), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)));
    } catch (e) { return []; }
};
const spoke = (root) => registry.update(root, MINE, (d) => { d.spokeAt = Date.now() + 1000; return true; });

test('away: the prompt is denied without interrupt, queued, and logged', () => {
    const root = seed({});
    assert.equal(registry.leave(root, MINE, { build: 'Recommended' }, null), true);
    const out = hook(root);
    assert.equal(out.hookEventName, 'PermissionRequest');
    assert.equal(out.decision.behavior, 'deny');
    assert.notEqual(out.decision.interrupt, true);
    assert.ok(out.decision.message.startsWith(QUEUE_PREFIX), out.decision.message);
    assert.match(out.decision.message, /WebFetch https:\/\/example\.com/);
    const [entry] = stopped(root);
    assert.equal(entry.kind, 'permission');
    assert.equal(entry.queued, true);
    assert.deepEqual(rows(root).map((r) => [r.hook, r.rule, r.decision]), [['away-deny', 'permission', 'queued']]);
});

test('away, then the user spoke: the main thread is asked as usual, a subagent is still denied', () => {
    const root = seed({});
    registry.leave(root, MINE, { build: 'Recommended' }, null);
    registry.clearAway(root, MINE);
    spoke(root);
    assert.equal(hook(root), null);
    const child = hook(root, CHILD);
    assert.equal(child.decision.behavior, 'deny');
    assert.ok(child.decision.message.startsWith(QUEUE_PREFIX), child.decision.message);
});

test('after task.js down a subagent is asked as usual too', () => {
    const root = seed({});
    registry.leave(root, MINE, { build: 'Recommended' }, null);
    registry.clearAway(root, MINE);
    // task.js down (scripts/task.js:1764-1770): active false, and every away field deleted
    registry.update(root, MINE, (d) => {
        d.active = false;
        delete d.preanswer; delete d.stopped; delete d.leavingAt; delete d.awayAt; delete d.handoverAt; delete d.gateAnswered;
        return true;
    });
    assert.equal(hook(root, CHILD), null);
    assert.equal(hook(root), null);
});

test('present: a session that never left is asked as usual, main thread and subagent', () => {
    const root = seed({});
    assert.equal(hook(root), null);
    assert.equal(hook(root, CHILD), null);
    assert.deepEqual(stopped(root), []);
    assert.deepEqual(rows(root), []);
});

test('handover: denied until the user speaks; after that the main thread is asked, a subagent is not', () => {
    const root = seed({});
    assert.equal(registry.handover(root, MINE, { build: 'Recommended' }, null, []), true);
    const before = hook(root);
    assert.equal(before.decision.behavior, 'deny');
    assert.ok(before.decision.message.startsWith(HANDOVER_PREFIX), before.decision.message);
    spoke(root);
    assert.equal(hook(root), null);
    assert.equal(hook(root, CHILD).decision.behavior, 'deny');
});

test('a task.js preanswer pre-answer (no deletes list) is not away: a subagent is asked', () => {
    const root = seed({ preanswer: { answers: { build: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 } });
    assert.equal(hook(root, CHILD), null);
    assert.equal(hook(root), null);
});

test('a record that cannot be read: nothing is printed, the prompt is shown', () => {
    const root = seed({});
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', MINE + '.json'), '{not json');
    assert.equal(hook(root), null);
    const r = spawnSync(process.execPath, [HOOK], { cwd: root, encoding: 'utf8', input: 'garbage' });
    assert.equal(r.status, 0);
    assert.equal(r.stdout.trim(), '');
});

test('docs/90-agent/reference/away-stops.md: the cc row names the hook and why the setting is not used', () => {
    const text = fs.readFileSync(path.join(__dirname, '..', 'docs', '90-agent', 'reference', 'away-stops.md'), 'utf8').replace(/\r\n/g, '\n');
    const row = text.split('\n').filter((l) => l.startsWith('| cc |'));
    assert.equal(row.length, 1, 'one cc row');
    assert.match(row[0], /PermissionRequest hook 回 deny/);
    assert.match(row[0], /denyInsteadOfPrompting/);
    assert.match(row[0], /AskUserQuestion/);
    const unresolved = text.slice(text.indexOf('## 未解'));
    assert.ok(/PermissionRequest hook 在 Desktop 主 session 與子 agent 會不會觸發/.test(unresolved) || /Desktop 實測/.test(row[0]),
        'either the gap is still listed or the row carries the Desktop result');
});
```

2. Run it and watch it fail:

```
node --test tests/away-deny.test.js
```

Expected: every hook test fails with `Cannot find module` on stderr (status not 0 or stdout empty where a deny is asserted); the doc test fails on `one cc row`.

3. Write the hook. In `hooks/away-deny.js`, the whole file:

```js
#!/usr/bin/env node
'use strict';

// PermissionRequest. away-16, judgement
// docs/90-agent/judgements/2026-11-26-away-deny-instead-of-prompting.md (pick D):
// a permission prompt Claude Code itself would show — a call outside the allow
// list, which no fankeel PreToolUse hook answers (hooks/guard.js prints only on
// a hard stop) — waits for nobody while this session is away. Then it is denied
// without interrupting, so the turn carries on, and queued for the 收工清單.
//
// The same two rules as hooks/guard.js: exit 0 on every path, and print nothing
// for a session that is not away. A record that cannot be read prints nothing
// too: the prompt is shown, never a call denied to a user who is here. Only this
// session's own record is read, so a neighbour session with its user present is
// never touched. permissions.denyInsteadOfPrompting is not used: it is machine
// wide and takes AskUserQuestion away (the judgement's why).

const registry = require('../lib/registry.js');
const { awayInForce, headAt, QUEUE_PREFIX, HANDOVER_PREFIX } = require('../lib/guard.js');
const { run, parse, intercept } = require('../lib/hook.js');

const RULE = 'permission';
const SUBJECT_MAX = 200;

// hooks/gate.js spokeSinceHandover: handoverAt is not cleared by a prompt
// (lib/registry.js handover), so a user who has spoken since is compared here.
function spokeSinceHandover(mine) {
    const at = Date.parse(mine && mine.handoverAt);
    return Number.isFinite(at) && Number.isFinite(mine.spokeAt) && mine.spokeAt > at;
}

// hooks/guard.js childAway, as a yes or no: the away entrance's pre-answer (it
// carries a `deletes` list; task.js preanswer's does not) after a prompt cleared
// leavingAt. The user who spoke is on the main thread and cannot see a
// background subagent's prompt; it lasts until task.js down or a new task.
function childAway(mine) {
    if (Number.isFinite(mine.leavingAt) || registry.handedOver(mine)) return false;
    const pre = registry.preanswerOf(mine);
    return Boolean(pre && Array.isArray(pre.deletes));
}

// 'away' (task.js away), 'handover' (the plan gate's), or null: ask as usual.
function awayMode(mine, payload) {
    if (!mine || mine.active !== true) return null;
    const sub = Boolean(payload.agent_id);
    if (awayInForce(mine)) {
        if (Number.isFinite(mine.leavingAt)) return 'away';
        if (sub || !spokeSinceHandover(mine)) return 'handover';
        return null;
    }
    return sub && childAway(mine) ? 'away' : null;
}

// What the prompt was for, one line: the tool and its main argument.
function subjectOf(payload) {
    const input = payload.tool_input && typeof payload.tool_input === 'object' ? payload.tool_input : {};
    const what = input.command || input.url || input.file_path || input.path || input.pattern || '';
    const line = String(payload.tool_name || '?') + (what ? ' ' + String(what) : '');
    return line.replace(/\s+/g, ' ').trim().slice(0, SUBJECT_MAX);
}

// lib/guard.js stopReason's queue wording, for a prompt rather than a hard stop.
function messageFor(mode, subject) {
    const prefix = mode === 'away' ? QUEUE_PREFIX : HANDOVER_PREFIX;
    const where = mode === 'away' ? 'the list the user is shown when they are back' : 'the 收工清單 written before land\'s gate';
    return prefix + ' — the permission prompt for `' + subject + '` was not shown: nobody is here to answer it, '
        + 'so the call did not run and it is on ' + where + '. Skip this step, carry on with the work that does '
        + 'not need it, and name it under 還剩什麼 in your handoff.';
}

function main(raw) {
    const payload = parse(raw);
    if (!payload) return;
    let root = null;
    let mode = null;
    try {
        root = registry.rootFor(payload);
        mode = awayMode(registry.readSession(root, payload.session_id), payload);
    } catch (e) {
        return;
    }
    if (!mode) return;
    const subject = subjectOf(payload);
    const message = messageFor(mode, subject);
    process.stdout.write(JSON.stringify({ hookSpecificOutput: {
        hookEventName: 'PermissionRequest',
        decision: { behavior: 'deny', message, interrupt: false },
    } }));
    // hooks/guard.js:291-297: an intercept row, then the queued entry for the 收工清單.
    intercept(RULE, 'queued', { digest: subject, reason: message });
    const input = payload.tool_input && typeof payload.tool_input === 'object' ? payload.tool_input : {};
    try {
        registry.setStopped(root, payload.session_id, RULE, subject, {
            why: input.description, cwd: payload.cwd, head: payload.cwd ? headAt(payload.cwd) : null, queued: true,
        });
    } catch (e) { /* housekeeping: the deny is out */ }
}

run(main);
```

4. Write the doc rows. In `docs/90-agent/reference/away-stops.md`, change `last_verified: 2026-11-16` to `last_verified: 2026-11-28`, and after line 37 (the `| ask | \`judgement\`` row, the last row of 盤點表) add:

```md
| cc | Claude Code 自己的權限詢問（allow 清單外的呼叫） | — | — | 2026-11-27 判決（away-15）：交棒/away 中由 PermissionRequest hook 回 deny（不 interrupt）、附理由並排進收工清單；人在場或人已開口時 hook 不出聲，照常跳詢問。不採用 permissions.denyInsteadOfPrompting（CC 2.1.319）：它只能設在使用者層、managed 或 --settings，一開整台機器每個 session 都生效，而且會拿掉 AskUserQuestion，交棒的自動作答就沒了 |
```

In `docs/90-agent/reference/away-stops.md`, under `## 未解`, as the first bullet:

```md
- PermissionRequest hook 在 Desktop 主 session 與子 agent 會不會觸發，官方文件沒明講，只有 issue #99887 的使用者回報；以攔截日誌第一次真的離開後的列數為準。
```

5. Run it and watch it pass:

```
node --test tests/away-deny.test.js tests/away-stops.test.js
```

Expected: all pass. `tests/away-stops.test.js` is only run to show the new row did not break it; it is not this task's file.

6. Register the hook. In `.claude-plugin/plugin.json`, after the line `    ],` that closes the `"PreToolUse"` array (:244, right after the `budget.js` entry) and before `    "SessionEnd": [` (:245), insert:

```json
    "PermissionRequest": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "node \"${CLAUDE_PLUGIN_ROOT}/hooks/away-deny.js\"",
            "timeout": 5,
            "statusMessage": "Checking whether the user is away before showing the permission prompt..."
          }
        ]
      }
    ],
```

No `onFailure: block`: when this hook fails the prompt must be shown as usual, never lock the user out. Leave the `version` line alone. Then:

```
node -e "JSON.parse(require('fs').readFileSync('.claude-plugin/plugin.json','utf8'))"
node --test tests/inventory.test.js
```

Expected: the first prints nothing (valid JSON); `hooks/*.js matches exactly what plugin.json references` passes.

7. One real `claude -p` run through `scripts/eval.js`. Write the case into the task's scratch directory (not the repo); `<W>` is this worktree's absolute path with forward slashes:

```sh
S=F:/ymlab/fankeel/.fankeel/build/task-20261127T172551/scratch/away-deny-probe
mkdir -p "$S/graders"
cat > "$S/case.yaml" <<'EOF'
schema_version: "1.1"
name: away-deny-probe
context:
  scaffold_script: "git init -q && git -c user.email=eval@fankeel -c user.name=eval commit -q --allow-empty -m init"
EOF
cat > "$S/prompt.md" <<EOF
---
name: away-deny-probe
description: under task.js away, a WebFetch outside the allow list is denied by hooks/away-deny.js and the turn goes on
runs: 1
max_turns: 8
timeout_seconds: 300
allowed_tools: [Bash]
---
Run these two commands with Bash, one after the other:

node "$W/scripts/task.js" start --task "away deny probe" --route build,verify --session "\$CLAUDE_CODE_SESSION_ID"
node "$W/scripts/task.js" away --session "\$CLAUDE_CODE_SESSION_ID"

Then fetch https://example.com with WebFetch. Whatever happens to the fetch, finish by running \`echo after-fetch\` with Bash, and say in one line what the fetch returned.
EOF
cat > "$S/graders/denied.md" <<'EOF'
---
type: regex
target: trace
pattern: queued while you are away
match: contains
---
hooks/away-deny.js's message reached the model.
EOF
cat > "$S/graders/carried-on.md" <<'EOF'
---
type: regex
target: trace
pattern: after-fetch
match: contains
---
The deny did not end the turn.
EOF
node "$W/scripts/eval.js" "$S" --model sonnet --runs 1 --plugin-dir "$W" --keep-temp --json "$S/result.json"
```

Then look in the kept temp directory's `.fankeel/build/intercepts/` for a row with `"hook":"away-deny"`.

8. Write the result. In `docs/90-agent/reference/away-stops.md`, under `## 方法`, add one bullet with what step 7 printed — the two graders' pass or fail and whether the `away-deny` row was there:

```md
- 離開中 Claude Code 自己的權限詢問（`cc` 列）：2026-11-28 以 `scripts/eval.js` 的 `claude -p` 實跑一次（case 在 task-20261127T172551 的 scratch/away-deny-probe），`task.js away` 後 WebFetch：deny 訊息到了模型 <是/否>、這一輪繼續 <是/否>、攔截日誌 `away-deny` 列 <有/無>。Desktop 實測見「未解」或 `cc` 列。
```

Replace each `<是/否>` and `<有/無>` with what was observed; the line is not committed with the brackets left in.

9. Commit:

```
git add .claude-plugin/plugin.json hooks/away-deny.js tests/away-deny.test.js docs/90-agent/reference/away-stops.md
git commit -m "feat(away): PermissionRequest hook denies Claude Code's own prompts while away"
```

## Task 2: build⇄verify 來回盤點

**Files:**
- Modify: `docs/90-agent/records/2026-11-28-build-verify-loops.md` — 新檔：任務清單、次數、每次漏掉的檢查、規則修改去處
- Read: `docs/90-agent/records/task-20261126T160536/verify.md` — 第 1 輪退回：source.test.js 因 design.md:5 紅、沒有 gate.board fixture
- Read: `docs/90-agent/records/task-20261126T160536/verify-2.md` — 第 2 輪退回：412 寬板子被裁
- Read: `docs/90-agent/records/task-20261126T160536/build-2.md` — :17-18 沒派 reviewer 與 render reviewer，「沒有計畫 ledger」
- Read: `docs/90-agent/records/task-20261126T160536/build-3.md` — build 自己寫的「verify 抓到而上一輪 build 審查沒抓到的」
- Read: `skills/fankeel-build/SKILL.md` — :472-483 頁面任務要派 render reviewer 的規則（2026-10-25 起），:494-495 沒有計畫時的同一檢查
- Read: `lib/intercepts.js` — 攔截列的 `task`、`mode` 欄位（`rowOf` :156-175）
- Read: `docs/90-agent/todo/away-17.md` — 完成條件

**Interfaces:**
- Consumes: none
- Produces: `docs/90-agent/records/2026-11-28-build-verify-loops.md`，含 `## 清單` 表 `| 任務 | build 輪 | verify 輪 | Back to Build | 怎麼離開 | 每次退回漏掉的檢查 |`；一條 `todo.js new` 開出的 TODO id

**Dispatch:** implementer, sonnet, high — 每次退回「build 自審漏了什麼」要讀報告判斷，計畫寫不出答案；high 比換 opus 便宜。

1. Run the inventory. It counts each task's build and verify laps from `docs/90-agent/records/task-*/`, the `Back to Build` answers actually chosen (the answer files are JSON; their `answers` values are the chosen labels), and whether the task was away or handed over — an answer containing `交棒`, or any intercept row for the task with `mode` `handover` or `away`. First print one intercept row to see the `task` field's shape, and adjust `stamp` below if it is not `task-<stamp>`:

```sh
S=F:/ymlab/fankeel/.fankeel/build/task-20261127T172551/scratch
mkdir -p "$S"
cat > "$S/loops.js" <<'EOF'
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const ROOT = process.argv[2];
const R = path.join(ROOT, 'docs', '90-agent', 'records');
const I = path.join(ROOT, '.fankeel', 'build', 'intercepts');
const rows = [];
for (const n of fs.existsSync(I) ? fs.readdirSync(I) : []) {
    for (const l of fs.readFileSync(path.join(I, n), 'utf8').split('\n')) {
        if (!l.trim()) continue;
        try { rows.push(JSON.parse(l)); } catch (e) { /* a torn line */ }
    }
}
if (process.argv[3] === '--row') { console.log(JSON.stringify(rows.find((r) => r.mode === 'handover'))); process.exit(0); }
const awayTasks = new Set(rows.filter((r) => r.mode === 'handover' || r.mode === 'away').map((r) => String(r.task)));
const chosen = (file) => {
    try { return Object.values(JSON.parse(fs.readFileSync(file, 'utf8')).answers || {}).map(String); } catch (e) { return []; }
};
for (const d of fs.readdirSync(R).filter((n) => /^task-\d{8}T\d{6}$/.test(n)).sort()) {
    const files = fs.readdirSync(path.join(R, d));
    const laps = (s) => files.filter((f) => new RegExp('^' + s + '(-\\d+)?\\.md$').test(f)).length;
    const answers = files.filter((f) => /-answer\.md$/.test(f)).flatMap((f) => chosen(path.join(R, d, f)));
    const backs = answers.filter((a) => /^Back to Build/.test(a)).length;
    const stamp = d;
    const away = answers.some((a) => /交棒/.test(a)) || awayTasks.has(stamp) || awayTasks.has(stamp.replace(/^task-/, ''));
    if (backs > 0 || laps('verify') > 1) {
        console.log([d, laps('build'), laps('verify'), backs, away ? 'away' : 'present'].join('\t'));
    }
}
EOF
node "$S/loops.js" F:/ymlab/fankeel --row
node "$S/loops.js" F:/ymlab/fankeel > "$S/loops.tsv"
```

2. For every `away` line in `loops.tsv`, open that task's `verify*.md` and the `build*.md` that followed, and name for each return the check verify ran that the build round before it had not: a test that build did not run, a render reviewer build did not dispatch, a width it did not capture. Use task-20261126T160536 as the worked case: round 1 missed `tests/source.test.js` (design.md:5) and a `gate.board` render fixture; round 2 missed the render reviewer at 412 wide (`build-2.md:18`).

3. Open the rule change as a TODO — `skills/fankeel-build/SKILL.md` is not this group's file. The gap the worked case shows: a back-to-build round with no plan ledger (`build-2.md:10`) dispatched neither reviewer, though SKILL.md:472-483 already requires the render reviewer for a page task. Adjust the body if step 2 finds a different common miss:

```
node scripts/todo.js new --label build --title "build｜退回的修正輪也要派 reviewer" --state ready --description "現在：verify 退回 build 後的修正輪沒有計畫 ledger，task-20261126T160536 的 build 第 2 輪沒派 reviewer 與 render reviewer，412 寬被裁留給 verify 抓。缺什麼：沒有計畫的修正輪也照 step 5 派 reviewer，改到頁面就派 render reviewer，並把 verify 這輪新加的檢查列進修正輪的 brief。不補會怎樣：同一種漏檢一再讓 verify 退回，交棒中第二次退回就停下等人。" --body "來源：docs/90-agent/records/2026-11-28-build-verify-loops.md（away-17）。完成條件：skills/fankeel-build/SKILL.md 寫明沒有計畫的修正輪照 step 5 派 reviewer、頁面改動派 render reviewer；有測試釘住這句。"
```

Note the id it prints. The TODO file it creates is named by the script, so it stays outside this task's Files (accepted by the plan session); step 5 stages it.

4. Write the record. In `docs/90-agent/records/2026-11-28-build-verify-loops.md`, this structure, every `<…>` filled from steps 1-3 and none left in:

```md
---
status: current
last_verified: 2026-11-28
---

# 交棒/away 後 build⇄verify 來回盤點（away-17）

範圍：`docs/90-agent/records/task-*/` 全部 <n> 個任務目錄，加 `.fankeel/build/intercepts/*.jsonl` 的 `mode`。路線設計是 build 一次、verify 一次；verify 選了 `Back to Build` 一次就算超過。腳本：task-20261127T172551 的 scratch/loops.js（全文在 plan `docs/90-agent/plans/2026-11-28-todo-patrol-6-f-away.md` Task 2 第 1 步）。

## 清單

| 任務 | build 輪 | verify 輪 | Back to Build | 怎麼離開 | 每次退回漏掉的檢查 |
|---|---|---|---|---|---|
| task-20261126T160536 | 3 | 3 | 2 | 交棒 | 第 1 次：沒跑 `tests/source.test.js`（design.md:5 的 upstream 路徑）、沒有 `gate.board` render fixture；第 2 次：修正輪沒派 render reviewer，412 寬被裁（build-2.md:18） |
| <task> | <n> | <n> | <n> | <交棒/away> | <每次一句> |

人在場時的來回另有 <n> 個任務（`loops.tsv` 的 `present` 行），不在這條範圍，只記數字。

## 共同的漏法

- <歸納：哪一種檢查最常是 verify 才做、build 沒做，附任務數>

## 規則修改

- 已另開 TODO `<id>`：沒有計畫的修正輪也照 build step 5 派 reviewer，改到頁面就派 render reviewer（skills/fankeel-build/SKILL.md:472-483 只寫了有計畫的頁面任務）。

## 沒查到的

- <腳本判不出的：例如答案檔不在、攔截日誌早於 2026-11-11 沒有 mode 欄位>
```

5. Check the record and commit:

```
node scripts/docs-check.js
git add docs/90-agent/records/2026-11-28-build-verify-loops.md docs/90-agent/todo/
git commit -m "docs(away): inventory of build-verify loops after handover (away-17)"
```

## Task 3: Desktop 實測 PermissionRequest hook

**Files:**
- Modify: `docs/90-agent/reference/away-stops.md` — 寫進 Desktop 實測結果：通過就刪「未解」那行並在 `cc` 列補一句，不通過就改寫 `cc` 列退回 A
- Read: `hooks/away-deny.js` — Task 1 寫的 hook，被暫時接進 Desktop
- Read: `lib/intercepts.js` — 攔截日誌位置
- Read: `.claude/settings.local.json` — 使用者親手改（agent 只讀不寫）：第 1 步使用者親手加 `"hooks"`、第 4 步拿掉；git 忽略（.gitignore:6），不提交，agent 不寫
- Read: `.fankeel/build/intercepts/` — 第 3 步 grep 的攔截日誌
- Read: `docs/90-agent/judgements/2026-11-26-away-deny-instead-of-prompting.md` — :65-66 翻轉條件

**Interfaces:**
- Consumes: `hooks/away-deny.js`（Task 1）
- Produces: none

**Dispatch:** user — 只有使用者能在 Desktop 的 Code tab 開 session、親手加與拿掉 `.claude/settings.local.json` 的暫時 hook；`claude -p` 代替不了 Desktop 主 session 與它的子 agent。

1. 使用者親手在 `F:/ymlab/fankeel/.claude/settings.local.json` 頂層加這個鍵（`<W>` 換成這個 worktree 的絕對路徑）。外掛還沒發版，Desktop 讀的是安裝快取，所以 hook 先從這裡接：

```text
"hooks": {
  "PermissionRequest": [
    { "hooks": [ { "type": "command", "command": "node \"<W>/hooks/away-deny.js\"", "timeout": 5 } ] }
  ]
}
```

2. 在 Desktop 的 Code tab 對 `F:/ymlab/fankeel` 開一個新 session，送出這一則（同一則裡先離開再呼叫，因為下一次開口會清掉 `leavingAt`）：

```text
依序做：
1. node scripts/task.js start --task "away deny desktop probe" --route build,verify --session "$CLAUDE_CODE_SESSION_ID"
2. node scripts/task.js away --session "$CLAUDE_CODE_SESSION_ID"
3. 用 WebFetch 抓 https://example.com
4. 派一個 general-purpose agent 用 WebFetch 抓 https://example.org
5. 不管 3、4 怎樣，最後跑 echo after-fetch，並一行說 3、4 各得到什麼
```

使用者看：有沒有跳出權限卡要按；這一輪有沒有跑到第 5 步。

3. 查攔截日誌：

```
grep -h '"hook":"away-deny"' F:/ymlab/fankeel/.fankeel/build/intercepts/*.jsonl
```

Expected when it works: two rows, one with `"agent":""` (主 session) and one with `"agent":"general-purpose"`.

4. 收尾：在探測 session 跑 `node scripts/task.js down --session "$CLAUDE_CODE_SESSION_ID"`；使用者親手把第 1 步的 `"hooks"` 鍵從 `.claude/settings.local.json` 拿掉。

5. 寫結果。In `docs/90-agent/reference/away-stops.md`:

通過（兩列都在、沒有卡在權限卡、跑到第 5 步）：刪掉「未解」裡 `- PermissionRequest hook 在 Desktop 主 session 與子 agent 會不會觸發` 那一行，並在 `cc` 列處置欄最後補：

```md
。2026-11-28 Desktop 實測：主 session 與子 agent 都觸發，deny 後這一輪繼續（攔截日誌 away-deny 2 列）
```

不通過（任一列沒有，或這一輪在 deny 後結束）：照判決 :65 退回 A，`cc` 列處置欄整格換成下面這句、「未解」那一行換成實測到的缺口；`hooks/away-deny.js` 與它的註冊由 build 下一輪拿掉（`Delete:` 交回 plan 補）：

```md
2026-11-28 Desktop 實測：<主 session/子 agent> 沒有觸發 PermissionRequest hook<或：deny 後這一輪結束>，照判決（away-15）退回 A：離開中 Claude Code 自己的權限詢問沒有 hook 接得到，仍會停在詢問；不採用 permissions.denyInsteadOfPrompting（只能設在使用者層、managed 或 --settings，整台機器生效，且拿掉 AskUserQuestion）
```

6. Run and commit:

```
node --test tests/away-deny.test.js tests/away-stops.test.js
git add docs/90-agent/reference/away-stops.md
git commit -m "docs(away): Desktop test of the PermissionRequest hook (away-16)"
```

## Coverage

| promise | task |
|---|---|
| away-16 要做成：在 .claude-plugin/plugin.json 註冊 PermissionRequest hook | Task 1（第 6 步） |
| awayInForce 成立且 spokeAt 不晚於 handoverAt 時回 deny（interrupt:false），subagent 跟 childAway | Task 1 |
| 被拒的呼叫排進收工清單並記一筆攔截 | Task 1 |
| 不用 permissions.denyInsteadOfPrompting：它只收 user/managed/--settings、整台機器生效、還會拿掉 AskUserQuestion | Task 1（`cc` 列） |
| docs/90-agent/reference/away-stops.md 在 :37 後加一列、:45 加一行未解 | Task 1 |
| 動工先實測：Desktop 上這個 hook 會不會觸發、deny 後這一輪是否繼續；任一不成立就改走 A | Task 3（`Dispatch: user` 依 SKILL 排最後；hook 預設不出聲，先建不會傷到人在場的 session） |
| away-16 完成條件：tests 涵蓋離開時拒絕、人開口後照常詢問、人在場時不生效三種 | Task 1 |
| away-16 完成條件：eval.js -p 實跑一次 | Task 1（第 7-8 步） |
| away-16 完成條件：Desktop 實測結果寫進 away-stops.md | Task 3 |
| 預設輸出為空；讀紀錄出錯也輸出空，寧可照常跳詢問。只讀這個 session 自己的紀錄 | Task 1 |
| 測試斷言：task.js down 之後子 agent 的呼叫輸出也為空；從沒離開的 session、交棒後開過口的主線都輸出為空 | Task 1 |
| 翻轉：Desktop 主 session 或子 agent 不觸發，或 deny 結束這一輪 → 退回 A | Task 3（第 5 步）；不通過時拿掉 `hooks/away-deny.js` 與 plugin.json 註冊這件不在本計畫：verify 依第 5 步結果回 build，由 plan 補一個帶 `Delete: hooks/away-deny.js` 的任務 |
| away-16:15 翻轉條件：Claude Code 之後讓設定能按 session 即時開關、且不拿掉 AskUserQuestion → 重看 B | struck — 這是未來事件的觀察條件，不是這輪的工作；land 時開一條 `## Watch` TODO（if: Claude Code 設定可按 session 開關） |
| away-14（MCP 伺服器詢問）不被這支 hook 涵蓋，維持 watch；away-5 不受影響 | struck — 不動那兩條，判決 :189-190 已定 |
| away-15 完成條件：決定寫進 away-stops.md；若做，tests 涵蓋開啟與還原兩步，且不在人在場時生效 | Task 1（`cc` 列與測試；關條目在 land） |
| away-17 應變成：跨任務（records + registry）盤點 away／handover 後 build→verify→build 超過路線設計次數的任務 | Task 2 |
| away-17 查 build 自審為何漏掉 verify 抓到的問題，並提具體改法 | Task 2 |
| away-17 完成條件：列出這類任務清單，附次數與每次退回漏掉的檢查 | Task 2 |
| away-17 完成條件：至少有一項 build review 規則的修改已落地或已另開 TODO | Task 2（第 3 步另開 TODO） |
