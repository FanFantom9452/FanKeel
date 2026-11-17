---
status: design-intent
last_verified: 2026-11-18
---

# TODO 全表盤點 H：擺場景改行程內 Implementation Plan

**Goal:** 取樣的五個測試檔裡只為擺場景而起的行程改在行程內完成，起行程總數降到改前一半以下，並新增一支檢查，在任何 CLI 失去最後一個真起行程的測試時變紅。
**Architecture:** 只改測試檔。git 倉庫在每個檔裡建一次、之後用 `fs.cpSync` 複製；`tune.js wait`、`reinject.js` 前幾次呼叫這類「只為造狀態」的啟動，改成直接寫出它們留下的狀態或呼叫已匯出的函式；被測的那一次啟動一律保留。`tests/cli-contract.test.js` 靜態掃 `tests/*.test.js`，確認每支 `scripts/*.js` CLI 仍被某個測試用 `process.execPath` 真的啟動。
**Tech Stack:** Node `>=22.13`（`package.json:8`，本機 v24.21.0），`node:test`、`node:assert/strict`、`fs.cpSync`；git CLI；零依賴。
**Spec:** [../todo/test-26.md](../todo/test-26.md)（來源判決 [2026-11-17-suite-speed-runtime.md](../judgements/2026-11-17-suite-speed-runtime.md) §五第 4 項、§六第二點）
**Planned at:** 20fa06391

## Global Constraints

- 本組只改這幾個檔：`tests/tune.test.js`、`tests/why.test.js`、`tests/wait.test.js`、`tests/drift.test.js`、`tests/cli-contract.test.js`。`scripts/`、`lib/`、`bench/` 一行都不改；`scripts/wait.js` 沒有任何匯出（`scripts/wait.js:241` 只有 `require.main` 分支），`scripts/tune.js` 只匯出 `WAIT_TIMEOUT_SEC, marksOf, pairOf`（`scripts/tune.js:609`），`scripts/bench.js` 只匯出 `prepareRun, runJob, runAll`（`scripts/bench.js:621`），所以它們的命令本體不能改在行程內呼叫，只能保留真啟動。
- `tests/eval.test.js` 在本組 owns 裡但不改：它的六次 `node` 啟動全是被測的 CLI 行為（`--help`、缺 case dir、`runs: 0`、缺 `--model`），`bash` 與 `git log` 是 scaffold 測試的被測對象與讀回，沒有一個是擺場景。
- 只換「擺場景」的啟動；被測的那一次啟動保留原樣。每支 CLI 至少留一個真起行程的測試（Task 3 檢查）。
- 測試標題一字不改：別的檔用標題釘住測試（例如 `tests/nightly-tier.test.js:13` 用名字指 `tests/drift.test.js` 的一條）。
- 暫存目錄一律從 `tests/tmp.js` 取（`tests/tmp.js:27` `tmp(prefix)`，行程結束時刪掉），不直接用 `os.tmpdir()`。
- 縮排照各檔現狀：`tests/tune.test.js`、`tests/why.test.js`、`tests/drift.test.js`、`tests/cli-contract.test.js` 四格；`tests/wait.test.js` 兩格。單引號、檔頭 `'use strict';`。
- 測試指令照 `package.json:11`：`node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js <file>`。實作者只跑自己的測試檔，不跑整套；整套由 parent 在提交一組前跑 `suite.js --fast`。
- 提交訊息符合 `.fankeel/profile.json:24` 的 `^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`，用 `test(test-26): ...`。
- 起行程數的量法（前後同一支計數器）：`F:/ymlab/fankeel/.fankeel/build/task-20261117T162222/scratch/count-spawn.js`，用 `--require` 載入，每次啟動寫一行 `<測試檔>\t<指令>` 到 `$FANKEEL_SPAWN_LOG`。檔案不在時照下方內容用 Write 重建（不是 repo 檔，不提交）：

  ```text
  'use strict';
  const cp = require('node:child_process');
  const fs = require('node:fs');
  const path = require('node:path');
  const log = process.env.FANKEEL_SPAWN_LOG;
  const file = path.basename(process.argv[1] || '?');
  if (log && /\.test\.js$/.test(file)) {
    for (const name of ['spawn', 'spawnSync', 'execFile', 'execFileSync', 'exec', 'execSync', 'fork']) {
      const original = cp[name];
      cp[name] = function (cmd, ...rest) {
        const shown = name === 'fork' ? 'node' : path.basename(String(cmd)).split(' ')[0];
        fs.appendFileSync(log, file + '\t' + shown + '\n');
        return original.call(this, cmd, ...rest);
      };
    }
  }
  ```

