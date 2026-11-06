---
status: design-intent
last_verified: 2026-11-06
---

# guard 判讀 Implementation Plan

**Goal:** guard 對 shell 指令與交接檔的判讀更準：唯讀 agent 讀 context.js 不再被擋，直接 `.exe`、引號內交給直譯器的 rm 不再漏過，非 brain 不能寫 stage 交接檔，預答期間 implementer 對齊 HEAD 改用 `git checkout --detach`。
**Architecture:** `lib/guard.js` 補三條規則（`runsContextJs`、launch 的 `.exe` 分支、`EVAL_WRAPPER`），`hooks/guard.js` 多一個本地函式 `handoffWriteReason`；guard 的 delete 規則本身不動。Task 4、5 只改指示文字與文件，把 `git reset --hard <sha>` 換成 `git checkout --detach <sha>`。
**Tech Stack:** Node（`node --test`，`package.json` 的 `test:fast`），無新依賴；`lib/guard.js` 純函式，hook 在 `hooks/guard.js`。
**Spec:** [../records/task-20261106T132155/survey.md](../records/task-20261106T132155/survey.md)

## Global Constraints

- 沒有 `CLAUDE.md`、`AGENTS.md`；慣例寫在 `CONTRIBUTING.md`：`lib/*.js` 是純函式、直接測；`hooks/*.js` 每條路徑都 exit `0`；`scripts/*.js` 是 `lib/` 的薄包裝。
- 測試：`node --test`；每個匯出的名字要有 importer（`tests/source.test.js`），新測試檔要先 `git add` 才看得到。`package.json` 的 `test` 是 `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`，`test:fast` 多一個 `--test-skip-pattern=@slow`。
- 一個 task 的 implementer 只跑自己的測試檔（`node --test tests/<file>`），不跑全套。
- 版號只由 `scripts/version.js` 動，不手改（CONTRIBUTING.md「Version numbers」）。發版由 controller 依記憶規則做：bug 修 patch、功能 minor。
- `tests/skill-size.test.js` 的 CAPS：`fankeel-build` 43300 bytes，現況 43250；`skills/fankeel-build/SKILL.md` 的改動只能增加不到 50 bytes。
- Task 檔案上限：`FILE_CAP` 3 個 `Modify:`、`READ_CAP` 1500 行（`lib/plantasks.js`）。`lib/guard.js` 現 651 行。
- `tests/guard-brain-git.test.js:50-60` 與 `tests/guard-quoted.test.js`、`tests/guard-split.test.js`、`tests/guard-preanswer.test.js` 既有的斷言一律保持綠：`context.js add` 單獨不算寫入、`context.js clear` 算；`git commit -m "fix rm handling"` 放行；`kind('git reset --hard HEAD~1')` 是 `delete`。
- 文件：`docs/90-agent/reference/subagents.md` 與 `docs/01-guide/design.md` 是 docs-check 管的頁，改完跑 `node scripts/docs-check.js`，不新增 finding。
- 繁體中文敘述，程式與 commit 訊息用英文；commit 結尾帶 Co-Authored-By 行。
- 每個 task 最後一步是 `node F:/ymlab/fankeel-dist/scripts/todo.js done <id> --sha <該 task 的 commit sha>`（`scripts/todo.js` 的 USAGE：`done <id> --sha <sha>`）。

## Risks

