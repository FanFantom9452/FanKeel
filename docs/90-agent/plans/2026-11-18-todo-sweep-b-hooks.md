---
status: design-intent
last_verified: 2026-11-18
---

# TODO 全表盤點 B 組：叫醒閘門、commit.js 回傳碼、遞迴搜尋 Implementation Plan

**Goal:** 擋下對「已交報告、又不是 brain 或 judge」的 agent 的 SendMessage，讓 commit.js 成功時穩定回 0，並讓 guard 拒絕掃過大目錄的遞迴搜尋。
**Architecture:** 新的 PreToolUse hook `hooks/wake-gate.js` 掛在現有 SendMessage matcher 下、`hooks/relay-cap.js` 旁邊，用 A 組的 `handedBack(file, since)` 讀目標 transcript，用 `.fankeel/build/spawn/<id>.json` 讀型別。commit.js 的回傳碼只在 CLI 出口設一次。遞迴搜尋規則寫成 `lib/guard.js` 的 `recursiveSearchReason`，由 `brainGitReason` 先問它——`hooks/guard.js` 已經對每個子代理的 shell 呼叫 `brainGitReason`，所以不必改那個檔。
**Tech Stack:** Node >= 22.13（`package.json` engines），`node:test`，沒有任何外部套件。
**Spec:** [../../../.fankeel/build/task-20261117T162222/design.md](../../../.fankeel/build/task-20261117T162222/design.md)（本組的規格是 `docs/90-agent/todo/handback-1.md`、`commit-9.md`、`guard-17.md` 的修法與完成條件）
**Planned at:** 20fa06391

## Global Constraints

- Node 版本下限 `>=22.13`（`package.json:8`）；`package.json` 沒有 `dependencies`，不准新增套件。
- 每個 hook 在每條路徑都 exit 0：用 `lib/hook.js` 的 `run(main)` 包住，拒絕用 `refuse(reason)`（`lib/hook.js:113`）；理由文字以 `fankeel: ` 開頭，和 `hooks/relay-cap.js:43` 一樣。
- `.claude-plugin/plugin.json` 裡每個 hook 的 `"timeout": 5`（`.claude-plugin/plugin.json:209`）。
- `hooks/*.js` 必須與 plugin.json 引用的檔案完全一致（`tests/inventory.test.js:74`）；hook 總數寫在 `docs/01-guide/development.md:292`、`tests/hook.test.js:3`，由 `tests/contract.test.js:300` 對數；Task 1 第 6 步在同一個 commit 改這三處。
- `lib/` 不 require `scripts/` 或 `hooks/`（`.fankeel/map.md:62`）。
- `lib/`、`scripts/` 裡每個子行程呼叫都帶 `windowsHide: true`（`tests/windows-hide.test.js:20` 掃這兩個目錄）。
- `lib/`、`hooks/`、`scripts/` 用 4 格縮排；測試檔照鄰居：`tests/relay-cap.test.js` 2 格、`tests/commit.test.js` 4 格。
- 測試用 `node:test` 與 `node:assert/strict`，暫存目錄一律從 `tests/tmp.js` 拿；會建 git 倉庫的測試名稱帶 `@slow`（`tests/commit.test.js:38`，`npm run test:fast` 用 `--test-skip-pattern=@slow` 跳過，`package.json:12`）。
- commit 訊息符合 `commit.format`：`^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`（`.fankeel/profile.json:24`）。
- 實作者只跑自己的測試檔，不跑整套。

## Risks

- 新增 `hooks/wake-gate.js` 讓 hook 數從 17 變 18，`tests/contract.test.js:300` 對數 — Task 1 — 第 6 步同一個 commit 把 `tests/contract.test.js:303-304` 的 `WORDS` 補上 `eighteen`、`tests/hook.test.js:3` 與 `docs/01-guide/development.md:292` 的「seventeen」改「eighteen」；`development.md:298` 的「The other nine」不動（wake-gate 掛 PreToolUse，算 load-bearing）。第 7 步連同 contract.test.js 一起跑。
- A 組若改了 `handedBack` 的簽名 — Task 1 — 動手前先讀 `lib/handoff.js` 的 `function handedBack(file, since)`（20fa06391 時在 `:1057`），確認仍回 boolean、`since` 仍是毫秒。
- `payload.transcript_path` 在子代理（例如 brain）送 SendMessage 時指的是哪一份 transcript 沒量過；`lib/children.js:34` 用同樣的 `sessionDirOf(transcriptPath)` 找子代理檔 — Task 1 — 找不到檔就放行，所以最壞是漏擋，不會誤擋。
- commit-9 的 exit 2 可能根本不是 commit.js 回的（例如主控在同一行接了別的指令）— Task 2 — 先跑新測試：在 HEAD 就通過的話，照 Task 2 第 2 步記下重現步驟。
- `.fankeel/build` 底下的遞迴搜尋一律拒絕，也包括 agent 搜自己的 scratch — Task 3 — 單一檔案（`fs.statSync(...).isFile()`）不算遞迴，照樣放行；測試鎖住這一點。