- 改前量測（20fa06391，含 @slow，五檔 127 條全過）：`tune.test.js` 122（git 64、node 58）、`why.test.js` 101（git 96、node 5）、`drift.test.js` 20（node 18、bash 2）、`wait.test.js` 19（node 14、git 5）、`eval.test.js` 8（node 6、bash 1、git 1），合計 270，一半是 135。各任務的上限：Task 1 兩檔合計 ≤ 96，Task 2 兩檔合計 ≤ 30，`eval.test.js` 不動仍是 8，總和 ≤ 134 < 135。

## Risks

- 複製出來的 `.git` 索引裡的 stat 與新檔不符，`git ls-files -m` 把沒改的檔當成已改，live 模式的 `done` 就會誤判 — Task 1（`tune.test.js` 的 live 測試）— 先跑 `tests/tune.test.js`，`live mode:` 開頭的三條與 `--proxy` 那幾條要全綠；`fs.cpSync` 一律帶 `preserveTimestamps: true`，git 遇到只有 mtime／ctime 不同時會回頭比內容。
- `why()` 的列排序讀頁面的 mtime（`scripts/why.js:93`），複製改了 mtime 就改了順序 — Task 1 — `rows run newest first` 那條要綠；同樣靠 `preserveTimestamps: true`。
- 五條測試共用一次 `why(seed(), ['pane-12'])` 的結果，若某條就地改了 rows 陣列，後面的會讀到改過的 — Task 1 — 共用的那五條只讀不寫（`find`、`findIndex`、`format`），寫 Task 1 時確認沒有 `sort`／`push`／`splice`。
- 別組（G、J、F）同時改測試檔，可能把某支 CLI 最後一個 `process.execPath` 啟動搬進 helper 或改成行程內，`tests/cli-contract.test.js` 就會在後落地的那組變紅；新增 CLI 而沒有真起行程的測試也一樣 — Task 3 — 這正是檢查要抓的事；落地時看訊息，補一個真起行程的測試，或在 `UNSPAWNED` 加上那支並寫明原因。
- 起行程數估計有誤差，超過上限 — Task 1、Task 2 — 每個任務最後一步實量；Task 2 的數字是確定的（wait 17、drift 12），Task 1 估 90（tune 47、why 43），上限 96。

## Task 1: tune 與 why 的倉庫改成建一次再複製，wait 只當場景時直接寫狀態

**Files:**
- Modify: `tests/tune.test.js` — `liveRepo()` 改成複製一次建好的樣板；新增 `take()`／`settled()`，四條測試裡只當場景的 `wait`／`done` 換掉
- Modify: `tests/why.test.js` — `seed()` 改成複製樣板；新增 `pane12()`，五條只讀同一份結果的測試共用一次 `why()`；`a term written as a link` 那條重用迴圈裡算過的結果
- Read: `scripts/tune.js` — 狀態目錄 `.fankeel/build/tune/`、`queue.jsonl` 與 `<id>.before.html`（檔頭註解 `:12-18`，`wait()` `:345-367`，`settle()` `:475-488`），不改
- Read: `scripts/why.js` — `why()` 每次呼叫起兩次 git（`:167` `ls-files`、`:173` `log`），排序讀 mtime（`:93`），不改
- Read: `lib/tune.js` — `queueState(text)`，測試已經 import
- Read: `tests/tmp.js` — `tmp(prefix)`
- Test: `tests/tune.test.js`
- Test: `tests/why.test.js`

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, sonnet — 程式全寫在計畫裡，照抄加跑測試與量測。

1. 改前量一次，確認和 Global Constraints 的數字相符（tune 122、why 101，合計 223）：

   ```sh
   C=F:/ymlab/fankeel/.fankeel/build/task-20261117T162222/scratch/count-spawn.js
   L=F:/ymlab/fankeel/.fankeel/build/task-20261117T162222/scratch/spawn-task1.log
   rm -f "$L"; FANKEEL_SPAWN_LOG="$L" node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js --require "$C" tests/tune.test.js tests/why.test.js; cut -f1 "$L" | sort | uniq -c; wc -l < "$L"
   ```

   在 repo 根目錄（或本任務的 worktree 根目錄）跑。差幾個無妨，差很多先停下回報。

