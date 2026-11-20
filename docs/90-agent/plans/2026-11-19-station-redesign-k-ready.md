---
status: design-intent
task: task-20261119T031644
---

# station 版面重新設計 — K ready Implementation Plan

**Goal:** 把 spec §9 的前三點做完：平行 build 組的報告與審查檔名帶計畫名（guard 照樣護住新報告名、gate 頁照樣讀得到）、Pane 遠端 chip 被拒時的原因在 Desktop 上看得到並寫進 users.md、users.md 加 `nature: tool, app` 與 `## Screens`、設定頁補 `design.phone`（第十一題）。
**Architecture:** 報告檔名沿用 commit 檔已有的做法（`fileFor` 的 `plan` 參數，`lib/handoff.js:148`）：brief 照 `PLAN_HOLE` 寫 `build-g<N>-<plan>.md`，`markFiles` 依 brain 的 prompt 或 fallback 計畫算出同一個名字；只知道組號的讀者（`liveMarks`、`hooks/agent-end.js`、`hooks/gate-write.js`）在 `handoffPath` 裡取磁碟上最新的帶 stem 報告；gate 頁的 `lib/gatereport.js` `newest()` 把 `-g<N>-<stem>.md` 也算進候選。`hooks/guard.js` 的 handoff 寫入保護把 `-g<N>-<stem>` 也算報告，`-commit`、`-failed`、`-answer` 照舊不算。審查檔名由 `agents/fankeel-brain.md` 對 group brain 定成 `review-<plan stem>-<n>.txt`，`skills/fankeel-build/SKILL.md` 不動（它只剩 5 bytes，單一 brain 的 `review-<n>.txt` 本來就不會撞）。設定頁的 `design.phone` 是 `profile-setup.ts` 的第十一題，照既有十題的資料形狀加，`ProfileSetup.tsx` 的「十題」字樣跟著改。遠端 chip 的 toast 已在 9deeda8a8／cce30d7ab（pane-30）落地，這組只剩 Desktop 實機按一次與文件。
**Tech Stack:** Node ≥ 22.13（`package.json` engines），`node --test`；station-ui 是 TypeScript + vitest（`station-ui/package.json` 的 `test`: `vitest run`、`check`: `tsc --noEmit`）。
**Spec:** [2026-11-19-station-redesign-design.md](2026-11-19-station-redesign-design.md)
**Planned at:** cd81a774d

## Global Constraints

- 這個 repo 沒有 `CLAUDE.md`；慣例在 `CONTRIBUTING.md`：`lib/` 是純函式，`lib/` 不 require `scripts/` 或 `hooks/`；每個 hook 每條路徑都 exit 0；每個 export 要有 importer；新測試檔要先 `git add`，`tests/source.test.js` 才看得到。
- 縮排照所在檔：`lib/*.js`、`hooks/guard.js`、`tests/gatereport.test.js` 四格、`'use strict'`、CommonJS；`tests/brief.test.js`、`tests/brief-group.test.js`、`tests/group-report-name.test.js` 兩格；`station-ui/src/**` 兩格、單引號。
- 根 `package.json` 沒有 `dependencies`；不加任何依賴。
- `skills/fankeel-build/SKILL.md` 上限 46900 bytes（`tests/skill-size.test.js:19`），planned-at 時是 46895：這組不改它（淨增 0）。
- 不手改任何 `version:` 行；版本號與 fankeel-dist 的副本由 `scripts/version.js` 在 release 時從 source repo 寫（`CONTRIBUTING.md` 的 Version numbers 列）。這組不碰 `F:/ymlab/fankeel-dist`。
- build brain 的 brief 上限 `BRIEF_MAX = 9500`（`lib/render.js:881`），build 的 brief 離它不到 100 字（`lib/render.js:707`），`tests/brief.test.js:133` 量它。
- `PLAN_HOLE = '<plan>.md'`（`lib/handoff.js:1309`）：`<`、`>` 在 Windows 不能進檔名，brief 照寫、brain 填自己計畫的 stem。
- `tests/agents.test.js:424` 鎖著 `agents/fankeel-brain.md` 的 `that group's own, named in your brief — no `json gate` block` 一句；`tests/brief.test.js:130`、`:132` 鎖著同檔 group 與 `build close` 兩句：新加的規則不插進這幾句中間。
- `docs/02-architecture/users.md`：`last_verified: 2026-11-18` 不能動（`tests/worktree-land-order.test.js:53`）；要留著 `` `/v2` ``、`` `station-ui/` ``、`React 19.3.1`、`Vite 8.3.8`、`` `assets/station-v2/` ``、`roles ↔ render.json: match`（同檔 :44-53）；`## Frame`、`## Roles` 與角色表頭照舊（`tests/users-doc.test.js:15-21`）。頁面本身是英文。
- `nature:` 是一行不加清單符號，值取 `tool`、`saas`、`app`、`landing`（`skills/fankeel-survey/SKILL.md:271`、`lib/designtraits.js:13`）；`## Screens` 每行 `- <screen> — kind: <kind>`，kind 只用 `skills/fankeel-design/rules/screen-jobs.md` 表上的（`dashboard`、`pricing`、`sign-in`、`sign-up`、`onboarding`、`integrations`、`phone-home`）。
- `design.phone` 只收 `true`、`false`，未設是 design 問一次（`lib/profile.js:46`）；`POST /profile` 空值清除該鍵（`scripts/station.js:1471`）。
- dispatch 的實作者只跑自己的測試指令，不跑全套。

## Risks

