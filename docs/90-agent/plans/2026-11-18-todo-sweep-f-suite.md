---
status: design-intent
last_verified: 2026-11-18
---

# TODO 全表盤點 F 組：suite 紅檔單跑、文件層、bench 分片 Implementation Plan

**Goal:** 紅了的整套不再整套重跑：每個紅檔在同一個 sha 各自單跑、單跑過的記成 flaky，讀活文件樹的測試移出快跑，bench 角色分片標 @slow。
**Architecture:** `lib/suite.js` 的 `retryOnce` 從「只認一個紅檔」放寬成最多 `RETRY_FILES` 個紅檔，逐檔交給新的 `runFiles` 單跑；仍紅的檔記在 `redFiles`，`suite.js --baseline` 只在 base 單跑這幾個檔。`tests/sources-doc.test.js` 的測試名帶 `@docs`，`suite.js --fast` 加 `--test-skip-pattern=@docs`，`.fankeel/suite.json` 多一層 `docs` 由 `suite.js --docs` 跑；`scripts/docs-check.js` 在樹宣告了 docs 層、沒帶 `--role` 時也以子行程跑它，紅了就 exit 1。bench 的十個 `tests/bench-role-*.test.js` 把 `roleShard` 包進名字帶 `@slow` 的 `describe`。
**Tech Stack:** Node `>=22.13`（`package.json` engines；本機 v24.21.0），`node:test` 內建 runner，零依賴。
**Spec:** [../../../.fankeel/build/task-20261117T162222/design.md](../../../.fankeel/build/task-20261117T162222/design.md)
**Planned at:** 20fa06391

本組的規格不在 design.md，而在 `docs/90-agent/todo/suite-6.md`、`suite-7.md`、`suite-8.md`、`test-24.md`（索引 F 列）。suite-6 與 suite-7 照使用者在 `.fankeel/build/task-20261117T162222/survey-answer.md` 的選擇併成一個改動：每個紅檔在同一個 sha 單跑。

## Global Constraints

- Node `>=22.13`（`package.json:7-9`）；`package.json` 沒有 dependencies，不得新增任何套件。
- `package.json` 的 `test` 與 `test:fast` 兩條字串一字不改：`tests/suite.test.js:425-426` 釘死它們，而且 `package.json` 不在本組 owns。
- `lib/` 與 `scripts/` 檔案是 `'use strict';`、4 格縮排；本組新寫的測試檔照 `tests/suite-retry.test.js` 用 2 格縮排。
- commit 標題要符合 `.fankeel/profile.json` 的 `commit.format`：`^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`。
- 測試的暫存目錄一律用 `tests/tmp.js`（`const tmp = require('./tmp.js')`），不用系統 temp。
- 會呼叫 `scripts/suite.js` 的 `main()` 的測試，在 require 它之前把 `process.env.FANKEEL_SUITE_LOCK` 指到暫存鎖並刪掉 `FANKEEL_SUITE_HELD`（照 `tests/suite.test.js:13-17`），否則會等在真的機器鎖上。
- 真的啟動一個 `node --test` 子跑的測試，名字結尾帶 ` @slow`（照 `tests/suite.test.js:41`），快跑跳過、land 的整套照跑。
- `lib/suite.js`（704 行）、`scripts/suite.js`（605 行）與 `scripts/docs-check.js`（621 行）都低於 `READ_CAP` 1500，不必寫行號區段。
- dispatch 的 floor 是 `sonnet`（profile 沒設 `dispatch.floor`，`lib/profile.js:34` 的 builtin）。
- 實作者只跑自己這個任務的測試檔；整套由 parent 跑。

## Risks

- Windows 的暫存路徑可能是 8.3 短名或大小寫不同，TAP 的 `location:` 與 `tree` 算 `path.relative` 時落到 `..`，`retryTargets` 就回 null、不重跑 — Task 1 — 它的 @slow 真跑測試先跑，`got.ok` 為 false 時印出 `failed`，再查 `location:` 與 `tree` 是否同一種寫法。
- `node --test-skip-pattern` 是否以 `describe` 的名字略過整個 suite（含裡面 `roleShard` 註冊的子測試）— Task 3 — 第 2 步直接用 `--test-skip-pattern=@slow` 跑 `tests/bench-role-reader-2.test.js`，看到 `# pass 0` 才往下做；若子測試仍跑，停下回報，因為改測試名得動 `tests/bench-judge.js`，它不在本組 owns。
- 這次只有 `tests/sources-doc.test.js` 搬出快跑。判決（`docs/90-agent/judgements/2026-11-17-suite-speed.md:80`）列的另外三個讀活文件樹、同樣常紅的測試——frontmatter path（143 次紅）、TODO 索引（117 次）與 `tests/skill-size.test.js`（SKILL 位元組上限，59 次）——這次照舊留在快跑：它們的測試檔不在本組 owns，前兩者的檔名本組也沒查出來，所以快跑仍會因它們而紅 — Task 3 — 不處理；Coverage 有一列 struck，notes 第 3 節寫了後續 TODO 該做什麼。
- `scripts/docs-check.js` 在樹宣告了 docs 層、又沒帶 `--role` 時才跑 `suite.js --docs`，所以本 repo 每次 `docs-check` 都多跑一次 `tests/sources-doc.test.js`，而且要等機器的 suite 鎖；K 組以子行程讀的 gone／moved 行不變，報告最後只多一行 `suite:` — Task 3 — 測試斷言沒有 docs 層時輸出沒有 `suite:` 行、docs 層紅時 exit 1。
- 部分紅檔單跑過時，`failed` 只留仍紅的名字，`againstBase` 與 `--check` 看到的紅變少；這是 suite-7 要的放行，但一條真的間歇性錯誤也會這樣過關（test-16 在 2026-10-21 已接受同樣的放寬）— Task 1 — 測試斷言 `flaky` 與 `redFiles` 都寫進 suite.json，看得到哪些被放過。
- 最多 `RETRY_FILES`（10）個檔在鎖內逐一單跑；一個真的壞掉、牽連十個檔的改動會多跑十次單檔 — Task 1 — 超過 10 個檔就不重跑，由測試斷言。

## Task 1: 每個紅檔在同一個 sha 各自單跑，base 比對只跑仍紅的檔

**Files:**
- Modify: `lib/suite.js` — `retryTargets`、`retryTarget` 改成它的包裝、`fileCommand`、`runFiles`、`retryOnce` 逐檔單跑並寫 `flaky`／`retriedFiles`／`redFiles`；`recordBaseline` 記 `files`；檔頭說明與 exports
- Modify: `scripts/suite.js` — `baselineRun` 在記錄仍紅於某幾個檔時只在 base 單跑那幾個檔；結果行寫出重跑了哪些檔；檔頭說明
- Test: `tests/suite-retry.test.js` — 第 54 行的測試名與 61-67 行：兩個紅檔現在各自單跑、整套轉綠
- Read: `tests/suite.test.js` — `repo()`、`main()` 與暫存鎖的寫法
- Read: `lib/registry.js` — `writeSession(root, id, data)`
- Test: `tests/suite-retry-files.test.js`