## Task 1: 叫醒閘門 hook

**Files:**
- Modify: `hooks/wake-gate.js` — 新檔：SendMessage 的 PreToolUse 檢查
- Modify: `.claude-plugin/plugin.json` — 在 SendMessage matcher 那一組加上 wake-gate.js
- Modify: `docs/01-guide/development.md` — `:292` hook 總數 seventeen → eighteen
- Read: `lib/handoff.js` — `handedBack(file, since)`，A 組擁有，不改
- Read: `lib/children.js` — spawn 紀錄的位置與欄位（`.fankeel/build/spawn/<id>.json`，`subagentType`）
- Read: `lib/usage.js` — `sessionDirOf(transcriptPath)`
- Read: `lib/agentfile.js` — `baseAgent(type)`
- Read: `lib/json.js` — `readObject(file)`
- Read: `hooks/relay-cap.js` — 同一個 matcher 下的鄰居，照它的寫法
- Read: `lib/registry.js` — `rootFor`、`readSession`
- Read: `lib/hook.js` — `run`、`parse`、`refuse`
- Read: `tests/tmp.js` — 測試的暫存目錄
- Read: `tests/inventory.test.js` — 第 5、7 步跑它，不改
- Read: `tests/relay-cap.test.js` — 第 5、7 步跑它，不改
- Test: `tests/wake-gate.test.js`
- Test: `tests/contract.test.js` — `:303-304` 的 `WORDS` 補 `eighteen`
- Test: `tests/hook.test.js` — `:3` 註解 seventeen → eighteen

**Interfaces:**
- Consumes: `handedBack(file, since)` — A 組，`lib/handoff.js`，回 boolean；`since` 傳 `0`，表示任何時間交過都算
- Produces: none

**Dispatch:** implementer, sonnet

1. Write the failing test。在 `tests/wake-gate.test.js` 寫：

在 `tests/wake-gate.test.js`：

```js
'use strict';

// handback-1: a SendMessage to an agent that has already handed back resumes
// it, and its second report never reaches the controller. hooks/wake-gate.js
// refuses that send, except to a fankeel-brain or a fankeel-judge, whose
// second reports do arrive.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const ROOT = path.join(__dirname, '..');
const HOOK = path.join(ROOT, 'hooks', 'wake-gate.js');
const SESSION = 'aaaaaaaa-0000-4000-8000-0000000000e7';
const AGENT = 'a1b2c3d4e5f6a7b8c';

function line(o) {
  return JSON.stringify(o) + '\n';
}

// A transcript whose agent called SubagentHandback and was told it succeeded.
function handedBackLines() {
  return line({ type: 'assistant', timestamp: '2026-11-18T01:00:00.000Z', message: { content: [{ type: 'tool_use', id: 'toolu_hb', name: 'SubagentHandback', input: { message: 'done' } }] } })
    + line({ type: 'user', timestamp: '2026-11-18T01:00:01.000Z', message: { content: [{ type: 'tool_result', tool_use_id: 'toolu_hb', content: '{"success": true}' }] } });
}

function workingLines() {
  return line({ type: 'assistant', timestamp: '2026-11-18T01:00:00.000Z', message: { content: [{ type: 'text', text: 'reading' }] } });
}

// One project: a session record, a spawn record per agent (unless type is
// undefined) and each agent's transcript under <session>/subagents/.
function project(agents, active = true) {
  const root = tmp('fankeel-wake-gate-');
  fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
  fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SESSION + '.json'), JSON.stringify({
    task: 't', claims: [], stage: 'build', active, started: '2026-11-18T00:00:00.000Z', updated: new Date().toISOString(),
  }));
  const spawn = path.join(root, '.fankeel', 'build', 'spawn');
  fs.mkdirSync(spawn, { recursive: true });
  const transcript = path.join(root, 'transcripts', SESSION + '.jsonl');
  const sub = path.join(root, 'transcripts', SESSION, 'subagents');
  fs.mkdirSync(sub, { recursive: true });
  fs.writeFileSync(transcript, '');
  for (const [id, a] of Object.entries(agents)) {
    if (a.type !== undefined) {
      fs.writeFileSync(path.join(spawn, id + '.json'), JSON.stringify({ prompt: 'p', subagentType: a.type, parentAgentId: '', at: '2026-11-18T00:59:00.000Z' }));
    }
    fs.writeFileSync(path.join(sub, 'agent-' + id + '.jsonl'), a.back ? handedBackLines() : workingLines());
  }
  return { root, transcript };
}

function send(p, to) {
  return execFileSync(process.execPath, [HOOK], {
    input: JSON.stringify({
      session_id: SESSION, cwd: p.root, transcript_path: p.transcript, hook_event_name: 'PreToolUse',
      tool_name: 'SendMessage', tool_input: { to, message: 'one more thing' },
    }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: p.root, CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-') }),
  });
}

test('a SendMessage to an implementer that handed back is denied, with a fresh dispatch asked for', () => {
  const out = JSON.parse(send(project({ [AGENT]: { type: 'fankeel:fankeel-implementer', back: true } }), AGENT));
  assert.equal(out.hookSpecificOutput.permissionDecision, 'deny');
  const why = out.hookSpecificOutput.permissionDecisionReason;
  assert.match(why, /^fankeel: agent a1b2c3d4e5f6a7b8c \(fankeel-implementer\) has already handed back/);
  assert.match(why, /Dispatch a fresh fankeel-implementer/);
  assert.match(why, /agent-a1b2c3d4e5f6a7b8c\.jsonl/);
});

test('a brain and a judge that handed back are still woken: their flows depend on it', () => {
  for (const type of ['fankeel:fankeel-brain', 'fankeel-brain', 'fankeel:fankeel-judge']) {
    assert.equal(send(project({ [AGENT]: { type, back: true } }), AGENT), '', type);
  }
});

test('an agent that has not handed back is messaged as before', () => {
  assert.equal(send(project({ [AGENT]: { type: 'fankeel:fankeel-implementer', back: false } }), AGENT), '');
});

test('a name, a missing spawn record and a session with no active task all pass', () => {
  assert.equal(send(project({ [AGENT]: { type: 'fankeel:fankeel-implementer', back: true } }), 'reviewer-1'), '');
  assert.equal(send(project({ [AGENT]: { type: undefined, back: true } }), AGENT), '');
  assert.equal(send(project({ [AGENT]: { type: 'fankeel:fankeel-implementer', back: true } }, false), AGENT), '');
});

test('the manifest runs wake-gate.js beside relay-cap.js under the SendMessage matcher', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, '.claude-plugin', 'plugin.json'), 'utf8'));
  const group = manifest.hooks.PreToolUse.find((g) => g.hooks.some((h) => h.command.includes('hooks/relay-cap.js')));
  assert.ok(group, 'relay-cap.js is not registered on PreToolUse');
  assert.equal(group.matcher, 'SendMessage|mcp__ccd_session_mgmt__send_message');
  const wake = group.hooks.find((h) => h.command.includes('hooks/wake-gate.js'));
  assert.ok(wake, 'wake-gate.js is not in the SendMessage group');
  assert.equal(wake.timeout, 5);
});
```

