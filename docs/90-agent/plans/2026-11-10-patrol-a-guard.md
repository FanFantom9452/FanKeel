---
status: design-intent
last_verified: 2026-11-10
---

# 預答硬停三處補洞（launch 小名單、git 讀取放行、Edit 改 profile） Implementation Plan

**Goal:** 預答期間 launch 的 `.exe` 放行名單只留不能啟動任意程式的名稱、`git diff`/`log`/`show`/`status` 讀 profile.json 不再被硬停、Edit 或 Write 改 profile 檔和 shell 一樣硬停。
**Architecture:** 全在既有的 `HARD_STOPS` 與 `rules` 硬停上改：Task 1 只改 `lib/guard.js:435` launch 正則裡的負向前瞻名單，每個被排除的名稱一條測試；Task 2 讓 `readOnlyProfile` 認得 git 的四個讀取子命令（仍是字串比對），並新增純函式 `preanswerFileStop(data, file)`，由 `hooks/guard.js` 的 Edit/Write 路徑在 controlled-stage 拒絕之後呼叫，輸出與 shell 分支同一段 ask／佇列 deny 文字。guard-15 條目的六類繞過不在本輪，Task 3 把條目內文改寫成剩下的部分，狀態保持 ready。
**Tech Stack:** Node >=22.13（`package.json` engines）、`node:test`、`node:child_process`，沒有新依賴。
**Spec:** [../records/task-20261110T050424/survey.md](../records/task-20261110T050424/survey.md)

## Global Constraints

- Node `>=22.13`（`package.json` `engines.node`）；`node --test`；`package.json` 沒有 `"dependencies"`，不加新依賴。
- Core logic：`lib/*.js` — Pure functions, tested directly. Nothing in `lib/` reaches into `scripts/` or `hooks/` — only the other direction.
- Hooks：`hooks/*.js` — Every hook exits `0` on every path, including its own errors. 新加的分支包在 `try` 裡，出錯就讓工具呼叫交給使用者自己的權限規則（`hooks/guard.js` 檔尾 `run(main)` 上方的註解）。
- Tests：`tests/*.test.js` — `node --test`. Every exported name needs an importer, and a new file has to be staged (`git add`) before `tests/source.test.js` can see it.
- TODO entries：`docs/90-agent/todo/` 的條目只由 `scripts/todo.js` 寫入新條目與結案；`ready` 條目內文至少 200 字、要有一行以 `完成條件：` 開頭；`node scripts/todo-check.js` 必須回 `All links resolve, no stale citations, none over the cap.`
- 已釘住、不得轉紅的行為：`tests/guard-launch-exe.test.js` 裡 node、git、where、taskkill、tasklist、findstr、robocopy、xcopy、ipconfig、ping、whoami、hostname、tar 的 `.exe` 放行；`tests/guard-rules-edit.test.js` 的 `EDITS` 與 `BYPASS` 兩組在預答中都回 `'rules'`，`git commit -m "docs: profile set preanswer.rules"` 回 `null`；`tests/guard-preanswer.test.js` 的 `STOP_PREFIX` 是 `fankeel: this task's gates are pre-answered`。
- 硬停文字由 `lib/guard.js` 的 `STOP_PREFIX`（`fankeel: this task's gates are pre-answered`）與 `QUEUE_PREFIX`（`fankeel: queued while you are away`）開頭；`hooks/mod.ts` 依這兩個開頭辨認硬停，不得改字。
- `lib/guard.js` 750 行、`hooks/guard.js` 323 行，都低於 `READ_CAP`（1500），`Modify:` 不需行範圍。

## Risks

