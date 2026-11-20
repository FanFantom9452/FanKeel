---
status: current
task: task-20261119T031644
---

# station 版面重新設計 — C server Implementation Plan

**Goal:** 在 station 伺服器上開出檔案子系統的讀寫路由（`/station/files/*`）、回顧資料路由（`/station/review.json`）與延後 bundle（`/station-v2/editor.js`、`/station-v2/review.js` 與它們的 `editor.css`、`review.css`）的放行，並給前端一支 `station-ui/src/lib/files.ts` 呼叫它們。
**Architecture:** 規則全放 `lib/files.js`（純函式＋`git` 子行程；讀檔比照 `scripts/docs-health.js:80` readDoc：只許 `trackedFiles` 列出的檔、不含 `..`、有大小上限）；`scripts/station.js` 只做薄路由，`project` 用 `/station/doc` 同一套 pkey（`lib/docsearch.js:22` searchDirs）；寫檔路由加進 `lib/remote.js:31` 的 LOCAL，經 tailnet 一律 403。`claimedBy` 由 gather 出的 session 列（`state !== 'down'` 的 `claims`）比對絕對路徑而來。
**Tech Stack:** Node >=22.13（`package.json:8`），`node:test`；根目錄沒有任何 npm 相依；station-ui 是 TypeScript 7.0.2 + vitest 5.1.0，型別檢查 `npm run check`（`tsc --noEmit`）。
**Spec:** [2026-11-19-station-redesign-design.md](2026-11-19-station-redesign-design.md)
**Planned at:** cd81a774d

## Global Constraints

- `lib/` 不 require `scripts/` 或 `hooks/`，只有反方向（`CONTRIBUTING.md:20`）。所以 `lib/files.js` 不能叫 `scripts/docs-health.js`，規則要自己寫一份（`lib/tracked.js` 的 `trackedFiles` 可以用）。
- 每個 export 的名字都要有 importer；新檔要先 `git add` 才看得到（`tests/source.test.js`，`CONTRIBUTING.md:24`）。`lib/files.js` 只 export `scripts/station.js` 會用到的名字。
- 根目錄不加相依（`package.json` 沒有 `dependencies`）；station-ui 這組也不加。
- `scripts/station.js` 有 1825 行，超過 `READ_CAP` 1500：它的 `Modify:` 一定要帶 `path:a-b` 範圍。
- 每支 POST 都要帶伺服器印出的 `nonce`（或 tailnet 上配對裝置的 cookie），走 `formOf()`（`scripts/station.js:666`）；讀 `application/x-www-form-urlencoded`，不是 JSON body。
- 回應一律 `cache-control: no-store`（`noStore`，`scripts/station.js:607`）；檔案內容不進 `station-data.js`（spec §8）。
- 測試跑 `node --test tests/<file>.test.js`；送 group 前父 session 跑 `node scripts/suite.js --fast`。測試的暫存目錄一律從 `tests/tmp.js` 拿。
- 版本號只能用 `scripts/version.js` 動（`CONTRIBUTING.md:29`）；這組不動版本，交給 land。
- `docs/90-agent/reference/station.md` 是英文頁，補的段落照它的英文寫；plan 與註解中文照專案習慣（station-ui 註解是中文，lib/ 註解是英文）。

## Risks

- 測試 fixture 的 registry 根在 gather 後的 `r.root` 寫法（大小寫、8.3 短名）可能和 `path.resolve(tmp)` 不同，pkey 就對不上 — Task 2 — 測試的 pkey 一律從 `docsearch.searchDirs(station.gather(...))` 取，不自己拼；第一個測試先斷言它不是 `undefined`。
- `writeSession` 寫的 session 在 gather 裡可能因為沒有 transcript 或 `configDir` 不同而不出現在 `r.sessions` — Task 2 — 先跑「宣告中的檔」那個測試，若 `claimedBy` 為 null，讀 `lib/station.js:700-790` 看 row 怎麼產生，照 `tests/fixtures/mobile-station.js:118` 補欄位。
- `git status --porcelain` 的路徑相對於 repo 頂層，不是 `dir`；專案是 registry 根底下的子資料夾時會錯 — Task 1 — `statusOf` 先取 `git rev-parse --show-prefix` 剝掉前綴；`diff`/`show` 一律帶 `--relative`。
- `lib/review.js` 由 B 組寫；它還沒落地時 Task 2 的 review 測試 require 會失敗 — Task 2 — build order 已是 C 在 B 之後；先確認 `lib/review.js` 存在且 export `reviewData`。
- session 範圍（`scope=session:<id>`）只用該 session 的 `claims` 過濾工作區改動：已 commit 的改動不會出現，`claims` 若是 glob 也比不到（只比完全相同或資料夾前綴） — Task 1 — 照此實作並寫進 station.md；不另造 session 起點 commit。
- `editor.css`、`review.css` 只在 L 組的 build 真的切出 CSS 時才存在；沒有時 `/station-v2/editor.css` 回 404 `V2_MISSING` — Task 2 — 測試對四個名字都接受「200 且型別對」或「404 `V2_MISSING`」兩種結果，不假設 build 已跑。

## Task 1: lib/files.js — 檔案規則與 git 讀取，寫檔路由進 LOCAL

**Files:**
- Modify: `lib/files.js` — 新檔：tree / read / raw / diff / search / save 的規則，與 session 宣告比對
- Modify: `lib/remote.js` — LOCAL 加 `/station/files/write`
- Read: `lib/tracked.js` — `trackedFiles(root)` 回 `{ files }`，含 `--others --exclude-standard`
- Read: `lib/registry.js` — `writeAtomic(file, contents)`（`:359`）
- Read: `scripts/docs-health.js` — `:80` readDoc 的路徑規則，照抄精神
- Test: `tests/station-files.test.js`

**Interfaces:**
- Consumes: none
- Produces: `lib/files.js` exports `FILE_MAX` (= 2097152), `claimList(model, id?) → Array<{ id: string, abs: string }>`, `parseScope(raw: string, model) → { kind: 'worktree' } | { kind: 'commit', sha: string } | { kind: 'session', claims: Array<{ id, abs }> } | null`, `tree(dir, { mode, scope, path, claims }) → { entries: Entry[] } | null`, `readFile(dir, rel, claims) → { path, size, binary, tooBig, text, claimedBy } | null`, `readRaw(dir, rel) → Buffer | null`, `diffOf(dir, rel, scope) → { path, hunks: Array<{ oldStart, newStart, lines: string[] }> } | null`, `search(dir, q, kind) → { hits: Array<{ path, line, text }> }`, `saveFile(dir, rel, text, { claims, force, now }) → { ok: true, savedAt } | { ok: false, reason: 'claimed', by } | { ok: false, reason: 'refused' }`；`Entry` 照 index `## 共用介面` 的 `GET /station/files/tree` 形狀。`lib/remote.js` `policy('POST', '/station/files/write') === 'local'`。

**Dispatch:** implementer, opus, high — class architectural 的 floor（profile 的 dispatchFor 解出 opus、high）。

