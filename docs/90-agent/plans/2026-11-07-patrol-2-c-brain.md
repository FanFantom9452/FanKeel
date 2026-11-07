---
status: design-intent
last_verified: 2026-11-07
---

# brain build 段改依站渲染 Implementation Plan

**Goal:** 把 `agents/fankeel-brain.md` 的 `## On a build stage` 裡最後一條 commit 檔 bullet 搬進 `lib/render.js` 的 `renderBrainBrief`，只在 build 站的 brief 出現。
**Architecture:** 先量 build brief 離 `BRIEF_MAX` 的餘裕；裸 build brief 實測 8136，加上約 1488 字元的原 bullet 會超過 9500，所以先縮短 brief 裡重複的固定文字，再把壓縮後的 commit 檔規則取代現有的 `commit file:` 那一行。agent 檔只留各站通用規則，`## On a build stage` 標題保留（brief 以反引號點名它）。
**Tech Stack:** Node `>=22.13`，`node --test`，無相依套件；`BRIEF_MAX` = 9500（`lib/render.js:841`），`tests/brief-build-rules.test.js` 另設裸 build brief ≤ 9000 的餘裕。
**Spec:** `../records/task-20261107T032623/survey.md`

## Global Constraints

由 `node F:/ymlab/fankeel-dist/scripts/map.js`、`CONTRIBUTING.md`（本 repo 沒有 `CLAUDE.md` 和 `AGENTS.md`）與 `package.json` 產生。

- 沒有 `CLAUDE.md`；慣例寫在 `CONTRIBUTING.md`。
- `package.json`：`"engines": { "node": ">=22.13" }`；沒有 `dependencies`，不加相依套件。
- 測試指令：`node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`（`npm test`）；快速版 `npm run test:fast`。implementer 只跑自己的測試檔，父層才跑 `suite.js --fast`。
- `lib/*.js` 是純函式，不從 `lib/` 伸進 `scripts/` 或 `hooks/`。
- `tests/*.test.js`：每個匯出名要有 importer；新檔必須先 `git add`，`tests/source.test.js` 才看得到。
- 版本號只用 `scripts/version.js` 動，不手改任何一個檔。
- 每次 fankeel 變更都發版（auto-memory）：此變更改了 agent 檔和 `lib/`，視為行為變更，由 controller 在 land 後 bump patch；implementer 不碰版本。
- `BRIEF_MAX = 9500`（`lib/render.js:841`）：超過時 brief 先丟最舊的 context；`tests/brief.test.js:133`、`:390`、`:584`、`:595` 與 `tests/brief-task-cut.test.js:42` 都以 `sizeAtReference(text) <= BRIEF_MAX` 斷言。
- `tests/brief-build-rules.test.js` 最後一個測試：裸 build brief ≤ 9000，註解寫明「shorten the new lines rather than raise this」，所以不調高這個數。
- Claude Code 對單一 additionalContext 的上限是 10,000 字元（`lib/render.js` 的 `renderBrainBrief` 註解）。
- `tests/render.test.js:1005`：brief 必須以反引號點名 `## On a build stage` 與 `## Return`，且兩者都是 `agents/fankeel-brain.md` 的標題。
- TODO 條目由 `scripts/todo.js` 管；完成用 `todo.js done <id> --sha <sha>`，不手改條目檔。
- commit 訊息結尾加 `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`。

## Risks

- 縮短固定文字時改到被測試逐字斷言的行 — Task 1、Task 2 — 動手前 `grep -n` 該行在 `tests/` 的引用，改一行跑一次自己的測試檔。
- 搬完後裸 build brief 仍超過 9000（原 bullet 約 1488 字元，壓縮後約 900 字元，預估 8881，餘裕只有約 120） — Task 2 — 先跑量測指令；超過就再縮 bullet 文字，不調高 9000 也不調高 `BRIEF_MAX`。
- design、plan 站的 brief 已有自己的 `You cannot commit` 行，不能用那句當「其他站不含」的標記 — Task 2 — 標記用只屬於 build 的 `one block per task that returned since the last commit`。
- `tests/brief.test.js:532`、`:536`、`:889-891` 現在讀的是 agent 檔；搬走後這幾條會失敗 — Task 2 — 同一任務把它們改成讀 build brief。

## Task 1: 量餘裕並縮短 group report 行

**Files:**
- Modify: `lib/render.js:726` — `group report:` 那一行的尾巴縮短
- Read: `tests/brief.test.js` — 本任務不改它，只確認 `group report:` 的既有斷言（`:130` 附近）仍成立
- Test: `tests/brief-group-line.test.js`

