---
status: design-intent
last_verified: 2026-11-06
---

# brief 與注入 Implementation Plan

**Goal:** 子代理與 brain 的 brief 在 `BRIEF_MAX` 內裝得下 build 站專屬規則與第二位審查，task 行過長時被截短而不是整份存成檔；hook 層補上短版退回全文的測試，mockup 工具列送出的 tune 請求在 gate 問答期間被注入、且 `tune.js wait` 不再吐出別頁的舊請求。
**Architecture:** `lib/render.js` 的 `fit()` 在丟光 facts、answers、touched 之後加最後一步，截短 task 行並指向 `task.js show`；這一步先做，build 站才有餘裕收下從 `agents/fankeel-brain.md` 搬進 `renderBrainBrief` 的 worktree 規則與新加的第二位審查規則。tune 這邊新增 `lib/tunenote.js`（`ownRows` 依目前 serve 過濾請求、`pendingNote` 組出注入行），`scripts/tune.js` 的 `wait` 用前者，`hooks/inject.js` 與 `hooks/resume.js` 用後者。
**Tech Stack:** Node >=22.13（`package.json` engines）、`node:test`；不新增依賴。
**Spec:** [../records/task-20261106T132155/survey.md](../records/task-20261106T132155/survey.md)

## Global Constraints

- 本 repo 沒有 CLAUDE.md；慣例在 `CONTRIBUTING.md`：`lib/` 是純函式、不 require `scripts/` 或 `hooks/`；每個 hook 在每條路徑都 exit `0`（錯誤也是）；每個 export 的名字要有 importer；新測試檔要先 `git add` 才進得了 `tests/source.test.js`。
- 測試指令：`node --test <檔>`（`package.json` 的 `test` 為 `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`）。派出去的 implementer 只跑自己的測試檔，不跑全套（`scripts/ledger.js` FOOTER：`Run only your own test command, never the full suite.`）。
- `BRIEF_MAX = 9500`（`lib/render.js:836`）。Claude Code 的 SubagentStart additionalContext 上限是 10,000 字元，超過就存成檔、brain 不開（`lib/render.js:821-835` 的註解，2026-10-09 實測：9,950 內嵌、10,050 存檔）。
- 長度一律以 `sizeAtReference()` 量，`REFERENCE_ROOT = 59`（`lib/render.js` 的 `REFERENCE_ROOT`）；worktree 的外掛路徑較長，不能讓它移動結果。
- `fit()` 目前的丟棄順序：舊 context facts → 舊 already-answered 行（`ANSWERED_MAX = 6`）→ 較早的 touched 路徑；本 plan 只在其後加一步，不改前三步。
- `RETURN_CAP = 3000`（`lib/render.js`，`RETURN_RULES[0]` 的數字來源）；`BLOCK_CAP = 2400` 是每輪 `render()` 區塊的上限，本 plan 的注入行接在區塊之外，不進 `render()`。
- 計畫檔 `**Files:**`：`Modify:` 最多 3 項（`FILE_CAP`），讀取總行數不得超過 `READ_CAP = 1500`（`lib/plantasks.js:387`），所以大檔寫成 `path:a-b`。
- 測試檔縮排：`tests/brief.test.js` 與新的 brief 測試用 2 格；`tests/inject-machine.test.js` 與 tune 相關測試用 4 格；沿用被改檔案現有的縮排。
- 規則文字是每次派工都付的成本；能用程式保證的不再加規則句（`docs/90-agent/judgements/2026-11-06-retro-all-decision-todos.md` 的 pick 句）。本 plan 的 brain-3 是例外：6 個 build run 的 brain 都漏了 skill 裡的同一條規則，判決 `2026-11-06-controller-vs-brain.md` 要求抬進 brief。
- 每個 task 結束以 `todo.js done <id> --sha <sha>` 關自己的條目（`scripts/todo.js` usage：`done <id> --sha <sha> [--session <id>] [--disposition done] [--record <text> --commits <sha,sha>]`）。

## Risks

- 三條 BRIEF_MAX 相關條目（brief-9、brain-3、brain-2）互相吃餘裕 — Task 1、Task 2 — 開工前的實測（2026-11-06，`hooks/brief.js` 渲染 `fankeel:fankeel-brain`，59 字元 reference root，無 context.md）：裸 brief build 7417、plan 7962、design 7939、land 7321；task 行 1483 字元時 build 8901、plan（983 字元）8946、plan（1100 字元）9063。Task 2 新增三行共 1298 字元，裸 build 變約 8715。順序因此是 Task 1（截短 task 行，給所有站一個保險閥）先於 Task 2；Task 2 的測試把裸 build brief 釘在 9000 以內，超過時縮短新文字，不調高上限。
- brain-2 沒有搬走 `## On a build stage` 的 commit 檔那一條（約 1488 字元）— Task 2 — 把它也搬進 brief 會讓裸 build 超過 9500（7417 + 1298 + 1488 > 9500），所以這一條留在 agent 檔；只搬 Job 段裡 worktree／ready／conflict／kept／rev-parse 那一大段。條目的完成條件寫「commit 檔與 worktree 規則」，這裡只做 worktree 半邊，commit 檔那一條的搬移作為已量過後的決定記在 Task 2 的 commit 訊息，條目 brain-2 不關，Task 2 把它的本文縮到只剩 commit 檔那一半並留 ready。
- brain-3 條目寫「或由 scripts/ledger.js 的 brief footer 帶上」— Task 2 — `scripts/ledger.js` 的 FOOTER 只給被派出的 implementer，implementer 不派 reviewer；第二位審查是 brain 的動作，所以放在 `renderBrainBrief` 的 build 區塊，不改 `scripts/ledger.js`。
- inject-7 條目說斷言「含 TODO wanted」— Task 3 — 實測缺 `started` 時 `renderMachine` 與 `render` 都算不出 controller 規則（`handoffPath` 回 null），退回的全文是一般規則（含 `Never end a stage silently`，不含 `TODO wanted`），所以斷言改成這個標記加上「不是短版」；開工先跑一次確認。
- 新 `lib/tunenote.js` 的 `ownRows` 在 static serve 用 `serve.json` 的 `dir` 判斷請求屬於目前頁面，proxy serve 沒有檔案可比，視為全部屬於 — Task 4、Task 5 — 若 `serve.json` 對應的 server 已死，佇列仍會被提醒；`pendingNote` 因此只看 24 小時內（沿用 `TAKEN_TTL_MS`）的 queued 請求。
- 兩個 hook 會多讀兩個小檔 — Task 5 — hook 的 `timeout` 是 5 秒，讀 `.fankeel/build/tune/queue.jsonl` 與 `serve.json` 都在 try 內，任何失敗只回空字串。
- 本組不改任何他組 files 欄內的檔：`.claude-plugin/plugin.json`（H 組）不動，post-AskUserQuestion 的注入走 plugin.json 已註冊的 `hooks/resume.js`；`scripts/ledger.js` 不動；`lib/tune.js` 不動（`scripts/tune.js` 屬本組的 mockup-tune-1，index 的 files 欄列的是 `lib/tune.js`，實際改動落在新檔 `lib/tunenote.js`）。none cross-group.

