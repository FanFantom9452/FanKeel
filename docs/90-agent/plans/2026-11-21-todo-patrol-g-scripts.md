---
status: design-intent
task: task-20261120T223132
---

# TODO 全表盤點 G scripts Implementation Plan

**Goal:** await.js 對平行組的報告檔名有端到端測試、說得出哪個子 agent 停在權限詢問多少分鐘；plan 的 index lint 列出 build 會被 hook 擋下卻沒寫對策的指令；最後由使用者在 Desktop 實按 Pane 與遠端 chip、指出新 station 外殼還難用的地方，並封存 l-bundle 計畫。
**Architecture:** build-20 的檔名在 725644779、37579264f 已改進 `lib/handoff.js`（`build-g<N>-<stem>.md`），這組只補 await 端到端測試與 `scripts/await.js:493` 過時的註解；away-13 先查清是哪一層發的詢問（答案：fankeel 自己的 `hooks/guard.js` `delete`/`launch` hard stop 的 `ask`，見 Risks），再讓 `lineFor` 從 `registry.stoppedOf` 與子 agent transcript 的最後一行對出懸著的那個；拒絕那一半是 J 組的 `hooks/guard.js`。build-21 在 `lib/planindex.js` 加一張 `BLOCKED` 表，`lintIndex` 逐組逐 task 讀命令 fence，要求 `**Blocked:**` 行。Task 3 是 `user`：實按、看到 toast 才寫 users.md 那一句、封存 l-bundle、關 pane-21。
**Tech Stack:** Node >=22.13（`package.json:8`）、CommonJS、`node:test` + `node:assert/strict`，不加依賴。
**Spec:** [survey.md](../records/task-20261120T223132/survey.md)
**Planned at:** 3dfa3bc99

## Global Constraints

- Node `>=22.13`（`package.json:8`）；不加新依賴、`hooks/` 下不加新檔（`CONTRIBUTING.md:41`）。
- `lib/`、`scripts/` 是 `'use strict'` 的 CommonJS，四格縮排、單引號；新測試放 `tests/<name>.test.js`，暫存目錄一律用 `tests/tmp.js`（`const tmp = require('./tmp.js')`）。
- implementer 只跑自己的測試檔：`node --test tests/<file>.test.js`，不跑整套。
- `scripts/await.js` 既有的輸出行被許多測試逐字比對（`tests/await-timeout.test.js`、`tests/await-stale-group.test.js:45,53` 等）：沒有懸著的詢問時，每一行必須和現在一字不差。
- `lib/planindex.js` 保持純函式：不 require `lib/guard.js`（它會拉進 `lib/handoff.js`、`lib/registry.js`），`BLOCKED` 表自己寫，註解指回 `lib/guard.js:584` 的 `HARD_STOPS`。
- `tests/plan-skill-caps.test.js` 對 `skills/fankeel-plan/SKILL.md` 的段落順序與字句有斷言：新段落放在 `## Steps are two to five minutes` 前，不動 `## Splitting a plan that will not fit` 與 `## The header` 之間的既有字句。
- commit 訊息用 `feat:` / `fix:` / `docs:` 前綴；版本號不在 task 裡加，land 時統一跑 version.js。
- 關 TODO：在 `F:/ymlab/fankeel` 下跑 `node F:/ymlab/fankeel-dist/scripts/todo.js done <id> --sha <sha>`（`--sha` 必填，見 todo.js usage）；CJK 直接寫進參數。
- `docs/02-architecture/users.md` 是 H 組 owns；這組只依 index `## 共用介面` 的遠端 chip 句那一列，在 H 寫完之後插入那一行，別的字不動。

## Risks

- away-13 的「離開時直接拒絕」那一半不在這組：`.fankeel/build/intercepts/2026-11-19.jsonl` 在 17:59:30Z、17:59:36Z、20:01:21Z 與 `2026-11-20.jsonl` 03:34:24Z 都是 `"hook":"guard","rule":"delete","decision":"ask"`，也就是 `hooks/guard.js:265-266` 判 `away` 為假（當時 `leavingAt`、`handoverAt` 都沒設）才送出 `ask`；要改的是 `hooks/guard.js`，歸 J 組（index 的 J away-guard，排在 G 之後） — Task 1 — 只做 await 點名那一半，away-13 不關，留給 J 關。
- `planOfPrompt` 的 `PLAN_FLAG` 可能只認某種路徑形狀 — Task 1 — 先跑 `node -e "console.log(require('./lib/handoff.js').markFiles)"` 不夠，改讀 `lib/handoff.js` 裡 `PLAN_FLAG` 的定義；`tests/group-report-name.test.js:75` 用 `'build group 1 --plan ' + 絕對路徑` 能過，測試照那個形狀寫。
- 兩份獨立審查檔（build-20 完成條件後半）要 H 組改 `agents/fankeel-brain.md:144` 的 `review-<n>.txt` — Task 1 — 關 build-20 前先 grep `review-<plan stem>-<n>.txt`；不在就不關，在 build 報告寫明。
- 新的 lint 會讓其他組已寫好的計畫冒出 finding（例如命令 fence 裡的 `rm`、`git checkout --`） — Task 2 — 那是規則在做事；`tests/planindex.test.js` 既有斷言用的計畫沒有命令 fence，先跑它確認仍綠。
- `parsePlan` 的 `task.lines` 含 fence 行（`lib/plantasks.js:124` 在判 fence 前 push）— Task 2 — 寫完先用測試裡的計畫字串確認讀得到 `sh` fence 內容。
- Pane 的 toast 在 Desktop 可能畫不出來（k-ready 計畫 Risks 第三條）— Task 3 — 沒看到 toast 就照實記「沒有 toast」：pane-30 不關、users.md 那一句不寫。
- l-bundle 計畫的 ledger 現在是 `done 2 of 3`（Task 3 就是 Pane 實按）；沒記 `complete 3` 就封存，封存區裡會是一份沒做完的計畫 — Task 3 — 封存前先跑 `ledger.js … show`，要印 `done 3 of 3` 才跑 `archive.js`。
- H 組的 Task 2 靠 grep 這份計畫裡的 chip 實按行決定要不要關 station-ui-21 — Task 3 — 第 3 步的字句（閒置按一次、跑 turn 時再按一次、記下 toast 原文、k-ready Task 3、station-ui-21）不能改掉。