**Interfaces:**
- Consumes: none
- Produces: `renderBrainBrief` 的 `group report:` 行改為 `  - group report: <group path> instead of <handoff> — rules: your agent file's \`## Return\` and \`## On a build stage\`.`；裸 build brief 少約 90 字元。Task 2 依這份餘裕放進 commit 檔規則。

**Dispatch:** implementer, sonnet — 一行字串置換加一個測試，程式碼已在計畫裡。

- [ ] **Step 1: 量現在的裸 build brief（前提）**

Run:

```
node --test tests/brief-build-rules.test.js
node -e "const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');const {sizeAtReference}=require('./lib/render.js');const mk=require('./tests/tmp.js');const S='aaaaaaaa-0000-4000-8000-000000000001';const r=mk('m-');fs.mkdirSync(path.join(r,'.fankeel','sessions'),{recursive:true});fs.writeFileSync(path.join(r,'.fankeel','profile.json'),JSON.stringify({'stage.agents':['build']}));fs.writeFileSync(path.join(r,'.fankeel','sessions',S+'.json'),JSON.stringify({task:'rework the colour ramp',claims:['statusline.ps1'],stage:'build',active:true,started:'2026-09-19T09:30:12.345Z',updated:new Date().toISOString()}));const o=execFileSync(process.execPath,['hooks/brief.js'],{input:JSON.stringify({session_id:S,cwd:r,hook_event_name:'SubagentStart',agent_id:'a1',agent_type:'fankeel:fankeel-brain'}),encoding:'utf8',env:Object.assign({},process.env,{CLAUDE_PROJECT_DIR:r,CLAUDE_CONFIG_DIR:mk('c-')})});console.log(sizeAtReference(JSON.parse(o).hookSpecificOutput.additionalContext))"
```

Expected: 第二條印出 `8136`（2026-11-07 在 HEAD `969ba5d9e` 量得）。記下這個數；若不是，後面「預估」的數字以你量到的為準，餘裕 = 9000 − 量到的數 − 約 900（Task 2 的 bullet）。

- [ ] **Step 2: 寫會失敗的測試**

Write `tests/brief-group-line.test.js`:

In `tests/brief-group-line.test.js`, create the file with:

```js
'use strict';

// docs/90-agent/todo/brain-2.md: the build brief's fixed text is shortened so the
// commit-file rule can move into it without crowding BRIEF_MAX.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const mkTmp = require('./tmp.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'brief.js');
const SESSION = 'aaaaaaaa-0000-4000-8000-000000000001';

function buildBrief() {
  const root = mkTmp('fankeel-groupline-');
  fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
  fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': ['build'] }));
  fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SESSION + '.json'), JSON.stringify({
    task: 'rework the colour ramp', claims: ['statusline.ps1'], stage: 'build', active: true,
    started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(),
  }));
  const out = execFileSync(process.execPath, [HOOK], {
    input: JSON.stringify({ session_id: SESSION, cwd: root, hook_event_name: 'SubagentStart', agent_id: 'a1', agent_type: 'fankeel:fankeel-brain' }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: mkTmp('fankeel-cfg-') }),
  });
  return JSON.parse(out).hookSpecificOutput.additionalContext;
}

test('the group report line points at both headings in one short clause', () => {
  const line = buildBrief().split('\n').find((l) => l.startsWith('  - group report:'));
  assert.ok(line, 'the build brief has a group report line');
  assert.match(line, /^ {2}- group report: \S+ instead of \S+ — rules: your agent file's `## Return` and `## On a build stage`\.$/);
  assert.doesNotMatch(line, /the commit file and the floor model/);
});
```

- [ ] **Step 3: 跑它，確認失敗**

Run: `node --test tests/brief-group-line.test.js`
Expected: FAIL，訊息含 `the commit file and the floor model` 仍在行內。

- [ ] **Step 4: 改 render.js**

In `lib/render.js`, in `renderBrainBrief` under `if (stage === 'build') {`, replace the `group report:` push with:

```js
        lines.push('  - group report: ' + groupHandoff + ' instead of ' + handoff + ' — rules: your agent file\'s `## Return` and `## On a build stage`.');
```

- [ ] **Step 5: 跑測試，確認通過**

Run: `node --test tests/brief-group-line.test.js tests/brief-build-rules.test.js`
Expected: 全部 PASS（包含 `tests/render.test.js` 的標題檢查所需的兩個標題仍在行內，用 `node --test tests/render.test.js` 再確認一次）。

- [ ] **Step 6: Commit**

```
git add tests/brief-group-line.test.js lib/render.js
git commit -m "chore: shorten the build brief's group report line"
```

## Task 2: commit 檔規則改由 build brief 渲染

**Files:**
- Modify: `lib/render.js:727` — 用壓縮後的 commit 檔規則取代 `commit file:` 那一行
- Modify: `agents/fankeel-brain.md:121-143` — 刪掉 `## On a build stage` 的 `You cannot commit` bullet，其餘保留
- Modify: `tests/brief.test.js:530-537`、`:889-891` — 原本讀 agent 檔的 commit 斷言改讀 build brief
- Test: `tests/brief-commit-rule.test.js`

**Interfaces:**
- Consumes: Task 1 的 `group report:` 行已縮短，裸 build brief 少約 90 字元。
- Produces: build 站 brain brief 含一行 `  - commit file: <path> — you cannot commit …`，載有 commit 檔規則；其他站的 brief 與 `agents/fankeel-brain.md` 都不含 `one block per task that returned since the last commit` 這句。

**Dispatch:** implementer, sonnet — 規則文字與測試都在計畫裡，搬運加改斷言。

- [ ] **Step 1: 寫會失敗的測試**

In `tests/brief-commit-rule.test.js`, create the file with:

```js
'use strict';

// docs/90-agent/todo/brain-2.md: the commit-file rule is the build stage's alone, so
// the build brain's brief carries it and agents/fankeel-brain.md, which every stage
// reads, does not.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const { sizeAtReference, BRIEF_MAX } = require('../lib/render.js');
const mkTmp = require('./tmp.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'brief.js');
const SESSION = 'aaaaaaaa-0000-4000-8000-000000000001';

function briefFor(stage) {
  const root = mkTmp('fankeel-commitrule-');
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

const MARK = /one block per task that returned since the last commit/;

test('the build brain brief carries the commit-file rule', () => {
  const build = briefFor('build');
  assert.match(build, /^ {2}- commit file: \S+ — you cannot commit/m);
  assert.match(build, MARK);
  assert.match(build, /a line `---` between blocks/);
  assert.match(build, /opening `into <path>` when your brief has a `worktree:` line/);
  assert.match(build, /return `commit \S+` and nothing else/);
  assert.match(build, /The controller commits and messages you `<base>\.\.<sha>`/);
  assert.match(build, /`tests\/escape-scan\.test\.js`, not `<repo>\/tests\/escape-scan\.test\.js`/);
  assert.match(build, /`commit\.js: block <n>: <why>`/);
  assert.match(build, /`profile: <file> does not parse — its values were skipped` is a warning/);
});

test('no other stage brief carries it', () => {
  for (const stage of ['survey', 'design', 'plan', 'verify', 'audit', 'land']) {
    const text = briefFor(stage);
    assert.doesNotMatch(text, MARK, stage);
    assert.doesNotMatch(text, /commit\.js: block <n>/, stage);
  }
});

test('the agent file no longer holds the commit-file bullet, and keeps the rest of the build section', () => {
  const agent = fs.readFileSync(path.join(__dirname, '..', 'agents', 'fankeel-brain.md'), 'utf8').replace(/\s+/g, ' ');
  assert.doesNotMatch(agent, /You cannot commit: `git commit` and `git add` are refused to you/);
  assert.doesNotMatch(agent, MARK);
  assert.match(agent, /## On a build stage/);
  assert.match(agent, /You have no Edit\. A task whose Dispatch line says in-session/);
  assert.match(agent, /A group goes as one Workflow/);
});

test('the bare build brief stays within the margins with the rule in it', () => {
  const size = sizeAtReference(briefFor('build'));
  assert.ok(size <= 9000, 'bare build brief is ' + size + '; shorten the rule rather than raise 9000');
  assert.ok(size <= BRIEF_MAX, 'bare build brief is ' + size + ' over BRIEF_MAX');
});
```

- [ ] **Step 2: 跑它，確認失敗**

Run: `node --test tests/brief-commit-rule.test.js`
Expected: FAIL（第一、三個測試：build brief 還沒有該行，agent 檔還有該 bullet）。

- [ ] **Step 3: 在 render.js 換掉 `commit file:` 行**

In `lib/render.js`, in `renderBrainBrief` under `if (stage === 'build') {`, replace the line that pushes `'  - commit file: ' + commit + ' — return `commit ' + commit + '` once it is written.'` with:

```js
        lines.push('  - commit file: ' + commit + ' — you cannot commit (`git commit`, `git add` are refused). Ask only when none of your implementers is still running, never per task: write that file with one block per task that returned since the last commit — the paths it owns one per line, relative to the git repository root (`tests/escape-scan.test.js`, not `<repo>/tests/escape-scan.test.js`), a blank line, its commit message — a line `---` between blocks, the file opening `into <path>` when your brief has a `worktree:` line; return `commit ' + commit + '` and nothing else. The controller commits and messages you `<base>..<sha>` per block (`<paths>: <base>..<sha>` for several), each that task\'s review range. A reply `commit.js: <why>` (`commit.js: block <n>: <why>` after landed blocks) about your file or paths: fix it and ask again; the same twice, or any other why, blocks the stage: say so. `profile: <file> does not parse — its values were skipped` is a warning: name it in your report.');
```

- [ ] **Step 4: 量尺寸**

Run: `node --test tests/brief-commit-rule.test.js tests/brief-build-rules.test.js`
Expected: 尺寸測試 PASS。若 `bare build brief is N` 超過 9000，縮短上面這一行的文字（不刪 Step 1 測試逐字斷言的片段），重跑；不調高 9000。

- [ ] **Step 5: 刪 agent 檔的 bullet**

In `agents/fankeel-brain.md`, in `## On a build stage` (beginning around line 121), delete the whole first bullet that begins `- You cannot commit: \`git commit\` and \`git add\` are refused to you.` and ends `Return the report path when the whole stage is done or blocked.` (up to, not including, `- You have no Edit.`). The section then reads:

```markdown
## On a build stage

Your brief names the commit file and the floor model these rules use.

- You have no Edit. A task whose Dispatch line says in-session goes to
```

(the lines after `- You have no Edit.` stay as they are.)

- [ ] **Step 6: 把 `tests/brief.test.js` 的 commit 斷言改讀 build brief**

In `tests/brief.test.js`, in the test whose commit-file assertions start near line 530, replace the first assertion (`:532`, the one on "You cannot commit") with:

```js
  assert.match(build, /you cannot commit \(`git commit`, `git add` are refused\)\. Ask only when none of your implementers is still running[^\n]*return `commit \S+` and nothing else\. The controller commits and messages you `<base>\.\.<sha>`/);
```

In `tests/brief.test.js`, replace the assertion at `:536` (the one on "Paths are relative to the root of the git repository") with:

```js
  assert.match(build, /`tests\/escape-scan\.test\.js`, not `<repo>\/tests\/escape-scan\.test\.js`\)[^\n]*The controller commits[^\n]*A reply `commit\.js: <why>` \(`commit\.js: block <n>: <why>` after landed blocks\)[^\n]*`profile: <file> does not parse — its values were skipped` is a warning: name it in your report/);
```

In `tests/brief.test.js`, there is a second test at `:889-891`.
It checks that the build brain asks for a commit only when none of its implementers is running.
In that test, replace the three agent-file assertions with:

```js
  assert.match(build, /Ask only when none of your implementers is still running, never per task: write that file/);
  assert.match(build, /one block per task that returned since the last commit, the paths it owns one per line, relative to the git repository root/);
  assert.match(build, /a line `---` between blocks, the file opening `into <path>` when your brief has a `worktree:` line/);
```

- [ ] **Step 7: 跑測試，確認通過**

Run: `node --test tests/brief-commit-rule.test.js tests/brief-build-rules.test.js tests/brief.test.js tests/brief-task-cut.test.js tests/render.test.js`
Expected: 全部 PASS。

- [ ] **Step 8: Commit**

```
git add tests/brief-commit-rule.test.js lib/render.js agents/fankeel-brain.md tests/brief.test.js
git commit -m "feat: render the build brain's commit-file rule only on a build stage"
```

## Task 3: 關閉 brain-2

**Files:**
- Modify: `docs/90-agent/todo/brain-2.md` — `todo.js done` 改寫此條目，不手改

**Interfaces:**
- Consumes: Task 2 已 commit。
- Produces: none

**Dispatch:** implementer, sonnet — 一條指令。

- [ ] **Step 1: 關閉 TODO**

Run:

```
node F:/ymlab/fankeel-dist/scripts/todo.js done brain-2 --sha $(git rev-parse HEAD)
```

Expected: 印出 `brain-2` 已完成。

## Coverage

| promise | task |
|---|---|
| `agents/fankeel-brain.md` 不再含 build 專段（commit 檔那一條 bullet；worktree 規則已搬走）。 | Task 2 |
| `tests/brief.test.js` 的 build brief 仍 ≤ `BRIEF_MAX` 9500。 | Task 2 |
| 新測試證明 build 站的 brief 含那幾條規則，其他站（survey、design、plan、land 等）的 brief 不含。 | Task 2 |
| 動手前先量 build brief 現在離 9500 還有多少字元（`BRIEF_MAX`，`lib/render.js:841`）。餘裕不夠放那幾段時，先決定 brief 裡哪些可以縮 | Task 1 |