**Interfaces:**
- Consumes: none
- Produces: `RETRY_FILES = 10`；`retryTargets(result, tree) → [{ file, names }] | null`；`fileCommand(command: string, files: string[]) → string`；`runFiles(tree, command, files, extraEnv = {}, opts = {}, run = runSuite) → { sha, at, command, files, pass, fail, failed, ok, ms, stdout, each: boolean[] }`；`retryOnce` 的結果多 `retriedFiles: string[]`、`flaky: string[]`，仍有紅時多 `redFiles: string[]`；baseline 記錄多 `files?: string[]`

**Dispatch:** implementer, sonnet — 程式碼都在 plan 裡，照抄加跑測試。

1. Write the failing test. 新檔 `tests/suite-retry-files.test.js`：

   In `tests/suite-retry-files.test.js`, the whole file:

   ```js
   'use strict';
   // suite-6 + suite-7 (2026-11-18): a red run is rerun file by file — every red
   // file alone at the same sha. Files that pass alone are flaky and the run is
   // green when all do; a base comparison runs only the files still red.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { execFileSync } = require('node:child_process');
   const suite = require('../lib/suite.js');
   const registry = require('../lib/registry.js');
   const tmp = require('./tmp.js');

   // main() takes the machine lock; a scratch one keeps this file off the real one.
   process.env.FANKEEL_SUITE_LOCK = path.join(tmp('fankeel-suitelock-'), 'suite.lock');
   delete process.env.FANKEEL_SUITE_HELD;
   const { main } = require('../scripts/suite.js');

   const git = (dir, args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: dir, encoding: 'utf8' }).trim();
   const DATA = { task: 't', stage: 'verify', active: true, started: '2026-11-18T01:00:00.000Z' };
   const GREEN = "const test = require('node:test'); test('green', () => {});\n";
   const RED = (name) => "const test = require('node:test'); test('" + name + "', () => { throw new Error('no'); });\n";
   // Red on the first run in a tree, green after: the marker file is left beside it.
   const FLIP = (name) => "const fs = require('node:fs'); const path = require('node:path'); const test = require('node:test');\n"
     + "test('" + name + " flips', () => { const m = path.join(__dirname, '" + name + ".seen'); if (!fs.existsSync(m)) { fs.writeFileSync(m, ''); throw new Error('first run'); } });\n";

   // Failing leaves as node --test's tap reporter prints them, then their parent, which is not a leaf.
   function tap(points) {
     const leaves = points.map((p, i) => '    not ok ' + (i + 1) + ' - ' + p.name + '\n      ---\n      duration_ms: 1\n      type: \'test\'\n'
       + "      location: '" + p.file.replace(/\\/g, '\\\\') + ":3:1'\n      ...").join('\n');
     return '# Subtest: g\n' + leaves + '\nnot ok 1 - g\n  ---\n  type: \'suite\'\n  location: \'x.js:1:1\'\n  ...\n# pass 5\n# fail ' + points.length + '\n';
   }

   function red(points) {
     return { sha: 'a'.repeat(40), at: 'now', command: 'node --test --test-timeout=300000', pass: 5, fail: points.length, failed: points.map((p) => p.name), ok: false, ms: 100, stdout: tap(points) };
   }

   const ok = { sha: 's', ok: true, ms: 10, pass: 1, fail: 0, failed: [], stdout: '' };

   function repo(files) {
     const dir = tmp('fankeel-retry-files-');
     git(dir, ['init', '-q']);
     fs.mkdirSync(path.join(dir, '.fankeel'));
     fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'build/\n');
     fs.writeFileSync(path.join(dir, '.gitignore'), '*.seen\n');
     fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', scripts: { test: 'node --test "tests/*.test.js"' } }));
     fs.mkdirSync(path.join(dir, 'tests'));
     for (const [f, body] of Object.entries(files)) fs.writeFileSync(path.join(dir, 'tests', f), body);
     git(dir, ['add', '.']);
     git(dir, ['commit', '-qm', 'base']);
     return dir;
   }

   test('two red files that each pass alone: the run is green, both names flaky, and only those two files ran, one at a time', () => {
     const tree = tmp('fankeel-retry-files-');
     const a = path.join(tree, 'tests', 'a.test.js');
     const b = path.join(tree, 'tests', 'b.test.js');
     const calls = [];
     const got = suite.retryOnce(tree, red([{ name: 'x', file: a }, { name: 'y', file: b }]), {}, {}, (t, cmd) => { calls.push(cmd); return ok; });
     assert.equal(got.ok, true);
     assert.deepEqual(got.flaky, ['x', 'y']);
     assert.deepEqual(got.retried, ['x', 'y']);
     assert.deepEqual(got.retriedFiles, ['tests/a.test.js', 'tests/b.test.js']);
     assert.equal(got.retriedFile, 'tests/a.test.js');
     assert.equal(got.redFiles, undefined);
     assert.equal(got.ms, 120);
     assert.equal(got.stdout, '');
     assert.deepEqual(calls, [
       'node --test --test-timeout=300000 "' + path.join('tests', 'a.test.js') + '"',
       'node --test --test-timeout=300000 "' + path.join('tests', 'b.test.js') + '"',
     ]);
   });

   test('one of two red files still red alone: the run stays red with only its names, the other file is flaky', () => {
     const tree = tmp('fankeel-retry-files-');
     const a = path.join(tree, 'tests', 'a.test.js');
     const b = path.join(tree, 'tests', 'b.test.js');
     const run = (t, cmd) => (cmd.includes('b.test.js') ? { sha: 's', ok: false, ms: 1, pass: 0, fail: 2, failed: ['y', 'z'], stdout: 'not ok 1 - y\n' } : ok);
     const got = suite.retryOnce(tree, red([{ name: 'x', file: a }, { name: 'y', file: b }, { name: 'z', file: b }]), {}, {}, run);
     assert.equal(got.ok, false);
     assert.deepEqual(got.failed, ['y', 'z']);
     assert.equal(got.fail, 2);
     assert.deepEqual(got.flaky, ['x']);
     assert.deepEqual(got.redFiles, ['tests/b.test.js']);
     assert.deepEqual(got.retriedFiles, ['tests/a.test.js', 'tests/b.test.js']);
     assert.equal(got.retried, undefined);
   });

   test('more than RETRY_FILES red files are not rerun; retryTarget still answers only for one file', () => {
     const tree = tmp('fankeel-retry-files-');
     const points = Array.from({ length: suite.RETRY_FILES + 1 }, (_, i) => ({ name: 'n' + i, file: path.join(tree, 'tests', i + '.test.js') }));
     let ran = 0;
     const got = suite.retryOnce(tree, red(points), {}, {}, () => { ran++; return ok; });
     assert.equal(got.ok, false);
     assert.equal(ran, 0);
     assert.equal(suite.retryTargets(red(points), tree), null);
     assert.equal(suite.retryTargets(red(points.slice(0, 2)), tree).length, 2);
     assert.equal(suite.retryTarget(red(points.slice(0, 2)), tree), null);
   });

   test('runFiles runs each file alone and sums them; fileCommand drops trailing quoted globs', () => {
     const calls = [];
     const got = suite.runFiles('T', 'node --test "tests/*.test.js"', ['tests/a.test.js', 'tests/b.test.js'], {}, {}, (t, cmd) => {
       calls.push(cmd);
       return cmd.includes('b.test.js') ? { sha: 's', ok: false, ms: 2, pass: 0, fail: 1, failed: ['b1'], stdout: 'B' } : { ...ok, ms: 3 };
     });
     assert.deepEqual(calls, ['node --test "tests/a.test.js"', 'node --test "tests/b.test.js"']);
     assert.deepEqual({ ok: got.ok, pass: got.pass, fail: got.fail, failed: got.failed, ms: got.ms, each: got.each, files: got.files, command: got.command, stdout: got.stdout },
       { ok: false, pass: 1, fail: 1, failed: ['b1'], ms: 5, each: [true, false], files: ['tests/a.test.js', 'tests/b.test.js'], command: 'node --test "tests/*.test.js"', stdout: 'B' });
     assert.equal(suite.fileCommand('node --test --x "tests/*.test.js" "lib/*.test.js"', ['a', 'b']), 'node --test --x "a" "b"');
   });

   test('a real run red in two files that pass alone is recorded green with both flaky, and --check lets it through @slow', () => {
     const dir = repo({ 'a.test.js': FLIP('a'), 'b.test.js': FLIP('b'), 'c.test.js': GREEN });
     const got = suite.retryOnce(dir, suite.runSuite(dir, suite.testCommand(dir)), {}, {});
     assert.equal(got.ok, true, JSON.stringify(got.failed));
     assert.deepEqual([...got.flaky].sort(), ['a flips', 'b flips']);
     assert.deepEqual([...got.retriedFiles].sort(), ['tests/a.test.js', 'tests/b.test.js']);
     suite.record(dir, DATA, got);
     const rec = suite.readRecord(dir, DATA);
     assert.equal(rec.ok, true);
     assert.deepEqual([...rec.flaky].sort(), ['a flips', 'b flips']);
     assert.equal(suite.blocker(dir, DATA, dir), null);
   });

   test('--baseline after a run still red in one file runs only that file at the base, so a red elsewhere there is not inherited @slow', () => {
     const dir = repo({ 'a.test.js': RED('a red'), 'c.test.js': RED('c red') });
     const base = git(dir, ['rev-parse', 'HEAD']);
     fs.writeFileSync(path.join(dir, 'tests', 'c.test.js'), GREEN);
     git(dir, ['commit', '-qam', 'fix c']);
     registry.writeSession(dir, 'abcdef0201', { ...DATA });
     const cmd = suite.testCommand(dir);
     const now = suite.retryOnce(dir, suite.runSuite(dir, cmd), {}, {});
     assert.deepEqual(now.redFiles, ['tests/a.test.js']);
     suite.record(dir, DATA, now);
     const r = main(['--session', 'abcdef0201', '--root', dir, '--baseline', base]);
     assert.equal(r.ok, true, r.text);
     assert.match(r.text, / — only tests\/a\.test\.js/);
     const b = suite.readRecord(dir, DATA).baseline;
     assert.deepEqual(b.files, ['tests/a.test.js']);
     assert.deepEqual(b.failed, ['a red']);
     assert.equal(b.command, cmd);
     assert.deepEqual(suite.againstBase(suite.readRecord(dir, DATA), dir).fresh, []);
   });
   ```