- Task 1、2 都改 `lib/guard.js`（Task 3 改 `hooks/guard.js`，不碰它） — Task 1、2 — 兩者動的是檔內不同函式（`writesFiles` 對 `HARD_STOPS`／`preanswerHit`），build 依 `ledger.js ready` 先後做；Task 2 開工先確認 Task 1 已進 HEAD。guard-7 與 guard-9 併成 Task 2，是因為 `lint` 容許同一檔最多兩個 task 寫它；各自仍有獨立測試檔與獨立的 `todo.js done`。
- 跨組：Task 4 要改 `agents/fankeel-brain.md` 與 `tests/brief.test.js`，這兩個在 index 裡屬於 C 組（brief 與注入）的 files 欄 — Task 4 — 先確認 C 組的 task 沒有同時在改這兩個檔；`ledger.js ready` 會把兩邊排成先後，Task 4 只改 `git reset --hard` 那一句與對應的一條 `assert.match`，其餘不碰。
- launch 的 `.exe` 規則太寬會讓預答期間 `node.exe`、`git.exe` 之類的主控台程式也停下來 — Task 2 — 規則內有一份主控台程式排除名單，先跑 `tests/guard-launch-exe.test.js` 的負例，再跑 `tests/guard*.test.js` 全部確認沒有既有指令被新判成 launch。名單以外的未知 `.exe` 一律判 launch（寧可多問一次，index 的 decision 檔 `2026-11-03-preanswered-gate.md` 的取捨）。
- `EVAL_WRAPPER` 把整行當 wrapped 後，implementer 在 worktree 內 `python -c` 帶 rm 字樣也會走 delete 硬停，不再享有「自己 worktree 免問」 — Task 2 — 這是 todo 要的 fail-closed 方向；測試釘住 `git commit -m "fix rm handling"`、`python -c "print(1)"`、`ssh h "ls"` 仍放行。
- 非 brain 寫交接檔的規則若誤攔合法寫入 — Task 3 — 比對的檔名只有 `<stage>.md`、`<stage>-<lap>.md`、`<stage>-g<N>.md`、`<stage>-<lap>-g<N>.md`，且必須在本 session 的 task 目錄底下、`agent_id` 存在、agent 不是 `fankeel-brain`；verifier 的 evidence 檔、`context.md`、`*-commit.md`、`*-answer.md` 都不符。主執行緒沒有 `agent_id`，不受影響。
- `git checkout --detach` 之後 implementer 的 commit 在 detached HEAD 上 — Task 4 — build 的收回方式是 cherry-pick 該 worktree 的 commit（`skills/fankeel-build/SKILL.md:259` 的 `into <path>`），不靠分支名；先讀該段確認，再改字。
- guard-3 的附帶項（brain git 封鎖被 `bash -c` 包裝、`git --git-dir`、`git -p` 繞過，以及 `context.js add` 引號內 `$(...)` 逃過 `writesFiles`）本 plan 不做 — Task 1 — 做法是 Task 1 最後多開一條 TODO 記下，不在本條處理。
- reviewer 檔沒有 `git reset --hard` 字樣（`agents/fankeel-reviewer.md` grep 為空），guard-4 條目說的「brain 與 reviewer 的指示」實際只有 brain 檔與 build skill 兩處（外加兩頁文件） — Task 4、5 — 以 grep 結果為準，不替 reviewer 檔硬加句子。

## Task 1: context.js 只有真的用 node 執行才算寫入（guard-3）

**Files:**
- Modify: `lib/guard.js` — 新增 `runsContextJs`，`writesFiles` 最後一個子句改用它
- Test: `tests/guard-context-read.test.js`

**Interfaces:**
- Consumes: none
- Produces: `runsContextJs(bare: string) → boolean`（模組內部，不匯出）；`writesFiles(command)` 行為：`cat`／`grep`／`node --check`／`node -c` 這個檔回 `false`，`node scripts/context.js <非 add>` 回 `true`

**Dispatch:** implementer, sonnet — 程式碼在 plan 裡，抄寫加測試。

1. 先寫失敗的測試。Write `tests/guard-context-read.test.js`：

```js
'use strict';

// guard-3: reading scripts/context.js is not writing through it; only running
// it with node, with a verb other than add, is.

const test = require('node:test');
const assert = require('node:assert/strict');
const { writesFiles } = require('../lib/guard.js');

test('cat, grep, sed -n, head and node --check / -c on context.js are reads', () => {
    for (const c of [
        'cat scripts/context.js',
        'grep add scripts/context.js',
        'head -20 F:/p/scripts/context.js',
        'sed -n 1,5p scripts/context.js',
        'node --check scripts/context.js',
        'node -c scripts/context.js',
    ]) assert.equal(writesFiles(c), false, c);
});

test('running context.js with node and a verb other than add still writes', () => {
    for (const c of [
        'node scripts/context.js clear',
        'node scripts/context.js',
        'node.exe F:\\p\\scripts\\context.js list',
        'node --check scripts/context.js && node scripts/context.js clear',
        'node scripts/context.js clear && node scripts/context.js add x',
    ]) assert.equal(writesFiles(c), true, c);
});

test('context.js add alone is still not a write', () => {
    assert.equal(writesFiles('node scripts/context.js add "a > b holds" --at lib/a.js:3'), false);
});
```

