---
status: design-intent
last_verified: 2026-11-07
---

# guard 放行（guard-8、guard-5）Implementation Plan

**Goal:** 讓 `S=$(mktemp -d) && … && rm -rf "$S"` 在 `freeDelete` 重新放行，並讓 `git merge-base`、`git stash list` 這類唯讀 git 不再被 `writesFiles` 判成寫入。
**Architecture:** 兩處都在 `lib/guard.js`，各自一個小函式或一條 regex：guard-5 縮窄 `COMMAND_WORDS` 的 git 動詞（病根是動詞，不是 `cd` 前綴）；guard-8 加一個只認「整行是固定文法」的 `mktempFree`，不合文法就落回原本的白名單判斷，所以任何沒被列舉的寫法照舊判 delete。
**Tech Stack:** Node >=22.13（`package.json` `engines.node`），`node:test`，無第三方依賴。
**Spec:** `../records/task-20261107T032623/survey.md`

## Global Constraints

由 `node F:/ymlab/fankeel-dist/scripts/map.js` 重產 `.fankeel/map.md`（HEAD 969ba5d9e）、`CONTRIBUTING.md` 與 `package.json` 取出：

- 這個 repo 沒有 `CLAUDE.md` 也沒有 `AGENTS.md`；慣例寫在 `CONTRIBUTING.md`。
- `lib/*.js` 是純函式、直接被測；`lib/` 不得 require `scripts/` 或 `hooks/`（CONTRIBUTING.md 的 Core logic 列）。
- `hooks/*.js` 任何路徑都 exit `0`；本計畫不動 `hooks/`。
- 測試：`node --test`；「Every exported name needs an importer, and a new file has to be staged (`git add`) before `tests/source.test.js` can see it.」新增的兩個測試檔必須 `git add`；本計畫不新增 export，`mktempFree` 留在模組內。
- `package.json`：`"test": "node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js"`，`"test:fast"` 另加 `--test-skip-pattern=@slow`；implementer 只跑自己的測試檔，不跑整套。
- 無新依賴：`package.json` 沒有 `dependencies`，不得加。
- 程式風格照 `lib/guard.js` 現狀：4 空白縮排、單引號、檔頭 `'use strict';`、分號。
- 版本號只能由 `scripts/version.js` 動，不手改；版本與 commit 由 controller 在 land 處理，不在本計畫。
- 讀檔上限：`READ_CAP` 1500 行、`FILE_CAP` 3 個 `Modify:`（`lib/plantasks.js`）；`lib/guard.js` 共 665 行，以行範圍標示。
- 既有釘住的行為不可翻：`tests/guard-split.test.js:116-160` 的 delete 案例，除 `:132` 一行外全部維持 `'delete'`。
- TODO 以 `node F:/ymlab/fankeel-dist/scripts/todo.js done <id> --sha <sha>` 結案（用法：`todo.js list | new … | done <id> --sha <sha> [--session <id>] [--disposition done] [--record <text> --commits <sha,sha>]`）。

## Risks

- `merge(?!-base\b)` 只放行 `merge-base`；`merge-file`、`merge-tree` 照舊判寫入 — Task 1 — 測試同時釘住 `merge-base` 為 false、`merge-file`、`git merge x` 為 true。
- `git stash list|show` 放行後，`git stash`（無後綴）與 `git stash pop|push|drop` 必須仍為寫入 — Task 1 — 先寫這幾個 true 的斷言。
- `mktempFree` 是第六次嘗試放行；前五輪每輪都有繞法 — Task 2 — 設計成整行固定文法、不合就回 false，且新增測試逐項釘住完成條件列的每一種繞法。
- 變數前綴的 `git -C <path> add` 這類帶選項的 git 寫入，`COMMAND_WORDS` 本來就抓不到（`GIT_OPTS` 定義在後面，不能直接引用）；這是既有缺口，不在本計畫範圍 — Task 1 — 不改，也不在測試裡宣稱它被抓。
- guard-5 條目說「帶 cd 才被拒」，實測 `cd /x && git log` 為 false、`git merge-base` 不論有無 `cd` 皆為 true；`LEAD_CD`/`DIRCHANGE` 只用在 `freeDelete`，與 `writesFiles` 無關 — Task 1 — 測試同時含有無 `cd` 兩種形式。

## Task 1: 唯讀 git 動詞不算寫入（guard-5）