1. 寫失敗的測試。

   In `tests/station-files.test.js`, write:

   ```js
   'use strict';
   // lib/files.js — the 檔案 page's rules (docs/90-agent/plans/2026-11-19-station-redesign-design.md §4):
   // only files the tracked list names, no `..`, FILE_MAX on what is read or written, a live session's
   // claim warned before a save. And the write route is LOCAL, so a paired phone gets 403.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { execFileSync } = require('node:child_process');
   const files = require('../lib/files.js');
   const remote = require('../lib/remote.js');
   const tmp = require('./tmp.js');

   function repo() {
       const dir = tmp('fankeel-files-');
       const g = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', '-c', 'core.autocrlf=false', ...a], { cwd: dir, stdio: 'ignore' });
       g('init', '-q');
       fs.mkdirSync(path.join(dir, 'src', 'deep'), { recursive: true });
       fs.writeFileSync(path.join(dir, 'src', 'a.js'), 'one\ntwo\nthree\n');
       fs.writeFileSync(path.join(dir, 'src', 'deep', 'b.md'), '# b\n');
       fs.writeFileSync(path.join(dir, 'bin.dat'), Buffer.from([0, 1, 2, 3]));
       fs.writeFileSync(path.join(dir, 'README.md'), 'hello\n');
       fs.writeFileSync(path.join(dir, '.gitignore'), 'secret.txt\n');
       g('add', '-A');
       g('commit', '-q', '-m', 'first');
       const sha = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf8' }).trim();
       fs.writeFileSync(path.join(dir, 'src', 'a.js'), 'one\nTWO\nthree\n');
       fs.writeFileSync(path.join(dir, 'new.txt'), 'fresh\n');
       fs.writeFileSync(path.join(dir, 'secret.txt'), 'x\n');
       return { dir, sha };
   }
   const W = { kind: 'worktree' };
   const paths = (out) => out.entries.map((e) => e.path);

   test('changes against HEAD: modified with +/-, untracked as A, ignored left out', () => {
       const { dir } = repo();
       const out = files.tree(dir, { mode: 'changes', scope: W, path: '', claims: [] });
       assert.deepEqual(paths(out), ['new.txt', 'src/a.js']);
       const a = out.entries.find((e) => e.path === 'src/a.js');
       assert.deepEqual(a, { path: 'src/a.js', kind: 'file', status: 'M', add: 1, del: 1, claimedBy: null });
       assert.equal(out.entries.find((e) => e.path === 'new.txt').status, 'A');
   });

   test('changes of one commit, the root commit included', () => {
       const { dir, sha } = repo();
       const out = files.tree(dir, { mode: 'changes', scope: { kind: 'commit', sha }, path: '', claims: [] });
       const a = out.entries.find((e) => e.path === 'src/a.js');
       assert.equal(a.status, 'A');
       assert.equal(a.add, 3);
       assert.equal(a.del, 0);
       assert.ok(!paths(out).includes('new.txt'));
   });

   test('flat lists every tracked file; tree lists one folder, folders first; path walks up from a file', () => {
       const { dir } = repo();
       const flat = files.tree(dir, { mode: 'flat', scope: W, path: '', claims: [] });
       for (const p of ['README.md', 'src/a.js', 'src/deep/b.md', 'new.txt']) assert.ok(paths(flat).includes(p), p);
       assert.ok(!paths(flat).includes('secret.txt'));
       assert.ok(flat.entries.every((e) => e.kind === 'file'));
       const top = files.tree(dir, { mode: 'tree', scope: W, path: '', claims: [] });
       assert.deepEqual(top.entries[0], { path: 'src', kind: 'dir', status: null, add: null, del: null, claimedBy: null });
       const src = files.tree(dir, { mode: 'tree', scope: W, path: 'src', claims: [] });
       assert.deepEqual(paths(src), ['src/deep', 'src/a.js']);
       assert.equal(src.entries[1].status, 'M');
       const up = files.tree(dir, { mode: 'path', scope: W, path: 'src/deep/b.md', claims: [] });
       assert.deepEqual(paths(up), ['src', 'src/deep', 'src/deep/b.md']);
   });

   test('a bad mode or a path with .. is null', () => {
       const { dir } = repo();
       assert.equal(files.tree(dir, { mode: 'all', scope: W, path: '', claims: [] }), null);
       assert.equal(files.tree(dir, { mode: 'tree', scope: W, path: '../x', claims: [] }), null);
   });

   test('read: text, binary, too big, refused, and who claims it', () => {
       const { dir } = repo();
       const claims = [{ id: 's1', abs: path.join(dir, 'src') }];
       assert.deepEqual(files.readFile(dir, 'src/a.js', claims), { path: 'src/a.js', size: 14, binary: false, tooBig: false, text: 'one\nTWO\nthree\n', claimedBy: 's1' });
       const bin = files.readFile(dir, 'bin.dat', []);
       assert.equal(bin.binary, true);
       assert.equal(bin.text, null);
       fs.writeFileSync(path.join(dir, 'big.txt'), 'a'.repeat(files.FILE_MAX + 1));
       const big = files.readFile(dir, 'big.txt', []);
       assert.equal(big.tooBig, true);
       assert.equal(big.text, null);
       for (const bad of ['../x', 'secret.txt', '/etc/passwd', 'src\\a.js', 'C:/x', 'src/./a.js', 'nope.js']) assert.equal(files.readFile(dir, bad, []), null, bad);
       assert.deepEqual(files.readRaw(dir, 'bin.dat'), Buffer.from([0, 1, 2, 3]));
       assert.equal(files.readRaw(dir, 'big.txt'), null);
   });

   test('diff: worktree hunks, an untracked file as all-added, one commit', () => {
       const { dir, sha } = repo();
       const d = files.diffOf(dir, 'src/a.js', W);
       assert.equal(d.path, 'src/a.js');
       assert.equal(d.hunks.length, 1);
       assert.equal(d.hunks[0].oldStart, 1);
       assert.deepEqual(d.hunks[0].lines, [' one', '-two', '+TWO', ' three']);
       assert.deepEqual(files.diffOf(dir, 'new.txt', W).hunks, [{ oldStart: 0, newStart: 1, lines: ['+fresh'] }]);
       assert.deepEqual(files.diffOf(dir, 'README.md', { kind: 'commit', sha }).hunks, [{ oldStart: 0, newStart: 1, lines: ['+hello'] }]);
       assert.deepEqual(files.diffOf(dir, 'README.md', W).hunks, []);
       assert.equal(files.diffOf(dir, '../x', W), null);
   });

   test('search by name and by text, untracked files included', () => {
       const { dir } = repo();
       assert.deepEqual(files.search(dir, 'DEEP', 'name').hits, [{ path: 'src/deep/b.md', line: null, text: null }]);
       assert.deepEqual(files.search(dir, 'two', 'text').hits, [{ path: 'src/a.js', line: 2, text: 'TWO' }]);
       assert.deepEqual(files.search(dir, 'fresh', 'text').hits, [{ path: 'new.txt', line: 1, text: 'fresh' }]);
       assert.deepEqual(files.search(dir, '   ', 'text').hits, []);
   });

   test('save: a claim stops it unless forced; binary, ignored, missing and .. are refused', () => {
       const { dir } = repo();
       const claims = [{ id: 's1', abs: path.join(dir, 'src', 'a.js') }];
       assert.deepEqual(files.saveFile(dir, 'src/a.js', 'x\n', { claims, now: 5 }), { ok: false, reason: 'claimed', by: 's1' });
       assert.equal(fs.readFileSync(path.join(dir, 'src', 'a.js'), 'utf8'), 'one\nTWO\nthree\n');
       assert.deepEqual(files.saveFile(dir, 'src/a.js', 'x\n', { claims, force: true, now: 5 }), { ok: true, savedAt: 5 });
       assert.equal(fs.readFileSync(path.join(dir, 'src', 'a.js'), 'utf8'), 'x\n');
       for (const bad of ['bin.dat', 'secret.txt', 'nope.js', '../x']) assert.deepEqual(files.saveFile(dir, bad, 'x', { claims: [] }), { ok: false, reason: 'refused' }, bad);
       assert.deepEqual(files.saveFile(dir, 'README.md', 'a'.repeat(files.FILE_MAX + 1), { claims: [] }), { ok: false, reason: 'refused' });
   });

   test('claims: every session not down, or one session by id; scope parses three ways', () => {
       const root = path.resolve('/w');
       const model = { registries: [{ root, sessions: [
           { sessionId: 's1', state: 'live', project: 'p', claims: ['src/a.js'] },
           { sessionId: 's2', state: 'down', project: '', claims: ['README.md'] },
       ] }, { root: path.resolve('/gone'), gone: true, sessions: [{ sessionId: 's3', state: 'live', claims: ['x'] }] }] };
       assert.deepEqual(files.claimList(model), [
           { id: 's1', abs: path.resolve(root, 'src/a.js') },
           { id: 's1', abs: path.resolve(root, 'p', 'src/a.js') },
       ]);
       assert.deepEqual(files.claimList(model, 's2'), [{ id: 's2', abs: path.resolve(root, 'README.md') }]);
       assert.deepEqual(files.parseScope('worktree', model), { kind: 'worktree' });
       assert.deepEqual(files.parseScope('commit:ABCD1234', model), { kind: 'commit', sha: 'ABCD1234' });
       assert.deepEqual(files.parseScope('session:s2', model), { kind: 'session', claims: files.claimList(model, 's2') });
       for (const bad of ['commit:zz', 'session:', 'head', 'commit:abc']) assert.equal(files.parseScope(bad, model), null, bad);
   });

   test('a session scope keeps only the changes that session claims', () => {
       const { dir } = repo();
       const scope = { kind: 'session', claims: [{ id: 's1', abs: path.join(dir, 'src') }] };
       assert.deepEqual(paths(files.tree(dir, { mode: 'changes', scope, path: '', claims: [] })), ['src/a.js']);
   });

   test('the write route is this machine only; the read routes and the deferred bundles need a paired device', () => {
       assert.equal(remote.policy('POST', '/station/files/write'), 'local');
       for (const p of ['/station-v2/editor.js', '/station-v2/review.js', '/station-v2/editor.css', '/station-v2/review.css', '/station/files/tree', '/station/files/read', '/station/files/diff', '/station/files/download', '/station/files/search', '/station/review.json']) {
           assert.equal(remote.policy('GET', p), 'device', p);
       }
   });
   ```

