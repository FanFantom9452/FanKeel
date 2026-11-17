---
status: design-intent
last_verified: 2026-11-18
---

# E ask：沒有任務時 /fankeel-ask 開一個 ask entry Implementation Plan

**Goal:** 沒有 active 任務的 session 跑 /fankeel-ask 時，第一步用 `judge.js open` 寫一個只有 `ask` 一站的 entry，讓面板有東西可展開、`judge.js record` 有 entry 可存檔，且 controlled-stage guard 不擋 commit；已有任務時不動。
**Architecture:** `lib/stages.js` 匯出常數 `ASK`（站名與類名都是 `ask`），`CLASSES` 不動（理由見 notes 第 1 條）。`scripts/judge.js` 多一個動詞 `open`，用 `registry.replace` 寫 entry，形狀照 hooks/inject.js:147 的 init entry 再加 `stage/class/task`。`skills/fankeel-ask/SKILL.md` 的第 1 步先跑它，`Not a defect` 表 :37 那列改寫。面板那一半（`hooks/pane.ts` 的 `look()`）是 P2 的。
**Tech Stack:** Node >=22.13（`package.json` engines），CommonJS，`node:test`，不加依賴。
**Spec:** [../todo/entry-9.md](../todo/entry-9.md)
**Planned at:** 20fa06391

## Global Constraints

- 沒有 CLAUDE.md；慣例取自現有檔：`scripts/judge.js` 與 `lib/stages.js` 用 4 格縮排、`'use strict'`、單引號；測試檔用 `node:test` 加 `node:assert/strict`，暫存目錄一律從 `tests/tmp.js` 拿（`tmp(prefix)`），不自己 `mkdtemp`。
- `package.json`：`engines.node >=22.13`，`private: true`，沒有 dependencies，這組不加任何套件。
- `tests/skill-size.test.js:27`：`skills/fankeel-ask/SKILL.md` 上限 9800 bytes；HEAD 20fa06391 時是 9793 bytes，只剩 7 bytes。Task 2 的改動淨增 2 bytes（量過：9795）。
- `tests/route.test.js:222`：`Object.keys(CLASSES)` 必須恰好是 `['spike', 'bounded', 'architectural']`，所以 `ask` 不進 `CLASSES`。
- `tests/skills.test.js:1154-1156`：SKILL.md 必須原樣含 `judge.js record --session <id> --brief <path> --transcript <session>/subagents/agent-<id>.jsonl --slug <slug> --model <m>`；`tests/judge.test.js:197-201` 要 `html: <path>`、`plain:`、`judge.js html`、``then a `## 白話` ``——Task 2 不碰這些句子。
- `lib/skills.js:50` `acceptedFlags()` 直接讀 `scripts/judge.js` 的 `OPTIONS` 字面表；SKILL.md 裡寫在 judge.js 那行的旗標都要在表裡。`open` 只用 `--session` 與 `--root`，表不改。
- commit 訊息格式（`.fankeel/profile.json` 的 `commit.format`）：`^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`。
- implementer 只跑自己的測試檔：`node --test tests/judge-ask-entry.test.js`，不跑全套。
- 這組只改 `scripts/judge.js`、`lib/stages.js`、`skills/fankeel-ask/SKILL.md`、`tests/judge-ask-entry.test.js`；`hooks/guard.js`、`scripts/task.js`、`hooks/pane.ts` 只讀。

## Risks

- ask entry 是 `active: true`，每個讀 active entry 的鉤子都會把它當任務——Task 1——先確認三處：`controlling('ask', …)` 對 `stage.agents: all` 也回 false（`lib/profile.js:250` 把 `all` 展成 `FULL_ROUTE`，裡面沒有 `ask`），`positionIn(undefined, 'ask')` 回 `null`（`lib/stages.js:562-566`，所以 render 不印第幾站），`lib/render.js:108` 對不在 `CLASSES` 的 class 不印說明。三條都由 Task 1 的測試鎖住前兩條；第三條只讀不測。
- 「之後開正式任務由任務接手」要改 `scripts/task.js:594` 與 `:1582`，那個檔屬於 D——Task 1 不碰——寫在 `2026-11-18-todo-sweep-e-ask-notes.md` 第 2 條，含要改的兩行與測試；沒落地前 ask entry 會讓 `task.js start` 拒絕。
- SKILL.md 只剩 7 bytes——Task 2——改完先跑 `node --test tests/skill-size.test.js` 再 commit。

