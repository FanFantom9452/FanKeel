---
status: design-intent
last_verified: 2026-11-17
---

# S1 handoff：build 目錄、commit 檔名、await 交回 Implementation Plan

**Goal:** 同秒開始的兩個 session 各有自己的 build 目錄，兩份計畫的 group 1 各有自己的 commit 檔，已交回的 agent 不再讓它的 await 逾時叫醒主對話或拒掉下一個 await。
**Architecture:** 全部在 `lib/handoff.js` 這一層改：`dirFor` 在同一秒有更早開始的 session 時加上毫秒尾碼；build group brain 的 commit 檔名改取它 prompt 指名的計畫（brief 寫 `<plan>` 讓 brain 自己填，`markFiles` 從 brain 自己的 transcript 讀回同一份）；`awaitHandoff` 在 agent 交回、又沒寫新檔時以 `returned` 結束，`liveAwait` 不把交回後還沒退場的 waiter 算成活的。`scripts/await.js`、`hooks/guard.js`、`lib/render.js` 只接這幾個名字。
**Tech Stack:** Node `>=22.13`（`package.json` engines），`node:test`，沒有 npm 相依。
**Spec:** [2026-11-17-station-react-design.md](2026-11-17-station-react-design.md)
**Planned at:** e9a7cd3e7

## Global Constraints

- Node `>=22.13`（`package.json:7-9`）；`package.json` 沒有 `dependencies`，不加任何相依（CONTRIBUTING.md `## Issue first` 的 Maintenance 一條：no new dependency）。
- `lib/` 只被 `scripts/` 與 `hooks/` require，`lib/` 不 require `scripts/` 或 `hooks/`（CONTRIBUTING.md:20）。`lib/handoff.js` 也不 require `lib/render.js`：render.js 已 require 它（`lib/handoff.js:1140-1141` 的註解），所以計畫路徑由呼叫方傳進來。
- 每個 hook 每條路徑都 exit 0，包括它自己的錯（CONTRIBUTING.md:22）；`hooks/guard.js` 新加的讀取放在既有的 `try { … } catch (e) { /* housekeeping */ }` 裡。
- 測試是 `node --test tests/<file>`；每個匯出的名字都要有 importer，新測試檔要先 `git add` 才看得到（CONTRIBUTING.md:24，`tests/source.test.js`）。所以 `holder` 不再被 `scripts/await.js` 用時，從 `module.exports` 拿掉。
- 版本號只由 `scripts/version.js` 動（CONTRIBUTING.md:29）；升版與 TODO 條目的關閉在 land 做，不是本組的任務（索引第 19 行）。
- `writeAnswer(file, text)`（`lib/handoff.js:793`）與讀答案檔的函式（`answerPath`、`answersSince`、`answeredOf`）簽名不變：S2 只呼叫它們（索引 `## 共用介面` 最後一列）。`dirFor(root, data)` 的簽名也不變。
- build brain 的 brief：`BRIEF_MAX` 是 9500（`lib/render.js:878`），沒有 group 的 build brief 不超過 9000（`tests/brief-commit-rule.test.js:69`），commit 那行要符合 `/^ {2}- commit file: \S+ — you cannot commit/m`（`tests/brief-commit-rule.test.js:39`）與 `/return \`commit \S+\` and nothing else/`（`:43`）。
- 「already awaiting」的文字不改：`tests/await.test.js:405` 釘住 `await.js` 的整句，`tests/guard-await.test.js:47` 釘住 guard 的 `already awaiting <agent>`，`lib/intercepts.js:166` 把它歸成 `one-await` 規則。沒有 transcript 可讀的 waiter 照舊被當成活的（`tests/guard-await.test.js` 的 fixture 都沒有 transcript）。
- 縮排：`lib/`、`scripts/`、`hooks/` 四格；新測試檔四格，`tests/handoff-commit-stem.test.js` 沿用它自己的兩格。
- 每個 task 的實作者只跑自己的測試檔，不跑整套；整套由派工的一方在 commit 前跑（fankeel-plan `## Steps are two to five minutes`）。

## Risks

- 同一個 root 下有兩筆同秒開始、毫秒不同的 session 紀錄的既有測試 fixture，在 Task 1 後較晚那筆會拿到 `task-<stamp>-<ms>` 而不是它預期的目錄 — Task 1 — 先跑 `node --test tests/handoff.test.js tests/landlog.test.js tests/await.test.js tests/guard-await.test.js tests/brief.test.js`，全綠才寫實作以外的東西；有紅的就看是不是兩筆同秒紀錄，是的話在 return 裡點名那個測試檔（它歸 X，本組不改）。
- `hooks/pane-gate.ts:13`、`lib/intercepts.js:124`、`lib/taskcard.js:95` 自己用 `'task-' + stamp` 組名字，不經 `dirFor`；同秒較晚的那個 session 的 Pane gate 會讀到較早那個的目錄。這三個檔不在本組 owns（索引 `## 風險` 已記這個缺口）— Task 1 — 不改它們，在 return 裡點名；常見情形（一秒內只有一個 session）名字不變，所以既有目錄與這三處都照舊。
- 較晚那個 session 還沒建出 `task-<stamp>-<ms>` 目錄，較早那筆紀錄就先被 shelf 移走時，它的名字會回到不帶尾碼的 — Task 1 — 測試釘住「尾碼目錄一旦存在就留著」；沒建目錄前就翻回去是已知限制，寫在 `dirFor` 的註解裡。
- group brief 的 commit 行多了一句 `<plan>` 的說明（約 75 字元），帶 group 的 build brief 可能逼近 `BRIEF_MAX` — Task 1 — 先跑 `node --test tests/brief.test.js tests/brief-commit-rule.test.js tests/brief-group-line.test.js tests/brief-group.test.js`，改完再跑一次；超過就縮短那句，不動 `BRIEF_MAX`。
- brain 沒把 `<plan>` 換成自己的計畫名，commit 檔就寫不到 await 看的路徑 — Task 1 — `<`、`>` 在 Windows 不能當檔名，寫不出字面上的 `<plan>`；await 照舊也看 `ledgerCommitPath` 那個候選，而它現在也取 prompt 指名的計畫，所以兩個候選都對得上 prompt。
- `returned` 靠 brain 自己 transcript 裡 SubagentHandback 的成功 tool_result，與既有的 `handedBack`（`lib/handoff.js:1012`）讀同一筆；這筆要是沒寫進 subagent 的 transcript，await 就照舊等到逾時 — Task 2 — 測試用 `tests/await-handback.test.js:21-22` 同形的紀錄；行為只比現在多一種提早結束，不會更糟。
- 本 repo 已有一個以 `holder` 為名的匯出，`scripts/await.js` 是它唯一的 importer — Task 2 — 改用 `waiterOf` 後先 `grep -rn "holder" tests lib scripts hooks` 確認沒有別的 importer，才從 `module.exports` 拿掉。

