---
status: design-intent
last_verified: 2026-11-16
---

# 分支離 main 多遠 — A 組：量距離與兩個鍵 Implementation Plan

**Goal:** 新增 `lib/branchgap.js`（`baseOf`、`gap`、`unpushed`、`line`、`over`）與 profile 的 `branch.limit`、`branch.theme` 兩鍵，讓 B、C、E 組照索引 `## 共用介面` 的形狀取用。
**Architecture:** `lib/branchgap.js` 只經 `lib/blame.js` 的 `git(dir, args)`（失敗回 `null`）問 git，所以每個函式都不會 throw；`over` 只吃已解析好的 `limit` 與 `themes`，不 require `lib/profile.js`。`lib/profile.js` 在 `KEYS` 加兩個自由值鍵，解析函式放在 `parseBlast` 旁並由 `parseValue` 分派；`suggest` 與 `lib/settingsuggest.js` 的未推送筆數改呼叫 `branchgap.unpushed`，`suggest` 的 land 紀錄計數像 `direct` 一樣跳過 `stay`。
**Tech Stack:** Node `>=22.13`（package.json `engines`），只用 `node:` 內建模組；測試 `node --test`；git CLI（測試用 `git init -b`、`git switch`，git ≥ 2.28）。
**Spec:** [2026-11-16-branch-gap-design.md](2026-11-16-branch-gap-design.md)
**Index:** [2026-11-16-branch-gap-index.md](2026-11-16-branch-gap-index.md)（A 組）
**Planned at:** 3b6a5ec12

## Global Constraints

- 本 repo 沒有 `CLAUDE.md`、沒有 `AGENTS.md`；慣例寫在 `CONTRIBUTING.md`（`CONTRIBUTING.md:8`）。
- `lib/*.js` 是純函式、直接測；`lib/` 永不 require `scripts/` 或 `hooks/`（`CONTRIBUTING.md:20`）。
- 測試是 `node --test`；每個 export 都要有 importer，新檔要先 `git add` 才看得到（`tests/source.test.js`，`CONTRIBUTING.md:24`）。新檔 `lib/branchgap.js`、`tests/branchgap.test.js`、`tests/profile-branch.test.js` 在 commit 步驟 `git add`。
- 不加任何 dependency：package.json 沒有 `dependencies`，只有 `engines.node >=22.13`。
- 測試 script：`npm test` = `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`；`test:fast` 另加 `--test-skip-pattern=@slow`。實作者只跑自己的測試檔，不跑全套。
- 暫存目錄一律用 `tests/tmp.js` 的 `tmp(prefix)`（程序結束時刪除）。
- `docs/01-guide/profile.md` 的鍵表由 `node scripts/profile-table.js` 產生、`tests/profile-table.test.js` 釘住：重產，不手改。
- `KEYS` 的鍵只收扁平值（`lib/profile.js:20`），自由值鍵 `values: []`、帶 `free` 一行與單行 `desc`（`tests/profile-remote.test.js:38-39` 對自由值鍵的檢查）；`values` 為空且非 `slider` 的鍵不進 `WIZARD_KEYS`（`tests/profile.test.js:523`）。
- 縮排四個空格、`'use strict';` 開頭、單引號（`lib/profile.js`、`lib/settingsuggest.js` 現有寫法）。
- commit 主旨 `type: 描述`（近期 log：`test:`、`fix:`、`docs:`）。版本號只經 `scripts/version.js` 改，本組不動版本。
- 本組的路徑只限 owns：`lib/branchgap.js`、`lib/profile.js`、`lib/settingsuggest.js`、`docs/01-guide/profile.md`、`tests/branchgap.test.js`、`tests/profile-branch.test.js`、`tests/profile.test.js`、`tests/inject.test.js`、`tests/render.test.js`（後三檔只改 `landClause` 舊字串那三行）。`scripts/task.js` 的 `onBase` 改呼叫 `baseOf` 屬 C 組。

## Risks

- `os.tmpdir()` 若位於某個 git repo 底下，「不是 git repo 回 `null`」那條測試會看到外層 repo — Task 1 — 測試先 `assert` 暫存目錄的 `git rev-parse` 失敗（見測試裡的 `outside` 檢查），失敗時訊息直說是環境問題。
- `origin/HEAD` 指向 `main` 但本地沒有 `refs/heads/main`（只 clone 了 feature 分支）時，`rev-list main...HEAD` 解析不到，`ahead`／`behind`／`days` 會是 0 — Task 1 — 照介面字面用 `<base>...HEAD`，不擅自改成 `origin/<base>`；這個落差留給 C 組的距離行，本組在 return 裡點名。
- 新增兩個 `KEYS` 可能撞到逐鍵檢查的既有測試（`tests/profile.test.js` 的欄位對齊、`tests/station-settings-*.test.js`、`tests/render-dispatch.test.js` 的 builtin 表） — Task 2 — 實作後除了自己的測試檔，也跑 `node --test tests/profile.test.js tests/profile-table.test.js tests/station-settings-steps.test.js tests/render-dispatch.test.js`。
- `lib/profile.js` 被兩個 task 寫 — Task 1 與 Task 2 — 兩者 `Modify:` 重疊，`ledger.js` 會讓 Task 2 等 Task 1 完成；Task 2 動的是 `KEYS`、解析函式、`parseValue`、`suggest` 第 651 行，與 Task 1 的第 10–15 行 require、第 614 行不重疊。