- `markFiles` 在 brain 的 prompt 沒有計畫時改用 fallback 計畫算報告名，若某個 await 測試的 tmp root 底下有 `docs/plans/` 日期計畫，await 會改看帶 stem 的檔而找不到 `build-gN.md` — Task 1 — 步驟 9 跑 `tests/await*.test.js`、`tests/handoff*.test.js`，紅了先看該測試 root 裡有沒有計畫檔。
- brief 多 7 個字（`-<plan>`）可能把 build brief 推過 `BRIEF_MAX` — Task 1 — 步驟 8 跑 `tests/brief.test.js` 看 :133 那條；`fit()`（`lib/render.js:881-905`）會先砍 context，這條紅才算真的超。
- gate 頁的 `newest()`（`lib/gatereport.js:155-172`）若沒排除 `-commit`、`-failed`、`-answer`，一個比報告新的 commit 檔會被當成 build 報告讀出來 — Task 1 — `tests/gatereport.test.js` 新加的那條放一個更新的 commit 檔與 failed 檔，步驟 8 跑。
- guard 的新規則若把 `survey-sources.md` 一類沒有組號的檔也當報告，`tests/guard-handoff-write.test.js:62`（researcher 寫 `survey-sources.md` 要放行）會紅 — Task 2 — stem 只接在 `-g<N>` 後面，步驟 6 跑這個檔。
- `SKILL.md` 第 2 步仍寫 `review-<n>.txt`（`<n>` 是任務號）；group brain 讀 brain 規則改用帶 stem 的名字，兩份字不一樣 — Task 3 — brain 規則明寫「不是 skill 的 `review-<n>.txt`」；`review-check.js --returned` 收明確路徑（`scripts/review-check.js:5`），檔名怎麼取都讀得到。
- users.md 的 Shell 那句改成 V4 頂列與 `/m` 兩分頁，要等 D、J1 組落地才為真 — Task 3 — 同一輪一起 land，不單獨先發版。
- Desktop 上 toast 不一定畫得出來（host 介面在本機沒有型別檔可查） — Task 3 — 使用者實按；沒看到 toast 就照 Task 3 第 5 步回報，不寫 chip 那句。

## Task 1: group 報告檔名帶計畫名，每個讀者都找得到

**Files:**
- Modify: `lib/handoff.js` — :139-160 `handoffPath` 多一個 `plan` 參數，只給組號時取磁碟上最新的帶 stem 報告；:1323-1332 `markFiles` 的 `handoff` 用 brain 的計畫（或 fallback）算名字
- Modify: `lib/render.js:755-762` — group brief 的報告路徑帶 `PLAN_HOLE`
- Modify: `lib/gatereport.js:152-172` — gate 頁的 `newest()` 把 `<plain>-g<N>-<stem>.md` 也算候選，排除 `-commit`、`-failed`、`-answer`
- Read: `tests/handoff-commit-stem.test.js` — 照它的 brief hook 跑法與 transcript 寫法
- Read: `tests/tmp.js` — `tmp(prefix)` 開暫存資料夾
- Read: `hooks/agent-end.js:83-97` — `strandedLine` 只帶組號呼叫 `handoffPath`，靠新的磁碟回退
- Read: `hooks/gate-write.js:62-68` — 同上
- Read: `scripts/await.js:120-135` — `markFiles` 的 fallback 是 `newestPlan`
- Test: `tests/group-report-name.test.js`
- Test: `tests/gatereport.test.js` — :152 之後加一條帶 stem 的報告
- Test: `tests/brief.test.js` — :131、:151-152 改比對 `build-g<N>-<plan>.md`
- Test: `tests/brief-group.test.js` — :52 改比對 `build-g<N>-<plan>.md`

**Interfaces:**
- Consumes: none
- Produces: `handoffPath(root, data, stage, lap?, group?, plan?) → string | null` — `group` 是正整數且給了 `plan` 時為 `<stage>[-<lap>]-g<group>-<plan stem>.md`；給了組號沒給 `plan` 時，是同資料夾最新的 `<stage>[-<lap>]-g<group>-<stem>.md`（`-commit`、`-failed`、`-answer` 結尾不算），沒有就是舊名 `<stage>[-<lap>]-g<group>.md`；沒有組號時 `plan` 不影響。`markFiles(...).handoff` 依 `planOfAgent(own) || plan` 算。`lib/gatereport.js` 的 `read` 形狀不變，只是候選多了帶 stem 的組報告。

**Dispatch:** implementer, opus, high — class architectural 的 floor（profile 的 dispatchFor 解出 opus、high）。

1. Write the failing test. 在 `tests/group-report-name.test.js` 寫入：