## Task 1: await 找得到兩份計畫各自的組報告，並點名懸著的子 agent

**Files:**
- Modify: `scripts/await.js` — `:488-495` 的註解改成帶 stem 的檔名；新增 `hungAsks(o, now)`、`hungSaid(o)`；`lineFor` 的 `lost`、`stalled`、`timeout` 三行尾端接 `hungSaid(o)`；`module.exports` 加 `hungAsks`
- Read: `lib/handoff.js` — `handoffPath`、`markFiles`、`planOfPrompt`（`PLAN_FLAG`），不改
- Read: `lib/registry.js` — `stoppedOf`（`:1023`）、`setStopped`（`:1033`）的 entry 形狀 `{ kind, command, at, queued? }`
- Read: `hooks/guard.js` — `:264-277`，hard stop 的 `ask` 何時寫 `setStopped`
- Read: `tests/await-stale-group.test.js` — session 與 transcript 目錄的 fixture 形狀
- Test: `tests/await-report-name.test.js`
- Test: `tests/await-stuck-child.test.js`

**Interfaces:**
- Consumes: `registry.stoppedOf(data) → Array<{ kind: string, command: string, at: number, queued?: true }>`（`lib/registry.js`，既有）
- Produces: `hungAsks(o: { root, session, dir }, now?: number) → Array<{ agentId: string, command: string, minutes: number }>`，由 `scripts/await.js` export

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test for the report names. In `tests/await-report-name.test.js`:

```js
'use strict';
// build-20: two plans' group 1 run at once. Each waiter finds its own
// stem-bearing report (lib/handoff.js fileFor), and neither reads the other's.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const awaitCli = require('../scripts/await.js');
const tmp = require('./tmp.js');

const SID = 'aaaaaaaa-0000-4000-8000-000000000120';

function at(file, text, ms) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
    fs.utimesSync(file, ms / 1000, ms / 1000);
    return file;
}

function fixture() {
    const now = Date.now();
    const root = tmp('fankeel-await-report-name-');
    const A = path.join(root, 'docs', 'plans', '2026-11-21-patrol-a-pane.md').replace(/\\/g, '/');
    const B = path.join(root, 'docs', 'plans', '2026-11-21-patrol-b-guard.md').replace(/\\/g, '/');
    at(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify({
        active: true, stage: 'build', started: '2026-11-21T01:00:00.000Z', moves: [['build', 1]],
        inflight: [
            { stage: 'build', at: now - 60000, agentId: 'ga', group: 1, kind: 'group' },
            { stage: 'build', at: now - 60000, agentId: 'gb', group: 1, kind: 'group' },
        ],
    }), now);
    const config = tmp('fankeel-await-report-name-config-');
    const subs = path.join(config, 'projects', 'F--x', SID, 'subagents');
    at(path.join(config, 'projects', 'F--x', SID + '.jsonl'), '', now);
    const prompt = (plan) => JSON.stringify({ type: 'user', message: { role: 'user', content: 'build group 1 --plan ' + plan } }) + '\n';
    at(path.join(subs, 'agent-ga.jsonl'), prompt(A), now - 50000);
    at(path.join(subs, 'agent-gb.jsonl'), prompt(B), now - 50000);
    const task = path.join(root, '.fankeel', 'build', 'task-20261121T010000');
    return { root, task, now, env: { CLAUDE_CONFIG_DIR: config } };
}

test('two plans\' group 1: each waiter reads its own report', async () => {
    const f = fixture();
    at(path.join(f.task, 'build-g1-2026-11-21-patrol-a-pane.md'), 'a\n', f.now);
    at(path.join(f.task, 'build-g1-2026-11-21-patrol-b-guard.md'), 'b\n', f.now);
    const a = await awaitCli.main(['--session', SID, '--root', f.root, '--agent', 'ga', '--timeout', '5'], f.env);
    assert.match(a.text, /^group 1, agent ga: handoff \S*build-g1-2026-11-21-patrol-a-pane\.md — /);
});

test('a waiter whose plan has no report yet times out on its own file, not the other plan\'s', async () => {
    const f = fixture();
    at(path.join(f.task, 'build-g1-2026-11-21-patrol-a-pane.md'), 'a\n', f.now);
    const b = await awaitCli.main(['--session', SID, '--root', f.root, '--agent', 'gb', '--timeout', '0.5'], f.env);
    assert.match(b.text, /^group 1, agent gb: timeout — /);
    assert.ok(fs.existsSync(path.join(f.task, 'build-g1-2026-11-21-patrol-b-guard-failed.md')), b.text);
    assert.equal(fs.readFileSync(path.join(f.task, 'build-g1-2026-11-21-patrol-a-pane.md'), 'utf8'), 'a\n');
});
```