2. 跑 `node --test tests/guard-context-read.test.js`，確認第一個 test 紅（`cat scripts/context.js` 回 `true`）。
3. In `lib/guard.js`, directly above `function writesFiles(command) {`, add:

```js
// guard-3: only `node … scripts/context.js <verb>` runs the script, so only that
// is a write — `cat`, `grep` and `node --check|-c` merely open the file. A verb
// of `add` is the one note-style call a read-only agent may make.
const CONTEXT_RUN = /\bnode(?:\.exe)?([^\n;&|]*?)[ \t]+\S*\bscripts[\/\\]context\.js\b(?![ \t]+add\b)/g;
function runsContextJs(bare) {
    for (const m of bare.matchAll(CONTEXT_RUN)) {
        if (!/(?:^|[ \t])(?:-c|--check)(?=[ \t]|$)/.test(m[1])) return true;
    }
    return false;
}
```

4. In `lib/guard.js`, in `writesFiles`, replace the last clause of the `return`:

```js
        || runsContextJs(bare);
```

in place of `|| /\bscripts[\/\\]context\.js\b(?![ \t]+add\b)/.test(bare);`.
5. 跑 `node --test tests/guard-context-read.test.js tests/guard-brain-git.test.js tests/guard-quoted.test.js`，全綠。
6. Commit `fix: guard reads of context.js are not writes`。
7. 附帶項記成 TODO（本條不處理）：

```sh
node F:/ymlab/fankeel-dist/scripts/todo.js new --label guard --title "brain 的 git 封鎖可被包裝繞過" --description "brainGitReason 被 bash -c 包裝、git --git-dir、git -p 繞過，context.js add 引號內的 $(...) 也逃過 writesFiles" --state decision --link lib/guard.js --body "來源：guard-3 的附帶項（2026-11-06 patrol A 組 Task 1）。lib/guard.js 的 brainGitReason 只讀 maskQuoted 後的字面指令，bash -c 包裝、git --git-dir=… add、git -p 都讓 BRAIN_GIT 看不到 add／commit；writesFiles 對 context.js add 引號內的 \$(...) 也只靠 noteLine 的引號判斷。要變成：判斷哪些繞法值得擋、擋的成本（每條 Bash 都多跑一次判讀）是否划算，再決定做或不做。完成條件：每個繞法有結論，要做的有測試，不做的寫明理由。"
```

8. `node F:/ymlab/fankeel-dist/scripts/todo.js done guard-3 --sha <步驟 6 的 commit sha>`

## Task 2: preanswer 判讀補兩個漏洞：直接 .exe、引號內交給直譯器的 rm（guard-7、guard-9）

**Files:**
- Modify: `lib/guard.js` — `HARD_STOPS.launch.re` 多一個 `.exe` 分支；新增 `EVAL_WRAPPER`，`preanswerHit` 的 `wrapped` 多算它
- Test: `tests/guard-launch-exe.test.js`
- Test: `tests/guard-eval-wrapper.test.js`

**Interfaces:**
- Consumes: `preanswerHit(data, command, cwd)`、`INTERP`（`lib/guard.js`，既有）
- Produces: `preanswerHit(PRE, '<GUI>.exe …', cwd) === 'launch'`，`node.exe`、`git.exe` 等主控台程式回 `null`；`python -c "…rm…"`、`node -e "…rm…"`、`ssh host "…rm…"` 回 `'delete'`

**Dispatch:** implementer, sonnet — 兩處 regex 改動與兩個測試檔都已寫在 plan 裡，抄寫加跑測試。

1. 先寫失敗的測試。Write `tests/guard-launch-exe.test.js`：