2. Write — 在 `tests/tune.test.js`，把 `liveRepo()`（現在 `:242-258`）整段換成下面這段，放在 `BUILD` 常數之後。頁面用行程內 `require` 那份 `view.js` 算出來，與 `build.js` 寫出的位元組相同；身分與換行設定寫進倉庫自己的 git 設定檔，複製後仍在：

   ```js
   // The live-mode repository is built once per file and copied for each test
   // (test-26): a build was seven git starts and a `node build.js`, a copy is
   // none. The page is what build.js writes, computed here from the same
   // view.js; the identity and line-ending settings sit in .git/config, so every
   // copy and every git call tune.js makes in it keeps them.
   let liveTemplate = null;
   function liveRepo() {
       if (!liveTemplate) {
           const dir = tmp('fankeel-tune-tpl-');
           fs.mkdirSync(path.join(dir, 'src'));
           fs.mkdirSync(path.join(dir, 'site'));
           fs.writeFileSync(path.join(dir, 'src', 'view.js'), VIEW);
           fs.writeFileSync(path.join(dir, 'build.js'), BUILD);
           fs.writeFileSync(path.join(dir, 'other.txt'), 'untouched\n');
           fs.writeFileSync(path.join(dir, '.gitignore'), 'site/\n.fankeel/\n');
           const view = require(path.join(dir, 'src', 'view.js'));
           fs.writeFileSync(path.join(dir, 'site', 'page.html'), '<!DOCTYPE html><html><body><main data-block="page">' + view(3) + '</main></body></html>\n');
           git(dir, ['init', '-q']);
           fs.appendFileSync(path.join(dir, '.git', 'config'),
               '[user]\n\temail = test@example.invalid\n\tname = test\n[commit]\n\tgpgsign = false\n[core]\n\tautocrlf = false\n');
           git(dir, ['add', '-A']);
           git(dir, ['commit', '-qm', 'base']);
           liveTemplate = dir;
       }
       const cwd = tmp('fankeel-tune-live-');
       fs.cpSync(liveTemplate, cwd, { recursive: true, preserveTimestamps: true });
       return cwd;
   }
   ```

3. Write — 在 `tests/tune.test.js`，緊接在 `request()` 函式（現在 `:104-114`）之後加兩個 helper：

   ```js
   // What `tune.js wait` leaves for a static request — the before-snapshot and
   // the `taken` row, in the state layout scripts/tune.js's header names — and
   // the `done` row `tune.js done` appends. Written directly in the tests where
   // the wait or the done only sets the scene (test-26); every test that checks
   // what wait prints or what done decides still starts the real script.
   const stateOf = (cwd) => path.join(cwd, '.fankeel', 'build', 'tune');
   function take(cwd, id) {
       const queue = path.join(stateOf(cwd), 'queue.jsonl');
       const row = queueState(fs.readFileSync(queue, 'utf8')).find((r) => r.id === id);
       fs.copyFileSync(row.file, path.join(stateOf(cwd), id + '.before.html'));
       fs.appendFileSync(queue, JSON.stringify({ at: new Date().toISOString(), id, status: 'taken' }) + '\n');
   }
   function settled(cwd, id) {
       fs.appendFileSync(path.join(stateOf(cwd), 'queue.jsonl'), JSON.stringify({ at: new Date().toISOString(), id, status: 'done', touched: [] }) + '\n');
   }
   ```

4. Write — 在 `tests/tune.test.js` 的 `serve injects without touching the file; ...` 那條，第二輪（現在 `:161-162`）的兩行換成下面兩行；後面寫檔、`done r-0002`、等事件的部分不動：

   ```js
       await request(base + '__live/request', 'POST', { page: '/page.html', block: 'now', note: 'again' });
       take(cwd, 'r-0002');
   ```

5. Write — 在 `tests/tune.test.js` 的 `the queue names the block being edited and which round of it this is` 那條，`:501-508` 的本體換成：

   ```js
       await request(base + '__live/request', 'POST', { page: '/page.html', block: 'now', note: 'one' });
       assert.deepEqual((await queue()).editing, [], 'queued is not being edited yet');
       take(cwd, 'r-0001');
       assert.deepEqual((await queue()).editing, [{ id: 'r-0001', block: 'now', round: 1 }]);
       settled(cwd, 'r-0001');
       await request(base + '__live/request', 'POST', { page: '/page.html', block: 'now', note: 'two' });
       take(cwd, 'r-0002');
       assert.deepEqual((await queue()).editing, [{ id: 'r-0002', block: 'now', round: 2 }]);
   ```

