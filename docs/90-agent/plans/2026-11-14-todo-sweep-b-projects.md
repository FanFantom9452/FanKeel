---
status: design-intent
last_verified: 2026-11-14
---

# 專案清單與工作區模式 Implementation Plan

**Goal:** 登記簿旁可放一份 `.fankeel/projects.json` 專案清單，讓 `--project` 用名字解析到清單上的路徑（含登記簿資料夾以外的專案），weekly 與 station 有清單就讀清單；並把「工作區登記簿」寫成 guide 裡的一種選用起點，`task.js start` 遇到兩本登記簿時提醒。
**Architecture:** 新檔 `lib/projects.js` 讀清單與做名字比對，`lib/docs.js` 的 `projectRootsFor` 在既有的 outside／not found 判斷之前先問清單，所以所有經它解析 project 的呼叫點（task.js、render.js、detail.js、context.js、judge.js…）一次全拿到；沒有清單檔時 `readProjects` 回 `null`，函式其餘部分一字不改。`task.js start` 只在清單存在時拒絕清單和磁碟都沒有的名字（無清單時照舊警告退回，預設不變），並在專案自己有 `.fankeel/sessions` 而目前登記簿是它上層時多印一行；weekly 的 `scan` 與 station 的 `gather` 各自在清單存在時改用清單的路徑。
**Tech Stack:** Node `>=22.13`（`package.json` engines），`node --test`，只用 `node:fs`／`node:path`，不加依賴。
**Spec:** [2026-11-14-todo-sweep-index.md](2026-11-14-todo-sweep-index.md)
**Planned at:** ce8a70565

## Global Constraints

- 這個 repo 沒有 `CLAUDE.md`；`CONTRIBUTING.md` 代替它（`.fankeel/map.md:90`、`CONTRIBUTING.md:8`）。
- `lib/*.js`：「Pure functions, tested directly. Nothing in `lib/` reaches into `scripts/` or `hooks/` — only the other direction.」（`CONTRIBUTING.md:20`）。`lib/projects.js` 不得 require `lib/docs.js`（`lib/docs.js` 會 require 它，反過來就成環）。
- `scripts/*.js`：「Thin wrappers over `lib/`.」（`CONTRIBUTING.md:21`）。本組不加任何 CLI 旗標，`scripts/weekly.js` 的 `STRING_FLAGS` 不動。
- Tests：「`node --test`. Every exported name needs an importer, and a new file has to be staged (`git add`) before `tests/source.test.js` can see it.」（`CONTRIBUTING.md:24`）。`lib/projects.js` 只匯出有人 import 的名字。
- 測試的暫存資料夾一律從 `tests/tmp.js` 的 `tmp(prefix)` 拿（`tests/tmp.js:27`）。
- `npm test` 是 `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`；實作者只跑自己的測試檔，parent 在提交前跑 `suite.js --fast`。
- `READ_CAP` 1500（`lib/plantasks.js`）：`scripts/task.js` 2059 行，所以只以 `scripts/task.js:583-792`（`cmdStart`）登記。
- 縮排：`lib/`、`scripts/` 與新測試檔用 4 個空白（`lib/docs.js`、`tests/weekly.test.js` 現況）。
- 本 sweep 規則：新測試只放進本組 owns 的新檔（`tests/projects.test.js`、`tests/workspace-hint.test.js`），不往別組或既有測試檔加案例；TODO 條目的關閉在 land 做，不是任何任務的 Modify（index 第 45 行）。
- 沒有清單檔時既有測試不改一行全數通過（§2 第四條）——任何既有測試檔都不在本組的 Modify／Test。
- commit 訊息用 `feat:`／`fix:`／`docs:` 前綴（`git log` 現況）；版本號不在任務裡動，land 時由 `scripts/version.js` 統一處理。
- guide 文字用繁體中文；`docs/01-guide/concepts.md` 是既有頁，不開新頁，所以 `docs/README.md` 不必加列。

## Risks

- `projectRootsFor` 在每個 prompt 都被呼叫（`lib/render.js:628`），加上讀清單等於每次多一次 `readFileSync` — Task 1 — 先確認 `readProjects` 在檔不存在時只是一個被 catch 的讀檔失敗，不做目錄掃描；清單只讀一次（迴圈外）。
- 清單上的名字與 root 底下同名資料夾指向不同位置時，以清單為準，這會改變該 registry 既有紀錄的解析 — Task 1 — 只有放了清單的工作區受影響，寫進 `lib/projects.js` 的註解，並在 Task 2 的 guide 段落寫明「清單優先」。
- 判決原本建議 `--project` 打錯就拒絕（不分有沒有清單），但 docs-17 的使用者限制是「預設行為不可改變」 — Task 2 — 本計畫只在清單存在時拒絕；Task 2 先 grep `tests/` 裡 `'start'` 搭 `--project` 的呼叫，確認沒有清單的路徑完全沒動。
- `docs/01-guide/concepts.md` 可能被某個測試釘住內容或「四件事」字樣 — Task 2 — 先 `Grep` `concepts.md` 於 `tests/`，有釘住的字樣就保留原字樣、只附加新節。
- weekly 的優先序改成 `--roots` ＞ 清單 ＞ profile `weekly.roots` ＞ 上層資料夾；設了 `weekly.roots` 又放清單的人會改讀清單 — Task 3 — 這是 §2「清單存在時讀清單」的直接結果；先確認 `tests/weekly*.test.js` 的 cwd 都是沒有清單的 tmp 資料夾（`tests/weekly.test.js:17-34`）。
- station 的 pkey 對 root 以外的資料夾會算成 `root/../x`（`lib/station.js:770`、`:859`） — Task 3 — 改用同一個 `pkeyFor`；先 `Grep` `root + '/' +` 於 `lib/station.js` 與 `assets/station/`，確認沒有第三處自己拼 pkey。
- `lib/station.js:721` 的 `tuneOf(path.join(root, project))` 對清單上 root 以外的專案會讀一個不存在的路徑 — Task 3 — 不在 §2 承諾內，不改；tuneOf 對不存在的資料夾回什麼由實作者在 `lib/tune.js` 確認不會丟例外。

