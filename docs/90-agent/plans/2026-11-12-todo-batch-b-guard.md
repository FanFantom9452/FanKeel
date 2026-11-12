---
status: design-intent
last_verified: 2026-11-12
---

# B 守門分類 Implementation Plan

**Goal:** 預答關卡下，本任務自己的暫存（scratch 的 Windows 寫法與 `%TEMP%` 下帶本任務前綴的檔）與 agent worktree 內的 `git reset --hard` 不再等人，並用測試釘住已修好的唯讀 git 鏈。
**Architecture:** 只動 `lib/guard.js` 的 free-delete 判斷：`scratchPath` 多認兩種寫法（一對引號包住的磁碟機路徑、`os.tmpdir()` 下第一層名稱是 `task-<started>` 的路徑），所需的 `temp` 由 `freeDelete` 依 registry 紀錄算出，一路傳給 `scratchOnly` 與 `mktempFree`。worktree 內 `git reset --hard` 現行 `insideOnly` 已放行（本 plan 寫作時以 scratch 副本實測），只補測試。唯讀 git 鏈（563a0809c 已修）同樣只補測試。
**Tech Stack:** Node `>=22.13`，`node:test`、`node:assert/strict`、`node:os`；無依賴。
**Spec:** [2026-11-12-todo-batch-design.md](2026-11-12-todo-batch-design.md)

## Global Constraints

每份組 plan 照抄這一節，數值取自 `node scripts/map.js`、`CONTRIBUTING.md`、`package.json` 與測試：

- 執行環境 Node `>=22.13`（`package.json` 的 `engines`）；不加任何依賴。
- `lib/*.js` 是純函式、直接測；`lib/` 不得 require `scripts/` 或 `hooks/`，只能反方向（`CONTRIBUTING.md:20`「Core logic」列）。
- 每支 hook 在每條路徑都 exit `0`，連自己的錯誤也是（`CONTRIBUTING.md:22`「Hooks」列）。
- 每個 export 出去的名字都要有東西 import 它，測試算數（`tests/source.test.js:144`）；新的測試檔要先 `git add` 才看得到（`CONTRIBUTING.md:24`）。
- 每一站的規則區塊注入後要小於 `BLOCK_CAP = 2640` 字元（`lib/render.js:795`）。
- 新頁面在同一個變更裡補 `docs/README.md` 的索引列（`CONTRIBUTING.md:25`）；報告進 `docs/90-agent/reports`，參考頁進 `docs/90-agent/reference`（`.fankeel/map.md` filing）。
- 縮排：`lib/`、`hooks/`、`scripts/` 四個空白；測試檔沿用所在檔的縮排（新檔四個空白）。`lib/chartroom/` 沿用它自己的兩個空白。
- 版本號只用 `scripts/version.js` 動（`CONTRIBUTING.md:29`）；發版在 land，不在任何組的任務裡。
- Commit：`type: what changed`，60 字元以內（`lib/stages.js:219` `COMMIT`）。
- 被派出的 implementer 只跑自己任務的測試檔；整套由 parent 跑 `node scripts/suite.js --fast`。
- `READ_CAP = 1500`、`FILE_CAP = 3`（`lib/plantasks.js:387-388`）：`scripts/task.js` 有 2022 行，`Modify:` 一律帶行號範圍；每個任務最多三個 `Modify:`。
- CJK 字元直接寫進工具輸入，不轉義；暫存檔寫 brief 的 `scratch:` 目錄（`lib/render.js:677`），不寫系統暫存。

## Risks

- `os.tmpdir()` 在 Windows 讀 `TEMP`/`TMP`、在 POSIX 讀 `TMPDIR`，每次呼叫重讀環境變數 — Task 1 — 測試在 `test.before` 把三個變數都設成同一個 Windows 路徑、`test.after` 還原；本 plan 只在 Windows（Node 24.21）實測過，POSIX 上 `normPath` 一樣把它轉成 `c:/users/...`，implementer 先跑一次新測試確認紅燈的是預期那兩條。
- `String.prototype.replace` 的替換字串會解讀 `` $` ``、`$'`：照下面的程式碼直接編輯，不要用腳本以字串替換貼入（本 plan 寫作時就踩到一次，檔案多出 1400 行）— Task 1 — 改完 `git diff --stat lib/guard.js` 應約 +40/−10。
- hook 端：`hooks/guard.js:189` 以 `registry.readSession` 的紀錄（頂層有 `started`）呼叫 `preanswerHit(mine, …)`，subagent 的 Bash 帶的是父 session id，所以 `data.started` 拿得到；沒有 `started` 的紀錄 `tempScratch` 回 `null`，行為與現在相同 — Task 1 — 測試的 `unstarted` 一例釘住。
- glob（`fk-task7-*.js`）仍等人：`PLAIN` 不收 `*`，刻意不放 — Task 1 — 測試有一例。
- 「之後關掉該條」（speed-7、speed-8 的 `todo.js done`）屬 N 組，本組不動 `docs/90-agent/todo/`。

