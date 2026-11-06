---
status: design-intent
last_verified: 2026-11-06
---

# 巡查 D 組：eval 清理與預先授權 Implementation Plan

**Goal:** eval 案例跑完刪暫存目錄失敗不再蓋過案例結果，且 headless 的 `claude -p` 預先授權案例要用的工具，使 gate-shape、handoff、stage-skip-said 量到的是 skill 行為而不是權限。
**Architecture:** `scripts/eval.js` 的 `runOnce` 把 `fs.rmSync` 換成帶重試、永不丟例外的 `removeDir`，失敗只記在該次執行的 `cleanupError`，由 `render` 印一行、`verdict` 不看它。`buildArgs` 另加 `--allowedTools`：案例 `prompt.md` 前言有 `allowed_tools` 就用它，沒有就用 `DEFAULT_ALLOWED_TOOLS`。
**Tech Stack:** Node >=22.13（`package.json` engines）、`node:test`、無外部依賴；`claude -p --output-format stream-json`。
**Spec:** [../records/task-20261106T132155/survey.md](../records/task-20261106T132155/survey.md)

## Global Constraints

- 測試指令：`node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`（`package.json` 的 `test`）；快速版 `test:fast` 加 `--test-skip-pattern=@slow`。實作者只跑自己的測試檔，不跑全套。
- 專案沒有 `CLAUDE.md`，慣例寫在 `CONTRIBUTING.md`：`lib/` 是純函式、`scripts/` 是薄包裝；每個匯出的名字都要有 importer（`tests/source.test.js`），新測試檔要先 `git add` 才看得到。
- 縮排四個空白、單引號、分號；`'use strict'`；不加依賴（`lib/eval.js:23` 註解：「a real YAML parser is a dependency, and the plugin has none」）。
- 單一 `Modify:` 不超過 3 個檔（`FILE_CAP` = 3）；超過 `READ_CAP` = 1500 行的檔要寫行號範圍。
- `--allowedTools` 只預先授權、不限制：`docs/90-agent/reports/2026-09-15-waiting-probes.md` §2 量到不帶它時 Agent 照樣派工，所以加它不會改變 `pipe-not-agent`、`subagent-no-entry` 這類量「有沒有派工」的案例；`--disallowedTools` 才是限制，兩者並存時仍照 `meta.disallowed_tools` 傳。
- `tests/eval.test.js:182` 現有測試斷言 `args.includes('--allowedTools') === false`，那是 N15 之前的契約，Task 2 要改寫它，不能留著。
- 發版：每次改動 bug 修 patch、功能／UI minor（記憶 `fankeel-release-every-change.md`）；本組 Task 1 是 bug 修，Task 2 是功能。
- 結案：每個 task 最後一步 `node F:/ymlab/fankeel-dist/scripts/todo.js done <id>`。
- 回覆與文件散文用繁體中文，程式碼與 commit 不變。

## Risks

- 兩個 task 都改 `scripts/eval.js`（索引 D 組自己的檔，不跨組）— Task 1、Task 2 — 兩者的 `Modify:` 同檔所以由 `ledger.js ready` 排成先 Task 1 後 Task 2；Task 2 開工先 `git diff` 確認 Task 1 的 `removeDir` 已在。
- 預設白名單讓 `Bash` 與 `Edit` 在暫存目錄真的執行 — Task 2 — 暫存目錄是每次新建並由 `scaffold` 初始化的，但 `Bash` 的 cwd 以外路徑不受限；實作者只加白名單，不放寬 `--setting-sources project` 與 `--plugin-dir`，且驗證步驟用 `--max-budget-usd` 封頂。
- `AskUserQuestion` 在 `-p` 無人互動時可能仍不被呼叫，預先授權不保證 gate-shape 通過 — Task 2 — 完成條件只要求三案在 sonnet 上至少一次 pass，並把剩下的失敗歸類成行為或權限；先看 transcript 的 `permission_denials` 是否為空。
- 沒有任何 `evals/*/prompt.md` 宣告 `allowed_tools`（`tests/eval.test.js:141` 斷言 route-typo 沒有），所以每個案例都拿 `DEFAULT_ALLOWED_TOOLS`；`subagent-no-entry` 量的是 `Agent` 派工 — Task 2 — 預先授權不限制（waiting-probes §2），不帶 `Agent` 也會派工，但預設仍含 `Agent` 以免非 bypass 模式下被當成需要確認的工具而量到權限；`pipe-not-agent` 靠 `disallowed_tools` 禁止，不受影響。
- Windows 上無法在測試裡重現真正的 EPERM — Task 1 — 測試以可注入的 `rm` 與 `sleep` 模擬 `EPERM`，真機驗證放在 Task 1 最後的手動跑一個案例。
- `docs/90-agent/reference/evals.md` 的「六個污染通道」表以 `scripts/eval.js:行號` 引用，兩個 task 改檔後行號會位移 — Task 2 — 該 task 最後重打 `grep -n` 並更新全表（該頁不在別組 files 欄）。