## Task 1: 清單讀取與 project 解析

**Files:**
- Modify: `lib/projects.js` — 新檔：讀 `.fankeel/projects.json`、名字比對、最接近的名字、兩本登記簿那一行
- Modify: `lib/docs.js:312-344` — `projectRootsFor` 先問清單，命中就收下該列的絕對路徑，不再印 `outside` 後丟掉
- Read: `lib/registry.js` — `ensureLayout(root)`（測試用）、`findStateRoot` 的設計註解（`:77-104`），不改
- Read: `tests/project-roots-warn.test.js` — 用 `spawnSync` 跑 script、讀 stderr 警告的寫法
- Read: `scripts/context.js` — `show` 經 `projectRootsFor` 解析紀錄的 project（`:79`）
- Test: `tests/projects.test.js`

**Interfaces:**
- Consumes: none
- Produces: `readProjects`、`listPath`、`rowFor`、`closest`、`diskNames`、`twoRegistries`（`lib/projects.js`）與 `projectRootsFor`（`lib/docs.js`，簽名不變），形狀如下：
  - `readProjects(registryRoot: string) → Array<{ name: string, path: string, purpose: string, kind: string, remote: string | null }> | null` — 沒有檔、解析失敗或沒有 `projects` 陣列時回 `null`；`path` 已對 `registryRoot` 做 `path.resolve`，所以一律是絕對路徑；name 或 path 空的列被略過。
  - `listPath(registryRoot: string) → string` — `<registryRoot>/.fankeel/projects.json`。
  - `rowFor(list, entry: string) → row | null` — 絕對路徑比對「等於或在某列 path 底下」；相對值比對第一段與 `name`（不分大小寫）。
  - `closest(name: string, names: string[]) → string | null` — 不分大小寫的編輯距離最小者，`names` 空時 `null`。
  - `diskNames(registryRoot: string) → string[]` — root 底下不以 `.` 開頭、不是 `node_modules` 的資料夾名。
  - `twoRegistries(registryRoot: string, projectRoot: string) → string | null` — 專案在登記簿底下、不是同一處、且自己有 `.fankeel/sessions` 時回一行 `two registries: <reg>/.fankeel/sessions (this task) and <proj>/.fankeel/sessions — 兩邊的 session 互相看不到; …`，否則 `null`。
  - `docs.projectRootsFor(registryRoot, paths, onWarn)` 簽名不變；清單存在時，清單上的名字或路徑回該列的絕對路徑且不警告。

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:455).