## Task 1: 本任務暫存與 scratch 的 Windows 寫法放行，唯讀 git 鏈與 worktree reset 補測試

**Files:**
- Modify: `lib/guard.js` — 加 `node:os`；`scratchPath` 前加 `tempScratch`、`tempOwn`、`QUOTED_DRIVE`、`unquoteDrive`；`scratchPath`、`scratchOnly`、`mktempFree`、`freeDelete` 多一個參數；`preanswerHit` 把 `data` 傳給 `freeDelete`
- Read: `lib/handoff.js` — `dirFor(root, data)`（:44），取 `task-<stamp>` 目錄名；不改
- Read: `hooks/guard.js` — :189 `preanswerHit(mine, command, payload.cwd, rules)`，確認 `mine` 是頂層帶 `started` 的 session 紀錄；不改
- Read: `lib/render.js` — :675-678 `scratchLine`，brief 已規定暫存寫 scratch 目錄；不改
- Test: `tests/guard-readonly-chain.test.js`
- Test: `tests/guard-scratch-rm.test.js`

**Interfaces:**
- Consumes: `dirFor(root: string, data: object) → string | null`（`lib/handoff.js`，guard.js 已 require）
- Produces: none — 新函式都是 `lib/guard.js` 檔內私有，不 export；`preanswerHit(data, command, cwd, rules)` 簽名不變

**Dispatch:** implementer, opus, high — architectural 類的 floor（lib/profile.js dispatchFor：opus、effort high）。

1. Write the failing test。新檔 `tests/guard-readonly-chain.test.js`，內容如下（此檔現在就會綠，它釘住 563a0809c 的修正）：

   In `tests/guard-readonly-chain.test.js`, the whole file:

   ```js
   'use strict';

   // docs/90-agent/todo/speed-7.md, fixed in 563a0809c: the read-only git chain a
   // controller runs before land is no merge, no delete and no write, with or
   // without a leading cd; a real git merge in the same chain still stops.

   const test = require('node:test');
   const assert = require('node:assert/strict');
   const { preanswerHit, writesFiles } = require('../lib/guard.js');

   const PRE = { started: '2026-11-11T23:22:50', preanswer: { answers: { build: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 } };
   const MAIN = 'F:/ymlab/fankeel';
   const CHAIN = 'git merge-base --is-ancestor fk/605f7e5a main; git cherry -v main fk/605f7e5a; git worktree list; git status --short';
   const kind = (command) => preanswerHit(PRE, command, MAIN);

   test('the reported read-only chain hits no pre-answer stop and writes nothing', () => {
       for (const c of [
           CHAIN,
           'cd F:/ymlab/fankeel && ' + CHAIN,
           CHAIN.split('; ').join(' && '),
           'git -C F:/ymlab/fankeel merge-base --is-ancestor HEAD main && git -C F:/ymlab/fankeel cherry -v main fk/605f7e5a',
       ]) {
           assert.equal(kind(c), null, c);
           assert.equal(writesFiles(c), false, c);
       }
   });

   test('git merge still stops, alone or after the chain', () => {
       for (const c of [
           'git merge br',
           'git merge --no-ff fk/605f7e5a',
           CHAIN + '; git merge br',
           'cd F:/ymlab/fankeel && git merge-base --is-ancestor a b && git merge br',
       ]) assert.equal(kind(c), 'merge', c);
   });
   ```