## Task 1: `lib/branchgap.js` 量距離，未推送筆數只留一份

**Files:**
- Modify: `lib/branchgap.js` — 新檔：`baseOf`、`unpushed`、`gap`、`line`、`over`
- Modify: `lib/settingsuggest.js` — 刪掉自己的 `unpushed` 與 `execFileSync` import，改用 `branchgap.unpushed`
- Modify: `lib/profile.js` — 頂端 require `./branchgap.js`；`suggest` 第 614 行改呼叫 `branchgap.unpushed`
- Read: `lib/blame.js` — `git(dir, args)`：`execFileSync('git', …)`，任何失敗回 `null`，成功回原始 stdout（未 trim）
- Read: `tests/tmp.js` — `tmp(prefix)` 暫存目錄
- Test: `tests/branchgap.test.js`

**Interfaces:**
- Consumes: `git(dir: string, args: string[]) → string | null`（`lib/blame.js`）
- Produces（形狀照索引 `## 共用介面`）：
  - `baseOf(dir: string) → string | null`
  - `unpushed(dir: string) → number | null`
  - `gap(dir: string, now = Date.now()) → { branch: string | null, base: string | null, ahead: number, behind: number, days: number, unpushed: number | null, remotes: string[] } | null`
  - `line(g) → string`
  - `over(g, limit: { days: number, commits: number } | null, themes: Array<{ branch: string, due: string }> | null, now = Date.now()) → string | null`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. 建 `tests/branchgap.test.js`：

   In `tests/branchgap.test.js`, the whole file:

   ```js
   'use strict';
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { execFileSync } = require('node:child_process');
   const tmp = require('./tmp.js');
   const { baseOf, gap, unpushed, line, over } = require('../lib/branchgap.js');
   const profile = require('../lib/profile.js');

   const DAY = 24 * 3600e3;
   const NOW = Date.UTC(2026, 10, 16, 12, 0, 0);

   function repo(branch = 'main') {
       const dir = tmp('fankeel-branchgap-');
       const g = (...a) => execFileSync('git', a, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
       g('init', '-q', '-b', branch);
       g('config', 'user.name', 't');
       g('config', 'user.email', 't@t');
       g('config', 'commit.gpgsign', 'false');
       const commit = (name, at) => {
           fs.writeFileSync(path.join(dir, name), name);
           g('add', name);
           const when = Math.floor(at / 1000) + ' +0000';
           execFileSync('git', ['commit', '-q', '--no-verify', '-m', name], {
               cwd: dir, stdio: 'ignore', env: { ...process.env, GIT_AUTHOR_DATE: when, GIT_COMMITTER_DATE: when },
           });
       };
       return { dir, g, commit };
   }

   // The design's fixture: main 2 commits, feat/x 3 off it, main 1 more, back on feat/x.
   function forked() {
       const r = repo();
       r.commit('m1', NOW - 20 * DAY);
       r.commit('m2', NOW - 10 * DAY);
       r.g('switch', '-q', '-c', 'feat/x');
       r.commit('f1', NOW - 8 * DAY - 3600e3);
       r.commit('f2', NOW - 5 * DAY);
       r.commit('f3', NOW - 1 * DAY);
       r.g('switch', '-q', 'main');
       r.commit('m3', NOW - 2 * DAY);
       r.g('switch', '-q', 'feat/x');
       return r;
   }

   test('gap on feat/x off main: ahead 3, behind 1, days from the oldest commit main lacks', () => {
       const r = forked();
       assert.deepEqual(gap(r.dir, NOW), { branch: 'feat/x', base: 'main', ahead: 3, behind: 1, days: 8, unpushed: 6, remotes: [] });
   });

   test('with no remote every commit is unpushed; with one, only what no remote holds', () => {
       const r = forked();
       assert.equal(unpushed(r.dir), 6);
       const bare = tmp('fankeel-branchgap-bare-');
       execFileSync('git', ['init', '-q', '--bare', bare], { stdio: 'ignore' });
       r.g('remote', 'add', 'origin', bare);
       r.g('push', '-q', 'origin', 'main');
       assert.equal(unpushed(r.dir), 3);
       const g = gap(r.dir, NOW);
       assert.deepEqual(g.remotes, ['origin']);
       assert.equal(g.unpushed, 3);
   });

   test('on the base branch ahead, behind and days are 0 and line drops the arrow', () => {
       const r = forked();
       r.g('switch', '-q', 'main');
       const g = gap(r.dir, NOW);
       assert.deepEqual([g.branch, g.base, g.ahead, g.behind, g.days], ['main', 'main', 0, 0, 0]);
       assert.equal(line(g), 'branch: main  沒推 6');
   });

   test('line prints the distance with two literal spaces, ? for what is unknown', () => {
       assert.equal(line(gap(forked().dir, NOW)), 'branch: feat/x → main  領先 3、落後 1、離開 8 天、沒推 6');
       assert.equal(line({ branch: 'x', base: null, ahead: 0, behind: 0, days: 0, unpushed: 2, remotes: [] }), 'branch: x → ?  領先 0、落後 0、離開 0 天、沒推 2');
       assert.equal(line({ branch: null, base: null, ahead: 0, behind: 0, days: 0, unpushed: null, remotes: [] }), 'branch: (detached)  沒推 ?');
       assert.equal(line(null), '');
   });

   test('a detached HEAD has branch null and is measured against the base', () => {
       const r = forked();
       r.g('switch', '-q', '--detach', 'main');
       const g = gap(r.dir, NOW);
       assert.equal(g.branch, null);
       assert.equal(g.base, 'main');
       assert.equal(line(g), 'branch: (detached) → main  領先 0、落後 0、離開 0 天、沒推 6');
   });

   test('baseOf reads origin/HEAD first, then main, then master, else null', () => {
       const r = forked();
       assert.equal(baseOf(r.dir), 'main');
       r.g('symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/trunk');
       assert.equal(baseOf(r.dir), 'trunk');
       const m = repo('master');
       m.commit('a', NOW);
       assert.equal(baseOf(m.dir), 'master');
       const d = repo('dev');
       d.commit('a', NOW);
       assert.equal(baseOf(d.dir), null);
       const g = gap(d.dir, NOW);
       assert.deepEqual([g.branch, g.base, g.ahead, g.behind, g.days], ['dev', null, 0, 0, 0]);
   });

   test('a directory that is not a repository gives null and never throws', () => {
       const d = tmp('fankeel-branchgap-none-');
       let outside = true;
       try { execFileSync('git', ['rev-parse', '--git-dir'], { cwd: d, stdio: 'ignore' }); outside = false; } catch (_) { /* not a repo: what this test needs */ }
       assert.ok(outside, 'os.tmpdir() sits inside a git repository; this test cannot run here');
       assert.equal(baseOf(d), null);
       assert.equal(gap(d, NOW), null);
       assert.equal(unpushed(d), null);
       assert.equal(gap(path.join(d, 'gone'), NOW), null);
       assert.equal(baseOf(path.join(d, 'gone')), null);
   });

   test('over: branch.limit by days first, then commits; null under it, on the base and detached', () => {
       const limit = { days: 3, commits: 100 };
       const g = { branch: 'feat/x', base: 'main', ahead: 3, behind: 1, days: 8, unpushed: 6, remotes: [] };
       assert.equal(over(g, limit, [], NOW), '離開 8 天，已達 branch.limit 的 3 天');
       assert.equal(over({ ...g, days: 1, ahead: 150 }, limit, null, NOW), '領先 150 筆，已達 branch.limit 的 100 筆');
       assert.equal(over({ ...g, days: 1, ahead: 99 }, limit, [], NOW), null);
       assert.equal(over({ ...g, branch: 'main' }, limit, [], NOW), null);
       assert.equal(over({ ...g, branch: null }, limit, [], NOW), null);
       assert.equal(over(null, limit, [], NOW), null);
   });

   test('over: a declared theme line is judged by its due day, never by branch.limit', () => {
       const g = { branch: 'feat/x', base: 'main', ahead: 500, behind: 1, days: 40, unpushed: 6, remotes: [] };
       const themes = [{ branch: 'feat/x', due: '2026-11-30' }];
       const lastSecond = new Date(2026, 10, 30, 23, 59, 59).getTime();
       assert.equal(over(g, { days: 3, commits: 100 }, themes, lastSecond), null);
       assert.equal(over(g, { days: 3, commits: 100 }, themes, lastSecond + 1000), '主題線 feat/x 預計 2026-11-30 回 main，已過期');
       assert.equal(over({ ...g, branch: 'feat/y' }, { days: 3, commits: 100 }, themes, lastSecond), '離開 40 天，已達 branch.limit 的 3 天');
   });

   test('settingsuggest and profile.suggest count unpushed through branchgap, not a git log of their own', () => {
       for (const f of ['lib/settingsuggest.js', 'lib/profile.js']) {
           const src = fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
           assert.doesNotMatch(src, /'--not', '--remotes'/, f);
           assert.match(src, /require\('\.\/branchgap\.js'\)/, f);
       }
       const r = forked();
       const bare = tmp('fankeel-branchgap-bare-');
       execFileSync('git', ['init', '-q', '--bare', bare], { stdio: 'ignore' });
       r.g('remote', 'add', 'origin', bare);
       r.g('push', '-q', 'origin', 'main');
       assert.ok(profile.suggest(r.dir).evidence.includes('remotes: origin; 3 commits on no remote'));
   });
   ```