- launch 正則的名單在一行很長的 regex 字面裡，少刪或多刪一個 `|` 就會整個放行或整個擋 — Task 1 — 先寫逐名測試與保留名單測試再改正則，兩組都綠才算數；`tests/guard-false-positives.test.js` 原本把 `uv.exe`、`cargo.exe`、`docker.exe` 釘成放行，這三行要先換掉。
- 兩個 task 都改 `lib/guard.js` — Task 1、Task 2 — 同檔，所以 Task 2 等 Task 1 完成才出；兩者改的是不同區段（第 435 行 launch 正則；第 445 行 `PROFILE_READERS` 與第 448-454 行 `readOnlyProfile`、第 701-711 行 `preanswerStop`、第 750 行 exports）。
- `hooks/budget.js` 的 `approved()` 只對 Bash/PowerShell 清掉已核准的 `stopped` 紀錄，Edit 的 ask 若也記進去，核准後會一直顯示「停在…」 — Task 2 — Edit/Write 只在使用者離開時（佇列 deny、`queued: true`）才 `setStopped`，測試釘住 ask 不留紀錄。
- `git -C <dir> diff`、`"C:/Program Files/Git/bin/git.exe" diff` 這類寫法第二個字不是子命令，仍會被擋 — Task 2 — 這是刻意的保守：誤擋只多按一次鍵，測試釘住 `git -C . diff` 仍回 `'rules'`。

## Task 1: launch 的 .exe 放行名單縮成不能啟動任意程式的名稱

guard-13。`lib/guard.js:435` 的負向前瞻名單在 563a0809c 加寬，加進 docker、make、java 等能執行呼叫者指定的程式、腳本或建置規則的工具。名單縮回 guard-7（83914d608）的基礎名單，再加 563a0809c 裡只做格式化、型別檢查、轉檔或下載、沒有任何旗標或子命令會執行呼叫者指定程式的十四個名稱。基礎名單裡的 node、python、pwsh、cmd、bash 等直譯器與殼不在本條目範圍（guard-7 已釘住，且只有寫成 `xxx.exe` 時這條正則才比對得到）。

排除（每個一條測試）：uv、uvx、pip、pytest、pylint、docker、kubectl、helm、terraform、dotnet、cargo、rustc、go、java、javac、mvn、gradle、make、cmake、ninja、gcc、clang、deno、bun、yarn、pnpm、rg、fd、sqlite3、psql、magick、winget。
保留：ruff、black、isort、mypy、flake8、pyright、rustfmt、gofmt、tsc、jq、wget、7z、ffmpeg、ffprobe。

**Files:**
- Modify: `lib/guard.js` — 第 435 行 `HARD_STOPS.launch.re` 的負向前瞻名單
- Modify: `docs/90-agent/todo/guard-13.md` — 由 `todo.js done guard-13` 結案，不手改
- Test: `tests/guard-launch-exe.test.js`
- Test: `tests/guard-false-positives.test.js`

**Interfaces:**
- Consumes: none
- Produces: none — 行為只經 `preanswerHit(data, command, cwd)` 回 `'launch'` 或 `null` 對外，簽名不變

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing tests. In `tests/guard-launch-exe.test.js`, append at the end of the file:

```js
// guard-13: a tool whose own flag or subcommand runs a program, script or build
// rule the caller names is a launcher, so its .exe is a launch. One test per name.
const LAUNCHERS = {
    uv: 'uv.exe run notepad',
    uvx: 'uvx.exe some-tool',
    pip: 'pip.exe install ./pkg',
    pytest: 'pytest.exe tests',
    pylint: 'pylint.exe --load-plugins x lib',
    docker: 'docker.exe run -it img',
    kubectl: 'kubectl.exe exec pod -- sh',
    helm: 'helm.exe install x ./chart',
    terraform: 'terraform.exe apply',
    dotnet: 'dotnet.exe run',
    cargo: 'cargo.exe run',
    rustc: 'rustc.exe -C linker=x a.rs',
    go: 'go.exe run .',
    java: 'java.exe -jar a.jar',
    javac: 'javac.exe -processorpath p A.java',
    mvn: 'mvn.exe exec:exec',
    gradle: 'gradle.exe run',
    make: 'make.exe all',
    cmake: 'cmake.exe -E env x',
    ninja: 'ninja.exe',
    gcc: 'gcc.exe -wrapper x a.c',
    clang: 'clang.exe -fuse-ld=x a.c',
    deno: 'deno.exe run a.ts',
    bun: 'bun.exe run a.ts',
    yarn: 'yarn.exe run x',
    pnpm: 'pnpm.exe exec x',
    rg: 'rg.exe --pre x foo',
    fd: 'fd.exe -x notepad',
    sqlite3: 'sqlite3.exe a.db',
    psql: 'psql.exe -c select',
    magick: 'magick.exe a.png b.pdf',
    winget: 'winget.exe install x',
};

for (const [name, command] of Object.entries(LAUNCHERS)) {
    test(name + '.exe can start a program it is told to, so it is a launch', () => {
        assert.equal(kind(command), 'launch', command);
    });
}

test('the tools that only format, check, convert or fetch stay allowed', () => {
    for (const c of [
        'ruff.exe check .',
        'black.exe --check .',
        'isort.exe --check .',
        'mypy.exe lib',
        'flake8.exe .',
        'pyright.exe',
        'rustfmt.exe src/main.rs',
        'gofmt.exe -l .',
        'tsc.exe -p .',
        'jq.exe .a f.json',
        'wget.exe -q https://example.com/a',
        '7z.exe x a.7z',
        'ffmpeg.exe -i a.mp4 b.mp4',
        'ffprobe.exe a.mp4',
    ]) assert.equal(kind(c), null, c);
});
```