```js
'use strict';

// guard-7: calling a GUI program's .exe directly is a launch, same as
// Start-Process; console tools named .exe are not.

const test = require('node:test');
const assert = require('node:assert/strict');
const { preanswerHit } = require('../lib/guard.js');

const PRE = { preanswer: { answers: { build: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 } };
const MAIN = 'F:\\ymlab\\fankeel';
const kind = (command) => preanswerHit(PRE, command, MAIN);

test('a direct .exe call of a GUI program is a launch', () => {
    for (const c of [
        'WINWORD.EXE a.docx',
        '"C:\\Program Files\\Microsoft Office\\root\\Office16\\WINWORD.EXE" x.docx',
        '& "C:\\a b\\EXCEL.EXE"',
        'cd x && notepad.exe',
        "echo hi; & 'C:\\x\\POWERPNT.EXE'",
    ]) assert.equal(kind(c), 'launch', c);
});

test('console tools and a name that merely contains .exe stay allowed', () => {
    for (const c of [
        'node.exe scripts/task.js note x',
        '"C:\\Program Files\\nodejs\\node.exe" a.js',
        'git.exe status',
        'ls WINWORD.EXE',
        'cat a.exe.txt',
    ]) assert.equal(kind(c), null, c);
});
```

2. Write `tests/guard-eval-wrapper.test.js`：

```js
'use strict';

// guard-9: an interpreter's -c / -e / --eval argument and ssh's quoted command
// carry a command, so a delete word inside the quotes is a delete.

const test = require('node:test');
const assert = require('node:assert/strict');
const { preanswerHit } = require('../lib/guard.js');

const PRE = { preanswer: { answers: { build: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 } };
const MAIN = 'F:\\ymlab\\fankeel';
const TREE = 'F:\\ymlab\\fankeel\\.claude\\worktrees\\agent-a3f9f741033cbc1c0';
const both = (c, want) => { for (const cwd of [MAIN, TREE]) assert.equal(preanswerHit(PRE, c, cwd), want, cwd + ' ' + c); };

test('python -c, node -e and ssh host "…" with an rm inside the quotes are deletes', () => {
    both("python -c \"import os;os.system('rm -rf /etc/y')\"", 'delete');
    both("node -e \"require('child_process').execSync('rm -rf /etc/y')\"", 'delete');
    both('ssh h "rm -rf /etc/y"', 'delete');
});

test('near misses stay allowed', () => {
    for (const c of ['git commit -m "fix rm handling"', 'python -c "print(1)"', 'node -e "console.log(1)"', 'ssh h "ls"'])
        both(c, null);
});
```

3. 跑 `node --test tests/guard-launch-exe.test.js tests/guard-eval-wrapper.test.js`，確認兩個檔的正例都紅。
4. In `lib/guard.js`, in the launch entry of `HARD_STOPS`, replace the end of its regex (the part after the `xdg-open` alternative, which ends with the `open -a` alternative and the `i` flag) so the entry ends:

```js
|\bopen\s+-a\b|(?:^|[;&|(\n]\s*)["']?(?:[\w.:\\\/ -]*[\\\/])?(?!(?:node|git|gh|npm|npx|python[\d.]*|py|pwsh|powershell|cmd|claude|curl|ssh|bash|sh)\.exe\b)[\w.-]+\.exe\b/i, says: 'launching a program (COM, Office, a GUI app)' },
```

5. In `lib/guard.js`, directly after the `const HEREDOC_INTERP = new RegExp(...)` line, add:

```js
// guard-9: `python -c "…"`, `node -e "…"` and `ssh host "…"` hand their quoted
// text to something that runs it, so the quotes hide nothing (as SHELL_WRAPPER's).
const EVAL_WRAPPER = new RegExp(String.raw`\b${INTERP}(?:\.exe)?\b[^\n]*\s(?:-[ec]|--eval)\b|\bssh(?:\.exe)?\b[^\n]*''`, 'i');
```

6. In `lib/guard.js`, in `preanswerHit`, replace the `wrapped` line with:

```js
    const wrapped = SHELL_WRAPPER.test(bare) || PIPED_SHELL.test(bare) || EVAL_WRAPPER.test(bare);
```

