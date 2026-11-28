---
status: design-intent
task: task-20261128T145612
---

# TODO done 驗收核對 Implementation Plan

**Goal:** `lib/todo.js` 的 `close` 對寫成三段的條目只憑證據收：`accept:` 對得上、`--sha` 範圍真實且晚於條目、diff 碰到要做的又沒碰不算完成、`run:`／`measure:` 現在綠而基準紅、`user:` 的話在 harness 寫的對話紀錄裡。
**Architecture:** `close` 先判斷條目是否受驗收規則管（有 `accept:`、有 `## 驗收`、或歷史裡出現過 `accept:`），受管就呼叫 `verifyClose` 收集每條沒過的檢查，有任何一條就 throw、一行一條，什麼都不寫。三段的解析、指令執行、雜湊都用 group A 的 `lib/todolint.js`（`sections`、`runCheck`、`acceptHash`）；git 範圍、diff 檢查、基準 worktree、對話紀錄比對在 `lib/todo.js` 內。舊格式、從沒鎖過的條目照舊只驗 sha 格式，現有測試不動。使用者的話（`user:` 的引號、abandoned／measured-no-change 的條目標題）一律整段比對：在使用者打的或回答的某一則裡出現，而且前後兩端都是開頭結尾、空白或標點（`，。、！？；：,.!?;:「」『』"'()（）[]【】《》<>`），所以「回答功能改版」不算說了「回答功能」——group E 的 decision 條目 `user:` 的引號就是標題，被更長的另一句話蓋過去不能算數。
**Tech Stack:** Node >=22.13（package.json:8），`node:test`、`node:child_process` 的 `execFileSync` 呼叫 git，無新依賴。
**Spec:** [2026-11-28-todo-acceptance-design.md](2026-11-28-todo-acceptance-design.md)
**Planned at:** 259f4d72d

## Global Constraints

- Node 版本下限 `"node": ">=22.13"`（package.json:8）；不加任何依賴（CONTRIBUTING.md:41 `no new dependency`）。
- `lib/` 不 require `scripts/` 或 `hooks/`（CONTRIBUTING.md:20；lib/todo.js:13-14 同一句）。對話紀錄的找法用 `lib/detail.js` 的 `transcriptOf` 與 `lib/live.js` 的 `liveConfigDir`，不 require `scripts/conversation.js`。
- lib 檔四格縮排、`'use strict';` 開頭；tests 兩格縮排（tests/todo-close-late.test.js 的樣子）。
- 子行程：`execFileSync('git', …, { windowsHide: true, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })`（lib/todo.js:737-739 的寫法）；指令一律 argv，不經 shell。
- 測試的暫存目錄只從 `tests/tmp.js` 取（tests/tmp.js:27 `tmp(prefix)`）；套件以 `--require ./tests/subprocess-timeout.js` 跑，每個同步子行程有 120000 ms 上限（tests/subprocess-timeout.js:12）。
- commit 訊息符合 `^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`（.fankeel/profile.json `commit.format`）。
- `close(root, id, opts)` 的形狀照 index `## 共用介面`：opts 為 `{ sha, commits, session, disposition, reason, transcript }`，另保留既有的 `at`、`record`；沒過時 `err.message` 每行一條沒過的檢查；回傳 `{ id, file, done }`。
- 實作者只跑自己的測試檔，不跑全套。

## Risks

- group A 的 `sections(text)` 對 `## 要做的` 項目路徑的切法（全形括號、空白）可能和測試 body 寫法不一致 — Task 1 — 先讀 `lib/todolint.js` 的 `sections`，用它解析測試的 `BODY` 印出 `todo[0].path` 確認是 `lib/feature.js`，不是就照 A 的格式改測試 body。
- `runCheck` 在 `node --test` 底下再 spawn `node --test`，繼承 `NODE_TEST_CONTEXT` 會讓子行程改成子測試模式 — Task 2 — 測試檔第一行 `delete process.env.NODE_TEST_CONTEXT`；先跑「全部滿足被收」那一案確認 exit 0 是真的綠。
- 基準 worktree 沒有 `node_modules`，`npx vitest` 類的 `run:` 會因找不到套件而紅，不是因為改動 — Task 2 — `baseRed` 在 root 有 `node_modules` 時以 junction 連過去。
- land 的 `--sha` 可能是 merge commit — Task 1 — 範圍的 diff 一律用 `git diff <c>^ <c>`（第一個 parent），merge commit 也得到整條分支的改動；測試只用一般 commit，merge 情形由 `git diff` 語意保證。
- 「base 檢出失敗」案例靠把 `.git/worktrees` 寫成一般檔讓 `git worktree add` 失敗（Windows 上 git 實測印 `fatal: could not create leading directories of '.git/worktrees/tree': Not a directory`、exit 128）— Task 2 — 別的 git 版本若訊息不同，測試的 regex 只留 `^base: could not check out [0-9a-f]{9} — `，不要改成別的造失敗法。
- 整段比對會讓「放棄回答功能」這種標題前面緊接動詞的說法不算 — Task 2 — 這是刻意的：寧可要使用者把標題單獨說出（`回答功能 放棄`、`「回答功能」先不做`），不收被更長片語包住的子字串；拒絕訊息已說要「their words」。
- 現有測試（tests/todo-close-late.test.js、tests/record-todo-close.test.js、tests/station-todo-files.test.js、tests/phone-todos.test.js、tests/todo-check-claims.test.js、tests/todo-files.test.js、tests/todo-check-folder.test.js）用假 sha 在非 git 目錄 close 沒有三段的條目 — Task 1 — `lockedOf` 對沒有 `accept:`、沒有 `## 驗收`、git log 失敗的條目回 false，走舊路；Task 1 的「舊條目照舊」案例先跑。

## Task 1: 驗收鎖與 commit 範圍、diff 檢查

**Files:**
- Modify: `lib/todo.js` — `parse`／`serialize`／`add` 帶 `accept:` 與 done 的 `reason`、`measured`；新增 git 工具、`lockedOf`、`rangeOf`、`hunks`、`raised`、`skipped`、`workFails`、`verifyClose`（本 task 版）；`close` 改寫成先驗再寫
- Read: `lib/todolint.js` — group A 的 `sections`、`acceptHash`，形狀見 index `## 共用介面`
- Read: `tests/todo-close-late.test.js` — 舊路 close 的既有行為，不能壞
- Test: `tests/todo-done-verify.test.js`