2. Run it and watch it fail：

```sh
node --test tests/wake-gate.test.js
```

預期：第一個測試因為 `hooks/wake-gate.js` 不存在而失敗（execFileSync 丟出 `Cannot find module`），最後一個測試失敗在 `wake-gate.js is not in the SendMessage group`。

3. Write the minimal implementation。新檔：

在 `hooks/wake-gate.js`：

```js
#!/usr/bin/env node
'use strict';

// PreToolUse on SendMessage, beside hooks/relay-cap.js (handback-1). A
// SendMessage to an agent that has already handed back resumes it, and the
// report it hands back the second time does not reach the controller: the
// 2026-11-17 judgement (docs/90-agent/judgements/2026-11-17-two-live-sessions-cause.md)
// lost two mockup reports and a brain's reply that way. Such a send is refused
// and a fresh dispatch asked for, except to a fankeel-brain or a
// fankeel-judge: `Workflow returned:`, gate answers, commit relays and a
// second-round judge all go to an agent that has handed back, and their
// second report does arrive (docs/90-agent/judgements/2026-11-17-six-fixes-design.md,
// item 4 b).
//
// Passed without a word: no active task, a `to` that is a name rather than an
// agent id, no spawn record to read the type from (hooks/mod.ts writes one per
// Agent call), no transcript, no hand-back in it. Exit 0 on every path.

const fs = require('node:fs');
const path = require('node:path');
const registry = require('../lib/registry.js');
const { run, parse, refuse } = require('../lib/hook.js');
const { handedBack } = require('../lib/handoff.js');
const { readObject } = require('../lib/json.js');
const { sessionDirOf } = require('../lib/usage.js');
const { baseAgent } = require('../lib/agentfile.js');

// An agent id as the harness prints it (`agentId: <id>`); a name such as
// `reviewer-1` is not one, and is left alone.
const AGENT_ID = /^[0-9a-z]+$/;
const WAKEABLE = new Set(['fankeel-brain', 'fankeel-judge']);

function main(raw) {
    const payload = parse(raw);
    if (!payload) return;
    const input = payload.tool_input;
    const to = input && typeof input.to === 'string' ? input.to.trim() : '';
    if (!AGENT_ID.test(to)) return;
    const root = registry.rootFor(payload);
    const mine = registry.readSession(root, payload.session_id);
    if (!mine || mine.active !== true) return;
    const rec = readObject(path.join(root, '.fankeel', 'build', 'spawn', to + '.json'));
    if (!rec || typeof rec.subagentType !== 'string' || !rec.subagentType) return;
    const type = baseAgent(rec.subagentType);
    if (WAKEABLE.has(type)) return;
    const dir = sessionDirOf(payload.transcript_path);
    if (!dir) return;
    const file = path.join(dir, 'subagents', 'agent-' + to + '.jsonl');
    if (!fs.existsSync(file) || !handedBack(file, 0)) return;
    refuse('fankeel: agent ' + to + ' (' + type + ') has already handed back. A SendMessage resumes it, and the report it hands back '
        + 'the second time does not reach you (handback-1). Dispatch a fresh ' + type + ' instead, and give it the old transcript, '
        + file + ', and the paths of what the old one wrote, so it picks up where that one stopped.');
}

run(main);
```