7. 跑 `node --test tests/guard-launch-exe.test.js tests/guard-eval-wrapper.test.js tests/guard-preanswer.test.js tests/guard-split.test.js tests/guard-quoted.test.js tests/guard-await.test.js`，全綠；`guard-await.test.js:78` 的 `& node.exe "C:/a b/await.js"` 仍是 `deny`。
8. Commit `fix: guard classifies a direct GUI .exe as a launch and reads python -c, node -e, ssh quotes`。
9. `node F:/ymlab/fankeel-dist/scripts/todo.js done guard-7 --sha <步驟 8 的 commit sha>`
10. `node F:/ymlab/fankeel-dist/scripts/todo.js done guard-9 --sha <步驟 8 的 commit sha>`

## Task 3: 非 brain 不能寫 stage 交接檔（gate-27）

**Files:**
- Modify: `hooks/guard.js` — 新增本地函式 `handoffWriteReason`，Write／Edit 時呼叫
- Read: `lib/handoff.js` — `dirFor`、`fileFor` 的檔名形狀（`<stage>[-<lap>][-g<N>].md`），不改
- Test: `tests/guard-handoff-write.test.js`

**Interfaces:**
- Consumes: `baseAgent`（`hooks/guard.js` 已引入）、`dirFor`（`lib/handoff.js`）、`relPath`（`lib/guard.js` 已匯出）、`targetOf`、`withCheckout`（hook 已引入）
- Produces: `handoffWriteReason({ agentType, agentId, root, file, mine }) → string | null`（hook 內部，不匯出）

**Dispatch:** implementer, sonnet — 規則與測試都在 plan 裡；hook 已拿到 `payload.agent_type` 與 `payload.agent_id`，只是接線。

1. 先寫失敗的測試。Write `tests/guard-handoff-write.test.js`：

```js
'use strict';

// gate-27: a researcher that wrote its source table into survey.md erased the
// survey report and its gate. Only a stage brain writes the stage's handoff file.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const mkTmp = require('./tmp.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'guard.js');
const MINE = 'aaaaaaaa-0000-4000-8000-000000000027';
const STARTED = '2026-09-29T13:50:57.123Z';
const OWN = 'task-20260929T135057';

function seed(root, stage) {
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify({ task: 't', stage, active: true, started: STARTED, updated: STARTED }) + '\n');
}

function run(root, payload) {
    return execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify(payload),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: mkTmp('fankeel-handoff-cfg-') }),
    });
}

const write = (root, name, agentType, agentId, tool = 'Write') => {
    const payload = { session_id: MINE, cwd: root, agent_type: agentType, tool_name: tool, tool_input: { file_path: path.join(root, '.fankeel', 'build', OWN, name), content: 'x' } };
    if (agentId) payload.agent_id = agentId;
    return payload;
};
const decisionOf = (out) => JSON.parse(out).hookSpecificOutput.permissionDecision;
const reasonOf = (out) => JSON.parse(out).hookSpecificOutput.permissionDecisionReason;

test('a researcher, reader or fixer writing the current stage handoff file is denied', () => {
    const root = mkTmp('fankeel-handoff-');
    seed(root, 'survey');
    for (const [type, tool] of [['fankeel:fankeel-researcher', 'Write'], ['fankeel:fankeel-reader', 'Write'], ['fankeel:fankeel-fixer', 'Edit']])
        for (const name of ['survey.md', 'survey-2.md', 'survey-g2.md', 'survey-2-g2.md'])
            assert.equal(decisionOf(run(root, write(root, name, type, 'a1', tool))), 'deny', type + ' ' + name);
});

test('the denial names the file and the stage', () => {
    const root = mkTmp('fankeel-handoff-');
    seed(root, 'build');
    const out = run(root, write(root, 'build-g1.md', 'fankeel:fankeel-fixer', 'a1'));
    assert.match(reasonOf(out), /build-g1\.md/);
    assert.match(reasonOf(out), /build stage/);
});

test('a brain, the main thread, another stage\'s file and a non-handoff file are let through', () => {
    const root = mkTmp('fankeel-handoff-');
    seed(root, 'survey');
    assert.equal(run(root, write(root, 'survey.md', 'fankeel:fankeel-brain', 'b1')), '');
    assert.equal(run(root, write(root, 'survey.md', 'fankeel:fankeel-researcher', null)), '');
    assert.equal(run(root, write(root, 'plan.md', 'fankeel:fankeel-researcher', 'a1')), '');
    assert.equal(run(root, write(root, 'survey-sources.md', 'fankeel:fankeel-researcher', 'a1')), '');
    assert.equal(run(root, write(root, 'context.md', 'fankeel:fankeel-reader', 'a1')), '');
});
```