2. Run it and watch it fail:

   ```
   node --test --test-timeout=300000 tests/suite-retry-files.test.js
   ```

   預期：`suite.retryTargets is not a function`、`suite.runFiles is not a function`，第一條的 `got.ok` 為 false。

3. Write the minimal implementation in `lib/suite.js`.

   In `lib/suite.js`, replace line 9 (the `retried` line of the header) with:

   ```js
   // plus retried (test names), retriedFile (the first file), retriedFiles and flaky where the run was red in up to RETRY_FILES files and each passed alone: ok is then true.
   // plus retriedFiles, flaky (the names that passed alone) and redFiles (the files still red alone) where some file stayed red; failed and fail then hold only those files' names.
   ```

   In `lib/suite.js`, replace lines 309-336 (the `retryTarget` comment through the end of `retryOnce`) with:

   ```js
   // test-16, widened by suite-6 and suite-7 (2026-11-18): a full run red in up
   // to RETRY_FILES test files — every failing leaf has a `location:` inside
   // `tree`, and their number is the run's own `fail` (a cancelled file or a
   // failing hook makes them differ, and then nothing is retried). One
   // { file (relative to tree), names } per file in the order its first leaf
   // failed, or null.
   const RETRY_FILES = 10;

   function retryTargets(result, tree) {
       if (result.ok || !Array.isArray(result.failed) || !result.failed.length) return null;
       const leaves = failedLeaves(result.stdout);
       if (leaves.length !== result.failed.length || leaves.length !== result.fail || leaves.some((l) => !l.file)) return null;
       const byFile = new Map();
       for (const l of leaves) {
           const rel = path.relative(tree, path.resolve(l.file));
           if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return null;
           if (!byFile.has(rel)) byFile.set(rel, []);
           byFile.get(rel).push(l.name);
       }
       if (byFile.size > RETRY_FILES) return null;
       return [...byFile].map(([file, names]) => ({ file, names }));
   }

   // The one-file answer test-16 gave: retryTargets' only target, or null.
   function retryTarget(result, tree) {
       const all = retryTargets(result, tree);
       return all && all.length === 1 ? all[0] : null;
   }

   // `command` with its trailing quoted globs dropped and `files` appended, each quoted.
   function fileCommand(command, files) {
       return command.replace(/(\s+"[^"]*\*[^"]*")+\s*$/, '') + files.map((f) => ' "' + f + '"').join('');
   }

   // Each of `files` run alone with `command` (fileCommand), one after another,
   // with the same env and lock. runSuite's shape summed — pass, fail and failed
   // only where every run gave them — plus `files` (with /), `each` (ok per
   // file, in order) and stdout the red runs' TAP joined. `run` is runSuite; a
   // test passes its own.
   function runFiles(tree, command, files, extraEnv = {}, opts = {}, run = runSuite) {
       const results = files.map((f) => run(tree, fileCommand(command, [f]), extraEnv, opts));
       const all = (k) => results.length > 0 && results.every((r) => r[k] != null);
       return {
           sha: results.length ? (results[0].sha == null ? null : results[0].sha) : headOf(tree),
           at: new Date().toISOString(),
           command,
           files: files.map((f) => f.split(path.sep).join('/')),
           pass: all('pass') ? results.reduce((n, r) => n + r.pass, 0) : null,
           fail: all('fail') ? results.reduce((n, r) => n + r.fail, 0) : null,
           failed: all('failed') ? results.flatMap((r) => r.failed) : null,
           ok: results.every((r) => r.ok),
           ms: results.reduce((n, r) => n + r.ms, 0),
           stdout: results.filter((r) => !r.ok).map((r) => r.stdout || '').join('\n'),
           each: results.map((r) => r.ok === true),
       };
   }

   // test-16 (decided 2026-10-21: accept the relaxation, a real intermittent
   // failure can pass this way), widened 2026-11-18 (suite-6, suite-7): a red
   // node --test run is run again file by file, each red file alone with the
   // same command, env and lock. All green alone: the run is recorded green,
   // `retried` and `flaky` holding the test names, `retriedFile` the first file
   // and `retriedFiles` all of them. Some still red: the run stays red, failed
   // and fail narrowed to those files' names, `flaky` the names that passed,
   // `redFiles` the files still red. No target: the first result stands.
   // `run` is runSuite; a test passes its own.
   function retryOnce(tree, result, extraEnv, opts, run = runSuite) {
       const targets = NODE_TEST.test(result.command) ? retryTargets(result, tree) : null;
       if (!targets) return result;
       const again = runFiles(tree, result.command, targets.map((t) => t.file), extraEnv, opts, run);
       const posix = (f) => f.split(path.sep).join('/');
       const passed = targets.filter((t, i) => again.each[i]);
       const still = targets.filter((t, i) => !again.each[i]);
       const retriedFiles = targets.map((t) => posix(t.file));
       const flaky = passed.flatMap((t) => t.names);
       const ms = result.ms + again.ms;
       if (!still.length) return { ...result, ok: true, retried: flaky, retriedFile: retriedFiles[0], retriedFiles, flaky, ms, stdout: '' };
       const failed = still.flatMap((t) => t.names);
       return { ...result, failed, fail: failed.length, ms, retriedFiles, flaky, redFiles: still.map((t) => posix(t.file)) };
   }
   ```

   In `lib/suite.js`, in `recordBaseline`, after the line `if (result.mine) baseline.base = 'mine@' + result.sha;` add:

   ```js
       // suite-6: a base run of only the files still red here (scripts/suite.js baselineRun) says which.
       if (Array.isArray(result.files)) baseline.files = result.files;
   ```

   In `lib/suite.js`, in the `module.exports` line, replace `retryTarget, retryOnce,` with:

   ```js
   retryTarget, retryTargets, retryOnce, fileCommand, runFiles, RETRY_FILES,
   ```