2. Run it and watch it fail:

   ```
   node --test tests/branchgap.test.js
   ```

   Expected: `Cannot find module '../lib/branchgap.js'`.

3. Write the minimal implementation. 新檔 `lib/branchgap.js`：

   In `lib/branchgap.js`, the whole file:

   ```js
   'use strict';

   // How far a checkout's branch is from its base, and whether that is too far
   // (docs/90-agent/plans/2026-11-16-branch-gap-design.md §1). Every git call
   // goes through lib/blame.js's `git`, which answers null on any failure — not
   // a repository, a directory that is gone, git not on PATH — so nothing here
   // throws. land, start and the station read the one measurement taken here.

   const { git } = require('./blame.js');

   const DAY_MS = 24 * 3600e3;

   function out(dir, args) {
       const s = git(dir, args);
       return s === null ? null : s.trim();
   }

   // `show-ref --verify --quiet` prints nothing and exits 0 when the ref exists.
   function hasRef(dir, ref) {
       return out(dir, ['show-ref', '--verify', '--quiet', ref]) !== null;
   }

   // The branch work comes back to: the one origin/HEAD names, else main, else
   // master. Lifted from scripts/task.js `onBase`, which group C points here.
   function baseOf(dir) {
       const remote = out(dir, ['symbolic-ref', '--quiet', '--short', 'refs/remotes/origin/HEAD']);
       if (remote) return remote.startsWith('origin/') ? remote.slice('origin/'.length) : remote;
       if (hasRef(dir, 'refs/heads/main')) return 'main';
       if (hasRef(dir, 'refs/heads/master')) return 'master';
       return null;
   }

   // Commits on a local branch that no remote-tracking ref holds; with no
   // remote at all that is every commit. The one count lib/profile.js `suggest`
   // and lib/settingsuggest.js both read.
   function unpushed(dir) {
       const s = git(dir, ['log', '--oneline', '--branches', '--not', '--remotes']);
       return s === null ? null : s.split('\n').filter(Boolean).length;
   }

   function gap(dir, now = Date.now()) {
       if (out(dir, ['rev-parse', '--is-inside-work-tree']) !== 'true') return null;
       const branch = out(dir, ['symbolic-ref', '--quiet', '--short', 'HEAD']) || null;
       const base = baseOf(dir);
       let ahead = 0;
       let behind = 0;
       let days = 0;
       if (base !== null && branch !== base) {
           const m = /^(\d+)\s+(\d+)$/.exec(out(dir, ['rev-list', '--left-right', '--count', base + '...HEAD']) || '');
           if (m) {
               behind = Number(m[1]);
               ahead = Number(m[2]);
           }
           if (ahead > 0) {
               const times = (out(dir, ['log', '--format=%ct', base + '..HEAD']) || '').split('\n').filter(Boolean).map(Number);
               const oldest = times.length ? Math.min(...times) : NaN;
               // A committer clock ahead of this one would read as negative days.
               if (Number.isFinite(oldest)) days = Math.max(0, Math.floor((now - oldest * 1000) / DAY_MS));
           }
       }
       const remotes = (out(dir, ['remote']) || '').split('\n').map((s) => s.trim()).filter(Boolean);
       return { branch, base, ahead, behind, days, unpushed: unpushed(dir), remotes };
   }

   // One line, the two spaces literal: land's output, start's output, the survey report.
   function line(g) {
       if (!g) return '';
       const branch = g.branch === null ? '(detached)' : g.branch;
       const pushed = g.unpushed === null ? '?' : String(g.unpushed);
       if (g.branch === g.base) return 'branch: ' + branch + '  沒推 ' + pushed;
       const base = g.base === null ? '?' : g.base;
       return 'branch: ' + branch + ' → ' + base + '  領先 ' + g.ahead + '、落後 ' + g.behind + '、離開 ' + g.days + ' 天、沒推 ' + pushed;
   }

   // Why this branch has been away too long, or null. `limit` is
   // profile.parseBranchLimit's answer, `themes` profile.parseBranchTheme's
   // (null read as none). A declared theme line answers only to its due day,
   // which ends at 23:59:59 local time; every other branch to branch.limit,
   // days before commits.
   function over(g, limit, themes, now = Date.now()) {
       if (!g || g.branch === null || g.branch === g.base) return null;
       const theme = (themes || []).find((t) => t.branch === g.branch);
       if (theme) {
           const [y, m, d] = theme.due.split('-').map(Number);
           const end = new Date(y, m - 1, d, 23, 59, 59).getTime();
           const base = g.base === null ? '?' : g.base;
           return now > end ? '主題線 ' + g.branch + ' 預計 ' + theme.due + ' 回 ' + base + '，已過期' : null;
       }
       if (!limit) return null;
       if (g.days >= limit.days) return '離開 ' + g.days + ' 天，已達 branch.limit 的 ' + limit.days + ' 天';
       if (g.ahead >= limit.commits) return '領先 ' + g.ahead + ' 筆，已達 branch.limit 的 ' + limit.commits + ' 筆';
       return null;
   }

   module.exports = { baseOf, gap, unpushed, line, over };
   ```

