---
status: design-intent
last_verified: 2026-11-18
---

# TODO 全表盤點 C 組（guard）Implementation Plan

**Goal:** guard-18：遞迴搜尋的拒絕擋得住子殼括號、sudo 類前綴、`rg --files` 與同一行先 cd 再搜；profile-6：`land.push` 為 true 時，交棒後 land 站自己的 `git push` 放行，false 或沒設仍擋；profile-keys.md 的 `land.push` 與 `design.skill` 兩列改判一致，`tests/hook-reads-profile.test.js` 在沒有非一致列時仍綠。
**Architecture:** 兩件都在 `lib/guard.js`。guard-18 在 `recursiveSearchReason` 前面加兩個小函式（`subcommands` 切出 `$(`、反引號、`(`、`{` 裡的指令，`unwrapSegment` 剝掉 sudo／env 等前綴），迴圈裡用 `SEARCH_CD` 追蹤 cd（`CD_WORD` 這個名字 `lib/guard.js:468` 已用掉），`searchOf` 把 `rg --files` 當成沒有 pattern；`hooks/guard.js` 把 payload 的 `cwd` 傳進去。profile-6 讓 `landAllows` 對 `push` 回一條只認不帶遠端、分支、旗標的 `git push` 的 regex，`preanswerHit` 把它接上，`stopLayer` 的 push deny 文字照值分三種。
**Tech Stack:** Node >= 22.13（`package.json` engines），`node:test` 與 `node:assert/strict`，沒有任何 npm 依賴。
**Spec:** [../../../.fankeel/build/task-20261117T232931/design.md](../../../.fankeel/build/task-20261117T232931/design.md)
**Planned at:** f537ba8e8

本組的規格是索引 C 列的兩條 TODO：`docs/90-agent/todo/guard-18.md`、`docs/90-agent/todo/profile-6.md`，`docs/90-agent/records/task-20261117T232931/survey.md` 第 23、38 行，以及索引 C 列 owns 欄加上的兩件：B 組修好 profile-7 後把 `design.skill` 那列改成一致、放寬 `tests/hook-reads-profile.test.js:75`。profile-6 的判決是使用者在這次 survey 說的「如果 PROFILE 允許就 PROFILE 優先吧?」：`land.push` 為 true 時交棒後放行 push；這個 repo 的 `.fankeel/profile.json` 是 `"land.push": false`，所以這裡照樣擋。

guard-18 的四個洞在 HEAD 都還開著：`6079c4200` 是 guard-17 本身（新增 `recursiveSearchReason`，guard-18 就是複審它時記下的），只按 `shellSegments` 切段、不剝前綴、不追 cd；`f537ba8e8` 只動了 `writesOnlyUnder`（`lib/guard.js:483-523` 的 `peelLead`），沒碰搜尋那段。四件都要做，沒有可以拿掉的。

## Global Constraints

- 縮排照檔案原樣：`lib/guard.js`、`hooks/guard.js`、`tests/guard-push-profile.test.js`、`tests/hook-reads-profile.test.js` 四格；`tests/guard-recursive.test.js` 兩格。
- 不加依賴：`package.json` 沒有 `dependencies`，只用 node 內建模組。
- `lib/` 不 require `scripts/` 或 `hooks/`（`.fankeel/map.md`：「nothing here reaches into scripts/ or hooks/」）；hook 每條路徑都 exit 0。
- commit 第一行符合 `.fankeel/profile.json` 的 `commit.format`：`^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`。
- 鄰居 session 還在改 `lib/guard.js`（`f537ba8e8` 是它的）：每個 task 的第 1 步先看 `git log -1 --format=%h -- lib/guard.js`，不是 `f537ba8e8` 就照內容重讀要換的那幾段，行號以重讀為準。
- 不改 `hooks/gate.js`、`scripts/sessions.js`、`tests/sessions-intercepts.test.js`、`lib/handoff.js`：鄰居 session 正在改（索引第 13 行）。
- 不改 `docs/90-agent/reference/registry.md`、`subagents.md`：F 組照 `node scripts/docs-check.js` 的 moved 行統一改（索引 `## 共用介面`）。
- 不關 TODO、不升版：guard-18、profile-6、profile-7 在 land 時關，升版在 land 時於 main 做（索引第 38 行）。
- 實作者只跑自己的測試檔，從不跑整套；整組由上層跑 `node scripts/suite.js --fast`。
- 不屬本組、但改完後必須仍綠的既有斷言（只能讀，不能改）：
  - `tests/guard-split.test.js:354`：`git push origin main` 在 `land.push` 為 true 時的 deny 仍 match `/Stopped by the handover/`。
  - `tests/guard-split.test.js:351-353`：`land.push` false 的 deny match `/Stopped by the profile: land\.push is false/` 與 `/do not retry/`。
  - `tests/guard-preanswer.test.js:283`：`landAllows('push', LAND, MERGE)`（`MERGE` 在 :274，`land.push` false）為 `[]`。
  - `tests/guard-preanswer.test.js:319-322`：`git push origin main` 在 `land.push` false 與 true 都回 `'push'`。
  - `tests/guard-preanswer.test.js:279-296`：merge 與 delete 的 `landAllows` 行為不變。
  - `tests/hook-reads-profile.test.js:50-62`：每列引用的檔仍寫著那個鍵，行號不超過檔尾。
  - `tests/guard-recursive.test.js:40-52`：`grep -rn foo --include=*.js lib/` 等仍放行。