1. Write the failing test. 建立 `tests/projects.test.js`：

   In `tests/projects.test.js`, the whole file for now:

   ```js
   'use strict';
   // record-6 (docs/90-agent/plans/2026-11-14-todo-sweep-index.md §2): the
   // project list beside a registry, `.fankeel/projects.json`, and what reads it.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { spawnSync } = require('node:child_process');
   const registry = require('../lib/registry.js');
   const docs = require('../lib/docs.js');
   const projects = require('../lib/projects.js');
   const tmp = require('./tmp.js');

   const A = 'aaaaaaaa-1111-2222-3333-444444444444';

   // A registry root holding one plain project directory, Trovara, and the
   // list when rows are given.
   function workspace(rows) {
       const root = tmp('fankeel-projects-');
       registry.ensureLayout(root);
       fs.mkdirSync(path.join(root, 'Trovara'));
       if (rows) fs.writeFileSync(projects.listPath(root), JSON.stringify({ projects: rows }, null, 2));
       return root;
   }

   function resolveWith(root, entries) {
       const warned = [];
       const got = docs.projectRootsFor(root, entries, (w) => warned.push(w));
       return { got, warned };
   }

   test('no list file: readProjects is null and projectRootsFor answers as before', () => {
       const root = workspace(null);
       assert.equal(projects.readProjects(root), null);
       assert.deepEqual(resolveWith(root, ['Trovara']).got, [path.join(root, 'Trovara')]);
       const out = resolveWith(root, [tmp('fankeel-projects-away-')]);
       assert.deepEqual(out.got, []);
       assert.match(out.warned[0], /outside /);
   });

   test('readProjects resolves each path against the registry root and keeps the five fields', () => {
       const away = tmp('fankeel-projects-away-');
       const root = workspace([
           { name: 'launch-video', path: away, purpose: '影片', kind: 'media', remote: null },
           { name: 'Trovara', path: 'Trovara', purpose: '主產品', kind: 'repo', remote: 'git@example:t.git' },
           { name: '', path: 'x' },
       ]);
       const list = projects.readProjects(root);
       assert.deepEqual(list.map((r) => [r.name, r.path, r.remote]), [
           ['launch-video', path.resolve(away), null],
           ['Trovara', path.join(root, 'Trovara'), 'git@example:t.git'],
       ]);
       assert.equal(list[0].purpose, '影片');
       assert.equal(list[1].kind, 'repo');
   });

   test('a list that does not parse reads as no list', () => {
       const root = workspace(null);
       fs.writeFileSync(projects.listPath(root), '{ not json');
       assert.equal(projects.readProjects(root), null);
   });

   test('with a list, a name on it resolves to its path outside the root, with no outside warning', () => {
       const away = tmp('fankeel-projects-away-');
       const root = workspace([{ name: 'launch-video', path: away, purpose: '', kind: '', remote: null }]);
       for (const entry of ['launch-video', 'launch-video/src/a.js', away, away.replace(/\\/g, '/') + '/src/a.js']) {
           const out = resolveWith(root, [entry]);
           assert.deepEqual(out.got, [path.resolve(away)], entry);
           assert.deepEqual(out.warned, [], entry);
       }
   });

   test('with a list, an old record naming a project on neither the list nor the disk still warns and falls back', () => {
       const root = workspace([{ name: 'launch-video', path: tmp('fankeel-projects-away-'), purpose: '', kind: '', remote: null }]);
       const out = resolveWith(root, ['Shrink']);
       assert.deepEqual(out.got, [root]);
       assert.match(out.warned[0], /^project Shrink not found; using /);
       const off = resolveWith(root, [tmp('fankeel-projects-stray-')]);
       assert.deepEqual(off.got, []);
       assert.match(off.warned[0], /outside /);
   });

   test('an old record whose project is gone still reads: context.js show warns on stderr and exits 0', () => {
       const root = workspace([{ name: 'launch-video', path: tmp('fankeel-projects-away-'), purpose: '', kind: '', remote: null }]);
       registry.writeSession(root, A, { task: 'a task', stage: 'build', route: ['build'], active: true, claims: [], project: 'Shrink',
           started: new Date(Date.now() - 60000).toISOString(), updated: new Date().toISOString() });
       const r = spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'context.js'), 'show', '--session', A, '--root', root], { encoding: 'utf8' });
       assert.equal(r.status, 0, r.stdout + r.stderr);
       assert.match(r.stderr, /project Shrink not found; using /);
   });

   test('closest picks the nearest name by edit distance, case aside', () => {
       assert.equal(projects.closest('trovra', ['launch-video', 'Trovara', 'ils-bench']), 'Trovara');
       assert.equal(projects.closest('x', []), null);
   });

   test('diskNames lists the directories under the root, dot directories aside', () => {
       assert.deepEqual(projects.diskNames(workspace(null)), ['Trovara']);
   });

   test('twoRegistries names both registries only when the project, under this one, holds its own', () => {
       const root = workspace(null);
       const alpha = path.join(root, 'Alpha');
       registry.ensureLayout(alpha);
       const line = projects.twoRegistries(root, alpha);
       assert.match(line, /^two registries: /);
       assert.ok(line.includes('兩邊的 session 互相看不到'), line);
       assert.equal(projects.twoRegistries(root, root), null);
       assert.equal(projects.twoRegistries(root, path.join(root, 'Trovara')), null);
       assert.equal(projects.twoRegistries(alpha, root), null);
   });
   ```

2. Run it and watch it fail.

   ```
   node --test tests/projects.test.js
   ```

   預期：`Cannot find module '../lib/projects.js'`。