4. Point `lib/settingsuggest.js` at it. Delete line 9 (`const { execFileSync } = require('node:child_process');` — `unpushed` was its only caller) and the whole comment-plus-function at lines 79-88 (`// profile.suggest's evidence gives this count …` through the closing `}` of `function unpushed(dir)`). The call at line 109, `unpushed(projectDir)`, stays as written.

   In `lib/settingsuggest.js`, after `const { FULL_ROUTE } = require('./stages.js');` (line 13), add:

   ```js
   // profile.suggest's evidence gives the unpushed count only when a remote
   // exists; with none every commit is unpushed, and the page still quotes it.
   const { unpushed } = require('./branchgap.js');
   ```

5. Point `lib/profile.js` `suggest` at it.

   In `lib/profile.js`, after `const preanswerRules = require('./preanswer-rules.js');` (line 14), add:

   ```js
   const branchgap = require('./branchgap.js');
   ```

   In `lib/profile.js`, in `suggest`, replace line 614 (`const unpushed = (git(projectRoot, ['log', '--oneline', '--branches', '--not', '--remotes']) || '')…length;`) with:

   ```js
       const unpushed = branchgap.unpushed(projectRoot) || 0;
   ```

   `|| 0` keeps the old reading of a failed git call as 0; lines 615-617 read `unpushed` unchanged.