2. 跑它，看它失敗（`Cannot find module '../lib/files.js'`）。

   ```
   node --test tests/station-files.test.js
   ```

3. 寫實作。

   In `lib/files.js`, write:

   ```js
   'use strict';
   // The station's 檔案 page (docs/90-agent/plans/2026-11-19-station-redesign-design.md §4): one
   // project's files, by a posix path relative to it. The read rule is scripts/docs-health.js:80
   // readDoc's — a path the tracked list names (lib/tracked.js, untracked-but-not-ignored included),
   // never `..`, never past FILE_MAX — and a save is refused on anything that rule refuses, on a
   // binary file, and, unless forced, on a file a live session claims. scripts/station.js serves it.
   const cp = require('node:child_process');
   const fs = require('node:fs');
   const path = require('node:path');
   const { trackedFiles } = require('./tracked.js');
   const { writeAtomic } = require('./registry.js');

   const FILE_MAX = 2 * 1024 * 1024;   // the page shows a file, not a dump
   const SEARCH_MAX = 200;             // hits per search
   const PER_FILE = 5;                 // text hits per file, so one file cannot fill the list
   const SNIP = 200;                   // characters of a hit's line
   const MODES = ['changes', 'flat', 'path', 'tree'];

   // git's stdout, or null. Exit 1 is an answer for `grep` (no match), so its stdout is kept.
   function git(dir, args) {
       try {
           return cp.execFileSync('git', args, { cwd: dir, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] });
       } catch (e) {
           return e && e.status === 1 && typeof e.stdout === 'string' ? e.stdout : null;
       }
   }

   // A posix path relative to the project, or null: no backslash, no NUL, not absolute, no drive,
   // and no `..`, `.` or empty segment.
   function cleanRel(rel) {
       const s = String(rel == null ? '' : rel);
       if (!s || s.includes('\\') || s.includes('\0') || s.startsWith('/') || /^[A-Za-z]:/.test(s)) return null;
       return s.split('/').some((x) => x === '..' || x === '.' || x === '') ? null : s;
   }

   function listed(dir) {
       const got = trackedFiles(dir);
       return got ? got.files.filter((f) => !f.endsWith('/')) : [];
   }

   // The file's absolute path when the tracked list names it, else null.
   function resolveTracked(dir, rel) {
       const clean = cleanRel(rel);
       if (!clean || !listed(dir).includes(clean)) return null;
       return path.join(dir, ...clean.split('/'));
   }

   const norm = (p) => (process.platform === 'win32' ? path.resolve(p).toLowerCase() : path.resolve(p));

   // The id of the first claim that is this path or a folder above it.
   function ownerOf(claims, abs) {
       const want = norm(abs);
       for (const c of claims || []) {
           const at = norm(c.abs);
           if (want === at || want.startsWith(at + path.sep)) return c.id;
       }
       return null;
   }

   // Claims as absolute paths: every session not `down` on a registry not gone, or — with `id` —
   // that one session whatever its state. A claim is read against the root and, when the session
   // names a project, against root/project too (lib/station.js:1419 focusKey does both).
   function claimList(model, id) {
       const out = [];
       for (const r of (model && model.registries) || []) {
           if (r.gone) continue;
           for (const s of r.sessions || []) {
               if (id ? s.sessionId !== id : s.state === 'down') continue;
               for (const c of s.claims || []) {
                   out.push({ id: s.sessionId, abs: path.resolve(r.root, c) });
                   if (s.project) out.push({ id: s.sessionId, abs: path.resolve(r.root, s.project, c) });
               }
           }
       }
       return out;
   }

   function parseScope(raw, model) {
       const s = String(raw || '');
       if (s === 'worktree') return { kind: 'worktree' };
       let m = /^commit:([0-9a-fA-F]{7,40})$/.exec(s);
       if (m) return { kind: 'commit', sha: m[1] };
       m = /^session:([0-9A-Za-z-]+)$/.exec(s);
       if (m) return { kind: 'session', claims: claimList(model, m[1]) };
       return null;
   }

   // A status letter from porcelain's two columns.
   const letter = (xy) => (xy === '??' || xy.includes('A') ? 'A' : xy.includes('D') ? 'D' : xy.includes('R') ? 'R' : 'M');

   // Worktree status by path relative to `dir`: porcelain prints paths from the repository top,
   // so the prefix `dir` sits at is taken off and anything outside it dropped.
   function statusOf(dir) {
       const out = new Map();
       const prefix = (git(dir, ['rev-parse', '--show-prefix']) || '').trim();
       const text = git(dir, ['status', '--porcelain=v1', '-z', '--no-renames', '--untracked-files=all']);
       for (const rec of String(text || '').split('\0')) {
           if (rec.length < 4) continue;
           const p = rec.slice(3);
           if (!p.startsWith(prefix)) continue;
           out.set(p.slice(prefix.length), letter(rec.slice(0, 2)));
       }
       return out;
   }

   // `<add>\t<del>\t<path>` records, `-` for a binary file's counts.
   function numstat(text) {
       const out = new Map();
       for (const rec of String(text || '').split('\0')) {
           const m = /^(-|\d+)\t(-|\d+)\t([\s\S]+)$/.exec(rec.replace(/^\n/, ''));
           if (m) out.set(m[3], { add: m[1] === '-' ? null : Number(m[1]), del: m[2] === '-' ? null : Number(m[2]) });
       }
       return out;
   }

   function worktreeChanges(dir) {
       const counts = numstat(git(dir, ['diff', 'HEAD', '--numstat', '-z', '--no-renames', '--relative']));
       return [...statusOf(dir)].map(([p, status]) => Object.assign({ path: p, status }, counts.get(p) || { add: null, del: null }));
   }

   function commitChanges(dir, sha) {
       const counts = numstat(git(dir, ['show', '--format=', '--numstat', '-z', '--no-renames', '--relative', sha]));
       const parts = String(git(dir, ['show', '--format=', '--name-status', '-z', '--no-renames', '--relative', sha]) || '').split('\0').map((x) => x.replace(/^\n/, ''));
       const out = [];
       for (let i = 0; i + 1 < parts.length; i += 2) {
           if (!/^[AMDRTC]/.test(parts[i])) continue;
           const st = parts[i][0] === 'T' || parts[i][0] === 'C' ? 'M' : parts[i][0];
           out.push(Object.assign({ path: parts[i + 1], status: st }, counts.get(parts[i + 1]) || { add: null, del: null }));
       }
       return out;
   }

   const byPath = (a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
   const dirsFirst = (a, b) => (a.kind !== b.kind ? (a.kind === 'dir' ? -1 : 1) : byPath(a, b));

   // One folder's children from the flat list: each next segment once, a folder when more follows.
   function children(list, base) {
       const prefix = base ? base + '/' : '';
       const seen = new Map();
       for (const f of list) {
           if (!f.startsWith(prefix)) continue;
           const rest = f.slice(prefix.length);
           const seg = rest.split('/')[0];
           const kind = rest.includes('/') ? 'dir' : 'file';
           if (!seen.has(seg)) seen.set(seg, { path: prefix + seg, kind });
       }
       return [...seen.values()].sort(dirsFirst);
   }

   // The left column of the 檔案 page, one of four lists (index 共用介面 `GET /station/files/tree`).
   // Null for a mode it does not know or a path the rule refuses.
   function tree(dir, q) {
       const o = q || {};
       if (!MODES.includes(o.mode)) return null;
       const rel = o.path ? cleanRel(o.path) : '';
       if (rel === null) return null;
       const claims = o.claims || [];
       const entry = (e, st) => ({ path: e.path, kind: e.kind, status: e.kind === 'file' ? (st.get(e.path) || null) : null, add: null, del: null, claimedBy: ownerOf(claims, path.join(dir, ...e.path.split('/'))) });
       if (o.mode === 'changes') {
           const scope = o.scope || { kind: 'worktree' };
           let rows = scope.kind === 'commit' ? commitChanges(dir, scope.sha) : worktreeChanges(dir);
           if (scope.kind === 'session') rows = rows.filter((r) => ownerOf(scope.claims, path.join(dir, ...r.path.split('/'))));
           return { entries: rows.sort(byPath).map((r) => ({ path: r.path, kind: 'file', status: r.status, add: r.add, del: r.del, claimedBy: ownerOf(claims, path.join(dir, ...r.path.split('/'))) })) };
       }
       const list = listed(dir);
       const st = statusOf(dir);
       if (o.mode === 'flat') return { entries: list.slice().sort().map((p) => entry({ path: p, kind: 'file' }, st)) };
       if (o.mode === 'tree') return { entries: children(list, rel).map((e) => entry(e, st)) };
       const parts = rel ? rel.split('/') : [];
       const up = parts.slice(0, -1).map((_, i) => ({ path: parts.slice(0, i + 1).join('/'), kind: 'dir' }));
       const here = children(list, parts.slice(0, -1).join('/')).filter((e) => !up.some((u) => u.path === e.path));
       return { entries: up.concat(here).map((e) => entry(e, st)) };
   }

   const isBinary = (buf) => buf.subarray(0, 8000).includes(0);

   function readFile(dir, rel, claims) {
       const full = resolveTracked(dir, rel);
       if (!full) return null;
       let st;
       try { st = fs.statSync(full); } catch (e) { return null; }
       if (!st.isFile()) return null;
       const claimedBy = ownerOf(claims, full);
       if (st.size > FILE_MAX) return { path: rel, size: st.size, binary: false, tooBig: true, text: null, claimedBy };
       const buf = fs.readFileSync(full);
       const binary = isBinary(buf);
       return { path: rel, size: st.size, binary, tooBig: false, text: binary ? null : buf.toString('utf8'), claimedBy };
   }

   // The bytes for 下載, under the same rule and the same cap.
   function readRaw(dir, rel) {
       const full = resolveTracked(dir, rel);
       if (!full) return null;
       try {
           if (!fs.statSync(full).isFile() || fs.statSync(full).size > FILE_MAX) return null;
           return fs.readFileSync(full);
       } catch (e) {
           return null;
       }
   }

   // Unified diff text to hunks. `diff --git` starts a file, so its `---`/`+++` header lines are
   // outside any hunk; inside one only ' ', '+' and '-' lines are kept ('\ No newline' is not).
   function parseHunks(text) {
       const hunks = [];
       let cur = null;
       for (const raw of String(text || '').split('\n')) {
           const line = raw.replace(/\r$/, '');
           if (line.startsWith('diff --git ')) { cur = null; continue; }
           const m = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(line);
           if (m) { cur = { oldStart: Number(m[1]), newStart: Number(m[2]), lines: [] }; hunks.push(cur); continue; }
           if (cur && (line[0] === ' ' || line[0] === '+' || line[0] === '-')) cur.lines.push(line);
       }
       return hunks;
   }

   // A file's hunks in one scope. A worktree file git has no HEAD copy of is one all-added hunk;
   // a commit's file is read from history, so only the path rule applies there.
   function diffOf(dir, rel, scope) {
       const s = scope || { kind: 'worktree' };
       if (s.kind === 'commit') {
           const clean = cleanRel(rel);
           if (!clean) return null;
           return { path: clean, hunks: parseHunks(git(dir, ['show', '--format=', '--no-color', '--no-ext-diff', '-U3', '--relative', s.sha, '--', clean])) };
       }
       const full = resolveTracked(dir, rel);
       if (!full) return null;
       const text = git(dir, ['diff', 'HEAD', '--no-color', '--no-ext-diff', '-U3', '--relative', '--', rel]);
       if (text) return { path: rel, hunks: parseHunks(text) };
       if (git(dir, ['ls-files', '--cached', '--', rel])) return { path: rel, hunks: [] };
       const got = readFile(dir, rel, []);
       if (!got || got.text === null) return { path: rel, hunks: [] };
       const lines = got.text.replace(/\r?\n$/, '').split(/\r?\n/);
       return { path: rel, hunks: [{ oldStart: 0, newStart: 1, lines: lines.map((l) => '+' + l) }] };
   }

   // Name: a case-blind substring of the tracked path. Text: `git grep`, case-blind, fixed string,
   // untracked files included, binary files left out.
   function search(dir, q, kind) {
       const want = String(q || '').trim();
       const hits = [];
       if (!want) return { hits };
       if (kind === 'text') {
           const out = git(dir, ['grep', '-n', '-I', '-i', '-F', '-z', '--untracked', '--max-count', String(PER_FILE), '-e', want]) || '';
           for (const line of out.split('\n')) {
               const at = line.indexOf('\0');
               if (at < 0) continue;
               const m = /^(\d+)[:\0]([\s\S]*)$/.exec(line.slice(at + 1));
               if (!m) continue;
               hits.push({ path: line.slice(0, at), line: Number(m[1]), text: m[2].replace(/\r$/, '').slice(0, SNIP) });
               if (hits.length >= SEARCH_MAX) break;
           }
           return { hits };
       }
       const low = want.toLowerCase();
       for (const f of listed(dir).sort()) {
           if (!f.toLowerCase().includes(low)) continue;
           hits.push({ path: f, line: null, text: null });
           if (hits.length >= SEARCH_MAX) break;
       }
       return { hits };
   }

   const REFUSED = Object.freeze({ ok: false, reason: 'refused' });

   function saveFile(dir, rel, text, opts) {
       const o = opts || {};
       const full = resolveTracked(dir, rel);
       if (!full || typeof text !== 'string' || Buffer.byteLength(text) > FILE_MAX) return { ...REFUSED };
       try {
           const st = fs.statSync(full);
           if (!st.isFile() || st.size > FILE_MAX || isBinary(fs.readFileSync(full))) return { ...REFUSED };
       } catch (e) {
           return { ...REFUSED };
       }
       const by = ownerOf(o.claims, full);
       if (by && !o.force) return { ok: false, reason: 'claimed', by };
       writeAtomic(full, text);
       return { ok: true, savedAt: Number.isFinite(o.now) ? o.now : Date.now() };
   }

   module.exports = { FILE_MAX, claimList, parseScope, tree, readFile, readRaw, diffOf, search, saveFile };
   ```

   In `lib/remote.js`, replace the `LOCAL` line (`:31`) with:

   ```js
   // Never through the tailnet: the 手機遠端 card's own routes, the health probe, and the 檔案 page's
   // save — a phone only reads (station redesign design §4).
   const LOCAL = new Set(['/station/remote', '/station/remote/qr.svg', '/station/remote/code', '/station/remote/revoke', '/station/health', '/station/files/write']);
   ```

   （刪掉 `:30` 原本那行註解，換成上面兩行。）

