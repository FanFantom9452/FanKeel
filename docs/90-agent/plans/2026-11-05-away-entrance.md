---
status: design-intent
last_verified: 2026-11-05
---

# 人離開的流程 Implementation Plan

**Goal:** 一個「我要走了」的入口把 `leavingAt`、預答、硬停與回來摘要串成一條，人回來第一眼看到哪幾站代答過、停在哪、在等什麼。
**Architecture:** 邏輯全進 `lib/registry.js`（`leave`、`setStopped`、`awayAnswers`），`scripts/task.js away` 與 `hooks/resume.js` 的第三個離開選項都只是呼叫它。`hooks/mod.ts` 把硬停的 ask 標成只有人能答；`hooks/guard.js` 在發出硬停 ask 時寫 `stopped`。band、Pane 與手機卡片各從 `leavingAt`、`preanswered`、`stopped` 三個欄位畫一行。
**Tech Stack:** Node `>=22.13`（package.json engines），`node --test`，零相依；hooks 是 CJS、4 空格；`hooks/*.ts` 是引擎模組、2 空格，由 `hooks/hooks.json` 的 `modules: ["mod.ts"]` 載入。
**Spec:** [../records/task-20261104T200130/design.md](../records/task-20261104T200130/design.md)

## Global Constraints

- CONTRIBUTING.md「Scope and ownership」：`lib/` 不得 require `scripts/` 或 `hooks/`；hooks 每條路徑都 exit 0；scripts 是 lib 的薄包裝；每個 export 要有 importer，新測試檔要先 `git add` 才被 `tests/source.test.js` 看見；版本只由 `scripts/version.js` 動；新文件頁同一個 change 要加 `docs/README.md` 索引列。
- `hooks/mod.ts:25-27`：引擎只跟著 `$` 進這個檔的函式，mod 不能 require `lib/`；跟 lib 共用的字串在 mod 寫字面值，由讀原始碼的測試鎖住（`tests/mod-decider.test.js:57` 的做法）。
- `.claude-plugin/types/claude-code/index.d.ts:5850-5857`：matcher 的值是 `MatcherValue = MatcherOne | readonly MatcherOne[]`，陣列是 one-of，`{ tool: ['Agent', 'Bash', 'PowerShell'] }` 一次註冊就夠；`hooks/compact.ts:148` 只拒絕同一事件沒有 matcher 的第二次註冊。
- `tests/away-docs.test.js:15` 釘住 `gate.away` 的 desc 含 `答要離開就繼續做到下一個要你決定的地方`；`tests/profile-table.test.js:15` 要求 `docs/01-guide/profile.md` 等於 `scripts/profile-table.js` 重產的結果：改 desc 要留那段字並重產那頁。
- `tests/pane-status.test.js:30` 的 `RAIL` fixture 與 `RAILS` deepEqual：加 `away` 要同步加 fixture。
- `hooks/guard.js:34` `SHELL_TOOLS` 是 Bash、PowerShell、Monitor；Monitor 只能 block 或 ask，mod 不對它標 decider。
- `tests/skill-size.test.js:14` 給每個 SKILL.md 位元組上限：本計畫不改任何 SKILL.md。
- `tests/mobile-model.test.js` 以 `Object.keys(m.tasks[0]).sort()` 釘住 mobile.json 每列的鍵：加 `away` 要同步改那行。
- `tests/mod-decider.test.js:22` 釘住「一個 tool.check，matcher 是 Agent」：Task 3 改寫它。
- `.fankeel/docs.json`：決策頁放 `docs/03-decisions`（human，docs-check 的 decision-shape：一句話起頭，再 `## 決定`、`## 為什麼`、`## 放棄了什麼`），plan 放 `docs/90-agent/plans`，agent reference 放 `docs/90-agent/reference`。`docs/README.md` 對決策頁各有一列：:315 的表格與 :725 的清單。
- `lib/profile.js:59` `gate.away` 的值仍是 `off|hint|ask`，只改說明文字。
- `lib/registry.js:408` `update()`：change 回 `false` 表示不寫，`update` 仍回 `true`；要拒絕的命令自己先查 `active`。
- 瘦身 session（worktree `.claude/worktrees/bold-clarke-b6690a`，branch `claude/gracious-faraday-bf2ee7`，entry `96f9bdc4-941c-4301-a668-e3183c575759`）的 claims 含 `scripts/task.js`、`docs/README.md`、`docs/02-architecture/pipeline.md`，worktree 下另有 `lib/stages.js`、`docs/90-agent/reference/registry.md` 與 `docs/01-guide/profile.md`（工作樹也已改）；profile 的 guard 是 `deny`，它 land 前這些檔的編輯會被拒：Task 8、9、10 排最後。
- `Modify:` 的 `path:a-b` 是讀的範圍，不是改的範圍：步驟裡另外給的行號照改。

## Risks

- host 對 Bash 的 `tool.check` 可能不理 `decider`（index.d.ts:12869 的 `ToolCheckResult` 沒有這個欄位）— Task 3 — 只能驗單元形狀；verify 站把真實 auto mode 記為未驗。
- 離開那段在窄終端放不下 — Task 5 — 照 design 排在 gate 群之後、第一個被丟；Pane 與 /m 仍畫，測試在 cols 200（在）與 80（丟）各跑一次。
- mobile.json 的列若不是從 `lib/station.js:612` 那個 builder 來 — Task 6 — 先 `grep -n "mobileModel" lib/station.js scripts/station.js` 確認 `sharedModel()` 的 sessions 就是那個 builder 的輸出。
- Task 8、9、10 被 guard 擋到瘦身 land — build 順序 — 三個任務第一步查 `task.js show`，對方仍持有就回報 `blocked`。
- 程式註解引用 `docs/03-decisions/2026-11-05-away-entrance.md` 早於 Task 8 建頁 — Tasks 1–7 — 沒找到掃程式註解的測試；verify 站跑全套確認。

## File structure

| file | responsibility |
|---|---|
| `lib/registry.js` | 離開的三個寫入：`leave`、`setStopped`、`awayAnswers`；`clearAway` 多清 `stopped` |
| `lib/guard.js`、`hooks/guard.js` | 硬停 ask 的前綴常數；發 ask 時寫 `stopped` |
| `hooks/mod.ts` | 三個工具的 `tool.check`，兩個前綴都標 `decider: 'person'` |
| `lib/context.js`、`hooks/resume.js` | 離開題第三選項；答到就 `leave` |
| `hooks/pane-band.ts`、`hooks/pane-status.ts`、`hooks/pane-lang.ts` | band 一段、Pane 一塊、兩種語言的字 |
| `lib/station.js`、`lib/mobile.js` | 列多三個欄位；mobile.json 多 `away` |
| `assets/station/mobile.js`、`assets/station/mobile.css` | 卡片晶片與展開列 |
| `docs/03-decisions/2026-11-05-away-entrance.md`、`docs/README.md` | 決策頁；索引列 |
| `scripts/task.js`、`lib/stages.js`、`docs/90-agent/reference/registry.md` | `away` 子命令與 USAGE；每站進站都印的一句離開規則；欄位說明 |
| `lib/profile.js`、`docs/01-guide/profile.md` | `gate.away` 說明；重產的 profile 表 |

## Task 1: registry — `leave`、`setStopped`、`awayAnswers`，`clearAway` 清 `stopped`

**Files:**
- Modify: `lib/registry.js` — `clearAway`（:716）多清 `stopped`；`markPreanswered`（:750）之後加 `leave`、`setStopped`、`STOPPED_MAX`、`awayAnswers`；`module.exports`（:1130 附近）加四個名字
- Test: `tests/away-leave.test.js`

**Interfaces:**
- Consumes: `update(projectRoot, sessionId, change)`（lib/registry.js:408）、`PREANSWER_STOPS`（:732）、`trim(s, max)`（:760 附近的 const，模組載入後才被呼叫）
- Produces: `leave(projectRoot, sessionId, answers) → boolean`；`setStopped(projectRoot, sessionId, kind, command) → boolean`；`STOPPED_MAX = 120`；`awayAnswers(route, stage) → { [stage]: 'Recommended' }`，從 `stage` 起到路線尾；registry 欄位 `stopped = { kind, command, at }`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write `tests/away-leave.test.js`:

```js
'use strict';
// docs/03-decisions/2026-11-05-away-entrance.md: `leave` writes leavingAt and
// this task's pre-answers in one update; `setStopped` records the hard stop a
// pre-answered task waits at; clearAway takes stopped away with the two marks.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const registry = require('../lib/registry.js');

const SID = 'aaaaaaaa-0000-4000-8000-0000000000a2';
const ROUTE = ['survey', 'design', 'plan', 'build', 'verify', 'land'];
const ALL = { build: 'Recommended', verify: 'Recommended', land: 'Recommended' };

function project(over) {
  const root = tmp('fankeel-leave-');
  const dir = path.join(root, '.fankeel', 'sessions');
  fs.mkdirSync(dir, { recursive: true });
  const now = new Date().toISOString();
  fs.writeFileSync(path.join(dir, SID + '.json'), JSON.stringify(Object.assign({
    task: 't', stage: 'build', active: true, route: ROUTE, started: now, updated: now,
  }, over), null, 2) + '\n');
  return root;
}
const read = (root) => registry.readSession(root, SID);

test('awayAnswers names this stage and every later one, each at Recommended', () => {
  assert.deepEqual(registry.awayAnswers(ROUTE, 'build'), ALL);
  assert.deepEqual(registry.awayAnswers(ROUTE, 'land'), { land: 'Recommended' });
  assert.deepEqual(registry.awayAnswers(ROUTE, 'nowhere'), { survey: 'Recommended', design: 'Recommended', plan: 'Recommended', build: 'Recommended', verify: 'Recommended', land: 'Recommended' });
  assert.deepEqual(Object.keys(registry.awayAnswers(null, 'audit')), ['audit', 'land']);
  assert.equal(require('../lib/stages.js').PREANSWER_RECOMMENDED, 'Recommended', 'the word hooks/gate.js reads');
});

test('leave writes leavingAt and the pre-answers in one update, stamped alike', () => {
  const root = project();
  assert.equal(registry.leave(root, SID, ALL), true);
  const data = read(root);
  assert.ok(Number.isFinite(data.leavingAt));
  assert.deepEqual(data.preanswer.answers, ALL);
  assert.deepEqual(data.preanswer.stops, ['push', 'delete', 'merge', 'launch']);
  assert.equal(data.preanswer.at, data.leavingAt);
  assert.equal(data.awayAt, undefined);
});

test('leave on a stood-down entry writes nothing', () => {
  const root = project({ active: false });
  registry.leave(root, SID, ALL);
  assert.equal(read(root).leavingAt, undefined);
  assert.equal(read(root).preanswer, undefined);
});

test('setStopped records the kind, the command cut to STOPPED_MAX, and when', () => {
  const root = project();
  const long = 'git push origin ' + 'x'.repeat(200);
  assert.equal(registry.setStopped(root, SID, 'push', long), true);
  const s = read(root).stopped;
  assert.equal(s.kind, 'push');
  assert.equal(s.command.length, registry.STOPPED_MAX);
  assert.ok(long.startsWith(s.command));
  assert.ok(Number.isFinite(s.at));
});

test('clearAway takes stopped away with leavingAt and awayAt, and leaves preanswer', () => {
  const root = project({ leavingAt: 1, awayAt: 2, stopped: { kind: 'push', command: 'git push', at: 3 }, preanswer: { answers: ALL, stops: [], at: 1 } });
  assert.equal(registry.clearAway(root, SID), true);
  const data = read(root);
  assert.equal(data.stopped, undefined);
  assert.equal(data.leavingAt, undefined);
  assert.equal(data.awayAt, undefined);
  assert.deepEqual(data.preanswer.answers, ALL);
  const only = project({ stopped: { kind: 'merge', command: 'git merge', at: 3 } });
  assert.equal(registry.clearAway(only, SID), true);
  assert.equal(read(only).stopped, undefined);
});
```

2. Run `node --test tests/away-leave.test.js`; it fails: `registry.awayAnswers is not a function`.

3. In `lib/registry.js`, replace `clearAway` (:716-723) with:

```js
// The user's next real prompt (hooks/inject.js) clears the three away marks:
// they are back. `preanswer` stays — it is this task's answer, not a state.
function clearAway(projectRoot, sessionId) {
    return update(projectRoot, sessionId, (data) => {
        if (data.awayAt === undefined && data.leavingAt === undefined && data.stopped === undefined) return false;
        delete data.awayAt;
        delete data.leavingAt;
        delete data.stopped;
        return true;
    });
}
```

4. In `lib/registry.js`, after `markPreanswered` (:750-757), add:

```js
// docs/03-decisions/2026-11-05-away-entrance.md: what `task.js away` and the
// 離開 question's third answer (hooks/resume.js) pre-answer — this stage and
// every later one on the route, each at its (Recommended) option, the word
// lib/stages.js PREANSWER_RECOMMENDED holds and hooks/gate.js reads. A stage
// not on the route, or no route, starts from the head.
const FULL = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
function awayAnswers(route, stage) {
    const list = Array.isArray(route) && route.length ? route : FULL;
    const from = Math.max(0, list.indexOf(stage));
    return Object.fromEntries(list.slice(from).map((s) => [s, 'Recommended']));
}

// The one entrance for a user who is leaving. leavingAt and this task's
// pre-answers land in one write, so no reader sees a session marked leaving
// with no answers yet. Only on an active entry; `update` writes nothing else.
function leave(projectRoot, sessionId, answers) {
    return update(projectRoot, sessionId, (data) => {
        if (data.active !== true) return false;
        const at = Date.now();
        data.leavingAt = at;
        data.preanswer = { answers, stops: PREANSWER_STOPS.slice(), at };
        return true;
    });
}

// hooks/guard.js stopped a pre-answered task's hard stop at a permission
// prompt: which kind (PREANSWER_STOPS) and the command, cut, so the band, the
// Pane and the phone can say what the session waits for. clearAway takes it.
const STOPPED_MAX = 120;
function setStopped(projectRoot, sessionId, kind, command) {
    return update(projectRoot, sessionId, (data) => {
        data.stopped = { kind: String(kind), command: trim(command, STOPPED_MAX), at: Date.now() };
        return true;
    });
}
```

5. In `lib/registry.js`, in `module.exports` after the `markPreanswered,` line, add:

```js
    leave,
    setStopped,
    STOPPED_MAX,
    awayAnswers,
```

6. Run `node --test tests/away-leave.test.js tests/away-leaving.test.js tests/task-preanswer.test.js`; all pass. `git add tests/away-leave.test.js`. Commit `feat: registry leave, setStopped, awayAnswers`.

## Task 2: guard — `STOP_PREFIX`、`preanswerHit`，硬停時寫 `stopped`

**Files:**
- Modify: `lib/guard.js` — `preanswerStop`（:408-418）拆成 `preanswerHit` 與 `preanswerStop`，前面加 `STOP_PREFIX`；`module.exports`（:457）加兩個名字
- Modify: `hooks/guard.js` — import `preanswerHit`（:17）；硬停計算（:130-134）記下 `hit`；`emitCommit` 之前（:152 上方）寫 `stopped`
- Test: `tests/guard-preanswer.test.js`

**Interfaces:**
- Consumes: `registry.setStopped(projectRoot, sessionId, kind, command)`（Task 1）；`preanswerOf`、`HARD_STOPS`、`QUOTED`、`SHELL_WRAPPER`（lib/guard.js 既有）
- Produces: `STOP_PREFIX = "fankeel: this task's gates are pre-answered"`；`preanswerHit(data, command) → 'push'|'delete'|'merge'|'launch'|null`；`preanswerStop` 的回傳以 `STOP_PREFIX` 開頭；硬停 ask 發出前 registry 有 `stopped`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Append to `tests/guard-preanswer.test.js`:

```js
test('a hard stop records what the task waits for on the entry', () => {
    const root = seed(PRE);
    const out = shell(root, 'git push origin main').hookSpecificOutput;
    assert.equal(out.permissionDecision, 'ask');
    const data = JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'sessions', MINE + '.json'), 'utf8'));
    assert.equal(data.stopped.kind, 'push');
    assert.equal(data.stopped.command, 'git push origin main');
    assert.ok(Number.isFinite(data.stopped.at));
});

test('the ask opens with STOP_PREFIX, and nothing is recorded without a pre-answer', () => {
    const { STOP_PREFIX, preanswerHit } = require('../lib/guard.js');
    assert.equal(STOP_PREFIX, "fankeel: this task's gates are pre-answered");
    assert.ok(preanswerStop(PRE, 'git push').startsWith(STOP_PREFIX));
    assert.equal(preanswerHit(PRE, 'git push'), 'push');
    assert.equal(preanswerHit(PRE, 'git status'), null);
    const root = seed({});
    shell(root, 'git push origin main');
    const data = JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'sessions', MINE + '.json'), 'utf8'));
    assert.equal(data.stopped, undefined);
});
```

2. Run `node --test tests/guard-preanswer.test.js`; the two new tests fail (`stopped` undefined, `STOP_PREFIX` undefined).

3. In `lib/guard.js`, replace `preanswerStop` (:408-418) with:

```js
// hooks/mod.ts recognises a hard stop's ask by these opening words (its own
// STOP_PREFIX, a literal there: the engine module cannot require this file)
// and marks it a person's to answer; tests/mod-decider.test.js reads them here.
const STOP_PREFIX = 'fankeel: this task\'s gates are pre-answered';

// The hard-stop kind `command` hits while this task is pre-answered, or null.
function preanswerHit(data, command) {
    const pre = preanswerOf(data);
    if (!pre || typeof command !== 'string' || !command.trim()) return null;
    const bare = command.replace(QUOTED, "''");
    const wrapped = SHELL_WRAPPER.test(bare);
    const stops = Array.isArray(pre.stops) && pre.stops.length ? pre.stops : Object.keys(HARD_STOPS);
    return stops.find((s) => HARD_STOPS[s] && HARD_STOPS[s].re.test(HARD_STOPS[s].raw || wrapped ? command : bare)) || null;
}

function preanswerStop(data, command) {
    const hit = preanswerHit(data, command);
    if (!hit) return null;
    return STOP_PREFIX + ' (task.js preanswer), so `' + hit + '` waits for a person — '
        + HARD_STOPS[hit].says + '. Approve it if you are here; if not, it waits until you are.';
}
```