## Task 1: `judge.js open` 與 `ASK` 常數

**Files:**
- Modify: `lib/stages.js` — 在 `classForRoute` 之後加 `ASK` 常數，並加進 `module.exports`
- Modify: `scripts/judge.js` — 新動詞 `open`，`main()` 分派它，usage 多一行
- Read: `lib/registry.js` — `readSession(root, id)`、`replace(root, id, data)`、`rootFor({ cwd, session })`
- Read: `lib/live.js` — `liveConfigDir()`、`liveHostId()`
- Read: `hooks/inject.js` — :143-148 init entry 的欄位，ask entry 照抄
- Read: `hooks/guard.js` — :220-231 shell 寫檔的 controlled-stage 規則、:280-292 Edit/Write 的同一規則
- Read: `tests/guard.test.js` — :89-99 跑鉤子的方式、:599-602 寫 profile 的方式、:742-753 拒絕訊息
- Read: `tests/tmp.js` — 測試的暫存目錄
- Test: `tests/judge-ask-entry.test.js`

**Interfaces:**
- Consumes: none
- Produces: `node <plugin>/scripts/judge.js open --session <id> [--root <dir>]`——沒有 active entry（或只有 `stage: 'init'` 且沒有 task 的 entry）時寫 `{ active: true, stage: 'ask', class: 'ask', task: '', configDir?, host?, started, updated }`，印 `judge.js: opened ask entry for <id 前 8 字>`，exit 0；已有 active entry 時不寫，印 `judge.js: <task，空的話印 stage> is active — nothing opened`，exit 0；沒有 `--session` exit 1。`lib/stages.js` 匯出 `ASK = { stage: 'ask', class: 'ask', means: string }`。

**Dispatch:** implementer, sonnet

Steps:

1. Write the failing test. 新檔 `tests/judge-ask-entry.test.js`：

In `tests/judge-ask-entry.test.js`, the whole file:

```js
'use strict';

// entry-9: /fankeel-ask in a session with no task opens an `ask` entry, so the
// Pane has an entry to open on and judge.js record has one to file against,
// and the controlled-stage guard never holds for it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const { ASK, CLASSES, FULL_ROUTE, controlling, positionIn } = require('../lib/stages.js');
const tmp = require('./tmp.js');

const JUDGE = path.join(__dirname, '..', 'scripts', 'judge.js');
const GUARD = path.join(__dirname, '..', 'hooks', 'guard.js');
const A = 'aaaaaaaa-1111-2222-3333-444444444444';

function judge(root, args, input) {
    try {
        return { out: execFileSync(process.execPath, [JUDGE, ...args, '--root', root], { encoding: 'utf8', input, env: { ...process.env, CLAUDE_CONFIG_DIR: tmp('fankeel-ask-cfg-') } }), code: 0 };
    } catch (e) {
        return { out: String(e.stdout || ''), code: e.status };
    }
}

function guard(root, payload) {
    const env = { ...process.env, CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-ask-cfg-') };
    return execFileSync(process.execPath, [GUARD], { input: JSON.stringify(payload), encoding: 'utf8', env });
}

function agentsAll(root) {
    fs.mkdirSync(path.join(root, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'all' }));
}

test('ASK names one stage and one class, and neither is a stage CLASSES or a route knows', () => {
    assert.equal(ASK.stage, 'ask');
    assert.equal(ASK.class, 'ask');
    assert.ok(ASK.means.length > 30);
    assert.equal(CLASSES.ask, undefined);
    assert.equal(FULL_ROUTE.includes('ask'), false);
    assert.equal(positionIn(undefined, ASK.stage), null);
    assert.equal(controlling(ASK.stage, { 'stage.agents': FULL_ROUTE.slice() }), false);
});

test('open with no entry writes the ask entry and says so', () => {
    const root = tmp('fankeel-ask-');
    const r = judge(root, ['open', '--session', A]);
    assert.equal(r.code, 0, r.out);
    assert.equal(r.out.trim(), 'judge.js: opened ask entry for aaaaaaaa');
    const e = registry.readSession(root, A);
    assert.equal(e.active, true);
    assert.equal(e.stage, 'ask');
    assert.equal(e.class, 'ask');
    assert.equal(e.task, '');
    assert.ok(Date.parse(e.started) > 0);
    assert.equal(e.updated, e.started);
});

test('open over an init entry with no task replaces it, as task.js start does', () => {
    const root = tmp('fankeel-ask-');
    const stamp = new Date().toISOString();
    registry.replace(root, A, { stage: 'init', active: true, started: stamp, updated: stamp });
    const r = judge(root, ['open', '--session', A]);
    assert.equal(r.code, 0, r.out);
    assert.equal(registry.readSession(root, A).stage, 'ask');
});

test('open beside an active task touches nothing', () => {
    const root = tmp('fankeel-ask-');
    const stamp = new Date().toISOString();
    registry.replace(root, A, { task: 'pick a colour', stage: 'design', route: ['survey', 'design'], active: true, started: stamp, updated: stamp });
    const file = path.join(root, '.fankeel', 'sessions', A + '.json');
    const before = fs.readFileSync(file);
    const r = judge(root, ['open', '--session', A]);
    assert.equal(r.code, 0, r.out);
    assert.equal(r.out.trim(), 'judge.js: pick a colour is active — nothing opened');
    assert.deepEqual(fs.readFileSync(file), before);
});

test('a second open in the same session leaves the ask entry as it was', () => {
    const root = tmp('fankeel-ask-');
    judge(root, ['open', '--session', A]);
    const r = judge(root, ['open', '--session', A]);
    assert.equal(r.code, 0, r.out);
    assert.equal(r.out.trim(), 'judge.js: ask is active — nothing opened');
});

test('open with no --session exits 1 and writes nothing', () => {
    const root = tmp('fankeel-ask-');
    assert.equal(judge(root, ['open']).code, 1);
    assert.equal(fs.existsSync(path.join(root, '.fankeel', 'sessions')), false);
});

test('record files against an ask entry, with stage ask and an empty task', () => {
    const root = tmp('fankeel-ask-');
    judge(root, ['open', '--session', A]);
    fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
    fs.writeFileSync(path.join(root, 'docs', 'README.md'), '# docs\n\n## Judgements\n\n| question | record |\n|---|---|\n');
    fs.writeFileSync(path.join(root, 'brief.md'), '# Which ramp?\n\noptions: a, b\n');
    fs.writeFileSync(path.join(root, 'answer.md'), 'pick: b\nwhy: fewer stops\n');
    const r = judge(root, ['record', '--session', A, '--brief', path.join(root, 'brief.md'), '--answer', path.join(root, 'answer.md'), '--slug', 'ramp']);
    assert.equal(r.code, 0, r.out);
    const dir = path.join(root, 'docs', 'judgements');
    const text = fs.readFileSync(path.join(dir, fs.readdirSync(dir).find((f) => f.endsWith('-ramp.md'))), 'utf8');
    assert.ok(text.includes('stage: ask'));
    assert.ok(text.includes('task: ""'));
});

test('the controlled-stage guard lets a write and a commit through on an ask entry, with every stage handed off', () => {
    const root = tmp('fankeel-ask-');
    judge(root, ['open', '--session', A]);
    agentsAll(root);
    for (const command of ['sed -i s/a/b/ x.js', 'git commit -m "docs: x"']) {
        const out = guard(root, { session_id: A, cwd: root, tool_name: 'Bash', tool_input: { command } });
        assert.ok(!out.includes('controlled stage'), command + ': ' + out);
    }
    const edit = guard(root, { session_id: A, cwd: root, tool_name: 'Write', tool_input: { file_path: path.join(root, 'notes.md'), content: 'x' } });
    assert.ok(!edit.includes('controlled stage'), edit);
});

test('the same guard does hold a build entry, so the test above can tell', () => {
    const root = tmp('fankeel-ask-');
    const stamp = new Date().toISOString();
    registry.replace(root, A, { task: 't', stage: 'build', active: true, started: stamp, updated: stamp });
    agentsAll(root);
    const out = guard(root, { session_id: A, cwd: root, tool_name: 'Bash', tool_input: { command: 'sed -i s/a/b/ x.js' } });
    assert.ok(out.includes('build is a controlled stage'), out);
});
```