**Interfaces:**
- Consumes: `sections(text) → { todo: [{ path, isNew, counts }], accept: [{ kind, raw, argv, op, num, path, quote }], forbid: [{ kind, path }] }`、`acceptHash(text) → string`（group A，lib/todolint.js）
- Produces: `close(root, id, { sha, commits, session, disposition, reason, transcript, at, record }) → { id, file, done }`；`parse(text).accept: string`；`add(root, { …, accept })` 寫 frontmatter `accept: <64 hex>`；`parse(text).done.reason`、`parse(text).done.measured`

**Components:** none

**Dispatch:** implementer, opus, high — architectural 類的 floor；git 範圍的祖先判斷與「歷史鎖」要推理，不只是抄。

1. Write the failing test.

   In `tests/todo-done-verify.test.js`, write:

   ```js
   'use strict';

   // todo-acceptance §4: todo.js done closes an entry written in the three
   // sections only on evidence. Design:
   // docs/90-agent/plans/2026-11-28-todo-acceptance-design.md.
   delete process.env.NODE_TEST_CONTEXT;
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { execFileSync } = require('node:child_process');

   const lib = require('../lib/todo.js');
   const { acceptHash } = require('../lib/todolint.js');
   const tmp = require('./tmp.js');

   function git(dir, args) {
     return execFileSync('git', args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
   }

   function write(dir, rel, text) {
     const file = path.join(dir, rel);
     fs.mkdirSync(path.dirname(file), { recursive: true });
     fs.writeFileSync(file, text);
   }

   function commit(dir, msg) {
     git(dir, ['add', '-A']);
     git(dir, ['commit', '-qm', msg]);
     return git(dir, ['rev-parse', 'HEAD']);
   }

   const BODY = [
     '來源：測試。',
     '',
     '## 要做的',
     '',
     '- lib/feature.js （新檔） 加 answer()',
     '',
     '## 驗收',
     '',
     '- run: node --test tests/feature.test.js',
     '- measure: count-lines lib/feature.js >= 2',
     '',
     '## 不算完成',
     '',
     '- touch: lib/keep.js',
     '- limit: tests/caps.test.js',
     '- skip: tests/old.test.js',
   ].join('\n');

   const FEATURE = "'use strict';\nfunction answer() { return 42; }\nmodule.exports = { answer };\n";
   const REAL_TEST = "const test = require('node:test');\nconst assert = require('node:assert/strict');\n"
     + "test('answer', () => { assert.equal(require('../lib/feature.js').answer(), 42); });\n";
   const SELF_TEST = "const test = require('node:test');\nconst assert = require('node:assert/strict');\n"
     + "test('answer', () => { assert.ok(true); });\n";

   // init, then a base commit with the files the 不算完成 lines name, then the
   // entry filed in a commit of its own.
   function repo(body) {
     const text = body || BODY;
     const dir = tmp('fankeel-donever-');
     git(dir, ['init', '-q']);
     git(dir, ['config', 'user.email', 'test@example.invalid']);
     git(dir, ['config', 'user.name', 'test']);
     git(dir, ['config', 'commit.gpgsign', 'false']);
     write(dir, 'README.md', 'x\n');
     const init = commit(dir, 'chore: init');
     write(dir, '.fankeel/docs.json', JSON.stringify({ buckets: [
       { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
     fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
     write(dir, 'lib/keep.js', 'module.exports = 1;\n');
     write(dir, 'tests/caps.test.js', 'const CAP = 100; // raised 11-10\n');
     write(dir, 'tests/old.test.js', "const test = require('node:test');\ntest('old', () => {});\n");
     const base = commit(dir, 'chore: base');
     const made = lib.add(dir, { label: 'x', title: '回答功能', description: '回答功能', state: 'ready',
       body: text, accept: acceptHash(text) });
     const filed = commit(dir, 'docs: file x');
     return { dir, id: made.id, file: made.file, init, base, filed };
   }

   function work(dir, files) {
     const all = Object.assign({ 'lib/feature.js': FEATURE, 'tests/feature.test.js': REAL_TEST }, files || {});
     for (const [rel, text] of Object.entries(all)) write(dir, rel, text);
     return commit(dir, 'feat: answer');
   }

   const refused = (fn, re) => assert.throws(fn, (err) => {
     assert.match(err.message, re);
     return true;
   });

   test('an entry with no accept:, no 驗收 and no git history closes as before', () => {
     const dir = tmp('fankeel-donever-legacy-');
     fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
     fs.mkdirSync(path.join(dir, 'docs', 'todo'), { recursive: true });
     fs.writeFileSync(path.join(dir, '.fankeel', 'docs.json'), JSON.stringify({ buckets: [
       { path: 'docs', role: 'reference', depth: 1 }, { path: 'docs/todo', role: 'todo' }] }));
     const made = lib.add(dir, { label: 'x', title: 'old', description: 'old', state: 'ready' });
     const shut = lib.close(dir, made.id, { sha: 'abcdef1', at: '2026-11-28' });
     assert.equal(shut.done, true);
     assert.match(fs.readFileSync(path.join(dir, made.file), 'utf8'), /sha: abcdef1/);
   });

   test('accept: round-trips through parse and serialize', () => {
     const r = repo();
     const e = lib.parse(fs.readFileSync(path.join(r.dir, r.file), 'utf8'));
     assert.equal(e.accept, acceptHash(BODY));
     assert.match(lib.serialize(e), /\naccept: [0-9a-f]{64}\n/);
   });

   test('three sections edited after accept: was written are refused', () => {
     const r = repo();
     const full = path.join(r.dir, r.file);
     fs.writeFileSync(full, fs.readFileSync(full, 'utf8').replace('- touch: lib/keep.js\n', ''));
     commit(r.dir, 'docs: loosen x');
     const sha = work(r.dir);
     refused(() => lib.close(r.dir, r.id, { sha }), /^accept: .*does not match/m);
     assert.match(fs.readFileSync(full, 'utf8'), /state: ready/, 'nothing is written on a refusal');
   });

   test('an entry that once carried accept: stays locked after both are deleted', () => {
     const r = repo();
     const full = path.join(r.dir, r.file);
     fs.writeFileSync(full, '---\nlabel: x\ntitle: 回答功能\ndescription: 回答功能\nstate: ready\n---\n\n來源：測試。\n');
     commit(r.dir, 'docs: strip x');
     refused(() => lib.close(r.dir, r.id, { sha: work(r.dir) }), /^accept: missing/m);
   });

   test('a sha that is no commit is refused', () => {
     const r = repo();
     work(r.dir);
     refused(() => lib.close(r.dir, r.id, { sha: 'deadbeef' }), /^commit deadbeef: no such commit/m);
   });

   test('a sha on a branch HEAD does not reach is refused', () => {
     const r = repo();
     git(r.dir, ['switch', '-q', '-c', 'side']);
     const sha = work(r.dir);
     git(r.dir, ['switch', '-q', '-']);
     refused(() => lib.close(r.dir, r.id, { sha }), new RegExp('^commit ' + sha.slice(0, 9) + ': not an ancestor of HEAD$', 'm'));
   });

   test('the root commit as --sha is refused: there is no base before it', () => {
     const r = repo();
     work(r.dir);
     refused(() => lib.close(r.dir, r.id, { sha: r.init }),
       new RegExp('^commit ' + r.init.slice(0, 9) + ': the range starts at the root commit', 'm'));
   });

   test('an entry never committed is refused: no commit can be later than it', () => {
     const r = repo();
     const made = lib.add(r.dir, { label: 'y', title: '另一條', description: '另一條', state: 'ready',
       body: BODY, accept: acceptHash(BODY) });
     write(r.dir, 'lib/feature.js', FEATURE);
     write(r.dir, 'tests/feature.test.js', REAL_TEST);
     git(r.dir, ['add', 'lib/feature.js', 'tests/feature.test.js']);
     git(r.dir, ['commit', '-qm', 'feat: answer']);
     const sha = git(r.dir, ['rev-parse', 'HEAD']);
     refused(() => lib.close(r.dir, made.id, { sha }), /: never committed, so no commit can be later than it$/m);
   });

   test('a sha older than the commit that filed the entry is refused', () => {
     const r = repo();
     work(r.dir);
     refused(() => lib.close(r.dir, r.id, { sha: r.base }), /not later than .*the commit that filed/);
   });

   test('a range touching no counted 要做的 path is refused', () => {
     const r = repo();
     write(r.dir, 'CHANGELOG.md', '- answer\n');
     const sha = commit(r.dir, 'docs: changelog only');
     refused(() => lib.close(r.dir, r.id, { sha }), /^要做的: the range .* changes none of lib\/feature\.js/m);
   });

   test('a range changing a touch: file is refused', () => {
     const r = repo();
     const sha = work(r.dir, { 'lib/keep.js': 'module.exports = 2;\n' });
     refused(() => lib.close(r.dir, r.id, { sha }), /^touch: lib\/keep\.js — changed by/m);
   });

   test('a range raising a number in a limit: file is refused', () => {
     const r = repo();
     const sha = work(r.dir, { 'tests/caps.test.js': 'const CAP = 200; // raised 11-28\n' });
     refused(() => lib.close(r.dir, r.id, { sha }), /^limit: tests\/caps\.test\.js — const CAP = 100/m);
   });

   test('a range adding .skip or deleting a test( in a skip: file is refused', () => {
     const r = repo();
     const sha = work(r.dir, { 'tests/old.test.js': "const test = require('node:test');\ntest.skip('old', () => {});\n" });
     refused(() => lib.close(r.dir, r.id, { sha }), /^skip: tests\/old\.test\.js — added test\.skip/m);
     const r2 = repo();
     const sha2 = work(r2.dir, { 'tests/old.test.js': "const test = require('node:test');\n" });
     refused(() => lib.close(r2.dir, r2.id, { sha: sha2 }), /^skip: tests\/old\.test\.js — removed 1 test\(\/it\( call$/m);
   });
   ```