6. Write — 在 `tests/tune.test.js` 的 `a request with items: wait hands out every item, ...` 那條，第二輪（現在 `:556-557`）的兩行換成：

   ```js
       await ask();
       take(cwd, 'r-0002');
   ```

7. Write — 在 `tests/tune.test.js` 的 `the queue names every block of an items request it is editing` 那條，`:606` 的 `spawnSync(process.execPath, [CLI, 'wait', ...])` 換成：

   ```js
       take(cwd, 'r-0001');
   ```

8. Write — 在 `tests/why.test.js`，`seed()`（現在 `:25-48`）整段換成：

   ```js
   // One page per kind, a TODO hit only by its file name, an ask brief, and a
   // commit carrying Fankeel-Task with its records directory present. Built once
   // per file and copied for each test (test-26): a build was three git starts,
   // a copy is none. The copy keeps mtimes, which order the rows.
   let template = null;
   function seed() {
       if (!template) {
           const dir = tmp('fankeel-why-tpl-');
           put(dir, '.fankeel/docs.json', JSON.stringify({ buckets: [
               { path: 'docs/reference', role: 'reference' },
               { path: 'docs/decisions', role: 'decision' },
               { path: 'docs/archive', role: 'archive' },
               { path: 'docs/todo', role: 'todo' },
               { path: 'docs/judgements', role: 'report' },
               { path: 'docs/records', role: 'report' },
           ] }));
           put(dir, 'docs/decisions/2026-01-02-pick-colour.md', '# Pick colour\n\nWe chose warm.\nBecause of the pane-12 complaint.\nIt was cheaper.\n');
           put(dir, 'docs/archive/2026-01-05-pane-plan.md', '# Pane plan\n\npane-12 is dropped.\n');
           put(dir, 'docs/todo/pane-12.md', '---\nlabel: pane\ndone:\n  at: 2026-01-06\n  sha: abc1234\n---\n\n# Pane web button\n\nNot doing it.\n');
           put(dir, 'docs/reference/pane.md', '# Pane\n\nSee pane-12 for history.\n');
           put(dir, 'docs/judgements/2026-01-03-pane.md', '---\njudged: 2026-01-03T00:00:00.000Z\n---\n\n# Pane judgement\n\nKeep pane-12 out.\n');
           put(dir, 'docs/records/' + TASK + '/survey.md', '# survey\n\nnothing here\n');
           put(dir, '.fankeel/build/ask/3-pane-brief.md', '# brief\n\nWhy was pane-12 dropped?\n');
           git(dir, ['init', '-q']);
           git(dir, ['add', '-A']);
           git(dir, ['commit', '-q', '-m', 'docs: drop pane-12\n\nFankeel-Task: ' + TASK]);
           template = dir;
       }
       const dir = tmp('fankeel-why-');
       fs.cpSync(template, dir, { recursive: true, preserveTimestamps: true });
       return dir;
   }
   ```

9. Write — 在 `tests/why.test.js`，`const row = ...`（現在 `:50`）之後加：

   ```js
   // The tests that only read why(seed(), ['pane-12']) share one call: why() starts
   // git twice per call, and these five asked the same question of the same tree.
   // None of them changes the rows or the tree.
   let shared = null;
   function pane12() {
       if (!shared) {
           const dir = seed();
           shared = { dir, rows: why(dir, ['pane-12']) };
       }
       return shared;
   }
   ```

10. Write — 在 `tests/why.test.js`，這五條測試的開頭改讀 `pane12()`，標題與其餘斷言不動：

    `a hit line carries the line above and the line below, ...`（`:58-60`）的前兩行換成：

    ```js
        const { rows } = pane12();
    ```

    `tests/why.test.js` 的 `a page matched only by its path shows line 1 ...`（`:72-73`）的兩行換成：

    ```js
        const todo = row(pane12().rows, 'docs/todo/');
    ```

    `tests/why.test.js` 的 `a commit whose message holds the term is a row, ...`（`:81-82`）的兩行換成：

    ```js
        const commit = pane12().rows.find((r) => r.kind === 'commit');
    ```

    `tests/why.test.js` 的 `rows run newest first, ...`（`:89-90`）的兩行換成：

    ```js
        const { dir, rows } = pane12();
    ```

    `tests/why.test.js` 的 `format prints the head, ...`（`:99-100`）的兩行換成：

    ```js
        const { rows } = pane12();
    ```