2. Run it and watch it fail:

```
node --test tests/judge-ask-entry.test.js
```

預期：`ASK` 是 `undefined`，第一條就丟；`open` 落到 usage，exit 1。

3. Write `ASK` into `lib/stages.js`.

In `lib/stages.js`, directly above `function normaliseRoute(route) {` (line 544), insert:

```js
// entry-9 (docs/90-agent/judgements/2026-11-17-six-fixes-design.md, item 6b):
// what `judge.js open` writes for a /fankeel-ask with no task. Not a class in
// CLASSES — tests/route.test.js holds those to three, and `task.js start
// --class` must not take it — and `ask` is no stage in STAGES, so no
// stage.agents list can name it and hooks/guard.js never calls it controlled.
const ASK = {
    stage: 'ask',
    class: 'ask',
    means: 'one /fankeel-ask in a session with no task: the entry the Pane and judge.js record read; a task started later replaces it.',
};

```

In `lib/stages.js`, in the `module.exports` line (line 922), replace `FULL_ROUTE, CLASSES, byName,` with:

```js
FULL_ROUTE, CLASSES, ASK, byName,
```

4. Write `open` into `scripts/judge.js`.

In `scripts/judge.js`, below `const seen = require('../lib/seen.js');` (line 21), add:

```js
const live = require('../lib/live.js');
const { ASK } = require('../lib/stages.js');
```

In `scripts/judge.js`, directly above `// The answers the person gave AskUserQuestion` (line 283), add:

```js
// entry-9: /fankeel-ask opens this before its brief. With no active entry the
// session gets one of a single stage, `ask`, shaped like hooks/inject.js's init
// entry: the Pane opens on it and record files against it. An init entry with
// no task is replaced, as task.js start replaces it; any other active entry is
// a task already running, and is left exactly as it is.
function open(opts) {
    if (!opts.session) fail('--session <id> is required: the entry is this session\'s.');
    const root = opts.root ? path.resolve(opts.root) : registry.rootFor({ cwd: process.cwd(), session: opts.session });
    const mine = registry.readSession(root, opts.session);
    const initOnly = Boolean(mine) && mine.stage === 'init' && !mine.task;
    if (mine && mine.active === true && !initOnly) return 'judge.js: ' + (mine.task || mine.stage) + ' is active — nothing opened';
    const stamp = new Date().toISOString();
    const data = {
        active: true, stage: ASK.stage, class: ASK.class, task: '',
        configDir: live.liveConfigDir() || undefined, host: live.liveHostId() || undefined,
        started: stamp, updated: stamp,
    };
    if (!registry.replace(root, opts.session, data)) fail('judge.js: could not write the ask entry for ' + opts.session + ' under ' + root);
    return 'judge.js: opened ask entry for ' + opts.session.slice(0, 8);
}

```

In `scripts/judge.js`, in `main()`, replace `    if (verb === 'followup') return followup(opts);` with:

```js
    if (verb === 'followup') return followup(opts);
    if (verb === 'open') return open(opts);
```