2. Run it and watch it fail.

   ```sh
   node --test tests/todo-done-verify.test.js
   ```

   Expected: every test but the first fails — `add` drops `accept`, `parse` has no `accept`, `close` returns no `done` and closes on any sha (a side-branch sha, the root commit, an entry never committed included).

3. Write the minimal implementation.

   In `lib/todo.js`, under `const { execFileSync } = require('node:child_process');`, add:

   ```js
   const os = require('node:os');
   ```

   In `lib/todo.js`, replace `parse` and `serialize` with:

   ```js
   // `docs.frontmatter` reads `done:`'s indented fields as `done.at` and so on.
   // `accept:` is the sha256 of the three sections lint passed (lib/todolint.js
   // `acceptHash`); `done.reason` and `done.measured` are what a close without
   // a change said and measured.
   function parse(text) {
       const fm = docs.frontmatter(text) || {};
       const m = FRONT.exec(text);
       const body = (m ? text.slice(m[0].length) : text).trim();
       const done = fm['done.at'] || fm['done.sha'] || fm['done.disposition']
           ? { at: fm['done.at'] || '', sha: fm['done.sha'] || '', disposition: fm['done.disposition'] || '', session: fm['done.session'] || '',
               reason: fm['done.reason'] || '', measured: fm['done.measured'] || '' }
           : null;
       return {
           label: fm.label || '', title: fm.title || '', description: fm.description || '', state: fm.state || '',
           link: fm.link || '', group: fm.group || '', timing: fm.timing || '', stamp: fm.stamp || '',
           accept: fm.accept || '', done, body,
       };
   }

   function serialize(e) {
       const lines = ['---'];
       const put = (key, value) => {
           const v = String(value || '').replace(/\s+/g, ' ').trim();
           if (v) lines.push(key + ': ' + v);
       };
       put('label', e.label);
       put('title', e.title);
       put('description', e.description);
       put('state', e.state);
       put('link', e.link);
       put('group', e.group);
       put('timing', e.timing);
       put('stamp', e.stamp);
       put('accept', e.accept);
       if (e.done) {
           lines.push('done:');
           for (const k of ['at', 'sha', 'disposition', 'session', 'reason', 'measured']) {
               const v = String(e.done[k] || '').replace(/\s+/g, ' ').trim();
               if (v) lines.push('  ' + k + ': ' + v);
           }
       }
       lines.push('---');
       const body = String(e.body || '').trim();
       return lines.join('\n') + '\n' + (body ? '\n' + body + '\n' : '');
   }
   ```

   In `lib/todo.js`, in `add`, after the `if (fs.existsSync(full)) throw …` line, add the check, and pass `accept` into `serialize`:

   ```js
       const accept = String(fields.accept || '');
       if (accept && !ACCEPT.test(accept)) throw new Error('accept: is a 64-hex sha256, not "' + accept + '"');
       fs.writeFileSync(full, serialize({
           label: fields.label || '', title, description, state, link: fields.link || '', group: fields.group || '',
           timing: fields.timing || '', stamp: fields.stamp || '', accept, done: null, body: fields.body || '',
       }));
       return { id, file, path: full };
   ```

   (This replaces `add`'s existing `fs.writeFileSync(full, serialize({ … }));` and `return { id, file, path: full };`.)

   In `lib/todo.js`, directly above `// Closing is a state, not a deletion`, add:

   ```js
   // todo-acceptance §4 (docs/90-agent/plans/2026-11-28-todo-acceptance-design.md):
   // an entry in the three sections closes only on evidence. Every check runs,
   // every one that fails is a line of the refusal, and nothing is written.
   const ACCEPT = /^[0-9a-f]{64}$/;
   const ACCEPT_HEADING = /^## 驗收[ \t]*$/m;
   const PLUGIN_ROOT = path.resolve(__dirname, '..');
   const SKIP_ADDED = /\.skip\b|\.todo\b|\bskip:|--no-verify/;
   const TEST_CALL = /\b(?:test|it)\(/g;
   const NUMBER = /\d+(?:\.\d+)?/g;

   function git(root, args) {
       return execFileSync('git', args, { cwd: root, encoding: 'utf8', windowsHide: true,
           stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 });
   }

   function gitOk(root, args) {
       try {
           git(root, args);
           return true;
       } catch (e) {
           return false;
       }
   }

   const short = (sha) => String(sha).slice(0, 9);
   const firstLine = (err) => String((err && err.stderr) || (err && err.message) || err).trim().split(/\r?\n/)[0];
   const norm = (p) => String(p || '').replace(/\\/g, '/').replace(/^\.\//, '').replace(/\/+$/, '');
   const under = (file, p) => file === p || file.startsWith(p + '/');

   // Under the acceptance rules once it has an `accept:`, a `## 驗收`, or any
   // commit of its file ever carried an `accept:` line: deleting both from the
   // working copy does not turn a locked entry back into a legacy one.
   function lockedOf(root, file, e) {
       if (e.accept || ACCEPT_HEADING.test(e.body)) return true;
       try {
           return git(root, ['log', '--format=%H', '-G', '^accept: [0-9a-f]{64}', '--', file]).trim() !== '';
       } catch (err) {
           return false;
       }
   }

   // The commits a close names, oldest first; `base` is the first parent of the
   // oldest, and `paths` every file the range changed with its status letter.
   // Each diff is `<c>^ <c>`, so a merge commit counts as its whole branch.
   function rangeOf(root, file, sha, commits) {
       const fails = [];
       const named = Array.from(new Set([sha].concat(commits || []).map((s) => String(s || '').trim()).filter(Boolean)));
       const full = [];
       for (const n of named) {
           if (!SHA.test(n)) {
               fails.push('commit ' + n + ': not a commit sha');
               continue;
           }
           if (!gitOk(root, ['cat-file', '-e', n + '^{commit}'])) {
               fails.push('commit ' + n + ': no such commit (git cat-file -e ' + n + '^{commit} failed)');
               continue;
           }
           const id = git(root, ['rev-parse', n + '^{commit}']).trim();
           if (!gitOk(root, ['merge-base', '--is-ancestor', id, 'HEAD'])) {
               fails.push('commit ' + short(id) + ': not an ancestor of HEAD');
               continue;
           }
           full.push(id);
       }
       if (fails.length || !full.length) return { fails: fails.length ? fails : ['--sha <commit> is required: the durable link to the work'] };
       const depth = new Map(full.map((id) => [id, Number(git(root, ['rev-list', '--count', id]).trim())]));
       full.sort((a, b) => depth.get(a) - depth.get(b));
       const start = full[0];
       if (!gitOk(root, ['cat-file', '-e', start + '^{commit}^'])) {
           return { fails: ['commit ' + short(start) + ': the range starts at the root commit, so there is no base to check against'] };
       }
       const base = git(root, ['rev-parse', start + '^']).trim();
       const filedBy = git(root, ['log', '--format=%H', '--diff-filter=A', '--', file]).trim().split(/\r?\n/).filter(Boolean);
       const first = filedBy[filedBy.length - 1];
       if (!first) return { fails: [file + ': never committed, so no commit can be later than it'] };
       if (first === start || !gitOk(root, ['merge-base', '--is-ancestor', first, start])) {
           fails.push('commit ' + short(start) + ': not later than ' + short(first) + ', the commit that filed ' + file);
       }
       const paths = new Map();
       for (const id of full) {
           for (const line of git(root, ['diff', '--name-status', '--no-renames', id + '^', id]).split(/\r?\n/)) {
               const m = /^([A-Z])\d*\t(.+)$/.exec(line);
               if (m) paths.set(norm(m[2]), m[1]);
           }
       }
       return { fails, commits: full, start, base, paths };
   }

   // One commit's change to one file as -U0 hunks, removed and added lines apart.
   function hunks(root, id, file) {
       const out = [];
       let h = null;
       for (const line of git(root, ['diff', '-U0', '--no-color', '--no-renames', id + '^', id, '--', file]).split(/\r?\n/)) {
           if (line.startsWith('@@')) {
               h = { removed: [], added: [] };
               out.push(h);
           } else if (h && line.startsWith('-')) h.removed.push(line.slice(1));
           else if (h && line.startsWith('+')) h.added.push(line.slice(1));
       }
       return out;
   }

   // limit: within a hunk the i-th removed line pairs with the i-th added one,
   // and a number that grew in the same place is a raise.
   function raised(list) {
       const nums = (s) => (s.match(NUMBER) || []).map(Number);
       const out = [];
       for (const h of list) {
           for (let i = 0; i < Math.min(h.removed.length, h.added.length); i++) {
               const was = nums(h.removed[i]);
               const now = nums(h.added[i]);
               if (now.some((x, j) => j < was.length && x > was[j])) out.push(h.removed[i].trim() + ' → ' + h.added[i].trim());
           }
       }
       return out;
   }

   // skip: an added .skip / .todo / skip: / --no-verify, or fewer test( and it(
   // calls than before.
   function skipped(list) {
       const out = [];
       const calls = (lines) => lines.reduce((s, l) => s + (l.match(TEST_CALL) || []).length, 0);
       let lost = 0;
       for (const h of list) {
           for (const a of h.added) if (SKIP_ADDED.test(a)) out.push('added ' + a.trim());
           lost += calls(h.removed) - calls(h.added);
       }
       if (lost > 0) out.push('removed ' + lost + ' test(/it( call' + (lost === 1 ? '' : 's'));
       return out;
   }

   // 要做的 has to be touched; touch:, limit: and skip: must not be.
   function workFails(root, range, sec) {
       const fails = [];
       const changed = Array.from(range.paths.keys());
       const counted = sec.todo.filter((t) => t.counts).map((t) => norm(t.path));
       if (!changed.some((f) => counted.some((p) => under(f, p)))) {
           fails.push('要做的: the range ' + range.commits.map(short).join(',') + ' changes none of '
               + (counted.length ? counted.join(', ') : '(no path that counts)'));
       }
       for (const f of sec.forbid) {
           const p = norm(f.path);
           const hit = range.commits.filter((id) => git(root, ['diff', '--name-only', '--no-renames', id + '^', id, '--', p]).trim() !== '');
           if (!hit.length) continue;
           if (f.kind === 'touch') {
               fails.push('touch: ' + p + ' — changed by ' + hit.map(short).join(','));
               continue;
           }
           const list = [].concat(...hit.map((id) => hunks(root, id, p)));
           for (const x of (f.kind === 'limit' ? raised(list) : skipped(list))) fails.push(f.kind + ': ' + p + ' — ' + x);
       }
       return fails;
   }

   // Every check a locked entry's close runs; Task 2 of the plan adds run:,
   // measure:, the base and the transcript.
   function verifyClose(root, file, e, o, disposition) {
       const { sections, acceptHash } = require('./todolint.js');
       const fails = [];
       if (!ACCEPT.test(e.accept)) fails.push('accept: missing — file the entry through todo.js new or rewrite');
       else if (acceptHash(e.body) !== e.accept) {
           fails.push('accept: ' + e.accept.slice(0, 12) + '… does not match the three sections — they changed after lint; use todo.js rewrite');
       }
       const sec = sections(e.body);
       const range = rangeOf(root, file, o.sha, o.commits);
       fails.push(...range.fails);
       if (disposition === 'done' && range.commits) fails.push(...workFails(root, range, sec));
       return { fails, measured: '' };
   }
   ```

   In `lib/todo.js`, replace `close` with:

   ```js
   // Closing is a state, not a deletion: the file stays, with the commit that
   // closed it and, where known, the session. A locked entry (`lockedOf`) is
   // closed only when `verifyClose` finds nothing; its refusal is one line per
   // check that failed.
   function close(root, id, opts) {
       const folder = folderOf(root);
       if (!folder) throw new Error('no todo folder under ' + root);
       const file = folder + '/' + id + '.md';
       const full = path.join(root, file);
       let text;
       try {
           text = fs.readFileSync(full, 'utf8');
       } catch (e) {
           throw new Error('no entry ' + id + ' in ' + folder);
       }
       const e = parse(text);
       const o = opts || {};
       const hasRecord = typeof o.record === 'string' && o.record.trim() !== '';
       const wasDone = e.state === 'done';
       if (wasDone) {
           if (!hasRecord) throw new Error(id + ' is already done');
           if (recordOf(e.body)) throw new Error(id + ' is already done and already has a 完成紀錄');
       }
       if (!SHA.test(String(o.sha || ''))) throw new Error('--sha <commit> is required: the durable link to the work');
       const disposition = o.disposition || 'done';
       if (!DISPOSITIONS.includes(disposition)) throw new Error('disposition is one of ' + DISPOSITIONS.join(', '));
       let measured = '';
       if (!wasDone && lockedOf(root, file, e)) {
           const v = verifyClose(root, file, e, o, disposition);
           if (v.fails.length) throw new Error(v.fails.join('\n'));
           measured = v.measured;
       }
       if (!wasDone) {
           e.state = 'done';
           e.done = { at: o.at || isoDay(Date.now()), sha: o.sha, disposition, session: o.session || '',
               reason: o.reason || '', measured };
       }
       if (hasRecord) {
           const commits = (Array.isArray(o.commits) && o.commits.length ? o.commits : [o.sha]);
           for (const s of commits) if (!SHA.test(String(s))) throw new Error('--commits entry is not a commit sha: ' + s);
           e.body = (e.body ? e.body + '\n\n' : '') + DONE_HEADING + '\n\n' + o.record.trim() + '\n\n' + commits.map((s) => '- commit ' + s).join('\n');
       }
       fs.writeFileSync(full, serialize(e));
       return { id, file, done: !wasDone };
   }
   ```

4. Run it and watch it pass.

   ```sh
   node --test tests/todo-done-verify.test.js tests/todo-close-late.test.js
   ```

   Expected: all pass; todo-close-late's four cases still pass on the legacy path.

5. Commit.

   ```sh
   git add lib/todo.js tests/todo-done-verify.test.js
   git commit -m "feat(todo): done checks accept:, the commit range and 不算完成"
   ```

## Task 2: 驗收實跑、基準要紅、對話紀錄裡的使用者的話

**Files:**
- Modify: `lib/todo.js` — 新增 `acceptFails`、`baseRed`、`heardIn`、`heard`、`transcriptFor`；`verifyClose` 換成完整版
- Read: `lib/todolint.js` — `runCheck`、`sections`、`acceptHash`
- Read: `lib/conversation.js` — `turnsOf(entries)`：使用者打的訊息是 `kind: 'user'` 的 turn
- Read: `lib/detail.js` — `transcriptOf(configDir, sessionId)`（lib/detail.js:842）
- Read: `lib/live.js` — `liveConfigDir()`（lib/live.js:28）
- Test: `tests/todo-done-verify.test.js`

**Interfaces:**
- Consumes: `runCheck(item, { root, plugin }) → { ok, exit, number, argv }`（group A）；`turnsOf(entries) → { turns: [{ kind, text }] }`（lib/conversation.js:34）；`transcriptOf(configDir, sessionId) → string | null`；`liveConfigDir() → string`；Task 1 的 `rangeOf`、`workFails`、`ACCEPT`、`PLUGIN_ROOT`
- Produces: `close` 的完整檢查；`done.measured` 寫成 `<argv> = <number>; …`；`heard(list, words)` 整段比對（兩端是訊息頭尾、空白或標點才算）

**Components:** none

**Dispatch:** implementer, opus, high — architectural 類的 floor；暫存 worktree 的建立與清除、對話紀錄只認 harness 寫的回答，要推理而非抄寫。

1. Write the failing test.

   In `tests/todo-done-verify.test.js`, after the last test, add:

   ```js
   // A transcript where Claude Code keeps one: <CLAUDE_CONFIG_DIR>/projects/<p>/<session>.jsonl.
   function transcript(lines) {
     const cfg = tmp('fankeel-donever-cfg-');
     process.env.CLAUDE_CONFIG_DIR = cfg;
     const session = 'sess-' + path.basename(cfg).replace(/[^a-z0-9]/gi, '').toLowerCase();
     write(cfg, 'projects/p/' + session + '.jsonl', lines.map((l) => JSON.stringify(l)).join('\n') + '\n');
     return session;
   }

   const asked = (answer) => [
     { type: 'assistant', message: { id: 'm1', model: 'claude', content: [{ type: 'tool_use', id: 'q1', name: 'AskUserQuestion',
       input: { questions: [{ question: '頁面看過了，可以嗎？' }] } }] } },
     { type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 'q1',
       content: 'User has answered your questions: "頁面看過了，可以嗎？"="' + answer + '"' }] },
       toolUseResult: { answers: { '頁面看過了，可以嗎？': answer } } },
   ];
   const typed = (text) => ({ type: 'user', message: { content: text } });

   const USER_BODY = BODY.replace('- measure: count-lines lib/feature.js >= 2',
     '- measure: count-lines lib/feature.js >= 2\n- user: docs/page.md 「頁面看過了，可以」');

   test('a run: that is red now is refused with its exit code', () => {
     const r = repo();
     const sha = work(r.dir, { 'lib/feature.js': FEATURE.replace('42', '41') });
     refused(() => lib.close(r.dir, r.id, { sha }), /^run: node --test tests\/feature\.test\.js — exit [1-9]\d*, needs 0$/m);
   });

   test('a measure: short of its bar is refused with the number it printed', () => {
     const body = BODY.replace('>= 2', '>= 50');
     const r = repo(body);
     refused(() => lib.close(r.dir, r.id, { sha: work(r.dir) }), /^measure: count-lines lib\/feature\.js — printed 3, needs >= 50$/m);
   });

   test('a run: already green on the base with only the new test file is refused', () => {
     const r = repo();
     const sha = work(r.dir, { 'tests/feature.test.js': SELF_TEST });
     refused(() => lib.close(r.dir, r.id, { sha }), /^run: node --test tests\/feature\.test\.js — green on the base/m);
     assert.equal(git(r.dir, ['worktree', 'list']).split('\n').length, 1, 'the base worktree is removed');
   });

   test('a user: quote nowhere in what the user typed or answered is refused', () => {
     const r = repo(USER_BODY);
     const sha = work(r.dir);
     const session = transcript(asked('還不行').concat([
       { type: 'assistant', message: { id: 'm2', model: 'claude', content: [{ type: 'text', text: '頁面看過了，可以' }] } }]));
     refused(() => lib.close(r.dir, r.id, { sha, session }), /^user: 「頁面看過了，可以」 \(docs\/page\.md\) — not in anything the user/m);
   });

   test('a user: quote with no session to read is refused', () => {
     const r = repo(USER_BODY);
     refused(() => lib.close(r.dir, r.id, { sha: work(r.dir) }), /^user: --session <id> is required/m);
   });

   test('a session with no transcript under the config is refused', () => {
     const r = repo(USER_BODY);
     const sha = work(r.dir);
     transcript([]);
     refused(() => lib.close(r.dir, r.id, { sha, session: 'sess-nowhere' }),
       /^user: no transcript for session sess-nowhere under .*projects$/m);
   });

   test('a user: quote inside a longer different answer is refused', () => {
     const r = repo(USER_BODY);
     const sha = work(r.dir);
     const session = transcript(asked('頁面看過了，可以再改一版'));
     refused(() => lib.close(r.dir, r.id, { sha, session }),
       /^user: 「頁面看過了，可以」 \(docs\/page\.md\) — not in anything the user/m);
   });

   test('a base that cannot be checked out is refused, not skipped', () => {
     const r = repo();
     const sha = work(r.dir);
     fs.writeFileSync(path.join(r.dir, '.git', 'worktrees'), 'x\n');
     refused(() => lib.close(r.dir, r.id, { sha }), /^base: could not check out [0-9a-f]{9} — fatal: could not create/m);
     assert.match(fs.readFileSync(path.join(r.dir, r.file), 'utf8'), /state: ready/, 'nothing is written on a refusal');
   });

   test('a transcript outside the config projects/ folder is no evidence', () => {
     const r = repo(USER_BODY);
     const sha = work(r.dir);
     transcript([]);
     const forged = path.join(r.dir, '.fankeel', 'build', 'answer.jsonl');
     write(r.dir, '.fankeel/build/answer.jsonl', JSON.stringify(typed('頁面看過了，可以')) + '\n');
     refused(() => lib.close(r.dir, r.id, { sha, transcript: forged }), /^user: .* is not under .*projects/m);
   });

   test('abandoned without the user naming the entry is refused', () => {
     const r = repo();
     const session = transcript([typed('今天先這樣')]);
     refused(() => lib.close(r.dir, r.id, { sha: r.filed, session, disposition: 'abandoned' }),
       /^abandoned: the user never named 「回答功能」/m);
   });

   test('abandoned when the title is only part of a longer phrase is refused', () => {
     const r = repo();
     write(r.dir, 'docs/note.md', 'x\n');
     const sha = commit(r.dir, 'docs: note');
     const session = transcript([typed('回答功能改版那條先放著')]);
     refused(() => lib.close(r.dir, r.id, { sha, session, disposition: 'abandoned' }),
       /^abandoned: the user never named 「回答功能」/m);
   });

   test('abandoned with the user naming the entry closes, and runs nothing', () => {
     const r = repo();
     write(r.dir, 'docs/note.md', 'x\n');
     const sha = commit(r.dir, 'docs: note');
     const session = transcript([typed('回答功能 那條放棄')]);
     const shut = lib.close(r.dir, r.id, { sha, session, disposition: 'abandoned', reason: '使用者放棄' });
     assert.equal(shut.done, true);
     const text = fs.readFileSync(path.join(r.dir, r.file), 'utf8');
     assert.match(text, /disposition: abandoned/);
     assert.match(text, /reason: 使用者放棄/);
   });

   test('measured-no-change writes the number its measure: printed', () => {
     const r = repo();
     write(r.dir, 'lib/feature.js', FEATURE);
     const sha = commit(r.dir, 'chore: measured');
     const session = transcript(asked('回答功能 量過了不用改'));
     lib.close(r.dir, r.id, { sha, session, disposition: 'measured-no-change' });
     assert.match(fs.readFileSync(path.join(r.dir, r.file), 'utf8'), /measured: count-lines lib\/feature\.js = 3/);
   });

   test('measured-no-change with no number measured is refused', () => {
     const r = repo(BODY.replace('- measure: count-lines lib/feature.js >= 2\n', ''));
     write(r.dir, 'docs/note.md', 'x\n');
     const sha = commit(r.dir, 'docs: note');
     const session = transcript(asked('回答功能 量過了不用改'));
     refused(() => lib.close(r.dir, r.id, { sha, session, disposition: 'measured-no-change' }),
       /^measured-no-change: no measure: line printed a number$/m);
   });

   test('an entry whose every check holds is closed', () => {
     const r = repo(USER_BODY);
     const sha = work(r.dir);
     const session = transcript(asked('頁面看過了，可以'));
     const shut = lib.close(r.dir, r.id, { sha, session, at: '2026-11-28' });
     assert.deepEqual(shut, { id: r.id, file: r.file, done: true });
     const text = fs.readFileSync(path.join(r.dir, r.file), 'utf8');
     assert.match(text, /state: done/);
     assert.match(text, new RegExp('sha: ' + sha));
     assert.match(text, new RegExp('session: ' + session));
   });
   ```

2. Run it and watch it fail.

   ```sh
   node --test tests/todo-done-verify.test.js
   ```

   Expected: Task 1's tests pass; the new ones fail — the run: red and measure: cases close, the base cases close (green base and failed checkout alike), user: and abandoned close with no transcript read, a missing transcript and a title inside a longer phrase close, measured-no-change with no measure: closes.

3. Write the minimal implementation.

   In `lib/todo.js`, above `function verifyClose`, add:

   ```js
   const TEST_FILE = /(^|\/)(tests?|__tests__)\/|\.(test|spec)\.[cm]?[jt]sx?$/;

   // run: green and measure: met, in the tree as it is now.
   function acceptFails(root, sec) {
       const { runCheck } = require('./todolint.js');
       const fails = [];
       for (const item of sec.accept) {
           if (item.kind !== 'run' && item.kind !== 'measure') continue;
           const r = runCheck(item, { root, plugin: PLUGIN_ROOT });
           if (r.ok) continue;
           const cmd = (r.argv && r.argv.length ? r.argv : item.argv).join(' ');
           fails.push(item.kind === 'run'
               ? 'run: ' + cmd + ' — exit ' + r.exit + ', needs 0'
               : 'measure: ' + cmd + ' — printed ' + (r.number === null ? 'no number' : r.number) + ', needs ' + item.op + ' ' + item.num);
       }
       return fails;
   }

   // 基準要紅: the base with only the range's added or changed test files laid
   // on it. A run: still green there tests nothing the range changed — the
   // assert(true) a commit adds to certify itself.
   function baseRed(root, range, runs) {
       const { runCheck } = require('./todolint.js');
       if (!runs.length) return [];
       const fails = [];
       const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'fankeel-todo-base-'));
       const tree = path.join(scratch, 'tree');
       try {
           git(root, ['worktree', 'add', '--detach', '--quiet', tree, range.base]);
           for (const [p, status] of range.paths) {
               if (status === 'D' || !TEST_FILE.test(p)) continue;
               const src = path.join(root, p);
               if (!fs.existsSync(src)) continue;
               fs.mkdirSync(path.dirname(path.join(tree, p)), { recursive: true });
               fs.copyFileSync(src, path.join(tree, p));
           }
           const modules = path.join(root, 'node_modules');
           if (fs.existsSync(modules) && !fs.existsSync(path.join(tree, 'node_modules'))) {
               fs.symlinkSync(modules, path.join(tree, 'node_modules'), 'junction');
           }
           const plugin = path.resolve(PLUGIN_ROOT) === path.resolve(root) ? tree : PLUGIN_ROOT;
           for (const item of runs) {
               const r = runCheck(item, { root: tree, plugin });
               if (r.ok) {
                   fails.push('run: ' + (r.argv && r.argv.length ? r.argv : item.argv).join(' ') + ' — green on the base '
                       + short(range.base) + ' with only the range\'s test files, so it does not test the change');
               }
           }
       } catch (err) {
           fails.push('base: could not check out ' + short(range.base) + ' — ' + firstLine(err));
       } finally {
           try { git(root, ['worktree', 'remove', '--force', tree]); } catch (err) { /* removed below */ }
           try { fs.rmSync(scratch, { recursive: true, force: true }); } catch (err) { /* the next npm run clean */ }
           try { git(root, ['worktree', 'prune']); } catch (err) { /* nothing registered */ }
       }
       return fails;
   }

   // What the user said in one transcript: each message they typed, and each
   // AskUserQuestion answer from the `answers` map Claude Code records on the
   // tool result — never the question, the options' text Claude wrote, or a
   // subagent's lines.
   function heardIn(file) {
       const { turnsOf } = require('./conversation.js');
       const entries = [];
       for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
           if (!line.trim()) continue;
           try {
               entries.push(JSON.parse(line));
           } catch (err) { /* a torn last line */ }
       }
       const out = turnsOf(entries).turns.filter((t) => t.kind === 'user').map((t) => t.text);
       const asked = new Set();
       for (const en of entries) {
           if (!en || en.isSidechain === true || !en.message || !Array.isArray(en.message.content)) continue;
           for (const b of en.message.content) {
               if (!b) continue;
               if (en.type === 'assistant' && b.type === 'tool_use' && b.name === 'AskUserQuestion') asked.add(b.id);
               if (en.type !== 'user' || b.type !== 'tool_result' || !asked.has(b.tool_use_id)) continue;
               const map = en.toolUseResult && en.toolUseResult.answers;
               if (map && typeof map === 'object') for (const v of Object.values(map)) if (typeof v === 'string') out.push(v);
           }
       }
       return out;
   }

   // A quote or a title is heard only whole: some occurrence in one thing the
   // user said has the start or end of that message, whitespace or punctuation
   // on both sides. 「回答功能改版」 does not say 「回答功能」 — a decision
   // entry's user: quote is its title, and a longer different phrase that
   // happens to contain it is not the user's word on it.
   const flat = (s) => String(s || '').replace(/\s+/g, ' ').trim();
   const BOUND = /[\s，。、！？；：,.!?;:「」『』"'()（）\[\]【】《》<>]/;
   const edge = (ch) => ch === undefined || BOUND.test(ch);
   function heard(list, words) {
       const w = flat(words);
       if (!w) return false;
       return list.some((t) => {
           const s = flat(t);
           for (let i = s.indexOf(w); i !== -1; i = s.indexOf(w, i + 1)) {
               if (edge(s[i - 1]) && edge(s[i + w.length])) return true;
           }
           return false;
       });
   }

   // The transcript is the one Claude Code wrote under <config>/projects/:
   // a file anywhere else — .fankeel/build/, a record — is no evidence.
   function transcriptFor(o) {
       const { liveConfigDir } = require('./live.js');
       const config = liveConfigDir();
       const projects = path.resolve(config, 'projects');
       let file = o.transcript ? path.resolve(String(o.transcript)) : null;
       if (!file && o.session) file = require('./detail.js').transcriptOf(config, String(o.session));
       if (!file) {
           return { fails: [o.session
               ? 'user: no transcript for session ' + o.session + ' under ' + projects
               : 'user: --session <id> is required — user: lines and abandoned / measured-no-change are checked against that session\'s transcript'] };
       }
       const rel = path.relative(projects, file);
       if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
           return { fails: ['user: ' + file + ' is not under ' + projects + ' — only a transcript Claude Code wrote counts'] };
       }
       try {
           return { fails: [], said: heardIn(file) };
       } catch (err) {
           return { fails: ['user: cannot read ' + file + ' — ' + firstLine(err)] };
       }
   }
   ```

   In `lib/todo.js`, replace Task 1's `verifyClose` (the comment above it included) with:

   ```js
   // Every check a locked entry's close runs. `done` runs the whole of §4;
   // abandoned and measured-no-change run no run: and need the user to have
   // named the entry, and measured-no-change a measure: that printed a number.
   function verifyClose(root, file, e, o, disposition) {
       const { sections, acceptHash, runCheck } = require('./todolint.js');
       const fails = [];
       if (!ACCEPT.test(e.accept)) fails.push('accept: missing — file the entry through todo.js new or rewrite');
       else if (acceptHash(e.body) !== e.accept) {
           fails.push('accept: ' + e.accept.slice(0, 12) + '… does not match the three sections — they changed after lint; use todo.js rewrite');
       }
       const sec = sections(e.body);
       const range = rangeOf(root, file, o.sha, o.commits);
       fails.push(...range.fails);
       const users = sec.accept.filter((a) => a.kind === 'user');
       let said = null;
       if (disposition !== 'done' || users.length) {
           const t = transcriptFor(o);
           fails.push(...t.fails);
           said = t.said || null;
       }
       let measured = '';
       if (disposition === 'done') {
           if (range.commits) fails.push(...workFails(root, range, sec));
           const red = acceptFails(root, sec);
           fails.push(...red);
           if (range.commits && !red.length) fails.push(...baseRed(root, range, sec.accept.filter((a) => a.kind === 'run')));
           if (said) {
               for (const u of users) {
                   if (!heard(said, u.quote)) {
                       fails.push('user: 「' + u.quote + '」 (' + u.path + ') — not in anything the user typed or answered in '
                           + (o.session ? 'session ' + o.session : 'the transcript'));
                   }
               }
           }
       } else {
           if (said && !heard(said, e.title)) {
               fails.push(disposition + ': the user never named 「' + e.title + '」 in the transcript — closing it '
                   + (disposition === 'abandoned' ? 'as abandoned' : 'without a change') + ' needs their words');
           }
           if (disposition === 'measured-no-change') {
               const got = [];
               for (const m of sec.accept.filter((a) => a.kind === 'measure')) {
                   const r = runCheck(m, { root, plugin: PLUGIN_ROOT });
                   if (r.number !== null) got.push((r.argv && r.argv.length ? r.argv : m.argv).join(' ') + ' = ' + r.number);
               }
               if (!got.length) fails.push('measured-no-change: no measure: line printed a number');
               measured = got.join('; ');
           }
       }
       return { fails, measured };
   }
   ```

4. Run it and watch it pass.

   ```sh
   node --test tests/todo-done-verify.test.js tests/todo-close-late.test.js
   ```

   Expected: all pass; `git worktree list` in each fixture repo shows only the repo itself afterwards.

5. Commit.

   ```sh
   git add lib/todo.js tests/todo-done-verify.test.js
   git commit -m "feat(todo): done runs the acceptance, needs a red base and the user's words"
   ```

## Coverage

| promise | task |
|---|---|
| `--sha` 必須存在（`git cat-file -e <sha>^{commit}`），是 HEAD 的祖先，而且晚於這條條目第一次被 commit 的那個 commit | Task 1 |
| 範圍（`<sha>`，或 `--commits a,b,c`）的 diff 至少碰到 `## 要做的` 一個算數的路徑。 | Task 1 |
| `touch:` 點名的檔被改到、`limit:` 點名的檔有數字變大、`skip:` 點名的檔加了 skip 或刪了測試，就拒絕。 | Task 1 |
| 每條 `run:` 在目前的 tree 跑，必須綠；每條 `measure:` 的數字必須滿足比較。 | Task 2 |
| **基準要紅**：在暫存 worktree 檢出範圍起點的上一個 commit，只把範圍裡新增或修改的測試檔放上去，再跑一次 `run:`，必須紅。 | Task 2 |
| 每條 `user:` 由 `--session <id>` 找到那個 session 的對話紀錄（scripts/conversation.js 讀的同一份 transcript） | Task 2 |
| `--disposition abandoned` 與 `measured-no-change` 不跑 `run:`，但同樣要對話紀錄裡使用者的話 | Task 2 |
| 拒絕訊息逐條寫出哪一項沒過、跑的指令、exit code 或印出的數字。 | Task 1, Task 2 |
| `todo.js done` 先重算三段的 sha256，跟 `accept:` 不同就拒絕：done 前手改驗收的那份不收。 | Task 1 |
| tests/todo-done-verify.test.js（新檔），各一個被拒案例：`accept:` 對不上、sha 不存在、sha 早於條目、只碰不算數路徑、碰 `touch:` | Task 1, Task 2 — 另加：sha 不是 HEAD 的祖先、root commit、條目沒 commit 過（Task 1）；session 找不到對話紀錄、引號被更長的話包住、標題被更長的話包住、measured-no-change 沒量到數字、基準檢出失敗（Task 2） |
| verify 的 mutation：lib/todolint.js 與 close 裡每一條檢查各拿掉一次，上面對應的測試要紅；每條檢查都對到一個測試案例。 | Task 1, Task 2 — close 的每條檢查各有一個被拒案例（rangeOf 五條、workFails 三條、accept 兩條、acceptFails 兩條、baseRed 兩條、transcriptFor 三條、heard 的整段比對兩條、measured-no-change 一條）；mutation 本身由 verify 站跑 |
| land 的 record.js closeLines（scripts/record.js:211）照舊印 done 指令，但要加上 `--session` | struck — 本組不擁有 scripts/record.js；index 把 §4 末條分給 group C |