4. 跑它，看它通過。

   ```
   node --test tests/station-files.test.js
   ```

5. Commit。

   ```
   git add lib/files.js tests/station-files.test.js lib/remote.js
   git commit -m "feat: lib/files.js — the 檔案 page's read, diff, search and save rules"
   ```

## Task 2: station.js 路由 — /station/files/*、/station/review.json 與延後 bundle

**Files:**
- Modify: `scripts/station.js:89-93` — `STATIC_V2` 加 `editor.js|review.js|editor.css|review.css`
- Modify: `scripts/station.js:737-742` — 在 `/station/doc` 路由後面插入兩段路由（約 60 行），不動其他地方
- Modify: `docs/90-agent/reference/station.md:1029-1030` — 在 `/station/suggest` 那段後面補一段說明新路由
- Read: `lib/files.js` — Task 1 的 exports
- Read: `lib/review.js` — B 組的 `reviewData(roots, opts?)`
- Read: `lib/docsearch.js` — `searchDirs(model) → Array<{ dir, pkey, name }>`
- Read: `lib/station.js` — `gather(opts)` 回 `{ registries: [{ root, gone, sessions: [{ sessionId, state, project, claims }] }] }`（`:722-783`）
- Read: `lib/registry.js` — `ensureLayout(root)`（`:286`）、`writeSession(root, id, data)`（`:366`）
- Read: `tests/station-weekly-route.test.js` — serve 測試的寫法照抄
- Test: `tests/station-review-route.test.js`