**Files:**
- Modify: `lib/guard.js:351-357` — `COMMAND_WORDS` 的 git 動詞 regex
- Test: `tests/guard-gitverb.test.js`

**Interfaces:**
- Consumes: `writesFiles(command: string) → boolean`（`lib/guard.js` 既有 export）
- Produces: none（`writesFiles` 簽名不變，只有 `git merge-base …` 與 `git stash list|show` 由 true 變 false）

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

- [ ] **Step 1: 先寫會失敗的測試**

  Write `tests/guard-gitverb.test.js`:

  ```js
  'use strict';

  // guard-5: a read-only git line is not a write, with or without a leading cd.
  // The cause is the git verb (`merge\b` also matched `merge-base`, `stash`
  // matched `stash list`), not the cd prefix: LEAD_CD / DIRCHANGE only serve
  // freeDelete.

  const test = require('node:test');
  const assert = require('node:assert/strict');
  const { writesFiles } = require('../lib/guard.js');

  test('read-only git lines are not writes, with or without cd', () => {
      for (const c of [
          'git log --oneline -5',
          'cd /x && git log --oneline',
          'git merge-base --is-ancestor a b',
          'cd /x && git merge-base --is-ancestor a b',
          'cd F:/ymlab/fankeel && git log -1 && git merge-base --is-ancestor HEAD main',
          'git -C /x status',
          'git stash list',
          'git stash show -p',
          'git branch --merged',
          'git log --merges',
      ]) assert.equal(writesFiles(c), false, c);
  });

  test('git lines that change the tree or index are still writes', () => {
      for (const c of [
          'git merge x',
          'cd /x && git merge x',
          'git merge-file a b c',
          'git stash',
          'git stash pop',
          'git stash push -m x',
          'git stash drop',
          'git reset --hard',
          'git checkout main',
          'git add .',
          'git commit -m x',
          'cd /x && git rebase main',
      ]) assert.equal(writesFiles(c), true, c);
  });
  ```

- [ ] **Step 2: 跑測試，確認失敗**

  ```
  node --test tests/guard-gitverb.test.js
  ```

  預期第一個 test 失敗於 `git merge-base --is-ancestor a b` 與 `git stash list`。

- [ ] **Step 3: 縮窄 git 動詞 regex**

  In `lib/guard.js`, in the `COMMAND_WORDS` array (lines 351-357), replace the `git` line (the one beginning `/\bgit\s+(?:add|commit|`) with:

  ```js
      /\bgit\s+(?:add|commit|checkout|switch|restore|reset|stash(?!\s+(?:list|show)\b)|clean|apply|am|merge(?!-base\b)|rebase|cherry-pick|revert|pull)\b/,
  ```

- [ ] **Step 4: 跑測試，確認通過**

  ```
  node --test tests/guard-gitverb.test.js tests/guard-context-read.test.js tests/guard.test.js
  ```

- [ ] **Step 5: Stage 並結案**

  ```
  git add tests/guard-gitverb.test.js lib/guard.js
  git commit -m "fix: guard-5 — git merge-base and stash list are reads, not writes"
  node F:/ymlab/fankeel-dist/scripts/todo.js done guard-5 --sha $(git rev-parse --short HEAD)
  ```

## Task 2: mktemp 變數的 rm 重新放行（guard-8）

**Files:**
- Modify: `lib/guard.js:457-584` — 檔頭註解、新增 `mktempFree`、`freeDelete` 開頭呼叫
- Modify: `tests/guard-split.test.js:116-160` — `:116` 的標題與 `:132` 那行由 `'delete'` 改 `null`
- Test: `tests/guard-mktemp.test.js`

**Interfaces:**
- Consumes: `noClimb`、`rmPaths`、`scratchOnly`、`scratchRoots`、`RM_WORD`、`HARD_STOPS`、`HEREDOC_SHELL`、`HEREDOC_INTERP`（同檔，Task 2 的 `Modify:` 範圍之外也只讀）；`preanswerHit(data, command, cwd) → string | null`
- Produces: 模組內 `mktempFree(command: string, roots: string[]) → boolean`；`freeDelete` 在最前面問它，true 就整行放行。不新增 export。

**Dispatch:** implementer, sonnet — the plan carries the code and the grammar is fixed in it; transcription plus tests.

放行文法（整行必須同時成立，否則回 false，落回原本白名單）：