## Task 1: fit() 最後一步截短 task 行（brief-9）

**Files:**
- Modify: `lib/render.js:722-940` — `fit()` 加 `cutTask`、兩個 `fit(...)` 呼叫傳 `task`、BRIEF_MAX 註解補一句
- Modify: `tests/brief.test.js:1085-1160` — plan 半邊改回 1483 字元、over-cap 測試改成會被截短
- Test: `tests/brief-task-cut.test.js`

**Interfaces:**
- Consumes: none
- Produces: `fit(lines, { ctx, answeredDir, touchedAt, claims, sessionId, task })` — 多一個可省略的 `task`（字串）；超過 `BRIEF_MAX` 且前三步都做完時，第一行的 task 尾端被換成 ` … (full task: node <PLUGIN_ROOT>/scripts/task.js show --session <id>)`，保留至少 `TASK_FLOOR = 400` 字元

**Dispatch:** implementer, sonnet — plan 帶了全部程式碼；轉錄加測試。

1. Write the failing test. Create `tests/brief-task-cut.test.js`:

```js
'use strict';

// docs/90-agent/todo/brief-9.md: fit() dropped every fact, answer and touched
// path and still left a plan brain brief over BRIEF_MAX when the task line
// itself ran past ~1100 characters. The last step cuts the task line's tail.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const { sizeAtReference, BRIEF_MAX } = require('../lib/render.js');
const mkTmp = require('./tmp.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'brief.js');
const SESSION = 'aaaaaaaa-0000-4000-8000-000000000001';

function briefOf(stage, agentType, taskLen) {
  const root = mkTmp('fankeel-taskcut-');
  fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
  fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': ['build', 'plan'], 'model.lang': '繁體中文' }));
  fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SESSION + '.json'), JSON.stringify({
    task: 'rework the ramp: ' + 'x'.repeat(taskLen),
    claims: ['statusline.ps1', 'statusline.sh'],
    stage,
    active: true,
    started: '2026-09-19T09:30:12.345Z',
    updated: new Date().toISOString(),
  }));
  const out = execFileSync(process.execPath, [HOOK], {
    input: JSON.stringify({ session_id: SESSION, cwd: root, hook_event_name: 'SubagentStart', agent_id: 'a1', agent_type: agentType }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: mkTmp('fankeel-cfg-') }),
  });
  return JSON.parse(out).hookSpecificOutput.additionalContext;
}

test('a stage agent brief over the cap with nothing else left to drop has its task line cut and pointed at task.js show', () => {
  for (const stage of ['build', 'plan']) {
    const text = briefOf(stage, 'fankeel:fankeel-brain', 2500);
    assert.ok(sizeAtReference(text) <= BRIEF_MAX, stage + ' brief is ' + sizeAtReference(text) + ' at the reference root');
    const first = text.split('\n')[0];
    assert.ok(first.startsWith('FANKEEL — you are the stage agent for: rework the ramp: ' + 'x'.repeat(400)), 'the task keeps its first 400 characters');
    assert.match(first, /… \(full task: node \S+\/scripts\/task\.js show --session aaaaaaaa-0000-4000-8000-000000000001\) @ /);
    assert.ok(first.length < 2500, 'the task line was cut');
  }
});

test('a plain subagent brief is cut the same way', () => {
  const text = briefOf('build', 'Explore', 9800);
  assert.ok(sizeAtReference(text) <= BRIEF_MAX, 'reader brief is ' + sizeAtReference(text));
  assert.match(text.split('\n')[0], /^FANKEEL — you are a subagent of: rework the ramp: x+ … \(full task: node /);
});

test('a task that fits is left whole', () => {
  const text = briefOf('plan', 'fankeel:fankeel-brain', 600);
  assert.ok(text.split('\n')[0].includes('x'.repeat(600)));
  assert.doesNotMatch(text, /full task:/);
});
```

2. Run `node --test tests/brief-task-cut.test.js` and watch the first two tests fail (the brief is over the cap, no `full task:` note).
3. In `lib/render.js`, directly after `shrink()` and before `fit()` (the `// \`ctx\` is what pushContext returned` comment), add:

```js
// The last step of `fit`, and the only one that shortens text a person wrote:
// the task line's tail goes, past TASK_FLOOR characters, once every fact,
// answer and touched path is already gone and the brief is still over the cap
// (docs/90-agent/todo/brief-9.md: a 1,548-character task left a plan brain
// brief at 9,965). The registry entry still holds the whole task.
const TASK_FLOOR = 400;
function cutTask(out, task, sessionId) {
    if (!task || size(out) <= BRIEF_MAX) return out;
    const at = out[0].lastIndexOf(task);
    if (at < 0) return out;
    const note = ' … (full task: node ' + PLUGIN_ROOT + '/scripts/task.js show --session ' + sessionId + ')';
    const keep = Math.max(TASK_FLOOR, task.length - (size(out) - BRIEF_MAX) - sizeAtReference(note));
    if (keep + note.length >= task.length) return out;
    const next = out.slice();
    next[0] = out[0].slice(0, at) + task.slice(0, keep) + note + out[0].slice(at + task.length);
    return next;
}
```

4. In `lib/render.js`, in `fit()`, change the signature and the final `return out;` of the function:

```js
function fit(lines, { ctx, answeredDir, touchedAt, claims, sessionId, task }) {
```

and in `lib/render.js` replace the function's last two lines (`    return out;` then `}`, just before `const clip = `) with:

```js
    return cutTask(out, task, sessionId);
}
```

5. In `lib/render.js`, change both calls — in `renderBrainBrief` (`return fit(lines, { ctx, answeredDir, touchedAt, claims, sessionId: mine.sessionId }).join('\n');` after the `(agent type: fankeel-brain)` line) and in `renderBrief` (the same text after the `(agent type: ' + agentType + ')'` line) — to:

```js
    return fit(lines, { ctx, answeredDir, touchedAt, claims, sessionId: mine.sessionId, task: taskOf(data) }).join('\n');
```

6. In `lib/render.js`, in the BRIEF_MAX comment, replace the line `// touched paths; nothing else. Measured at the 59-character reference root` with:

```js
// touched paths, then the task line's tail past TASK_FLOOR; nothing else.
// Measured at the 59-character reference root
```

7. In `tests/brief.test.js`, in the test at line 1112, change `[['plan', 983], ['build', 1483]]` to `[['plan', 1483], ['build', 1483]]`, and replace the comment line `// The plan brain's brief overflows from a 1,100-character task (fit() never shortens the task line; TODO brief-9), so its half stops at 1,000.` with `// A task line past what fits is cut by fit()'s last step (tests/brief-task-cut.test.js).` Rename the test to `a build brain brief and a plan brain brief with a 1500-character task stay within BRIEF_MAX, naming any facts they dropped`.
8. In `tests/brief.test.js`, in the test at line 1142 (`a brief over the cap at the floor keeps one touched path ...`), replace the assertion `assert.ok(text.length > BRIEF_MAX, 'the fixture must still be over the cap at the floor: ' + text.length);` with:

```js
  assert.ok(text.length <= BRIEF_MAX, 'the task line is the last thing cut: ' + text.length);
  assert.match(text, /full task: node /);
```

and change its comment line `// the most recent path. Claude Code will save this one to a file; what the` through `// test pins is that fit() went as far as it can, and no further.` to say the task line's tail is the last thing to go.
9. Run `node --test tests/brief-task-cut.test.js` then `node --test tests/brief.test.js` and watch both pass.
10. Run `node F:/ymlab/fankeel-dist/scripts/todo.js done brief-9 --sha <the commit's sha>` after committing `fix: fit cuts a task line that alone overflows the brief`.

## Task 2: build 站專屬規則與第二位審查進 renderBrainBrief（brain-2、brain-3）

**Files:**
- Modify: `lib/render.js:722-730` — build 區塊加三行
- Modify: `agents/fankeel-brain.md:26-52` — Job 段的 worktree／ready／conflict／kept／rev-parse 句改成指向 brief
- Modify: `docs/90-agent/todo/brain-2.md` — 本文縮到只剩 commit 檔那一半，加一行日期說明
- Test: `tests/brief.test.js` — 905-925 行：原本對 agent 檔斷言的 worktree 規則改成對 build brief 斷言
- Test: `tests/brief-build-rules.test.js`

**Interfaces:**
- Consumes: Task 1 的 `fit()` 保險閥（`TASK_FLOOR`）；`renderBrainBrief` 的 build 區塊與其 `lines`
- Produces: build 站 brain brief 多三行，開頭依序是 `  - what you send:`、`  - worktrees:`、`  - second review:`；其他站沒有

**Dispatch:** implementer, sonnet — 文字與測試都在 plan 裡，轉錄加量測；改動 agent 檔的 oldString 要逐字對。

1. Write the failing test. Create `tests/brief-build-rules.test.js`:

```js
'use strict';

// docs/90-agent/todo/brain-2.md and brain-3.md: the build-only worktree rules
// and the second-reviewer rule live in the build brain's brief, not in the
// agent file every stage reads.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const { sizeAtReference } = require('../lib/render.js');
const mkTmp = require('./tmp.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'brief.js');
const SESSION = 'aaaaaaaa-0000-4000-8000-000000000001';

function briefFor(stage) {
  const root = mkTmp('fankeel-buildrules-');
  fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
  fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': [stage] }));
  fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SESSION + '.json'), JSON.stringify({
    task: 'rework the colour ramp', claims: ['statusline.ps1'], stage, active: true,
    started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(),
  }));
  const out = execFileSync(process.execPath, [HOOK], {
    input: JSON.stringify({ session_id: SESSION, cwd: root, hook_event_name: 'SubagentStart', agent_id: 'a1', agent_type: 'fankeel:fankeel-brain' }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: mkTmp('fankeel-cfg-') }),
  });
  return JSON.parse(out).hookSpecificOutput.additionalContext;
}

const AGENT = fs.readFileSync(path.join(__dirname, '..', 'agents', 'fankeel-brain.md'), 'utf8').replace(/\s+/g, ' ');

test('the build brain brief carries the worktree rules and the second-review rule', () => {
  const build = briefFor('build');
  assert.match(build, /^ {2}- what you send: what `ledger\.js --plan <f> ready --worktree` lists/m);
  assert.match(build, /run `git rev-parse HEAD` yourself and tell each implementer, before its first edit, to run `git reset --hard <that sha>` in its own worktree/);
  assert.match(build, /a task's commit-file block opens with `worktree <path>`/i);
  assert.match(build, /`conflict <paths>` \(or `<paths>: conflict <paths>`\): send that task once more, fresh, on the new HEAD, without asking; conflicting twice stops the build/);
  assert.match(build, /`kept <path> — <why>` after a range means the worktree stayed/);
  assert.match(build, /^ {2}- second review: when a reviewer's first round returns anything but `clean` \(a render reviewer anything but `ship`\), send one more `fankeel:fankeel-reviewer` in its `## Verify` mode/m);
  assert.match(build, /only what it marks `CONFIRMED` or `PLAUSIBLE` goes to the implementer/);
});

test('no other stage brief carries them', () => {
  for (const stage of ['survey', 'design', 'plan', 'verify', 'audit', 'land']) {
    const text = briefFor(stage);
    assert.doesNotMatch(text, /ready --worktree|git reset --hard <that sha>|second review:|CONFIRMED/, stage);
  }
});

test('the agent file no longer holds the build-only worktree paragraph, and keeps the refusal', () => {
  assert.doesNotMatch(AGENT, /git reset --hard <that sha>/);
  assert.doesNotMatch(AGENT, /`kept <path> — <why>` after a range/);
  assert.doesNotMatch(AGENT, /ready --worktree/);
  assert.match(AGENT, /Do not run `git worktree` or open a worktree yourself/);
  assert.match(AGENT, /On build, what you send is what `ledger\.js ready` lists/);
});