4. Write the `scripts/suite.js` half.

   In `scripts/suite.js`, replace lines 17-20 (`// A node --test run red in exactly one test file` through `// Two or more red files still fail.`) with:

   ```js
   // A node --test run red in up to ten test files is run again file by file,
   // each alone (lib/suite.js retryOnce); if every one passes, the record is
   // green, carries `retried` and `flaky`, and the line says `— retried <files>
   // alone, passed: <names>`. A file still red alone keeps the run red, its
   // names alone in `failed`, and is named in `redFiles` and on the line.
   ```

   In `scripts/suite.js`, in `baselineRun`, replace lines 399-402 (from `const ran = inCleanTree(` through the closing `}));`) with:

   ```js
       // suite-6: after a run still red in a few files, the base runs only those, each alone.
       const rec = suite.readRecord(root, data);
       const only = rec && !rec.unreadable && rec.ok === false && rec.command === command && Array.isArray(rec.redFiles) && rec.redFiles.length ? rec.redFiles : null;
       const ran = inCleanTree(tree, sha, mine ? (dir) => revertMine(dir, values.session, data.started) : null, (base) => withLock({ session: values.session, tree: base, command }, (env, held) => {
           const opts = { lock: held };
           return only ? suite.runFiles(base, command, only, env, opts) : suite.retryOnce(base, suite.runSuite(base, command, env, opts), env, opts);
       }));
   ```

   In `scripts/suite.js`, in `baselineRun`, replace the last line `return { text: 'suite: baseline ' + lineOf(result).slice('suite: '.length) + red + ' — in ' + file, ok: true };` with:

   ```js
       const scope = only ? ' — only ' + only.join(', ') : '';
       return { text: 'suite: baseline ' + lineOf(result).slice('suite: '.length) + scope + red + ' — in ' + file, ok: true };
   ```

   In `scripts/suite.js`, in `main`, replace line 590 (`const retried = result.retried ? ...`) with:

   ```js
       const files = (result.retriedFiles || []).join(', ');
       const retried = result.retried ? ' — retried ' + files + ' alone, passed: ' + result.retried.join('; ')
           : result.redFiles ? ' — retried ' + files + ' alone' + (result.flaky.length ? ', passed: ' + result.flaky.join('; ') : '') + '; still red: ' + result.redFiles.join(', ')
           : '';
   ```

5. Update the old two-file assertion in `tests/suite-retry.test.js`.

   In `tests/suite-retry.test.js`, replace line 54's test title so the line reads:

   ```js
   test('retryOnce: a file that is still red alone leaves the run red; two red files are each rerun alone', () => {
   ```

   In `tests/suite-retry.test.js`, replace lines 61-67 (`let ran = 0;` through the second `assert.equal(ran, 0);`) with:

   ```js
     let ran = 0;
     const two = suite.retryOnce(tree, red(tree, [{ name: 'x', file: a }, { name: 'y', file: b }]), {}, {}, () => { ran++; return { ok: true, ms: 1, stdout: '' }; });
     assert.equal(two.ok, true);
     assert.equal(ran, 2);
     const other = { ...red(tree, [{ name: 'x', file: a }]), command: 'make test' };
     assert.equal(suite.retryOnce(tree, other, {}, {}, () => { ran++; return { ok: true, ms: 1, stdout: '' }; }).ok, false);
     assert.equal(ran, 2);
   ```

6. Run it and watch it pass:

   ```
   node --test --test-timeout=300000 tests/suite-retry-files.test.js
   node --test --test-timeout=300000 tests/suite-retry.test.js tests/suite-baseline.test.js
   ```

   兩條都全綠。

7. Commit: `fix(suite): rerun every red file alone at the same sha, base runs only the files still red`

## Task 2: 讀活文件樹的測試移出快跑，進 suite.json 的 docs 層

**Files:**
- Modify: `lib/suite.js` — `TIERS` 多 `docs`（沒寫時同 `task` 是不可列舉的 `[]`）；`DOCS_TAG`、`skipDocs`；exports
- Modify: `scripts/suite.js` — `--fast` 的指令經 `skipDocs`；`nightly` 改成通用的 `declaredOnly(values, tier)`，新增 `--docs`；檔頭說明
- Read: `tests/suite.test.js` — `--fast` 的既有測試（:395-412）與 `repo()` 寫法
- Read: `tests/nightly-tier.test.js` — 它斷言 `decl.daily` 為 `[]`、`decl.nightly.length === 1`，本任務不能弄壞
- Read: `tests/suite-tiers.test.js` — 第 5 步跑它，`TIERS` 多一層不能弄壞它
- Read: `tests/tmp.js` — 暫存目錄
- Test: `tests/suite-docs-tier.test.js`

**Interfaces:**
- Consumes: none（與 Task 1 改同兩個檔，所以排在它之後，但不用它的名字）
- Produces: `DOCS_TAG = '@docs'`；`skipDocs(command) → command`（node --test 指令插入 `--test-skip-pattern=@docs`，其他原樣）；`declared(tree).docs: { dir, run }[]`；`node scripts/suite.js --docs [--tree <dir>] [--command "<cmd>"]` 印 `suite: <pass> pass, <fail> fail @ <sha8> (docs: not recorded)`，綠 exit 0、紅 exit 1

**Dispatch:** implementer, sonnet — 程式碼都在 plan 裡，照抄加跑測試。

1. Write the failing test. 新檔 `tests/suite-docs-tier.test.js`：

   In `tests/suite-docs-tier.test.js`, the whole file:

   ```js
   'use strict';
   // suite-8: tests that read the live docs tree carry @docs. The fast run skips
   // them; land's whole run and .fankeel/suite.json's docs tier still run them.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { execFileSync } = require('node:child_process');
   const suite = require('../lib/suite.js');
   const registry = require('../lib/registry.js');
   const tmp = require('./tmp.js');

   process.env.FANKEEL_SUITE_LOCK = path.join(tmp('fankeel-suitelock-'), 'suite.lock');
   delete process.env.FANKEEL_SUITE_HELD;
   const { main } = require('../scripts/suite.js');

   const git = (dir, args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: dir, encoding: 'utf8' }).trim();
   const DATA = { task: 't', stage: 'verify', active: true, started: '2026-11-18T02:00:00.000Z' };
   const FULL = 'node --test "tests/*.test.js"';
   const FAST = 'node --test --test-skip-pattern=@slow "tests/*.test.js"';
   const DOCS_RUN = 'node --test tests/docs.test.js';

   // One code test that passes and one docs test that is red, as a report with no sources.md row makes it.
   function project() {
     const dir = tmp('fankeel-docs-tier-');
     git(dir, ['init', '-q']);
     fs.mkdirSync(path.join(dir, '.fankeel'));
     fs.writeFileSync(path.join(dir, '.fankeel', '.gitignore'), 'build/\n');
     fs.writeFileSync(path.join(dir, '.fankeel', 'suite.json'), JSON.stringify({ docs: [{ dir: '.', run: DOCS_RUN }] }));
     fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', scripts: { test: FULL, 'test:fast': FAST } }));
     fs.mkdirSync(path.join(dir, 'tests'));
     fs.writeFileSync(path.join(dir, 'tests', 'code.test.js'), "const test = require('node:test'); test('code', () => {});\n");
     fs.writeFileSync(path.join(dir, 'tests', 'docs.test.js'), "const test = require('node:test'); test('every report has a row @docs', () => { throw new Error('unfiled report'); });\n");
     git(dir, ['add', '.']);
     git(dir, ['commit', '-qm', 'base']);
     return dir;
   }

   test('skipDocs puts the @docs skip pattern on a node --test command and leaves any other command alone', () => {
     assert.equal(suite.DOCS_TAG, '@docs');
     assert.equal(suite.skipDocs(FAST), 'node --test --test-skip-pattern=@docs --test-skip-pattern=@slow "tests/*.test.js"');
     assert.equal(suite.skipDocs('make test'), 'make test');
     assert.equal(suite.skipDocs(null), null);
   });

   test('declared reads a docs tier; with none it is [] and not enumerable, so the old shape still compares equal', () => {
     const dir = project();
     assert.deepEqual(suite.declared(dir).docs, [{ dir: '.', run: DOCS_RUN }]);
     fs.writeFileSync(path.join(dir, '.fankeel', 'suite.json'), JSON.stringify({ nightly: [] }));
     const none = suite.declared(dir);
     assert.deepEqual(none.docs, []);
     assert.deepEqual(none, { daily: [], nightly: [] });
     fs.writeFileSync(path.join(dir, '.fankeel', 'suite.json'), JSON.stringify({ docs: {} }));
     assert.deepEqual(suite.declared(dir), { error: '.fankeel/suite.json: docs is not an array' });
   });

   test('with a red docs test the fast run is green, the full run and the docs tier are red, and the fast set without the skip is red @slow', () => {
     const dir = project();
     registry.writeSession(dir, 'abcdef0301', { ...DATA });
     const fast = main(['--session', 'abcdef0301', '--root', dir, '--fast']);
     assert.equal(fast.ok, true, fast.text);
     assert.match(suite.readRecord(dir, DATA).command, /--test-skip-pattern=@docs/);
     assert.equal(suite.runSuite(dir, FAST).ok, false, 'the docs test folded back into the fast run turns it red');
     assert.equal(suite.runSuite(dir, FULL).ok, false, "land's whole run still runs the docs test");
     const docs = main(['--docs', '--tree', dir]);
     assert.equal(docs.ok, false, docs.text);
     assert.match(docs.text, / — red at \.: node --test tests\/docs\.test\.js \(docs: not recorded\)$/);
   });

   test('--docs on a tree with no docs entries says so and runs nothing', () => {
     const dir = project();
     fs.writeFileSync(path.join(dir, '.fankeel', 'suite.json'), JSON.stringify({ nightly: [] }));
     assert.deepEqual(main(['--docs', '--tree', dir]), { text: 'suite: .fankeel/suite.json has no docs entries', ok: false });
   });
   ```

2. Run it and watch it fail:

   ```
   node --test --test-timeout=300000 tests/suite-docs-tier.test.js
   ```

   預期：`suite.DOCS_TAG` 為 undefined、`declared(dir).docs` 為 undefined、`--docs` 落到「需要 --session」。

3. Write the minimal implementation in `lib/suite.js`.

   In `lib/suite.js`, after the closing `}` of `testCommand` (line 157), add:

   ```js
   // suite-8 (2026-11-18): a test that reads the live docs tree — a report with
   // no sources.md row turns it red whoever's change is running — carries
   // DOCS_TAG in its name. suite.js --fast skips it through skipDocs; the whole
   // run land makes and .fankeel/suite.json's docs tier still run it.
   const DOCS_TAG = '@docs';

   function skipDocs(command) {
       return typeof command === 'string' && NODE_TEST.test(command) ? command.replace(NODE_TEST, 'node --test --test-skip-pattern=' + DOCS_TAG) : command;
   }
   ```

   In `lib/suite.js`, replace line 165 `const TIERS = ['daily', 'nightly', 'task'];` with:

   ```js
   const TIERS = ['daily', 'nightly', 'task', 'docs'];
   ```

   In `lib/suite.js`, replace lines 189-192 (the three comment lines about the task tier and the `if (tier === 'task' && absent)` line) with:

   ```js
           // The task tier (2026-11-16 task-check design) and the docs tier
           // (suite-8) came after the other two. Unwritten each is still [], but
           // not enumerable, so a caller that compared the whole answer with
           // { daily, nightly } reads the shape it always did.
           if ((tier === 'task' || tier === 'docs') && absent) Object.defineProperty(out, tier, { value: [], enumerable: false });
   ```

   In `lib/suite.js`, in the `module.exports` line, replace `testCommand, declared,` with:

   ```js
   testCommand, DOCS_TAG, skipDocs, declared,
   ```

4. Write the `scripts/suite.js` half.

   In `scripts/suite.js`, after line 56 (`// in --tree or else the working directory.`), add:

   ```js
   // --fast also skips the tests named @docs (lib/suite.js skipDocs, suite-8):
   // they read the live docs tree, so another session's unfiled report turned
   // everyone's fast run red. --docs runs the `docs` tier of .fankeel/suite.json
   // the way --nightly runs its own — no session, no record — and land's whole
   // run still holds them.
   ```

   In `scripts/suite.js`, delete line 105 `const NIGHTLY = '.fankeel/suite.json nightly';`.

   In `scripts/suite.js`, replace lines 259-278 (the `--nightly` comment and the whole `nightly` function) with:

   ```js
   // --nightly and --docs: one tier of .fankeel/suite.json — nightly for a CI
   // schedule (the nightly CI template under assets/ci/), docs for the tests that
   // read the live docs tree (suite-8). It needs no session and writes no record —
   // land judges the whole run — and runs in --tree, else the working directory.
   // --command still wins over the file.
   function declaredOnly(values, tier) {
       if (values.tree !== undefined && typeof values.tree !== 'string') return { text: 'suite: --tree needs a directory.', ok: false };
       const tree = path.resolve(values.tree || process.cwd());
       if (!fs.existsSync(tree)) return { text: 'suite: --tree ' + values.tree + ' does not exist', ok: false };
       let decl = null;
       if (!values.command) {
           decl = suite.declared(tree);
           if (!decl) return { text: 'suite: --' + tier + ' needs .fankeel/suite.json in ' + tree, ok: false };
           if (decl.error) return { text: 'suite: ' + decl.error, ok: false };
           if (!decl[tier].length) return { text: 'suite: .fankeel/suite.json has no ' + tier + ' entries', ok: false };
       }
       const result = withLock({ tree, command: values.command || '.fankeel/suite.json ' + tier }, (env, held) => (decl
           ? suite.runDeclared(tree, tier, decl[tier], env, { lock: held })
           : suite.runSuite(tree, values.command, env, { lock: held })));
       return { text: lineOf(result) + ' (' + tier + ': not recorded)', ok: result.ok };
   }

   function nightly(values) {
       return declaredOnly(values, 'nightly');
   }
   ```

   In `scripts/suite.js`, in `main`'s `parseArgs` options (line 510), replace `nightly: { type: 'boolean' },` with:

   ```js
   nightly: { type: 'boolean' }, docs: { type: 'boolean' },
   ```

   In `scripts/suite.js`, in `main`, after `if (values.nightly) return nightly(values);` add:

   ```js
       if (values.docs) return declaredOnly(values, 'docs');
   ```

   In `scripts/suite.js`, in `main`, replace `const command = values.command || fastCmd || found;` with:

   ```js
       const command = values.command || (fast ? suite.skipDocs(fastCmd) : null) || found;
   ```