## Risks

- 切 `$(`、反引號與括號時把引號裡的字當成指令，誤擋 `git commit -m "… (grep -r foo ~/.claude) …"` — Task 1 — `(`、`{` 只在 `QUOTED`（`lib/guard.js:371`）遮罩後的文字上找，`$(` 與反引號在只遮單引號與跳脫字元的文字上找（雙引號裡的 `$(` 會被殼執行）；放行清單有那條 commit。
- 新的 cd regex 取名 `CD_WORD` 會和 `lib/guard.js:468` 既有的 `const CD_WORD`（`changesDir` 用）撞名，整個模組 SyntaxError — Task 1 — 取名 `SEARCH_CD`，第 1 步的 grep 確認 `SEARCH_CD`、`subcommands`、`unwrapSegment`、`SUBST`、`GROUP`、`SINGLE`、`WRAPPERS` 都還沒被用掉。
- `cd` 追蹤不認子殼範圍：`(cd x && …); grep -r foo .` 的第二個 grep 會用 x 判 — Task 1 — 只會多擋不會漏擋，註解寫明；測試不依賴這個行為。
- 放行 push 的 regex 太寬，讓 `git push --force` 或推別的遠端過關 — Task 2 — regex 是 `^git(?:\.exe)?(?:\s+-C\s+\S+)?\s+push\s*$`，測試逐條斷言 `--force`、`--no-verify`、`-u origin x`、`--all`、`--mirror`、`origin main`、串接第二個 push 都仍回 `'push'`。
- 改 `stopLayer` 的 push 文字打破別組的測試 — Task 2 — `land.push` 為 true 的句子仍以 `Stopped by the handover:` 開頭（`tests/guard-split.test.js:354`），false 的句子一字不改。
- `design.skill` 列改判一致，但 B 組 Task 3 還沒合進來時 skill 那句仍說「the injected mockup rule」，判決在那段時間不屬實 — Task 2 — land 時 B 與 C 一起合併；`tests/hook-reads-profile.test.js` 的新斷言只比對判決文字，不檢查 B 的 `tests/design-skill-inject.test.js` 在不在磁碟，所以 C 的 worktree 在 B 合進來前也綠。
- 放寬 `open >= 1` 後，頁面被整個重寫掉這兩列也不會紅 — Task 2 — 沒有非一致列時，改為斷言 `land.push`、`design.skill` 兩列仍在、判決以一致開頭並點名證明它的測試檔。

## Task 1: guard-18 — 遞迴搜尋擋住子殼、前綴、rg --files 與先 cd

**Files:**
- Modify: `lib/guard.js:1171-1287` — `SEARCHERS` 上方的註解、`searchOf` 的 rg `--files`、新增 `subcommands`、`unwrapSegment`、`SEARCH_CD`，`recursiveSearchReason` 追蹤 cd
- Modify: `hooks/guard.js:149` — `brainGitReason` 多傳 `payload.cwd`
- Read: `lib/guard.js:369-371` — `QUOTED`，遮引號用
- Read: `lib/guard.js:467-469` — 既有的 `CD_NAMES`、`CD_WORD`、`CD_ONLY`，新名字不能撞
- Read: `lib/guard.js:616-626` — `shellSegments`，切段的方式
- Read: `lib/guard.js:1297-1305` — `brainGitReason` 已收 `cwd` 並轉給 `recursiveSearchReason`
- Test: `tests/guard-recursive.test.js`