test('the bare build brain brief stays under 9000 at the reference root, leaving room for the task line and facts', () => {
  const size = sizeAtReference(briefFor('build'));
  assert.ok(size <= 9000, 'bare build brief is ' + size + '; shorten the new lines rather than raise this');
});
```

2. Run `node --test tests/brief-build-rules.test.js` and watch it fail (the lines are not in the brief; the agent file still holds the paragraph).
3. In `lib/render.js`, in `renderBrainBrief`'s `if (stage === 'build') {` block, directly after the `workflow script:` line, add:

```js
        // brain-2 / brain-3: build-only rules that used to sit in agents/fankeel-brain.md, read by every stage, plus the second review the skill names and six build brains skipped.
        lines.push('  - what you send: what `ledger.js --plan <f> ready --worktree` lists (two tasks sharing a file may run at once); run it again each time a task is recorded complete and send what it newly lists in that same response, every implementer with `isolation: "worktree"`.');
        lines.push('  - worktrees: before you dispatch, run `git rev-parse HEAD` yourself and tell each implementer, before its first edit, to run `git reset --hard <that sha>` in its own worktree: the Agent tool bases a new worktree on `origin/main`, which this repository never pushes, so it can be many commits stale. A task\'s commit-file block opens with `worktree <path>`, the path its Agent result names. A reply `conflict <paths>` (or `<paths>: conflict <paths>`): send that task once more, fresh, on the new HEAD, without asking; conflicting twice stops the build, with the paths in your handoff. `kept <path> — <why>` after a range means the worktree stayed: name it in your handoff.');
        lines.push('  - second review: when a reviewer\'s first round returns anything but `clean` (a render reviewer anything but `ship`), send one more `fankeel:fankeel-reviewer` in its `## Verify` mode with the brief path, the pinned range and the whole findings list in one dispatch, before any fix round; only what it marks `CONFIRMED` or `PLAUSIBLE` goes to the implementer.');
```

4. In `agents/fankeel-brain.md`, in the Job paragraph, replace this exact text (it starts at `On build, what you send is what` on line 31 and ends with `against what you just read.` on line 49):

```md
On build, what you send is what
`ledger.js ready` lists: run it again each time a task is recorded complete and
send what it newly lists in that same response — run it as
`ledger.js --plan <f> ready --worktree` (there two tasks sharing a file may
run at once), and send every implementer with
`isolation: "worktree"`: the commit file's first line is `into <path>`, the main
tree the cherry-pick lands on, and its task's block opens with
`worktree <path>`, the path its Agent result names. A reply `conflict <paths>`
(or `<paths>: conflict <paths>`) for a task: send it once more, fresh, on the
new HEAD, without asking; the same task conflicting
twice stops the build, with the paths in your handoff. A
`kept <path> — <why>` after a range means the worktree stayed: name it in your
handoff. A task whose Dispatch line
reads `user` is never listed and never yours. Before you dispatch, run
`git rev-parse HEAD` yourself and tell every worktree-isolated implementer,
before its first edit, to run `git reset --hard <that sha>` in its own
worktree — the Agent tool's `isolation: "worktree"` bases a new worktree on
`origin/main`, and this repository is never pushed, so a worktree's HEAD can
be many commits stale against what you just read.
```

with, in `agents/fankeel-brain.md`:

```md
On build, what you send is what `ledger.js ready` lists; your brief's
`what you send`, `worktrees` and `second review` lines say how, and the
commit file's first line is `into <path>`, the main tree the cherry-pick lands
on (`## On a build stage`).
```

5. In `tests/brief.test.js`, in the test at line 907, replace the four `assert.match(brainRules(), ...)` lines that follow `const build = briefFor('build');` (the `worktree <path>`, `ready --worktree`, `conflict <paths>` and `kept <path>` ones) with:

```js
  assert.match(build, /a task's commit-file block opens with `worktree <path>`/);
  assert.match(build, /ready --worktree` lists \(two tasks sharing a file may run at once\)/);
  assert.match(build, /`conflict <paths>` \(or `<paths>: conflict <paths>`\): send that task once more, fresh, on the new HEAD, without asking; conflicting twice stops the build/);
  assert.match(build, /`kept <path> — <why>` after a range means the worktree stayed/);
```

and delete the two file assertions that no longer hold: the `ready --worktree` one (`assert.match(file, /\`ledger\\.js --plan <f> ready --worktree\`/);`) and the multi-line `rev-parse HEAD` one (the last `assert.match(file, ...)` of that test, ending `origin\/main/s`). Keep `isolation: "worktree"` and `Do not run \`git worktree\``.
6. Run `node --test tests/brief-build-rules.test.js tests/brief.test.js` and watch both pass. If the 9000 test is red, shorten the new lines in step 3 and the matching regexes; do not raise 9000.
7. Run `node scripts/docs-check.js` and confirm no new finding on `agents/fankeel-brain.md`.
8. Commit `feat: build brain brief carries the worktree rules and the second-review rule`. In the commit body say the commit-file bullet stayed in the agent file because moving it breaks the 9500 cap (bare build 7417 + 1298 + 1488).
9. Narrow `docs/90-agent/todo/brain-2.md` instead of closing it. Its body (from `## 來源` on) becomes only the commit-file half: keep `## 來源` and `## 怎樣算完成`, rewrite `## 要變成什麼` to say only the `## On a build stage` commit-file bullet of `agents/fankeel-brain.md` (about 1488 characters) still has to move, and append this line to the body:

```md
2026-11-06：worktree 那一半已在 task 搬進 renderBrainBrief（tests/brief-build-rules.test.js）。commit 檔那一半沒搬：裸 build brief 實測 7417，加已搬三行 1298 約 8715，再加 1488 就超過 BRIEF_MAX 9500；要先縮短 brief 其他固定文字再搬。
```

Leave `state: ready`; do not run `todo.js done brain-2`. Run `node scripts/todo-check.js` and confirm the entry still passes (body at least 200 characters).
10. Close only brain-3:

```
node F:/ymlab/fankeel-dist/scripts/todo.js done brain-3 --sha <the commit's sha>
```

## Task 3: 短版回 null 的 hook 測試（inject-7）

**Files:**
- Modify: `tests/inject-machine.test.js` — 加一個測試（檔尾）
- 暫時變異（不提交、做完還原）：hooks/inject.js，見步驟 3

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, sonnet — 一個測試，程式碼在 plan 裡。

1. In `tests/inject-machine.test.js`, append after the last test (`the entry records the machine count the hook keeps`):

```js
// hooks/inject.js: a machine turn the hook judges short, whose short block
// renderMachine cannot compute (null), falls back to render()'s full text.
// Only the render layer was tested (tests/render-machine.test.js). Dropping
// `started` makes handoffPath, and so the controller's rules, uncomputable.
test('a machine turn whose short block cannot be computed gets the full block, not nothing', () => {
    const t = seed('build');
    say(t, 'h0', 'human', 'build it');
    assert.ok(isShort(say(t, 'p1', 'peer', PEER)), 'precondition: the turn is short while the entry is whole');
    const file = path.join(t.root, '.fankeel', 'sessions', MINE + '.json');
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    delete data.started;
    fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
    const ctx = say(t, 'p2', 'peer', PEER);
    assert.ok(ctx.includes('Never end a stage silently'), ctx);
    assert.ok(!ctx.includes('You are the controller for build'), 'not the short block');
});
```

2. Run `node --test tests/inject-machine.test.js` and watch it pass.
3. Mutation check, then restore by hand: in hooks/inject.js replace the `|| render(...)` fallback of the `const block =` statement with `|| ''`, run `node --test tests/inject-machine.test.js` and confirm the new test is red, then put the original text back and re-run it green. Nothing in hooks/inject.js is committed by this task (the tree is shared, so no `git checkout`).
4. Commit `test: hook falls back to the full block when the short one is null`, then run `node F:/ymlab/fankeel-dist/scripts/todo.js done inject-7 --sha <the commit's sha>`.

## Task 4: tune.js wait 只回本頁的請求（mockup-tune-1，前半）

**Files:**
- Modify: `lib/tunenote.js` — 新檔，先放 `ownRows`
- Modify: `scripts/tune.js:324-330` — `wait()` 的 `tick` 只在 `ownRows` 之中找 queued
- Test: `tests/tune-own.test.js`

**Interfaces:**
- Consumes: none
- Produces: `ownRows(rows, serve, cwd) → rows` — `serve` 為 `serve.json` 解析結果或 null；null、proxy（`serve.proxy` 有值）或沒有字串 `dir` 時回傳 `rows` 原樣；否則只留 `file` 解析後落在 `serve.dir` 之下的（沒有 `file` 的列保留）

**Dispatch:** implementer, sonnet — 純函式加一處呼叫，程式碼在 plan 裡。

1. Write the failing test. Create `tests/tune-own.test.js`:

```js
'use strict';
// docs/90-agent/todo/mockup-tune-1.md: `tune.js wait` returned another page's
// older request (r-0075, 2026-11-01-project-diagrams) before the page being
// served. A static serve answers for the files under its dir only.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { ownRows } = require('../lib/tunenote.js');
const tmp = require('./tmp.js');

const CLI = path.join(__dirname, '..', 'scripts', 'tune.js');

test('ownRows keeps the rows under the static serve dir and drops the others', () => {
    const rows = [{ id: 'r-1', file: 'old/a.html' }, { id: 'r-2', file: 'site/b.html' }, { id: 'r-3' }];
    const serve = { dir: path.resolve('site'), proxy: null };
    assert.deepEqual(ownRows(rows, serve, process.cwd()).map((r) => r.id), ['r-2', 'r-3']);
});

test('ownRows keeps every row for a proxy serve, no serve record or a record with no dir', () => {
    const rows = [{ id: 'r-1', file: 'old/a.html' }, { id: 'r-2', file: 'site/b.html' }];
    assert.equal(ownRows(rows, { dir: path.resolve('site'), proxy: 'http://localhost:3000/' }, process.cwd()).length, 2);
    assert.equal(ownRows(rows, null, process.cwd()).length, 2);
    assert.equal(ownRows(rows, { proxy: null }, process.cwd()).length, 2);
});

function project() {
    const cwd = tmp('fankeel-tune-own-');
    for (const d of ['site', 'old']) fs.mkdirSync(path.join(cwd, d));
    fs.writeFileSync(path.join(cwd, 'site', 'page.html'), '<main data-block="a"></main>');
    fs.writeFileSync(path.join(cwd, 'old', 'stale.html'), '<main data-block="a"></main>');
    const dir = path.join(cwd, '.fankeel', 'build', 'tune');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'serve.json'), JSON.stringify({ port: 1, dir: path.join(cwd, 'site'), proxy: null, pid: 1 }) + '\n');
    return { cwd, queue: path.join(dir, 'queue.jsonl') };
}
const row = (id, file, at) => JSON.stringify({ id, status: 'queued', page: file, file, block: 'a', note: 'x', at }) + '\n';

test('wait returns this page\'s request even when another page\'s older one comes first in the file', () => {
    const p = project();
    fs.writeFileSync(p.queue, row('r-0075', 'old/stale.html', '2026-11-01T00:00:00.000Z') + row('r-0076', 'site/page.html', '2026-11-04T00:00:00.000Z'));
    const waited = spawnSync(process.execPath, [CLI, 'wait', '--timeout', '2'], { cwd: p.cwd, encoding: 'utf8' });
    assert.equal(waited.status, 0, waited.stderr);
    assert.equal(JSON.parse(waited.stdout).id, 'r-0076');
    assert.doesNotMatch(fs.readFileSync(p.queue, 'utf8'), /"id":"r-0075","status":"taken"/);
});

test('wait with only another page\'s request in the queue times out and takes nothing', () => {
    const p = project();
    fs.writeFileSync(p.queue, row('r-0075', 'old/stale.html', '2026-11-01T00:00:00.000Z'));
    const waited = spawnSync(process.execPath, [CLI, 'wait', '--timeout', '1'], { cwd: p.cwd, encoding: 'utf8' });
    assert.equal(waited.status, 3, waited.stderr);
    assert.doesNotMatch(fs.readFileSync(p.queue, 'utf8'), /taken/);
});
```

2. Run `node --test tests/tune-own.test.js` and watch it fail (`lib/tunenote.js` does not exist).
3. Create `lib/tunenote.js`:

```js
'use strict';
// docs/90-agent/todo/mockup-tune-1.md: which tune requests belong to the
// mockup page being served now, and (Task 5) the line that tells a session
// about the ones nobody has taken.

const path = require('node:path');

// A static serve (`serve.json` carrying a `dir`) answers for the files under
// that directory; a proxy has no files to compare, so every request is its
// own. No record, or one with no `dir`, changes nothing: what `wait` did
// before. A row with no `file` is kept.
function ownRows(rows, serve, cwd) {
    if (!serve || serve.proxy || typeof serve.dir !== 'string') return rows;
    const dir = path.resolve(serve.dir);
    return rows.filter((r) => {
        if (!r.file) return true;
        const file = path.resolve(cwd || '.', r.file);
        return file === dir || file.startsWith(dir + path.sep);
    });
}

module.exports = { ownRows };
```

4. In `scripts/tune.js`, add to the requires beside `const { readBody } = require('../lib/body.js');`:

```js
const { ownRows } = require('../lib/tunenote.js');
```

and in `scripts/tune.js`, in `wait()`, replace `const next = requests().find((r) => r.status === 'queued');` with:

```js
        const next = ownRows(requests(), readObject(SERVE), process.cwd()).find((r) => r.status === 'queued');
```

5. Run `node --test tests/tune-own.test.js tests/tune.test.js tests/tune-drop.test.js` and watch all pass.
6. Commit `fix: tune wait takes only the served page's requests`. Do not close the entry yet; Task 5 does.

## Task 5: 問答期間注入待處理的 tune 請求（mockup-tune-1，後半）

**Files:**
- Modify: `lib/tunenote.js` — 加 `pendingNote`
- Modify: `hooks/inject.js:316-340` — 每個 prompt 附上 `pendingNote`
- Modify: `hooks/resume.js:25-90` — AskUserQuestion 被回答後附上 `pendingNote`
- Test: `tests/tune-pending.test.js`

**Interfaces:**
- Consumes: Task 4 的 `ownRows`（同檔）；`queueState(text)`、`TAKEN_TTL_MS`（`lib/tune.js`）；render.js 既有的 export `PLUGIN_ROOT`（Task 2 不改它）
- Produces: `pendingNote(root, pluginRoot, now) → string` — 沒有待處理請求、沒有 `serve.json` 或任何讀取失敗時回 `''`；否則回一行 `fankeel: N tune request(s) from the mockup toolbar are waiting: <id> <page> <note 前 60 字>; …`（最多列 3 筆，其餘 `… N more`），後接取走的指令

**Dispatch:** implementer, sonnet — 兩個 hook 各加一小段，程式碼在 plan 裡；hook 要在每條路徑 exit 0，所以全包 try。

1. Write the failing test. Create `tests/tune-pending.test.js`:

```js
'use strict';
// docs/90-agent/todo/mockup-tune-1.md: while an AskUserQuestion is open the
// user sends a change from the mockup toolbar; the queue sat at `queued` and
// nobody noticed. The prompt hook and the post-AskUserQuestion hook now name
// the requests waiting for the page being served.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { pendingNote } = require('../lib/tunenote.js');
const tmp = require('./tmp.js');

const INJECT = path.join(__dirname, '..', 'hooks', 'inject.js');
const RESUME = path.join(__dirname, '..', 'hooks', 'resume.js');
const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';
const NOW = Date.parse('2026-11-04T12:00:00.000Z');

function project(rows, serve) {
    const root = tmp('fankeel-tune-pending-');
    const tune = path.join(root, '.fankeel', 'build', 'tune');
    fs.mkdirSync(tune, { recursive: true });
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.mkdirSync(path.join(root, 'site'));
    fs.writeFileSync(path.join(tune, 'queue.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
    if (serve !== null) fs.writeFileSync(path.join(tune, 'serve.json'), JSON.stringify(serve || { port: 1, dir: path.join(root, 'site'), proxy: null, pid: 1 }) + '\n');
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', MINE + '.json'), JSON.stringify({
        task: 'station token chart', stage: 'design', route: ['survey', 'design', 'plan', 'build', 'verify', 'land'], active: true,
        started: '2026-11-04T09:30:12.345Z', updated: new Date().toISOString(),
    }) + '\n');
    return root;
}
const queued = (id, file, note, at) => ({ id, status: 'queued', page: file, file, block: 'a', note, at: at || '2026-11-04T11:00:00.000Z' });

test('pendingNote names the waiting requests of the served page, the note cut at 60 characters', () => {
    const long = 'session-head 超出版面 ' + 'z'.repeat(80);
    const root = project([
        queued('r-0075', 'old/diagrams.html', 'other page'),
        queued('r-0076', 'site/session-head.html', long),
        { id: 'r-0077', status: 'queued', page: 'site/b.html', file: 'site/b.html', note: 'taken one', at: '2026-11-04T11:01:00.000Z' },
        { id: 'r-0077', status: 'taken', at: '2026-11-04T11:02:00.000Z' },
    ]);
    const note = pendingNote(root, '/p', NOW);
    assert.match(note, /^fankeel: 1 tune request\(s\) from the mockup toolbar are waiting: r-0076 site\/session-head\.html session-head 超出版面 z+;? ?/);
    assert.ok(!note.includes('r-0075') && !note.includes('r-0077'));
    assert.ok(!note.includes('z'.repeat(60)), 'the note is cut at 60 characters');
    assert.ok(note.includes('node /p/scripts/tune.js wait'));
});

test('pendingNote lists three and counts the rest', () => {
    const rows = [1, 2, 3, 4, 5].map((n) => queued('r-000' + n, 'site/p.html', 'n' + n));
    const note = pendingNote(project(rows), '/p', NOW);
    assert.match(note, /^fankeel: 5 tune request\(s\)/);
    assert.match(note, /… 2 more/);
});

test('pendingNote is empty with no serve record, with nothing queued, or when the request is over a day old', () => {
    assert.equal(pendingNote(project([queued('r-1', 'site/p.html', 'x')], null), '/p', NOW), '');
    assert.equal(pendingNote(project([{ id: 'r-1', status: 'done', file: 'site/p.html', at: '2026-11-04T11:00:00.000Z' }]), '/p', NOW), '');
    assert.equal(pendingNote(project([queued('r-1', 'site/p.html', 'x', '2026-11-02T11:00:00.000Z')]), '/p', NOW), '');
    assert.equal(pendingNote(tmp('fankeel-tune-none-'), '/p', NOW), '');
});

const env = () => Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-'), FANKEEL_SERVE: 'off' });

test('the prompt hook carries the waiting request id', () => {
    const root = project([queued('r-0076', 'site/session-head.html', 'tab-overview hover')]);
    const jsonl = path.join(tmp('fankeel-tx-'), 's.jsonl');
    fs.writeFileSync(jsonl, '');
    const out = execFileSync(process.execPath, [INJECT], { input: JSON.stringify({ session_id: MINE, cwd: root, transcript_path: jsonl, prompt: 'go on' }), encoding: 'utf8', env: env() });
    assert.match(JSON.parse(out).hookSpecificOutput.additionalContext, /1 tune request\(s\) from the mockup toolbar are waiting: r-0076 site\/session-head\.html tab-overview hover/);
});

test('the hook that follows an answered AskUserQuestion carries it too', () => {
    const root = project([queued('r-0076', 'site/session-head.html', 'tab-overview hover')]);
    const out = execFileSync(process.execPath, [RESUME], {
        input: JSON.stringify({ session_id: MINE, cwd: root, hook_event_name: 'PostToolUse', tool_name: 'AskUserQuestion', tool_input: { questions: [] }, tool_response: { answers: {} } }),
        encoding: 'utf8', env: env(),
    });
    const parsed = JSON.parse(out).hookSpecificOutput;
    assert.equal(parsed.hookEventName, 'PostToolUse');
    assert.match(parsed.additionalContext, /r-0076 site\/session-head\.html tab-overview hover/);
});
```

2. Run `node --test tests/tune-pending.test.js` and watch it fail (`pendingNote` is not exported).
3. In `lib/tunenote.js`, replace the `const path = require('node:path');` line with these requires:

```js
const fs = require('node:fs');
const path = require('node:path');
const { queueState, TAKEN_TTL_MS } = require('./tune.js');
```

and in `lib/tunenote.js` replace `module.exports = { ownRows };` with:

```js
const NOTE_CHARS = 60;
const LISTED = 3;

// The line a session is told when the mockup toolbar sent changes nobody has
// taken: queued rows for the page now served, from the last day (the same
// age `statusOf` gives a taken row before it expires). Read from
// <root>/.fankeel/build/tune, where `scripts/tune.js` keeps both files; no
// serve record means no mockup is up and nothing is said. Any read failure is
// the empty string — a hook must not fail on it.
function pendingNote(root, pluginRoot, now) {
    try {
        const dir = path.join(root, '.fankeel', 'build', 'tune');
        const serve = JSON.parse(fs.readFileSync(path.join(dir, 'serve.json'), 'utf8'));
        const rows = queueState(fs.readFileSync(path.join(dir, 'queue.jsonl'), 'utf8'))
            .filter((r) => r.status === 'queued')
            .filter((r) => { const at = Date.parse(r.at); return !Number.isFinite(at) || now - at <= TAKEN_TTL_MS; });
        const mine = ownRows(rows, serve, root);
        if (!mine.length) return '';
        const shown = mine.slice(0, LISTED).map((r) => r.id + ' ' + (r.page || r.file || '') + ' ' + String(r.note || '').replace(/\s+/g, ' ').trim().slice(0, NOTE_CHARS));
        return 'fankeel: ' + mine.length + ' tune request(s) from the mockup toolbar are waiting: ' + shown.join('; ')
            + (mine.length > LISTED ? '; … ' + (mine.length - LISTED) + ' more' : '')
            + '. Take them with `node ' + pluginRoot + '/scripts/tune.js wait` from the project root, or tell the user they are still queued.';
    } catch (e) {
        return '';
    }
}

module.exports = { ownRows, pendingNote };
```

4. In `hooks/inject.js`, change the render import line to keep `PLUGIN_ROOT` and add beside the other requires:

```js
const { pendingNote } = require('../lib/tunenote.js');
```

then, in `hooks/inject.js`, directly before the `// Output first, side effects after.` comment, add:

```js
    // docs/90-agent/todo/mockup-tune-1.md: tune requests the mockup toolbar
    // queued while this session waited on a question.
    let tune = '';
    try {
        const note = pendingNote(root, PLUGIN_ROOT, now);
        if (note) tune = '\n' + note;
    } catch (e) { /* housekeeping */ }
```

and in `hooks/inject.js` change `additionalContext: block + (back ? '\n' + BACK : '') + queued,` to:

```js
            additionalContext: block + (back ? '\n' + BACK : '') + queued + tune,
```

5. In `hooks/resume.js`, change `const { renderResume } = require('../lib/render.js');` to:

```js
const { renderResume, PLUGIN_ROOT } = require('../lib/render.js');
const { pendingNote } = require('../lib/tunenote.js');
```

and in `hooks/resume.js`, directly before `if (leaving) {` (the `const go = ` block), add:

```js
    try {
        const tune = pendingNote(root, PLUGIN_ROOT, Date.now());
        if (tune) context = context ? context + '\n' + tune : tune;
    } catch (e) { /* housekeeping */ }
```

6. Run `node --test tests/tune-pending.test.js tests/tune-own.test.js tests/inject.test.js tests/inject-machine.test.js` and watch all pass. Run `node --test tests/render.test.js` to confirm the per-prompt block cap is unaffected.
7. Commit `feat: hooks name tune requests waiting from the mockup toolbar`, then run `node F:/ymlab/fankeel-dist/scripts/todo.js done mockup-tune-1 --sha <the commit's sha>`.

## Coverage

| promise | task |
|---|---|
| brain-2 — lib/render.js:836 BRIEF_MAX=9500，agents/fankeel-brain.md 的 worktree 段未搬 — do now（先量餘裕，與 brain-3 合併） | Task 2 |
| brain-3 — lib/render.js 與 scripts/ledger.js 無第二位 reviewer 規則 — do now | Task 2 |
| brief-9 — tests/brief.test.js:1105-1112，plan 半邊仍 983 字元 — do now | Task 1 |
| inject-7 — hooks/inject.js:324 短版 null 退回全文，無 null 測試 — do now | Task 3 |
| mockup-tune-1 — hooks/inject.js 無 tune 處理，lib/tune.js:116 有 queueState — do now | Task 4, Task 5 |
| lib/render.js — brain-2、brain-3、brief-9 共用 BRIEF_MAX，要一起量 | struck — measured in Risks (bare build 7417, plan 7962; 1483-character task 8901); order is Task 1 then Task 2 |