2. Run `node --test tests/await-report-name.test.js`. Both should already pass (the naming landed in 725644779); if the first fails on the prompt shape, read `PLAN_FLAG` in `lib/handoff.js` and match its shape in `prompt()` — do not change `lib/handoff.js`.

3. Write the failing test for the hung child. In `tests/await-stuck-child.test.js`:

```js
'use strict';
// away-13: on 11-19 three implementer Bash calls sat at hooks/guard.js's
// `delete` ask for 42-78 minutes (intercepts: decision `ask`) and await said
// only timeout or lost. The line now names the child and its minutes.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { lineFor, hungAsks } = require('../scripts/await.js');
const tmp = require('./tmp.js');

const SID = 'aaaaaaaa-0000-4000-8000-000000000213';
const CMD = 'git -C F:/ymlab/fankeel checkout -- station-ui/src/lib/review.ts';
const line = (o) => JSON.stringify(o) + '\n';
const ask = (command) => line({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id: 'tu1', name: 'Bash', input: { command } }] } });
const answered = line({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 'tu1', content: 'ok' }] } });

function fixture(stopped, last) {
    const root = tmp('fankeel-await-stuck-');
    const file = path.join(root, '.fankeel', 'sessions', SID + '.json');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify({ active: true, stage: 'build', started: '2026-11-19T03:16:44.000Z', moves: [['build', 1]], stopped }));
    const dir = tmp('fankeel-await-stuck-session-');
    fs.mkdirSync(path.join(dir, 'subagents'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'subagents', 'agent-c7.jsonl'), line({ type: 'user', message: { content: 'implement task 3' } }) + last);
    fs.writeFileSync(path.join(dir, 'subagents', 'agent-d2.jsonl'), line({ type: 'user', message: { content: 'review' } }) + answered);
    return { root, session: SID, dir, agentId: 'b1', timeoutMs: 1800000, idleMs: 180000, waiting: [], worktrees: [] };
}

const asked = (min) => [{ kind: 'delete', command: CMD, at: Date.now() - min * 60000 }];

test('a child whose last line is the asked call is named, with its minutes, on timeout, lost and stalled', () => {
    const o = fixture(asked(42), ask(CMD));
    assert.deepEqual(hungAsks(o).map((h) => [h.agentId, h.minutes]), [['c7', 42]]);
    const said = ' Hung: agent c7\'s tool call `' + CMD + '` has waited 42 minutes at a permission ask';
    for (const state of ['timeout', 'lost', 'stalled']) assert.ok(lineFor(state, o).includes(said), state + ': ' + lineFor(state, o));
});

test('an answered call, a queued deny, or an ask under a minute old names nobody', () => {
    assert.deepEqual(hungAsks(fixture(asked(42), answered)), []);
    assert.deepEqual(hungAsks(fixture([{ ...asked(42)[0], queued: true }], ask(CMD))), []);
    assert.deepEqual(hungAsks(fixture([{ kind: 'delete', command: CMD, at: Date.now() - 20000 }], ask(CMD))), []);
});

test('with nothing asked the timeout line is the one it always was', () => {
    assert.equal(lineFor('timeout', fixture(undefined, ask(CMD))), 'timeout — nothing moved in 30 minutes: run await again.');
});
```

4. Run `node --test tests/await-stuck-child.test.js` and watch it fail on `hungAsks is not a function`.

5. Write the implementation. In `scripts/await.js`, directly above `// The word first, so the controller's rule can name it;` (before `function lineFor`), add:

```js
// away-13: the asks that held the 11-19 build for 3.25 hours came from
// hooks/guard.js itself — its `delete` hard stop asked (intercepts
// 2026-11-19T17:59:30Z, 20:01:21Z, 2026-11-20T03:34:24Z, decision `ask`),
// and every such ask is in the record's `stopped` list (registry.setStopped)
// until hooks/budget.js clears it on approval. A child whose transcript ends
// on that very call is the one hanging; a queued entry was denied, not asked.
const HUNG_MIN_MS = 60 * 1000;
const TAIL_BYTES = 65536;

function lastRow(file) {
    let text = '';
    try {
        const fd = fs.openSync(file, 'r');
        try {
            const size = fs.fstatSync(fd).size;
            const len = Math.min(size, TAIL_BYTES);
            const buf = Buffer.alloc(len);
            fs.readSync(fd, buf, 0, len, size - len);
            text = buf.toString('utf8');
        } finally {
            fs.closeSync(fd);
        }
    } catch (e) { return null; }
    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    try { return JSON.parse(lines[lines.length - 1]); } catch (e) { return null; }
}

function pendingCommands(row) {
    const content = row && row.message && Array.isArray(row.message.content) ? row.message.content : [];
    return content.filter((p) => p && p.type === 'tool_use' && p.input && typeof p.input.command === 'string').map((p) => p.input.command);
}

function hungAsks(o, now = Date.now()) {
    if (!o || !o.root || !o.session || !o.dir) return [];
    let data = null;
    try { data = registry.readSession(o.root, o.session); } catch (e) { return []; }
    const asked = registry.stoppedOf(data).filter((e) => e.queued !== true && Number.isFinite(e.at) && now - e.at >= HUNG_MIN_MS);
    if (!asked.length) return [];
    const sub = path.join(o.dir, 'subagents');
    let names = [];
    try { names = fs.readdirSync(sub).filter((n) => /^agent-.+\.jsonl$/.test(n)).sort(); } catch (e) { return []; }
    const out = [];
    for (const name of names) {
        const cmds = pendingCommands(lastRow(path.join(sub, name)));
        const hit = asked.find((e) => cmds.some((c) => c.slice(0, e.command.length) === e.command));
        if (hit) out.push({ agentId: name.slice('agent-'.length, -'.jsonl'.length), command: hit.command, minutes: Math.round((now - hit.at) / 60000) });
    }
    return out;
}

function hungSaid(o) {
    const list = hungAsks(o);
    if (!list.length) return '';
    return ' Hung: ' + list.map((h) => 'agent ' + h.agentId + '\'s tool call `' + h.command.split(/\r?\n/)[0].slice(0, 120)
        + '` has waited ' + h.minutes + ' minutes at a permission ask').join('; ')
        + ' — nobody is there to answer it: answer it if you are back, else stop that agent and redo its step another way.';
}
```

6. In `scripts/await.js`, in `lineFor`, replace the `lost` line, the last line of the `stalled` expression and the final `timeout` return with:

```js
    if (state === 'lost') return tag + 'lost ' + o.agentId + ' — the stage agent stopped with neither file written: dispatch a fresh one with the same line.' + hungSaid(o);
    if (state === 'stalled') return tag + 'stalled ' + (o.agentId || '?') + ' — it launched ' + (o.waiting || []).join(', ')
        + ' and says it waits, but nothing was written for ' + Math.round(o.idleMs / 60000) + ' minutes.'
        // cache-1: the agent has been quiet for minutes, so the same cache question as a gate's answer.
        + ' Run `node ' + AWAIT_SCRIPT + ' --resume ' + (o.agentId || '?') + ' --session ' + o.session + '` first: on `send`, SendMessage it once to resume and run await again;'
        + ' on `fresh`, stop it and dispatch the fresh one it names, its prompt also listing the commits since this stage began and the uncommitted worktrees below;'
        + ' stalled a second time: stop it and dispatch a fresh one whose prompt lists the commits since this stage began and the uncommitted worktrees: '
        + ((o.worktrees || []).join(', ') || 'none') + '.' + hungSaid(o);
```

and in `scripts/await.js`, the last line of `lineFor`:

```js
    return tag + 'timeout — nothing moved in ' + Math.round(o.timeoutMs / 60000) + ' minutes: run await again.' + hungSaid(o);
```

7. In `scripts/await.js`, replace the comment lines `:491-495` inside `main` (from `// A group report carrying` to `// handing the same script over twice. A SendMessage writes no answer file.`) with:

```js
        // A group report carrying `workflow:` is a brain still alive, waiting for
        // the run's result: its mark stays, so the await after the SendMessage
        // still reads its group report (`build-g<N>-<plan stem>.md`, build-20)
        // rather than build.md, and it is re-marked now, so that await waits for
        // a report newer than this one instead of handing the same script over
        // twice. A SendMessage writes no answer file.
```

and in `scripts/await.js`, change the last line of the file to:

```js
module.exports = { main, already, questionsLine, lineFor, hungAsks };
```

8. Run `node --test tests/await-stuck-child.test.js tests/await-report-name.test.js tests/await-timeout.test.js tests/await-stale-group.test.js tests/await-stalled.test.js` and watch all pass.

9. Commit and close build-20. First check that H's half — the review file name — is in:

```
cd F:/ymlab/fankeel
git add scripts/await.js tests/await-report-name.test.js tests/await-stuck-child.test.js
git commit -m "feat: await names a child hung at a permission ask; report-name test per plan (build-20, away-13)"
grep -n "review-<plan stem>-<n>.txt" agents/fankeel-brain.md
node F:/ymlab/fankeel-dist/scripts/todo.js done build-20 --sha $(git rev-parse --short HEAD) --record "await 端到端測試證明兩份計畫的 group 1 各自讀 build-g1-<stem>.md；審查檔名由 H 組的 brain 規則帶 plan stem"
```

Run the `todo.js done build-20` line only when the grep prints a line; otherwise leave build-20 open and say so in the build report. away-13 stays open: this task is its await half, and its deny half — `hooks/guard.js:265-266` — is group J's (index row J away-guard, after G), which closes away-13.

## Task 2: index lint 列出 hook 會擋、卻沒寫對策的指令

**Files:**
- Modify: `lib/planindex.js` — 新增 `BLOCKED`、`blockedSteps(tasks)`；`lintIndex` 在回傳前逐組加 finding；`module.exports` 加 `BLOCKED`、`blockedSteps`
- Modify: `skills/fankeel-plan/SKILL.md` — `:85-88` 的 lint 清單加一行；`## Steps are two to five minutes` 前加 `## Commands a hook stops`
- Read: `lib/plantasks.js` — `parsePlan` 的 `task.lines`、`task.dispatch`，`EXEMPT`
- Read: `lib/guard.js` — `:584-588` `HARD_STOPS` 的四類樣式，抄其意不 require
- Test: `tests/planindex-blocked-commands.test.js`

**Interfaces:**
- Consumes: `parsePlan(text) → { tasks: Array<{ n: number, dispatch: string|null, lines: string[] }> }`（`lib/plantasks.js`，既有）
- Produces: `blockedSteps(tasks) → Array<{ n: number, kind: string, command: string, says: string }>`；`BLOCKED: Array<{ kind: string, re: RegExp, says: string }>`；`lintIndex` 新增的 finding 行：`group <g>: Task <n> runs <command> — <says>; add **Blocked:** <kind> — script <path> | role <agent> | land`（command 兩側實際印反引號）

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. In `tests/planindex-blocked-commands.test.js`:

```js
'use strict';
// build-21: in task-20261119T031644 the controller's `git stash`, a reviewer's
// scratch write and a render reviewer's station start each cost a round. The
// index lint now names a task whose command fence runs one with no answer.
const test = require('node:test');
const assert = require('node:assert/strict');

const { lintIndex, blockedSteps } = require('../lib/planindex.js');
const { parsePlan } = require('../lib/plantasks.js');

const FENCE = '```';
const index = [
    '## 共用介面', '', '| 名字 | 產出組 | 使用組 | 精確形狀 |', '|---|---|---|---|', '',
    '| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |',
    '|---|---|---|---|---|---|---|',
    '| A x | [A.md](A.md) | §1 | `lib/a.js` | 10 | none | none |', '',
].join('\n');
const task = (n, dispatch, fence, extra) => [
    '## Task ' + n + ': t', '', '**Files:**', '- Modify: `lib/a.js`', '', '**Dispatch:** ' + dispatch, '', ...(extra || []), '',
    FENCE + 'sh', ...fence, FENCE, '',
].join('\n');
const lint = (plan) => lintIndex(index, (rel) => (rel === 'A.md' ? plan : null));

test('a stash, a delete and a station start with no Blocked line are one finding each', () => {
    const plan = task(1, 'implementer, sonnet', ['cd F:/x && git stash', 'git checkout -- a.ts', 'node scripts/station.js serve --port 28900']);
    assert.deepEqual(lint(plan), [
        'group A: Task 1 runs `cd F:/x && git stash` — the controller of a controlled stage is refused a write, and dropping a stash is a delete (hooks/guard.js); add `**Blocked:** stash — script <path> | role <agent> | land`',
        'group A: Task 1 runs `git checkout -- a.ts` — deleting files or dropping uncommitted work asks while pre-answered and is refused after the handover (hooks/guard.js); add `**Blocked:** delete — script <path> | role <agent> | land`',
        'group A: Task 1 runs `node scripts/station.js serve --port 28900` — a read-only reviewer cannot start a station, so it shoots an old one (task-20261119T031644 render-b4-1.txt); add `**Blocked:** station — script <path> | role <agent> | land`',
    ]);
});

test('a Blocked line per kind answers it, and a user task or quoted text is no finding', () => {
    const answered = task(1, 'implementer, sonnet', ['git stash', 'rm -r scratch/x'], ['**Blocked:** stash — role fankeel-implementer', '- **Blocked:** delete — land']);
    assert.deepEqual(lint(answered), []);
    assert.deepEqual(lint(task(1, 'user — the user clicks it', ['git push origin main'])), []);
    assert.deepEqual(lint(task(1, 'implementer, sonnet', ['git commit -m "rm the old station.js page"'])), []);
});

test('a language fence is code, not a command, and a Blocked line naming no answer does not count', () => {
    const js = ['## Task 1: t', '', '**Files:**', '- Modify: `lib/a.js`', '', '**Dispatch:** implementer, sonnet', '', 'In `lib/a.js`, add:', '', FENCE + 'js', "fs.rmSync('x'); // rm", FENCE, ''].join('\n');
    assert.deepEqual(blockedSteps(parsePlan(js).tasks), []);
    const vague = task(1, 'implementer, sonnet', ['git push'], ['**Blocked:** push — ask someone']);
    assert.equal(blockedSteps(parsePlan(vague).tasks).length, 1);
});
```

2. Run `node --test tests/planindex-blocked-commands.test.js` and watch it fail on `blockedSteps is not a function`.

3. Write the implementation. In `lib/planindex.js`, directly above `// One line per finding; empty is clean.` (before `function lintIndex`), add:

```js
// build-21 (task-20261119T031644): commands a hook stops mid-build. push,
// merge, delete and launch are lib/guard.js HARD_STOPS (asked while
// pre-answered, refused after the handover), copied rather than required so
// this file stays pure; stash and station are that build's own incidents.
// Only command fences are read, quoted text masked; a `**Dispatch:** user`
// task is run by a person who can answer the prompt.
const GIT = String.raw`\bgit\b[^\n;|&]*\s`;
const BLOCKED = [
    { kind: 'push', re: new RegExp(GIT + 'push\\b', 'i'), says: 'git push asks while pre-answered and is refused after the handover (hooks/guard.js)' },
    { kind: 'merge', re: new RegExp(GIT + 'merge\\b|\\bgh\\s+pr\\s+merge\\b', 'i'), says: 'a merge is land\'s, and asks or is refused before it (hooks/guard.js)' },
    { kind: 'stash', re: new RegExp(GIT + 'stash\\b', 'i'), says: 'the controller of a controlled stage is refused a write, and dropping a stash is a delete (hooks/guard.js)' },
    { kind: 'delete', re: new RegExp(String.raw`(?<![\w./-])(?:rm|rmdir|del|Remove-Item)\b|` + GIT + String.raw`(?:clean\b|reset\b[^\n;|&]*--hard\b|checkout\b[^\n;|&]*\s--(?=\s)|restore\b(?![^\n;|&]*--staged))`, 'i'), says: 'deleting files or dropping uncommitted work asks while pre-answered and is refused after the handover (hooks/guard.js)' },
    { kind: 'launch', re: /\bStart-Process\b|\bInvoke-Item\b|\bxdg-open\b|\bopen\s+-a\b|(?:^|[;&|]\s*)start\s/i, says: 'launching a program asks while pre-answered (lib/guard.js HARD_STOPS launch)' },
    { kind: 'station', re: /\bstation\.js\b(?![^\n;|&]*--help)/i, says: 'a read-only reviewer cannot start a station, so it shoots an old one (task-20261119T031644 render-b4-1.txt)' },
];
const COMMAND_FENCES = new Set(['', 'sh', 'bash', 'shell', 'console', 'powershell', 'pwsh']);
const ANSWER = /^\s*(?:[-*]\s+)?\*\*Blocked:\*\*\s*([a-z]+)\s+—\s+(?:script\s+`[^`]+`|role\s+\S+|land\b)/;