```js
'use strict';
// build-20: a build group's report carries the plan's stem, so two plans built
// at once no longer overwrite each other's build-g1.md, and guard.js still
// keeps every other agent off it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { handoffPath, markFiles, liveMarks, dirFor } = require('../lib/handoff.js');
const tmp = require('./tmp.js');

const DATA = { stage: 'build', started: '2026-11-10T05:04:24.000Z' };
const DIR = '/r/.fankeel/build/task-20261110T050424/';
const A = '/p/docs/plans/2026-11-10-patrol-a-guard.md';
const B = '/p/docs/plans/2026-11-10-patrol-b-render.md';
const T = Date.parse('2026-11-10T06:00:00.000Z');

function taskDir(root) {
  const dir = dirFor(root, DATA);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function put(file, ms) {
  fs.writeFileSync(file, 'x\n');
  fs.utimesSync(file, ms / 1000, ms / 1000);
  return file;
}

function transcript(dir, id, prompt) {
  const f = path.join(dir, 'agent-' + id + '.jsonl');
  fs.writeFileSync(f, JSON.stringify({ type: 'user', message: { role: 'user', content: prompt } }) + '\n');
  return f;
}

test('two plans\' group 1 get two report files', () => {
  const a = handoffPath('/r', DATA, 'build', undefined, 1, A);
  const b = handoffPath('/r', DATA, 'build', undefined, 1, B);
  assert.equal(a, DIR + 'build-g1-2026-11-10-patrol-a-guard.md');
  assert.equal(b, DIR + 'build-g1-2026-11-10-patrol-b-render.md');
  assert.equal(handoffPath('/r', DATA, 'build', 2, 3, A), DIR + 'build-2-g3-2026-11-10-patrol-a-guard.md');
});

test('with no group the plan changes nothing, and with nothing on disk the group name is the plain one', () => {
  assert.equal(handoffPath('/r', DATA, 'build', undefined, undefined, A), DIR + 'build.md');
  assert.equal(handoffPath('/r', DATA, 'build', undefined, 1), DIR + 'build-g1.md');
});

test('a reader that knows only the group gets the newest stem-bearing report, never a commit, failure or other group\'s file', () => {
  const root = tmp('fankeel-group-report-');
  const dir = taskDir(root);
  put(path.join(dir, 'build-g1-2026-11-10-patrol-a-guard.md'), T);
  put(path.join(dir, 'build-g1-2026-11-10-patrol-b-render.md'), T + 5000);
  put(path.join(dir, 'build-g1-2026-11-10-patrol-a-guard-commit.md'), T + 9000);
  put(path.join(dir, 'build-g1-failed.md'), T + 9000);
  put(path.join(dir, 'build-g12-2026-11-10-patrol-c.md'), T + 9000);
  const got = handoffPath(root, DATA, 'build', undefined, 1);
  assert.ok(got.endsWith('/build-g1-2026-11-10-patrol-b-render.md'), got);
});

test('a group mark is finished by its stem-bearing report, and a newer commit file alone does not finish it', () => {
  const root = tmp('fankeel-group-report-');
  const dir = taskDir(root);
  const data = Object.assign({}, DATA, { inflight: [{ stage: 'build', kind: 'group', group: 1, at: T, agentId: 'g1' }] });
  put(path.join(dir, 'build-g1-2026-11-10-patrol-a-guard-commit.md'), T + 1000);
  assert.equal(liveMarks(root, data).length, 1);
  put(path.join(dir, 'build-g1-2026-11-10-patrol-a-guard.md'), T + 2000);
  assert.equal(liveMarks(root, data).length, 0);
});

test('await watches the report named by the plan the brain was sent with, else the plan passed in; close keeps build.md', () => {
  const root = tmp('fankeel-group-report-');
  const dir = tmp('fankeel-group-report-agents-');
  const sent = markFiles(root, DATA, { kind: 'group', group: 1 }, transcript(dir, 'a1', 'build group 1 --plan ' + A), B);
  assert.ok(sent.handoff.endsWith('/build-g1-2026-11-10-patrol-a-guard.md'), sent.handoff);
  const bare = markFiles(root, DATA, { kind: 'group', group: 2 }, transcript(dir, 'n2', 'build group 2'), B);
  assert.ok(bare.handoff.endsWith('/build-g2-2026-11-10-patrol-b-render.md'), bare.handoff);
  const close = markFiles(root, DATA, { kind: 'close', group: 1 }, transcript(dir, 'c1', 'build close'), A);
  assert.ok(close.handoff.endsWith('/build.md'), close.handoff);
});

const HOOK = path.join(__dirname, '..', 'hooks', 'brief.js');
const SESSION = 'aaaaaaaa-0000-4000-8000-000000000044';

test('a group brain\'s brief names a report file that carries its plan\'s stem', () => {
  const root = tmp('fankeel-group-report-brief-');
  fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
  fs.mkdirSync(path.join(root, '.fankeel', 'build', 'spawn'), { recursive: true });
  fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': ['build'] }));
  fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SESSION + '.json'), JSON.stringify({
    task: 'two plans at once', claims: [], stage: 'build', active: true,
    started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(),
  }));
  fs.writeFileSync(path.join(root, '.fankeel', 'build', 'spawn', 'a1.json'), JSON.stringify({ prompt: 'build group 1 --plan docs/plans/2026-11-10-patrol-a-guard.md' }));
  const out = execFileSync(process.execPath, [HOOK], {
    input: JSON.stringify({ session_id: SESSION, cwd: root, hook_event_name: 'SubagentStart', agent_id: 'a1', agent_type: 'fankeel:fankeel-brain' }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-group-report-cfg-') }),
  });
  const brief = JSON.parse(out).hookSpecificOutput.additionalContext;
  assert.match(brief, /^ {2}- group report: \S*\/build-g1-<plan>\.md instead of \S*\/build\.md — /m);
});
```

在 `tests/gatereport.test.js` 的 :141-152 那條（`the newest of the plain report and its group files is read`）之後加上：

```js
test('a group report that carries its plan stem is read, and the commit and failure files beside it are not (build-20)', () => {
    const { r, dir } = root();
    put(path.join(dir, 'build.md'), 'done: 1 of 2\n', 9000);
    put(path.join(dir, 'build-g1-2026-11-10-patrol-a-guard.md'), '- lib/a.js +1/-0 — a\n', 5000);
    put(path.join(dir, 'build-g1-2026-11-10-patrol-a-guard-commit.md'), 'fix: a\n', 0);
    put(path.join(dir, 'build-g1-failed.md'), 'failed\n', 0);
    put(path.join(dir, 'build-g1-answer.md'), 'answer\n', 0);
    const got = read(r, { stage: 'build', started: STARTED, moves: [['build', 1]] });
    assert.equal(got.path, TASK + '/build-g1-2026-11-10-patrol-a-guard.md');
    assert.equal(got.parts.files.length, 1);
});
```