**Interfaces:**
- Consumes: `FILE_MAX`, `claimList(model, id?)`, `parseScope(raw, model)`, `tree(dir, q)`, `readFile(dir, rel, claims)`, `readRaw(dir, rel)`, `diffOf(dir, rel, scope)`, `search(dir, q, kind)`, `saveFile(dir, rel, text, opts)` from Task 1；`reviewData(roots: string[], opts?) → { tasks, versions, metrics, missing }` from group B (`lib/review.js`)
- Produces: `GET /station-v2/editor.js`、`GET /station-v2/review.js`、`GET /station-v2/editor.css`、`GET /station-v2/review.css`（同 `app.js` 的放法，型別照 `TYPES` 的副檔名，policy 照舊 device；檔不在時 404 `V2_MISSING`）、`GET /station/review.json`、`GET /station/files/tree|read|diff|download|search`、`POST /station/files/write`，形狀照 index `## 共用介面`；POST 讀 form 欄位 `nonce, project, path, text, force`（`force=1` 為真），`ok:false` 也回 200

**Dispatch:** implementer, opus, high — class architectural 的 floor（profile 的 dispatchFor 解出 opus、high）。

1. 寫失敗的測試。

   In `tests/station-review-route.test.js`, write:

   ```js
   'use strict';
   // serve's 回顧 and 檔案 routes (docs/90-agent/plans/2026-11-19-station-redesign-design.md §4, §5):
   // GET /station/review.json is lib/review.js reviewData over every registry root, asked once a visit;
   // /station/files/* answer one project of the page by its pkey, as /station/doc does.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const http = require('node:http');
   const { execFileSync } = require('node:child_process');
   const registry = require('../lib/registry.js');
   const station = require('../lib/station.js');
   const docsearch = require('../lib/docsearch.js');
   const { reviewData } = require('../lib/review.js');
   const { serve } = require('../scripts/station.js');
   const tmp = require('./tmp.js');

   function fixture() {
       const base = tmp('fankeel-files-route-');
       const cfg = path.join(base, 'cfg');
       const dir = path.join(base, 'ws');
       fs.mkdirSync(path.join(cfg, 'sessions'), { recursive: true });
       fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
       const g = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', '-c', 'core.autocrlf=false', ...a], { cwd: dir, stdio: 'ignore' });
       g('init', '-q');
       fs.writeFileSync(path.join(dir, 'src', 'a.js'), 'one\ntwo\n');
       fs.writeFileSync(path.join(dir, 'src', 'b.js'), 'bee\n');
       g('add', '-A');
       g('commit', '-q', '-m', 'first');
       registry.ensureLayout(dir);
       fs.writeFileSync(path.join(dir, 'src', 'a.js'), 'one\nTWO\n');
       return { cfg, dir };
   }
   const req = (method, url, body) => new Promise((resolve, reject) => {
       const r = http.request(url, { method, headers: body ? { 'content-type': 'application/x-www-form-urlencoded' } : {} }, (res) => {
           const chunks = [];
           res.on('data', (c) => chunks.push(c));
           res.on('end', () => { const buf = Buffer.concat(chunks); resolve({ status: res.statusCode, headers: res.headers, buf, text: buf.toString('utf8') }); });
       });
       r.on('error', reject);
       r.end(body ? new URLSearchParams(body).toString() : undefined);
   });
   async function served(fn) {
       const f = fixture();
       const s = await serve({ configDir: f.cfg, roots: [f.dir], port: 0, idleMs: 60e3, open: false });
       const model = station.gather({ configDir: f.cfg, roots: [f.dir], scan: [], cwd: f.dir });
       const pkey = (docsearch.searchDirs(model)[0] || {}).pkey;
       const roots = model.registries.filter((r) => !r.gone).map((r) => r.root);
       const data = await req('GET', s.url + 'station/station-data.js');
       const nonce = (/"nonce":"([0-9a-f]+)"/.exec(data.text) || [])[1];
       const q = (o) => new URLSearchParams(Object.assign({ project: pkey }, o)).toString();
       try {
           await fn({ s, f, pkey, roots, nonce, q });
       } finally {
           s.close();
       }
   }

   test('the deferred bundles and their css are on the closed /station-v2/ list: built they are served, unbuilt they are V2_MISSING', () => served(async ({ s }) => {
       const missing = 'no such asset: station v2 is not built (npm --prefix station-ui run build)\n';
       for (const name of ['editor.js', 'review.js', 'editor.css', 'review.css']) {
           const res = await req('GET', s.url + 'station-v2/' + name);
           if (res.status === 200) assert.match(res.headers['content-type'], name.endsWith('.css') ? /text\/css/ : /text\/javascript/, name);
           else assert.deepEqual([res.status, res.text], [404, missing], name);
       }
       const other = await req('GET', s.url + 'station-v2/other.js');
       assert.notEqual(other.text, missing, 'a name off the list never reaches the v2 asset route');
   }));

   test('review.json is reviewData over every registry root, no-store', () => served(async ({ s, roots }) => {
       const res = await req('GET', s.url + 'station/review.json');
       assert.equal(res.status, 200);
       assert.match(res.headers['content-type'], /application\/json/);
       assert.equal(res.headers['cache-control'], 'no-store');
       const body = JSON.parse(res.text);
       for (const k of ['tasks', 'versions', 'metrics', 'missing']) assert.ok(Array.isArray(body[k]), k);
       assert.deepEqual(body.tasks, JSON.parse(JSON.stringify(reviewData(roots).tasks)));
   }));

   test('tree, read, diff and search answer the project by its pkey', () => served(async ({ s, pkey, q }) => {
       assert.ok(pkey, 'the fixture root is on the page');
       const tree = JSON.parse((await req('GET', s.url + 'station/files/tree?' + q({ mode: 'changes', scope: 'worktree' }))).text);
       const a = tree.entries.find((e) => e.path === 'src/a.js');
       assert.equal(a.status, 'M');
       assert.equal(a.add, 1);
       const read = await req('GET', s.url + 'station/files/read?' + q({ path: 'src/a.js' }));
       assert.equal(read.headers['cache-control'], 'no-store');
       assert.equal(JSON.parse(read.text).text, 'one\nTWO\n');
       const diff = JSON.parse((await req('GET', s.url + 'station/files/diff?' + q({ path: 'src/a.js', scope: 'worktree' }))).text);
       assert.deepEqual(diff.hunks[0].lines, [' one', '-two', '+TWO']);
       const hits = JSON.parse((await req('GET', s.url + 'station/files/search?' + q({ q: 'bee', kind: 'text' }))).text).hits;
       assert.deepEqual(hits, [{ path: 'src/b.js', line: 1, text: 'bee' }]);
   }));

   test('refusals: unknown project 404, .. 404, bad mode or scope 400, wrong method 405', () => served(async ({ s, q }) => {
       assert.equal((await req('GET', s.url + 'station/files/read?' + q({ project: 'nope', path: 'src/a.js' }))).status, 404);
       assert.equal((await req('GET', s.url + 'station/files/read?' + q({ path: '../x' }))).status, 404);
       assert.equal((await req('GET', s.url + 'station/files/tree?' + q({ mode: 'all' }))).status, 400);
       assert.equal((await req('GET', s.url + 'station/files/tree?' + q({ mode: 'changes', scope: 'head' }))).status, 400);
       assert.equal((await req('GET', s.url + 'station/files/write?' + q({ path: 'src/a.js' }))).status, 405);
       assert.equal((await req('POST', s.url + 'station/files/read', { path: 'src/a.js' })).status, 405);
   }));

   test('download is the raw bytes as an attachment', () => served(async ({ s, q }) => {
       const res = await req('GET', s.url + 'station/files/download?' + q({ path: 'src/b.js' }));
       assert.equal(res.status, 200);
       assert.match(res.headers['content-disposition'], /^attachment; filename\*=UTF-8''b\.js$/);
       assert.deepEqual(res.buf, Buffer.from('bee\n'));
   }));

   test('write: needs the nonce, saves, and warns on a live session claim until forced', () => served(async ({ s, f, pkey, nonce }) => {
       assert.ok(nonce, 'station-data carries the nonce');
       const url = s.url + 'station/files/write';
       assert.equal((await req('POST', url, { project: pkey, path: 'src/b.js', text: 'x\n' })).status, 403);
       const ok = JSON.parse((await req('POST', url, { nonce, project: pkey, path: 'src/b.js', text: 'bee2\n' })).text);
       assert.equal(ok.ok, true);
       assert.ok(Number.isFinite(ok.savedAt));
       assert.equal(fs.readFileSync(path.join(f.dir, 'src', 'b.js'), 'utf8'), 'bee2\n');
       const iso = new Date().toISOString();
       registry.writeSession(f.dir, 'c1a1e000', { active: true, task: '改 a', stage: 'build', route: ['build'], claims: ['src/a.js'], started: iso, updated: iso, configDir: f.cfg });
       const held = await req('POST', url, { nonce, project: pkey, path: 'src/a.js', text: 'y\n' });
       assert.equal(held.status, 200);
       assert.deepEqual(JSON.parse(held.text), { ok: false, reason: 'claimed', by: 'c1a1e000' });
       const forced = JSON.parse((await req('POST', url, { nonce, project: pkey, path: 'src/a.js', text: 'y\n', force: '1' })).text);
       assert.equal(forced.ok, true);
       assert.deepEqual(JSON.parse((await req('POST', url, { nonce, project: pkey, path: '../x', text: 'y' })).text), { ok: false, reason: 'refused' });
   }));
   ```