5. Run it and watch it pass:

   ```
   node --test --test-timeout=300000 tests/suite-docs-tier.test.js
   node --test --test-timeout=300000 tests/nightly-tier.test.js tests/suite-tiers.test.js tests/suite.test.js
   ```

   兩條都全綠。

6. Commit: `feat(suite): docs tier — @docs tests leave the fast run, suite.js --docs runs them`

## Task 3: 本 repo 的 sources-doc 進 docs 層、docs-check 跑 docs 層，bench 角色分片標 @slow

**Files:**
- Modify: `.fankeel/suite.json` — 加 `docs` 層，跑 `tests/sources-doc.test.js`
- Modify: `scripts/docs-check.js` — `docsTier(root)`：樹宣告了 docs 層、沒帶 `--role` 時以子行程跑 `suite.js --docs`，把它印的最後一行接在報告後，紅了 exit 1；gone／moved 的判定與輸出不變
- Test: `tests/sources-doc.test.js` — 兩條測試名結尾加 ` @docs`
- Test: `tests/suite-docs-tier.test.js` — 檔尾加兩條：docs-check 跑 docs 層（紅 exit 1、沒有 docs 層時輸出不變）；本 repo 的 docs 層跑 `tests/sources-doc.test.js`、裡面每條都帶 @docs
- Read: `tests/docs.test.js` — 以 CLI 對沒有 suite.json 的暫存 repo 跑 docs-check，輸出不能變
- Read: `tests/tmp.js` — 檔裡 `project()` 的暫存目錄
- Read: `tests/nightly-tier.test.js` — 只看 `daily` 與 `nightly`，加 `docs` 不能弄壞它
- Test: `tests/bench-role-implementer.test.js` — `roleShard` 包進 `describe('roles/implementer shard 1 of 2 @slow', …)`
- Test: `tests/bench-role-implementer-2.test.js` — 同上，shard 2 of 2
- Test: `tests/bench-role-mover.test.js` — shard 1 of 3
- Test: `tests/bench-role-mover-2.test.js` — shard 2 of 3
- Test: `tests/bench-role-mover-3.test.js` — shard 3 of 3
- Test: `tests/bench-role-mutator.test.js` — shard 1 of 3
- Test: `tests/bench-role-mutator-2.test.js` — shard 2 of 3
- Test: `tests/bench-role-mutator-3.test.js` — shard 3 of 3
- Test: `tests/bench-role-reader.test.js` — shard 1 of 2
- Test: `tests/bench-role-reader-2.test.js` — shard 2 of 2
- Test: `tests/bench-slow.test.js`
- Read: `tests/bench-judge.js` — `roleShard(role, part, parts)` 在呼叫當下註冊 `test(...)`，名字沒有 @slow；不改它
- Read: `package.json` — `test` 與 `test:fast` 的 glob 與 skip pattern