3. Write the minimal implementation. 建立 `lib/projects.js`：

   In `lib/projects.js`, the whole new file:

   ```js
   'use strict';
   // `.fankeel/projects.json`: the project list a registry may keep beside it,
   // one per workspace (docs/90-agent/todo/record-6.md;
   // docs/90-agent/judgements/2026-11-13-home-repo-followup.md §五). Each row
   // names a project, where it is — an absolute path outside the registry's
   // folder included — what it is for, its kind and its remote.
   //
   // Optional, and the default is its absence: with no file, `readProjects` is
   // null and every caller does exactly what it did before the list existed.
   // A name on the list wins over a directory of the same name under the root.
   //
   // This file never requires lib/docs.js: docs.js requires it.
   const fs = require('node:fs');
   const path = require('node:path');

   const slash = (p) => String(p).replace(/\\/g, '/');
   const norm = (p) => {
       const r = slash(path.resolve(p)).replace(/\/+$/, '');
       return process.platform === 'win32' ? r.toLowerCase() : r;
   };
   const isDir = (p) => {
       try { return fs.statSync(p).isDirectory(); } catch (e) { return false; }
   };

   function listPath(registryRoot) {
       return path.join(registryRoot, '.fankeel', 'projects.json');
   }

   // A file that does not parse reads as no file: a broken list must not
   // refuse a start that a missing one would have let through.
   function readProjects(registryRoot) {
       if (!registryRoot) return null;
       let raw;
       try { raw = fs.readFileSync(listPath(registryRoot), 'utf8'); } catch (e) { return null; }
       let o;
       try { o = JSON.parse(raw.replace(/^\uFEFF/, '')); } catch (e) { return null; }
       if (!o || !Array.isArray(o.projects)) return null;
       return o.projects
           .filter((r) => r && typeof r.name === 'string' && r.name.trim() && typeof r.path === 'string' && r.path.trim())
           .map((r) => ({
               name: r.name.trim(),
               path: path.resolve(registryRoot, r.path.trim()),
               purpose: typeof r.purpose === 'string' ? r.purpose : '',
               kind: typeof r.kind === 'string' ? r.kind : '',
               remote: typeof r.remote === 'string' && r.remote.trim() ? r.remote.trim() : null,
           }));
   }

   // The row an entry means: an absolute path at or under a row's path, or a
   // relative value whose first segment is a row's name — `name/src/a.js` is
   // that project, the way a claim's first segment is under the root.
   function rowFor(list, entry) {
       if (!Array.isArray(list) || typeof entry !== 'string' || !entry.trim()) return null;
       const e = slash(entry.trim()).replace(/^\.\//, '').replace(/\/+$/, '');
       if (path.isAbsolute(entry) || /^[A-Za-z]:\//.test(e)) {
           const n = norm(e);
           return list.find((r) => {
               const p = norm(r.path);
               return n === p || n.startsWith(p + '/');
           }) || null;
       }
       const head = e.split('/')[0].toLowerCase();
       return list.find((r) => r.name.toLowerCase() === head) || null;
   }

   function distance(a, b) {
       const row = Array.from({ length: b.length + 1 }, (_, j) => j);
       for (let i = 1; i <= a.length; i++) {
           let prev = row[0];
           row[0] = i;
           for (let j = 1; j <= b.length; j++) {
               const keep = row[j];
               row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
               prev = keep;
           }
       }
       return row[b.length];
   }

   function closest(name, names) {
       const want = String(name || '').toLowerCase();
       let best = null;
       let bestD = Infinity;
       for (const n of new Set(names || [])) {
           const d = distance(want, String(n).toLowerCase());
           if (d < bestD) { best = n; bestD = d; }
       }
       return best;
   }

   function diskNames(registryRoot) {
       try {
           return fs.readdirSync(registryRoot, { withFileTypes: true })
               .filter((d) => d.isDirectory() && !d.name.startsWith('.') && d.name !== 'node_modules')
               .map((d) => d.name)
               .sort();
       } catch (e) {
           return [];
       }
   }

   // docs-17: a project under this registry that keeps a registry of its own.
   // A session opened inside the project joins that one (lib/registry.js
   // findStateRoot, the nearest `.fankeel/sessions/`), a session opened here
   // joins this one, and neither sees the other's sessions. Said, never refused.
   function twoRegistries(registryRoot, projectRoot) {
       if (!registryRoot || !projectRoot) return null;
       const reg = path.resolve(registryRoot);
       const proj = path.resolve(projectRoot);
       const rel = path.relative(reg, proj);
       if (!rel || rel === '..' || rel.startsWith('..' + path.sep) || path.isAbsolute(rel)) return null;
       if (!isDir(path.join(proj, '.fankeel', 'sessions'))) return null;
       return 'two registries: ' + slash(path.join(reg, '.fankeel', 'sessions')) + ' (this task) and '
           + slash(path.join(proj, '.fankeel', 'sessions')) + ' — 兩邊的 session 互相看不到; a session opened inside '
           + slash(proj) + ' joins that one';
   }

   module.exports = { listPath, readProjects, rowFor, closest, diskNames, twoRegistries };
   ```

   再改 `lib/docs.js` 的 `projectRootsFor`（`:312-344`），整段換成下面這版；函式上方的註解不動，只在函式內加清單分支：

   In `lib/docs.js`, replace `function projectRootsFor` (lines 312-344) with:

   ```js
   function projectRootsFor(registryRoot, paths, onWarn) {
       const out = [];
       const seen = new Set();
       const warn = (given, why) => { if (onWarn) onWarn('project ' + given + ' ' + why + '; using ' + registryRoot); };
       const add = (rel) => {
           const full = rel ? path.join(registryRoot, rel) : registryRoot;
           if (seen.has(full)) return;
           seen.add(full);
           out.push(full);
       };
       // record-6: `.fankeel/projects.json` beside the registry (lib/projects.js)
       // names projects outright, outside the registry's folder included. Read
       // once per call; with no file it is null and nothing below changes.
       const projectList = require('./projects.js');
       const listed = Array.isArray(paths) && paths.length ? projectList.readProjects(registryRoot) : null;
       for (const entry of Array.isArray(paths) ? paths : []) {
           if (typeof entry !== 'string' || !entry.trim()) continue;
           const row = listed && projectList.rowFor(listed, entry);
           if (row) {
               if (!seen.has(row.path)) { seen.add(row.path); out.push(row.path); }
               continue;
           }
           let p = entry.replace(/\\/g, '/').replace(/^\.\//, '');
           // An absolute path is the registry root's relative path when it is under
           // it, compared whole: `R2` is not under `R` because it starts with `R`.
           if (path.isAbsolute(entry) || /^[A-Za-z]:\//.test(p)) {
               const r = path.relative(registryRoot, entry).replace(/\\/g, '/');
               if (r === '..' || r.startsWith('../') || path.isAbsolute(r) || /^[A-Za-z]:\//.test(r)) { warn(entry, 'outside ' + registryRoot); continue; }
               p = r;
           }
           if (p.includes('..')) { warn(entry, 'outside ' + registryRoot); continue; }
           const head = p.split('/')[0];
           if (!head) { add(null); continue; }
           try {
               if (fs.statSync(path.join(registryRoot, head)).isDirectory()) add(head);
               else add(null);
           } catch (e) {
               warn(entry, 'not found');
               add(null);
           }
       }
       return out;
   }
   ```

4. Run it and watch it pass.

   ```
   node --test tests/projects.test.js tests/project-roots-warn.test.js
   ```

   第二個檔是既有測試，跑它只為確認沒有清單時警告字樣不變，不改它。

5. Commit.

   ```
   git add lib/projects.js tests/projects.test.js lib/docs.js
   git commit -m "feat: .fankeel/projects.json resolves --project names, outside the registry folder too"
   ```

## Task 2: `task.js start` 的清單檢查、兩本登記簿提醒與 guide 一節