2. 跑它，看它失敗（review 與 files 路由都回 404；`editor.js`、`editor.css` 落到最後的 404，不是 `V2_MISSING`）。

   ```
   node --test tests/station-review-route.test.js
   ```

3. 寫路由。

   In `scripts/station.js`, replace the comment and `STATIC_V2` line at `:89-93` (the `V2_ASSETS` line stays between them) so they read:

   ```js
   // Station v2 (docs/99-archive/2026-11-12-station-v2-design.md §4): the files
   // `npm --prefix station-ui run build` writes into assets/station-v2/, by name, the same closed-list
   // rule as STATIC, so nothing else under the plugin directory is reachable through /station-v2/.
   // editor.js and review.js are the 檔案 and 回顧 pages' deferred bundles, editor.css and review.css
   // their styles when the build splits them out (station redesign design §8); like app.js they need
   // a paired device through the tailnet, and the unpaired /m never loads them.
   const V2_ASSETS = path.join(PLUGIN, 'assets', 'station-v2');
   const STATIC_V2 = /^\/station-v2\/(index\.html|app\.js|app\.css|editor\.js|review\.js|editor\.css|review\.css)$/;
   ```

   Then, in `scripts/station.js`, right after the `/station/doc` route's closing `}` (`:742`), insert:

   ```js
           if (req.method === 'GET' && url.pathname === '/station/review.json') {
               // 回顧 (station redesign design §5): one row per task across every registry root
               // (lib/review.js). Asked once a visit, never in the three-second station-data poll.
               const roots = sharedModel().registries.filter((r) => !r.gone).map((r) => r.root);
               return send(200, 'application/json; charset=utf-8', JSON.stringify(require('../lib/review.js').reviewData(roots)), noStore);
           }
           // 檔案 (station redesign design §4): one project of this page — `project` is its pkey, as
           // `/station/doc` takes it — one request at a time and never in station-data. lib/files.js
           // holds the rules. `write` is in lib/remote.js LOCAL, so through the tailnet it was refused
           // with a 403 above; here it still needs the nonce like every POST.
           const filesHit = /^\/station\/files\/(tree|read|diff|download|search|write)$/.exec(url.pathname);
           if (filesHit) {
               const files = require('../lib/files.js');
               const op = filesHit[1];
               if (req.method !== (op === 'write' ? 'POST' : 'GET')) return fail(405, op === 'write' ? 'POST only' : 'GET only');
               const q = op === 'write' ? await formOf() : url.searchParams;
               if (!q) return;
               const model = sharedModel();
               const proj = docsearch.searchDirs(model).find((x) => x.pkey === (q.get('project') || ''));
               if (!proj) return fail(404, 'no such project on this page');
               const claims = files.claimList(model);
               const rel = q.get('path') || '';
               const answer = (out) => send(200, 'application/json; charset=utf-8', JSON.stringify(out), noStore);
               if (op === 'tree' || op === 'diff') {
                   const scope = files.parseScope(q.get('scope') || 'worktree', model);
                   if (!scope) return fail(400, 'scope is worktree, session:<id> or commit:<sha>');
                   if (op === 'tree') {
                       const out = files.tree(proj.dir, { mode: q.get('mode') || 'tree', scope, path: rel, claims });
                       return out ? answer(out) : fail(400, 'mode is changes, flat, path or tree; path is posix with no ..');
                   }
                   const out = files.diffOf(proj.dir, rel, scope);
                   return out ? answer(out) : fail(404, 'no such file on this page');
               }
               if (op === 'read') {
                   const out = files.readFile(proj.dir, rel, claims);
                   return out ? answer(out) : fail(404, 'no such file on this page');
               }
               if (op === 'download') {
                   const buf = files.readRaw(proj.dir, rel);
                   if (!buf) return fail(404, 'no such file on this page, or over ' + files.FILE_MAX + ' bytes');
                   return send(200, 'application/octet-stream', buf, Object.assign({ 'content-disposition': "attachment; filename*=UTF-8''" + encodeURIComponent(path.posix.basename(rel)) }, noStore));
               }
               if (op === 'search') return answer(files.search(proj.dir, q.get('q') || '', q.get('kind') === 'text' ? 'text' : 'name'));
               return answer(files.saveFile(proj.dir, rel, q.get('text') ?? '', { claims, force: q.get('force') === '1' }));
           }
   ```