**Interfaces:**
- Consumes: `declared(tree).docs`、`DOCS_TAG`（Task 2 Produces，在 `lib/suite.js`）；CLI `node scripts/suite.js --docs --tree <dir>` 的最後一行與 exit（Task 2 Produces）
- Produces: `node scripts/docs-check.js [--root <dir>]` 在樹宣告了 docs 層、沒帶 `--role` 時，報告後多一行 `suite: … (docs: not recorded)`，docs 層紅時 exit 1；gone／moved 行不變

**Dispatch:** implementer, sonnet — 程式碼都在 plan 裡，照抄加跑測試。

1. Write the failing tests.

   In `tests/suite-docs-tier.test.js`, append at the end of the file:

   ```js

   const { spawnSync } = require('node:child_process');
   const ROOT = path.join(__dirname, '..');
   const DOCS_CHECK = path.join(ROOT, 'scripts', 'docs-check.js');

   // docs-check runs as land and the build close run it: a child process, the scratch lock inherited through process.env.
   test('docs-check runs the docs tier: red exits 1 with the suite line, green exits 0, and with no tier it prints no suite line @slow', () => {
     const dir = project();
     const check = () => spawnSync(process.execPath, [DOCS_CHECK, '--root', dir], { cwd: dir, encoding: 'utf8', windowsHide: true });
     const red = check();
     assert.equal(red.status, 1, red.stdout + red.stderr);
     assert.match(red.stdout, /^suite: .* — red at \.: node --test tests\/docs\.test\.js \(docs: not recorded\)$/m);
     assert.doesNotMatch(red.stdout, /no longer resolve/, 'the scan itself found nothing; only the docs tier is red');
     fs.writeFileSync(path.join(dir, 'tests', 'docs.test.js'), "const test = require('node:test'); test('every report has a row @docs', () => {});\n");
     const green = check();
     assert.equal(green.status, 0, green.stdout + green.stderr);
     assert.match(green.stdout, /^suite: [^\n]*\(docs: not recorded\)$/m);
     assert.doesNotMatch(green.stdout, /red at/);
     fs.writeFileSync(path.join(dir, '.fankeel', 'suite.json'), JSON.stringify({ nightly: [] }));
     const none = check();
     assert.equal(none.status, 0, none.stdout + none.stderr);
     assert.doesNotMatch(none.stdout, /^suite: /m);
   });

   test('this repository: the docs tier runs tests/sources-doc.test.js, and every test in it carries @docs', () => {
     const decl = suite.declared(ROOT);
     assert.equal(decl.docs.length, 1);
     assert.match(decl.docs[0].run, /^node --test .*tests\/sources-doc\.test\.js$/);
     const text = fs.readFileSync(path.join(ROOT, 'tests', 'sources-doc.test.js'), 'utf8');
     const names = [...text.matchAll(/^test\('((?:[^'\\]|\\.)*)'/gm)].map((m) => m[1]);
     assert.equal(names.length, 2);
     for (const n of names) assert.match(n, / @docs$/, n);
   });
   ```

   新檔 `tests/bench-slow.test.js`：

   In `tests/bench-slow.test.js`, the whole file:

   ```js
   'use strict';
   // test-24: the bench role shards (tests/bench-judge.js roleShard) sit in a
   // describe named @slow, so the fast run skips them while land's whole run
   // still runs every shard.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { spawnSync } = require('node:child_process');

   const ROOT = path.join(__dirname, '..');
   const SHARD = /require\('node:test'\)\.describe\('([^']*)', \(\) => require\('\.\/bench-judge\.js'\)\.roleShard\('(\w+)', (\d+), (\d+)\)\);/g;
   const FILES = fs.readdirSync(__dirname).filter((f) => /^bench-role-[\w-]+\.test\.js$/.test(f)).sort();

   test('every roleShard call sits in a describe named roles/<role> shard <i> of <n> @slow, one per bench-role file', () => {
     assert.equal(FILES.length, 10);
     for (const f of FILES) {
       const text = fs.readFileSync(path.join(__dirname, f), 'utf8');
       assert.equal((text.match(/roleShard\(/g) || []).length, 1, f);
       const wrapped = [...text.matchAll(SHARD)];
       assert.equal(wrapped.length, 1, f + ": roleShard is not inside require('node:test').describe('… @slow', …)");
       const [, title, role, part, parts] = wrapped[0];
       assert.equal(title, 'roles/' + role + ' shard ' + part + ' of ' + parts + ' @slow', f);
     }
   });

   test("each role's shards cover 1..n once, and npm test's glob, with no skip pattern, picks up every bench-role file", () => {
     const byRole = new Map();
     for (const f of FILES) {
       for (const [, , role, part, parts] of fs.readFileSync(path.join(__dirname, f), 'utf8').matchAll(SHARD)) {
         if (!byRole.has(role)) byRole.set(role, { parts: Number(parts), seen: [] });
         assert.equal(byRole.get(role).parts, Number(parts), role);
         byRole.get(role).seen.push(Number(part));
       }
     }
     assert.deepEqual([...byRole.keys()].sort(), ['implementer', 'mover', 'mutator', 'reader']);
     for (const [role, r] of byRole) assert.deepEqual(r.seen.sort(), Array.from({ length: r.parts }, (_, i) => i + 1), role);
     const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
     assert.match(pkg.scripts.test, /"tests\/\*\.test\.js"$/);
     assert.doesNotMatch(pkg.scripts.test, /skip-pattern/);
     assert.match(pkg.scripts['test:fast'], /--test-skip-pattern=@slow/);
   });

   test("node --test with test:fast's skip pattern runs nothing of a shard file", () => {
     const env = { ...process.env };
     delete env.NODE_TEST_CONTEXT;
     const r = spawnSync(process.execPath, ['--test', '--test-skip-pattern=@slow', '--test-reporter=tap', path.join('tests', 'bench-role-reader-2.test.js')], { cwd: ROOT, env, encoding: 'utf8', timeout: 60000, windowsHide: true });
     assert.equal(r.status, 0, r.stdout + r.stderr);
     assert.match(r.stdout, /^# pass 0$/m);
     assert.match(r.stdout, /^# fail 0$/m);
   });
   ```