**Files:**
- Modify: `scripts/task.js:583-792` — `cmdStart`：清單存在時拒絕清單和磁碟都沒有的 `--project` 並印最接近的名字；印 `two registries:` 一行
- Modify: `docs/01-guide/concepts.md` — 開頭「四件事」改「五件事」，檔尾加「兩種起點」一節
- Read: `lib/registry.js` — `ensureLayout`、`readSession`，以及 `findStateRoot` 的「最近的 `.fankeel/sessions/`、停在家目錄之下」（`:77-104`），guide 段落照它寫
- Read: `tests/task-onboard.test.js` — 用 `--root`／`--claude-dir`／`CLAUDE_CONFIG_DIR` 跑 `task.js start` 的寫法（`:23-31`）
- Read: `lib/projects.js` — the six exports Task 1 produces (readProjects, listPath, rowFor, closest, diskNames, twoRegistries)
- Test: `tests/workspace-hint.test.js`

**Interfaces:**
- Consumes: `readProjects`、`rowFor`、`closest`、`diskNames`、`listPath`、`twoRegistries`、`projectRootsFor`（Task 1）——即 `lib/projects.js` 的 `readProjects(registryRoot) → Array | null`、`rowFor(list, entry) → row | null`、`closest(name, names) → string | null`、`diskNames(registryRoot) → string[]`、`listPath(registryRoot) → string`、`twoRegistries(registryRoot, projectRoot) → string | null`（Task 1）；`docs.projectRootsFor` 對清單名字回該列路徑（Task 1）。
- Produces: `task.js start` 的兩種新輸出——拒絕時 stdout 含 `closest: <name>` 且 exit 1；提醒時多一行以 `  two registries: ` 開頭。

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:455).

1. Write the failing test. 建立 `tests/workspace-hint.test.js`：

   In `tests/workspace-hint.test.js`, the whole new file:

   ```js
   'use strict';
   // docs-17 and record-6 (docs/90-agent/plans/2026-11-14-todo-sweep-index.md
   // §2): what `task.js start` says about a project that keeps a registry of
   // its own, and about a `--project` the list and the disk both lack.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { spawnSync } = require('node:child_process');
   const registry = require('../lib/registry.js');
   const tmp = require('./tmp.js');

   const SCRIPT = path.join(__dirname, '..', 'scripts', 'task.js');
   const A = 'aaaaaaaa-1111-2222-3333-444444444444';
   const B = 'bbbbbbbb-1111-2222-3333-444444444444';
   const HINT = /two registries: .*兩邊的 session 互相看不到/;

   function start(root, session, extra) {
       const cfg = tmp('fankeel-hint-cfg-');
       const r = spawnSync(process.execPath, [SCRIPT, 'start', '--session', session, '--task', 'a task', ...extra, '--root', root, '--claude-dir', cfg],
           { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
       return { code: r.status, out: String(r.stdout || '') + String(r.stderr || '') };
   }

   // A workspace registry with Trovara (no registry of its own) and Alpha
   // (one of its own) under it.
   function workspace() {
       const root = tmp('fankeel-hint-');
       registry.ensureLayout(root);
       fs.mkdirSync(path.join(root, 'Trovara'));
       registry.ensureLayout(path.join(root, 'Alpha'));
       return root;
   }

   function withList(root, rows) {
       fs.writeFileSync(path.join(root, '.fankeel', 'projects.json'), JSON.stringify({ projects: rows }, null, 2));
       return root;
   }

   test('a project under this registry that keeps its own prints the two-registries line', () => {
       const r = start(workspace(), A, ['--project', 'Alpha']);
       assert.equal(r.code, 0, r.out);
       assert.match(r.out, HINT);
   });

   test('no line when the registry is the project folder itself, or the project keeps none', () => {
       const root = workspace();
       const own = start(path.join(root, 'Alpha'), A, []);
       assert.equal(own.code, 0, own.out);
       assert.doesNotMatch(own.out, HINT);
       const plain = start(root, B, ['--project', 'Trovara']);
       assert.equal(plain.code, 0, plain.out);
       assert.doesNotMatch(plain.out, HINT);
   });

   test('with a list, --project on it starts and is not dropped as outside', () => {
       const away = tmp('fankeel-hint-away-');
       const root = withList(workspace(), [{ name: 'launch-video', path: away, purpose: '影片', kind: 'media', remote: null }]);
       const r = start(root, A, ['--project', 'launch-video']);
       assert.equal(r.code, 0, r.out);
       assert.doesNotMatch(r.out, /outside /);
       assert.equal(registry.readSession(root, A).project, 'launch-video');
   });

   test('with a list, a name on neither it nor the disk exits non-zero and names the closest', () => {
       const root = withList(workspace(), [{ name: 'launch-video', path: tmp('fankeel-hint-away-'), purpose: '', kind: '', remote: null }]);
       const r = start(root, A, ['--project', 'Trovra']);
       assert.notEqual(r.code, 0, r.out);
       assert.match(r.out, /closest: Trovara/);
       const after = registry.readSession(root, A);
       assert.ok(!after || after.active !== true, 'no task was started');
   });

   test('with no list, an unknown --project still starts, warning and falling back as before', () => {
       const r = start(workspace(), A, ['--project', 'Shrink']);
       assert.equal(r.code, 0, r.out);
       assert.match(r.out, /project Shrink not found; using /);
   });
   ```

2. Run it and watch it fail.

   ```
   node --test tests/workspace-hint.test.js
   ```

   預期：第一、第四個案例紅（沒有 `two registries:`、沒有拒絕），其餘綠。