2. In `tests/guard-false-positives.test.js`, in the test `a console tool named .exe is not a launch; a GUI exe beside it still is`, replace the three lines

```
        'cd x && uv.exe run pytest',
        'cargo.exe build',
        'docker.exe ps',
```

with these three in `tests/guard-false-positives.test.js` — uv, cargo and docker are launchers now (guard-13), and the test keeps pinning three console tools that are not:

```js
        'cd x && black.exe --check .',
        'tsc.exe -p .',
        'ffprobe.exe a.mp4',
```

3. Run the tests and watch the 32 launcher tests fail (each `.exe` is still in the allow list):

```sh
node --test tests/guard-launch-exe.test.js tests/guard-false-positives.test.js
```

4. In `lib/guard.js`, line 435, inside the `launch:` regex literal, replace the negative lookahead

```
(?!(?:node|git|gh|npm|npx|python[\d.]*|py|pwsh|powershell|cmd|claude|curl|ssh|bash|sh|where|taskkill|tasklist|findstr|robocopy|xcopy|ipconfig|ping|whoami|hostname|tar|ruff|uv|uvx|pip[\d.]*|pytest|mypy|black|flake8|pylint|isort|pyright|docker|kubectl|helm|terraform|dotnet|cargo|rustc|rustfmt|go|gofmt|java|javac|mvn|gradle|make|cmake|ninja|gcc|clang|tsc|deno|bun|yarn|pnpm|rg|fd|jq|wget|7z|ffmpeg|ffprobe|sqlite3|psql|magick|winget)\.exe\b)
```

with

```
(?!(?:node|git|gh|npm|npx|python[\d.]*|py|pwsh|powershell|cmd|claude|curl|ssh|bash|sh|where|taskkill|tasklist|findstr|robocopy|xcopy|ipconfig|ping|whoami|hostname|tar|ruff|black|isort|mypy|flake8|pyright|rustfmt|gofmt|tsc|jq|wget|7z|ffmpeg|ffprobe)\.exe\b)
```

and, directly above the `const HARD_STOPS = {` line in `lib/guard.js`, add this comment line so the next widening has to argue with it:

```js
// launch's .exe allow list (guard-13): only names no flag or subcommand of which runs a program the caller names; tests/guard-launch-exe.test.js pins every one left out.
```

5. Run the tests and watch them pass:

```sh
node --test tests/guard-launch-exe.test.js tests/guard-false-positives.test.js tests/guard-preanswer.test.js tests/guard-split.test.js
```

6. Commit `fix(guard): launch's .exe allow list keeps only tools that cannot start a program they are told to`, then close the entry:

```sh
node F:/ymlab/fankeel/scripts/todo.js done guard-13 --sha $(git -C F:/ymlab/fankeel rev-parse HEAD)
```

## Task 2: git 讀取放行，Edit／Write 改 profile 在預答中硬停

guard-15（git 讀取的部分）與 guard-14。兩者都是 `rules` 這一道硬停：`readOnlyProfile` 把 `git diff`、`git log`、`git show`、`git status` 當成讀取，子命令必須緊接在 `git` 後面；新函式 `preanswerFileStop` 給 Edit/Write 用，路徑是專案的 `.fankeel/profile.json` 或機器的 `<configDir>/fankeel/profile.json`（`lib/profile.js` 的 `PROJECT_FILE`、`MACHINE_FILE`）就回與 shell 分支同一段文字。