2. Run it and watch it fail:

```
node --test tests/group-report-name.test.js tests/gatereport.test.js
```

預期：`group-report-name` 的第一、三、四、五、六條紅（`handoffPath` 還不收 `plan`、brief 還寫 `build-g1.md`），第二條綠；`gatereport` 只有新加的那條紅（`newest()` 只認 `build-g\d+\.md`，讀到的是 `build.md`）。

3. Write the minimal implementation. 在 `lib/handoff.js`，把 :139-160（`fileFor` 上方的註解起到 `handoffPath` 結束）換成：

```js
// The first visit keeps the name a stage has always had; the n-th, n >= 2, is
// `<stage>-<n>`, so a return to a stage is a file of its own and never the last lap's.
// `lap`, when given, is used as it is rather than recomputed from `moves`: the
// lap a stage agent was briefed with, read back off its in-flight mark, stays
// the lap its files carry even after `moves` gains an entry. `group`, when a
// positive integer, adds `-g<N>` after the lap suffix and before the
// extension: a build running several brains at once names each one's file
// for it (`build-g2.md`), and the closing brain's own report, with no
// group, keeps the plain name every other stage already uses.
function fileFor(root, data, stage, suffix, lap, group, plan) {
    const dir = dirFor(root, data);
    if (!dir || !stage) return null;
    const n = Number.isInteger(lap) && lap > 0 ? lap : lapOf(data, stage);
    const g = Number.isInteger(group) && group > 0 ? '-g' + group : '';
    // Two plans each have a group 1; the plan's stem keeps their files apart.
    const stem = g && plan ? path.basename(String(plan), '.md') : '';
    return dir + '/' + stage + (n > 1 ? '-' + n : '') + g + (stem ? '-' + stem : '') + suffix;
}

// build-20: a group's report carries its plan's stem (`build-g1-<stem>.md`), as
// its commit file does, so two plans' group 1 no longer write one report. A
// reader that knows the group and not the plan — liveMarks, hooks/agent-end.js,
// hooks/gate-write.js — gets the newest such report on disk, else the plain name.
function handoffPath(root, data, stage, lap, group, plan) {
    const file = fileFor(root, data, stage, '.md', lap, group, plan);
    if (!file || plan || !(Number.isInteger(group) && group > 0)) return file;
    return newestStemmed(file) || file;
}

// The commit, failure and answer files beside a group report share its prefix
// (`build-g1-<stem>-commit.md`, `build-g1-failed.md`) and are not reports.
const NOT_REPORT = /(?:^|-)(?:commit|failed|answer)$/;

// The newest `<base>-<stem>.md` beside `<base>.md`, or null when there is none.
function newestStemmed(file) {
    const dir = path.dirname(file);
    const base = path.basename(file, '.md');
    let names;
    try { names = fs.readdirSync(dir); } catch (e) { return null; }
    let best = null;
    let at = -Infinity;
    for (const name of names) {
        if (!name.startsWith(base + '-') || !name.endsWith('.md')) continue;
        const stem = name.slice(base.length + 1, -3);
        if (!stem || NOT_REPORT.test(stem)) continue;
        const t = mtimeOf(dir + '/' + name);
        if (t !== null && t > at) {
            at = t;
            best = dir + '/' + name;
        }
    }
    return best;
}
```

4. 在 `lib/handoff.js` 的 `markFiles`（:1323-1332），把整個函式換成先取一次計畫、報告與 commit 都用它：

```js
function markFiles(root, data, mark, own, plan) {
    const lap = mark && Number.isInteger(mark.lap) && mark.lap > 0 ? mark.lap : undefined;
    let kind = mark && (mark.kind === 'group' || mark.kind === 'close') ? mark.kind : undefined;
    if (data.stage === 'build' && mark && !kind && own) {
        const sent = caseOfPrompt(promptOf(own));
        if (sent) kind = sent.kind;
    }
    const group = data.stage === 'build' && mark && kind !== 'close' && Number.isInteger(mark.group) ? mark.group : undefined;
    // build-20: the report follows the plan the brain was sent with, as the commit file does (build-19).
    const named = planOfAgent(own) || plan;
    return { lap, kind, group, handoff: handoffPath(root, data, data.stage, lap, group, named), commit: commitCandidates(root, data, lap, group, named) };
}
```

5. 在 `lib/render.js`，把 :757-761（`const groupHandoff` 起到 `const commit` 那行）換成：

```js
        // build-19 / build-20: a group brain fills in its own plan's stem, in its
        // report's name as in its commit file's. newestPlan named whichever plan
        // was touched last, another plan's when several ran at once.
        const hole = Number.isInteger(group) && group > 0;
        const stem = hole ? require('./handoff.js').PLAN_HOLE : null;
        const groupHandoff = rel(handoffPath(root, data, stage, undefined, group, stem));
        const commit = rel(commitPath(root, data, stage, undefined, group, stem));
```

:762 的 `group report:` 那行與 :763 的 `commit file:` 那行不動（`<plan>` 的說明已在 commit 那行，`tests/handoff-commit-stem.test.js:104` 鎖著）。

6. 在 `lib/gatereport.js`，把 :152-172（`newest` 上方的註解起到函式結束）換成：