## Task 1: build 目錄與 commit 檔名不撞（handoff-4、build-19）

**Files:**
- Modify: `lib/handoff.js:1-1255` — `dirFor`（`:44-49`）加同秒尾碼，新增 `startsOf`、`sameSecondSuffix`；新增 `planOfPrompt`、`planOfAgent`、`PLAN_HOLE`；`markFiles`（`:1163-1172`）先取 brain 自己 prompt 的計畫；`commitFiles`（`:806-808`）也收函式
- Modify: `lib/render.js:755-762` — build brief 的 commit 行（`:757-760`）在 group brain 用 `PLAN_HOLE`，不再用 `newestPlan`；其他區塊的寫法不動
- Modify: `scripts/await.js:80-135` — `waitFor`（`:87`、`:120-121`）的 commit 候選每次檢查都重算
- Read: `lib/landlog.js` — `fileFor(root, data)`（`:21-24`）經 `dirFor` 取 land-log 的路徑，不改
- Read: `lib/registry.js` — `sessionsDir`（`:196-202`）：紀錄在 `<root>/.fankeel/sessions/<id>.json`；`handoff.js` 不 require 它，自己組同一條路徑
- Read: `lib/json.js` — `readObject(file)`（`:13`）讀不到或不是物件時回 null
- Read: `hooks/brief.js` — `promptOfAgent`（`:75-101`）先讀 spawn 紀錄 `.fankeel/build/spawn/<agentId>.json` 的 `prompt`，`caseOfPrompt` 給 group，`renderBrief` 收 `group`（`:166`）；不改
- Read: `hooks/agent-end.js` — `:52` 呼叫 `markFiles(…, newestPlan(root, mine.started))`；`markFiles` 改後它自動取 prompt 指名的計畫，不改
- Read: `tests/await.test.js` — 參考用測試（X 擁有，索引 `## 共用介面`），只跑來確認仍綠，不改
- Read: `tests/tmp.js` — 參考用測試（X 擁有，索引 `## 共用介面`）：暫存目錄 helper，不改
- Test: `tests/handoff-dir-unique.test.js`
- Test: `tests/handoff-commit-stem.test.js`

**Interfaces:**
- Consumes: `readObject(file) → object | null`（`lib/json.js`，`lib/handoff.js:10` 已 require）
- Produces: `dirFor(root, data) → string | null`，簽名不變：一秒內只有它一個 session（或它最早）時是 `<base>/.fankeel/build/task-<YYYYMMDDTHHMMSS>`，同一個 root 下有 `started` 同一秒、字串排序更早的另一筆紀錄時是 `task-<stamp>-<ms>`（`<ms>` 是 `started` 的毫秒那一到三位），這個尾碼目錄存在後就一直是它。`started` 完全相同的兩筆（adopt 的來源與副本）共用一個目錄。
- Produces: `planOfPrompt(text: string) → string | null`：`--plan <f>.md` 優先，否則第一個 `YYYY-MM-DD-<topic>.md` 路徑、且不是 `-design.md` 或 `-index.md`；都沒有回 null。`PLAN_HOLE = '<plan>.md'`（`lib/render.js` 以 `require('./handoff.js').PLAN_HOLE` 讀）。`markFiles(root, data, mark, own, plan)` 簽名不變，`commit` 候選用 `planOfAgent(own) || plan`。`commitFiles(commit)` 的 `commit` 可以是路徑、路徑陣列或回傳它們的函式；`newestCommit(commit, since)` 與 `awaitState` 的 `o.commit` 隨之也收函式。`scripts/await.js` 的 `waitFor` 回傳的 `commit` 在有 `own` 時是 `() => string[]`。
- Produces: `lib/render.js` 只改 build brief 的 commit 行；S2 讀的既有區塊寫法不變（索引 `## 共用介面` 的 `lib/render.js`、`hooks/guard.js` 列）。`writeAnswer(file, text)` 與讀答案檔的函式不動（S2）。

**Flows:** none

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Write the failing test. In `tests/handoff-dir-unique.test.js`, write:

```js
'use strict';

// handoff-4: two sessions that start within one second got one
// `task-<stamp>` directory and one land-log between them, because dirFor kept
// `started` only to the second. The earlier keeps the plain name; the later
// gets `-<ms>`.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const { dirFor } = require('../lib/handoff.js');
const landlog = require('../lib/landlog.js');

const A = 'aaaaaaaa-0000-4000-8000-000000000041';
const B = 'aaaaaaaa-0000-4000-8000-000000000042';
const EARLY = '2026-11-16T08:04:06.120Z';
const LATE = '2026-11-16T08:04:06.870Z';

function project(records) {
    const root = tmp('fankeel-dir-unique-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    for (const [id, started] of records) {
        fs.writeFileSync(path.join(root, '.fankeel', 'sessions', id + '.json'), JSON.stringify({ active: true, stage: 'build', started }));
    }
    return root;
}
const build = (root, name) => path.join(root, '.fankeel', 'build', name).replace(/\\/g, '/');

test('two sessions started in one second get two build directories and two land-logs', () => {
    const root = project([[A, EARLY], [B, LATE]]);
    const a = dirFor(root, { started: EARLY });
    const b = dirFor(root, { started: LATE });
    assert.equal(a, build(root, 'task-20261116T080406'));
    assert.equal(b, build(root, 'task-20261116T080406-870'));
    assert.notEqual(landlog.fileFor(root, { started: EARLY }), landlog.fileFor(root, { started: LATE }));
});

test('a session alone in its second keeps the name every existing directory has', () => {
    const root = project([[A, EARLY]]);
    assert.equal(dirFor(root, { started: EARLY }), build(root, 'task-20261116T080406'));
    assert.equal(dirFor(root, { started: '2026-11-16T08:04:06Z' }), build(root, 'task-20261116T080406'), 'no milliseconds: nothing to tell apart');
});

test('an adopted copy with the very same started shares its source\'s directory', () => {
    const root = project([[A, EARLY], [B, EARLY]]);
    assert.equal(dirFor(root, { started: EARLY }), build(root, 'task-20261116T080406'));
});

test('the later session keeps its directory once it exists, after the earlier record is gone', () => {
    const root = project([[A, EARLY], [B, LATE]]);
    const b = dirFor(root, { started: LATE });
    fs.mkdirSync(b, { recursive: true });
    fs.rmSync(path.join(root, '.fankeel', 'sessions', A + '.json'));
    assert.equal(dirFor(root, { started: LATE }), b);
});

test('a root with no sessions directory, and no root, read as before', () => {
    const root = tmp('fankeel-dir-unique-bare-');
    assert.equal(dirFor(root, { started: LATE }), build(root, 'task-20261116T080406'));
    assert.equal(dirFor(null, { started: LATE }), null);
    assert.equal(dirFor(root, { started: 'garbage' }), null);
});
```

2. Run it and watch it fail:

```
node --test tests/handoff-dir-unique.test.js
```

The first test fails: `b` is `task-20261116T080406`, the same as `a`. The fourth fails the same way.

3. Write the minimal implementation. In `lib/handoff.js`, replace `function dirFor` (`:44-49`) with:

```js
// handoff-4: two sessions started within one second shared `task-<stamp>`,
// and with it every handoff and the land-log. The session whose `started`
// sorts first among this root's records in that second keeps the plain name,
// the one every existing directory already has; a later one gets
// `task-<stamp>-<ms>`, and keeps it once that directory exists, whatever
// happens to the earlier record. Two records with the very same `started` —
// an adopted task and its source — share one directory, as adopt means them
// to. A later session whose earlier neighbour is shelved before its own
// directory was ever made goes back to the plain name: a known limit.
// The records' `started` values, per sessions directory, read again only
// when that directory's mtime moves (a record added or removed).
const STARTS = new Map();
function startsOf(root) {
    const dir = path.join(root, '.fankeel', 'sessions');
    let at;
    try { at = fs.statSync(dir).mtimeMs; } catch (e) { return []; }
    const seen = STARTS.get(dir);
    if (seen && seen.at === at) return seen.starts;
    let names = [];
    try { names = fs.readdirSync(dir).filter((n) => n.endsWith('.json')); } catch (e) { names = []; }
    const starts = [];
    for (const n of names) {
        const rec = readObject(path.join(dir, n));
        if (rec && typeof rec.started === 'string') starts.push(rec.started);
    }
    STARTS.set(dir, { at, starts });
    return starts;
}

const stampOf = (started) => started.replace(/[-:]/g, '').slice(0, 15);

function sameSecondSuffix(root, build, started, stamp) {
    const ms = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.(\d{1,3})/.exec(started);
    if (!ms) return '';
    const suffix = '-' + ms[1];
    if (fs.existsSync(path.join(build, 'task-' + stamp + suffix))) return suffix;
    const earlier = startsOf(root).some((s) => s !== started && s < started && stampOf(s) === stamp);
    return earlier ? suffix : '';
}

function dirFor(root, data) {
    const started = data && typeof data.started === 'string' ? data.started : '';
    const stamp = stampOf(started);
    if (!root || !/^\d{8}T\d{6}$/.test(stamp)) return null;
    const build = path.join(baseFor(root, data), '.fankeel', 'build');
    return path.join(build, 'task-' + stamp + sameSecondSuffix(root, build, started, stamp)).replace(/\\/g, '/');
}
```

Leave the file's header comment (`:3-6`) as it is apart from one added sentence at its end, in `lib/handoff.js`:

```js
// Where a stage agent leaves its report, and where the user's answer to its
// gate is left for it. One directory per task, keyed by `started`: `task.js
// adopt` carries it over (`started: source.started`) and `task` keeps it, so a
// renamed or adopted task keeps its handoffs. docs/archive/2026-09-19-survey-brain-design.md §5.
// Two sessions in one second are told apart by `dirFor` (handoff-4).
```

4. Run it and watch it pass:

```
node --test tests/handoff-dir-unique.test.js
```

Then the neighbours named in Risks: `node --test tests/handoff.test.js tests/landlog.test.js tests/await.test.js tests/guard-await.test.js tests/brief.test.js`.

5. Write the failing test. In `tests/handoff-commit-stem.test.js`, change the require lines at the top (`:3-6`) to:

```js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { commitPath, handoffPath, markFiles, planOfPrompt, newestCommit } = require('../lib/handoff.js');
const tmp = require('./tmp.js');
```

and append at the end of `tests/handoff-commit-stem.test.js`:

```js
// build-19: the commit file follows the plan the brain was sent with, not
// newestPlan — nine plans ran at once on 11-16 and their group 1s overwrote
// one another's commit file.
test('planOfPrompt takes --plan first, else the first dated plan that is no design or index', () => {
  assert.equal(planOfPrompt('build group 1 --plan docs/plans/2026-11-10-patrol-a-guard.md'), 'docs/plans/2026-11-10-patrol-a-guard.md');
  assert.equal(planOfPrompt('build group 2: read docs/plans/2026-11-10-x-design.md, then build docs/plans/2026-11-10-patrol-b-render.md'), 'docs/plans/2026-11-10-patrol-b-render.md');
  assert.equal(planOfPrompt('build close'), null);
  assert.equal(planOfPrompt('see docs/plans/2026-11-10-x-index.md'), null);
  assert.equal(planOfPrompt(null), null);
});