## Task 1: eval-1 清理暫存目錄帶重試、失敗不改結果

**Files:**
- Modify: `scripts/eval.js:94-240` — 新增 `removeDir`，`runOnce` 的 `finally` 改用它，`render` 印 `cleanupError`，`module.exports` 加 `removeDir`
- Test: `tests/eval-cleanup.test.js`

**Interfaces:**
- Consumes: none
- Produces: `removeDir(dir, rm = fs.rmSync, sleep = sleepSync) → string | null`（成功回 `null`，重試用盡回一行說明，永不丟例外）；`runOnce` 回傳物件多一欄 `cleanupError: string | null`；`render` 在有 `cleanupError` 時多印 `<case> run <n> cleanup — <說明>`；`verdict` 不讀此欄

**Dispatch:** implementer, sonnet — 計畫帶了完整程式與測試；轉抄加跑測試。

1. Write the failing test. Create `tests/eval-cleanup.test.js`:

```js
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { removeDir, render, verdict } = require('../scripts/eval.js');

const eperm = () => Object.assign(new Error('EPERM: operation not permitted, rmdir'), { code: 'EPERM' });

test('removeDir returns null when the first try works and never sleeps', () => {
    const slept = [];
    const r = removeDir('D', () => {}, (ms) => slept.push(ms));
    assert.equal(r, null);
    assert.deepEqual(slept, []);
});

test('removeDir retries an EPERM and succeeds once the child lets go', () => {
    let n = 0;
    const slept = [];
    const rm = () => { n += 1; if (n < 3) throw eperm(); };
    assert.equal(removeDir('D', rm, (ms) => slept.push(ms)), null);
    assert.equal(n, 3);
    assert.deepEqual(slept, [200, 400]);
});

test('removeDir gives up after five tries with a line instead of throwing', () => {
    let n = 0;
    const r = removeDir('D', () => { n += 1; throw eperm(); }, () => {});
    assert.equal(n, 5);
    assert.match(r, /could not remove D after 5 tries: EPERM/);
});

test('a cleanup failure is printed but leaves the verdict and the score alone', () => {
    const c = { name: 'x' };
    const pass = { graders: [{ name: 'g', pass: true, detail: 'ok' }], error: null, cost: null };
    const withCleanup = Object.assign({}, pass, { cleanupError: 'could not remove D after 5 tries: EPERM' });
    assert.equal(verdict([withCleanup]), verdict([pass]));
    assert.equal(verdict([withCleanup]), 0);
    const text = render(c, [withCleanup]);
    assert.match(text, /x run 1 cleanup — could not remove D after 5 tries: EPERM/);
    assert.match(text, /score 1\/1/);
    assert.equal(/cleanup —/.test(render(c, [pass])), false);
});
```

2. Run `node --test tests/eval-cleanup.test.js` and watch it fail (`removeDir is not a function`).
3. In `scripts/eval.js`, directly above `function runOnce(c, opts) {`, add:

```js
// The case's `claude` may leave a grandchild holding the temp directory for a
// moment after the run returns, and Windows answers a delete of an open
// directory with EPERM. The delete is retried with a growing wait, and when it
// still fails the answer is a line for the report: a cleanup problem must not
// replace the case's own result by throwing out of `finally`.
const CLEAN_TRIES = 5;
const CLEAN_WAIT_MS = 200;

function sleepSync(ms) {
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function removeDir(dir, rm = fs.rmSync, sleep = sleepSync) {
    let last = null;
    for (let i = 0; i < CLEAN_TRIES; i += 1) {
        try {
            rm(dir, { recursive: true, force: true });
            return null;
        } catch (e) {
            last = e;
            if (i < CLEAN_TRIES - 1) sleep(CLEAN_WAIT_MS * (i + 1));
        }
    }
    return 'could not remove ' + dir + ' after ' + CLEAN_TRIES + ' tries: ' + (last.code || last.message);
}
```