```js
// The newest of `plain` and its `-g<N>` siblings by mtime, or null for none.
// build-20: a sibling may carry its plan's stem (`build-g1-<stem>.md`); the
// commit, failure and answer files beside it are not reports.
// Only ENOENT means none; any other error is thrown, `file` set when a stat
// failed, so a report that is there but will not open never reads as absent.
const NOT_REPORT = /(?:^|-)(?:commit|failed|answer)$/;
function newest(plain) {
    const dir = path.dirname(plain);
    const name = path.basename(plain);
    const stem = path.basename(plain, '.md').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const group = new RegExp('^' + stem + '-g\\d+(?:-(.+))?\\.md$');
    let names;
    try { names = fs.readdirSync(dir); } catch (e) { if (e.code === 'ENOENT') return null; throw e; }
    let best = null;
    let at = -Infinity;
    for (const n of names) {
        if (n !== name) {
            const g = group.exec(n);
            if (!g || (g[1] && NOT_REPORT.test(g[1]))) continue;
        }
        const file = path.join(dir, n);
        let ms;
        try { ms = fs.statSync(file).mtimeMs; } catch (e) { if (e.code === 'ENOENT') continue; e.file = file; throw e; }
        if (ms > at) { best = file; at = ms; }
    }
    return best;
}
```

7. 舊名的三條斷言改成新名。在 `tests/brief.test.js`，:131 換成：

```js
  assert.match(text, /group report: \S*build-g1-<plan>\.md instead of \S*build\.md/);
```

在 `tests/brief.test.js`，:151-152 換成：

```js
  assert.match(first, /build-g1-<plan>\.md/);
  assert.match(second, /build-g2-<plan>\.md/);
```

在 `tests/brief-group.test.js`，:52 換成：

```js
    assert.match(brief, new RegExp('build-g' + n + '-<plan>\\.md instead of'), 'group ' + n);
```

8. Run it and watch it pass:

```
node --test tests/group-report-name.test.js tests/gatereport.test.js tests/brief.test.js tests/brief-group.test.js
```

預期：全綠；`tests/brief.test.js` :133 的 brief 大小那條也綠；`tests/gatereport.test.js` :141 那條（`build-g2.md` 舊名）照舊綠。

9. 確認沒弄紅別的（只讀，不改這些檔）：

```
node --test tests/handoff-commit-stem.test.js tests/handoff.test.js
node --test tests/await.test.js tests/await-idle-return.test.js tests/await-timeout.test.js tests/await-busy-self.test.js tests/await-stale-group.test.js tests/await-agents-fanout.test.js
```

預期：全綠。紅了回報 `blocked:` 並附輸出，不要改別的檔。

10. Commit：

```
lib/handoff.js
lib/render.js
lib/gatereport.js
tests/group-report-name.test.js
tests/gatereport.test.js
tests/brief.test.js
tests/brief-group.test.js

fix(build): group report names carry the plan stem, and every reader still finds them (build-20)
```

## Task 2: guard 護住帶 stem 的報告；設定頁第十一題 `design.phone`

**Files:**
- Modify: `hooks/guard.js:59` — handoff 寫入保護認得 `<stage>[-<lap>]-g<N>-<stem>.md`
- Modify: `station-ui/src/lib/profile-setup.ts` — 第十一題 `phone`（寫 `design.phone`）、`AUTHOR.phone`、`NAMES['design.phone']`
- Modify: `station-ui/src/components/ProfileSetup.tsx` — :1、:63、:284 的「十題」改「十一題」
- Read: `tests/guard-handoff-write.test.js` — 照它的 guard hook 跑法；:62 的 `survey-sources.md` 放行要保持綠
- Read: `lib/profile.js:46` — `design.phone` 的值與說明（F0 組擁有，只讀）
- Read: `station-ui/src/components/ProfileSetup.test.tsx` — 保持綠
- Test: `tests/group-report-name.test.js` — 檔尾加 guard 那條
- Test: `station-ui/src/lib/profile-setup.test.ts`

**Interfaces:**
- Consumes: none
- Produces: `QUESTIONS` 多一題 `{ id: 'phone', b: 'verify', cond: 'front', opts: ask | true | false }`，三個選項各只寫 `design.phone`（`''`、`'true'`、`'false'`）；`AUTHOR.phone = 'ask'`；`NAMES['design.phone'] = '手機版面'`

**Flows:** D5

**Dispatch:** implementer, opus, high — class architectural 的 floor（profile 的 dispatchFor 解出 opus、high）。

1. Write the failing tests. 在 `tests/group-report-name.test.js` 檔尾加上：

```js
const GUARD = path.join(__dirname, '..', 'hooks', 'guard.js');
const MINE = 'aaaaaaaa-0000-4000-8000-000000000045';
const STARTED = '2026-09-29T13:50:57.123Z';

// What guard.js says to a researcher writing <name> into this build's task directory.
function guardWrite(name) {
  const root = tmp('fankeel-group-report-guard-');
  fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
  fs.writeFileSync(path.join(root, '.fankeel', 'sessions', MINE + '.json'), JSON.stringify({ task: 't', stage: 'build', active: true, started: STARTED, updated: STARTED }) + '\n');
  const file = path.join(root, '.fankeel', 'build', 'task-20260929T135057', name);
  const out = execFileSync(process.execPath, [GUARD], {
    input: JSON.stringify({ session_id: MINE, cwd: root, agent_type: 'fankeel:fankeel-researcher', agent_id: 'a1', tool_name: 'Write', tool_input: { file_path: file, content: 'x' } }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-group-report-cfg-') }),
  });
  return out ? JSON.parse(out).hookSpecificOutput.permissionDecision : 'allow';
}

test('another agent may not overwrite a group report that carries a plan stem; its commit and failure files stay writable', () => {
  assert.equal(guardWrite('build-g1-2026-11-10-patrol-a-guard.md'), 'deny');
  assert.equal(guardWrite('build-2-g3-2026-11-10-patrol-b-render.md'), 'deny');
  assert.equal(guardWrite('build-g1.md'), 'deny');
  assert.equal(guardWrite('build-g1-2026-11-10-patrol-a-guard-commit.md'), 'allow');
  assert.equal(guardWrite('build-g1-failed.md'), 'allow');
  assert.equal(guardWrite('build-sources.md'), 'allow');
});
```