**Files:**
- Modify: `lib/guard.js` — `PROFILE_READERS`（第 445 行）與 `readOnlyProfile`（第 448-454 行）；`preanswerStop` 拆出 `stopReason`、新增 `preanswerFileStop`（第 701-711 行）；exports（第 750 行）
- Modify: `hooks/guard.js` — 第 17 行 import 加 `preanswerFileStop`；controlled-stage 區塊（第 240-259 行）之後新增 Edit/Write 預答硬停
- Modify: `docs/90-agent/todo/guard-14.md` — 由 `todo.js done guard-14` 結案，不手改
- Read: `lib/registry.js` — `setStopped(projectRoot, sessionId, kind, command, extra)`、`stoppedOf(data)`、`preanswerOf(data)`，不改
- Read: `lib/profile.js` — `PROJECT_FILE`、`MACHINE_FILE` 兩個 profile 路徑，不改
- Read: `tests/tmp.js` — 測試用暫存目錄，不改
- Test: `tests/guard-rules-edit.test.js`
- Test: `tests/guard-rules-file.test.js`

**Interfaces:**
- Consumes: none
- Produces: `preanswerFileStop(data, file) → string | null` exported from `lib/guard.js` — `data` 是 session 紀錄，`file` 是工具的 `file_path`；預答中且路徑是 profile 檔時回 `STOP_PREFIX` 或（`data.leavingAt` 有值時）`QUEUE_PREFIX` 開頭的硬停文字，其餘回 `null`。唯一的匯入者是 `hooks/guard.js`。

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing git-read tests. In `tests/guard-rules-edit.test.js`, append at the end of the file:

```js
// guard-15: git's four read subcommands name profile.json without writing it.
// Drop the `git (?:diff|log|show|status)` alternative from PROFILE_READERS and
// the first test here goes red.
const GIT_READS = [
    'git diff .fankeel/profile.json',
    'git diff -- .fankeel/profile.json',
    'git log -p .fankeel/profile.json',
    'git log --oneline -- .fankeel/profile.json',
    'git show HEAD:.fankeel/profile.json',
    'git status --short .fankeel/profile.json',
    'git.exe diff .fankeel/profile.json',
];

test('git diff, log, show and status of the profile pass while pre-answered', () => {
    for (const c of GIT_READS) assert.equal(preanswerHit(PRE, c, MAIN), null, c);
    assert.deepEqual(shell(seed(), GIT_READS[0]), {});
});

test('a git read that writes, a git verb that is no read, and git -C still stop', () => {
    const only = { preanswer: { answers: {}, stops: ['rules'], at: 1 } };
    for (const c of [
        'git diff --output=.fankeel/profile.json HEAD~1',
        'git show HEAD:.fankeel/profile.json > .fankeel/profile.json',
        'git log -p .fankeel/profile.json | tee .fankeel/profile.json',
        'git checkout HEAD -- .fankeel/profile.json',
        'git add .fankeel/profile.json',
        'git -C . diff .fankeel/profile.json',
    ]) assert.equal(preanswerHit(only, c, MAIN), 'rules', c);
});
```

2. Write the failing Edit/Write test file `tests/guard-rules-file.test.js`, whole:

```js
'use strict';

// docs/90-agent/todo/guard-14.md: while a task is pre-answered, an Edit or
// Write onto a profile file stops the way the shell's `rules` stop does.
// Remove the Edit/Write block in hooks/guard.js and the first test goes red.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const registry = require('../lib/registry.js');
const { preanswerFileStop, STOP_PREFIX, QUEUE_PREFIX } = require('../lib/guard.js');

const ROOT = path.join(__dirname, '..');
const GUARD = path.join(ROOT, 'hooks', 'guard.js');
const MINE = 'aaaaaaaa-0000-4000-8000-000000000014';
const PRE = { preanswer: { answers: { build: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 } };

function seed(over) {
    const root = tmp('fankeel-guard-rules-file-');
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify(Object.assign({
        task: 't', stage: 'build', active: true, started: '2026-09-19T09:30:12.345Z',
        updated: new Date().toISOString(), configDir: tmp('fankeel-cfg-'),
    }, over)) + '\n');
    return root;
}

function tool(root, name, file) {
    const input = name === 'Write' ? { file_path: file, content: '{}\n' } : { file_path: file, old_string: '"a"', new_string: '"b"' };
    const out = execFileSync(process.execPath, [GUARD], {
        input: JSON.stringify({ session_id: MINE, cwd: root, tool_name: name, tool_input: input }),
        encoding: 'utf8',
        windowsHide: true,
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
    }).trim();
    return out ? JSON.parse(out) : {};
}

const entry = (root) => JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'sessions', MINE + '.json'), 'utf8'));

test('while pre-answered, an Edit or a Write onto .fankeel/profile.json asks like the shell stop', () => {
    for (const name of ['Edit', 'Write']) {
        const root = seed(PRE);
        const out = tool(root, name, path.join(root, '.fankeel', 'profile.json')).hookSpecificOutput;
        assert.ok(out, name + ' printed nothing');
        assert.equal(out.permissionDecision, 'ask', name);
        assert.ok(out.permissionDecisionReason.startsWith(STOP_PREFIX), name);
        assert.match(out.permissionDecisionReason, /`rules`/, name);
    }
});

test('a relative path and the machine profile under the config dir stop too', () => {
    assert.equal(tool(seed(PRE), 'Edit', '.fankeel/profile.json').hookSpecificOutput.permissionDecision, 'ask');
    assert.ok(preanswerFileStop(PRE, 'C:\\Users\\u\\.claude\\fankeel\\profile.json').startsWith(STOP_PREFIX));
    assert.ok(preanswerFileStop(PRE, '/home/u/.claude/fankeel/profile.json').startsWith(STOP_PREFIX));
});

test('without a pre-answer, or onto another file, the hook says nothing', () => {
    assert.deepEqual(tool(seed({}), 'Edit', '.fankeel/profile.json'), {});
    const root = seed(PRE);
    for (const f of ['.fankeel/docs.json', 'docs/profile.json.md', 'tests/fixtures/profile.json'])
        assert.deepEqual(tool(root, 'Write', f), {}, f);
    assert.equal(preanswerFileStop({}, '.fankeel/profile.json'), null);
    assert.equal(preanswerFileStop(PRE, null), null);
});

test('an ask records nothing; while the user is away it is a queued deny', () => {
    const asked = seed(PRE);
    tool(asked, 'Edit', '.fankeel/profile.json');
    assert.equal(entry(asked).stopped, undefined);
    const away = seed(Object.assign({ leavingAt: Date.now() }, PRE));
    const out = tool(away, 'Write', '.fankeel/profile.json').hookSpecificOutput;
    assert.equal(out.permissionDecision, 'deny');
    assert.ok(out.permissionDecisionReason.startsWith(QUEUE_PREFIX));
    const last = registry.stoppedOf(entry(away)).slice(-1)[0];
    assert.equal(last.kind, 'rules');
    assert.equal(last.queued, true);
    assert.equal(last.command, 'Write .fankeel/profile.json');
});

test('a controlled stage refuses the controller first, as in the shell branch', () => {
    const root = seed(PRE);
    fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'survey,build,verify' }));
    const out = tool(root, 'Edit', path.join(root, '.fankeel', 'profile.json')).hookSpecificOutput;
    assert.equal(out.permissionDecision, 'deny');
    assert.match(out.permissionDecisionReason, /controlled stage/);
});
```

3. Stage the new file and run both test files; watch the first git-read test and every test in the new file fail (`preanswerFileStop` is not exported yet, so the new file fails at its first call):

```sh
git -C F:/ymlab/fankeel add tests/guard-rules-file.test.js
node --test tests/guard-rules-edit.test.js tests/guard-rules-file.test.js
```

4. In `lib/guard.js`, replace the `PROFILE_READERS` line (445) and the whole `readOnlyProfile` function (448-454, from `function readOnlyProfile(segment) {` to its closing `}` just above `function rulesEdit`) with:

```js
const PROFILE_READERS = /^(?:cat|type|get-content|gc|head|tail|less|more|grep|egrep|fgrep|rg|select-string|jq|ls|dir|test-path|wc|stat|git (?:diff|log|show|status))$/i;
```

and, in `lib/guard.js` still, the function:

```js
function readOnlyProfile(segment) {
    const seg = segment.trim();
    if (/^node\s+\S*task\.js\s+profile\s+show\b/.test(seg)) return true;
    const words = seg.split(/\s+/).map((w) => w.replace(/^["'(]+|["')]+$/g, ''));
    const word = words[0].replace(/^.*[\\/]/, '').replace(/\.exe$/i, '');
    // guard-15: git's read subcommands are readers too. The subcommand has to follow `git` directly, so
    // `git -C x diff` still asks; `--output` is git diff's own write, so it asks like a redirect.
    const verb = /^git$/i.test(word) ? 'git ' + (words[1] || '') : word;
    const rest = seg.replace(/\d?>&\d|\d?>\s*(?:\/dev\/null|NUL)\b/gi, '');
    return PROFILE_READERS.test(verb) && !/>|\btee\b|\$\(|`|\s(?:-i\b|--in-place|--output\b)/i.test(rest);
}
```

5. In `lib/guard.js`, replace the whole `preanswerStop` function (701-711, from `function preanswerStop(` to its closing `}`) with these three definitions:

```js
function preanswerStop(data, command, cwd, rules) {
    const hit = preanswerHit(data, command, cwd, rules);
    return hit ? stopReason(data, hit) : null;
}

// The words a hard stop of kind `hit` answers with: queued while the user is away, an ask otherwise.
function stopReason(data, hit) {
    if (Number.isFinite(data && data.leavingAt)) {
        return QUEUE_PREFIX + ' — `' + hit + '` (' + HARD_STOPS[hit].says + ') did not run; it is on the list the user '
            + 'is shown when they are back. Skip this step, carry on with the work that does not need it, and name it '
            + 'under 還剩什麼 in your handoff.';
    }
    return STOP_PREFIX + ' (task.js preanswer), so `' + hit + '` waits for a person — '
        + HARD_STOPS[hit].says + '. Approve it if you are here; if not, it waits until you are.';
}

// guard-14: an Edit or Write onto a profile file — the project's .fankeel/profile.json or the machine's
// <configDir>/fankeel/profile.json (lib/profile.js PROJECT_FILE, MACHINE_FILE) — is the shell's `rules`
// stop by another tool. A tool call names no key, so every such write while pre-answered stops, and no
// allow line excuses it, as for the shell.
const PROFILE_PATH = /(?:^|[\\/])\.?fankeel[\\/]profile\.json$/i;
function preanswerFileStop(data, file) {
    if (!preanswerOf(data) || typeof file !== 'string' || !PROFILE_PATH.test(file.trim())) return null;
    return stopReason(data, 'rules');
}
```

6. In `lib/guard.js`, line 750, in `module.exports`, insert `preanswerFileStop, ` directly after `preanswerStop, `.

7. In `hooks/guard.js`, line 17, insert `preanswerFileStop, ` directly after `preanswerStop, ` in the destructured require of `lib/guard.js`.

8. In `hooks/guard.js`, directly after the closing `}` of the controlled-stage block that ends with `+ 'agent does the writing here, not the controller. Dispatch it, relay a path, ask.');` / `return;` / `}` / `}` and before the comment `// A fourth matcher, \`Agent|Task\``, add:

```js
    // guard-14: the shell branch's `rules` stop by another tool. An Edit or
    // Write onto a profile file — the project's .fankeel/profile.json or the
    // machine's <configDir>/fankeel/profile.json — while this task is
    // pre-answered asks, or is refused and queued while the user is away.
    // Below the controlled-stage deny, which beats it as it does for a shell
    // command. Only the queued deny is recorded: hooks/budget.js clears an
    // approved ask's entry for a shell command only, so a recorded Edit ask
    // would keep saying 停在… after it ran.
    if (payload.tool_name === 'Write' || payload.tool_name === 'Edit') {
        let stop = null;
        try {
            stop = preanswerFileStop(mine, targetOf(payload));
        } catch (e) { /* housekeeping: the edit goes to the user's own rules */ }
        if (stop) {
            const away = Number.isFinite(mine.leavingAt);
            process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: away ? 'deny' : 'ask', permissionDecisionReason: stop } }));
            if (away) {
                try {
                    const extra = { cwd: payload.cwd, head: payload.cwd ? headAt(payload.cwd) : null, queued: true };
                    registry.setStopped(root, payload.session_id, 'rules', payload.tool_name + ' ' + targetOf(payload), extra);
                } catch (e) { /* housekeeping */ }
            }
            return;
        }
    }
```