**Interfaces:**
- Consumes: `QUOTED`、`shellSegments(text) → string[]`、`maskHeredocs(command) → string`、`expandHome(word) → string`、`walledOf(t) → string | null`、`repoTop(dir) → string | null`、`normPath(p) → string`、`within(a, b) → boolean`（都已在 `lib/guard.js`）
- Produces: `recursiveSearchReason(command, cwd) → string | null`，簽名不變，多擋四種寫法；`brainGitReason(agentType, command, cwd)` 簽名不變，`hooks/guard.js` 現在給它 `cwd`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Check the neighbour has not moved the file since this plan was written, and that none of the new names is taken:

   ```
   git log -1 --format=%h -- lib/guard.js
   grep -nE "\b(SEARCH_CD|unwrapSegment|SUBST|GROUP|SINGLE|WRAPPERS|WRAPPER_VALUE)\b" lib/guard.js
   ```

   The first prints `f537ba8e8` and the grep prints nothing. If the hash differs, re-read `lib/guard.js` from `// guard-17: a recursive grep` to the end of `function recursiveSearchReason`, and `hooks/guard.js` around `brainGitReason(`; the replacements below are anchored by their text, not their line numbers. If the grep prints a line, stop and report it.

2. Write the failing test. In `tests/guard-recursive.test.js`, append after the last test:

   ```js
   // guard-18 (docs/90-agent/todo/guard-18.md): a subshell or group, a sudo-like
   // prefix, rg --files and a cd earlier on the line do not hide the walk.
   test('guard-18: a subshell, sudo, rg --files and a leading cd do not hide the walk', () => {
     for (const c of [
       '(grep -r foo ~/.claude)',
       '(cd ~/.claude && grep -r foo .)',
       'echo "$(grep -rl foo ~/.claude/projects)"',
       '{ rg foo ~/.claude/plugins/cache; }',
       'sudo grep -r foo ~/.claude',
       'sudo -u root rg foo ~/.claude/projects',
       'env LC_ALL=C grep -r foo ~/.claude',
       'nohup find ~/.claude -name "*.jsonl"',
       'rg --files ~/.claude/plugins/cache',
       'rg --files -g "*.md" ~/.claude',
       'cd ~/.claude && grep -r foo .',
       'cd ~/.claude/projects; rg foo',
       'cd ~ && find .claude -name "*.jsonl"',
       'cd .fankeel && grep -r foo build',
     ]) {
       assert.match(recursiveSearchReason(c, REPO) || '', /^fankeel: /, c);
     }
   });

   test('guard-18: the scoped searches and quoted mentions still run', () => {
     for (const c of [
       'grep -rn foo --include=*.js lib/',
       'cd lib && grep -rn foo .',
       '(cd tests && rg foo)',
       'rg --files lib',
       'sudo grep foo ~/.claude/settings.json',
       'git commit -m "note: (grep -r foo ~/.claude) is refused"',
       'find lib \\( -name "*.js" -o -name "*.ts" \\)',
       'grep -rn "foo bar" lib/',
     ]) {
       assert.equal(recursiveSearchReason(c, REPO), null, c);
     }
   });

   test('guard-18: the hook resolves a relative walk from the shell\'s own cwd', () => {
     const root = tmp('fankeel-guard-recursive-cwd-');
     fs.mkdirSync(path.join(root, '.fankeel'), { recursive: true });
     const cfg = tmp('fankeel-cfg-');
     fs.mkdirSync(path.join(cfg, 'projects'), { recursive: true });
     const out = execFileSync(process.execPath, [HOOK], {
       input: JSON.stringify({
         session_id: 'aaaaaaaa-0000-4000-8000-0000000000f2', cwd: cfg, tool_name: 'Bash',
         agent_type: 'fankeel:fankeel-implementer', agent_id: 'agt_03', tool_input: { command: 'grep -r foo projects' },
       }),
       encoding: 'utf8',
       env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: cfg }),
     });
     assert.match(out, /"permissionDecision":\s*"deny"/);
   });
   ```

3. Run it and watch it fail:

   ```
   node --test tests/guard-recursive.test.js
   ```

   The first test fails on `(grep -r foo ~/.claude)` (the tool reads as `(grep`); the third fails because `hooks/guard.js:149` calls `brainGitReason` without `cwd`, so `projects` resolves from `CLAUDE_PROJECT_DIR`, where it is not walled.