2. 跑 `node --test tests/guard-handoff-write.test.js`，確認前兩個 test 紅。
3. In `hooks/guard.js`, directly above `// TODO 已有 await 時別再開一個`, add:

```js
// gate-27: a stage's handoff file (`<stage>[-<lap>][-g<N>].md` in this session's
// task directory) belongs to the stage brain. A researcher once wrote its source
// table into survey.md and erased the report and gate there. `agentId` is set only
// inside a subagent; the main thread (no agent_id) writes it freely.
function handoffWriteReason({ agentType, agentId, root, file, mine }) {
    if (!agentId || baseAgent(agentType) === 'fankeel-brain') return null;
    const stage = mine && typeof mine.stage === 'string' ? mine.stage : '';
    if (!/^[a-z]+$/.test(stage)) return null;
    const rel = relPath(root, file);
    const own = dirFor(root, mine);
    const ownRel = own ? relPath(root, own) : null;
    if (!rel || !ownRel || !rel.startsWith(ownRel + '/')) return null;
    const name = rel.slice(ownRel.length + 1);
    if (!new RegExp('^' + stage + '(?:-\\d+)?(?:-g\\d+)?\\.md$').test(name)) return null;
    return 'fankeel: ' + name + ' is the ' + stage + ' stage\'s handoff file, and only the stage\'s fankeel-brain writes it. '
        + 'A ' + baseAgent(agentType) + ' returns its findings to whoever dispatched it, or writes them to a file of its own name.';
}
```

4. In `hooks/guard.js`, add relPath to the destructuring import from lib/guard.js and dirFor to the one from lib/handoff.js; then replace the comment block that begins `// Independent of `guard` mode like the two rules around it` together with the `if (payload.tool_name === 'Write') { … }` block under it (hooks/guard.js:201-211) with:

```js
    // Independent of `guard` mode like the two rules around it: a
    // fankeel-brain's Write lands only in its own session's
    // `.fankeel/build/task-*/`; that rule checks `Write` only. gate-27: a
    // Write or Edit by any other subagent onto the stage's handoff file is
    // refused too. `NotebookEdit` is not checked. Anything else is untouched.
    if (payload.tool_name === 'Write' || payload.tool_name === 'Edit') {
        const scope = { agentType: payload.agent_type, root, file: targetOf(payload), mine: withCheckout(root, mine, registry.launchRoot(payload)) };
        const reason = (payload.tool_name === 'Write' ? brainWriteReason(scope) : null)
            || handoffWriteReason(Object.assign({ agentId: payload.agent_id }, scope));
        if (reason) {
            refuse(reason);
            return;
        }
    }
```

5. 跑 `node --test tests/guard-handoff-write.test.js tests/guard-brain-dir.test.js tests/guard-brain-git.test.js tests/gate-write.test.js`，全綠。
6. Commit `fix: only a stage brain writes the stage handoff file`。
7. `node F:/ymlab/fankeel-dist/scripts/todo.js done gate-27 --sha <步驟 6 的 commit sha>`

## Task 4: 實作者對齊 HEAD 改用 git checkout --detach（guard-4，指示文字）

**Files:**
- Modify: `agents/fankeel-brain.md:44-50` — 第 46 行的 `git reset --hard <that sha>` 改成 `git checkout --detach <that sha>`
- Modify: `skills/fankeel-build/SKILL.md:262-268` — 第 267 行同一句
- Modify: `tests/brief.test.js:905-920` — 第 919 行的 `assert.match` 跟著改
- Test: `tests/guard-detach.test.js`