2. Run it and watch it fail:

   ```
   node --test --test-timeout=300000 tests/bench-slow.test.js tests/suite-docs-tier.test.js
   ```

   預期：suite-docs-tier 只紅檔尾兩條：docs-check 那條 exit 0、沒有 `suite:` 行；本 repo 那條 `decl.docs.length` 為 0。先 grep 一次確認沒有別的測試把本 repo 的 `.fankeel/suite.json` 整份釘死：

   ```
   grep -rn "fankeel', 'suite.json'\|\.fankeel/suite\.json" tests --include=*.test.js -l
   ```

   清單裡讀 `ROOT` 的只該有 `tests/nightly-tier.test.js`，它只看 `daily` 與 `nightly`。

   bench-slow 前兩條紅（沒有 `describe`），第三條紅在 `# pass 0`（現在的分片會真的跑）。第三條若在第 4 步之後仍紅、`# pass` 大於 0，就是 Risks 第二條：`--test-skip-pattern` 沒有以 describe 名字略過子測試。停下回報，不改 `tests/bench-judge.js`。

3. Write the minimal implementation: docs-check runs the docs tier, this repo declares it with the @docs names, then each `roleShard` line becomes a `describe` named `@slow`.

   In `scripts/docs-check.js`, after line 24 (`const { parseArgs: parseArgv } = require('node:util');`) add:

   ```js
   const { spawnSync } = require('node:child_process');
   ```

   In `scripts/docs-check.js`, after the closing `}` of `parseArgs` (line 576), add:

   ```js

   // suite-8 (2026-11-18): the tests that read the live docs tree carry @docs
   // and leave suite.js --fast; .fankeel/suite.json's docs tier holds them.
   // Where the tree declares that tier, docs-check runs it through
   // `suite.js --docs` — a child, so it waits on the machine's suite lock like
   // any run — and answers its last line and whether it was green. No tier, or
   // a suite.json that does not parse, runs nothing: null.
   function docsTier(root) {
       const decl = require('../lib/suite.js').declared(root);
       if (!decl || decl.error || !decl.docs.length) return null;
       const r = spawnSync(process.execPath, [path.join(__dirname, 'suite.js'), '--docs', '--tree', root], { cwd: root, encoding: 'utf8', windowsHide: true, maxBuffer: 64 * 1024 * 1024 });
       const line = String(r.stdout || '').trim().split('\n').pop() || 'suite: --docs printed nothing (exit ' + r.status + ')';
       return { line, ok: r.status === 0 };
   }
   ```

   In `scripts/docs-check.js`, in `main`, replace lines 584-590 (from `const { root, roles, quiet } = parseArgs(argv);` through `return { text: quiet && !bad ? '' : text, code: bad ? 1 : 0 };`) with:

   ```js
       const { root, roles, quiet } = parseArgs(argv);
       const result = scan(root, roles);
       // suite-8: a --role run asks about those documents only, so it runs no tests.
       const tier = result && !roles.length ? docsTier(root) : null;
       const text = report(result) + (tier ? '\n\n' + tier.line : '');
       // Non-zero when something does not resolve or the docs tier is red, so a
       // stage rule that runs this cannot pass by not reading the output.
       const bad = !result || result.findings.length > 0 || (tier !== null && !tier.ok);
       return { text: quiet && !bad ? '' : text, code: bad ? 1 : 0 };
   ```

   In `.fankeel/suite.json`, the whole file:

   ```json
   {
     "nightly": [
       { "dir": ".", "run": "node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/nightly/drift-check.js tests/nightly/ab-build-verify-run.js" }
     ],
     "docs": [
       { "dir": ".", "run": "node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/sources-doc.test.js" }
     ]
   }
   ```

   In `tests/sources-doc.test.js`, after line 5 (`// §4, and 2026-09-15-waiting-probes.md.`) add:

   ```js
   // suite-8: both tests read the live docs tree, so their names carry @docs —
   // suite.js --fast skips them, land's whole run and suite.js --docs run them.
   ```

   In `tests/sources-doc.test.js`, replace line 13's test title so the line reads:

   ```js
   test('every top-level report has exactly one row in docs/sources.md, and every row links a report that is there @docs', () => {
   ```

   In `tests/sources-doc.test.js`, replace line 61's test title so the line reads:

   ```js
   test('every docs/ page that cites a sources.md report is in that row\'s Cited by, and every Cited by path exists @docs', () => {
   ```

   In `tests/bench-role-implementer.test.js`, replace line 12 with:

   ```js
   require('node:test').describe('roles/implementer shard 1 of 2 @slow', () => require('./bench-judge.js').roleShard('implementer', 1, 2));
   ```

   In `tests/bench-role-implementer-2.test.js`, replace line 3 with:

   ```js
   require('node:test').describe('roles/implementer shard 2 of 2 @slow', () => require('./bench-judge.js').roleShard('implementer', 2, 2));
   ```

   In `tests/bench-role-mover.test.js`, replace line 14 with:

   ```js
   require('node:test').describe('roles/mover shard 1 of 3 @slow', () => require('./bench-judge.js').roleShard('mover', 1, 3));
   ```

   In `tests/bench-role-mover-2.test.js`, replace line 3 with:

   ```js
   require('node:test').describe('roles/mover shard 2 of 3 @slow', () => require('./bench-judge.js').roleShard('mover', 2, 3));
   ```

   In `tests/bench-role-mover-3.test.js`, replace line 3 with:

   ```js
   require('node:test').describe('roles/mover shard 3 of 3 @slow', () => require('./bench-judge.js').roleShard('mover', 3, 3));
   ```

   In `tests/bench-role-mutator.test.js`, replace line 12 with:

   ```js
   require('node:test').describe('roles/mutator shard 1 of 3 @slow', () => require('./bench-judge.js').roleShard('mutator', 1, 3));
   ```

   In `tests/bench-role-mutator-2.test.js`, replace line 3 with:

   ```js
   require('node:test').describe('roles/mutator shard 2 of 3 @slow', () => require('./bench-judge.js').roleShard('mutator', 2, 3));
   ```

   In `tests/bench-role-mutator-3.test.js`, replace line 3 with:

   ```js
   require('node:test').describe('roles/mutator shard 3 of 3 @slow', () => require('./bench-judge.js').roleShard('mutator', 3, 3));
   ```

   In `tests/bench-role-reader.test.js`, replace line 13 with:

   ```js
   require('node:test').describe('roles/reader shard 1 of 2 @slow', () => require('./bench-judge.js').roleShard('reader', 1, 2));
   ```

   In `tests/bench-role-reader-2.test.js`, replace line 3 with:

   ```js
   require('node:test').describe('roles/reader shard 2 of 2 @slow', () => require('./bench-judge.js').roleShard('reader', 2, 2));
   ```