6. Run it and watch it pass:

   ```
   node --test tests/branchgap.test.js tests/settings-suggest.test.js
   ```

   Expected: all pass; `settings-suggest.test.js:102` still sees `recs.push.v.unpushed === 5`.

7. Commit:

   ```
   git add lib/branchgap.js tests/branchgap.test.js lib/settingsuggest.js lib/profile.js
   git commit -m "feat: lib/branchgap.js measures a branch's distance from its base"
   ```

## Task 2: `branch.limit`、`branch.theme` 兩鍵，suggest 跳過 `stay`，`landClause` 離基底要問

**Files:**
- Modify: `lib/profile.js` — `KEYS` 加兩鍵；`parseBranchLimit`、`parseBranchTheme` 放在 `parseBlast` 旁；`parseValue` 分派；`suggest` 第 651 行跳過 `stay`；`landClause`（第 759 行）有答案的那句尾加 `, except off the base branch with no worktree: ask`；`module.exports` 加兩個解析函式
- Modify: `docs/01-guide/profile.md` — 以 `node scripts/profile-table.js` 重產鍵表，不手改
- Read: `scripts/profile-table.js` — `apply(text, table)`，在 `<!-- PROFILE_TABLE:START -->`／`END` 之間寫入 `profileTableMarkdown()`
- Read: `tests/profile-table.test.js` — 釘住頁面等於重產結果
- Read: `tests/tmp.js` — `tmp(prefix)` 暫存目錄
- Test: `tests/profile-branch.test.js`
- Test: `tests/profile.test.js:83-84` — `landClause` 回傳值的舊字串
- Test: `tests/inject.test.js:522` — 注入的 `Integration — …` 舊字串
- Test: `tests/render.test.js:710` — 同上