4. 在 `.claude-plugin/plugin.json` 註冊。把 `"matcher": "SendMessage|mcp__ccd_session_mgmt__send_message"` 那一組（20fa06391 時在 `:203-213`）整組換成下面這樣，relay-cap.js 在前、wake-gate.js 在後：

在 `.claude-plugin/plugin.json`：

```json
      {
        "matcher": "SendMessage|mcp__ccd_session_mgmt__send_message",
        "hooks": [
          {
            "type": "command",
            "command": "node \"${CLAUDE_PLUGIN_ROOT}/hooks/relay-cap.js\"",
            "timeout": 5,
            "statusMessage": "Measuring the message..."
          },
          {
            "type": "command",
            "command": "node \"${CLAUDE_PLUGIN_ROOT}/hooks/wake-gate.js\"",
            "timeout": 5,
            "statusMessage": "Checking whether the agent has already handed back..."
          }
        ]
      },
```

5. Run it and watch it pass：

```sh
node --test tests/wake-gate.test.js tests/relay-cap.test.js
```

預期全綠。

6. hook 數從 17 變 18，三處跟著改。`tests/contract.test.js` 第 303-304 行，原文：

```js
  const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven',
    'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen'];
```

改成：

在 `tests/contract.test.js`：

```js
  const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven',
    'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen'];
```

`tests/hook.test.js` 第 3 行，原文：

```js
// What all seventeen hooks do before they do anything of their own. The hooks
```

改成：

在 `tests/hook.test.js`：

```js
// What all eighteen hooks do before they do anything of their own. The hooks
```

`docs/01-guide/development.md` 第 292 行，原文：

```md
`hooks/` is where stdin, stdout and process exit otherwise live, and all seventeen
```

改成（第 298 行「The other nine」不動：wake-gate 掛 PreToolUse，算 load-bearing）：

在 `docs/01-guide/development.md`：

```md
`hooks/` is where stdin, stdout and process exit otherwise live, and all eighteen
```

7. 對數測試：

```sh
node --test tests/contract.test.js tests/hook.test.js tests/inventory.test.js
```

預期全綠。

8. Commit：

```sh
git add hooks/wake-gate.js .claude-plugin/plugin.json tests/wake-gate.test.js tests/contract.test.js tests/hook.test.js docs/01-guide/development.md
git commit -m "feat(hooks): wake-gate refuses SendMessage to an agent that already handed back"
```

## Task 2: commit.js 成功時回 0

**Files:**
- Modify: `scripts/commit.js` — CLI 出口：回傳碼只在這裡設一次
- Read: `tests/commit.test.js` — `repo()` 與 `requestFile()` 的寫法，照抄
- Read: `tests/tmp.js` — 暫存目錄
- Test: `tests/commit-exit.test.js`

**Interfaces:**
- Consumes: none
- Produces: none（`scripts/commit.js` 的 CLI 行為：每個 block 都落下時 stdout 印範圍、exit 0；讀不到檔或拒絕 exit 1；參數個數不對 exit 2）

**Dispatch:** implementer, sonnet

1. Write the failing test。以子行程跑真的 CLI，和主控跑它的方式一樣——既有的 `tests/commit.test.js` 只呼叫 `main()`，從沒看過行程的回傳碼：

在 `tests/commit-exit.test.js`：