**Interfaces:**
- Consumes: `preanswerHit(data, command, cwd)`（`lib/guard.js`，不改）
- Produces: 預答期間 `git checkout --detach <sha>` 在主 checkout 與 worktree 都不觸發 delete；`git reset --hard` 仍是 `delete`（guard 規則不變）

**Dispatch:** implementer, sonnet — 兩處字串替換加一個測試；使用者已在 2026-11-06 survey gate 定案（維持 guard、改指示）。

1. 先讀 `skills/fankeel-build/SKILL.md:244-268`，確認 brain 收回 implementer 成果是 cherry-pick 該 worktree 的 commit（commit 檔首行 `into <path>`），不靠分支名；detached HEAD 上的 commit 照樣可 cherry-pick。
2. Write `tests/guard-detach.test.js`：

```js
'use strict';

// guard-4 (user, 2026-11-06): the guard stays strict. Implementers align their
// worktree to the brain's HEAD with `git checkout --detach <sha>`, which git
// itself refuses on a dirty tree, instead of `git reset --hard <sha>`.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { preanswerHit } = require('../lib/guard.js');

const PRE = { preanswer: { answers: { build: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 } };
const MAIN = 'F:\\ymlab\\fankeel';
const TREE = 'F:\\ymlab\\fankeel\\.claude\\worktrees\\agent-a3f9f741033cbc1c0';

test('git checkout --detach <sha> is not a delete, in the main checkout or a worktree', () => {
    for (const cwd of [MAIN, TREE]) {
        assert.equal(preanswerHit(PRE, 'git checkout --detach 5eb09857de54d669d3b6aa2a2e0cb69e66056b24', cwd), null, cwd);
        assert.equal(preanswerHit(PRE, 'git checkout --detach 5eb0985', cwd), null, cwd);
    }
});

test('the delete rule is unchanged: reset --hard in the main checkout still stops', () => {
    assert.equal(preanswerHit(PRE, 'git reset --hard 5eb0985', MAIN), 'delete');
});

test('the brain agent file and the build skill tell implementers to use checkout --detach', () => {
    for (const rel of [['agents', 'fankeel-brain.md'], ['skills', 'fankeel-build', 'SKILL.md']]) {
        const text = fs.readFileSync(path.join(__dirname, '..', ...rel), 'utf8');
        assert.match(text, /`git checkout --detach <that sha>`/, rel.join('/'));
        assert.doesNotMatch(text, /`git reset --hard <that sha>`/, rel.join('/'));
    }
});
```

3. 跑 `node --test tests/guard-detach.test.js`，確認第三個 test 紅。
4. In `agents/fankeel-brain.md`, in the paragraph beginning `reads \`user\` is never listed`, change the line:

```md
before its first edit, to run `git checkout --detach <that sha>` in its own
```

in place of `before its first edit, to run \`git reset --hard <that sha>\` in its own`.
5. In `skills/fankeel-build/SKILL.md`, change the line:

```md
   `git checkout --detach <that sha>` in its own worktree.
```

in place of `   \`git reset --hard <that sha>\` in its own worktree.`。跑 `node --test tests/skill-size.test.js`，確認 `fankeel-build` 沒超過 43300 bytes。
6. In `tests/brief.test.js`, in the test `a build brain sends implementers into worktrees…`, replace the last `assert.match(file, …)` with:

```js
  assert.match(file, /run\s+`git rev-parse HEAD` yourself and tell every worktree-isolated implementer,\s+before its first edit, to run `git checkout --detach <that sha>` in its own\s+worktree.*origin\/main/s);
```

7. 跑 `node --test tests/guard-detach.test.js tests/brief.test.js tests/skill-size.test.js tests/skills.test.js`，全綠。
8. Commit `fix: implementers align to HEAD with git checkout --detach, not reset --hard`。

## Task 5: 兩頁文件跟著指示改（guard-4，文件）

**Files:**
- Modify: `docs/90-agent/reference/subagents.md` — 第 1030 行的 `git reset --hard <that sha>`
- Modify: `docs/01-guide/design.md` — 第 179 行表格列的 `reset --hard`

**Interfaces:**
- Consumes: Task 4 的指示用語（`git checkout --detach <that sha>`）
- Produces: none