**Interfaces:**
- Consumes: none（與 Task 1 只共用 `lib/profile.js` 這個檔，不呼叫它的產出）
- Produces（形狀照索引 `## 共用介面`）：
  - `parseBranchLimit(s: string) → { days: number, commits: number } | null`（`lib/profile.js` 匯出）
  - `parseBranchTheme(s: string | null) → Array<{ branch: string, due: string }> | null`（`lib/profile.js` 匯出）
  - `KEYS['branch.limit'] = { values: [], builtin: '3d,100', free: '`<天>d,<筆>`，例如 `3d,100`，先到先算', desc }`
  - `KEYS['branch.theme'] = { values: [], builtin: null, free: '逗號分隔的 `<分支>@<YYYY-MM-DD>`，例如 `feat/role-workbench@2026-11-30`', desc }`
  - 讀法 `profile.read(projectRoot, configDir).values['branch.limit']`／`['branch.theme']`：存的是正規化後的字串，讀者再交給上面兩個解析函式
  - `stay`：`d.land.integration === 'stay'` 的紀錄不進 `suggest` 的 land 計數
  - `landClause(values) → string`：有 land 答案時回 `profile: land <parts> — do that, say so, skip the menu, except off the base branch with no worktree: ask`；沒有答案時仍是 `no land answer in the profile: open the menu`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. 建 `tests/profile-branch.test.js`：

   In `tests/profile-branch.test.js`, the whole file:

   ```js
   'use strict';
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { execFileSync } = require('node:child_process');
   const profile = require('../lib/profile.js');
   const tmp = require('./tmp.js');

   test('parseBranchLimit takes <days>d,<commits>, both at least 1, nothing else', () => {
       assert.deepEqual(profile.parseBranchLimit('3d,100'), { days: 3, commits: 100 });
       assert.deepEqual(profile.parseBranchLimit('14d,1'), { days: 14, commits: 1 });
       for (const bad of ['0d,100', '3d,0', '3d', '3,100', '3d,100 ', ' 3d,100', 'd,1', '3d;100', '3D,100', '', null]) {
           assert.equal(profile.parseBranchLimit(bad), null, String(bad));
       }
   });

   test('parseBranchTheme reads <branch>@<YYYY-MM-DD> pairs, real dates only', () => {
       assert.deepEqual(profile.parseBranchTheme(null), []);
       assert.deepEqual(profile.parseBranchTheme(''), []);
       assert.deepEqual(profile.parseBranchTheme('feat/role-workbench@2026-11-30'), [{ branch: 'feat/role-workbench', due: '2026-11-30' }]);
       assert.deepEqual(profile.parseBranchTheme('a@2026-01-31,b/c@2028-02-29'), [
           { branch: 'a', due: '2026-01-31' },
           { branch: 'b/c', due: '2028-02-29' },
       ]);
       for (const bad of ['feat x@2026-11-30', 'a@b@2026-11-30', 'a@2026-02-30', 'a@2027-02-29', 'a@2026-13-01', 'a@26-11-30', 'a', '@2026-11-30', 'a@2026-11-30,', 'a@2026-11-30,b']) {
           assert.equal(profile.parseBranchTheme(bad), null, bad);
       }
   });

   test('profile set refuses what the parsers refuse and stores the normalized string', () => {
       assert.deepEqual(profile.parseValue('branch.limit', ' 007d,100 '), { value: '7d,100' });
       assert.equal(typeof profile.parseValue('branch.limit', '0d,1').error, 'string');
       assert.deepEqual(profile.parseValue('branch.theme', 'feat/x@2026-11-30, feat/y@2026-12-01'), { value: 'feat/x@2026-11-30,feat/y@2026-12-01' });
       assert.equal(typeof profile.parseValue('branch.theme', 'feat/x@2026-02-30').error, 'string');
       const d = tmp('fankeel-profile-branch-');
       assert.equal(profile.write(profile.projectFile(d), 'branch.limit', 'soon').ok, false);
       assert.equal(profile.write(profile.projectFile(d), 'branch.theme', 'x@someday').ok, false);
       assert.equal(profile.write(profile.projectFile(d), 'branch.limit', '5d,50').ok, true);
       assert.equal(profile.write(profile.projectFile(d), 'branch.theme', 'feat/x@2026-11-30').ok, true);
       const got = profile.read(d, null);
       assert.deepEqual(profile.parseBranchLimit(got.values['branch.limit']), { days: 5, commits: 50 });
       assert.deepEqual(profile.parseBranchTheme(got.values['branch.theme']), [{ branch: 'feat/x', due: '2026-11-30' }]);
   });

   test('branch.limit defaults to 3d,100 and branch.theme to unset; both are free text, off the wizard', () => {
       const got = profile.read(tmp('fankeel-profile-branch-'), null);
       assert.equal(got.values['branch.limit'], '3d,100');
       assert.equal(got.sources['branch.limit'], 'builtin');
       assert.equal(got.values['branch.theme'] ?? null, null);
       for (const k of ['branch.limit', 'branch.theme']) {
           const spec = profile.KEYS[k];
           assert.deepEqual(spec.values, [], k);
           assert.ok(spec.free && spec.desc && !spec.desc.includes('\n'), k);
           assert.equal(Object.keys(profile.WIZARD_KEYS).includes(k), false, k);
       }
       assert.equal(profile.KEYS['branch.limit'].free, '`<天>d,<筆>`，例如 `3d,100`，先到先算');
       assert.equal(profile.KEYS['branch.theme'].free, '逗號分隔的 `<分支>@<YYYY-MM-DD>`，例如 `feat/role-workbench@2026-11-30`');
   });

   // docs/90-agent/plans/2026-11-16-branch-gap-design.md §3: `stay` — left on the
   // branch — is what happened, like `direct`, not an answer land.integration holds.
   test('suggest leaves stay land records out of land.integration, like direct', () => {
       const d = tmp('fankeel-profile-branch-');
       const g = (...a) => execFileSync('git', a, { cwd: d, stdio: 'ignore' });
       g('init', '-q', '-b', 'main');
       g('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '--allow-empty', '-m', 'init');
       const sessions = path.join(d, '.fankeel', 'sessions');
       fs.mkdirSync(sessions, { recursive: true });
       const write = (n, integration) => fs.writeFileSync(path.join(sessions, '11111111-0000-4000-8000-00000000000' + n + '.json'), JSON.stringify({
           task: 't', active: false, started: new Date().toISOString(), updated: new Date().toISOString(),
           land: { integration, at: new Date().toISOString() },
       }));
       for (const n of [1, 2, 3]) write(n, 'stay');
       const three = profile.suggest(d, d);
       assert.equal(three.values['land.integration'], undefined);
       assert.equal(three.evidence.some((e) => e.startsWith('land records:')), false);
       for (const n of [4, 5, 6]) write(n, 'keep');
       const six = profile.suggest(d, d);
       assert.equal(six.values['land.integration'], 'keep');
       assert.ok(six.evidence.includes('land records: 3 keep'), six.evidence.join(' | '));
   });

   // docs/90-agent/plans/2026-11-16-branch-gap-design.md §3 第六點: off the base
   // branch with no worktree the profile's land answer does not stand — land asks.
   test('landClause with a land answer still asks off the base branch with no worktree', () => {
       assert.equal(profile.landClause({ 'land.integration': 'merge', 'land.push': false }),
           'profile: land merge, no push — do that, say so, skip the menu, except off the base branch with no worktree: ask');
       assert.equal(profile.landClause({ 'land.push': true }),
           'profile: land push — do that, say so, skip the menu, except off the base branch with no worktree: ask');
       assert.equal(profile.landClause({}), 'no land answer in the profile: open the menu');
       assert.equal(profile.landClause(null), 'no land answer in the profile: open the menu');
   });
   ```

2. Run it and watch it fail:

   ```
   node --test tests/profile-branch.test.js
   ```

   Expected: `profile.parseBranchLimit is not a function`, the stay test failing on `land.integration === 'stay'`, and the landClause test failing on the missing `, except off the base branch with no worktree: ask`.