```js
'use strict';

// commit-9: on 2026-11-17 commit.js printed 576fac653..bd169f37b, the commit
// was on HEAD and the tree clean, and the exit was 2. tests/commit.test.js
// calls main() and never sees the process's exit; this runs the script as the
// controller does, a child process, and reads its status.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'commit.js');

function git(dir, ...args) {
    return execFileSync('git', args, { cwd: dir, encoding: 'utf8', windowsHide: true }).trim();
}

// One commit holding a.txt and b.txt, both then modified and neither staged.
function repo() {
    const dir = tmp('fankeel-commit-exit-');
    git(dir, 'init', '-q');
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'user.name', 'test');
    git(dir, 'config', 'commit.gpgsign', 'false');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'a1\n');
    fs.writeFileSync(path.join(dir, 'b.txt'), 'b1\n');
    git(dir, 'add', '.');
    git(dir, 'commit', '-qm', 'base');
    fs.writeFileSync(path.join(dir, 'a.txt'), 'a2\n');
    fs.writeFileSync(path.join(dir, 'b.txt'), 'b2\n');
    return dir;
}

// Named as the 2026-11-17 file was, outside the repository as a stage agent's is.
function commitFile(body) {
    const file = path.join(tmp('fankeel-commit-exit-req-'), 'build-g7-commit.md');
    fs.writeFileSync(file, body);
    return file;
}

function cli(cwd, args) {
    return spawnSync(process.execPath, [SCRIPT].concat(args), {
        cwd,
        encoding: 'utf8',
        windowsHide: true,
        env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-') }),
    });
}

test('a commit that lands exits 0 and prints only its range @slow', () => {
    const dir = repo();
    const before = git(dir, 'rev-parse', 'HEAD');
    const file = commitFile('a.txt\n\nfeat: change a\n');
    const r = cli(dir, [file]);
    assert.equal(r.status, 0, 'stdout: ' + r.stdout + '\nstderr: ' + r.stderr);
    assert.equal(r.stdout.trim(), before + '..' + git(dir, 'rev-parse', 'HEAD'));
    assert.equal(r.stderr, '');
    assert.ok(fs.existsSync(file.replace(/\.md$/, '.done.md')), 'the commit file was not renamed');
});

test('a batch of two blocks that both land exits 0 @slow', () => {
    const dir = repo();
    const r = cli(dir, [commitFile('a.txt\n\nfeat: change a\n---\nb.txt\n\nfix: change b\n')]);
    assert.equal(r.status, 0, 'stdout: ' + r.stdout + '\nstderr: ' + r.stderr);
    assert.equal(r.stdout.trim().split(/\r?\n/).length, 2);
});

test('a second run on the renamed file exits 1, and no file at all exits 2', () => {
    const dir = tmp('fankeel-commit-exit-none-');
    const gone = cli(dir, [path.join(dir, 'build-g7-commit.md')]);
    assert.equal(gone.status, 1);
    assert.match(gone.stdout, /^commit\.js: cannot read /);
    const usage = cli(dir, []);
    assert.equal(usage.status, 2);
    assert.match(usage.stdout, /^commit\.js: usage: /);
});
```

2. Run it and watch it fail：

```sh
node --test tests/commit-exit.test.js
```

在 HEAD 上若前兩個測試失敗在 `r.status` 為 2，就是重現了，照第 3 步改。若三個都通過，exit 2 不是 commit.js 自己回的；照樣做第 3 步（它讓出口只有一處），並在回報裡寫下這段重現步驟，原樣：

```text
commit-9 未在 commit.js 內重現：以子行程跑 scripts/commit.js <commit 檔>，單一 block 與兩個 block 都 exit 0（tests/commit-exit.test.js）。
2026-11-17 的 exit 2 可能來自同一行 Bash 指令裡 commit.js 之後的命令（grep 讀不到檔回 2）。
重現步驟：在那次 build 的 Bash 呼叫原文裡找 commit.js 後面接的命令，單獨重跑它看回傳碼。
```

3. Write the minimal implementation。把 `scripts/commit.js` 結尾的 CLI 區塊（20fa06391 時在 `:517-521`）換成：

在 `scripts/commit.js`：

```js
if (require.main === module) {
    const { text, code } = main(process.argv.slice(2));
    process.stdout.write(text + '\n');
    // commit-9: the exit is said here and nowhere else: 0 once every block has
    // landed, whatever a required module or the run left in process.exitCode;
    // 1 for a refusal, 2 for the usage line.
    process.exitCode = code || 0;
}
```

4. Run it and watch it pass：

```sh
node --test tests/commit-exit.test.js tests/commit.test.js
```

5. Commit：

```sh
git add scripts/commit.js tests/commit-exit.test.js
git commit -m "fix(commit): commit.js exits 0 once every block has landed"
```

## Task 3: guard 拒絕掃大目錄的遞迴搜尋

**Files:**
- Modify: `lib/guard.js` — 新增 `recursiveSearchReason`，`brainGitReason` 先問它，並匯出
- Read: `hooks/guard.js` — `:149` 對每個帶 `agent_id` 的 shell 呼叫 `brainGitReason(payload.agent_type, command)`，不改
- Read: `tests/guard-brain-git.test.js` — 既有的 `brainGitReason` 斷言，必須維持通過
- Test: `tests/guard-recursive.test.js`

**Interfaces:**
- Consumes: none
- Produces: `recursiveSearchReason(command: string, cwd?: string) → string | null`（`lib/guard.js` 匯出；`cwd` 省略時用 `process.env.CLAUDE_PROJECT_DIR || process.cwd()`）；`brainGitReason(agentType, command, cwd?) → string | null` 對任何型別先回 `recursiveSearchReason` 的理由，其餘行為不變

**Dispatch:** implementer, sonnet

1. Write the failing test：

在 `tests/guard-recursive.test.js`：