**Dispatch:** implementer, sonnet — 兩行文字替換，沒有程式。

1. In `docs/90-agent/reference/subagents.md`, change the line that reads `implementer, before its first edit, to run \`git reset --hard <that sha>\` in` to:

```md
  implementer, before its first edit, to run `git checkout --detach <that sha>` in
```

並在該句結尾（`its own worktree.`）之後補一句：`The pre-answered delete stop refuses reset --hard, and git refuses a checkout over uncommitted work.`
2. In `docs/01-guide/design.md`, change the table row beginning `| 每人一個 worktree |` to:

```md
| 每人一個 worktree | 派出前記下 `HEAD`，每個實作者 `git checkout --detach` 到那點才動手（不用 `reset --hard`，預答期間會被 delete 硬停攔下），做完 cherry-pick 回主線；衝突就在新 HEAD 自動重派一次，同一任務第二次衝突才停下來問 |
```

3. 跑 `node scripts/docs-check.js`，確認這兩頁沒有新 finding；跑 `grep -rn "reset --hard" agents skills docs/01-guide docs/90-agent/reference`，只剩 `agents/fankeel-mover.md` 的禁用清單。
4. Commit `docs: worktree alignment uses git checkout --detach`。
5. `node F:/ymlab/fankeel-dist/scripts/todo.js done guard-4 --sha <步驟 4 的 commit sha>`

## Coverage

| promise | task |
|---|---|
| 要變成：只有真正用 node 執行 context.js 且動詞不是 add 時才算寫入。 | Task 1 |
| 完成條件：有測試確認 cat、grep、node --check 這個檔不算寫入，node scripts/context.js clear 仍算。 | Task 1 |
| 順帶決定要不要處理 brain 的 git 封鎖被 bash -c 包裝、git --git-dir、git -p 繞過，以及 context.js add 引號內 $(...) 逃過 writesFiles。 | Task 1（決定：本條不做，步驟 7 另開 TODO） |
| 要做：把直接呼叫 GUI .exe（如 WINWORD.EXE）納入 launch 分類。 | Task 2 |
| 完成條件：直接 .exe 啟動 GUI 程式被分類為 launch；有測試，拿掉規則測試會紅。 | Task 2 |
| 修法方向：把 `-c`、`-e`、`--eval`、`-Command` 的引號參數，以及 `ssh host "…"` 的引號參數視為指令（加進 `wrapped`）。 | Task 2（`-Command` 由既有的 `SHELL_WRAPPER` 負責） |
| 完成條件：tests/guard-split.test.js 加上上述三種都判 delete 的測試，並釘住良性的 `git commit -m "fix rm handling"` 仍放行。 | Task 2（測試放在新檔 `tests/guard-eval-wrapper.test.js`，避免與其他 task 共寫 guard-split） |
| 要做成：判官確認 hook 能否可靠分辨寫入的 agent 類型；完成條件是非 brain 寫交接檔被拒並有測試。 | Task 3 |
| lib/guard.js 的 brainWriteReason 多一條規則，寫入者有 agent_id、baseAgent 不是 fankeel-brain、目標是本 session 目前 stage 的交接檔就拒絕；主執行緒（無 agent_id）不受影響。 | Task 3（規則寫在 `hooks/guard.js` 的本地函式，不放 `lib/guard.js`，理由見 Task 1、2 的檔案上限） |
| 要變成：不放寬 guard，而是改 brain 與 reviewer 的指示，要它們改用 `git checkout --detach <sha>` 對齊。 | Task 4、Task 5（reviewer 檔無此字樣，見 Risks） |
| 完成條件：brain 與 reviewer 的指示都改為 git checkout --detach（brain 這一半） | Task 4 |
| 完成條件：brain 與 reviewer 的指示都改為 git checkout --detach（reviewer 這一半） | struck — agents/fankeel-reviewer.md 沒有 reset --hard 指示，無可改 |
| 預答期間不再因對齊 HEAD 觸發 delete 硬停，且 guard 的 delete 規則維持不變。 | Task 4 |
| 使用者定案（2026-11-06）：維持現狀並改指示。 | Task 4、Task 5 |