3. Write the minimal implementation, five edits in `lib/profile.js`.

   In `lib/profile.js`, in `KEYS`, after the `'land.archivePlan'` row (line 23), add:

   ```js
       // docs/90-agent/plans/2026-11-16-branch-gap-design.md §2: how long a branch
       // may stay off its base, and the theme lines declared on purpose with the
       // day each comes back. Free text like `phone.hold`, so `values` is empty;
       // `parseBranchLimit` and `parseBranchTheme` are the checks, and every
       // reader (lib/branchgap.js `over`) parses the stored string with them.
       'branch.limit': { values: [], builtin: '3d,100', free: '`<天>d,<筆>`，例如 `3d,100`，先到先算', desc: '不在基底分支上的工作線，離開幾天或領先幾筆就算太久：land 時超過且有沒推的 commit 就問要不要推所有遠端；branch.theme 宣告過的主題線改看到期日' },
       'branch.theme': { values: [], builtin: null, free: '逗號分隔的 `<分支>@<YYYY-MM-DD>`，例如 `feat/role-workbench@2026-11-30`', desc: '刻意開的主題線，與預計回基底分支的日子：起跑在這些分支上不問切回，land 只在過了到期日才問推送' },
   ```

   Next, the two parsers. They sit beside the other free-value checks so
   `parseValue` below can call them, and they are exported for group C.
   In `lib/profile.js`, after `function parseBlast(raw) { … }` (ends line 284), add:

   ```js

   // `branch.limit`: `<days>d,<commits>`, both whole numbers of at least 1 —
   // whichever lib/branchgap.js `over` reaches first. Exactly that shape: no
   // spaces, no other unit; `parseValue` trims before it asks.
   function parseBranchLimit(s) {
       const m = /^(\d+)d,(\d+)$/.exec(String(s === null || s === undefined ? '' : s));
       if (!m) return null;
       const days = Number(m[1]);
       const commits = Number(m[2]);
       return days >= 1 && commits >= 1 ? { days, commits } : null;
   }

   // `branch.theme`: comma-separated `<branch>@<YYYY-MM-DD>`; unset or empty is
   // none. A branch holds no whitespace and no `@`; the date has to be one the
   // calendar has (no 02-30). Any one bad item refuses the whole value.
   function parseBranchTheme(s) {
       if (s === null || s === undefined || s === '') return [];
       const out = [];
       for (const item of String(s).split(',')) {
           const m = /^([^\s@]+)@(\d{4})-(\d{2})-(\d{2})$/.exec(item.trim());
           if (!m) return null;
           const [y, mo, d] = [Number(m[2]), Number(m[3]), Number(m[4])];
           const day = new Date(Date.UTC(y, mo - 1, d));
           if (day.getUTCFullYear() !== y || day.getUTCMonth() !== mo - 1 || day.getUTCDate() !== d) return null;
           out.push({ branch: m[1], due: m[2] + '-' + m[3] + '-' + m[4] });
       }
       return out;
   }
   ```

   In `lib/profile.js`, in `parseValue`, after `if (key === 'verify.blast') return parseBlast(raw);` (line 525), add:

   ```js
       if (key === 'branch.limit') {
           const p = parseBranchLimit(String(raw === null || raw === undefined ? '' : raw).trim());
           return p ? { value: p.days + 'd,' + p.commits } : { error: 'branch.limit is <days>d,<commits>, both whole numbers of at least 1, such as 3d,100' };
       }
       if (key === 'branch.theme') {
           const p = parseBranchTheme(String(raw === null || raw === undefined ? '' : raw).trim());
           return p ? { value: p.map((t) => t.branch + '@' + t.due).join(',') } : { error: 'branch.theme is comma-separated <branch>@<YYYY-MM-DD>, such as feat/role-workbench@2026-11-30' };
       }
   ```

   In `lib/profile.js`, in `suggest`, replace the two comment lines and the loop at lines 648-651 (`// \`direct\` — commits made on the base branch itself — …` through `for (const l of lands) if (l.integration !== 'direct') …`) with:

   ```js
               // `direct` — commits made on the base branch itself — and `stay` —
               // left on a branch that is not the base (task.js land stay) — are
               // what happened, not answers `land.integration` can hold, so neither
               // is counted.
               const counts = {};
               for (const l of lands) if (l.integration !== 'direct' && l.integration !== 'stay') counts[l.integration] = (counts[l.integration] || 0) + 1;
   ```

   In `lib/profile.js`, in `landClause`, replace its last line (line 765, `return 'profile: land ' + parts.join(', ') + ' — do that, say so, skip the menu';`) with:

   ```js
       // docs/90-agent/plans/2026-11-16-branch-gap-design.md §3: off the base
       // branch with no worktree the answer is not enough; the land skill asks.
       return 'profile: land ' + parts.join(', ') + ' — do that, say so, skip the menu, except off the base branch with no worktree: ask';
   ```

   The no-answer return above it (`'no land answer in the profile: open the menu'`) stays as written.

   In `lib/profile.js`, in `module.exports` (line 821), add `parseBranchLimit, parseBranchTheme` after `parseValue`:

   ```js
   module.exports = { KEYS, WIZARD_KEYS, PRESETS, projectFile, machineFile, configDirOf, read, profileFor, write, unset, applyPreset, suggest, wantsWorktree, dispatchFor, dispatchClause, shellWord, landClause, mockupClause, summary, parseValue, parseBranchLimit, parseBranchTheme, inflightOf, display, showLines, profileTable, profileTableMarkdown, accountLabels };
   ```

   Line numbers are as of 3b6a5ec12 before Task 1; Task 1 adds one line after line 14, so each shifts by one — find each spot by the quoted text.