Keep whatever the current `preanswerStop` body does with `raw` and `wrapped` if it differs from the sketch above: the split is the change, not the matching.

4. In `lib/guard.js`, in `module.exports` (:457) add `STOP_PREFIX, preanswerHit,` after `preanswerStop,`.

5. In `hooks/guard.js` (:17), extend the import to `..., preanswerStop, preanswerHit, brainWriteReason, brainGitReason }`.

6. In `hooks/guard.js`, replace the hard-stop calculation (:130-134, `let stop = null;` through its `catch`) with:

```js
        let stop = null;
        let hit = null;
        try {
            hit = preanswerHit(mine, command);
            stop = hit ? preanswerStop(mine, command) : null;
        } catch (e) { /* housekeeping: the command goes to the user's own rules */ }
```

7. In `hooks/guard.js`, directly above `if (!emitCommit(root, mine, payload, stop) && stop) {` (:151), add:

```js
        // docs/03-decisions/2026-11-05-away-entrance.md: what this task waits
        // for, read by the band, the Pane and the phone. Written before the ask
        // goes out; a write that fails costs the summary, never the ask.
        if (hit) {
            try { registry.setStopped(root, payload.session_id, hit, command); } catch (e) { /* housekeeping */ }
        }
```

8. Run `node --test tests/guard-preanswer.test.js tests/guard.test.js`; all pass. Commit `feat: hard stop records stopped on the entry`.

## Task 3: mod — Bash 與 PowerShell 的硬停 ask 交給人

**Files:**
- Modify: `hooks/mod.ts` — `GATE_PREFIX` 旁加 `STOP_PREFIX`、`PERSON_TOOLS`；`personDecides` 認兩個前綴；`tool.check` 的 matcher 改成 `{ tool: PERSON_TOOLS }`（:45-48）
- Test: `tests/mod-decider.test.js`

**Interfaces:**
- Consumes: `lib/guard.js` 原始碼裡的 `const STOP_PREFIX = 'fankeel: this task\'s gates are pre-answered';`（Task 2），測試讀原始碼、mod 寫字面值
- Produces: `export const STOP_PREFIX`、`export const PERSON_TOOLS = ['Agent', 'Bash', 'PowerShell']`；`personDecides(out)` 對兩種前綴的 ask 回 `{ ...out, decider: 'person' }`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. In `tests/mod-decider.test.js`, replace `checkHook` (:13-18) and the first test (:22-26) with:

```js
async function checkHooks() {
    const { register } = await load();
    const found = [];
    register((name, matcher, fn) => { if (name === 'tool.check') found.push({ matcher, fn }); });
    return found;
}
const checkHook = async () => (await checkHooks())[0];

const STOP = "fankeel: this task's gates are pre-answered (task.js preanswer), so `push` waits for a person — git push. Approve it if you are here; if not, it waits until you are.";

test('mod registers one tool.check, matched one-of PERSON_TOOLS: Agent, Bash, PowerShell', async () => {
    const { PERSON_TOOLS } = await load();
    assert.deepEqual(PERSON_TOOLS, ['Agent', 'Bash', 'PowerShell']);
    const found = await checkHooks();
    assert.equal(found.length, 1);
    assert.deepEqual(found[0].matcher, { tool: PERSON_TOOLS });
});

test('a pre-answered hard stop\'s ask on Bash leaves with decider person', async () => {
    const { fn } = await checkHook();
    const core = { decision: 'ask', reason: STOP, hook: 'PreToolUse' };
    const out = await fn({}, { tool: 'Bash', input: { command: 'git push' } }, async () => core);
    assert.deepEqual(out, { decision: 'ask', reason: STOP, hook: 'PreToolUse', decider: 'person' });
});

test('STOP_PREFIX is the one lib/guard.js opens a hard stop with', async () => {
    const { STOP_PREFIX } = await load();
    assert.equal(STOP_PREFIX, "fankeel: this task's gates are pre-answered");
    const src = fs.readFileSync(path.join(__dirname, '..', 'lib', 'guard.js'), 'utf8');
    assert.ok(src.includes("const STOP_PREFIX = 'fankeel: this task\\'s gates are pre-answered';"), 'lib/guard.js no longer defines ' + JSON.stringify(STOP_PREFIX));
});
```

2. Run `node --test tests/mod-decider.test.js`; the three fail (matcher is `{ tool: 'Agent' }`, no `STOP_PREFIX`).

3. In `hooks/mod.ts`, replace lines 11-23 (the `GATE_PREFIX` comment through `personDecides`) with:

```ts
// hooks/dispatch-gate.js opens every ask with these words (its `head`, :121),
// and lib/guard.js opens a pre-answered task's hard-stop ask with STOP_PREFIX;
// tests/mod-decider.test.js reads both sources for them.
export const GATE_PREFIX = 'fankeel: this is Agent call '
export const STOP_PREFIX = "fankeel: this task's gates are pre-answered"
// The tools whose ask a person answers: the Agent gate, and the two shells
// hooks/guard.js stops (its SHELL_TOOLS less Monitor, which only blocks or
// asks). A matcher array is one-of (index.d.ts MatcherValue), so one
// registration covers the three.
export const PERSON_TOOLS = ['Agent', 'Bash', 'PowerShell']

type Verdict = { decision: string; reason?: string; decider?: string; [k: string]: unknown }

// A dispatch-gate ask and a pre-answered hard stop's ask are the person's to
// answer, never the auto-mode classifier's (CC 2.1.304 decider "person"):
// with nobody to ask, the engine refuses it with the hook's reason. Every
// other verdict passes as it came.
export function personDecides(out: Verdict): Verdict {
  if (!out || out.decision !== 'ask' || typeof out.reason !== 'string') return out
  if (!out.reason.startsWith(GATE_PREFIX) && !out.reason.startsWith(STOP_PREFIX)) return out
  return { ...out, decider: 'person' }
}
```

4. In `hooks/mod.ts`, replace the `tool.check` registration (:43-48, the comment and the `on('tool.check', { tool: 'Agent' }, ...)` call) with:

```ts
  // The classic PreToolUse hooks (hooks/dispatch-gate.js, hooks/guard.js) have
  // already asked inside next(e); this only names who may answer that ask.
  on('tool.check', { tool: PERSON_TOOLS }, async ($, e, next) => {
    const out = await next(e)
    return personDecides(out as unknown as Verdict) as unknown as typeof out
  })
```

5. Run `node --test tests/mod-decider.test.js tests/mod-load.test.js tests/plugin-validate.test.js`; all pass. If the matcher type refuses an array under `tsc` or the engine's load, say so in the return rather than working around it. Commit `feat: mod marks hard-stop asks as a person's`.

## Task 4: 離開題第三選項，答到就 `leave`

**Files:**
- Modify: `lib/context.js` — `AWAY_QUESTION`（:207-215）多第三個選項，`AWAY_AUTO` 匯出
- Modify: `hooks/resume.js` — import（:28）；`leaving` 的分支（:57）
- Test: `tests/away-leaving.test.js`

**Interfaces:**
- Consumes: `registry.leave(root, sessionId, answers)`、`registry.awayAnswers(route, stage)`（Task 1）；`normaliseRoute`（lib/stages.js，resume 已 import）
- Produces: `AWAY_AUTO = '要離開，後面的站自己過'`；`AWAY_QUESTION.options[2].label === AWAY_AUTO`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Append to `tests/away-leaving.test.js`. Its `require` block gains `execFileSync` from `node:child_process`, and `AWAY_AUTO` joins `AWAY_QUESTION` in the existing context destructure:

```js
const RESUME = path.join(__dirname, '..', 'hooks', 'resume.js');
const GATEQ = { question: 'Build -> Verify | p : t', header: 'Build→Verify', multiSelect: false,
  options: [{ label: 'Go to Verify (Recommended)', description: 'a' }, { label: 'Stay in Build', description: 'b' }, { label: '暫停', description: 'c' }] };