3. Write the minimal implementation.

   In `scripts/task.js`, inside `cmdStart`, right after `const project = splitScope(opts.project)[0];` (line 599), add:

   ```js
       // record-6: with a project list beside the registry (lib/projects.js),
       // a name neither on it nor a directory under the root is refused, with
       // the closest name. No list, no refusal: the default stays the
       // warn-and-fall-back lib/docs.js projectRootsFor has always done.
       const projectList = require('../lib/projects.js');
       const listed = projectList.readProjects(root);
       if (project && listed && !projectList.rowFor(listed, project) && !fs.existsSync(path.resolve(root, project))) {
           const near = projectList.closest(project, listed.map((r) => r.name).concat(projectList.diskNames(root)));
           fail('--project ' + project + ': not on ' + posix(projectList.listPath(root)) + ' and no such directory under ' + posix(root)
               + (near ? NL + 'closest: ' + near : ''));
       }
   ```

   In `scripts/task.js`, inside `cmdStart`, right after `if (worktreeNote) lines.push('  ' + worktreeNote);` (line 751), add:

   ```js
       // docs-17: the project keeps a registry of its own under this one; the
       // two never see each other's sessions (lib/projects.js twoRegistries).
       const twoBooks = projectList.twoRegistries(root, projectRootFor(root, opts));
       if (twoBooks) lines.push('  ' + twoBooks);
   ```

   先確認 `NL` 已在 `scripts/task.js` 頂層定義（`cmdStart` 的 `fail('Not a class: ' + cls + NL …)` 已在用）。

   In `docs/01-guide/concepts.md`, line 9, replace the sentence `這頁講四件事：七站各產出什麼、三種類別、gate 怎麼答、registry 是什麼。` with:

   ```md
   這頁講五件事：七站各產出什麼、三種類別、gate 怎麼答、registry 是什麼、從哪裡開對話。
   ```

   In `docs/01-guide/concepts.md`, append after the last line (`sessions/` 不進 git…):

   ```md

   ## 兩種起點：專案資料夾或工作區

   registry 不一定在專案裡。開對話時，fankeel 往上找最近一個已經有 `.fankeel/sessions/` 的資料夾，像 git 找 `.git` 一樣，找到家目錄為止；都沒有，就在開對話的資料夾建一本。所以「從哪裡開對話」決定了 session 記在哪一本。

   ### 預設：進專案資料夾開

   - **何時用：** 一次只做一個專案。大多數人、大多數時候都是這種。
   - **怎麼開始：** 在專案資料夾開 Claude Code，打 `/fankeel`。registry 就在 `<專案>/.fankeel/sessions/`。
   - **怎麼退回：** 這就是預設，不用退。

   ### 選用：在幾個專案共用的上層資料夾放一本 registry（工作區）

   - **何時用：** 常常一次讀好幾個專案，或希望不同專案的 session 互相看得到（同一本裡的 session 才看得到彼此在改什麼）。
   - **怎麼開始：** 在上層資料夾開 Claude Code，打 `/fankeel` 起一個任務，registry 就建在 `<上層>/.fankeel/sessions/`。之後在底下任何專案資料夾開的對話都會往上找到這一本。起任務時用 `--project <子資料夾名>` 指出是哪個專案。上層資料夾不必是 git repo，裡面也可以放不進 git 的私人資料，`sessions/` 本身不進 git。
   - **專案清單（選用）：** 專案不在上層資料夾底下，或想用名字叫它時，在 `<上層>/.fankeel/projects.json` 列出來：

     `{ "projects": [ { "name": "launch-video", "path": "F:/work/launch-video", "purpose": "產品影片", "kind": "media", "remote": null } ] }`

     `path` 可以是上層資料夾以外的絕對路徑；清單上的名字優先於同名的子資料夾。有清單時，`--project` 給了清單和磁碟上都沒有的名字會被拒絕，並印出最接近的名字；weekly 與監控站改讀清單上的專案，不再自己掃描。沒有這個檔，一切照舊。
   - **怎麼退回：** 把 `<上層>/.fankeel/sessions/` 移走（例如改名成 `sessions.old`），之後各專案在自己的資料夾開，就各用自己的一本；`projects.json` 一起移走，weekly 與監控站就回到掃描。

   ### 兩本 registry 互相看不到

   上層有一本、某個專案自己也有一本時，在專案裡開的對話記進專案那本，在上層開的記進上層那本，兩邊的 session 互相看不到，撞檔也不會互相提醒。這時 `task.js start` 會多印一行 `two registries: …`，點名兩本的位置。要合成一本，就把專案那本 `sessions/` 移走，或一律從同一處開對話。
   ```

4. Run it and watch it pass.

   ```
   node --test tests/workspace-hint.test.js tests/task-onboard.test.js
   ```

   第二個是既有測試，用來確認沒有清單時 `start --project` 的行為沒變，不改它。

5. Commit.

   ```
   git add tests/workspace-hint.test.js scripts/task.js docs/01-guide/concepts.md
   git commit -m "feat: task.js start checks --project against the list and names two registries"
   ```

## Task 3: weekly 與 station 讀清單