4. In `scripts/eval.js`, in `runOnce`, replace `if (!opts.keepTemp) fs.rmSync(dir, { recursive: true, force: true });` with:

```js
        if (!opts.keepTemp) out.cleanupError = removeDir(dir);
```

   and in the `out` initialiser (`const out = { graders: [], toolCalls: 0, ...`) add `cleanupError: null` after `dir`.
5. In `scripts/eval.js`, in `render`, inside `runs.forEach`, after the `cost` line add:

```js
        if (r.cleanupError) lines.push(c.name + ' run ' + (i + 1) + ' cleanup — ' + r.cleanupError);
```

6. In `scripts/eval.js`, add `removeDir` to `module.exports` (after `spawnClaudeAsync`).
7. Run `node --test tests/eval-cleanup.test.js tests/eval.test.js` and watch both pass.
8. On Windows run `node scripts/eval.js evals/route-typo --model sonnet --max-budget-usd 1` once and confirm no `EPERM` line and no `cleanup —` line, or, if a `cleanup —` line does print, that the exit code still follows the graders.
9. Commit `fix: eval cleanup retries and cannot overturn a case result`, release patch, then `node F:/ymlab/fankeel-dist/scripts/todo.js done eval-1`.

## Task 2: eval-2 headless 執行預先授權案例要用的工具

**Files:**
- Modify: `scripts/eval.js:1-160` — 檔頭說明加 `allowed_tools` 一句，`DEFAULT_ALLOWED_TOOLS` 與 `buildArgs` 的 `--allowedTools`
- Modify: `tests/eval.test.js:177-188` — 改寫 N15 那條測試，加預設與覆寫兩條
- Modify: `docs/90-agent/reference/evals.md` — 污染通道表第 6 列與全表行號

**Interfaces:**
- Consumes: Task 1 的 `removeDir` 已在 `scripts/eval.js`（只為同檔排序，這個 task 不呼叫它）；`ev.listValue(v) → string[]`（`lib/eval.js:18`）
- Produces: `DEFAULT_ALLOWED_TOOLS`（`string[]`，不匯出）；`buildArgs(meta, opts)` 在 `meta.allowed_tools === undefined` 時傳 `--allowedTools <預設以逗號連接>`，有宣告時傳宣告值，宣告為空清單時不傳

**Dispatch:** implementer, sonnet — 計畫帶了完整程式與測試；轉抄加跑測試。

1. Write the failing tests. In `tests/eval.test.js`, replace the whole test at line 182 (`test('buildArgs reads disallowed_tools and passes --disallowedTools, never --allowedTools', ...)`) and its two-line comment pair above it that says `--allowedTools` never gated anything, with:

```js
// `--allowedTools` does not restrict anything
// (docs/90-agent/reports/2026-09-15-waiting-probes.md §2), so passing it never
// changes what a case measures; it pre-authorises, and a headless `claude -p`
// has nobody to answer a prompt, so a tool that is not pre-authorised is
// denied and the case measures the denial instead of the skill (2026-11-06
// survey, eval-2). `--disallowedTools` is still the one that restricts.
// `buildArgs` is `runOnce`'s argument list, pulled out on its own so this can
// be checked without spending money on a real `claude -p` run — the comment
// on the destructure above explains why `runOnce` itself is never called here.
test('buildArgs passes --disallowedTools from disallowed_tools and --allowedTools from allowed_tools', () => {
    const args = buildArgs({ disallowed_tools: '[Agent]', allowed_tools: '[Read]' }, { pluginDir: 'PLUGIN_DIR', model: 'sonnet' });
    const d = args.indexOf('--disallowedTools');
    assert.notEqual(d, -1, '--disallowedTools is not in the args at all');
    assert.equal(args[d + 1], 'Agent');
    const a = args.indexOf('--allowedTools');
    assert.notEqual(a, -1, '--allowedTools is not in the args at all');
    assert.equal(args[a + 1], 'Read');
});

test('buildArgs pre-authorises the default tools when the case declares none', () => {
    const args = buildArgs({}, { pluginDir: 'PLUGIN_DIR', model: 'sonnet' });
    const a = args.indexOf('--allowedTools');
    assert.notEqual(a, -1);
    const tools = args[a + 1].split(',');
    for (const t of ['Bash', 'Edit', 'Write', 'Read', 'Skill', 'AskUserQuestion', 'Agent']) assert.ok(tools.includes(t), t + ' is not pre-authorised by default');
});

test('buildArgs passes no --allowedTools when the case declares an empty list', () => {
    assert.equal(buildArgs({ allowed_tools: '[]' }, { pluginDir: 'PLUGIN_DIR', model: 'sonnet' }).includes('--allowedTools'), false);
});
```