4. Regenerate the guide's key table — never hand-edit it:

   ```
   node scripts/profile-table.js
   ```

   Expected: `docs/01-guide/profile.md written.`, and two new rows after `land.archivePlan`: `branch.limit` (`…先到先算；內建 \`3d,100\`` / `不設，維持內建`) and `branch.theme` (its `free` line / `不設`).

5. Point the three tests that pin the old `landClause` string at the new one. The injected land rule wraps the clause as `Integration — <clause>.`, so the period follows the whole clause.

   In `tests/profile.test.js`, replace line 84 (`        'profile: land merge, no push — do that, say so, skip the menu');`) with:

   ```js
           'profile: land merge, no push — do that, say so, skip the menu, except off the base branch with no worktree: ask');
   ```

   In `tests/inject.test.js`, replace line 522 (`  assert.match(ctx, /Integration — profile: land merge, no push — do that, say so, skip the menu\./);`) with:

   ```js
     assert.match(ctx, /Integration — profile: land merge, no push — do that, say so, skip the menu, except off the base branch with no worktree: ask\./);
   ```

   In `tests/render.test.js`, replace line 710 (`  assert.match(out, /Integration — profile: land merge, no push — do that, say so, skip the menu\./);`) with:

   ```js
     assert.match(out, /Integration — profile: land merge, no push — do that, say so, skip the menu, except off the base branch with no worktree: ask\./);
   ```

   These two files indent with two spaces, `tests/profile.test.js` with four; keep each file's own.

6. Run it and watch it pass:

   ```
   node --test tests/profile-branch.test.js tests/profile-table.test.js tests/profile.test.js tests/station-settings-steps.test.js tests/render-dispatch.test.js
   ```

   Expected: all pass. Also run `node --test tests/inject.test.js tests/render.test.js`: expected all pass, including `inject.test.js:522` and `render.test.js:710` on the new string. Any failure in `tests/profile.test.js` other than line 84, or in the last two of the first command, names a per-key check the two new rows broke: fix it inside `lib/profile.js` (the two rows' fields), not in those tests.

7. Commit:

   ```
   git add lib/profile.js docs/01-guide/profile.md tests/profile-branch.test.js tests/profile.test.js tests/inject.test.js tests/render.test.js
   git commit -m "feat: branch.limit and branch.theme profile keys; suggest skips stay; landClause asks off the base"
   ```

## Coverage

| promise | task |
|---|---|
| `gap(dir)` 回 `{ branch, base, ahead, behind, days, unpushed, remotes }`；不是 git repo 回 `null`，從不 throw。 | Task 1 |
| `base` 的認法從 `scripts/task.js:1771` 的 `onBase` 抽出成 `baseOf(dir)`：`origin/HEAD` 指的那條，沒有就 `main`，再沒有 `master`；`onBase` 改呼叫它，行為不變。 | Task 1（`baseOf`）；`onBase` 改呼叫那半句屬 C 組（`scripts/task.js`） |
| `ahead`／`behind` 用 `git rev-list --left-right --count <base>...HEAD`；`days` 是 `<base>..HEAD` 最舊那筆 commit 的 committer 日期到今天的整天數，`ahead` 為 0 時是 0。 | Task 1 |
| `unpushed` 用 `git log --oneline --branches --not --remotes` 的筆數，與 `lib/settingsuggest.js:81` 同一個算法，那裡改呼叫這裡，不留兩份。 | Task 1 |
| `line(g)` 印一行：`branch: feat/x → main  領先 667、落後 13、離開 8 天、沒推 1395`；在基底上時印 `branch: main  沒推 N`。 | Task 1 |
| `over(g, limit, theme)` 回超過的理由字串或 `null`：主題線宣告過的分支看到期日，其餘看 `branch.limit`。 | Task 1 |
| `branch.limit`：自由值 `<天>d,<筆>`，內建 `3d,100`，先到先算；解析函式照 `phone.hold` 那種 `free` 寫法放在 `KEYS` 旁。 | Task 2 |
| `branch.theme`：自由值，逗號分隔的 `<分支>@<YYYY-MM-DD>`，例如 `feat/role-workbench@2026-11-30`；宣告的是「刻意開的主題線，預計這天回 main」。 | Task 2 |
| `docs/01-guide/profile.md` 的鍵表加這兩列。 | Task 2 |
| `LAND_VERBS`（`scripts/task.js:73`）加 `stay`，記成 `{ integration: 'stay', branch }`；`lib/profile.js:651` 的 suggest 計數像 `direct` 一樣排除它。 | Task 2（suggest 排除 `stay`）；`LAND_VERBS` 與寫入屬 C 組 |
| land skill 第 6 步：專案根不在基底分支又沒有 worktree 時，**`land.integration` 的預設不算數**，一律用 AskUserQuestion 問「併回 main／留在分支」；選併回才跑上面兩步。 | Task 2（§3 第六點在 `landClause` 的那半句：有答案時加 `, except off the base branch with no worktree: ask`）；skill 段落屬 E 組 |
| `tests/branchgap.test.js`：暫存 repo，main 上 2 筆、分出 `feat/x` 3 筆、main 再 1 筆 → `ahead 3、behind 1`；無遠端時 `unpushed` 等於全部筆數；`over` 在 `3d,100` 與主題線到期日各一例。 | Task 1 |