**Files:**
- Modify: `scripts/weekly.js` — `scan`：沒給 `--roots` 且登記簿有清單時，候選 repo 改取清單上是 git repo 的路徑
- Modify: `lib/station.js:600-870` — `gather` 的 `projectDirs` 有清單時取清單路徑；新增 `pkeyFor(root, dir)`，`gather` 與 `hiddenPkeys` 共用，root 以外的資料夾 pkey 用它自己的絕對路徑
- Read: `lib/projects.js` — `readProjects`、`listPath`（Task 1）
- Read: `lib/weekly-git.js` — `scanRepos(roots)` 回傳斜線路徑、排序（`:52-61`），清單分支照同一格式
- Read: `tests/weekly-fixture.js` — `makeRepo(dir, [{ date, subj, files }])`、`lines(n)`
- Read: `lib/registry.js` — `findStateRoot(cwd)`，weekly 從 cwd 找登記簿所在資料夾
- Test: `tests/projects.test.js`

**Interfaces:**
- Consumes: `readProjects`、`listPath`（Task 1）——即 `lib/projects.js` 的 `readProjects(registryRoot) → Array<{ name, path, purpose, kind, remote }> | null`、`listPath(registryRoot) → string`（Task 1）；Task 1 寫好的 `tests/projects.test.js` 裡的 `workspace(rows)`、`projects`、`tmp`、`fs`、`path`、`assert`、`test`。
- Produces: `pkeyFor(root: string, dir: string) → string`（`lib/station.js` 模組內函式，不匯出）；`weekly.js scan` 的 JSON 形狀不變（`{ since, until, repos: [{ path, name, commits }], failed }`）。

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:455).

1. Write the failing test.

   In `tests/projects.test.js`, append at the end of the file:

   ```js
   // Task 3: weekly and the station read the list when there is one, and walk
   // the directories as before when there is none.
   const { main: weekly } = require('../scripts/weekly.js');
   const station = require('../lib/station.js');
   const { makeRepo, lines } = require('./weekly-fixture.js');

   const RANGE = ['--since', '2025-12-30', '--until', '2026-01-02'];

   async function scan(root, extra) {
       const out = [];
       const err = [];
       const code = await weekly(['scan', ...RANGE, ...extra], { configDir: tmp('fankeel-projects-cfg-'), cwd: root, log: (s) => out.push(String(s)), err: (s) => err.push(String(s)) });
       assert.equal(code, 0, err.join('\n'));
       return JSON.parse(out.join('\n')).repos.map((r) => r.name);
   }

   // A repo under the root and one outside it; the list, when asked for,
   // names only the outside one.
   function twoRepos(listed) {
       const root = workspace(null);
       makeRepo(path.join(root, 'inside'), [{ date: '2025-12-31', subj: 'feat: in', files: { 'a.js': lines(1) } }]);
       const away = path.join(tmp('fankeel-projects-away-'), 'away');
       makeRepo(away, [{ date: '2026-01-01', subj: 'feat: away', files: { 'b.js': lines(1) } }]);
       if (listed) fs.writeFileSync(projects.listPath(root), JSON.stringify({ projects: [{ name: 'away', path: away, purpose: '', kind: 'repo', remote: null }] }));
       return root;
   }

   test('weekly scan reads the list when there is one, outside the root included', async () => {
       assert.deepEqual(await scan(twoRepos(true), []), ['away']);
   });

   test('weekly scan with --roots, or with no list, walks the directories as before', async () => {
       const listed = twoRepos(true);
       assert.deepEqual(await scan(listed, ['--roots', listed]), ['inside']);
       const plain = twoRepos(false);
       assert.deepEqual(await scan(plain, ['--roots', plain]), ['inside']);
   });

   function mapCard(dir) {
       fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
       fs.writeFileSync(path.join(dir, '.fankeel', 'map.md'), '# map\n\ndocuments: 3 markdown files — 3 current\n');
   }

   test('the station takes its project directories from the list when there is one', () => {
       const away = tmp('fankeel-projects-away-');
       mapCard(away);
       const root = workspace([{ name: 'away', path: away, purpose: '', kind: 'repo', remote: null }]);
       const model = station.gather({ configDir: tmp('fankeel-projects-cfg-'), roots: [root], details: false });
       const reg = model.registries.find((r) => !r.gone);
       assert.ok(Object.keys(reg.profiles).some((k) => path.resolve(k) === path.resolve(away)), Object.keys(reg.profiles).join(', '));
       assert.ok(reg.docs.some((d) => d.pkey === away.replace(/\\/g, '/')), JSON.stringify(reg.docs.map((d) => d.pkey)));
   });

   test('the station with no list walks only the root and the projects its sessions name', () => {
       const root = workspace(null);
       mapCard(path.join(root, 'Trovara'));
       const model = station.gather({ configDir: tmp('fankeel-projects-cfg-'), roots: [root], details: false });
       const reg = model.registries.find((r) => !r.gone);
       assert.equal(Object.keys(reg.profiles).length, 1);
       assert.equal(reg.docs.length, 0);
   });
   ```

2. Run it and watch it fail.

   ```
   node --test tests/projects.test.js
   ```

   預期：「weekly scan reads the list」得到 `[]`（上層資料夾掃不到 away），「the station takes its project directories」找不到 away 的 profile；另外兩個案例綠。