function transcript(dir, id, prompt) {
  const f = path.join(dir, 'agent-' + id + '.jsonl');
  fs.writeFileSync(f, JSON.stringify({ type: 'user', message: { role: 'user', content: prompt } }) + '\n');
  return f;
}

test('two brains sent for two plans\' group 1 watch two commit files, whatever plan is newest', () => {
  const root = tmp('fankeel-commit-stem-');
  const dir = tmp('fankeel-commit-stem-agents-');
  const a = markFiles(root, DATA, { kind: 'group', group: 1 }, transcript(dir, 'a1', 'build group 1 --plan ' + A), B);
  const b = markFiles(root, DATA, { kind: 'group', group: 1 }, transcript(dir, 'b1', 'build group 1 --plan ' + B), B);
  const mine = (got) => got.commit.find((f) => /\/build-g1-[^/]+-commit\.md$/.test(f));
  assert.ok(mine(a).endsWith('/build-g1-2026-11-10-patrol-a-guard-commit.md'), a.commit.join(','));
  assert.ok(mine(b).endsWith('/build-g1-2026-11-10-patrol-b-render-commit.md'), b.commit.join(','));
  assert.notEqual(mine(a), mine(b));
  assert.ok(a.commit.some((f) => f.endsWith('/2026-11-10-patrol-a-guard/build-commit.md')), 'the ledger candidate follows the named plan too');
});

test('a prompt naming no plan falls back to the plan passed in', () => {
  const root = tmp('fankeel-commit-stem-');
  const dir = tmp('fankeel-commit-stem-agents-');
  const got = markFiles(root, DATA, { kind: 'group', group: 1 }, transcript(dir, 'c1', 'build group 1'), A);
  assert.ok(got.commit.some((f) => f.endsWith('/build-g1-2026-11-10-patrol-a-guard-commit.md')), got.commit.join(','));
});

test('newestCommit takes a function of candidates', () => {
  const dir = tmp('fankeel-commit-stem-fn-');
  const file = path.join(dir, 'build-g1-x-commit.md');
  fs.writeFileSync(file, 'x\n');
  assert.equal(newestCommit(() => [file], 0), file);
});

const HOOK = path.join(__dirname, '..', 'hooks', 'brief.js');
const SESSION = 'aaaaaaaa-0000-4000-8000-000000000043';