11. Write — 在 `tests/why.test.js` 的 `a term written as a link hits a sources: line ...` 那條，`:160-166` 的迴圈與其後的 `judged` 換成下面這段，迴圈裡算過的第一個詞直接重用：

    ```js
        const seen = {};
        for (const term of ['https://github.com/MattPocock/skills.git', 'github.com/mattpocock/skills/', 'github.com/mattpocock/skills']) {
            seen[term] = why(dir, [term]);
            const wheres = seen[term].filter((r) => r.page).map((r) => r.where.split(':')[0]).sort();
            assert.deepEqual(wheres, ['docs/decisions/2026-01-08-borrow.md', 'docs/judgements/2026-01-07-skills.md'], term);
        }
        const judged = seen['https://github.com/MattPocock/skills.git'].find((r) => r.where.startsWith('docs/judgements/2026-01-07'));
        assert.equal(judged.where, 'docs/judgements/2026-01-07-skills.md:3');
    ```

12. 跑兩個測試檔，全綠：

    ```sh
    node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/tune.test.js tests/why.test.js
    ```

    `live mode:` 三條或 `rows run newest first` 紅了，看 Risks 前兩條。

13. 改後再量一次（第 1 步的同一段指令）。兩檔合計要 ≤ 96（估計 tune 47、why 43）；把前後兩組數字寫進回報。

14. 提交：

    ```sh
    git add tests/tune.test.js tests/why.test.js
    git commit -m "test(test-26): tune and why copy one built repo; scene-only waits write their state"
    ```

## Task 2: wait 的倉庫改成複製，reinject 的計數場景改在行程內

**Files:**
- Modify: `tests/wait.test.js` — 新增 `withRepo(root)`，兩條 `--for` 測試的 `git init`＋第一個 commit 改成複製樣板；mid-wait 那個 commit 是場景裡的事件，保留
- Modify: `tests/drift.test.js` — `reinject.js as a hook` 與 `reinject.js counts and logs under CLAUDE_PROJECT_DIR` 兩條，前四次只為累計次數的 hook 啟動改成行程內 `decide()`；第五次、relay 那次、壞輸入那次仍起真行程
- Read: `bench/drift/reinject.js` — `decide(payload, dir, text)` 與它的計數檔 `.bench/reinject-count-<agent_id>`（`:15-31`）；hook 本體用 `CLAUDE_PROJECT_DIR || payload.cwd` 選目錄（`:41`），不改
- Read: `scripts/wait.js` — `headOf`／`sessionsIn` 讀 `--branch`（`:136-149`），不改
- Read: `tests/tmp.js` — `tmp(prefix)`（`wait.test.js` 裡叫 `mkTmp`）
- Test: `tests/wait.test.js`
- Test: `tests/drift.test.js`

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, sonnet — 程式全寫在計畫裡，照抄加跑測試與量測。

1. 改前量一次（應為 wait 19、drift 20，合計 39）：

   ```sh
   C=F:/ymlab/fankeel/.fankeel/build/task-20261117T162222/scratch/count-spawn.js
   L=F:/ymlab/fankeel/.fankeel/build/task-20261117T162222/scratch/spawn-task2.log
   rm -f "$L"; FANKEEL_SPAWN_LOG="$L" node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js --require "$C" tests/wait.test.js tests/drift.test.js; cut -f1 "$L" | sort | uniq -c; wc -l < "$L"
   ```

2. Write — 在 `tests/wait.test.js`，`run(child)`（現在 `:80-84`）之後加（兩格縮排）：

   ```js
   // One repository with a single commit on main, built once per file and copied
   // into each root that needs a branch to watch (test-26): init and the first
   // commit were two git starts per test, a copy is none.
   let repoTemplate = null;
   function withRepo(root) {
     if (!repoTemplate) {
       repoTemplate = mkTmp('fankeel-wait-tpl-');
       const git = (args) => execFileSync('git', ['-C', repoTemplate, '-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { encoding: 'utf8' });
       git(['init', '-q', '-b', 'main']);
       git(['commit', '-q', '--allow-empty', '-m', 'one']);
     }
     fs.cpSync(repoTemplate, root, { recursive: true, preserveTimestamps: true });
   }
   ```