In `scripts/judge.js`, in `main()`'s usage string, replace `\njudge.js html <judgement.md>');` with:

```js
\njudge.js html <judgement.md>\njudge.js open --session <id> [--root <dir>]');
```

5. Run it and watch it pass:

```
node --test tests/judge-ask-entry.test.js
node --test tests/judge.test.js tests/route.test.js
```

第二行是既有的兩個檔，確認 `record` 與 `CLASSES` 沒被動到。

6. Commit:

```
git add lib/stages.js scripts/judge.js tests/judge-ask-entry.test.js
git commit -m "feat(judge): open an ask entry when /fankeel-ask has no task (entry-9)"
```

## Task 2: /fankeel-ask 第一步先開 entry

**Files:**
- Modify: `skills/fankeel-ask/SKILL.md` — :37 `Not a defect` 那列改寫；:49 第 1 步先跑 `judge.js open`
- Read: `tests/skill-size.test.js` — :27 的 9800 bytes 上限
- Test: `tests/judge-ask-entry.test.js`

**Interfaces:**
- Consumes: `node <plugin>/scripts/judge.js open --session <id> [--root <dir>]`（Task 1）
- Produces: none

**Dispatch:** implementer, sonnet

Steps:

1. Write the failing test.

In `tests/judge-ask-entry.test.js`, append at the end of the file:

```js
test('/fankeel-ask opens the entry in step 1 and no longer says a missing task is refused', () => {
    const skill = fs.readFileSync(path.join(__dirname, '..', 'skills', 'fankeel-ask', 'SKILL.md'), 'utf8');
    assert.match(skill, /^1\. \*\*Run `node <plugin>\/scripts\/judge\.js open --session <id>`, then write the brief\*\*/m);
    assert.match(skill, /^\| An `ask` entry with no task on it \| Step 1 opened it so the Pane opens and record files; a later task takes it over\. \|$/m);
    assert.doesNotMatch(skill, /refuses to file against a session with no active entry/);
});
```

2. Run it and watch it fail:

```
node --test tests/judge-ask-entry.test.js
```

3. Write the two edits.

In `skills/fankeel-ask/SKILL.md`, replace line 37 (`| No active task, and this refused | … the refusal names the session and the registry root. |`) with:

```md
| An `ask` entry with no task on it | Step 1 opened it so the Pane opens and record files; a later task takes it over. |
```

In `skills/fankeel-ask/SKILL.md`, replace `1. **Write the brief first**, to` at the start of line 49 with:

```md
1. **Run `node <plugin>/scripts/judge.js open --session <id>`, then write the brief**, to
```

其餘字一個不動：量過，兩處改完是 9795 bytes，上限 9800。

4. Run it and watch it pass:

```
node --test tests/judge-ask-entry.test.js tests/skill-size.test.js tests/skills.test.js tests/judge.test.js
```

5. Commit:

```
git add skills/fankeel-ask/SKILL.md tests/judge-ask-entry.test.js
git commit -m "docs(ask): open an ask entry before the brief (entry-9)"
```

## Coverage

| promise | task |
|---|---|
| 新 session、沒有 fankeel 任務時跑 /fankeel-ask：要依情況展開面板。 | Task 1（entry）、Task 2（第一步）；面板展開是 P2 的 `look()` |
| 已經在 fankeel 任務中又跑 /fankeel-ask：不再自動開面板。 | Task 1（`open beside an active task touches nothing`） |
| /fankeel-ask 第一步，在沒有 active entry 時開一個只有 `ask` 一站的 entry。 | Task 1、Task 2 |
| 派出判官時，面板就要展開，不要等到 record。 | Task 2（open 在第 1 步、派判官之前）；畫面是 P2 |
| 已有任務時不動作。 | Task 1 |
| 之後這個 session 開正式任務，就由任務接手這個 entry。 | struck — 要改 `scripts/task.js:594`、`:1582`，屬於 D；改法與測試在 2026-11-18-todo-sweep-e-ask-notes.md 第 2 條 |
| station 清單要不要顯示這種 entry，會碰到 station-ui，那部分等 A 收尾。 | struck — 規格自己延後，這組不做 |
| record 存檔成功，之後 commit 不會被 controlled-stage guard 擋下。 | Task 1（record 與 guard 兩條測試） |