2. Run `node --test tests/eval.test.js` and watch the three tests fail.
3. In `scripts/eval.js`, directly above `function buildArgs(meta, opts) {`'s comment block, add:

```js
// What a headless run is allowed to use without asking when the case's
// prompt.md names no `allowed_tools`. `claude -p` has no one to answer a
// permission prompt, so a tool left off is denied and the case then measures
// the denial (permission_denials in the transcript) rather than the skill.
// `--allowedTools` only pre-authorises — it restricts nothing (waiting-probes
// §2) — so listing `Agent`, the tool the dispatch cases watch, makes none of
// them dispatch, and `--disallowedTools` stays the only way to forbid one.
const DEFAULT_ALLOWED_TOOLS = ['Bash', 'Read', 'Edit', 'Write', 'Grep', 'Glob', 'Skill', 'AskUserQuestion', 'Agent'];
```

4. In `scripts/eval.js`, in `buildArgs`, directly before `const tools = ev.listValue(meta.disallowed_tools);`, add:

```js
    const allowed = meta.allowed_tools === undefined ? DEFAULT_ALLOWED_TOOLS : ev.listValue(meta.allowed_tools);
    if (allowed.length) args.push('--allowedTools', allowed.join(','));
```

5. In `scripts/eval.js`, in the header comment after the paragraph ending `...which is what keeps a prompt with quotes and CJK out of a Windows shell line.`, add:

```js
//
// A case's prompt.md may name `allowed_tools: [Bash, Edit, ...]`, passed as
// --allowedTools; with none named the runner pre-authorises
// DEFAULT_ALLOWED_TOOLS, because a headless run denies whatever it was not
// told it may use. `disallowed_tools` is the key that forbids.
```

6. Run `node --test tests/eval.test.js tests/eval-cleanup.test.js` and watch them pass. Then run `grep -rn "allowed_tools" evals/*/prompt.md` and confirm it prints nothing (no case declares one, so every case gets the default), and read the no-edit-or-write grader of the subagent-no-entry case to confirm the grader still reads a transcript where `Edit` and `Write` are merely permitted.
7. In `docs/90-agent/reference/evals.md`, replace the row `| 6 | tools | ... |` with the row below, then run `grep -nE "mkdtempSync|--setting-sources|: null|!a.model|cost $|--max-budget-usd|--disallowedTools|--allowedTools" scripts/eval.js` and update the line numbers rows 1-5 already cite (156, 147, 61/222, 192/149) to wherever Tasks 1 and 2 moved them; only row 6 is new, and its two cites take the lines the same grep prints:

```md
| 6 | tools | `--allowedTools` pre-authorises `allowed_tools`, else `DEFAULT_ALLOWED_TOOLS` (`scripts/eval.js:1-160`, `--allowedTools`); `--disallowedTools` is what forbids (`scripts/eval.js:1-160`, `--disallowedTools`) |
```

8. Measure: for each of `gate-shape`, `handoff`, `stage-skip-said` run `node scripts/eval.js evals/<case> --model sonnet --runs 2 --json .fankeel/tmp-<case>.json --max-budget-usd 2`. Pass condition is at least one `pass` per case. For each case that still fails, read the `--json` raw lines and write down whether `permission_denials` is empty (a behaviour failure) or not (a permission failure still to fix); put that one line per case in the commit body. Delete the `.fankeel/tmp-*.json` files after.
9. Commit `feat: eval pre-authorises the tools a case uses`, release minor, then `node F:/ymlab/fankeel-dist/scripts/todo.js done eval-2`.

## Coverage

| promise | task |
|---|---|
| eval-1 — scripts/eval.js:182 rmSync 無重試 — do now | Task 1 |
| eval-2 — scripts/eval.js:151 只有 --disallowedTools，無預先授權 — do now | Task 2 |
| scripts/eval.js — eval-1/2/3 同一支 | Task 1, Task 2 |