2. Write the failing test。新檔 `tests/guard-scratch-rm.test.js`：

   In `tests/guard-scratch-rm.test.js`, the whole file:

   ```js
   'use strict';

   // speed-8: while gates are pre-answered, an implementer's own leftovers do not
   // wait for a person — an rm inside this task's scratch (Windows drive forms
   // included), an rm of a system-temp file named with this task's directory name,
   // and a git reset --hard inside its own worktree. The main tree's reset and a
   // branch delete still wait.

   const test = require('node:test');
   const assert = require('node:assert/strict');
   const { preanswerHit } = require('../lib/guard.js');

   const STOPS = { answers: { build: 'Recommended' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 };
   const PRE = { started: '2026-11-11T23:22:50', preanswer: STOPS };
   const MAIN = 'F:/ymlab/fankeel';
   const TREE = 'F:/ymlab/fankeel/.claude/worktrees/agent-a3f9f741033cbc1c0';
   const TASK_TREE = 'F:/ymlab/fankeel/.fankeel/worktrees/605f7e5a';
   const TEMP = 'C:\\Users\\u\\AppData\\Local\\Temp';
   const SLASHED = 'C:/Users/u/AppData/Local/Temp';
   const kind = (command, cwd, data) => preanswerHit(data || PRE, command, cwd);

   const saved = {};
   test.before(() => {
       for (const k of ['TEMP', 'TMP', 'TMPDIR']) { saved[k] = process.env[k]; process.env[k] = TEMP; }
   });
   test.after(() => {
       for (const k of Object.keys(saved)) {
           if (saved[k] === undefined) delete process.env[k];
           else process.env[k] = saved[k];
       }
   });

   test('an rm inside this task scratch runs in every Windows path form', () => {
       for (const cwd of [MAIN, TREE]) {
           for (const c of [
               'rm -f F:/ymlab/fankeel/.fankeel/build/task-20261111T232250/scratch/a.js',
               'rm -f /f/ymlab/fankeel/.fankeel/build/task-20261111T232250/scratch/a.js',
               'rm -f "F:\\ymlab\\fankeel\\.fankeel\\build\\task-20261111T232250\\scratch\\a.js"',
               "rm -rf 'F:\\ymlab\\fankeel\\.fankeel\\build\\task-20261111T232250\\scratch\\probe'",
           ]) assert.equal(kind(c, cwd), null, cwd + ' ' + c);
       }
   });

   test('an rm of a system-temp file named for this task runs', () => {
       for (const cwd of [MAIN, TREE]) {
           for (const c of [
               'rm -f ' + SLASHED + '/task-20261111T232250-probe.js',
               'rm -f /c/Users/u/AppData/Local/Temp/task-20261111T232250.log',
               'rm -rf ' + SLASHED + '/task-20261111T232250',
               'rm -rf ' + SLASHED + '/task-20261111T232250_mutate/out',
               'rm -f "' + TEMP + '\\task-20261111T232250-probe.js"',
               'Remove-Item -Force "' + TEMP + '\\task-20261111T232250-probe.js"',
           ]) assert.equal(kind(c, cwd), null, cwd + ' ' + c);
       }
   });

   test('a system-temp rm outside this task name, or written so the shell could change it, still stops', () => {
       for (const c of [
           'rm -f ' + SLASHED + '/fankeel-t1-mutate.js',
           'rm -f ' + SLASHED + '/task-20261010T101010-probe.js',
           'rm -f ' + SLASHED + '/task-20261111T232250x.js',
           'rm -rf ' + SLASHED,
           'rm -rf ' + SLASHED + '/task-20261111T232250-a/../../x',
           'rm -f ' + TEMP + '\\task-20261111T232250-probe.js',
           'rm -f "C:\\\\Users\\\\u\\\\AppData\\\\Local\\\\Temp\\\\task-20261111T232250-a.js"',
           'rm -f "' + TEMP + '\\task-20261111T232250-a\\"',
           'rm -f "' + TEMP + '\\$X\\task-20261111T232250-a.js"',
           'rm -f ' + SLASHED + '/task-20261111T232250-*.js',
           'rm -f "F:\\ymlab\\fankeel\\lib\\guard.js"',
       ]) assert.equal(kind(c, MAIN), 'delete', c);
       const unstarted = { preanswer: STOPS };
       assert.equal(kind('rm -f ' + SLASHED + '/task-20261111T232250-probe.js', MAIN, unstarted), 'delete');
   });

   test('git reset --hard in an agent or task worktree runs; the main tree and branch deletes still wait', () => {
       for (const [cwd, c] of [
           [TREE, 'git reset --hard abc1234'],
           [TREE, 'cd ' + TREE + ' && git reset --hard abc1234'],
           [TASK_TREE, 'git reset --hard abc1234'],
       ]) assert.equal(kind(c, cwd), null, cwd + ' ' + c);
       for (const [cwd, c] of [
           [MAIN, 'git reset --hard abc1234'],
           [TREE, 'git -C F:/ymlab/fankeel reset --hard abc1234'],
           [TREE, 'cd F:/ymlab/fankeel && git reset --hard abc1234'],
           [MAIN, 'git branch -D fk/605f7e5a'],
           [TREE, 'git branch -D fk/605f7e5a'],
           [TASK_TREE, 'git branch --delete fk/605f7e5a'],
       ]) assert.equal(kind(c, cwd), 'delete', cwd + ' ' + c);
   });
   ```