```js
'use strict';

// guard-17: one grep.exe ran 58.7 s over 224,756 files
// (docs/90-agent/judgements/2026-11-17-suite-speed-runtime.md). lib/guard.js
// recursiveSearchReason refuses a recursive grep, rg or find over ~/.claude's
// plugin cache or transcripts, or over .fankeel/build, and one outside the
// repository that names no file glob or depth. hooks/guard.js refuses it for
// every subagent, through brainGitReason.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { recursiveSearchReason, brainGitReason } = require('../lib/guard.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'guard.js');
const REPO = path.join(__dirname, '..');

test('a recursive search of ~/.claude, its plugin cache or its transcripts is refused', () => {
  for (const c of [
    'grep -r foo ~/.claude',
    'grep -rn foo ~/.claude/plugins/cache',
    'rg foo ~/.claude/projects',
    'rg -g "*.js" foo ~/.claude/plugins/cache/fankeel',
    'find ~/.claude -name "*.jsonl"',
    'grep -R foo $HOME',
    'ls && grep -r foo ~/.claude/projects',
  ]) {
    assert.match(recursiveSearchReason(c, REPO) || '', /^fankeel: /, c);
  }
});

test('a recursive search of .fankeel/build is refused', () => {
  for (const c of ['grep -r foo .fankeel/build', 'rg foo .fankeel/build/task-1', 'find .fankeel -name "*.md"']) {
    assert.match(recursiveSearchReason(c, REPO) || '', /^fankeel: /, c);
  }
});

test('a scoped search in the repository, one file, and git grep all run', () => {
  for (const c of [
    'grep -rn foo --include=*.js lib/',
    'rg foo lib',
    'grep -rn foo lib/ tests/',
    'find lib -name "*.js"',
    'grep foo ~/.claude/settings.json',
    'rg foo ' + path.join(REPO, 'lib', 'guard.js'),
    'git grep foo',
  ]) {
    assert.equal(recursiveSearchReason(c, REPO), null, c);
  }
});

test('outside the repository a recursive search names a file glob or a depth', () => {
  const out = tmp('fankeel-outside-');
  assert.match(recursiveSearchReason('grep -r foo ' + out, REPO) || '', /glob/);
  assert.match(recursiveSearchReason('rg foo ' + out, REPO) || '', /glob/);
  assert.equal(recursiveSearchReason('grep -r --include=*.md foo ' + out, REPO), null);
  assert.equal(recursiveSearchReason('rg -g "*.md" foo ' + out, REPO), null);
  assert.equal(recursiveSearchReason('find ' + out + ' -maxdepth 1', REPO), null);
});

test('brainGitReason carries the refusal for every agent type, and the hook denies it', () => {
  assert.match(brainGitReason('fankeel-implementer', 'grep -r foo ~/.claude') || '', /^fankeel: /);
  assert.equal(brainGitReason('fankeel-implementer', 'grep -rn foo --include=*.js lib/', REPO), null);
  assert.equal(brainGitReason('fankeel-implementer', 'git commit -m x'), null);
  const root = tmp('fankeel-guard-recursive-');
  fs.mkdirSync(path.join(root, '.fankeel'), { recursive: true });
  const out = execFileSync(process.execPath, [HOOK], {
    input: JSON.stringify({
      session_id: 'aaaaaaaa-0000-4000-8000-0000000000f1', cwd: root, tool_name: 'Bash',
      agent_type: 'fankeel:fankeel-implementer', agent_id: 'agt_02', tool_input: { command: 'grep -r foo ~/.claude' },
    }),
    encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-cfg-') }),
  });
  assert.match(out, /"permissionDecision":\s*"deny"/);
});
```

2. Run it and watch it fail：

```sh
node --test tests/guard-recursive.test.js
```

預期：前四個測試失敗在 `recursiveSearchReason is not a function`，第五個失敗在 `brainGitReason('fankeel-implementer', ...)` 回 null。

3. Write the minimal implementation。在 `lib/guard.js` 的 `// 2026-11-04 judgement A1` 註解（20fa06391 時在 `:1133`）正上方插入：

在 `lib/guard.js`：