`station-ui/src/lib/profile-setup.test.ts` 第 1 行換成：

```ts
// station-ui/src/lib/profile-setup.test.ts — F9 專案設定的純函式：十一題、現值、推薦、改動、POST /profile。
```

`station-ui/src/lib/profile-setup.test.ts` 第 3 行的 import 換成：

```ts
import { NAMES, QUESTIONS, applies, baseName, changes, cur, evidence, lab, postProfile, profilesOf, projectFile, recOf, short, startAnswers } from './profile-setup';
```

`station-ui/src/lib/profile-setup.test.ts` 第 12-15 行的第一個 `it` 換成：

```ts
  it('eleven questions in the five groups, design.phone right after the screen question', () => {
    expect(QUESTIONS.map((q) => q.id)).toEqual(['main', 'push', 'sessions', 'inflight', 'ctx', 'lang', 'gates', 'floor', 'screen', 'phone', 'where']);
    expect(Q('inflight').opts.map((a) => a.o).slice(-2)).toEqual(['20', 'unlimited']);
  });
  it('design.phone is asked once a front end was found, unset by default, and each answer writes only that key', () => {
    expect([applies(Q('phone'), {}, null), applies(Q('phone'), {}, SUG)]).toEqual([false, true]);
    expect(Q('phone').opts.map((a) => [a.o, a.w])).toEqual([['ask', { 'design.phone': '' }], ['true', { 'design.phone': 'true' }], ['false', { 'design.phone': 'false' }]]);
    expect([Q('phone').b, startAnswers(null).phone, NAMES['design.phone']]).toEqual(['verify', 'ask', '手機版面']);
  });
  it('design.phone writes true or false, clears a set value on 未設, and leaves an unset one alone', () => {
    const on = profilesOf({ sessions: [], profiles: { projects: { 'F:\\ph': { values: { 'design.phone': true } } } } });
    const base = startAnswers(SUG);
    const pick = (p: typeof P, o: string) => changes(p, 'F:\\ph', { ...base, phone: o }, {}, SUG, false).find((c) => c.k === 'design.phone');
    expect(pick(on, 'true')).toBeUndefined();
    expect(pick(on, 'false')).toEqual({ k: 'design.phone', from: 'true', to: 'false' });
    expect(pick(on, 'ask')).toEqual({ k: 'design.phone', from: 'true', to: '' });
    expect(pick(P, 'ask')).toBeUndefined();
    expect(pick(P, 'true')).toEqual({ k: 'design.phone', from: '', to: 'true' });
  });
  it('names design.phone values the way the rail shows them', () => {
    expect([lab('design.phone', ''), lab('design.phone', 'true'), lab('design.phone', 'false')]).toEqual(['未設', '要', '不要']);
  });
```

2. Run them and watch them fail:

```
node --test tests/group-report-name.test.js
cd station-ui && npx vitest run src/lib/profile-setup.test.ts
```

預期：node 那邊只有新加的 guard 那條紅（guard 還放行帶 stem 的報告）；vitest 新加的四條紅（沒有 `phone` 題、`NAMES` 沒有 `design.phone`），其餘綠。

3. Write the guard rule. 在 `hooks/guard.js`，把 :59 這一行

```js
    if (!new RegExp('^' + stage + '(?:-\\d+)?(?:-g\\d+)?\\.md$').test(name)) return null;
```

`hooks/guard.js` 的這一行換成：

```js
    // build-20: a group report carries its plan's stem (`build-g1-<stem>.md`); the
    // commit, failure and answer files beside it are not the stage's report.
    const named = new RegExp('^' + stage + '(?:-\\d+)?(?:-g\\d+(?:-(.+))?)?\\.md$').exec(name);
    if (!named || (named[1] && /(?:^|-)(?:commit|failed|answer)$/.test(named[1]))) return null;
```

:46 的註解 `` `<stage>[-<lap>][-g<N>].md` `` 換成 `` `<stage>[-<lap>][-g<N>[-<plan stem>]].md` ``。

4. Write the eleventh question. 在 `station-ui/src/lib/profile-setup.ts`，第 1-2 行的檔頭註解換成：

```ts
// station-ui/src/lib/profile-setup.ts — F9 專案設定的純函式（mockup-F9.html settings-profile）。五組十一題：前十題照
// assets/station/settings-page.js questions() 搬來，第十一題是 design.phone（TODO station-ui-13）；現值、推薦、要寫的改動，與 POST /profile 的一次寫入。
```

`station-ui/src/lib/profile-setup.ts` 第 15 行 `AUTHOR` 換成：

```ts
export const AUTHOR: Record<string, string> = { main: 'merge', push: 'false', sessions: 'some', inflight: '8', ctx: 'rw', lang: 'en', gates: 'survey', floor: 'sonnet', screen: 'opus', phone: 'ask', where: 'term' };
```

在 `station-ui/src/lib/profile-setup.ts` 的 `screen` 題（第 55-58 行）的 `] },` 之後、`where` 題之前插入：

```ts
  { id: 'phone', b: 'verify', cond: 'front', title: '這個專案要手機版面嗎？', why: '定 design 畫 mockup 時要不要加畫手機框、載入手機規則。不設時 design 第一次遇到前端工作會問一次，答案寫回這裡。', tip: 'design.phone 已經是 {phone}', opts: [
    O('ask', '還沒決定，到時再問', '不設；design 第一次遇到前端工作時問你', '未設', { 'design.phone': '' }),
    O('true', '要', 'mockup 加畫手機框，載入手機規則', null, { 'design.phone': 'true' }),
    O('false', '不要，只畫桌面', '不畫手機框', '不要', { 'design.phone': 'false' })] },
```