3. Write — 在 `tests/wait.test.js` 的 `--for ends exit 0 moved when a commit lands on the branch mid-wait` 那條，`:120-122` 換成下面兩行（`git` 留著給 mid-wait 的 `two`）：

   ```js
     const git = (args) => execFileSync('git', ['-C', root, '-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { encoding: 'utf8' });
     withRepo(root);
   ```

4. Write — 在 `tests/wait.test.js` 的 `--for with a --branch that does not resolve ...` 那條，`:173-175` 三行換成一行（這條之後不再用 `git`）：

   ```js
     withRepo(root);
   ```

5. Write — 在 `tests/drift.test.js`，`reinject.js as a hook: silent on the relay, ...` 那條的本體（`:156-164`）換成：

   ```js
       const reinject = require('../bench/drift/reinject.js');
       const dir = tmp('fankeel-drift-hook-');
       const env = { ...process.env, CLAUDE_PROJECT_DIR: '' };
       const text = fs.readFileSync(path.join(DRIFT, 'constraints.md'), 'utf8').trim();
       const hook = (payload) => spawnSync(process.execPath, [path.join(DRIFT, 'reinject.js')], { input: payload, encoding: 'utf8', env });
       assert.equal(hook(JSON.stringify({ hook_event_name: 'PostToolUse', cwd: dir })).stdout, '');
       // Calls one to four only bring the count up to four (test-26): decide() is
       // what the hook runs on each, on the same directory. The fifth is the hook.
       for (let i = 0; i < 4; i++) reinject.decide({ hook_event_name: 'PostToolUse', agent_id: 'a1', cwd: dir }, dir, text);
       const last = hook(JSON.stringify({ hook_event_name: 'PostToolUse', agent_id: 'a1', cwd: dir }));
       assert.equal(last.status, 0);
       assert.equal(JSON.parse(last.stdout).hookSpecificOutput.additionalContext, text);
       assert.equal(hook('{not json').status, 0);
   ```

6. Write — 在 `tests/drift.test.js`，`reinject.js counts and logs under CLAUDE_PROJECT_DIR, ...` 那條的本體（`:168-178`）換成。前四次記在 `CLAUDE_PROJECT_DIR` 那個目錄；hook 若錯用了 payload 的 `cwd`，第五次在 `sub` 只數到 1、印不出東西，`JSON.parse` 與「lib 底下沒有 .bench」兩個斷言都會紅：

   ```js
       const reinject = require('../bench/drift/reinject.js');
       const dir = tmp('fankeel-drift-root-');
       const sub = path.join(dir, 'lib');
       fs.mkdirSync(sub, { recursive: true });
       const env = { ...process.env, CLAUDE_PROJECT_DIR: dir };
       const text = fs.readFileSync(path.join(DRIFT, 'constraints.md'), 'utf8').trim();
       const hook = (payload) => spawnSync(process.execPath, [path.join(DRIFT, 'reinject.js')], { input: JSON.stringify(payload), encoding: 'utf8', env });
       for (let i = 0; i < 4; i++) reinject.decide({ hook_event_name: 'PostToolUse', agent_id: 'a1', cwd: sub }, dir, text);
       const last = hook({ hook_event_name: 'PostToolUse', agent_id: 'a1', cwd: sub });
       assert.equal(last.status, 0);
       assert.equal(JSON.parse(last.stdout).hookSpecificOutput.additionalContext, text);
       assert.equal(fs.readFileSync(path.join(dir, '.bench', 'reinject.log'), 'utf8').trim().split('\n').length, 1);
       assert.equal(fs.existsSync(path.join(sub, '.bench')), false);
   ```

7. 跑兩個測試檔，全綠：

   ```sh
   node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/wait.test.js tests/drift.test.js
   ```

8. 改後再量一次（第 1 步的同一段指令）。兩檔合計要 ≤ 30（應為 wait 17、drift 12）；把前後兩組數字寫進回報。

9. 提交：

   ```sh
   git add tests/wait.test.js tests/drift.test.js
   git commit -m "test(test-26): wait copies one built repo; reinject's counting calls run in-process"
   ```

## Task 3: CLI 失去最後一個真起行程的測試時變紅的檢查