4. Run it and watch it pass:

   ```
   node --test --test-timeout=300000 tests/bench-slow.test.js tests/suite-docs-tier.test.js tests/nightly-tier.test.js tests/docs.test.js tests/docs-check.test.js
   node --test --test-timeout=300000 --test-skip-pattern=@slow --test-reporter=tap tests/bench-role-mover.test.js
   ```

   第一條全綠；`tests/sources-doc.test.js` 自己的綠紅取決於當下的 docs 樹，不在本任務判斷範圍。第二條 `# pass 1`：只剩 mover 自己那條 judge.sh 測試（它不是分片，沒標 @slow），分片的子測試一條都沒跑。

5. Commit: `feat(suite): docs-check runs the docs tier, sources-doc joins it as @docs, bench role shards carry @slow`

## Coverage

| promise | task |
|---|---|
| suite-6 完成條件：一個測試顯示整套裡一條單跑會過的紅，suite.json 記成 flaky、整套結果是綠。 | Task 1 |
| suite-6 完成條件：兩個不同檔各有一條單跑會過的紅，suite.json 把兩條都記成 flaky、整套結果是綠；base 比對只跑這兩個檔（斷言跑的檔清單），把 retryOnce 改回只認單一檔就會失敗。 | Task 1 |
| suite-7 完成條件：決定記成一頁 decision；若選重跑，一個測試讓兩個不在基準的檔第一次紅、重跑綠，--check 放行 | Task 1（測試部分）；decision 頁 struck — 使用者在 survey-answer.md 已選「每個紅檔單跑」，決定記在那裡與本 plan，land 時隨 suite-7 關閉 |
| suite-8 完成條件：只動一個程式檔、docs 樹有一份沒歸檔報告時，快跑為綠，docs-check 與 land 的跑仍為紅；把該層併回快跑就會失敗。 | Task 2（快跑跳過 @docs、全跑仍紅，`suite.js --docs` 跑 docs 層）；Task 3（`scripts/docs-check.js` 跑 docs 層、紅時 exit 1，由 suite-docs-tier 的 docs-check 測試斷言；本 repo 的 `tests/sources-doc.test.js` 帶 @docs、進 docs 層） |
| 判決 `2026-11-17-suite-speed.md:80` 的 frontmatter path 與 TODO 索引兩個讀活文件樹的常紅測試也移出快跑 | struck — 這次留在快跑：測試檔不在本組 owns、檔名未查出；後續 TODO 該做什麼見 notes 第 3 節 |
| test-24 完成條件：快跑的測試清單不含 bench 分片、land 的完整清單含全部分片；拿掉一個分片的 @slow 標記就會失敗。 | Task 3 |