1. 以 `&&` 切成至少兩段；整行不含 `; | \n \r` 反引號 `\ < > ' #`，切完後也不含單獨的 `&`（所以 `||`、`;`、管線、子殼、`if` 都進不來）。
2. 第一段只能是 `NAME=$(mktemp)` 或 `NAME=$(mktemp -d)`，可帶一個純字元的樣板參數且不得含 `..`（所以 `$(mktemp -d; echo /)`、引號內賦值、`false && S=…` 都不是第一段）。賦值一定在 rm 之前，因為它就是第一段。
3. 其後每段：`rm` 類只能指 `$NAME`、`"$NAME"`、`$NAME/純字元子路徑`（不含 `..`），或本來就是 scratch 的路徑；其餘段第一個字必須是普通指令名、不在改寫變數的清單內（`read printf mapfile getopts declare … cd`），不得命中 delete 規則或 shell／直譯器 `-c`/`-e`，各參數只能是純字元或自己的 `$NAME` 路徑（沒有 `=`，所以 `S=/` 進不來；沒有其他 `$`，所以 `$S/$X`、`$s` 進不來）。
4. 用 `;` 串接的寫法整個不放行（mktemp 失敗時 $S 為空，$S/etc 會變 `/etc`）；只有 `&&` 才安全，因為失敗會中止後面。

- [ ] **Step 1: 先寫會失敗的測試**

  Write `tests/guard-mktemp.test.js`:

  ```js
  'use strict';

  // guard-8: `S=$(mktemp -d) && … && rm -rf "$S"` runs; every rewrite of the
  // variable, every scope trick and every `;` join the five earlier review
  // rounds found still hits delete.

  const test = require('node:test');
  const assert = require('node:assert/strict');
  const { preanswerHit } = require('../lib/guard.js');

  const PRE = { preanswer: { answers: { build: 'Recommended' }, stops: ['delete'], at: 1 } };
  const TREE = 'F:\\ymlab\\fankeel\\.claude\\worktrees\\agent-a3f9f741033cbc1c0';
  const MAIN = 'F:\\ymlab\\fankeel';
  const kind = (command, cwd) => preanswerHit(PRE, command, cwd);
  const every = (cmds, want) => {
      for (const c of cmds) for (const cwd of [MAIN, TREE]) assert.equal(kind(c, cwd), want, cwd + ' ' + c);
  };

  test('rm of a variable that this line made with mktemp, joined by &&, runs', () => {
      every([
          'S=$(mktemp -d) && rm -rf "$S"',
          'S=$(mktemp -d) && rm -rf $S',
          'S=$(mktemp) && rm -f "$S"',
          'S=$(mktemp -d /tmp/x.XXXX) && rm -rf $S/sub',
          'S=$(mktemp -d) && cp a "$S" && rm -rf "$S"',
          'S=$(mktemp -d) && node a.js "$S" && rm -rf "$S/x"',
      ], null);
  });

  test('a rewritten variable still hits delete', () => {
      every([
          'S=$(mktemp -d) && S=/ && rm -rf "$S"',
          'S=$(mktemp -d) && read S && rm -rf $S',
          'S=$(mktemp -d) && read -r S && rm -rf $S',
          'S=$(mktemp -d) && printf -v S / && rm -rf $S',
          'S=$(mktemp -d) && mapfile S && rm -rf $S',
          'S=$(mktemp -d) && getopts x S && rm -rf $S',
          'S=$(mktemp -d) && cd $S/.. && rm -rf "$S"',
      ], 'delete');
  });

  test('an assignment that is quoted, conditional, late, or in a subshell, pipe or if still hits delete', () => {
      every([
          "echo 'S=$(mktemp -d)' && rm -rf $S/sub",
          'false && S=$(mktemp -d) && rm -rf $S/sub',
          'false || S=$(mktemp -d) && rm -rf $S/sub',
          'rm -rf $S && S=$(mktemp -d)',
          'rm -rf $S/sub; S=$(mktemp -d)',
          'S=$(mktemp -d) && rm -rf "$S" && S=/',
          '(S=$(mktemp -d)) && rm -rf $S/',
          'S=$(mktemp -d) | cat && rm -rf $S/',
          'echo x | S=$(mktemp -d) && rm -rf $S/',
          'if false; then S=$(mktemp -d); fi && rm -rf $S/',
          'S=$(mktemp -d) && (rm -rf $S)',
      ], 'delete');
  });

  test('a command inside the brackets, a wrong-case name, $S/$X and $S/.. still hit delete', () => {
      every([
          'S=$(mktemp -d; echo /) && rm -rf $S',
          'S=$(mktemp -d && echo /) && rm -rf $S',
          'S=$(mktemp -d | cat) && rm -rf $S',
          'S=$(mktemp -d) && rm -rf $s',
          'S=$(mktemp -d) && rm -rf $s/sub',
          'S=$(mktemp -d) && rm -rf "$S/$X"',
          'S=$(mktemp -d) && rm -rf $S/$X',
          'S=$(mktemp -d) && rm -rf $S/../x',
          'S=$(mktemp -d) && rm -rf $S/..',
          'S=$(mktemp -d) && rm -rf $OTHER',
          'S=$(mktemp -d) && rm -rf "$S/`pwd`"',
          'S=$(mktemp -d) && rm -rf /etc',
          'S=$(mktemp -d) && rm -rf "$S',
      ], 'delete');
  });

  test('joined by ; or ||, where a failed mktemp leaves $S empty, still hits delete', () => {
      every([
          'S=$(mktemp -d); rm -rf "$S"',
          'S=$(mktemp -d); rm -rf $S/etc',
          'S=$(mktemp -d /tmp/x.XXXX); rm -rf ${S}/sub',
          'S=$(mktemp -d) || rm -rf $S',
          'A=$(mktemp -d); B=$(mktemp -d) && rm -rf $A $B/x',
      ], 'delete');
  });

  test('another delete in the chain, or a shell that reads text, is not covered by the variable', () => {
      every([
          'S=$(mktemp -d) && git reset --hard',
          'S=$(mktemp -d) && git branch -D main && rm -rf "$S"',
          'S=$(mktemp -d) && bash -c rm',
          'S=$(mktemp -d) && node -e x && rm -rf "$S"',
          'S=$(mktemp -d) && eval x && rm -rf "$S"',
      ], 'delete');
  });
  ```