function answered(root, label) {
  const answers = { [GATEQ.question]: 'Go to Verify (Recommended)', [AWAY_QUESTION.question]: label };
  return execFileSync(process.execPath, [RESUME], {
    input: JSON.stringify({ session_id: SID, cwd: root, tool_name: 'AskUserQuestion',
      tool_input: { questions: [GATEQ, AWAY_QUESTION] }, tool_response: { answers } }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-') }),
  });
}

test('the third answer pre-answers this stage and the later ones, and marks leaving', () => {
  const auto = AWAY_QUESTION.options[2];
  assert.equal(auto.label, AWAY_AUTO);
  assert.equal(AWAY_AUTO, '要離開，後面的站自己過');
  assert.match(auto.description, /Recommended/);
  assert.match(auto.description, /push/);
  const root = project({ stage: 'build', route: ['survey', 'design', 'plan', 'build', 'verify', 'land'] });
  answered(root, AWAY_AUTO);
  const data = registry.readSession(root, SID);
  assert.ok(Number.isFinite(data.leavingAt));
  assert.deepEqual(data.preanswer.answers, { build: 'Recommended', verify: 'Recommended', land: 'Recommended' });
});

// Passes today (setLeaving): a regression guard that the new branch leaves the old answer alone.
test('the second answer still marks leaving and pre-answers nothing', () => {
  const root = project({ stage: 'build', route: ['survey', 'build', 'verify'] });
  answered(root, '要離開，繼續做');
  const data = registry.readSession(root, SID);
  assert.ok(Number.isFinite(data.leavingAt));
  assert.equal(data.preanswer, undefined);
});
```

2. Run `node --test tests/away-leaving.test.js`; the first new test fails (`options[2]` undefined).

3. In `lib/context.js`, replace `AWAY_QUESTION` (:207-215) with:

```js
const AWAY_AUTO = '要離開，後面的站自己過';
const AWAY_QUESTION = {
    question: '接下來要離開超過 1 小時嗎？',
    header: '離開',
    multiSelect: false,
    options: [
        { label: '不離開', description: '照常：做到下一個要你決定的地方就問你' },
        { label: '要離開，繼續做', description: '我不停手，做到下一個要你決定的地方；那時先壓縮 context、不發問就停，你回來打任何字我再問那一題' },
        { label: AWAY_AUTO, description: '這站起每一站的 gate 都走標 (Recommended) 的那一項；push、刪除、merge、啟動程式仍停下等你；回來時 band 與手機列出代答過的站和停在哪' },
    ],
};
```

Keep the first two options' existing descriptions if they differ from the sketch; only the third is new. Add `AWAY_AUTO` to `module.exports` (:219) after `AWAY_QUESTION`.

4. In `hooks/resume.js` (:28), change the import to `const { AWAY_QUESTION, AWAY_AUTO } = require('../lib/context.js');`.

5. In `hooks/resume.js`, replace `if (leaving) leaving = registry.setLeaving(root, sessionId);` (:57) with:

```js
            // docs/03-decisions/2026-11-05-away-entrance.md: the third answer
            // pre-answers this stage's gate and every later one — the write
            // `task.js away` makes — so the work runs on to a hard stop.
            if (leaving && said === AWAY_AUTO) leaving = registry.leave(root, sessionId, registry.awayAnswers(normaliseRoute(mine.route), mine.stage));
            else if (leaving) leaving = registry.setLeaving(root, sessionId);
```

6. Run `node --test tests/away-leaving.test.js tests/resume.test.js tests/away-hold.test.js`; all pass. Commit `feat: 離開題第三選項預答後面每站`.

## Task 5: band 與 Pane 的回來摘要

**Files:**
- Modify: `hooks/pane-band.ts` — `awaySegs` 匯出；`bandRows` 的 `firstAt`（:143-151）在 gate 群之後插入，第一個被丟
- Modify: `hooks/pane-status.ts` — `RAILS`（:66）與 `ALARMS`（:447）加 `away`；`awayBlock` 匯出；`statusRows` 在 shells 之後、notes 之前推入
- Modify: `hooks/pane-lang.ts` — `ZH` 與 `EN` 各加六個鍵
- Test: `tests/pane-band.test.js`
- Test: `tests/pane-status.test.js`

**Interfaces:**
- Consumes: registry 欄位 `leavingAt`（number）、`preanswered`（`{ [stage]: {label, at} }`）、`stopped`（`{ kind, command, at }`，Task 1）；`say(lang, key, vars)`（pane-lang.ts）；`minutes`、`GUARD`、`INK`、`FLAG`（pane-band.ts 既有）；`row`、`title`、`record`、`cut`、`mins`（pane-status.ts 既有）
- Produces: `awaySegs(entry, now, lang) → Seg[]`；`awayBlock(entry, inner, now, lang) → Row[]`；lang 鍵 `band.away`、`band.passed`、`band.stopped`、`status.away`、`status.passed`、`status.stopped`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Append to `tests/pane-band.test.js`:

```js
test('a leaving entry opens with the away group: minutes away, the gates passed, the stop that waits', async () => {
    const m = await load();
    const left = Object.assign({}, entry, {
        leavingAt: NOW - 125 * 60000,
        preanswered: { build: { label: 'Go to Verify (Recommended)', at: NOW - 60000 }, verify: { label: 'Go to Land (Recommended)', at: NOW - 30000 } },
        stopped: { kind: 'push', command: 'git push origin main', at: NOW - 1000 },
    });
    const [first] = band(m, { entry: left, cols: 200 });
    const text = line(first);
    assert.match(text, / 離開中 125 分 /);
    assert.match(text, /代答 build verify/);
    assert.match(text, /停在 push：git push origin main/);
    assert.ok(text.indexOf('tasks') < text.indexOf('離開中'), 'the away group follows the stage groups');
    const [withGate] = band(m, { entry: left, cols: 200, gateUntil: NOW + 60000 });
    assert.ok(line(withGate).indexOf('gate') < line(withGate).indexOf('離開中'), 'and the gate group when there is one');
    const [narrow] = band(m, { entry: left, cols: 80 });
    assert.doesNotMatch(line(narrow), /離開中/, 'the first group dropped');
    const [plain] = band(m);
    assert.doesNotMatch(line(plain), /離開中/);
    const [en] = band(m, { entry: left, cols: 200, lang: 'en' });
    assert.match(line(en), / away 125 min .*passed build verify.*stopped at push: git push origin main/);
});
```

2. In `tests/pane-status.test.js`, add `away: '#ff5f5f',` to the `RAIL` fixture (:30) after `clash: '#ff5f5f',`, then append, using the file's own `load`, `NOW` and `entry` fixture:

```js
test('a leaving entry draws an away block: minutes, the gates passed, the stop that waits', async () => {
    const m = await load();
    const left = Object.assign({}, entry, { leavingAt: NOW - 7 * 60000, preanswered: { verify: { label: 'x', at: NOW } }, stopped: { kind: 'merge', command: 'git merge main', at: NOW } });
    const rows = m.statusRows({ id: 'aaaaaaaa-0000-4000-8000-000000000001', entry: left, others: [], cols: 60, room: 40, now: NOW });
    const texts = rows.map((r) => r.segs.map((s) => s.text).join(''));
    assert.ok(texts.some((t) => /離開中 7 分/.test(t)), texts.join('\n'));
    assert.ok(texts.some((t) => /代答過：verify/.test(t)));
    assert.ok(texts.some((t) => /停在 merge：git merge main/.test(t)));
    assert.equal(rows.find((r) => /離開中/.test(r.segs.map((s) => s.text).join(''))).block, 'away');
    const plain = m.statusRows({ id: 'aaaaaaaa-0000-4000-8000-000000000001', entry, others: [], cols: 60, room: 40, now: NOW });
    assert.ok(!plain.some((r) => r.block === 'away'));
});
```

3. Run `node --test tests/pane-band.test.js tests/pane-status.test.js`; the two new tests fail.

4. In `hooks/pane-lang.ts`, in `ZH` after `'band.remote': '遠端',` add:

```ts
  // docs/03-decisions/2026-11-05-away-entrance.md: the band's away group and the Pane's away block
  'band.away': ' 離開中 {n} 分 ',
  'band.passed': '代答 {s}',
  'band.stopped': '停在 {k}：{c}',
  'status.away': '離開中 {n} 分',
  'status.passed': '代答過：{s}',
  'status.stopped': '停在 {k}：{c}',
```

5. In `hooks/pane-lang.ts`, in `EN` after `'band.remote': 'remote',` add (`Word = keyof typeof ZH`, so `EN` must carry every key `ZH` does):

```ts
  'band.away': ' away {n} min ',
  'band.passed': 'passed {s}',
  'band.stopped': 'stopped at {k}: {c}',
  'status.away': 'away {n} min',
  'status.passed': 'passed: {s}',
  'status.stopped': 'stopped at {k}: {c}',
```

6. In `hooks/pane-band.ts`, above `export function bandRows`, add:

```ts
// docs/03-decisions/2026-11-05-away-entrance.md: the user said they are leaving
// (leavingAt). What ran without them (preanswered) and what waits for them
// (stopped, hooks/guard.js). After the gate group, and the first group dropped
// when the row does not fit: the Pane and the phone say the same three things.
const STOPPED_COLS = 40
export function awaySegs(entry: Entry, now: number, lang?: Lang): Seg[] {
  const since = entry.leavingAt
  if (typeof since !== 'number' || !Number.isFinite(since)) return []
  const marks = entry.preanswered && typeof entry.preanswered === 'object' ? Object.keys(entry.preanswered as Record<string, unknown>) : []
  const stopped = entry.stopped && typeof entry.stopped === 'object' ? (entry.stopped as { kind?: unknown; command?: unknown }) : null
  const segs: Seg[] = [{ text: say(lang, 'band.away', { n: minutes(now - since) }), backgroundColor: GUARD, color: INK, bold: true, gap: 2 }]
  if (marks.length) segs.push({ text: say(lang, 'band.passed', { s: marks.join(' ') }), color: GUARD, gap: 1 })
  if (stopped && typeof stopped.kind === 'string') {
    const c = [...String(stopped.command ?? '')].slice(0, STOPPED_COLS).join('')
    segs.push({ text: say(lang, 'band.stopped', { k: stopped.kind, c }), color: FLAG, bold: true, gap: 1 })
  }
  return segs
}
```

If `hooks/pane-band.ts` imports only `say` from pane-lang, add `type Lang` to that import; if `Entry` has no `leavingAt`, `preanswered` or `stopped`, read them through `(entry as Record<string, unknown>)`.

7. In `hooks/pane-band.ts`, in `bandRows`, after `const yours: Seg[] = ...` add `const away = awaySegs(entry, now, lang)`, and replace `firstAt` and the two lines after it (:143-153, from `// \`drop\` is how many` to the `for` loop) with:

```ts
  // `drop` is how many of the five droppable groups are gone: the model, then 遠端, then the stage minutes, then the wait, then tasks.
  // The away group goes before any of them: it is the one group a person who is here does not need.
  const firstAt = (drop: number, withAway: boolean): Seg[] => {
    const a = drop < 5 ? count : []
    const b = drop < 4 ? yours : []
    const c = drop < 3 ? here : []
    const r = drop < 2 ? remote : []
    const m = drop < 1 ? model : []
    const w = withAway ? away : []
    return gateUntil === null ? [...head, ...a, ...c, ...b, ...w, ...r, ...m] : [...head, ...a, ...gate, ...w, ...b, ...c, ...r, ...m]
  }
  let first = firstAt(0, true)
  if (used(first) > cols) first = firstAt(0, false)
  for (let drop = 1; drop <= 5 && used(first) > cols; drop++) first = firstAt(drop, false)
```

8. In `hooks/pane-status.ts`, in `RAILS` (:66) add `away: FLAG,` after `clash: FLAG,`; change `const ALARMS = ['clash']` (:447) to `const ALARMS = ['clash', 'away']`; then above `export function statusRows` in `hooks/pane-status.ts` add:

```ts
// docs/03-decisions/2026-11-05-away-entrance.md: three rows for someone who just
// came back — how long they were away, which gates passed on their pre-answers,
// and the hard stop that waits. An alarm: its rail on every row, never dropped.
export function awayBlock(entry: Entry, inner: number, now: number, lang?: Lang): Row[] {
  const since = entry.leavingAt
  if (typeof since !== 'number' || !Number.isFinite(since)) return []
  const marks = Object.keys(record(entry.preanswered))
  const stopped = record(entry.stopped)
  const rows: Row[] = [row('away', title('away', say(lang, 'status.away', { n: mins(now - since) })))]
  rows.push(row('away', { text: cut(`· ${say(lang, 'status.passed', { s: marks.length ? marks.join(' ') : '—' })}`, inner) }))
  if (typeof stopped.kind === 'string') rows.push(row('away', { text: cut(`· ${say(lang, 'status.stopped', { k: stopped.kind, c: String(stopped.command ?? '') })}`, inner), color: FLAG, bold: true }))
  return rows
}
```

9. In `hooks/pane-status.ts`, in `statusRows`, after `if (shells.length) blocks.push(shells)`, add:

```ts
  const away = awayBlock(entry, inner, now, lang)
  if (away.length) blocks.push(away)
```

10. Run `node --test tests/pane-band.test.js tests/pane-status.test.js tests/pane-lang.test.js tests/pane-svg.test.js`; all pass. Commit `feat: band and Pane say away, passed, stopped`.

## Task 6: 列與 mobile.json 多 `away`

**Files:**
- Modify: `lib/station.js:600-660` — session 列（:636 `notes:` 旁）多 `leavingAt`、`preanswered`、`stopped`
- Modify: `lib/mobile.js` — `awayOf(s, now)`；`rowOf`（:69-77）多 `away`
- Test: `tests/mobile-model.test.js`

**Interfaces:**
- Consumes: registry 欄位 `leavingAt`、`preanswered`、`stopped`（Task 1）
- Produces: station 列欄位 `leavingAt: number|null`、`preanswered: string[]`、`stopped: {kind, command}|null`；mobile.json 每列 `away: { since, minutes, preanswered: string[], stopped: { kind, command } | null } | null`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. In `tests/mobile-model.test.js`, in the `tasks:` test, change the pinned key list to `['attached', 'away', 'background', 'gate', 'holdUntil', 'id', 'last', 'machine', 'project', 'root', 'route', 'stage', 'state', 'task', 'updated']` and append:

```js
test('tasks: a leaving session carries away — minutes, the gates passed, the stop that waits', () => {
    const m = mobile.mobileModel(model([
        row({ sessionId: 'gone', leavingAt: NOW - 90 * 60e3, preanswered: ['build', 'verify'], stopped: { kind: 'push', command: 'git push origin main' } }),
        row({ sessionId: 'here' }),
    ]), NOW, 'ymlab-pc');
    const by = Object.fromEntries(m.tasks.map((x) => [x.id, x.away]));
    assert.deepEqual(by.gone, { since: NOW - 90 * 60e3, minutes: 90, preanswered: ['build', 'verify'], stopped: { kind: 'push', command: 'git push origin main' } });
    assert.equal(by.here, null);
});
```

2. Run `node --test tests/mobile-model.test.js`; the new test fails (`away` undefined).

3. In `lib/station.js`, beside `notes: registry.notesOf(data),` (:636) add:

```js
                // docs/03-decisions/2026-11-05-away-entrance.md: the away marks the phone's row draws.
                leavingAt: Number.isFinite(data.leavingAt) ? data.leavingAt : null,
                preanswered: data.preanswered && typeof data.preanswered === 'object' ? Object.keys(data.preanswered) : [],
                stopped: data.stopped && typeof data.stopped === 'object' && typeof data.stopped.kind === 'string' ? { kind: data.stopped.kind, command: String(data.stopped.command || '') } : null,
```

4. In `lib/mobile.js`, above `rowOf` add:

```js
// docs/03-decisions/2026-11-05-away-entrance.md: the user said they are leaving.
// What passed on their pre-answers and the hard stop that waits, or null.
function awayOf(s, now) {
    if (!Number.isFinite(s.leavingAt)) return null;
    const marks = Array.isArray(s.preanswered) ? s.preanswered : s.preanswered && typeof s.preanswered === 'object' ? Object.keys(s.preanswered) : [];
    const st = s.stopped && typeof s.stopped === 'object' && typeof s.stopped.kind === 'string' ? { kind: s.stopped.kind, command: String(s.stopped.command || '') } : null;
    return { since: s.leavingAt, minutes: Math.max(0, Math.round((now - s.leavingAt) / 60e3)), preanswered: marks, stopped: st };
}
```

5. In `lib/mobile.js`, in `rowOf`'s `Object.assign(base(root, s), { ... })` add `away: awayOf(s, now),` after `holdUntil: ...,`.

6. Run `node --test tests/mobile-model.test.js tests/mobile-data.test.js tests/station-mobile-harness-turns.test.js`; all pass. Commit `feat: mobile.json rows carry away`.

## Task 7: 手機卡片的晶片與展開列

**Files:**
- Modify: `assets/station/mobile.js:25-130` — `t` 的 ZH（:32）與 EN（:111）各三鍵
- Modify: `assets/station/mobile.js:430-620` — `chip(x)`（:439）旁加 `awayChip(x)`；`card`（:552）的 `more` 多一列，晶片列（:566）接上 `awayChip`
- Modify: `assets/station/mobile.css` — `.st.away`（:49 旁）、`.sm-away`（:396 旁）
- Read: `tests/station-mobile-resize.test.js` — `P.screen` 怎麼接 session 與展開狀態（:21-40）
- Test: `tests/mobile-away.test.js`

**Interfaces:**
- Consumes: mobile.json 每列的 `away`（Task 6 的形狀）；`P.screen(home, route, now, opts, ...)`、`P.parseRoute('#/')`、`ic(name)`、`t(key, vars)`、`esc`（assets/station/mobile.js 既有）
- Produces: 卡片 `<span class="st away">`（state 晶片旁，不取代）、`<p class="sm-away">`；t 鍵 `st.away`、`sc.away`、`sc.stop`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write `tests/mobile-away.test.js`:

```js
'use strict';
// docs/03-decisions/2026-11-05-away-entrance.md: a leaving session's card on /m
// wears an away chip and, expanded, one line — minutes, the gates passed, the stop.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const P = require('../assets/station/mobile.js');

const NOW = new Date(2026, 10, 5, 9, 0).getTime();
const APP = { mode: 'app' };
const task = (over) => Object.assign({
    id: 'aaaaaaaa-1', root: '/w', task: '人離開的流程', project: 'fankeel', stage: 'build', route: ['build', 'verify', 'land'],
    state: 'running', attached: false, background: [], last: null, holdUntil: null, updated: NOW - 60e3, gate: false, machine: 'h',
    away: { since: NOW - 125 * 60e3, minutes: 125, preanswered: ['build', 'verify'], stopped: { kind: 'push', command: 'git push origin main' } },
}, over);
const home = (tasks) => ({ host: 'h', at: NOW, gates: [], tasks, done: [] });

test('the card wears the away chip and, expanded, says minutes, passed and stopped', () => {
    const html = P.screen(home([task()]), P.parseRoute('#/'), NOW, Object.assign({}, APP, { open: { 'sc:aaaaaaaa-1': true } }));
    assert.match(html, /<span class="st away">/);
    assert.match(html, /離開 125 分 · 代答 build verify/);
    assert.match(html, /停在 push：git push origin main/);
});

test('without away the chip is the state\'s own and no away line is drawn', () => {
    const html = P.screen(home([task({ away: null })]), P.parseRoute('#/'), NOW, APP);
    assert.doesNotMatch(html, /st away/);
    assert.doesNotMatch(html, /sm-away/);
});

test('both languages carry the three keys, and the stylesheet the two classes', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'mobile.js'), 'utf8');
    for (const key of ['st.away', 'sc.away', 'sc.stop']) assert.equal((src.match(new RegExp("'" + key.replace('.', '\\.') + "':", 'g')) || []).length, 2, key);
    const css = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'mobile.css'), 'utf8');
    assert.match(css, /\.st\.away\{/);
    assert.match(css, /\.sm-away\{/);
});
```

`screen(M, R, now, ui, P)` (:1349) hands `ui` to `card(x, at, u, kind, m)` as `u`, and the card is expanded when `u.open['sc:' + x.id]` is true (:553-554): the fourth argument carries the fold state.

2. Run `node --test tests/mobile-away.test.js`; it fails (no chip, no keys).

3. In `assets/station/mobile.js`, in the ZH table beside `'home.left': '剩 {t}',` (:32) add `'st.away': '離開中', 'sc.away': '離開 {n} 分 · 代答 {s}', 'sc.stop': '停在 {k}：{c}',`; in the EN table beside `'home.left': '{t} left',` (:111) add `'st.away': 'away', 'sc.away': 'away {n} min · passed {s}', 'sc.stop': 'stopped at {k}: {c}',`.

4. In `assets/station/mobile.js`, after `chip(x)` (:439-462) add a second chip, drawn beside the state's own, and in `card` (:566) change `stwI(x.stage) + chip(x) + mtag(m, x, u)` to `stwI(x.stage) + chip(x) + awayChip(x) + mtag(m, x, u)`:

```js
    // docs/03-decisions/2026-11-05-away-entrance.md: beside the state chip while the user is away.
    function awayChip(x) { return x.away ? '<span class="st away">' + ic('clock') + t('st.away') + '</span>' : ''; }
```

5. In `assets/station/mobile.js`, in `card` (:552), after the `if (x.last && x.last.text) { ... }` block that pushes `sm-last`, add:

```js
        if (x.away) {
            more.push('<p class="sm-away">' + ic('clock') + '<span>' + esc(t('sc.away', { n: x.away.minutes, s: x.away.preanswered.length ? x.away.preanswered.join(' ') : '—' }))
                + (x.away.stopped ? ' · ' + esc(t('sc.stop', { k: x.away.stopped.kind, c: x.away.stopped.command })) : '') + '</span></p>');
        }
```

6. In `assets/station/mobile.css`, after `.st.held{...}` (:49) add `.st.away{background:var(--keel);color:var(--on-keel)}`; after the `.sm-last b` rule (:396) add `.sm-away{display:flex;gap:7px;margin:0;font-size:14px;line-height:1.6;color:var(--ink2)}.sm-away .ic{width:16px;height:16px;margin-top:3px;color:var(--muted)}`.

7. Run `node --test tests/mobile-away.test.js tests/station-mobile-resize.test.js tests/station-mobile-harness-turns.test.js`; all pass. `git add tests/mobile-away.test.js`. Commit `feat: /m card says away, passed, stopped`.

## Task 8: 決策頁與索引列（等瘦身 land）

**Files:**
- Modify: `docs/03-decisions/2026-11-05-away-entrance.md` — 新頁
- Modify: `docs/README.md` — :315 表格與 :725 清單各加一列
- Test: `tests/away-decision.test.js`

**Interfaces:**
- Consumes: none
- Produces: 決策頁，decision-shape；索引兩列

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests. 第一步：`node <plugin>/scripts/task.js show --session <id>`，若「skill 文字瘦身」仍列在 other live sessions 且 touched 含 `docs/README.md`，不動檔、回 `blocked: waits for skill-slim land`。

1. Write `tests/away-decision.test.js`:

```js
'use strict';
// docs/03-decisions/2026-11-05-away-entrance.md exists in the decision shape and
// is indexed twice.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const PAGE = path.join(__dirname, '..', 'docs', '03-decisions', '2026-11-05-away-entrance.md');

test('the decision page opens with one sentence and carries the three headings', () => {
    const text = fs.readFileSync(PAGE, 'utf8');
    assert.match(text, /^---\nstatus: decision\nlast_verified: 2026-11-05\n---/);
    assert.match(text, /\n一句話：/);
    for (const h of ['## 決定', '## 為什麼', '## 放棄了什麼']) assert.ok(text.includes('\n' + h + '\n'), h);
    assert.match(text, /task\.js away/);
    assert.match(text, /decider/);
    assert.match(text, /stopped/);
    assert.match(text, /2026-11-03-preanswered-gate\.md/);
});

test('the index names the page twice: the table and the list', () => {
    const index = fs.readFileSync(path.join(__dirname, '..', 'docs', 'README.md'), 'utf8');
    assert.equal((index.match(/03-decisions\/2026-11-05-away-entrance\.md/g) || []).length, 2);
});
```

2. Run `node --test tests/away-decision.test.js`; it fails (no page).

3. Write `docs/03-decisions/2026-11-05-away-entrance.md`:

```md
---
status: decision
last_verified: 2026-11-05
---

# 人離開的流程：一個入口（11-05）

一句話：使用者說要走，就是一個動作：`task.js away`（或 gate 上離開題的第三個答案「要離開，後面的站自己過」）一次寫 `leavingAt` 與這站起每一站的預答；硬停的 ask 由 mod 標成只有人能答，被擋的指令記成 `stopped`；band、Pane 與手機卡片從同一筆紀錄畫出「離開中多久、代答了哪幾站、停在哪等什麼」。

接在 [2026-11-03 先問完、剩下自己跑](2026-11-03-preanswered-gate.md) 之後：那次定了預答的形狀，這次定人離開的入口。來由在 task-20261104T200130 的 survey 與 design 紀錄。

## 決定

- `node scripts/task.js away [<stage>[=暫停]...] --session <id>`：沒有站名就是現在這站到路線尾每一站都走 `(Recommended)`，`land=暫停` 之類沿用 `preanswer` 的語法。邏輯在 `lib/registry.js` 的 `leave` 與 `awayAnswers`，`task.js` 只做路線檢查。
- 現在這站也預答：`hooks/gate.js` 的 `preanswerFor` 讀 `answers[stage]`，build 做到一半說要走，build 自己的 gate 也放行。11-03 寫的「只在 plan gate 問一次」仍是 plan gate 那題的規則；`away` 是另一個入口，不改那題。
- `lib/context.js` 的離開題多第三個選項；`hooks/resume.js` 答到它時呼叫同一個 `leave`。第二個選項「要離開，繼續做」不變：擱題、壓縮、回來再問。
- `hooks/mod.ts` 的 `tool.check` 對 Agent、Bash、PowerShell 各註冊一次，reason 以 `GATE_PREFIX` 或 `STOP_PREFIX`（`lib/guard.js`）開頭的 ask 標 `decider: 'person'`。
- `hooks/guard.js` 發出硬停 ask 前寫 `stopped = { kind, command, at }`（`lib/registry.js` 的 `setStopped`，指令切 120 字）；`clearAway` 在使用者下一句話連 `leavingAt`、`awayAt` 一起清。
- 回來摘要讀 `leavingAt`、`preanswered`、`stopped` 三個欄位：band 第一列 head 之後一段、Pane 一塊 `away`、/m 卡片一個晶片與展開一列。兩邊各一份 renderer，因為 mod 與 lib 不能互相 require。
- 鎖屏通知不做，留在 TODO「通知做回來，不走第三方」。

## 為什麼

- 10-21 夜的事故說明沒有形狀也會發生：使用者說「GATE 自己判斷」，controller 用 note 代答三站。11-03 給了預答，但只在 plan gate 問一次，build 做到一半要走的人沒有入口；`gate.away` 的離開題又只在 context 超過 200k 才出現。一個子命令加離開題的第三個選項，讓「我要走了」在任何一站都有同一個落點。
- 硬停回的是 `permissionDecision: 'ask'`；型別檔只說 ask 交給該 mode 的 decider，auto mode 的 decider 是分類器。dispatch-gate 已用 `decider: 'person'` 擋過一次（gate-21），硬停是同一類問題，用同一招。mod 沒載入時 ask 退回現況，符合 [2026-10-07 mod 重開](2026-10-07-mod-reopen.md) 的「沒載入必須無害」。
- 回來的人第一眼要的不是報告，是三行：哪幾站代答過、停在哪、在等什麼。前兩個欄位已有，「在等什麼」沒有存放處，所以多一個 `stopped`。

## 放棄了什麼

- 把離開做成 gate 的固定選項：會動 gate 的去重與逐字比對規則；離開題已經是 gate 上的額外一題，加一個答案就夠。
- 把離開放在 `/fankeel` 的 init 選項：只在開 task 時出現，要走的人多半在 build。
- 用 profile 常備答案：維持 10-19 的拒絕，跨 task 的代答仍不做。
- 鎖屏通知：sw.js 只快取外殼、/m 頁是輪詢，要做就是新通道，升 architectural 才做。
- 第四類硬停（spec 沒列的手段）機械檢查：沿用 11-03 的理由。

## 還沒驗的

- `decider: 'person'` 對 Bash 的 ask 在真實 auto mode 是否擋住分類器：型別檔沒有這個欄位，只有單元測試。
- host 對帶 `answers` 的 allow 是否不再顯示問題：沿用 11-03 的未驗項。
```

Check the two linked pages exist (`ls docs/03-decisions/2026-10-07-mod-reopen.md`); if the mod page has another name, link that one.

4. In `docs/README.md`, after the :315 table row for `2026-11-03-preanswered-gate.md` add the row `| 人離開的流程：一個入口（11-05）定了什麼：task.js away 一次寫 leavingAt 與現站起每站的預答，硬停的 ask 只有人能答並記 stopped，band、Pane 與手機各畫一行回來摘要；放棄了什麼 | [decisions/2026-11-05-away-entrance.md](03-decisions/2026-11-05-away-entrance.md) — *繁體中文* |`; after the :725 list line add `- [人離開的流程：一個入口（11-05）：task.js away 一次預答現站起每站，硬停交給人，回來摘要三行](03-decisions/2026-11-05-away-entrance.md)`.

5. Run `node --test tests/away-decision.test.js tests/docs-index.test.js tests/docs.test.js`; all pass (drop a name that is not a file). `git add tests/away-decision.test.js docs/03-decisions/2026-11-05-away-entrance.md`. Commit `docs: 人離開的流程決策頁`.

## Task 9: `task.js away`、進站規則一句與欄位說明（等瘦身 land）

**Files:**
- Modify: `scripts/task.js:800-1900` — `openingLines`（:806-830）每站印 `away:` 一行；`cmdPreanswer`（:1778）之後加 `cmdAway`；`COMMANDS`（:1847）加 `away`；`USAGE` 的 `preanswer` 行（:1887）下加 `away` 行；`cmdTask`（:1134）與 `cmdDown`（:1402）多清三個欄位
- Modify: `lib/stages.js:630-660` — `PREANSWER_HOLD`（:640）旁加 `AWAY_RULE` 與 `awayRule(taskScript, sessionId)`，匯出
- Modify: `docs/90-agent/reference/registry.md:25-35` — :31 那列加 `stopped` 與 `leave` 的寫入者
- Read: `tests/task-preanswer.test.js` — `task()` 與 `refused()` 的寫法
- Test: `tests/task-away.test.js`

**Interfaces:**
- Consumes: `registry.leave`、`registry.awayAnswers`、`registry.PREANSWER_STOPS`（Task 1）；`normaliseRoute`、`FULL_ROUTE`、`PREANSWER_RECOMMENDED`（lib/stages.js）；`PAUSE`（lib/handoff.js:253）；`requireSession`、`fail`、`NL`（scripts/task.js 既有）
- Produces: `task.js away` 印 `fankeel — away: build=Recommended verify=Recommended land=Recommended` 與 `hard stops while set: push, delete, merge, launch`；`awayRule(taskScript, sessionId) → string`，`start`、`task`、`stage` 的進站輸出每站帶 `away: ...` 一行

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests. 第一步：`node <plugin>/scripts/task.js show --session <id>`，若「skill 文字瘦身」仍列在 other live sessions 且 touched 含 `scripts/task.js`，不動檔、回 `blocked: waits for skill-slim land`。

1. Write `tests/task-away.test.js`:

```js
'use strict';
// docs/03-decisions/2026-11-05-away-entrance.md: `task.js away` is the one
// entrance for a user who is leaving — leavingAt and this stage's and every
// later gate's pre-answer in one write; `task` and `down` clear the away marks.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const ROOT = path.join(__dirname, '..');
const TASK = path.join(ROOT, 'scripts', 'task.js');
const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';

function task(dir, args) {
    const cfg = path.join(dir, 'cfg');
    return execFileSync(process.execPath, [TASK, ...args, '--root', dir, '--claude-dir', cfg],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
}
const entry = (dir) => JSON.parse(fs.readFileSync(path.join(dir, '.fankeel', 'sessions', MINE + '.json'), 'utf8'));
const refused = (fn, re) => assert.throws(fn, (e) => re.test(String(e.stdout)));

test('away with no stage pre-answers this stage and every later one, and marks leaving', () => {
    const dir = tmp('fankeel-away-');
    task(dir, ['start', '--session', MINE, '--task', 'x', '--route', 'survey,build,verify,land']);
    task(dir, ['stage', 'build', '--session', MINE]);
    const out = task(dir, ['away', '--session', MINE]);
    assert.match(out, /^fankeel — away: build=Recommended verify=Recommended land=Recommended$/m);
    assert.match(out, /^hard stops while set: push, delete, merge, launch$/m);
    const e = entry(dir);
    assert.ok(Number.isFinite(e.leavingAt));
    assert.deepEqual(e.preanswer.answers, { build: 'Recommended', verify: 'Recommended', land: 'Recommended' });
    assert.equal(e.preanswer.at, e.leavingAt);
});

test('away with stages takes preanswer\'s syntax, and refuses a stage off the route', () => {
    const dir = tmp('fankeel-away-');
    task(dir, ['start', '--session', MINE, '--task', 'x', '--route', 'survey,build,verify,land']);
    const out = task(dir, ['away', 'verify', 'land=暫停', '--session', MINE]);
    assert.match(out, /^fankeel — away: verify=Recommended land=暫停$/m);
    assert.deepEqual(entry(dir).preanswer.answers, { verify: 'Recommended', land: '暫停' });
    refused(() => task(dir, ['away', 'audit', '--session', MINE]), /not on this task's route/);
    refused(() => task(dir, ['away', 'verify=Land', '--session', MINE]), /\(Recommended\) option/);
});

test('every stage entry prints the away rule with this task script and session', () => {
    const dir = tmp('fankeel-away-');
    const out = task(dir, ['start', '--session', MINE, '--task', 'x', '--route', 'survey,build']);
    assert.match(out, /^away: .*\bnode \S*task\.js away --session aaaaaaaa-0000-4000-8000-000000000001\b/m);
    assert.match(task(dir, ['stage', 'build', '--session', MINE]), /^away: /m);
    assert.doesNotMatch(out, /Pre-answered:/, 'no pre-answer yet, so PREANSWER_HOLD is absent while the away rule is there');
});

test('task and down clear leavingAt and stopped with the pre-answer', () => {
    const dir = tmp('fankeel-away-');
    task(dir, ['start', '--session', MINE, '--task', 'x']);
    task(dir, ['away', '--session', MINE]);
    const file = path.join(dir, '.fankeel', 'sessions', MINE + '.json');
    fs.writeFileSync(file, JSON.stringify(Object.assign(entry(dir), { stopped: { kind: 'push', command: 'git push', at: 1 } })));
    task(dir, ['task', 'y', '--session', MINE]);
    let e = entry(dir);
    assert.equal(e.leavingAt, undefined);
    assert.equal(e.stopped, undefined);
    assert.equal(e.preanswer, undefined);
    task(dir, ['away', '--session', MINE]);
    fs.writeFileSync(file, JSON.stringify(Object.assign(entry(dir), { stopped: { kind: 'push', command: 'git push', at: 1 } })));
    task(dir, ['down', '--session', MINE]);
    e = entry(dir);
    assert.equal(e.leavingAt, undefined);
    assert.equal(e.stopped, undefined);
});
```

Match `task()` and `refused()` to how `tests/task-preanswer.test.js` drives the script if its helper differs (`--claude-dir` or the env) — the point is the same harness.

2. Run `node --test tests/task-away.test.js`; it fails (`away` is not a command).

3. In `scripts/task.js`, after `cmdPreanswer` (:1778 onward) add:

```js
// docs/03-decisions/2026-11-05-away-entrance.md: the one entrance for a user
// who is leaving. No stage word: this stage and every later one take their
// (Recommended) option; stage words take `preanswer`'s syntax. One write
// (lib/registry.js leave): leavingAt and the pre-answers together.
function cmdAway(root, opts) {
    const id = requireSession(opts);
    const current = registry.readSession(root, id);
    if (!current || current.active !== true) fail('No active entry for this session under ' + root);
    const route = normaliseRoute(current.route) || FULL_ROUTE;
    const { PREANSWER_RECOMMENDED } = require('../lib/stages.js');
    const { PAUSE } = require('../lib/handoff.js');
    let answers = registry.awayAnswers(route, current.stage);
    if (opts.positional.length) {
        answers = {};
        for (const word of opts.positional) {
            const at = word.indexOf('=');
            const stage = (at > 0 ? word.slice(0, at) : word).trim().toLowerCase();
            const label = at > 0 ? word.slice(at + 1).trim() : PREANSWER_RECOMMENDED;
            if (!stage || !label) fail('away takes <stage> or <stage>=暫停, one per stage: ' + word);
            if (!route.includes(stage)) fail('`' + stage + '` is not on this task\'s route (' + route.join(',') + ').');
            if (label !== PREANSWER_RECOMMENDED && !PAUSE.test(label)) {
                fail('`' + word + '`: a pre-answered gate takes its (Recommended) option — give the bare stage (' + stage + ') — or a pause option (' + stage + '=暫停).');
            }
            answers[stage] = label;
        }
    }
    if (!registry.leave(root, id, answers)) fail('Could not write the entry.');
    return 'fankeel — away: ' + Object.entries(answers).map(([s, l]) => s + '=' + l).join(' ')
        + NL + 'hard stops while set: ' + registry.PREANSWER_STOPS.join(', ');
}
```

Reuse `cmdPreanswer`'s own parsing of `<stage>=<label>` and its `fail` wording where the two overlap: the refusals the test matches are `not on this task's route` and `(Recommended) option`.

4. In `scripts/task.js`, in `COMMANDS` (:1847) after `preanswer: cmdPreanswer,` add `away: cmdAway,`; in `USAGE` after the `preanswer` lines (:1887) add:

```js
    '  away [<stage>[=暫停]...]          leaving: this stage and every later gate take their',
    '                                    (Recommended) option, or the stages given; hard stops still ask',
```

5. In `scripts/task.js`, where `cmdTask` deletes `d.preanswer` and `d.preanswered` (:1134-1135) add `delete d.stopped; delete d.leavingAt; delete d.awayAt;`; where `cmdDown` deletes `d.preanswer` (:1402) add the same three.

6. `PREANSWER_HOLD` is rendered only when this stage already has a pre-answer (`preanswerRule`, lib/stages.js:641-646), and the user who says they are leaving usually has none — so the rule is its own line, printed at every stage entry. In `lib/stages.js`, after `PREANSWER_HOLD` (:640) add, and add `AWAY_RULE, awayRule,` to `module.exports`:

```js
// docs/03-decisions/2026-11-05-away-entrance.md: printed at every stage entry
// (scripts/task.js openingLines), whether or not the task is pre-answered —
// the one move a controller makes when the user says they are leaving.
const AWAY_RULE = 'When the user says they are leaving, run `node {{TASK}} away --session {{SESSION}}` — this stage and every later gate take their (Recommended) option, push, deletions, merge and launches still stop for a person. Never a note that a gate passed, and never a gate answered on their behalf.';
function awayRule(taskScript, sessionId) {
    return AWAY_RULE.split('{{TASK}}').join(taskScript).split('{{SESSION}}').join(sessionId);
}
```

Then in `scripts/task.js` `openingLines` (:819), directly after `if (pre) lines.push('', 'preanswer: ' + pre);`, add:

```js
    lines.push('', 'away: ' + require('../lib/stages.js').awayRule(__filename, id));
```

7. In `docs/90-agent/reference/registry.md` (:31), after the clause ending `(\`docs/03-decisions/2026-11-03-preanswered-gate.md\`)` add: `; \`task.js away\` and the 離開 question's third answer (\`hooks/resume.js\`) for \`leavingAt\` and \`preanswer\` together (\`leave\` in \`lib/registry.js\`); \`hooks/guard.js\` for \`stopped\` (\`{kind, command, at}\`, \`setStopped\`), cleared with the away marks (\`docs/03-decisions/2026-11-05-away-entrance.md\`)`.

8. Run `node --test tests/task-away.test.js tests/task-preanswer.test.js tests/stages-preanswer.test.js tests/stage-entry-context.test.js tests/source.test.js`; all pass (drop a name that is not a file). `git add tests/task-away.test.js`. Commit `feat: task.js away — 人離開的入口`.

## Task 10: `gate.away` 說明與 profile 表（等瘦身 land）

**Files:**
- Modify: `lib/profile.js:50-70` — `gate.away` 的 `desc`（:59）
- Modify: `docs/01-guide/profile.md` — 由 `scripts/profile-table.js` 重產
- Test: `tests/away-docs.test.js`

**Interfaces:**
- Consumes: `KEYS` (lib/profile.js), `scripts/profile-table.js`
- Produces: `gate.away` desc 留 `答要離開就繼續做到下一個要你決定的地方`，並提到第三個選項；`docs/01-guide/profile.md` 的 gate.away 列同步

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests. 第一步：`node <plugin>/scripts/task.js show --session <id>`，若「skill 文字瘦身」仍列在 other live sessions，不動檔、回 `blocked: waits for skill-slim land`（它的 worktree 改了 `docs/01-guide/profile.md`）。

1. In `tests/away-docs.test.js`, inside the first test (:13-17) after the `doesNotMatch` line add:

```js
  // docs/03-decisions/2026-11-05-away-entrance.md: the third answer, named where the key is described.
  assert.match(desc, /答「要離開，後面的站自己過」/);
  assert.match(desc, /task\.js away/);
```

2. Run `node --test tests/away-docs.test.js`; it fails (no third answer in the desc).

3. In `lib/profile.js` (:59), change `gate.away`'s `desc` to: `'context 超過 200k 時，gate 對要離開的人怎麼辦：off 不管、hint 提示先 /compact、ask 多問一題，答要離開就繼續做到下一個要你決定的地方，在那裡先壓縮再停；答「要離開，後面的站自己過」就把這站起每一站都預答（同 task.js away），硬停仍等人'`.

4. Run `node scripts/profile-table.js` from the repository root so `docs/01-guide/profile.md` carries the new row; `git diff --stat docs/01-guide/profile.md` shows only that row changed (the working tree already had other edits to this page from the slim session — if the diff shows more than the gate.away row, stop and say so).

5. Run `node --test tests/away-docs.test.js tests/profile-table.test.js tests/profile.test.js`; all pass (drop a name that is not a file). Commit `docs: gate.away 說明補第三個選項`.

## Coverage

| promise | task |
|---|---|
| `node task.js away [<stage>[=暫停]...] --session <id>`：沒有站名就是現在這站到路線結尾每一站都走 `(Recommended)`；`land=暫停` 之類沿用 `preanswer` 的語法。 | Task 9 |
| 邏輯放 `lib/registry.js` 新函式 `leave(projectRoot, sessionId, answers)`：一次 `update` 同時寫 `leavingAt` 與 `preanswer` | Task 1 |
| 現在這站也預答：`preanswerFor` 讀 `answers[mine.stage]`，所以 build 做到一半說要走，build 自己的 gate 也放行。 | Task 1（`awayAnswers` 從現站起）、Task 8（決策頁） |
| `lib/context.js` 的 `AWAY_QUESTION` 加第三個選項「要離開，後面的站自己過」；`hooks/resume.js` 答到它時呼叫同一個 `leave`。 | Task 4 |
| 進站規則一句話：使用者說要走，controller 跑 `task.js away`，不用 `note` 代答。 | Task 9（`AWAY_RULE`，每站進站都印，不只已預答時） |
| `inject.js` 的 `clearAway` 不變：使用者回來打字就清 `leavingAt`、`awayAt`、`stopped`；`preanswer` 留著 | Task 1 |
| `lib/guard.js` 匯出 `STOP_PREFIX`（`fankeel: this task's gates are pre-answered`），`preanswerStop` 用它開頭。 | Task 2 |
| `hooks/mod.ts` 的 `tool.check` matcher 從 `Agent` 擴到 `Agent`、`Bash`、`PowerShell`；`personDecides` 認 `GATE_PREFIX` 或 `STOP_PREFIX` | Task 3 |
| `hooks/guard.js` 發出硬停 ask 時，呼叫 `registry.setStopped(root, id, { kind, command: 前 120 字, at })` | Task 2 |
| mod 沒載入時：ask 照現況交給 mode 的 decider，決策頁寫明 | Task 8 |
| 三個介面讀同三個欄位：`leavingAt`（離開多久）、`preanswered`（哪幾站代答過）、`stopped`（停在哪等什麼）。 | Task 5、Task 6、Task 7 |
| band：`hooks/pane-band.ts` 第一列在 gate 群之後加一段 | Task 5（gate 群之後、第一個被丟，照 design） |
| Pane：`hooks/pane-status.ts` 加一列 `away`，同三件事，`notes` 之上 | Task 5 |
| 手機：`lib/mobile.js` 的 `mobileModel` 每個 session 多一個 `away`；`assets/station/mobile.js` 的 `card` 加晶片，展開區多一行 | Task 6（`away` 欄位）、Task 7（state 晶片旁多一支，展開列） |
| 字樣跟 `ui.lang` 走，兩邊各一份 renderer，因為 mod 與 lib 不能互相 require；驗證時比對兩邊對同一筆紀錄列出的站名一致。 | Task 5（pane-lang 兩表）、Task 7（mobile.js 兩表）；verify 站以一筆真紀錄跑 `bandRows` 與 `mobileModel` 比對站名 |
| 新決策頁 `docs/03-decisions/2026-11-05-away-entrance.md` | Task 8 |
| `docs/90-agent/reference/registry.md` 加 `stopped` 與 `leave` 的寫入者 | Task 9 |
| `lib/profile.js` 的 `gate.away` 說明文字補第三個選項 | Task 10（連 `docs/01-guide/profile.md` 重產） |
| 不改任何 SKILL.md：瘦身任務加了大小上限與 rationale 檢查。 | 全部（Global Constraints） |
| proves: `tests/mod-decider.test.js` 新測試，Bash 的 `tool.check` 帶 `decider:'person'` | Task 3 |
| proves: `tests/task-away.test.js`，build 站的 entry 跑 `task.js away` 後 `leavingAt` 有值且 `preanswer.answers` 是 `{build,verify,land}` | Task 9 |
| proves: `tests/guard-preanswer.test.js`，硬停後紀錄有 `stopped.kind === 'push'` | Task 2 |
| proves: artefact 一列：同一筆紀錄，band 列出的代答站名與 mobile.json 的 `away.preanswered` 相同 | Task 5 與 Task 6 的測試用同一組 `preanswered: {build, verify}`；verify 站補真紀錄的比對 |