```js
// guard-17: a recursive grep, rg or find that walks old plugin versions, every
// transcript or every task's build files is refused — one grep.exe there ran
// 58.7 s over 224,756 files (docs/90-agent/judgements/2026-11-17-suite-speed-runtime.md).
// Outside the repository a walk must name a file glob or a depth. Read per
// shell segment, words only, quotes taken off; a target that is an existing
// file is no walk. A grep needs -r, -R or --recursive to walk; rg and find
// always do.
const SEARCHERS = /^(?:grep|egrep|fgrep|rg|find)$/;
// The options of each that take the next word as their value.
const VALUE_OPTS = {
    grep: { letters: 'efmABCdD', long: /^--(?:regexp|file|max-count|include|exclude|exclude-dir|context|before-context|after-context|directories|devices|label)$/ },
    rg: { letters: 'efgtTmABCjMEdr', long: /^--(?:regexp|file|glob|iglob|type|type-not|max-count|context|before-context|after-context|threads|max-columns|max-depth|maxdepth|encoding|max-filesize|replace|ignore-file|pre|sort|sortr|type-add|color|colors|path-separator)$/ },
};
// What narrows a walk enough to run outside the repository.
const SCOPED = {
    grep: /^--include(?:=|$)/,
    rg: /^(?:-[A-Za-z]*[gtd]$|-[gtd]\S|--(?:glob|iglob|type|max-depth|maxdepth)(?:=|$))/,
    find: /^-(?:name|iname|path|ipath|maxdepth)$/,
};

// One segment read as a search: { tool, walks, scoped, paths }, or null when it is none.
function searchOf(segment) {
    const words = (segment.trim().match(/"[^"]*"|'[^']*'|\S+/g) || []).map((w) => w.replace(/^(["'])([^]*)\1$/, '$2'));
    const tool = (words[0] || '').replace(/^.*[\\/]/, '').replace(/\.exe$/i, '').toLowerCase();
    if (!SEARCHERS.test(tool)) return null;
    const kind = tool === 'rg' || tool === 'find' ? tool : 'grep';
    const rest = words.slice(1);
    if (kind === 'find') {
        const at = rest.findIndex((w) => /^[-(!]/.test(w));
        const paths = at < 0 ? rest : rest.slice(0, at);
        return { tool, walks: true, scoped: rest.some((w) => SCOPED.find.test(w)), paths: paths.length ? paths : ['.'] };
    }
    const opts = VALUE_OPTS[kind];
    const positional = [];
    let walks = kind === 'rg';
    let patternGiven = false;
    let scoped = false;
    for (let i = 0; i < rest.length; i++) {
        const w = rest[i];
        if (w === '--') { positional.push(...rest.slice(i + 1)); break; }
        if (!w.startsWith('-') || w === '-') { positional.push(w); continue; }
        const long = w.startsWith('--');
        if (SCOPED[kind].test(w)) scoped = true;
        if (kind === 'grep' && ((!long && /^-[A-Za-z]*[rR]/.test(w)) || /^--(?:recursive|dereference-recursive|directories=recurse)$/.test(w))) walks = true;
        if (/^-[A-Za-z]*[ef]$|^-e\S|^--(?:regexp|file)(?:=|$)/.test(w)) patternGiven = true;
        const takes = long ? !w.includes('=') && opts.long.test(w) : /^-[A-Za-z]+$/.test(w) && opts.letters.includes(w[w.length - 1]);
        if (takes) {
            if (kind === 'grep' && /^-[A-Za-z]*d$|^--directories$/.test(w) && rest[i + 1] === 'recurse') walks = true;
            i++;
        }
    }
    const paths = patternGiven ? positional : positional.slice(1);
    return { tool, walks, scoped, paths: paths.length ? paths : ['.'] };
}

// `~`, $HOME and %USERPROFILE% spelled out; a Git Bash `/c/…` read as `c:/…`.
function expandHome(word) {
    const home = os.homedir().replace(/\\/g, '/');
    const w = word.replace(/^(?:~|\$HOME|\$\{HOME\}|\$env:USERPROFILE|%USERPROFILE%)(?=[\\/]|$)/i, home);
    return process.platform === 'win32' ? w.replace(/^\/([a-zA-Z])\//, '$1:/') : w;
}

// `a` is `b` or sits under it; both in normPath form.
const within = (a, b) => a === b || a.startsWith(b.replace(/\/$/, '') + '/');

// What a walk of `t` (normPath form) would read that it must not, or null.
// A walk of an ancestor reads it too: ~/.claude holds both of its walls.
function walledOf(t) {
    const dirs = [path.join(os.homedir(), '.claude')];
    if (process.env.CLAUDE_CONFIG_DIR) dirs.push(process.env.CLAUDE_CONFIG_DIR);
    for (const d of dirs.map((x) => normPath(path.resolve(x)))) {
        for (const [sub, what] of [['plugins/cache', 'every plugin version ever installed'], ['projects', 'every session transcript']]) {
            const w = d + '/' + sub;
            if (within(t, w) || within(w, t)) return what;
        }
    }
    if (/(?:^|\/)\.fankeel(?:\/build(?:\/|$)|$)/.test(t)) return 'every task\'s build files';
    return null;
}

// The nearest directory at or above `dir` holding a `.git`, normPath form, or null.
function repoTop(dir) {
    let d = path.resolve(dir);
    for (;;) {
        if (fs.existsSync(path.join(d, '.git'))) return normPath(d);
        const up = path.dirname(d);
        if (up === d) return null;
        d = up;
    }
}

function recursiveSearchReason(command, cwd) {
    if (typeof command !== 'string' || !command.trim()) return null;
    const here = cwd || process.env.CLAUDE_PROJECT_DIR || process.cwd();
    let top;
    for (const seg of shellSegments(maskHeredocs(command))) {
        const s = searchOf(seg);
        if (!s || !s.walks) continue;
        for (const p of s.paths) {
            const abs = path.resolve(here, expandHome(p));
            try { if (fs.statSync(abs).isFile()) continue; } catch (e) { /* not there: read as a directory */ }
            const t = normPath(abs);
            const what = walledOf(t);
            if (what) {
                return 'fankeel: this ' + s.tool + ' walks ' + p + ', which holds ' + what + ' (guard-17: one grep there read 224,756 files in 58.7 s). '
                    + 'Search the one file or directory you need, by its full path.';
            }
            if (s.scoped) continue;
            if (top === undefined) top = repoTop(here);
            if (top && !within(t, top)) {
                return 'fankeel: this ' + s.tool + ' walks ' + p + ', outside this repository, with no file glob or depth. '
                    + 'Add one — --include=*.js for grep, -g "*.md" for rg, -name "*.json" or -maxdepth 2 for find — or name the directory nearer the files.';
            }
        }
    }
    return null;
}
```