// One entry per task and kind: the first command line of that kind in the
// task's command fences that no `**Blocked:** <kind> — …` line answers.
function blockedSteps(tasks) {
    const out = [];
    for (const t of tasks || []) {
        if (t.dispatch === 'user') continue;
        const answered = new Set();
        const found = new Map();
        let fenceLen = 0;
        let command = false;
        for (const raw of t.lines || []) {
            const line = raw.trim();
            const f = /^(`{3,})(.*)$/.exec(line);
            if (f && !fenceLen) { fenceLen = f[1].length; command = COMMAND_FENCES.has(f[2].trim().toLowerCase()); continue; }
            if (f && f[1].length >= fenceLen) { fenceLen = 0; continue; }
            if (!fenceLen) {
                const a = ANSWER.exec(raw);
                if (a) answered.add(a[1]);
                continue;
            }
            if (!command || !line) continue;
            const masked = line.replace(/"[^"\n]*"|'[^'\n]*'/g, '""');
            const hit = BLOCKED.find((b) => b.re.test(masked));
            if (hit && !found.has(hit.kind)) found.set(hit.kind, { n: t.n, kind: hit.kind, command: line.slice(0, 80), says: hit.says });
        }
        for (const [kind, f] of found) if (!answered.has(kind)) out.push(f);
    }
    return out;
}
```

4. In `lib/planindex.js`, in `lintIndex`, replace the closing `return out;` with:

```js
    for (const g of groups) {
        for (const b of blockedSteps(plans.get(g.group))) {
            out.push('group ' + g.group + ': Task ' + b.n + ' runs `' + b.command + '` — ' + b.says
                + '; add `**Blocked:** ' + b.kind + ' — script <path> | role <agent> | land`');
        }
    }
    return out;
```

and in `lib/planindex.js`, the export line with:

```js
module.exports = { isIndex, parseIndex, lintIndex, codeLines, blockedSteps, BLOCKED, TASK_CAP, LINE_CAP };
```

5. Write the skill text. In `skills/fankeel-plan/SKILL.md`, replace the three lines `group plans: \`group <g>: <n> tasks > 3\`;` … `` `group <g>: <name> from group <g2> is not in 共用介面`. `` (`:86-88`) with:

````md
group plans: `group <g>: <n> tasks > 3`;
`group <g>: est. <n> lines > 800` (the row's number or fence lines, the larger); `<path>: owned by <g1> and <g2>`;
`group <g>: <name> from group <g2> is not in 共用介面`;
`group <g>: Task <n> runs <command> — <why>; add **Blocked:** <kind> — …` (`## Commands a hook stops`).
````

6. In `skills/fankeel-plan/SKILL.md`, directly above `## Steps are two to five minutes`, add:

````md
## Commands a hook stops

A step whose command fence (`sh`, `bash`, `shell`, `console`, `powershell`,
`pwsh` or none) runs something a hook stops during build — `git push`,
`git merge`, `git stash`, a delete (`rm`, `git checkout -- <path>`,
`git clean`), launching a program, or `station.js` — carries one line per
kind saying how it gets run anyway:

```markdown
**Blocked:** stash — script `scripts/commit.js`
**Blocked:** station — role fankeel-verifier
**Blocked:** delete — land
```

`script` names a script the hook lets through, `role` an agent type allowed
to run it, `land` the 收工清單 that runs it at land. `BLOCKED`
(`lib/planindex.js`) holds the kinds; `ledger.js --plan <index> lint` lists
each kind a task runs with no such line. A `**Dispatch:** user` task needs
none: the user is there to answer the prompt. build-21: in
task-20261119T031644 the controller's `git stash`, a reviewer's scratch write
and a render reviewer's station start each cost a round.

````

7. Run `node --test tests/planindex-blocked-commands.test.js tests/planindex.test.js tests/plan-skill-caps.test.js tests/plan-planner.test.js` and watch all pass.

8. Commit and close build-21:

```
cd F:/ymlab/fankeel
git add lib/planindex.js skills/fankeel-plan/SKILL.md tests/planindex-blocked-commands.test.js
git commit -m "feat: index lint names commands a hook would stop with no Blocked answer (build-21)"
node F:/ymlab/fankeel-dist/scripts/todo.js done build-21 --sha $(git rev-parse --short HEAD) --record "lib/planindex.js BLOCKED 與 blockedSteps；fankeel-plan skill 加 Commands a hook stops 段；tests/planindex-blocked-commands.test.js 鎖住"
```

## Task 3: 使用者在 Desktop 實按 Pane 與遠端 chip，指出新外殼還難用的地方，封存 l-bundle 計畫

**Files:**
- Delete: `docs/90-agent/plans/2026-11-19-station-redesign-l-bundle.md` — 第 7 步由 `scripts/archive.js` 搬進封存區（pane-21 的完成條件；六個分頁全通過、ledger `done 3 of 3` 才做）
- Modify: `docs/90-agent/todo/pane-21.md` — 由 `todo.js done` 關檔（第 7 步）
- Modify: `docs/90-agent/todo/pane-30.md` — 由 `todo.js done` 關檔（看到 toast 才關）
- Modify: `docs/90-agent/todo/station-103.md` — 由 `todo.js done` 關檔，紀錄列出新開的條目
- Read: `docs/02-architecture/users.md` — `:36` 的 `The chip is a dot when connected, …`；第 4 步依 index `## 共用介面` 的遠端 chip 句那一列在它之後插一行（H 先寫完 nature、Screens；只在看到 toast 時寫）
- Read: `docs/90-agent/plans/2026-11-19-station-redesign-l-bundle-notes.md` — pane-21 的完成條件要和計畫同一次 `archive.js` 搬走；它不在任何一組的 owns，見 notes
- Read: `scripts/archive.js` — 用法 `node scripts/archive.js <page.md>...`（`git mv` 進封存區並把 `status:` 改成 `current`）
- Read: `hooks/pane.ts` — `:757-766` 的 `REMOTE_BUSY`、`REMOTE_NONE` 兩種被拒 toast 的原文；A 組改過多組進度，實按的是 A 落地後的版本
- Read: `assets/station-v2/` — F 組重建的 bundle，實按的是它
- Read: `tests/pane-remote-press.test.js` — `:150-184` 已鎖住被拒時的 toast
- Read: `docs/90-agent/records/task-20261120T223132/survey-answer.md` — station-103 的答覆「你列出還難用的地方」

**Interfaces:**
- Consumes: `hooks/pane.ts` 的多組進度（A 組）；`assets/station-v2/`（F 組）；`docs/02-architecture/users.md` 的遠端 chip 句（H 先寫完 nature、Screens，本 task 插入）— 三者都在 index 的 `## 共用介面`
- Produces: none

**Dispatch:** user — 只有使用者能在 Claude Desktop 裡點 Pane、按遠端 chip、說出哪裡難用；subagent 沒有 Desktop。

1. 開場（session）：在 build 開始時就問使用者這一項排在最後，等 A、F、H 與 Task 1-2 都落地後才做。開始前先確認 Desktop 已重新載入 plugin（`plugin update` 之後重開 Desktop 的 session）。

2. Pane 六個分頁（使用者動手，session 逐項記結果，pane-21 第 5 點）。使用者在 Desktop 開著 Pane 的 overview：
   - 依序按六個 tab，每按一個看畫面有沒有換掉；
   - 滑鼠滑過 tab 與列，看 hover 有沒有出現；
   - 按 Open station，看是否顯示「開啟中…」；
   - Desktop 縮放 100%、125%、150% 各看一次 Client 格寬是否對齊；
   - 有 9 個 agent 或 38 個 tasks 的長清單時，看要不要捲動、捲得動否；
   - 有多組 build 在跑時看進度與花費是否每組一列（A 組的成果）。
   每一項記「通過／沒通過＋看到什麼」。

3. 遠端 chip（使用者動手，pane-30，以及 k-ready Task 3 交過來的 station-ui-21 遠端 chip 實按）：
   - session 閒置時按一次底列的「遠端」chip，記 Remote Control 有沒有打開、有沒有 toast；
   - 讓 session 跑一個長 turn（請它讀一個大檔），跑 turn 時再按一次，記下 toast 原文。預期是 `遠端沒打開：session 在跑，等它停下或打 /remote-control`，或在不能代打指令的介面上 `遠端沒打開：這裡不能代打指令，請打 /remote-control`；
   - 兩次都記 debug log 裡含 `Remote Control not opened` 的那一行（沒有就記「沒有」）。
   這一步記下的 chip 實按就是 station-ui-21 缺的那一項：station-ui-21 不在這裡關，由 H 組的 Task 2 讀到這一步記的 chip 實按後關掉（H 的計畫第 6、7 步）。

4. 只在第 3 步真的看到 toast 時（session）：在 `docs/02-architecture/users.md` 第 36 行 `  The chip is a dot when connected, a hollow ring when not, …` 之後插入下面這一行，一字不改（兩格縮排，與上下行同）；沒看到 toast 就不寫，在 build 報告記「沒有 toast，users.md 未加句」：

```text
  Pressing the chip runs /remote-control; when the host refuses it, a toast says why — the session is busy, so wait for it to stop or type /remote-control, or this surface cannot run the command, so type it.
```

   寫了就 commit：

```
cd F:/ymlab/fankeel
git add docs/02-architecture/users.md
git commit -m "docs: users.md says a refused remote chip press shows a toast naming why (pane-30)"
```

5. 新外殼還難用的地方（使用者口述，station-103）。請使用者在 station 四頁外殼（電腦版與手機 `/m`）上走一遍平常的動作，逐處說出慢、找不到或點不到的地方。session 對每一處問清楚「哪一頁、做什麼動作、現在怎樣、要怎樣才算好」，再為它開一條附量測的條目（每處一條；量測要能重做：頁面網址、動作步驟、要量的數字或要看到的字）：

```
cd F:/ymlab/fankeel
node F:/ymlab/fankeel-dist/scripts/todo.js new --label station-ui --state ready --title "<頁面>｜<難用的動作>" --description "現在：<使用者說的現況>。缺什麼：<要怎樣才算好>。不補會怎樣：<使用者說的代價>。" --body "來源：task-20261120T223132 G 組 Task 3 實按，使用者原話「<原話>」。量測：在 <網址> 做 <步驟>，記 <數字或字樣>；現在是 <實測值>。完成條件：同一量測得到 <目標值>。"
```

   每條印出的 id 記下來。使用者說沒有難用的地方，就不開條目，紀錄寫「使用者實按後說沒有」。

6. 記錄（session）。第 2、3、5 步的結果逐項寫進這組的 build 報告（`build-g<N>-2026-11-21-todo-patrol-g-scripts.md`），分 pane-21、pane-30（含 station-ui-21 的 chip 實按）、station-103 三段。然後關 pane-30（只在第 3 步看到 toast 時）與 station-103：

```
cd F:/ymlab/fankeel
node F:/ymlab/fankeel-dist/scripts/todo.js done pane-30 --sha $(git rev-parse --short HEAD) --record "Desktop 實按：閒置時 <結果>；跑 turn 時 toast「<原文>」；debug log：<那一行或沒有>；users.md 補了被拒 toast 那一句"
node F:/ymlab/fankeel-dist/scripts/todo.js done station-103 --sha $(git rev-parse --short HEAD) --record "使用者在新外殼上指出 <n> 處難用，各開一條附量測的條目：<id, id>"
```

7. 封存 l-bundle、關 pane-21（session）。只在第 2 步每一項都「通過」時做；有一項沒通過，就不記 `complete`、不封存、pane-21 留著，沒通過的那項照第 5 步的格式開一條新條目。先在 l-bundle 的 ledger 記它的 Task 3（就是第 2 步），`--range` 用 Task 2 的 commit 到 HEAD；ledger 若回說要 task check，照它印的指令跑完再記一次：

```
cd F:/ymlab/fankeel
node F:/ymlab/fankeel-dist/scripts/ledger.js --plan docs/90-agent/plans/2026-11-19-station-redesign-l-bundle.md --range <Task 2 commit>..$(git rev-parse --short HEAD) complete 3 "Pane six tabs, hover, Open station, zoom 100/125/150 and long lists pressed on Desktop in task-20261120T223132 G Task 3"
node F:/ymlab/fankeel-dist/scripts/ledger.js --plan docs/90-agent/plans/2026-11-19-station-redesign-l-bundle.md show
```

   `show` 要印 `done 3 of 3`；不是就停，把它印的內容寫進 build 報告。是的話封存計畫與 notes、commit、關 pane-21：

```
cd F:/ymlab/fankeel
node scripts/archive.js docs/90-agent/plans/2026-11-19-station-redesign-l-bundle.md docs/90-agent/plans/2026-11-19-station-redesign-l-bundle-notes.md
git commit -m "docs: 封存 station 重新設計 l-bundle 計畫；Pane 六個分頁 Desktop 實按通過（pane-21）"
node F:/ymlab/fankeel-dist/scripts/todo.js done pane-21 --sha $(git rev-parse --short HEAD) --record "Desktop 實按六個 tab、hover、開啟中…、三種縮放、長清單全通過；l-bundle 計畫與 notes 已用 archive.js 封存"
```

封存後，`docs/90-agent/plans/2026-11-19-station-redesign-index.md` 的 L bundle 列（H 組已改過 K ready 列）還連到 plans/ 底下。把它改成 `[2026-11-19-station-redesign-l-bundle.md](../../99-archive/2026-11-19-station-redesign-l-bundle.md)`，跑 `node F:/ymlab/fankeel-dist/scripts/docs-check.js` 確認沒有死連結，和封存一起 commit。

## Coverage

| promise | task |
|---|---|
| build-20 build 報告檔名｜平行組互蓋 — scripts/await.js:493 的檔名仍是 build-g<N>.md，不帶計畫名 — do now | Task 1（檔名已在 725644779 落地；本 task 補 await 端到端測試與註解，審查檔名靠 H） |
| away-13 離開模式｜子 agent 詢問懸著 — scripts/await.js:253 的訊息沒點出卡住的子 agent；先查是哪一層發出權限詢問 — do now | Task 1（查明是 `hooks/guard.js` 的 `ask`；await 點名那一半在此；拒絕那一半是 J 組的 `hooks/guard.js`，away-13 由 J 關） |
| build-21 plan 階段｜沒列會被擋的指令 — lib/planindex.js:119 的 lintIndex 不查會被 hook 擋下的指令 — do now | Task 2 |
| pane-21 Pane｜Desktop 實機沒點過 — 前四項已修好，只剩你在 Desktop 實際點過 | Task 3（第 2 步實按；第 7 步封存 l-bundle 並關檔） |
| pane-30 Pane｜遠端 chip 沒反應 — 9deeda8a8 已讓 chip 說明被拒的原因，只剩 Desktop 實按 | Task 3（第 3 步實按；第 4 步看到 toast 才寫 users.md 那一句；第 6 步關檔） |
| station-103 station｜等版面重新設計任務 — 4dcc379f1 讓重新設計上線了，等的事已發生 — needs the user（解除封鎖） | Task 3（第 5、6 步） |
| station-ui-21 k-ready 計畫｜第三項沒做 — 遠端 chip 要你在 Desktop 實按，併進 Pane Desktop 那條 | Task 3 第 3 步記下 chip 實按；兩處文件、封存 k-ready 與關 station-ui-21 歸 H 的 Task 2 |