4. 補參考文件。

   In `docs/90-agent/reference/station.md`, after the paragraph ending `function suggestFor(projectDir, registryRoot, configDir, now) {`).` (`:1030`), add:

   ```md

   The 檔案 and 回顧 pages load their own bundles, `/station-v2/editor.js` and `/station-v2/review.js`, and their styles `/station-v2/editor.css` and `/station-v2/review.css` when the build splits them out, from the same closed list as `app.js` (`STATIC_V2`), and read their own paths, one request at a time and never through `station-data.js`. `GET /station/review.json` is `reviewData` (`lib/review.js`) over every registry root that is not gone.
   `/station/files/*` take `project=<pkey>` — the same key `/station/doc` takes — and the rules in `lib/files.js`: a path must be posix, hold no `..`, `.` or empty segment, and be on the project's tracked list
   (`lib/tracked.js`, untracked files that are not ignored included); `FILE_MAX` (2 MB) caps what is read, downloaded or saved. `tree?mode=changes|flat|path|tree&scope=worktree|session:<id>|commit:<sha>&path=` answers
   `{ entries }` (`tree` is one folder's children, `path` the folders above a file and its siblings, `session:<id>` the worktree changes under that session's claims); `read`, `diff`, `download` and `search?q=&kind=name|text`
   (at most 200 hits) answer one file or one query, `404` for a project or path the rules refuse and `400` for a mode or scope they do not know. `POST /station/files/write` posts `nonce`, `project`, `path`, `text` and `force=1`
   to overwrite a file a session not `down` claims; it answers `200` with `{ ok: true, savedAt }`, `{ ok: false, reason: 'claimed', by }` or `{ ok: false, reason: 'refused' }`, and it is in `lib/remote.js`'s `LOCAL`, so a paired phone gets `403`.
   ```

5. 跑它，看它通過；再跑 Task 1 的測試確認沒壞。

   ```
   node --test tests/station-review-route.test.js tests/station-files.test.js tests/station-doc.test.js
   ```

6. Commit。

   ```
   git add scripts/station.js tests/station-review-route.test.js docs/90-agent/reference/station.md
   git commit -m "feat: station serves /station/files/* and /station/review.json"
   ```

## Task 3: station-ui/src/lib/files.ts — 前端呼叫檔案路由

**Files:**
- Modify: `station-ui/src/lib/files.ts` — 新檔：五支呼叫與 `downloadHref`，各回 JSON 型別
- Read: `station-ui/src/lib/fetch.ts` — `getJson<T>(url, fetchImpl?)`、`postForm(url, fields, fetchImpl?)`、`Got<T>`

**Interfaces:**
- Consumes: none（只靠 index `## 共用介面` 的 JSON 形狀，與 Task 2 不共用檔）
- Produces: `fetchTree(q: TreeQuery) → Promise<Got<{ entries: TreeEntry[] }>>`、`fetchRead(q: FileQuery) → Promise<Got<FileText>>`、`fetchDiff(q: DiffQuery) → Promise<Got<FileDiff>>`、`searchFiles(q: SearchQuery) → Promise<Got<{ hits: SearchHit[] }>>`、`writeFile(body: WriteBody) → Promise<Got<WriteResult>>`、`downloadHref(project: string, path: string): string`；型別 `FileMode`、`FileStatus`、`TreeEntry`、`FileText`、`Hunk`、`FileDiff`、`SearchHit`、`WriteBody`（含 `nonce: string`）、`WriteResult`