`station-ui/src/lib/profile-setup.ts` 第 65-69 行 `NAMES` 的最後一列換成（加上 `design.phone`）：

```ts
  'gate.station': 'gate 頁等你', 'gate.away': '離開前', 'design.mockup': '畫 mockup', 'design.phone': '手機版面',
};
```

5. 在 `station-ui/src/components/ProfileSetup.tsx`，第 1 行換成：

```tsx
// station-ui/src/components/ProfileSetup.tsx — 設定頁的專案設定：#/settings?view=profile 的十一題（一次一個專案，
```

`station-ui/src/components/ProfileSetup.tsx` 第 63 行換成：

```tsx
        <p className={MUTED + ' m-0 max-w-[65ch]'}>十一題快速設定，每題都先選好推薦：有紀錄的照你的紀錄，沒有的用作者推薦。</p>
```

`station-ui/src/components/ProfileSetup.tsx` 第 284 行換成：

```tsx
/** mockup-settings settings-suggest：最多 5 列，其餘在「看全部」（#/settings?view=profile 的十一題）。 */
```

6. Run them and watch them pass，連同 guard 的既有測試、設定頁元件測試與型別檢查：

```
node --test tests/group-report-name.test.js tests/guard-handoff-write.test.js tests/guard.test.js
cd station-ui && npx vitest run src/lib/profile-setup.test.ts src/components/ProfileSetup.test.tsx src/components/Settings.test.tsx && npx tsc --noEmit
```

預期：全綠；`tsc` 無輸出；`git grep -n "十題" -- station-ui/src/components/ProfileSetup.tsx station-ui/src/lib/profile-setup.ts` 沒有輸出。

7. Commit：

```
hooks/guard.js
tests/group-report-name.test.js
station-ui/src/lib/profile-setup.ts
station-ui/src/lib/profile-setup.test.ts
station-ui/src/components/ProfileSetup.tsx

feat(station): design.phone is the eleventh settings question; guard keeps agents off stem-named group reports (build-20)
```

## Task 3: group brain 的審查檔名；users.md 的 nature 與 Screens；遠端 chip 被拒的原因，在 Desktop 上實按

**Files:**
- Modify: `agents/fankeel-brain.md` — `## On a build stage` 加一條 group brain 的審查檔名；:144 的 `review-<n>.txt` 改成 `review-<plan stem>-<n>.txt`
- Modify: `docs/02-architecture/users.md` — `nature: tool, app`、Shell 那句改成 V4 頂列與 `/m` 兩分頁、`## Screens`；Pane 段的遠端 chip 句後補一句被拒時 toast 說什麼
- Read: `skills/fankeel-build/SKILL.md:250-252` — skill 的 `review-<n>.txt`（不改）
- Read: `lib/designtraits.js:40-73` — `nature:` 與 `kind:` 怎麼被讀
- Read: `skills/fankeel-design/rules/screen-jobs.md:14-22` — 可用的 kind
- Read: `station-ui/src/components/Shell.tsx` — users.md Shell 句點名的檔（D 組改它，這裡不改）
- Read: `lib/remote.js` — users.md Shell 句點名的 `/m` 轉送
- Read: `hooks/pane.ts:751-800` — `pressRemote`、`REMOTE_BUSY`、`REMOTE_NONE`（9deeda8a8、cce30d7ab 已落地，不改）
- Read: `tests/pane-remote-press.test.js:150-184` — 被拒顯示原因已有測試鎖住
- Test: `tests/brief-group.test.js` — 檔尾加 brain 規則那條（`tests/group-report-name.test.js` 已由 Task 1、2 寫，不再加第三個任務）

**Interfaces:**
- Consumes: none
- Produces: none

**Flows:** none

**Dispatch:** user — Pane 只在 Claude Code Desktop 裡畫，「session 在跑 turn 時按」要使用者的滑鼠在那一刻按；沒有 subagent 能代勞。第 1-2 步與第 6 步的文件由 session 寫。

1. Write the brain rule and users.md（session，不等實按）。先在 `tests/brief-group.test.js` 檔尾加上：

```js
test('a group brain saves each review under its plan stem, on the Agents path and the Workflow path', () => {
  const text = fs.readFileSync(path.join(__dirname, '..', 'agents', 'fankeel-brain.md'), 'utf8').replace(/\s+/g, ' ');
  assert.match(text, /A group brain saves each review as `review-<plan stem>-<n>\.txt`, not the skill's `review-<n>\.txt`/);
  assert.match(text, /Save each `implementer` to `review-<plan stem>-<n>\.txt` beside your report/);
});
```

跑 `node --test tests/brief-group.test.js`，只有這條紅。再在 `agents/fankeel-brain.md` 的 `## On a build stage`，`` `hands: <n>, <n>`. `` 那條（:128-133）之後、`- A group goes as one Workflow` 之前插入：

```md
- A group brain saves each review as `review-<plan stem>-<n>.txt`, not
  the skill's `review-<n>.txt`: two plans built at once share one task
  directory, and each has a task 1.
```

`agents/fankeel-brain.md` :144 的 `` per task. Save each `implementer` to `review-<n>.txt` beside your report, `` 換成：

```md
  per task. Save each `implementer` to `review-<plan stem>-<n>.txt` beside your report,
```

在 `docs/02-architecture/users.md`，第 9 行（`fankeel keeps long Claude Code tasks …`）之後空一行插入：

```md
nature: tool, app
```