3. Write the minimal implementation.

   In `scripts/weekly.js`, after `const station = require('../lib/station.js');` (line 21), add:

   ```js
   const projectList = require('../lib/projects.js');
   ```

   In `scripts/weekly.js`, in `main`, replace the `if (verb === 'scan') { … }` block (lines 146-165) with:

   ```js
       if (verb === 'scan') {
           const r = range(f, configDir);
           if (r.error) return usage(r.error);
           // record-6: `--roots` said on the command line wins; else the project
           // list beside this registry (lib/projects.js) names the repositories
           // outright, outside the folder included; else the walk as before.
           const listed = f.roots ? null : projectList.readProjects(registry.findStateRoot(cwd) || cwd);
           let candidates;
           if (listed) {
               candidates = [...new Set(listed.map((p) => p.path).filter((p) => fs.existsSync(path.join(p, '.git'))).map((p) => p.replace(/\\/g, '/')))].sort();
           } else {
               const roots = rootsOf(f, cwd, configDir);
               if (roots.error) return usage(roots.error);
               candidates = git.scanRepos(roots.value);
           }
           const repos = [];
           const failed = [];
           for (const p of candidates) {
               try {
                   const commits = git.countCommits(p, r.since, r.until);
                   if (commits > 0) repos.push({ path: p, name: path.basename(p), commits });
               } catch (e) {
                   if (!e.gitFailed) throw e;
                   err(e.message);
                   failed.push({ path: p, name: path.basename(p), error: e.message });
               }
           }
           log(JSON.stringify({ since: r.since, until: r.until, repos, failed }, null, 1));
           return 0;
       }
   ```

   In `lib/station.js`, in `gather`, replace the lines from `const projectDirs = [root].concat(` through the `todos` loop (lines 758-780) with:

   ```js
           // record-6: a project list beside this registry (lib/projects.js)
           // names the project directories outright, outside the root
           // included; with none, the root and whatever projects its sessions
           // name, as before.
           const isDir = (p) => { try { return fs.statSync(p).isDirectory(); } catch (e) { return false; } };
           const listed = require('./projects.js').readProjects(root);
           const projectDirs = listed
               ? [root].concat([...new Set(listed.map((r) => r.path))].filter((p) => p !== root && isDir(p)))
               : [root].concat([...new Set(sessions.map((s) => s.project).filter(Boolean))].map((p) => path.join(root, p)).filter(isDir));
           const profiles = {};
           for (const p of projectDirs) profiles[p] = profile.read(p, configDir);
           // One card per project directory that has a map.md — the registry
           // root's own plus every project above, the same set `profiles`
           // just walked. A directory with none is simply not in this list.
           const docs = [];
           for (const dir of projectDirs) {
               const doc = mapDoc(dir);
               const card = doc && parseMapCard(doc.text);
               if (!card) continue;
               docs.push(Object.assign({ pkey: pkeyFor(root, dir), generatedAt: new Date(doc.mtimeMs).toISOString() }, card));
           }
           // The same project directories' TODO entries, for each project page.
           const todos = [];
           for (const dir of projectDirs) {
               const t = todoOf(dir, now);
               if (!t) continue;
               todos.push(Object.assign({ pkey: pkeyFor(root, dir) }, t));
           }
   ```

   In `lib/station.js`, directly above `function hiddenPkeys(model)` (line 851), add:

   ```js
   // A project directory's page key: the root itself, `root/<rel>` under it,
   // and its own absolute path when a project list puts it outside the root
   // (record-6) — `root/../x` would name a directory under nothing.
   function pkeyFor(root, dir) {
       if (dir === root) return root;
       const rel = posix(path.relative(root, dir));
       if (!rel) return root;
       if (rel === '..' || rel.startsWith('../') || path.isAbsolute(rel) || /^[A-Za-z]:/.test(rel)) return posix(dir);
       return root + '/' + rel;
   }
   ```

   In `lib/station.js`, in `hiddenPkeys`, replace the two lines

   `if (dir === r.root) { hidden.add(r.root); continue; }` and the `const rel = …; hidden.add(r.root + '/' + rel);` pair (lines 858-860) with:

   ```js
               hidden.add(pkeyFor(r.root, dir));
   ```

4. Run it and watch it pass.

   ```
   node --test tests/projects.test.js tests/weekly.test.js tests/detail-index.test.js
   ```

   後兩個是既有測試，用來確認沒有清單時 scan 與 gather 不變，不改它們。

5. Commit.

   ```
   git add tests/projects.test.js scripts/weekly.js lib/station.js
   git commit -m "feat: weekly scan and the station read .fankeel/projects.json when it is there"
   ```

## Coverage

| promise | task |
|---|---|
| 登記簿所在資料夾的 `.fankeel/` 可放一份專案清單，每列有 name、path（可為該資料夾以外的絕對路徑）、一句用途、分類、remote（可空）。 | Task 1 |
| 清單存在時 `task.js start --project <清單上的名字>` 解析到該列的 path，資料夾以外的專案不再印 `outside` 後被丟掉，有測試。 | Task 1（解析）、Task 2（`start` 端到端測試） |
| `--project <清單和磁碟都沒有的名字>` 以非零結束並印出最接近的名字，有測試。 | Task 2 |
| 沒有清單檔時既有測試不改一行全數通過。 | Task 1、Task 2、Task 3（各自重跑既有測試，不改任何既有測試檔） |
| 舊紀錄讀到找不到的 project 時照舊警告退回、不失敗，有測試。 | Task 1 |
| weekly 與 station 在清單存在時讀清單、不存在時照舊掃描，有測試。 | Task 3 |
| guide 有一節並列兩種起點：預設「進專案資料夾開」與選用「在幾個專案共用的上層資料夾放一本登記簿」，各寫何時用、怎麼開始、怎麼退回，並寫明上層資料夾不必是 git repo。 | Task 2 |
| `task.js start` 在任務的 project 解析到一個自己有 `.fankeel/sessions` 的資料夾、而目前登記簿是它的上層時，印一行點名兩本登記簿與「兩邊的 session 互相看不到」，有測試；登記簿就在專案資料夾時不印，有測試。 | Task 1（`twoRegistries`）、Task 2（`start` 印出與不印的測試） |