4. 同一個檔，把 `brainGitReason`（20fa06391 時在 `:1139-1144`）換成下面這樣，讓它對任何型別先問遞迴搜尋；`hooks/guard.js:149` 已經對每個帶 `agent_id` 的 shell 呼叫它，所以 hook 不必改：

在 `lib/guard.js`：

```js
// guard-17 rides here: hooks/guard.js asks this for every subagent's shell
// command, so the recursive-search refusal binds every agent type, not only a brain.
function brainGitReason(agentType, command, cwd) {
    if (typeof command !== 'string') return null;
    const wide = recursiveSearchReason(command, cwd);
    if (wide) return wide;
    if (baseAgent(agentType) !== 'fankeel-brain') return null;
    if (!BRAIN_GIT.test(maskQuoted(command, "''"))) return null;
    return 'fankeel: a fankeel-brain does not run git add or git commit. Write a commit file '
        + 'and return `commit <file>`; the controller runs scripts/commit.js.';
}
```

5. 同一個檔，在最後的 `module.exports = { ... }` 裡，`brainGitReason,` 後面加上 `recursiveSearchReason,`：

在 `lib/guard.js`：

```js
module.exports = { brainGitReason, recursiveSearchReason, READ_ONLY_AGENTS, WORKTREE_SEGMENT, AGENT_WORKTREE_SEGMENT, guardMode, relPath, covers, targetOf, claimedFirst, blockers, reasonFor, readOnlyAgentType, writesFiles, STOP_PREFIX, QUEUE_PREFIX, HANDOVER_PREFIX, headAt, preanswerHit, preanswerStop, preanswerFileStop, landAllows, stopReason, PROFILE_KEY, awayInForce, awayVerdict, brainWriteReason, decide, worktreeOf, effectiveClaims, sharedWith, logicalFile, gitTimeout, writesOnlyUnder, shellSegments };
```

6. Run it and watch it pass，連同既有的 brainGitReason 測試：

```sh
node --test tests/guard-recursive.test.js tests/guard-brain-git.test.js
```

7. Commit：

```sh
git add lib/guard.js tests/guard-recursive.test.js
git commit -m "feat(guard): refuse recursive searches of the plugin cache, transcripts and .fankeel/build"
```

## Coverage

| promise | task |
|---|---|
| handback-1 修法：**不能全擋。** 判官和 brain 的 `Workflow returned:`、gate 答案、commit relay，送去的目標都已經交過報告 | Task 1 |
| handback-1 修法：在 .claude-plugin/plugin.json:204 現有的 SendMessage matcher 下加一項檢查。目標 transcript 已有 handback，而且型別不是 brain 也不是 judge，才擋下 | Task 1 |
| handback-1 修法：擋下的訊息請主控改派新 agent，並附上舊 agent 的 transcript 和產出路徑 | Task 1 |
| handback-1 修法：解析不出目標（`to` 是名字不是 id）就放行。型別從 lib/children.js 的 spawn 紀錄查 | Task 1 |
| handback-1 修法：和「等待通知｜主控誤當最終報告」「舊 await｜已交報告仍喊逾時」合成一個任務 | struck — 另外兩條是 A 組（`agent-3`、`await-28`），同屬這次任務，見索引 |
| handback-1 完成條件：PreToolUse hook 擋下對「已交報告、而且不是 brain 或 judge」的 agent 的 SendMessage，並提示改派新 agent；對 brain 和 judge 的四條既有流程照常放行；有測試鎖住擋與放兩種情況 | Task 1 |
| commit-9 完成條件：一個測試讓 commit.js 成功提交一份 commit 檔，斷言 exit 0，現在會失敗、改完會通過（若重現不了，先寫出重現步驟） | Task 2 |
| guard-17 要做成：guard 拒絕對 ~/.claude/plugins/cache、~/.claude/projects、.fankeel/build 做遞迴 grep、rg、find | Task 3 |
| guard-17 要做成：repo 外的遞迴搜尋必須帶路徑範圍或檔案 glob | Task 3 |
| guard-17 完成條件：測試斷言 grep -r foo ~/.claude 被拒，grep -rn foo --include=*.js lib/ 放行；把拒絕規則拿掉就會失敗 | Task 3 |