`docs/02-architecture/users.md` 第 14 行的 `- Shell:` 整行換成：

```md
- Shell: the React station's frame, `Shell` in `station-ui/src/components/Shell.tsx` — one full-width top bar: the project switch, the four tabs 現在, 工作, 檔案 and 回顧 (the open one underlined), then ⌘K search, the bell with the gates waiting, and the preferences gear; there is no side nav. The phone page at `/m` has two tabs, 現在 and 完成, and drills in from a row to its session. The station is served at `/v2` (the bundle the Framework line names), which a paired phone reaching it through the tailnet is sent on to `/m` from unless it asks `?full=1` (`lib/remote.js`).
```

`docs/02-architecture/users.md` 檔尾 `roles ↔ render.json: match` 之後空一行加上：

```md
## Screens

- 現在 (Now: the sessions waiting at a gate and what is running, on one screen) — kind: dashboard
- 工作 (Work: a task card with its tabs Diff, Gate, Dispatch, Trail and Chat, and the drawer of changed files)
- 檔案 (Files: the tree, search, content and diff against HEAD, and editing)
- 回顧 (Review: overview, dashboard, explore and spend over tasks and versions) — kind: dashboard
- 偏好 (Preferences: the settings page, moved into the frame as it was)
- /m 現在 (phone: the gate cards on top, then the running sessions) — kind: phone-home
- /m 完成 (phone: the tasks that finished)
- /m session (phone: one session, its chat and its changed files)
- /m 檔案 (phone: a changed file, read only)
- Pane overview (the side pane inside Claude Code: does this session need me now) — kind: dashboard
```

2. Run the brain and doc checks, and see the app rules load, then commit:

```
node --test tests/brief-group.test.js tests/agents.test.js tests/brief.test.js tests/brief-build-rules.test.js
node --test tests/users-doc.test.js tests/worktree-land-order.test.js tests/design-traits.test.js tests/design-traits-nature.test.js tests/design-screen-jobs-docs.test.js
node scripts/design-traits.js
```

預期：測試全綠；`design-traits.js` 印出含 `operate	…	nature: tool, app`、`screen-jobs	…	users.md declares kind:`、`app	…	nature: tool, app` 三行（`mobile-web` 照舊由 render.json 帶出）。

```
agents/fankeel-brain.md
tests/brief-group.test.js
docs/02-architecture/users.md

docs(users): users.md declares nature and screens, and the V4 shell; group brains name review files by plan stem (build-20)
```

3. 使用者在 Claude Code Desktop 開著 Pane 的 overview，session 閒置時按一次底列的「遠端」chip，記下：Remote Control 有沒有打開、有沒有 toast。
4. 讓 session 跑一個長一點的 turn（例如請它讀一個大檔），跑的當下再按一次 chip，記下 toast 的原文。預期是 `遠端沒打開：session 在跑，等它停下或打 /remote-control`（`hooks/pane.ts:758`）。
5. 兩次都對（閒置打開或顯示連結、跑 turn 時出現上面那句 toast）才做第 6 步。任一次不對——沒有 toast、或 toast 不是那句——就停在這裡，把兩次看到的原樣告訴 session，這個任務不算完成，由 session 判斷回 build 修 `hooks/pane.ts`。
6. Write users.md（session）。在 `docs/02-architecture/users.md` 的 `The chip is a dot when connected, …` 那一行之後插入：

```md
  Pressing the chip runs /remote-control; when the host refuses it, a toast says why — the session is busy, so wait for it to stop or type /remote-control, or this surface cannot run the command, so type it.
```

7. Run the doc checks:

```
node --test tests/users-doc.test.js tests/worktree-land-order.test.js
```

預期：全綠。

8. Commit：

```
docs/02-architecture/users.md

docs(users): the remote chip says why a press opened nothing (pane-30, checked on Desktop)
```

## Coverage

| promise | task |
|---|---|
| group 報告檔名帶計畫名，平行組不再互蓋（`lib/handoff.js:158`、`lib/render.js:757`）；gate 頁照樣讀到帶 stem 的報告（`lib/gatereport.js:155-172`）；舊名斷言跟著改（`tests/brief.test.js:131`、`:151-152`、`tests/brief-group.test.js:52`）。 | Task 1 |
| guard 照樣護住帶 stem 的報告（`hooks/guard.js:59`）。 | Task 2 |
| 設定頁補 `design.phone`，題數字樣改十一題（`station-ui/src/components/ProfileSetup.tsx:1`、`:63`、`:284`）。 | Task 2 |
| group brain 的審查檔名帶計畫名（`agents/fankeel-brain.md:144` 與 Agents 路徑的新規則）；`skills/fankeel-build/SKILL.md` 不改。 | Task 3（第 1-2 步，不等實按） |
| users.md 加 `nature: tool, app` 與 `## Screens`。 | Task 3（第 1-2 步，不等實按） |
| Pane 遠端 chip 被拒時顯示原因（`hooks/pane.ts:755`）。 | Task 3（程式碼已在 9deeda8a8、cce30d7ab 落地，`tests/pane-remote-press.test.js:150-184` 鎖住；這組做 Desktop 實按與文件） |
| 重建 `assets/station-v2/`，新 bundle 上重拍 station 各頁；Pane 六個 tab 與 hover 由使用者在 verify 點一次。 | struck — group L 的範圍（index 的 L bundle 列，spec §9 第四點） |
| 延後：偏好設定頁（十項 `ui.*` 總表）、習慣統計、手機推播、`POST /profile` 依裝置限制可寫的鍵（判決 profile-prefs §4 的風險，記 TODO）。 | struck — spec 自己寫明延後，這輪沒有任務 |