**Dispatch:** implementer, opus, high — class architectural 的 floor（profile 的 dispatchFor 解出 opus、high）。

1. 先確認還沒有這檔，型別檢查目前是綠的（之後要維持綠）。

   ```
   cd station-ui && npm run check
   ```

2. 寫實作。

   In `station-ui/src/lib/files.ts`, write:

   ```ts
   // station-ui/src/lib/files.ts — 檔案頁讀寫 station 的入口（scripts/station.js 的 /station/files/*，規則在 lib/files.js）。
   // 都不丟例外：回 Got<T>（fetch.ts）。project 是專案的 pkey，與 /station/doc 同一把。寫檔要帶 station-data 的 nonce；
   // 被宣告或被拒仍是 ok: true 的 Got，看 data.ok 與 data.reason。
   import { getJson, postForm, type Got } from '@/lib/fetch';

   export type FileMode = 'changes' | 'flat' | 'path' | 'tree';
   export type FileStatus = 'M' | 'A' | 'D' | 'R' | null;
   export type TreeEntry = { path: string; kind: 'file' | 'dir'; status: FileStatus; add: number | null; del: number | null; claimedBy: string | null };
   export type FileText = { path: string; size: number; binary: boolean; tooBig: boolean; text: string | null; claimedBy: string | null };
   export type Hunk = { oldStart: number; newStart: number; lines: string[] };
   export type FileDiff = { path: string; hunks: Hunk[] };
   export type SearchHit = { path: string; line: number | null; text: string | null };
   export type WriteBody = { nonce: string; project: string; path: string; text: string; force?: boolean };
   export type WriteResult = { ok: true; savedAt: number } | { ok: false; reason: 'claimed'; by: string } | { ok: false; reason: 'refused' };

   export type TreeQuery = { project: string; mode: FileMode; scope?: string; path?: string };
   export type FileQuery = { project: string; path: string };
   export type DiffQuery = { project: string; path: string; scope?: string };
   export type SearchQuery = { project: string; q: string; kind: 'name' | 'text' };

   const urlOf = (op: string, q: Record<string, string | undefined>): string => {
     const p = new URLSearchParams();
     for (const [k, v] of Object.entries(q)) if (v !== undefined && v !== '') p.set(k, v);
     return '/station/files/' + op + '?' + p.toString();
   };

   export const fetchTree = (q: TreeQuery, fetchImpl?: typeof fetch): Promise<Got<{ entries: TreeEntry[] }>> =>
     getJson(urlOf('tree', { project: q.project, mode: q.mode, scope: q.scope ?? 'worktree', path: q.path }), fetchImpl);

   export const fetchRead = (q: FileQuery, fetchImpl?: typeof fetch): Promise<Got<FileText>> =>
     getJson(urlOf('read', { project: q.project, path: q.path }), fetchImpl);

   export const fetchDiff = (q: DiffQuery, fetchImpl?: typeof fetch): Promise<Got<FileDiff>> =>
     getJson(urlOf('diff', { project: q.project, path: q.path, scope: q.scope ?? 'worktree' }), fetchImpl);

   export const searchFiles = (q: SearchQuery, fetchImpl?: typeof fetch): Promise<Got<{ hits: SearchHit[] }>> =>
     getJson(urlOf('search', { project: q.project, q: q.q, kind: q.kind }), fetchImpl);

   export const downloadHref = (project: string, path: string): string => urlOf('download', { project, path });

   export async function writeFile(body: WriteBody, fetchImpl?: typeof fetch): Promise<Got<WriteResult>> {
     const fields: Record<string, string> = { nonce: body.nonce, project: body.project, path: body.path, text: body.text };
     if (body.force) fields.force = '1';
     const got = await postForm('/station/files/write', fields, fetchImpl);
     if (!got.ok) return got;
     try {
       return { ok: true, data: JSON.parse(got.data) as WriteResult };
     } catch {
       return { ok: false, status: 200, why: 'not json' };
     }
   }
   ```

3. 型別檢查，看它通過。

   ```
   cd station-ui && npm run check
   ```

4. Commit。

   ```
   git add station-ui/src/lib/files.ts
   git commit -m "feat: station-ui files.ts — calls for the 檔案 routes"
   ```

## Coverage

| promise | task |
|---|---|
| 讀檔只許 git 追蹤的檔、不能有 `..`、有大小上限（比照 `scripts/docs-health.js:80` readDoc）；寫檔路由放進 `lib/remote.js` 的 LOCAL，配對手機一律 403。 | Task 1（規則與 LOCAL）、Task 2（路由） |
| 以任務為單位彙總（同任務多個 session 合為一筆）；版本日期取 `chore: 0.x.0 -` commit。 | Task 2（`GET /station/review.json` 路由；彙總本身是 B 組 `reviewData`） |
| 左側四種檢視：改動（工作區 vs HEAD、某 session、某 commit）／只看檔案（最近開過）／路徑（目前檔＋上層資料夾）／完整樹；搜尋檔名與內容。 | Task 1（`tree` 四種 mode、`search`；「最近開過」的篩選在前端 G 組）、Task 2、Task 3 |
| 編輯：「編輯」→ 改 → Ctrl+S 存檔；檔被另一個在跑 session 宣告時存前警告。 | Task 1（`saveFile` 回 `claimed`）、Task 2（`POST /station/files/write`）、Task 3（`writeFile`）；畫面在 G 組 |
| 不加 Electron；CodeMirror 6 與回顧圖表各自動態 import，只在用到的分頁載入。 | Task 2（只做伺服器放行：`STATIC_V2` 加 `editor.js`、`review.js`、`editor.css`、`review.css`；bundle 切分在 D、G、H、L 組） |
| 手機：session 頁「改過 N 檔」→ 清單 → 全螢幕唯讀看檔（內容／改動、行號、下載）；沒有編輯。 | Task 2（`download` 路由；寫入在 LOCAL）；畫面在 J2 組 |