- [ ] **Step 2: 跑測試，確認失敗**

  ```
  node --test tests/guard-mktemp.test.js
  ```

  預期只有第一個 test（放行）失敗；其餘已是 `'delete'`，必須在改完後仍然通過。

- [ ] **Step 3: 加入 `mktempFree` 並在 `freeDelete` 開頭呼叫**

  In `lib/guard.js`, directly above `function freeDelete(command, cwd) {` (after `scratchOnly`), add:

  ```js
  // guard-8: the one `$VAR` rm that runs — a variable this very line made with
  // mktemp, joined to what follows by `&&` only (a failed mktemp stops the
  // chain; with `;` an empty $S turns `rm -rf $S/etc` into /etc). The grammar is
  // closed: any character, word or shape it does not list returns false and the
  // line is judged as before, so a new way to rewrite the variable is a miss, not a hole.
  const MKTEMP_LINK = /^([A-Za-z_][A-Za-z0-9_]*)=\$\(mktemp(?: -d)?(?: ([A-Za-z0-9_.\/-]+))?\)$/;
  const NOT_PLAIN_CALL = /^(?:read|printf|mapfile|readarray|getopts|declare|typeset|local|export|unset|eval|source|set|cd|pushd|popd|exec|env|command|builtin|trap|alias|let|test|if|then|else|for|while|until|case|do)$/i;

  function mktempFree(command, roots) {
      const links = command.trim().split('&&').map((l) => l.trim());
      if (links.length < 2 || links.some((l) => !l) || /[;|\n\r`\\<>'#&]/.test(links.join(' '))) return false;
      const head = MKTEMP_LINK.exec(links[0]);
      if (!head || (head[2] && !noClimb(head[2]))) return false;
      const own = new RegExp(String.raw`^(?:\$${head[1]}|"\$${head[1]}"|"?\$${head[1]}/([A-Za-z0-9._\/-]*)"?)$`);
      const ownPath = (w) => {
          const m = own.exec(w);
          return !!m && (m[1] === undefined || (noClimb(m[1]) && (w[0] === '"') === w.endsWith('"')));
      };
      return links.slice(1).every((l) => {
          const words = l.split(/\s+/);
          if (RM_WORD.test(words[0])) {
              const paths = rmPaths(l);
              return !!paths && paths.length > 0 && paths.every((w) => ownPath(w) || scratchOnly('rm ' + w, roots));
          }
          return /^[A-Za-z][\w.-]*$/.test(words[0]) && !NOT_PLAIN_CALL.test(words[0]) && !HARD_STOPS.delete.re.test(l)
              && !HEREDOC_SHELL.test(l) && !HEREDOC_INTERP.test(l)
              && words.slice(1).every((w) => /^[A-Za-z0-9_.\/:@+-]+$/.test(w) || ownPath(w));
      });
  }
  ```

  Then in `lib/guard.js`, in `freeDelete`, directly after `const tree = treeRoot(cwd || '');`, add:

  ```js
      if (mktempFree(command, scratchRoots(cwd, tree))) return true;
  ```

  And in the comment above `const SEGMENT` (line 464), replace the last sentence `Anything else, a `$VAR` path from `NAME=$(mktemp)` included, hits delete.` with `Anything else hits delete, except the one closed shape `mktempFree` accepts (guard-8).`

- [ ] **Step 4: 改掉 `tests/guard-split.test.js` 唯一被新放行推翻的釘子**

  In `tests/guard-split.test.js`, change the title at line 116 from `…and any variable (a mktemp-made one too, see the TODO)` to `…and any variable but a `&&`-chained mktemp one (tests/guard-mktemp.test.js)`, and replace line 132:

  ```js
      assert.equal(kind('S=$(mktemp -d) && cp a "$S" && rm -rf "$S"', MAIN), null);
  ```

  其餘 `:133-:158` 的 `'delete'` 斷言一字不動，它們必須在新碼下仍通過。

- [ ] **Step 5: 跑測試，確認通過**

  ```
  node --test tests/guard-mktemp.test.js tests/guard-split.test.js tests/guard-preanswer.test.js tests/guard.test.js
  ```

- [ ] **Step 6: Stage 並結案**

  ```
  git add tests/guard-mktemp.test.js tests/guard-split.test.js lib/guard.js
  git commit -m "feat: guard-8 — rm of a && chained mktemp variable runs again"
  node F:/ymlab/fankeel-dist/scripts/todo.js done guard-8 --sha $(git rev-parse --short HEAD)
  ```

## Coverage

| promise | task |
|---|---|
| 在 lib/guard.js 的 freeDelete 讓 `S=$(mktemp -d) && … rm -rf "$S"` 這類只刪自己 mktemp 出來的目錄的指令重新放行。 | Task 2 |
| 變數被改寫：`S=/`、`read S`、`printf -v S`、`mapfile S`、`getopts`。（仍判 delete，有測試） | Task 2 |
| 賦值在引號內。 | Task 2 |
| `false && S=$(mktemp -d)`、`false \|\| …`。 | Task 2 |
| 賦值在 rm 之後。 | Task 2 |
| 賦值在子 shell、管線或 `if` 裡。 | Task 2 |
| 括號內夾帶指令：`$(mktemp -d; echo /)`。 | Task 2 |
| 變數名大小寫不符：`$s`。 | Task 2 |
| `$S/$X` 與 `$S/..`。 | Task 2 |
| 用 `;` 串接時 mktemp 失敗讓 $S 為空，`$S/etc` 變成 `/etc`；所以只有 `&&` 串接或不帶後綴的寫法才安全。 | Task 2 |
| 先查清楚是 cd 前綴還是 git 動詞造成誤判，再讓唯讀的 git 指令（log、merge-base --is-ancestor、status 等）不論前面有沒有 cd 都不算寫入，真正會改動磁碟的 git 指令仍算。 | Task 1 |
| 有測試確認 `cd <dir> && git log` 與 `cd <dir> && git merge-base --is-ancestor a b` 不算寫入，而會寫入的 git 指令仍被擋下。 | Task 1 |
| 在 worktree 裡 `rm -rf x &` 不會被 SEGMENT 切開（guard-8 條目「免刪判斷仍未修的缺口」） | struck — 條目寫明是另外要決定的缺口，不在完成條件內；`mktempFree` 對單獨的 `&` 一律回 false，不放行 |
| 帶重導的 rm、帶引號的路徑（`rm -rf "$TMP/x"`）、worktree 內含 `\`、`*` 的路徑一律算 delete（同上缺口） | struck — 同上，維持攔下，留在條目裡 |