3. Run it and watch it fail。`git add` 兩個新檔後：

   ```
   node --test tests/guard-readonly-chain.test.js tests/guard-scratch-rm.test.js
   ```

   預期 6 條中 4 條綠、2 條紅：`an rm inside this task scratch runs in every Windows path form`（引號內反斜線寫法現在判 `delete`）與 `an rm of a system-temp file named for this task runs`。若 worktree reset 那條也紅，先停下回報，那表示 `insideOnly` 與本 plan 寫作時（HEAD 160b0ae11）不同。

4. Write the minimal implementation。在 `lib/guard.js` 頂端 require 區，`const path = require('node:path');` 下一行加：

   In `lib/guard.js`, after `const path = require('node:path');`:

   ```js
   const os = require('node:os');
   ```

5. Write the minimal implementation。在 `lib/guard.js`，把現有 `function scratchPath(w, roots) {` 起的前五行（到 `const abs = w.replace(/^\/([a-zA-Z])\//, '$1:/');`）換成下面這段；其後 `return roots.some((r) => {` 到函式結尾原樣保留：

   In `lib/guard.js`, replacing the head of `scratchPath`:

   ```js
   // speed-8: a temp file left in the system temp despite the brief's scratch line
   // (lib/render.js scratchLine). Free only when its first name under os.tmpdir()
   // is this task's directory name, `task-<started>` (lib/handoff.js dirFor), alone
   // or followed by `-`, `.` or `_`: another task's or a person's temp file still stops.
   function tempScratch(data) {
       const dir = dirFor('/', data);
       if (!dir) return null;
       return { dir: normPath(os.tmpdir()), prefix: dir.slice(dir.lastIndexOf('/') + 1).toLowerCase() };
   }

   function tempOwn(abs, temp) {
       if (!temp || !abs.startsWith(temp.dir + '/')) return false;
       const first = abs.slice(temp.dir.length + 1).split('/')[0];
       return first === temp.prefix || (first.startsWith(temp.prefix) && /[-._]/.test(first.charAt(temp.prefix.length)));
   }

   // A drive path in one pair of quotes, `"C:\Users\…\a.js"`: inside quotes a lone
   // backslash stays literal in bash and PowerShell, so it reads as the slashed
   // path. A doubled or trailing backslash, `$` or a backtick leaves the word as it was.
   const QUOTED_DRIVE = /^(["'])([A-Za-z]:[\\/][^"'$`]*)\1$/;
   function unquoteDrive(w) {
       const m = QUOTED_DRIVE.exec(w);
       if (!m || m[2].includes('\\\\') || m[2].endsWith('\\')) return w;
       return m[2].replace(/\\/g, '/');
   }

   function scratchPath(w, roots, temp) {
       w = unquoteDrive(w);
       if (!PLAIN.test(w.replace(DRIVE, '')) || !noClimb(w)) return false;
       const lead = SCRATCH.exec(w);
       if (lead) return named(w.slice(lead[0].length));
       const abs = w.replace(/^\/([a-zA-Z])\//, '$1:/');
       if (tempOwn(abs.toLowerCase(), temp)) return true;
   ```

   `insideOnly` 呼叫 `scratchPath(w, roots)` 不帶 `temp`，維持原樣：worktree 裡的 `%TEMP%` rm 走 `segments.every(clear)` 那條，由 `scratchOnly` 帶 `temp` 判。

6. Write the minimal implementation。在 `lib/guard.js` 的 `scratchOnly`，簽名與最後一個呼叫加 `temp`：

   In `lib/guard.js`, `scratchOnly` becomes:

   ```js
   function scratchOnly(segment, roots, temp) {
       const paths = rmPaths(segment);
       return !!paths && paths.length > 0 && paths.every((w) => {
           const v = w.replace(SCRATCH_VAR, '');
           return v !== w ? PLAIN.test(v) && noClimb(v) && named(v) : scratchPath(w, roots, temp);
       });
   }
   ```

7. Write the minimal implementation。在 `lib/guard.js` 的 `mktempFree`，簽名改為 `function mktempFree(command, roots, temp) {`，函式內唯一的 `scratchOnly` 呼叫改為：

   In `lib/guard.js`, inside `mktempFree`:

   ```js
               return !!paths && paths.length > 0 && paths.every((w) => ownPath(w) || scratchOnly('rm ' + w, roots, temp));
   ```

8. Write the minimal implementation。在 `lib/guard.js` 的 `freeDelete`，整個函式換成：

   In `lib/guard.js`, `freeDelete` becomes:

   ```js
   function freeDelete(command, cwd, data) {
       // bash joins a backslash-newline into the line before it.
       command = command.replace(/\\\r?\n/g, ' ');
       const bound = scratchVarFree(command);
       if (bound !== null) return bound;
       const segments = command.split(SEGMENT).map((s) => s.trim()).filter(Boolean);
       const tree = treeRoot(cwd || '');
       const temp = tempScratch(data);
       if (mktempFree(command, scratchRoots(cwd, tree), temp)) return true;
       // `cd` with no argument, `cd -`, popd: where the next rm lands is not in the text, so a
       // directory change is allowed only as one leading `cd <plain path inside the worktree> &&`.
       const lead = tree && LEAD_CD.exec(command.trim());
       let rest = command;
       if (lead) {
           const p = normPath(lead[2]);
           if (!PLAIN.test(lead[2].replace(DRIVE, '')) || !noClimb(lead[2]) || !(p === tree || p.startsWith(tree + '/'))) return false;
           rest = command.trim().slice(lead[0].length);
       }
       if (DIRCHANGE.test(rest)) return false;
       const roots = scratchRoots(cwd, tree);
       const clear = (s) => !HARD_STOPS.delete.re.test(maskQuoted(s, "''")) || scratchOnly(s, roots, temp);
       if (tree && insideOnly(command, tree, roots)
           && segments.every((s) => (!SHARED_DELETE.test(s) || scratchOnly(s, roots, temp)) && plainRm(s))) return true;
       return segments.every(clear);
   }
   ```

9. Write the minimal implementation。在 `lib/guard.js` 的 `preanswerHit`，delete 那一行改為：

   In `lib/guard.js`, inside `preanswerHit`:

   ```js
           if (s === 'delete' && !wrapped && freeDelete(plain, cwd, data)) return false;
   ```

10. Run it and watch it pass：

    ```
    node --test tests/guard-readonly-chain.test.js tests/guard-scratch-rm.test.js
    ```

    預期 6 條全綠。`git diff --stat lib/guard.js` 約 +40/−10；多出上千行就是 Risks 第二條的替換字串事故。本 plan 寫作時把同一改動套在 `lib/` 副本上跑過既有 `tests/guard*.test.js`，只依賴 `lib/` 的那些前後結果相同；依賴 `hooks/`、`skills/` 的沒在副本裡跑，由 parent 的 `suite.js --fast` 涵蓋。

11. Commit：

    ```
    git add lib/guard.js tests/guard-readonly-chain.test.js tests/guard-scratch-rm.test.js
    git commit -m "fix: guard frees this task's temp and quoted scratch rm"
    ```

## Coverage

| promise | task |
|---|---|
| 「唯讀 git 查詢不當成 merge」：563a0809c 已修；補一條測試，把報告原指令串（`git merge-base --is-ancestor …; git cherry -v main <branch>; git worktree list; git status --short`）餵給 preanswerHit 得 null，`git merge br` 仍得 merge。 | Task 1（步驟 1 的 `tests/guard-readonly-chain.test.js`）；「之後關掉該條」歸 N 組 |
| 「自己的暫存與 worktree 不等人」：implementer brief 規定暫存一律寫 brief 的 scratch 目錄；守門把 Windows 絕對路徑 `%TEMP%` 下、名稱帶本任務 scratch 前綴的 `rm` 視同 scratch。 | Task 1（步驟 4–9；brief 那半已由 `lib/render.js:677` `scratchLine` 做到，本組不改）|
| 測試：預答狀態下 scratch 內 `rm`（含 Windows 絕對路徑形式）與 agent worktree 內 `git reset --hard` 放行；主樹 `git reset --hard` 與 `git branch -D` 仍等人。 | Task 1（步驟 2 的 `tests/guard-scratch-rm.test.js`） |