4. Write the implementation. In `lib/guard.js`, inside `searchOf`, right below the existing line `if (/^-[A-Za-z]*[ef]$|^-e\S|^--(?:regexp|file)(?:=|$)/.test(w)) patternGiven = true;` (line 1215 at `f537ba8e8`), add:

   ```js
           // guard-18: rg --files (and --type-list) takes no pattern, so its first word is a path.
           if (kind === 'rg' && /^--(?:files|type-list)$/.test(w)) patternGiven = true;
   ```

5. In `lib/guard.js`, replace the whole `function recursiveSearchReason(command, cwd) {` (lines 1262-1287 at `f537ba8e8`, ending at the `}` right before the `// 2026-11-04 judgement A1` comment) with:

   ```js
   // guard-18: a search hides inside `$(…)`, backticks, `( … )` or `{ …; }`.
   // `$(` and a backtick run inside double quotes too, so they are found on the
   // text with only single quotes and escapes masked; `(` and `{` open a
   // subshell or group only outside every quote. Splitting can only show more
   // commands, never fewer.
   const SUBST = /\$\(|`/g;
   const GROUP = /(?<![\w$])[({]/g;
   const SINGLE = /\\[^]|'[^']*'/g;
   function subcommands(segment) {
       const blank = (m) => ' '.repeat(m.length);
       const cuts = [];
       for (const [text, re] of [[segment.replace(SINGLE, blank), SUBST], [segment.replace(QUOTED, blank), GROUP]]) {
           for (const m of text.matchAll(re)) cuts.push([m.index, m.index + m[0].length]);
       }
       cuts.sort((a, b) => a[0] - b[0]);
       const out = [];
       let from = 0;
       for (const [at, end] of cuts) {
           if (at < from) continue;
           out.push(segment.slice(from, at));
           from = end;
       }
       out.push(segment.slice(from));
       return out.map((p) => {
           let cut = p.replace(/[)}`\s]+$/, '');
           // A `"$(…)"` leaves its closing quote behind the `)`: an unbalanced quote goes, then the closers again.
           if ((cut.match(/"/g) || []).length % 2) cut = cut.replace(/"\s*$/, '').replace(/[)}`\s]+$/, '');
           return cut;
       });
   }

   // guard-18: the words that run the next word as the command, and the options
   // of each that take a value of their own.
   const WRAPPERS = /^(?:sudo|doas|env|command|exec|nohup|time|nice)$/;
   const WRAPPER_VALUE = { sudo: /^-[ughpCDrtUT]$/, doas: /^-[uC]$/, env: /^-[uSC]$/, nice: /^-n$/ };
   function unwrapSegment(segment) {
       let s = segment.trim();
       for (;;) {
           const m = /^(\S+)\s*/.exec(s);
           if (!m) return s;
           const word = m[1].replace(/^.*[\\/]/, '').replace(/\.exe$/i, '').toLowerCase();
           if (!WRAPPERS.test(word)) return s;
           s = s.slice(m[0].length);
           const takes = WRAPPER_VALUE[word];
           for (let f = /^(\S+)\s*/.exec(s); f; f = /^(\S+)\s*/.exec(s)) {
               if (f[1] === '--') { s = s.slice(f[0].length); break; }
               if (!/^[A-Za-z_]\w*=/.test(f[1]) && !f[1].startsWith('-')) break;
               s = s.slice(f[0].length);
               if (takes && takes.test(f[1])) s = s.replace(/^\S+\s*/, '');
           }
       }
   }

   // guard-18: a cd earlier on the line moves where the later words resolve.
   // It is followed through a subshell's end too, which can only refuse more.
   // Not CD_WORD: that name is changesDir's, above.
   const SEARCH_CD = /^(?:cd|pushd|chdir|sl|Set-Location)(?:\s+(?:-[LP]\s+)?("[^"]*"|'[^']*'|\S+))?\s*$/i;

   function recursiveSearchReason(command, cwd) {
       if (typeof command !== 'string' || !command.trim()) return null;
       const start = cwd || process.env.CLAUDE_PROJECT_DIR || process.cwd();
       let here = start;
       let top;
       for (const piece of shellSegments(maskHeredocs(command)).flatMap(subcommands)) {
           const seg = unwrapSegment(piece);
           const cd = SEARCH_CD.exec(seg);
           if (cd) {
               const to = (cd[1] || '~').replace(/^(["'])([^]*)\1$/, '$2');
               if (to !== '-') here = path.resolve(here, expandHome(to));
               continue;
           }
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
               if (top === undefined) top = repoTop(start);
               if (top && !within(t, top)) {
                   return 'fankeel: this ' + s.tool + ' walks ' + p + ', outside this repository, with no file glob or depth. '
                       + 'Add one — --include=*.js for grep, -g "*.md" for rg, -name "*.json" or -maxdepth 2 for find — or name the directory nearer the files.';
               }
           }
       }
       return null;
   }
   ```

6. In `lib/guard.js`, the comment block above `const SEARCHERS` (lines 1171-1177 at `f537ba8e8`), add after its last line `// always do.`:

   ```js
   // guard-18: subcommands and unwrapSegment cut `$(…)`, `( … )`, `{ …; }` and a sudo/env/nohup prefix off first, and a cd on the line moves where the paths resolve.
   ```

7. In `hooks/guard.js`, line 149, replace `const gitReason = payload.agent_id ? brainGitReason(payload.agent_type, command) : null;` with:

   ```js
           const gitReason = payload.agent_id ? brainGitReason(payload.agent_type, command, payload.cwd) : null;
   ```

8. Run it and watch it pass:

   ```
   node --test tests/guard-recursive.test.js tests/guard-scratch-writes.test.js
   ```

   All eight tests of `tests/guard-recursive.test.js` pass, the five old ones included; `tests/guard-scratch-writes.test.js` (the neighbour's `changesDir` and `peelLead` tests, which share `CD_WORD`) stays green.

9. Commit:

   ```
   git add lib/guard.js hooks/guard.js tests/guard-recursive.test.js
   git commit -m "fix(guard): recursive search refusal sees subshells, sudo, rg --files and a leading cd (guard-18)"
   ```

## Task 2: profile-6 — `land.push` 為 true 時交棒後放行 land 的 `git push`；profile-keys.md 兩列改判一致

**Files:**
- Modify: `lib/guard.js:1007-1106` — `landAllows` 加 push 一支與 `GIT_PUSH_UPSTREAM`、`preanswerHit` 把 push 接上 `landAllows`、`stopLayer` 的 push 文字
- Modify: `docs/90-agent/reference/profile-keys.md:17-29` — `land.push` 列與 `design.skill` 列改判一致，`land.integration` 列的行號
- Modify: `tests/hook-reads-profile.test.js:64-76` — `open >= 1` 放寬：沒有非一致列時，改斷言修好的兩列仍在且點名證明
- Read: `scripts/task.js:1967` — the other `land.push` reader the row cites, unchanged
- Read: `tests/guard-preanswer.test.js:20-40` — `PRE`、`seed`、`shell` 的寫法，照抄進新測試
- Read: `tests/guard-split.test.js:337-362` — 不能打破的 push deny 斷言
- Read: `docs/90-agent/plans/2026-11-18-todo-patrol-b-inject.md` — Task 3：B 把 `skills/fankeel-design/SKILL.md:144-145` 改成「read `design.skill` from `node <plugin>/scripts/task.js profile show` and load every entry; no hook injects it」，證明在 `tests/design-skill-inject.test.js`
- Test: `tests/guard-push-profile.test.js`

**Interfaces:**
- Consumes: `preanswerHit(data, command, cwd, rules, extra) → string | null`、`preanswerStop(...) → string | null`、`HANDOVER_PREFIX`（`lib/guard.js` 已匯出）
- Produces: `landAllows('push', data, extra) → RegExp[]`：`extra.values['land.push']` 為 `true` 或 `'true'` 且 `data.stage === 'land'` 時回 `[GIT_PUSH_UPSTREAM]`，否則 `[]`；不看 `land.integration`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Check the neighbour has not moved the file since this plan was written:

   ```
   git log -1 --format=%h -- lib/guard.js
   ```

   It prints `f537ba8e8`, or the hash Task 1 committed. If it is another hash, re-read `lib/guard.js` from `// docs/90-agent/judgements/2026-11-16-handover-profile-priority.md §2 改動 1` to the end of `function stopLayer`; the replacements below are anchored by their text, not their line numbers.

2. Write the failing test. In `tests/guard-push-profile.test.js`, the whole file:

   ```js
   'use strict';

   // profile-6 (docs/90-agent/todo/profile-6.md): the user ruled on 2026-11-18 that
   // the profile comes first. With land.push true, a task at land runs its own bare
   // `git push` (this branch to its upstream) after the handover; with land.push
   // false or unset every push stays queued, and any push naming a remote, a branch
   // or a flag stays queued whatever the profile says.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { execFileSync } = require('node:child_process');
   const tmp = require('./tmp.js');
   const { landAllows, preanswerHit, preanswerStop, HANDOVER_PREFIX } = require('../lib/guard.js');

   const GUARD = path.join(__dirname, '..', 'hooks', 'guard.js');
   const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';
   const PRE = { answers: { verify: 'Land' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 };
   const LAND = { stage: 'land', handoverAt: '2026-11-18T00:00:00.000Z', preanswer: PRE };
   const at = (over) => Object.assign({}, LAND, over);
   const push = (p, integration = 'merge') => ({ values: { 'land.integration': integration, 'land.push': p }, sessionId: MINE });

   test('landAllows answers push only at land, and only when land.push is true', () => {
       for (const p of [true, 'true']) {
           assert.equal(landAllows('push', LAND, push(p)).length, 1, String(p));
           assert.equal(landAllows('push', LAND, push(p, 'pr')).length, 1, 'pr ' + String(p));
       }
       for (const p of [false, 'false', undefined]) assert.deepEqual(landAllows('push', LAND, push(p)), [], String(p));
       assert.deepEqual(landAllows('push', at({ stage: 'verify' }), push(true)), []);
       assert.deepEqual(landAllows('push', LAND, { values: null, sessionId: MINE }), []);
       assert.deepEqual(landAllows('push', LAND, undefined), []);
   });

   test('with land.push true at land, the bare git push runs after the handover', () => {
       for (const c of ['git push', 'git.exe push', 'git -C .fankeel/worktrees/aaaaaaaa push', 'git push  ']) {
           assert.equal(preanswerHit(LAND, c, undefined, null, push(true)), null, c);
       }
   });

   test('a push naming a remote, a branch or a flag, or chained to another, stays queued', () => {
       for (const c of ['git push origin main', 'git push gitea main', 'git push --force', 'git push -f', 'git push --no-verify',
           'git push -u origin fk/aaaaaaaa', 'git push --all', 'git push --mirror', 'git push --tags', 'git push && git push gitea main']) {
           assert.equal(preanswerHit(LAND, c, undefined, null, push(true)), 'push', c);
       }
   });

   test('with land.push false or unset, or off land, the bare push stays queued', () => {
       for (const p of [false, 'false', undefined]) {
           assert.equal(preanswerHit(LAND, 'git push', undefined, null, push(p)), 'push', String(p));
       }
       assert.equal(preanswerHit(at({ stage: 'verify' }), 'git push', undefined, null, push(true)), 'push');
       assert.equal(preanswerHit(LAND, 'git push'), 'push');
       assert.equal(preanswerHit(LAND, 'git push', undefined, ['stop push git push'], push(true)), 'push');
   });

   test('the push deny names which of the three values stopped it', () => {
       const why = (p, c = 'git push origin main') => preanswerStop(LAND, c, undefined, null, push(p));
       const yes = why(true);
       assert.ok(yes.startsWith(HANDOVER_PREFIX), yes);
       assert.match(yes, /Stopped by the handover: land\.push is true/);
       assert.match(yes, /bare `git push`/);
       assert.match(why(undefined, 'git push'), /Stopped by the handover: land\.push is not set/);
       assert.match(why(false, 'git push'), /Stopped by the profile: land\.push is false/);
   });

   function landRoot(profile) {
       const root = tmp('fankeel-guard-push-profile-');
       const dir = path.join(root, '.fankeel', 'sessions');
       fs.mkdirSync(dir, { recursive: true });
       fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify(Object.assign({
           task: 't', active: true, started: '2026-09-19T09:30:12.345Z',
           updated: new Date().toISOString(), configDir: tmp('fankeel-cfg-'),
       }, LAND)) + '\n');
       fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify(profile));
       return root;
   }

   function decision(root, command) {
       const out = execFileSync(process.execPath, [GUARD], {
           input: JSON.stringify({ session_id: MINE, cwd: root, tool_name: 'Bash', tool_input: { command } }),
           encoding: 'utf8',
           env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
       }).trim();
       return ((out ? JSON.parse(out) : {}).hookSpecificOutput || {}).permissionDecision;
   }

   test('through the hook, the profile decides whether land\'s git push runs after the handover', () => {
       const yes = landRoot({ 'land.integration': 'merge', 'land.push': true });
       assert.notEqual(decision(yes, 'git push'), 'deny');
       assert.notEqual(decision(yes, 'git push'), 'ask');
       assert.equal(decision(yes, 'git push origin main'), 'deny');
       const no = landRoot({ 'land.integration': 'merge', 'land.push': false });
       assert.equal(decision(no, 'git push'), 'deny');
       const unset = landRoot({ 'land.integration': 'merge' });
       assert.equal(decision(unset, 'git push'), 'deny');
   });
   ```

3. Run it and watch it fail:

   ```
   node --test tests/guard-push-profile.test.js
   ```

   The first test fails (`landAllows('push', …)` is `[]`, `lib/guard.js:1025`), and so do the second, the fifth and the hook test.

4. Write the implementation. In `lib/guard.js`, between the two-line `const GIT_MERGE_MAIN = new RegExp(…);` (lines 1021-1022 at `f537ba8e8`) and `function landAllows`, add:

   ```js
   // profile-6, ruled 2026-11-18 (profile over the hook's default): with land.push
   // true, land's own push runs after the handover — only a bare `git push`, which
   // sends this branch to its upstream; a remote, a branch or any flag stays queued.
   const GIT_PUSH_UPSTREAM = /^git(?:\.exe)?(?:\s+-C\s+\S+)?\s+push\s*$/;
   ```

5. In `lib/guard.js`, the first two lines of `function landAllows(kind, data, extra) {` (lines 1024-1025 at `f537ba8e8`):

   ```text
       const values = extra && extra.values;
       if (!values || values['land.integration'] !== 'merge' || !data || data.stage !== 'land') return [];
   ```

   In `lib/guard.js`, they become these four (push does not read `land.integration`; the rest is as before):

   ```js
       const values = extra && extra.values;
       if (!values || !data || data.stage !== 'land') return [];
       if (kind === 'push') return values['land.push'] === true || values['land.push'] === 'true' ? [GIT_PUSH_UPSTREAM] : [];
       if (values['land.integration'] !== 'merge') return [];
   ```

   In `lib/guard.js`, the comment above `const escapeRe` (lines 1007-1017 at `f537ba8e8`) gets one more line after its last one (the `{ values: … }` line), right before `const escapeRe`:

   ```js
   // land.push true answers land's bare `git push` (profile-6), whatever land.integration says.
   ```

6. In `lib/guard.js`, `preanswerHit` (line 1062 at `f537ba8e8`), replace:

   ```text
               : own.allow[s].concat(s === 'merge' ? landAllows('merge', data, extra) : []);
   ```

   with, in `lib/guard.js`:

   ```js
               : own.allow[s].concat(s === 'merge' || s === 'push' ? landAllows(s, data, extra) : []);
   ```

7. In `lib/guard.js`, `stopLayer`, replace the whole `if (hit === 'push') {` block (lines 1102-1106 at `f537ba8e8`) with:

   ```js
       if (hit === 'push') {
           const push = values['land.push'];
           if (push === false || push === 'false') return 'Stopped by the profile: land.push is false, so this project never pushes; do not retry it.';
           if (push === true || push === 'true') {
               return 'Stopped by the handover: land.push is true, so at land only a bare `git push` (this branch to its upstream, '
                   + 'one command at a time) runs after the handover; a named remote, a branch or a flag waits for the user.' + NOT_LIFTED;
           }
           return 'Stopped by the handover: land.push is not set, so no push runs after the handover; '
               + 'with land.push true, land\'s bare `git push` would.' + NOT_LIFTED;
       }
   ```

8. Run it and watch it pass, together with the two files whose push assertions must stay:

   ```
   node --test tests/guard-push-profile.test.js tests/guard-preanswer.test.js tests/guard-split.test.js
   ```

9. Update `docs/90-agent/reference/profile-keys.md`. First print the new line numbers:

   ```
   grep -n "land.push'\] === true\|values\['land.integration'\] !== 'merge'" lib/guard.js
   ```

   The first number is the push line (inside `landAllows`; 1031 when the file was at `f537ba8e8` before this task), the second the integration line (1032). In `docs/90-agent/reference/profile-keys.md`, in the `land.integration` row (line 17), replace the guard line number `987` with the second number, the file name before the colon unchanged, and replace the `land.push` row (line 18) with this line, `1031` replaced by the first number if it differs:

   ```md
   | `land.push` | `lib/guard.js:1031`、`scripts/task.js:1967` | 交棒後 land 放行自己不帶遠端、分支、旗標的 `git push`（`landAllows`）；push 的 deny 文字；land 的推送問題 | 一致：2026-11-18 使用者判 profile 優先，值為 true 時交棒後 land 的 `git push` 放行，false 或沒設仍擋（`tests/guard-push-profile.test.js` 證明） |
   ```

   In `docs/90-agent/reference/profile-keys.md`, replace the `design.skill` row (line 29) with:

   ```md
   | `design.skill` | `skills/fankeel-design/SKILL.md:144` | mockup 要載入的 design skill | 一致：只該由 skill 文字讀，design 站照 `node <plugin>/scripts/task.js profile show` 讀它並載入每一項，沒有 hook 注入它（profile-7，B 組改寫 skill 那句；`tests/design-skill-inject.test.js` 證明） |
   ```

10. In `tests/hook-reads-profile.test.js`, replace line 75:

    ```text
        assert.ok(open >= 1, 'the 2026-11-18 survey found two; a page with none was rewritten without them');
    ```

    with, in `tests/hook-reads-profile.test.js`:

    ```js
        // The 2026-11-18 survey found two, profile-6 (land.push) and profile-7
        // (design.skill), and the 11-18 TODO patrol fixed both. With none left open,
        // those two rows must still be here, say 一致 and name the test that proves
        // it, so a page rewritten without them still fails.
        if (open > 0) return;
        const table = rows();
        for (const [key, proof] of [['land.push', 'guard-push-profile'], ['design.skill', 'design-skill-inject']]) {
            assert.ok(table.has(key), key + ': the fixed row is gone');
            assert.match(table.get(key)[2], new RegExp('^一致.*`tests/' + proof + '\\.test\\.js`'), key + ': the fixed row names its proof');
        }
    ```

11. Run the page's own test:

    ```
    node --test tests/hook-reads-profile.test.js
    ```

    All four tests pass with no row left non-一致.

12. Commit:

    ```
    git add lib/guard.js tests/guard-push-profile.test.js tests/hook-reads-profile.test.js docs/90-agent/reference/profile-keys.md
    git commit -m "feat(guard): land.push true lets land's bare git push run after the handover (profile-6)"
    ```

## Coverage

| promise | task |
|---|---|
| guard-18 要做成：recursiveSearchReason 也處理子殼括號、sudo 前綴、rg --files 與同一行先 cd 的情況 | Task 1 |
| guard-18 完成條件：四種寫法各一條測試斷言被拒，原本放行的 grep -rn foo --include=*.js lib/ 仍放行 | Task 1 |
| guard-18 的洞是否已被 6079c4200 或 f537ba8e8 補上 | 都沒有：6079c4200 是 guard-17 本身，f537ba8e8 只動 writesOnlyUnder；四件都留在 Task 1 |
| profile-6 要做成：land.push 為 true 時，交棒後 land 站自己的 push 放行，只認推目前分支到它的上游 | Task 2 |
| profile-6 完成條件：land.push 為 true、stage 為 land、交棒後，preanswerHit 對 git push 回 null，land.push 為 false 時仍回 push | Task 2（測試寫在索引指定的 `tests/guard-push-profile.test.js`） |
| profile-keys.md 的 land.push 列改成一致 | Task 2 |
| profile-7 完成條件：profile-keys.md 的 design.skill 列判決改成一致（索引 C 列 owns） | Task 2 |
| 放寬 tests/hook-reads-profile.test.js:75 的 open >= 1（索引 C 列 owns） | Task 2 |
| survey 38：你說 profile 允許就以 profile 為準，所以改成 `land.push` 為 true 時交棒後放行 push，並加測試 | Task 2 |
| 關掉 guard-18、profile-6、profile-7 三條 TODO | struck — 在 land 時關，不在本組 |
| design.md §1–§3 與 Approach（Pane、花費頁帳號名） | struck — 屬 H、I 組，不在 C 列的 spec sections |