9. Run the tests and watch them pass:

```sh
node --test tests/guard-rules-edit.test.js tests/guard-rules-file.test.js tests/guard-preanswer.test.js tests/guard-split.test.js tests/guard-handoff-write.test.js tests/guard-brain-dir.test.js tests/source.test.js
```

10. Commit `fix(guard): git reads of the profile pass, and an Edit or Write onto it stops while pre-answered`, then close guard-14 (guard-15 stays open):

```sh
node F:/ymlab/fankeel/scripts/todo.js done guard-14 --sha $(git -C F:/ymlab/fankeel rev-parse HEAD)
```

## Task 3: guard-15 條目改寫成剩下的繞過

guard-15 的 git 讀取放行由 Task 2 落地；條目原列的繞過與 git commit 誤擋不在本輪（使用者 11-10 的決定），條目改寫成只剩這些，`state: ready` 不變、不結案。

**Files:**
- Modify: `docs/90-agent/todo/guard-15.md` — 內文改寫成剩下的繞過，`state: ready` 不變

**Interfaces:**
- Consumes: Task 2 的 commit — 條目寫的「git 讀取已放行、Edit/Write 改由 guard-14 擋」要在它落地之後才是真的
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the text; transcription plus one check.

1. Rewrite `docs/90-agent/todo/guard-15.md` whole — the git reads are done, the bypasses the entry lists are not (each still returns `null` from `preanswerHit` on 2026-11-10), so it stays `ready`:

```md
---
label: guard
title: 預答改規則的比對可繞過
description: 預答期間擋改寫規則的字串比對，換個寫法就繞得過，訊息提到 profile.json 的 git commit 也會被誤擋
state: ready
---

來源：2026-11-10 TODO 全表盤點第二次 verify，對抗審查員攻擊預答期間擋改寫 preanswer.rules 的比對規則。11-10 的 patrol 已把 git diff、git log、git show、git status 加進 lib/guard.js 的 PROFILE_READERS（仍是字串比對），Edit 與 Write 工具改 profile 檔改由 guard-14 的硬停擋。剩下的是這道字串比對擋不住的寫法，11-10 以 preanswerHit 逐一實測都還回 null：鍵名中間插引號（preanswer.ru""les、"preanswer".rules）、從父鍵 preanswer 整個 set 或 unset、profile import 匯入、檔名用引號或萬用字元拼出（.fankeel/"profile".json、.fankeel/prof*.json）、PowerShell 或 python 把檔名拆成字串相加再寫檔。反方向還有一個誤擋：訊息裡提到 profile.json 的 git commit 會被硬停。原提議仍待取捨：在 task.js 寫 profile 的地方檢查預答狀態，不再靠比對指令字串。
完成條件：上述各類繞過各有一個測試會被擋，提到 profile.json 的 git commit 有測試確認放行，且移除檢查時測試會轉紅。
```

2. Check the entry still passes the TODO contract:

```sh
node F:/ymlab/fankeel/scripts/todo-check.js
```

It must print `All links resolve, no stale citations, none over the cap.`

3. Commit `docs: guard-15 keeps only the bypasses the string match still misses`.

## Coverage

| promise | task |
|---|---|
| guard-13：`lib/guard.js:435` 放行名單含 docker、make、java、deno、bun、go 等能當啟動器的名稱，沒有釘住的測試；needs the user | Task 1 |
| guard-14：`hooks/guard.js:225-238` 的 Write/Edit 分支沒查預答時改 profile.json；do now | Task 2 |
| guard-15：broad 比對已於 11-10 落地（commit 6d23a5cec、df5b68102），剩 git 讀取類指令被誤擋與改走 task.js 的取捨；needs the user | Task 2 git 讀取放行；Task 3 改寫條目 — 改走 task.js 的取捨與六類繞過不在本輪，留在改寫後的條目 |
| 〔guard〕launch 放行名單加寬需要釘住：縮成小名單加逐名測試 | Task 1 |
| 〔guard〕預答改規則的比對可繞過：字串比對加 git 讀取放行 | Task 2 |