test('a group brain\'s brief names its commit file by the plan its prompt names, not the newest plan', () => {
  const root = tmp('fankeel-commit-stem-brief-');
  fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
  fs.mkdirSync(path.join(root, '.fankeel', 'build', 'spawn'), { recursive: true });
  fs.mkdirSync(path.join(root, 'docs', 'plans'), { recursive: true });
  fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': ['build'] }));
  fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SESSION + '.json'), JSON.stringify({
    task: 'two plans at once', claims: [], stage: 'build', active: true,
    started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(),
  }));
  fs.writeFileSync(path.join(root, 'docs', 'plans', '2026-11-10-newest-other.md'), '# other\n');
  fs.writeFileSync(path.join(root, '.fankeel', 'build', 'spawn', 'a1.json'), JSON.stringify({ prompt: 'build group 1 --plan docs/plans/2026-11-10-patrol-a-guard.md' }));
  const out = execFileSync(process.execPath, [HOOK], {
    input: JSON.stringify({ session_id: SESSION, cwd: root, hook_event_name: 'SubagentStart', agent_id: 'a1', agent_type: 'fankeel:fankeel-brain' }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-commit-stem-cfg-') }),
  });
  const brief = JSON.parse(out).hookSpecificOutput.additionalContext;
  assert.match(brief, /^ {2}- commit file: \S*\/build-g1-<plan>-commit\.md — you cannot commit\. `<plan>`: the file name, less `\.md`, of the plan your prompt names\./m);
  assert.doesNotMatch(brief, /build-g1-2026-11-10-newest-other-commit/);
});
```

6. Run it and watch it fail:

```
node --test tests/handoff-commit-stem.test.js
```

`planOfPrompt` is not a function; once it exists, the second test finds `build-g1-2026-11-10-patrol-b-render-commit.md` for brain `a1` (the passed-in newest), and the brief test finds `build-g1-2026-11-10-newest-other-commit.md`.

7. Write the minimal implementation. In `lib/handoff.js`, directly above `function markFiles` (`:1151`, before its comment block), add:

```js
// build-19: the plan a build brain was sent with, read off its dispatch
// prompt — `--plan <file>` first, else the first dated `<YYYY-MM-DD>-<topic>.md`
// path that is neither a design nor an index. Null when it names none.
const PLAN_FLAG = /--plan[=\s]+["'`]?([^\s"'`]+\.md)(?![\w.-])/;
const PLAN_PATH = /[^\s"'`()<>[\]]*\d{4}-\d{2}-\d{2}-[^\s"'`()<>[\]]+\.md(?![\w.-])/g;
function planOfPrompt(text) {
    const s = String(text || '');
    const flag = PLAN_FLAG.exec(s);
    if (flag) return flag[1];
    for (const m of s.matchAll(PLAN_PATH)) if (!/-(?:design|index)\.md$/.test(m[0])) return m[0];
    return null;
}

// The plan a brain's own transcript names on line 1, or null: no transcript
// yet, or a prompt naming none.
function planOfAgent(own) {
    if (!own || !fs.existsSync(own)) return null;
    return planOfPrompt(promptOf(own));
}

// What a build group brain's brief names in place of its plan's stem. The
// brief is written before the brain's prompt is on disk (hooks/brief.js), so
// the brain fills in the plan its prompt names, and markFiles reads the same
// one back off the brain's transcript. `<` and `>` cannot be in a file name on
// Windows, so the hole is never written as it stands.
const PLAN_HOLE = '<plan>.md';
```

In `lib/handoff.js`, change the return line of `markFiles` (`:1171`) to:

```js
    return { lap, kind, group, handoff: handoffPath(root, data, data.stage, lap, group), commit: commitCandidates(root, data, lap, group, planOfAgent(own) || plan) };
```

In `lib/handoff.js`, replace `commitFiles` and its comment (`:803-808`) with:

```js
// One or more candidate commit files, flattened and with the empty ones dropped —
// `commit` is a bare path everywhere this file predates 2026-09-23, an array
// where a caller also has a ledger-convention candidate to watch for, and a
// function returning either where the candidates can change during a wait
// (scripts/await.js: the brain's prompt names its plan once it is on disk).
function commitFiles(commit) {
    const got = typeof commit === 'function' ? commit() : commit;
    return (Array.isArray(got) ? got : [got]).filter(Boolean);
}
```

In `lib/handoff.js`, add `planOfPrompt, PLAN_HOLE` to `module.exports` (`:1255`), after `caseOfPrompt`.

In `lib/render.js`, replace `:758` (`const commit = rel(commitPath(root, data, stage, undefined, group, newestPlan(root, data.started)));`) with:

```js
        // build-19: a group brain fills in its own plan's stem. newestPlan named
        // whichever plan was touched last, another plan's when several ran at once.
        const hole = Number.isInteger(group) && group > 0;
        const commit = rel(commitPath(root, data, stage, undefined, group, hole ? require('./handoff.js').PLAN_HOLE : null));
```

In `lib/render.js`, on `:760`, change only the opening of the pushed string, `'  - commit file: ' + commit + ' — you cannot commit. Ask only when`, to the text below; everything after `Ask only when` stays as it is:

```js
        lines.push('  - commit file: ' + commit + ' — you cannot commit.' + (hole ? ' `<plan>`: the file name, less `.md`, of the plan your prompt names.' : '') + ' Ask only when
```

The require is inline because `lib/render.js:21` already destructures a dozen names from `lib/handoff.js` and this one is read on the build brief alone.

In `scripts/await.js`, replace `:87` with:

```js
    // build-19: markFiles takes the plan the brain's own prompt names over
    // newestPlan; that transcript may not be on disk yet, so the commit
    // candidates are read again on every check rather than once here.
    const fallback = newestPlan(root, data.started);
    const { lap, kind, group, handoff, commit } = markFiles(root, data, mark, own, fallback);
```

In `scripts/await.js`, in the object `waitFor` returns, change the first line (`:121`) to:

```js
        root, handoff, commit: own ? () => markFiles(root, data, mark, own, fallback).commit : commit, since, agentId, group, lap, kind, activity,
```

8. Run it and watch it pass:

```
node --test tests/handoff-commit-stem.test.js
```

Then the neighbours named in Risks: `node --test tests/brief.test.js tests/brief-commit-rule.test.js tests/brief-group-line.test.js tests/brief-group.test.js tests/await.test.js`.

9. Commit: `git add tests/handoff-dir-unique.test.js tests/handoff-commit-stem.test.js`, then the block `lib/handoff.js`, `lib/render.js`, `scripts/await.js`, `tests/handoff-dir-unique.test.js`, `tests/handoff-commit-stem.test.js`, message `fix(handoff): same-second sessions and concurrent plans no longer share a build directory or commit file (handoff-4, build-19)`.

## Task 2: 已交回的 agent 結束它的 await，也不拒下一個（await-25、await-26）

**Files:**
- Modify: `lib/handoff.js:1020-1255` — `awaitState`（`:1040-1067`）多一種 `returned`；`awaitHandoff`（`:1077-1133`）輪詢交回並在逾時前再看一次；新增 `agentTranscript`、`waiterOf`；`liveAwait`（`:1243-1253`）收第四個參數 `own`
- Modify: `scripts/await.js:20-310` — `waitFor` 回 `own` 與 `returned`；`main` 用 `waiterOf`、處理 `returned`；`lineFor` 加 `returned` 那行
- Modify: `hooks/guard.js:15-215` — `:201-212` 把 agent 的 transcript 交給 `liveAwait`
- Read: `tests/guard-await.test.js`、`tests/await.test.js` — 參考用測試（X 擁有，索引 `## 共用介面`）：`already awaiting` 的整句與無 transcript 的 waiter 仍被拒，只跑來確認仍綠，不改
- Read: `lib/registry.js` — `inflights`、`readSession`、`clearInflight`：讀 inflight 與 session 紀錄、清掉已交回的 inflight，不改
- Read: `tests/tmp.js` — 參考用測試（X 擁有，索引 `## 共用介面`）：暫存目錄 helper，不改
- Test: `tests/await-handed-back.test.js`

**Interfaces:**
- Consumes: Task 1 的 `waitFor` 回傳物件（`commit` 在有 `own` 時是函式）與 `commitFiles` 收函式；`handedBack(file, since) → boolean`（`lib/handoff.js:1012`，不改）
- Produces: `agentTranscript(transcriptPath: string, agentId: string) → string | null`（`<session>.jsonl` → `<session>/subagents/agent-<id>.jsonl`）；`waiterOf(file: string, agentId: string | null, own: string | null) → object | null`：`holder` 的結果，但 agent 在該 marker 寫下之後已交回時回 null；`liveAwait(root, data, agentId, own?) → object | null`；`awaitState` 在 `o.returned === true`、沒有更新的 commit 或 report 時回 `'returned'`；`awaitHandoff(o)` 讀選填的 `o.returned(after: number) → boolean` 與 `o.returnPollMs`；`await.js` 印 `returned <agent> — it handed back with no newer report or commit file: …`。`holder` 從 `module.exports` 拿掉。
- Produces: `hooks/guard.js` 只改 `:201-212` 的 await 拒絕條件；`:198` 傳給 `preanswerHit` 的 `payload.cwd` 不動（S4 讀它，索引 `## 共用介面`）。

**Flows:** none

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Write the failing test. In `tests/await-handed-back.test.js`, write:

```js
'use strict';

// await-26: an agent that handed back with nothing new written left its await
// to the 30-minute timeout, which woke the session with a failure handoff that
// was none. await-25: that waiter still counted as live, so every await the
// controller opened after the hand-back was refused as `already awaiting`.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { awaitState, awaitHandoff, liveAwait, waiterOf, agentTranscript } = require('../lib/handoff.js');
const awaitCli = require('../scripts/await.js');
const registry = require('../lib/registry.js');

const SID = 'aaaaaaaa-0000-4000-8000-000000000044';
const AGENT = 'a1b2c3d4e5f6a7b8c';
const HOOK = path.join(__dirname, '..', 'hooks', 'guard.js');

const promptLine = (text) => JSON.stringify({ type: 'user', timestamp: new Date(Date.now() - 600000).toISOString(), message: { role: 'user', content: text } }) + '\n';
const handBack = (ms) => JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id: 'hb', name: 'SubagentHandback', input: { message: 'done' } }] } }) + '\n'
    + JSON.stringify({ type: 'user', timestamp: new Date(ms).toISOString(), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'hb', content: [{ type: 'text', text: '{"success":true,"message":"Report delivered to your caller."}' }] }] } }) + '\n';

function fixture(record) {
    const root = tmp('fankeel-await-handed-back-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'survey,build,verify' }));
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify(Object.assign({
        task: 'x', claims: [], active: true, stage: 'survey', started: '2026-09-23T10:00:00.000Z', updated: '2026-09-23T10:00:00.000Z', moves: [['survey', 1]],
    }, record)));
    const config = tmp('fankeel-await-handed-back-config-');
    const main = path.join(config, 'projects', 'F--x', SID + '.jsonl');
    fs.mkdirSync(path.join(config, 'projects', 'F--x', SID, 'subagents'), { recursive: true });
    fs.writeFileSync(main, '{}\n');
    const own = agentTranscript(main, AGENT);
    fs.writeFileSync(own, promptLine('survey'));
    const task = path.join(root, '.fankeel', 'build', 'task-20260923T100000').replace(/\\/g, '/');
    fs.mkdirSync(task, { recursive: true });
    return { root, config, main, own, task, env: { CLAUDE_CONFIG_DIR: config } };
}

// A live waiter on AGENT (this test process's own pid), written a minute ago.
function waiter(f) {
    const marker = f.task + '/survey.md.await';
    fs.writeFileSync(marker, JSON.stringify({ pid: process.pid, agentId: AGENT }));
    const was = (Date.now() - 60000) / 1000;
    fs.utimesSync(marker, was, was);
    return marker;
}

test('agentTranscript sits beside the session transcript, under subagents/', () => {
    assert.equal(agentTranscript('/c/projects/F--x/s.jsonl', 'a1'), path.join('/c/projects/F--x/s', 'subagents', 'agent-a1.jsonl'));
    assert.equal(agentTranscript(undefined, 'a1'), null);
    assert.equal(agentTranscript('/c/s.jsonl', null), null);
});

test('awaitState: a hand-back with nothing new written is returned; a report written after since still comes first', () => {
    const dir = tmp('fankeel-await-handed-back-state-');
    const base = { handoff: path.join(dir, 'survey.md'), commit: [path.join(dir, 'survey-commit.md')], since: 1000, activity: [], idleMs: 180000, started: 1000, now: 2000 };
    assert.equal(awaitState(base), null);
    assert.equal(awaitState({ ...base, returned: false }), null);
    assert.equal(awaitState({ ...base, returned: true }), 'returned');
    fs.writeFileSync(base.handoff, 'report\n');
    assert.equal(awaitState({ ...base, returned: true, handedBack: true }), 'handoff');
});

test('awaitHandoff ends returned, well before its timeout, once the agent hands back during the wait', async () => {
    const dir = tmp('fankeel-await-handed-back-wait-');
    let back = false;
    const asked = [];
    setTimeout(() => { back = true; }, 100);
    const t0 = Date.now();
    const state = await awaitHandoff({
        handoff: path.join(dir, 'task', 'survey.md'), commit: [], since: 0, idleMs: 180000, timeoutMs: 5000, returnPollMs: 50,
        returned: (after) => { asked.push(after); return back; },
    });
    assert.equal(state, 'returned');
    assert.ok(Date.now() - t0 < 2000, 'took ' + (Date.now() - t0) + ' ms');
    assert.ok(asked.length && asked.every((a) => a >= t0), 'only a hand-back after the wait began counts');
});

test('await.js prints returned for an agent that hands back mid-wait: no timeout, no failure handoff, mark cleared', async () => {
    const f = fixture({ inflight: { stage: 'survey', agentId: AGENT, at: Date.now() - 1000 } });
    setTimeout(() => fs.appendFileSync(f.own, handBack(Date.now())), 200);
    const out = await awaitCli.main(['--session', SID, '--root', f.root, '--timeout', '1.5'], f.env);
    assert.ok(out.text.startsWith('returned ' + AGENT + ' — '), out.text);
    assert.doesNotMatch(out.text, /timeout|Failure handoff/);
    assert.equal(fs.existsSync(f.task + '/survey-failed.md'), false);
    assert.deepEqual(registry.inflights(registry.readSession(f.root, SID)), []);
});

test('a waiter whose agent has handed back is no live waiter, and await.js does not say already awaiting', async () => {
    const f = fixture({ inflight: { stage: 'survey', agentId: AGENT, at: Date.now() - 120000 } });
    const marker = waiter(f);
    assert.ok(waiterOf(marker, AGENT, f.own), 'no hand-back yet: a waiter');
    assert.ok(waiterOf(marker, AGENT, null), 'no transcript to read: a waiter, as before');
    fs.appendFileSync(f.own, handBack(Date.now() - 1000));
    assert.equal(waiterOf(marker, AGENT, f.own), null);
    assert.equal(liveAwait(f.root, registry.readSession(f.root, SID), AGENT, f.own), null);
    const out = await awaitCli.main(['--session', SID, '--root', f.root, '--timeout', '0.3'], f.env);
    assert.doesNotMatch(out.text, /^already awaiting/, out.text);
});

function guard(f) {
    return execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify({ session_id: SID, cwd: f.root, transcript_path: f.main, tool_name: 'Bash',
            tool_input: { command: 'node F:/ymlab/fankeel-dist/scripts/await.js --session ' + SID, run_in_background: true } }),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: f.root, CLAUDE_CONFIG_DIR: f.config }),
    });
}
const decisionOf = (out) => (out ? JSON.parse(out).hookSpecificOutput.permissionDecision : null);

test('the guard refuses a second await once while the agent works, and lets the next through after it has handed back', () => {
    const f = fixture({ inflight: { stage: 'survey', agentId: AGENT, at: Date.now() - 120000 } });
    waiter(f);
    const refused = guard(f);
    assert.equal(decisionOf(refused), 'deny');
    assert.match(JSON.parse(refused).hookSpecificOutput.permissionDecisionReason, /already awaiting a1b2c3d4e5f6a7b8c/);
    fs.appendFileSync(f.own, handBack(Date.now() - 1000));
    assert.equal(decisionOf(guard(f)), null, 'the waiter outlived the hand-back: the next await is not refused');
});
```

2. Run it and watch it fail:

```
node --test tests/await-handed-back.test.js
```

`agentTranscript` and `waiterOf` are not functions; the `awaitState` test gets `null` for `returned: true`; the `await.js` test gets `timeout — nothing moved in 0 minutes … Failure handoff: …`; the guard's second call is `deny`.

3. Write the minimal implementation. In `lib/handoff.js`, in `awaitState`, directly after the `if (handoff !== null && handoff > since) { … }` block (`:1045-1052`), add:

```js
    // await-26: the agent handed back while this wait ran and wrote nothing
    // newer: no report and no commit file are coming, so the wait ends here
    // rather than at its timeout.
    if (o.returned === true) return 'returned';
```

and in its comment (`:1023-1036`) add, after the sentence ending `never reads as either.`, in `lib/handoff.js`:

```js
// `returned` — the agent handed back after the wait began (`o.returned`) with
// nothing newer written: checked after `handoff`, before `parked`.
```

In `lib/handoff.js`, replace `function awaitHandoff` (`:1077-1133`) with:

```js
// await-26: how often a wait with the agent's transcript to read looks for its
// hand-back. A transcript write wakes no fs.watch on the handoff's directory.
const RETURN_POLL_MS = 5000;

function awaitHandoff(o) {
    const started = Date.now();
    const files = () => (o.activity ? o.activity() : []);
    // Only a hand-back after this wait began ends it: an earlier turn's is what this wait follows, not its answer.
    const returned = () => Boolean(o.returned && o.returned(started));
    return new Promise((resolve) => {
        const watchers = [];
        let idle = null;
        let poll = null;
        let done = false;
        const finish = (state) => {
            if (done) return;
            done = true;
            for (const w of watchers) w.close();
            clearTimeout(idle);
            clearTimeout(hard);
            clearInterval(poll);
            resolve(state);
        };
        const check = () => {
            if (done) return;
            const activity = files();
            const state = awaitState({ handoff: o.handoff, commit: o.commit, since: o.since, activity, idleMs: o.idleMs, busyMs: o.busyMs, started, now: Date.now(), waiting: o.waiting ? o.waiting() : [], handedBack: o.handedBack ? o.handedBack() : undefined, returned: returned(), workflow: Boolean(o.workflow && o.workflow()), parked: o.parked, parkMs: o.parkMs });
            if (state) return finish(state);
            // A transcript write does not wake fs.watch on the handoff's
            // directory: a handoff waiting on its hand-back is looked at again soon.
            if (o.handedBack && (mtimeOf(o.handoff) || 0) > (o.since || 0)) {
                clearTimeout(idle);
                idle = setTimeout(check, HANDBACK_POLL_MS);
                return;
            }
            clearTimeout(idle);
            // Not yet idleMs: wake when it would be. Already past it with no
            // verdict: a tool call is out, so look again one idleMs later, or
            // when busyMs falls due if that comes first.
            if (activity.length) {
                const last = lastActivity(activity, started);
                const due = last + o.idleMs - Date.now();
                let wait = due > 0 ? due : o.idleMs;
                if (due <= 0) {
                    const busy = busyFor(activity, o.busyMs);
                    wait = Math.min(wait, Math.max(0, last + busy - Date.now()));
                }
                // A parked brain is due at its last sign plus parkMs, which can
                // fall before the next idle mark.
                const parked = typeof o.parked === 'function' ? o.parked() : null;
                if (parked) wait = Math.min(wait, Math.max(0, Math.max(parked.last || 0, last) + parkMsOf(o) - Date.now()));
                idle = setTimeout(check, wait + 1);
            }
        };
        // A hand-back the poll has not seen yet still beats the timeout.
        const hard = setTimeout(() => finish(returned() ? 'returned' : 'timeout'), o.timeoutMs);
        if (o.returned) poll = setInterval(() => { if (returned()) check(); }, Number.isFinite(o.returnPollMs) ? o.returnPollMs : RETURN_POLL_MS);
        const dirs = new Set([path.dirname(o.handoff), ...commitFiles(o.commit).map((f) => path.dirname(f))]);
        for (const dir of dirs) {
            fs.mkdirSync(dir, { recursive: true });
            const w = fs.watch(dir, check);
            w.on('error', () => finish('timeout'));
            watchers.push(w);
        }
        check();
    });
}
```

In `lib/handoff.js`, replace `liveAwait` and its comment (`:1240-1253`) with:

```js
// Where Claude Code files a subagent's own transcript: beside the session's,
// `<session>.jsonl` → `<session>/subagents/agent-<id>.jsonl` (lib/usage.js
// sessionDirOf, inlined: hooks/guard.js requires this file on every tool call).
function agentTranscript(transcriptPath, agentId) {
    if (typeof transcriptPath !== 'string' || !transcriptPath.endsWith('.jsonl') || typeof agentId !== 'string' || !agentId) return null;
    return path.join(transcriptPath.slice(0, -'.jsonl'.length), 'subagents', 'agent-' + agentId + '.jsonl');
}

// await-25: a waiter whose agent has handed back since its marker was written
// is on its way out (awaitHandoff's `returned`), so it is no reason to refuse
// the next await: refusing it only sent the controller back to try again. No
// transcript to read (`own` null): `holder`'s answer, as before.
function waiterOf(file, agentId, own) {
    const m = holder(file, agentId);
    if (!m || !own) return m;
    const since = mtimeOf(file);
    return since !== null && handedBack(own, since) ? null : m;
}

// TODO 已有 await 時別再開一個: any live waiter on this agent among the task's
// `.await` markers — survey.md.await, build-g2.md.await, a lap's — so the
// guard need not work out which handoff the await would pick.
function liveAwait(root, data, agentId, own) {
    const dir = dirFor(root, data);
    if (!dir) return null;
    let names;
    try { names = fs.readdirSync(dir).filter((n) => n.endsWith('.await')); } catch (e) { return null; }
    for (const n of names) {
        const m = waiterOf(path.join(dir, n), agentId, own);
        if (m) return m;
    }
    return null;
}
```

In `lib/handoff.js` `module.exports` (`:1255`), replace `holder, handedBack, liveAwait,` with `waiterOf, agentTranscript, handedBack, liveAwait,` — after the `grep -rn "holder" tests lib scripts hooks` check named in Risks.

In `scripts/await.js`, change the require on `:26` to:

```js
const { answerPath, awaitHandoff, newestCommit, launched, waiterOf, handedBack, workflowOf, readGate, withCheckout, markFiles } = require('../lib/handoff.js');
```

In `scripts/await.js`, in the object `waitFor` returns, add two lines after the `handedBack: own ? … : null,` entry (`:126-130`):

```js
        own,
        // await-26: a hand-back after `after` (the wait's own start) with nothing newer written ends the wait as `returned`.
        returned: own ? (after) => handedBack(own, Math.max(since, after || 0)) : null,
```

In `scripts/await.js` `lineFor`, directly above the `lost` line (`:190`), add:

```js
    if (state === 'returned') return tag + 'returned ' + (o.agentId || '?') + ' — it handed back with no newer report or commit file: its Agent result is the reply, so act on that; no failure handoff, and no further await for it.';
```

In `scripts/await.js` `main`, replace `const live = holder(marker, o.agentId);` (`:279`) with:

```js
    // await-25: a waiter whose agent already handed back is leaving, not waiting.
    const live = waiterOf(marker, o.agentId, o.own);
```

In `scripts/await.js` `main`, replace the `else if (state === 'lost' || state === 'parked' || …)` line (`:303`) with these two lines:

```js
        else if (state === 'lost' || state === 'parked' || state === 'returned' || (state === 'handoff' && o.kind !== 'close' && Number.isInteger(o.group))) registry.clearInflight(o.root, opts.session, o.agentId);
        if (state === 'returned') return { text: lineFor(state, o) };
```

In `hooks/guard.js`, change the require on `:21` to:

```js
const { caseOfPrompt, withCheckout, liveAwait, agentTranscript, dirFor, scratchDir } = require('../lib/handoff.js');
```

In `hooks/guard.js`, replace the `try { … }` inside `if (!payload.agent_id && AWAIT_CMD.test(command)) {` (`:203-206`) with:

```js
            try {
                const data = withCheckout(root, mine, registry.launchRoot(payload));
                const agent = awaitAgent(data, command);
                // await-25: with the agent's own transcript, a waiter that outlived its hand-back refuses nothing.
                live = liveAwait(root, data, agent, agentTranscript(payload.transcript_path, agent));
            } catch (e) { /* housekeeping: the await runs and checks for itself */ }
```

4. Run it and watch it pass:

```
node --test tests/await-handed-back.test.js
```

Then the neighbours: `node --test tests/await.test.js tests/guard-await.test.js tests/await-handback.test.js tests/await-timeout.test.js tests/await-stale.test.js tests/await-main-stale.test.js tests/handoff-commit-stem.test.js`.

5. Commit: `git add tests/await-handed-back.test.js`, then the block `lib/handoff.js`, `scripts/await.js`, `hooks/guard.js`, `tests/await-handed-back.test.js`, message `fix(await): a handed-back agent ends its await and refuses no next one (await-25, await-26)`.

## Coverage

| promise | task |
|---|---|
| 15 條小修（survey 的 do-now）：各自一個小 task，plan 排 — handoff-4、build-19、await-25、await-26 在本組 | Task 1, Task 2 |
| handoff-4 完成條件：兩個在同一秒開始的 session 得到不同的 build 目錄和 land-log，並有一個測試，在舊程式上會失敗 | Task 1 |
| build-19 完成條件：兩份計畫同時有 group 1 時，兩個 commit 檔名不同、內容各是自己的 | Task 1 |
| await-25 完成條件：同一 agent 已有 await 時，主控者第二次被拒後不再出現第三次 — 測試顯示交回後的下一個 await 不被拒；真正活著的 waiter 仍拒（`tests/guard-await.test.js` 不變） | Task 2 |
| await-25 完成條件：sessions.js 在改後的 session 上 already awaiting 每個 (session, agent) 不超過 1 次 | struck — 這是 land 之後在真實 session 上的量測（`node scripts/sessions.js --breakdowns`），不是本組能寫成 task 的；Task 2 的測試代替它在 build 裡證明 |
| await-26 完成條件：agent 交回後，等它的 await 不再印 timeout 或失敗交接 | Task 2 |