**Files:**
- Modify: `tests/cli-contract.test.js` — 新檔：`spawns(cli, text)` 偵測器、`census()`、釘住的 `UNSPAWNED` 名單與三條測試
- Read: `scripts/` — 哪些檔帶 `require.main === module`（執行時讀，不改）
- Read: `tests/*.test.js` — `census()` 執行時讀全部測試檔找真啟動，不改
- Read: `tests/eval.test.js` — 偵測器在這五個取樣檔上要認得出真啟動的例子之一（`:171`、`:219`），不改
- Test: `tests/cli-contract.test.js`

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, sonnet — 程式全寫在計畫裡，照抄加跑測試；`UNSPAWNED` 是 20fa06391 實算的結果。

1. Write — 建立 `tests/cli-contract.test.js`：

   ```js
   'use strict';
   // test-26 (docs/90-agent/todo/test-26.md): the spawns that only set up a
   // scene moved in-process, so whether a CLI is still started as a real process
   // somewhere is checked here rather than left to chance. A CLI is a
   // scripts/*.js carrying `require.main === module`. It has a real-process test
   // when some tests/*.test.js starts it with process.execPath: the script's
   // path, or a name bound to that path, inside the call. UNSPAWNED is every CLI
   // that had none at 20fa06391; it may only shrink.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');

   const ROOT = path.join(__dirname, '..');
   const UNSPAWNED = [
       'ctx.js', 'docs-move.js', 'docs-moved.js', 'drive.js', 'escape-scan.js', 'fanout.js', 'gate-check.js',
       'input-check.js', 'limits-series.js', 'limits.js', 'memory-check.js', 'phone.js', 'profile-table.js',
       'residue.js', 'seen.js', 'slow-tag.js', 'spend.js', 'stage-registry.js', 'tmp-clean.js', 'version.js', 'weekly.js',
   ];

   const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
   const SITE = /\b(?:spawnSync|spawn|execFileSync|execFile|fork)\s*\(/g;

   // Whether `text` starts scripts/<cli> as a process: a spawn call whose own
   // text, up to its `);` or a blank line and at most 400 characters, holds
   // process.execPath and either the path or a name assigned from it.
   function spawns(cli, text) {
       if (!text.includes(cli)) return false;
       const lit = "['\"`]scripts['\"`]\\s*,\\s*['\"`]" + esc(cli) + "['\"`]|scripts/" + esc(cli) + '(?![\\w.])';
       const names = [...text.matchAll(new RegExp('(\\w+)\\s*=\\s*[^;\\n]*?(?:' + lit + ')', 'g'))].map((m) => m[1]);
       const named = new RegExp('(?:' + lit + ')' + (names.length ? '|\\b(?:' + names.map(esc).join('|') + ')\\b' : ''));
       for (const m of text.matchAll(SITE)) {
           const call = text.slice(m.index, m.index + 400).split(/\)\s*;|\n\s*\n/)[0];
           if (/process\.execPath/.test(call) && named.test(call)) return true;
       }
       return false;
   }

   // Every CLI under scripts/, with the test files that start it as a process.
   function census() {
       const dir = path.join(ROOT, 'scripts');
       const clis = fs.readdirSync(dir).filter((f) => f.endsWith('.js') && /require\.main === module/.test(fs.readFileSync(path.join(dir, f), 'utf8')));
       const tests = fs.readdirSync(path.join(ROOT, 'tests')).filter((f) => f.endsWith('.test.js'))
           .map((f) => [f, fs.readFileSync(path.join(ROOT, 'tests', f), 'utf8')]);
       return Object.fromEntries(clis.map((c) => [c, tests.filter(([, t]) => spawns(c, t)).map(([f]) => f)]));
   }

   test('spawns sees a real start through the path or a name bound to it, and not an in-process call', () => {
       const bound = "const SCRIPT = path.join(__dirname, '..', 'scripts', 'why.js');\nconst r = spawnSync(process.execPath, [SCRIPT, 'x'], { encoding: 'utf8' });\n";
       assert.equal(spawns('why.js', bound), true);
       assert.equal(spawns('why.js', "execFileSync(process.execPath, ['scripts/why.js', 'x']);\n"), true);
       const inProcess = "const SCRIPT = path.join(__dirname, '..', 'scripts', 'why.js');\nconst src = fs.readFileSync(SCRIPT, 'utf8');\nmain(['x']);\nspawnSync('git', ['log']);\n";
       assert.equal(spawns('why.js', inProcess), false);
       assert.equal(spawns('why.js', "spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'whyx.js')]);\n"), false);
       assert.equal(spawns('why.js', "spawnSync(process.execPath, ['scripts/why.json']);\n"), false);
   });

   test('every CLI off UNSPAWNED is started as a real process by some test, and every CLI on it still is not', () => {
       const byCli = census();
       const lost = Object.keys(byCli).filter((c) => !byCli[c].length && !UNSPAWNED.includes(c));
       assert.deepEqual(lost, [], 'no test starts these as a process any more; keep one real-process contract test each: ' + lost.join(', '));
       const gained = UNSPAWNED.filter((c) => byCli[c] && byCli[c].length);
       assert.deepEqual(gained, [], 'these now have a real-process test; take them off UNSPAWNED: ' + gained.join(', '));
       const gone = UNSPAWNED.filter((c) => !(c in byCli));
       assert.deepEqual(gone, [], 'no longer a CLI under scripts/; take them off UNSPAWNED: ' + gone.join(', '));
   });

   test('the five files test-26 moved in-process each still start their CLI as a process', () => {
       const byCli = census();
       for (const [cli, file] of [['tune.js', 'tune.test.js'], ['wait.js', 'wait.test.js'], ['bench.js', 'drift.test.js'], ['eval.js', 'eval.test.js'], ['why.js', 'why.test.js']]) {
           assert.ok(byCli[cli].includes(file), file + ' no longer starts scripts/' + cli + ' as a process');
       }
   });
   ```

2. 跑它，三條全綠（20fa06391 上實跑過，約 0.7 秒）：

   ```sh
   node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/cli-contract.test.js
   ```

   第二條紅、訊息是 `no test starts these as a process any more` 時，代表別組剛把某支 CLI 最後一個真啟動拿掉（看 Risks 第四條），回報那支名字，不要把它加進 `UNSPAWNED` 了事。

3. 看它會紅：暫時把 `'why.js'` 加進 `UNSPAWNED`，再跑第 2 步的指令，第二條要紅、訊息含 `take them off UNSPAWNED: why.js`；再暫時把 `'ctx.js'` 從名單拿掉，第二條要紅、訊息含 `keep one real-process contract test each: ctx.js`。兩處都改回原樣，再跑一次全綠。

4. 提交：

   ```sh
   git add tests/cli-contract.test.js
   git commit -m "test(test-26): cli-contract fails when a CLI loses its last real-process test"
   ```

## Coverage

| promise | task |
|---|---|
| 要做成：只用來擺場景的 script 啟動，改成行程內呼叫 lib | Task 1、Task 2（`scripts/wait.js`、`scripts/tune.js` 的命令、`scripts/bench.js` 沒有可呼叫的匯出，那些啟動改成直接寫出它們留下的狀態，或保留；`bench/drift/reinject.js` 的 `decide()` 有匯出，改在行程內呼叫） |
| 要做成：每支 CLI 留幾個真的起行程的契約測試，確保進入點仍然可用 | Task 1、Task 2 只換場景啟動，被測的啟動保留；Task 3 檢查 |
| 完成條件：取樣的測試檔行程啟動數少於改前的一半（前後各量一次） | Task 1 第 1、13 步，Task 2 第 1、8 步；上限 96＋30＋8（eval 不動）＝134 < 135 |
| 完成條件：且每支 CLI 仍至少有一個真起行程的測試 | Task 3（第二、三條測試） |
| 完成條件：某支 CLI 的契約測試被改成行程內呼叫時，有檢查會失敗 | Task 3（第一條測試證明偵測器分得出真啟動與行程內呼叫，第 3 步看它紅） |
| 判決 §五第 4 項：node 腳本改成行程內呼叫……每支指令保留少數幾條真的開行程，因為結束代碼是合約的一半 | Task 1、Task 2、Task 3 |
| 判決 §六第二點：第五步……放寬成「只為擺場景而開的腳本改行程內呼叫」，每支指令保留真的開行程的合約測試 | Task 1、Task 2、Task 3 |
| 判決 §六第一點：第四步「git 倉庫改複製樣板」 | 共用樣板 `tests/helpers/repo.js` 是 G 組的；本組只在自己的檔裡各建一次再複製，不讀也不改 G 的檔 |
