---
status: design-intent
last_verified: 2026-11-14
---

# TODO 全表盤點 11-14 — H reader 與安全 lens Implementation Plan

**Goal:** reader 回報的每條 `path:line` 由 `scripts/cite-check.js` 對樹核對（行號、逐字引句、所蓋 sha 之後是否改過），用 20 份凍結的真實回報量誤報；安全 lens 結尾改成 `looked:`／`not looked:`／`security:` 三行，單字 none 不再算答案。
**Architecture:** 一支薄腳本沿用 `lib/refs.js` 的 `resolveRef` 與 `quoteBeside`（只讀），以 `git show <sha>:<path>` 讀引用當時的檔，與 `--at` 指的樹（預設工作樹）比對同一段行；真實測資由一次性的 harvest 指令從 `~/.claude/projects/F--ymlab-fankeel/*/subagents/` 的 reader transcript 切出，每份凍結它被讀時的 commit。reader 與 reviewer 兩個 agent 檔各改一段，各有測試釘住。
**Tech Stack:** Node `>=22.13`（`package.json:8`），`node:test`、`node:assert/strict`、`node:child_process` 的 `execFileSync`／`spawnSync` 跑 `git`；沒有任何 npm 相依。
**Spec:** [2026-11-14-todo-sweep-index.md](2026-11-14-todo-sweep-index.md)
**Planned at:** ce8a70565

## Global Constraints

- 本 repo 沒有 `CLAUDE.md` 也沒有 `AGENTS.md`，`CONTRIBUTING.md` 代替它（`CONTRIBUTING.md:8`）。
- Core logic：「Pure functions, tested directly. Nothing in `lib/` reaches into `scripts/` or `hooks/` — only the other direction.」（`CONTRIBUTING.md:20`）。`scripts/cite-check.js` require `lib/refs.js`，方向正確；`lib/refs.js` 本輪只讀（索引 `## 共用介面`）。
- CLI entry points：「Thin wrappers over `lib/`.」（`CONTRIBUTING.md:21`）。本組 owns 沒有 lib 檔，比對邏輯放在 `scripts/cite-check.js` 並由測試直接 require，照 `scripts/security-local.js` 的先例（`tests/security-local.test.js:9`）。
- Tests：`tests/*.test.js`，`node --test`；「Every exported name needs an importer, and a new file has to be staged (`git add`) before `tests/source.test.js` can see it.」（`CONTRIBUTING.md:24`）。新檔 `scripts/cite-check.js`、`tests/cite-check.test.js`、`tests/reviewer-lens.test.js`、`tests/fixtures/cite-check/*` 都要先 `git add`。
- 測試指令：`npm test` 是 `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`（`package.json:11`）；fast 版加 `--test-skip-pattern=@slow`（`package.json:12`）。implementer 只跑自己的測試檔。
- 腳本開頭 `#!/usr/bin/env node` 與 `'use strict';`，縮排四個空白，用法與 exit code 寫在檔頭註解，exit 2 是用法錯誤（`scripts/security-local.js:1-15`）；交給 git 的參數以 `-` 開頭一律拒絕（`scripts/security-local.js:38-39`）。
- 暫存目錄一律經 `tests/tmp.js`（「tmp.js is where every scratch directory comes from」，`.fankeel/map.md:89`）。
- `tests/fixtures` 歸檔為「data (raw data, not documents)」（`.fankeel/map.md:35`）；測資用 `.txt`，不進 docs 索引。
- 不得新增相依（`package.json` 沒有 `dependencies`）；版本號只能用 `scripts/version.js` 動（`CONTRIBUTING.md:29`），release 在 land 做，不是本組任務。
- 新測試只放進本組 owns 的新檔（索引第 45 行）；`tests/agents.test.js:94` 釘的 `security: <N> findings.` 字樣必須留在 `## Security` 段裡。
- 文件歸檔：`docs/90-agent/plans` 是 plan bucket（`.fankeel/map.md:29`）。

## Risks

- 引用的正規式把散文誤認成引用（版本號、URL、絕對路徑尾段、句中後面的 code span 被當引句）— Task 1、Task 2 — Task 1 的 `findCites` 測試先釘住 URL、`F:/` 絕對路徑與「句子後段的 code span 不算引句」三種；Task 2 跑真實測資時，凡是腳本誤讀造成的誤報都改 `scripts/cite-check.js` 並補一個 `findCites` 案例，不得把它標成 `wrong:`。
- 「引的檔在所蓋 sha 之後被改過」照字面是整檔比對，那樣每條引用到常改檔的都會被點名；本計畫改成「所引的那段行在 `--at` 的樹上讀起來不同」— Task 1 — 植入案例改的就是被引那一行，兩種讀法都點名它；若 reviewer 認為必須整檔比，只改 `checkReport` 的 `changed since` 分支。
- 真實回報沒有 sha，harvest 用 `git rev-list -1 --before=<最後一則訊息的時間> main` 近似；reader 當下可能讀的是未 commit 的工作樹 — Task 2 — harvest 只收 `cwd` 為 `F:\ymlab\fankeel` 且 `gitBranch` 為 `main` 的回報；被點名的引用若在該檔下一個 commit 上是對的，換下一份合格回報，不標 `wrong:`。
- 合格的真實回報不多：11-14 數到 reader transcript 357 份，cwd 為主 checkout、在 main、最後一則文字帶 `path:line` 的只有 19 份 3 條以上加 5 份 1 到 2 條 — Task 2 — harvest 印出 `eligible returns:`；少於 20 就停下回報，不降標準、不從別的 cwd 補。
- fankeel-dist 的 clone 共享歷史（`ba336b122` 兩邊都有）但沒有未發布的 docs commit — Task 2 — 真實測資的 sha 都早於 0.221.1，測試先 `git cat-file -e` 每個 sha，缺任何一個就 `t.skip` 並寫明原因，不當作通過的檢查。
- 改安全 lens 結尾可能弄壞 `scripts/security-local.js` 的 `securitySection`／`candidates` 或 `tests/agents.test.js:94` — Task 3 — 先跑 `node --test tests/agents.test.js tests/security-local.test.js` 確認原本綠；新三行不符合 `candidates` 的 `LINE`（`scripts/security-local.js:26`），不會混進候選檔。

## Task 1: `scripts/cite-check.js` 與植入測試

**Files:**
- Modify: `scripts/cite-check.js` — 新檔：`findCites`、`checkReport`、`format`、`parseArgs` 與 CLI
- Read: `lib/refs.js` — `resolveRef(root, fromRel, ref)`（`:30`）與 `quoteBeside(text, from)`（`:54`），不改
- Read: `scripts/security-local.js` — 參數解析、exit code 與拒絕 `-` 開頭參數的寫法，照抄形狀
- Read: `tests/tmp.js` — `tmp(prefix)` 回傳一個新的暫存目錄
- Test: `tests/cite-check.test.js`

**Interfaces:**
- Consumes: `resolveRef(root: string, fromRel: string, ref: string) → string | null`、`quoteBeside(text: string, from: number) → string | null`（`lib/refs.js`）
- Produces: `findCites(text: string) → Array<{ path: string, line: number, end: number, sha: string | null, quote: string | null, label: string }>`；`checkReport(text: string, opts: { root?: string, sha?: string | null, at?: string | null }) → Array<{ cite, sha: string | null, why: string | null }>`（`why` 為 `null` 表示對上；`--at` 不是 commit 時 throw）；`format(results) → string`，首行 `cite-check: <n> citations, <m> match, <k> do not`，之後每條對不上的一行 `  <label> @<sha7> — <why>`；`parseArgs(argv: string[]) → { root, sha, at, file } | { error: string }`；CLI `node scripts/cite-check.js [--root <repo>] [--sha <rev>] [--at <rev>] <file | ->`，exit 0 全對、1 有對不上、2 用法錯誤

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:455).

1. Write the failing test。在 `tests/cite-check.test.js` 寫：

   `tests/cite-check.test.js`（新檔）：

   ```js
   'use strict';

   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { execFileSync, spawnSync } = require('node:child_process');
   const { findCites, checkReport, format, parseArgs } = require('../scripts/cite-check.js');
   const tmp = require('./tmp.js');

   const SCRIPT = path.join(__dirname, '..', 'scripts', 'cite-check.js');

   function git(cwd, ...args) {
       return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
   }

   // Two commits: the first is the tree the reader read, the second changes
   // lib/b.js line 2 after it.
   function repo() {
       const dir = tmp('fankeel-cite-');
       git(dir, 'init', '-q');
       git(dir, 'config', 'user.email', 'test@example.invalid');
       git(dir, 'config', 'user.name', 'test');
       git(dir, 'config', 'commit.gpgsign', 'false');
       fs.mkdirSync(path.join(dir, 'lib'));
       fs.writeFileSync(path.join(dir, 'lib', 'a.js'), "'use strict';\nfunction alpha() {\n    return 1;\n}\nmodule.exports = { alpha };\n");
       fs.writeFileSync(path.join(dir, 'lib', 'b.js'), 'const x = 1;\nconst y = 2;\nmodule.exports = { x, y };\n');
       git(dir, 'add', '.');
       git(dir, 'commit', '-qm', 'read here');
       const read = git(dir, 'rev-parse', '--short', 'HEAD');
       fs.writeFileSync(path.join(dir, 'lib', 'b.js'), 'const x = 1;\nconst y = 3;\nmodule.exports = { x, y };\n');
       git(dir, 'commit', '-qam', 'changed after');
       return { dir, read };
   }

   function run(dir, file) {
       const r = spawnSync(process.execPath, [SCRIPT, '--root', dir, file], { encoding: 'utf8' });
       return { code: r.status, stdout: r.stdout, stderr: r.stderr };
   }

   const right = (sha) => [
       '- `lib/a.js:2` @' + sha + ' `function alpha() {` opens it. EXTRACTED',
       '- `lib/a.js:3-4` @' + sha + ' `return 1;` is the body. EXTRACTED',
       '- `lib/b.js:1` @' + sha + ' `const x = 1;` EXTRACTED',
   ];
   // One of each kind: past the end, a quote not on its line, a line changed after the sha.
   const planted = (sha) => [
       '- `lib/a.js:9` @' + sha + ' `return 1;` EXTRACTED',
       '- `lib/a.js:5` @' + sha + ' `function beta()` EXTRACTED',
       '- `lib/b.js:2` @' + sha + ' `const y = 2;` EXTRACTED',
   ];

   test('three planted wrong citations among three right ones: exactly those three are named, exit 1', () => {
       const { dir, read } = repo();
       const file = path.join(dir, 'report.md');
       fs.writeFileSync(file, right(read).concat(planted(read)).join('\n') + '\n');
       const r = run(dir, file);
       assert.equal(r.code, 1, r.stderr);
       const out = r.stdout.trim().split('\n');
       assert.equal(out[0], 'cite-check: 6 citations, 3 match, 3 do not');
       assert.equal(out.length, 4, r.stdout);
       assert.match(out[1], /^ {2}lib\/a\.js:9 @[0-9a-f]{7} — past end of file: lib\/a\.js has 5 lines$/);
       assert.match(out[2], /^ {2}lib\/a\.js:5 @[0-9a-f]{7} — quote not on line 5: `function beta\(\)`$/);
       assert.match(out[3], /^ {2}lib\/b\.js:2 @[0-9a-f]{7} — changed since [0-9a-f]{7}: line 2 now reads `const y = 3;`$/);
   });

   test('a report whose citations are all right exits 0', () => {
       const { dir, read } = repo();
       const file = path.join(dir, 'report.md');
       fs.writeFileSync(file, right(read).join('\n') + '\n');
       const r = run(dir, file);
       assert.equal(r.code, 0, r.stdout + r.stderr);
       assert.equal(r.stdout, 'cite-check: 3 citations, 3 match, 0 do not\n');
   });

   test('findCites: a citation with its sha and quote; absolute paths, URLs and a code span later in the sentence are not read as one', () => {
       const text = [
           '`lib/refs.js:30` @ce8a705 `function resolveRef(root, fromRel, ref) {`',
           'see F:/ymlab/fankeel/lib/refs.js:54 and http://127.0.0.1:11434/x.js:3',
           'scripts/commit.js:184-186 runs `worktree remove`',
       ].join('\n');
       assert.deepEqual(findCites(text), [
           { path: 'lib/refs.js', line: 30, end: 30, sha: 'ce8a705', quote: 'function resolveRef(root, fromRel, ref) {', label: 'lib/refs.js:30' },
           { path: 'scripts/commit.js', line: 184, end: 186, sha: null, quote: null, label: 'scripts/commit.js:184-186' },
       ]);
   });

   test('checkReport: a sha the repository does not have is named, not read as a missing file', () => {
       const { dir } = repo();
       const r = checkReport('`lib/a.js:2` @deadbee `function alpha() {`', { root: dir });
       assert.equal(r.length, 1);
       assert.equal(r[0].why, 'unknown commit deadbee');
       assert.equal(format([]), 'cite-check: 0 citations, 0 match, 0 do not\n');
   });

   test('parseArgs: a file or -, and no commit git would read as an option', () => {
       assert.equal(parseArgs(['r.md']).file, 'r.md');
       assert.equal(parseArgs(['-']).file, '-');
       assert.equal(parseArgs(['--sha', 'abc1234', '--at', 'HEAD', 'r.md']).at, 'HEAD');
       assert.ok(parseArgs([]).error, 'no file');
       assert.ok(parseArgs(['--bogus', 'r.md']).error, 'an unknown flag');
       assert.ok(parseArgs(['--at', '--output=x', 'r.md']).error, 'an --at starting with -');
   });
   ```

2. Run it and watch it fail：`node --test tests/cite-check.test.js`，應以 `Cannot find module '../scripts/cite-check.js'` 失敗。

3. Write the minimal implementation。

   `scripts/cite-check.js`（新檔）：

   ```js
   #!/usr/bin/env node
   'use strict';

   // A reader's return, its `path:line` citations checked against the tree.
   // docs/90-agent/todo/reader-1.md: the reader's prompt asks it to open every
   // line it cites, and nothing checked that it had. A citation is checked three
   // ways: the line is inside the file as it was at the citation's sha, the quote
   // right after it is on that line, and that line still reads the same in the
   // tree --at names. What this cannot catch is a real line that does not support
   // the conclusion drawn from it; that is still read by a person.
   //
   //   node scripts/cite-check.js [--root <repo>] [--sha <rev>] [--at <rev>] <file | ->
   //
   // --sha is the commit for a citation that carries no `@sha` of its own; --at
   // is the tree "now" means, the working tree by default. Exit 0 when every
   // citation matches, 1 when one does not, 2 on a usage error.

   const fs = require('node:fs');
   const path = require('node:path');
   const { execFileSync } = require('node:child_process');
   const { resolveRef, quoteBeside } = require('../lib/refs.js');

   const USAGE = 'usage: cite-check.js [--root <repo>] [--sha <rev>] [--at <rev>] <file | ->';
   const FLAGS = { '--root': 'root', '--sha': 'sha', '--at': 'at' };
   // A relative path ending in a file name with an extension, then :line or
   // :line-line. Never right after a word character, a slash, a backslash or a
   // colon, so the tail of an absolute path or a URL is not read as a citation
   // of this tree.
   const CITE = /(?<![\w/\\:.~<>@-])((?:\.\/)?(?:[\w.-]+\/)*[\w-][\w.-]*\.[A-Za-z]\w*):(\d+)(?:[-–](\d+))?(?!\d)/g;
   const SHA = /^[ \t]*@([0-9a-f]{7,40})\b/;
   // The quote counts only when it is the next thing after the citation and its
   // sha; a code span later in the sentence is the reader's prose, not evidence.
   const QUOTE_NEXT = /^[ \t]*(?:[—–:-][ \t]*)?`/;

   const short = (s) => s.slice(0, 7);
   const flat = (s) => s.replace(/\s+/g, ' ').trim();

   function lines(text) {
       const out = text.split(/\r?\n/);
       if (out.length && out[out.length - 1] === '') out.pop();
       return out;
   }

   function git(root, args) {
       try {
           return execFileSync('git', args, { cwd: root, encoding: 'utf8', windowsHide: true, maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
       } catch (e) {
           return null;
       }
   }

   function findCites(text) {
       const out = [];
       const seen = new Set();
       const re = new RegExp(CITE.source, 'g');
       let m;
       while ((m = re.exec(text)) !== null) {
           const file = path.posix.normalize(m[1]);
           if (file.startsWith('..')) continue;
           const line = Number(m[2]);
           const end = m[3] ? Number(m[3]) : line;
           let at = m.index + m[0].length;
           if (text[m.index - 1] === '`' && text[at] === '`') at += 1;
           const s = SHA.exec(text.slice(at));
           let sha = null;
           if (s) {
               sha = s[1];
               at += s[0].length;
           }
           const quote = QUOTE_NEXT.test(text.slice(at)) ? quoteBeside(text, at) : null;
           const label = file + ':' + line + (end !== line ? '-' + end : '');
           const key = [label, sha, quote].join('\n');
           if (seen.has(key)) continue;
           seen.add(key);
           out.push({ path: file, line, end, sha, quote, label });
       }
       return out;
   }

   function checkReport(text, opts) {
       const o = opts || {};
       const root = o.root || process.cwd();
       const fallback = o.sha || null;
       const now = o.at || null;
       const shown = new Map();
       const show = (rev, file) => {
           const k = rev + ':' + file;
           if (!shown.has(k)) shown.set(k, git(root, ['show', k]));
           return shown.get(k);
       };
       const commits = new Map();
       const isCommit = (rev) => {
           if (!commits.has(rev)) commits.set(rev, git(root, ['cat-file', '-e', rev + '^{commit}']) !== null);
           return commits.get(rev);
       };
       const disk = (file) => {
           const rel = resolveRef(root, '', file);
           if (!rel) return null;
           try {
               return fs.readFileSync(path.join(root, rel), 'utf8');
           } catch (e) {
               return null;
           }
       };
       if (now && !isCommit(now)) throw new Error('--at is not a commit here: ' + now);
       const results = [];
       for (const cite of findCites(text)) {
           const sha = cite.sha || fallback;
           const r = { cite, sha, why: null };
           if (sha && !isCommit(sha)) {
               r.why = 'unknown commit ' + sha;
               results.push(r);
               continue;
           }
           const then = sha ? show(sha, cite.path) : disk(cite.path);
           if (then === null) {
               // A bare name that is no file here is a word in the prose, not a citation.
               if (!cite.path.includes('/')) continue;
               r.why = 'no such file' + (sha ? ' at ' + short(sha) : '');
               results.push(r);
               continue;
           }
           const was = lines(then);
           const span = was.slice(cite.line - 1, cite.end);
           if (cite.line < 1 || cite.end < cite.line || cite.end > was.length) {
               r.why = 'past end of file: ' + cite.path + ' has ' + was.length + ' lines';
           } else if (cite.quote && !flat(span.join(' ')).includes(flat(cite.quote))) {
               r.why = 'quote not on ' + (cite.end !== cite.line ? 'lines ' : 'line ') + cite.label.split(':').pop() + ': `' + cite.quote + '`';
           } else if (sha) {
               const cur = now ? show(now, cite.path) : disk(cite.path);
               if (cur === null) r.why = 'deleted since ' + short(sha);
               else {
                   const later = lines(cur).slice(cite.line - 1, cite.end);
                   if (later.join('\n') !== span.join('\n')) {
                       r.why = 'changed since ' + short(sha) + ': line ' + cite.line + ' now reads `' + flat(later[0] || '') + '`';
                   }
               }
           }
           results.push(r);
       }
       return results;
   }

   function format(results) {
       const bad = results.filter((r) => r.why);
       const out = ['cite-check: ' + results.length + ' citations, ' + (results.length - bad.length) + ' match, ' + bad.length + ' do not'];
       for (const r of bad) out.push('  ' + r.cite.label + (r.sha ? ' @' + short(r.sha) : '') + ' — ' + r.why);
       return out.join('\n') + '\n';
   }

   function parseArgs(argv) {
       const out = { root: process.cwd(), sha: null, at: null, file: null };
       for (let i = 0; i < argv.length; i++) {
           const key = FLAGS[argv[i]];
           if (key) {
               if (i + 1 >= argv.length) return { error: USAGE };
               out[key] = argv[++i];
           } else if (out.file === null && (argv[i] === '-' || !argv[i].startsWith('-'))) {
               out.file = argv[i];
           } else {
               return { error: USAGE };
           }
       }
       if (out.file === null) return { error: USAGE };
       // Handed to git as the front of an argument: one starting with `-` would be read as an option.
       for (const k of ['sha', 'at']) {
           if (out[k] !== null && out[k].startsWith('-')) return { error: '--' + k + ' is a commit, not an option: ' + out[k] };
       }
       return out;
   }

   function main(argv) {
       const args = parseArgs(argv);
       if (args.error) {
           process.stderr.write(args.error + '\n');
           return 2;
       }
       let text;
       try {
           text = fs.readFileSync(args.file === '-' ? 0 : args.file, 'utf8');
       } catch (e) {
           process.stderr.write('cannot read ' + args.file + ': ' + e.message + '\n');
           return 2;
       }
       let results;
       try {
           results = checkReport(text, args);
       } catch (e) {
           process.stderr.write(e.message + '\n');
           return 2;
       }
       process.stdout.write(format(results));
       return results.some((r) => r.why) ? 1 : 0;
   }

   if (require.main === module) process.exitCode = main(process.argv.slice(2));

   module.exports = { findCites, checkReport, format, parseArgs };
   ```

4. Run it and watch it pass：`node --test tests/cite-check.test.js`，五個測試全綠。再對本 repo 手跑一次確認 CLI 在 Windows 讀 stdin 也成立：

   ```sh
   printf '%s\n' '`lib/refs.js:30` `function resolveRef(root, fromRel, ref) {`' | node scripts/cite-check.js -
   ```

   應印 `cite-check: 1 citations, 1 match, 0 do not`、exit 0。

5. Commit：`git add scripts/cite-check.js tests/cite-check.test.js` 後 `git commit -m "feat: cite-check reads a reader return and checks every path:line"`。

## Task 2: 20 份真實回報的固定測資與 reader 的引用格式

**Files:**
- Modify: `tests/fixtures/cite-check/` — 新目錄，`real-01.txt` 到 `real-20.txt`
- Modify: `agents/fankeel-reader.md` — `## Return` 加一段：每條引用附讀檔時的 short sha 與逐字引句
- Modify: `scripts/cite-check.js` — 只在真實測資揭露腳本誤讀時修正 `findCites`／`checkReport`（Task 1 的檔）
- Read: `lib/usage.js` — `agentTypeOf(agentFile)`（`:518`）讀 `<agent>.meta.json` 的 `agentType`，harvest 照它找 reader transcript
- Read: `lib/refs.js` — 第 30 行是 reader 範例引用的那一行
- Test: `tests/cite-check.test.js`

**Interfaces:**
- Consumes: Task 1 的 `findCites(text)` 與 `checkReport(text, { root, sha, at })`（`scripts/cite-check.js`）
- Produces: `tests/fixtures/cite-check/real-NN.txt`，格式為表頭 `sha: <40 位 hex>`、`source: <session id>/<agent-*.jsonl>`、每條 reader 真的引錯的引用一行 `wrong: <label> — <該行實際寫什麼>`（沒有就 `wrong: none`），接一行 `---`，再接 reader 回報原文

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:455).

1. Harvest。從 transcript 切出所有合格的 reader 回報到 scratch（不進 repo），印出每份的 sha、引用數與來源，最後一行 `eligible returns: <n>`。`<checkout>` 是 implementer 所在的 checkout（worktree 也可以），`F:/ymlab/fankeel` 是 transcript 的 `cwd`：

   ```sh
   S=F:/ymlab/fankeel/.fankeel/build/task-20261113T200112/scratch
   mkdir -p "$S"
   cat > "$S/harvest-readers.js" <<'EOF'
   'use strict';
   // One-off: cut every eligible fankeel-reader return out of the transcripts.
   // argv: <the cwd the readers ran in> <checkout holding scripts/cite-check.js> <out dir>
   const fs = require('node:fs');
   const os = require('node:os');
   const path = require('node:path');
   const { execFileSync } = require('node:child_process');
   const [CWD, CHECKOUT, OUT] = process.argv.slice(2);
   const { findCites } = require(path.join(CHECKOUT, 'scripts', 'cite-check.js'));
   const PROJ = path.join(os.homedir(), '.claude', 'projects', 'F--ymlab-fankeel');
   const rows = [];
   for (const s of fs.readdirSync(PROJ)) {
       const sub = path.join(PROJ, s, 'subagents');
       let names;
       try { names = fs.readdirSync(sub); } catch (e) { continue; }
       for (const n of names.filter((x) => x.endsWith('.meta.json'))) {
           let meta;
           try { meta = JSON.parse(fs.readFileSync(path.join(sub, n), 'utf8')); } catch (e) { continue; }
           if (meta.agentType !== 'fankeel:fankeel-reader') continue;
           const file = path.join(sub, n.replace(/\.meta\.json$/, '.jsonl'));
           let entries;
           try { entries = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch (e) { continue; }
           const said = entries.filter((e) => e.type === 'assistant' && (e.message.content || []).some((c) => c.type === 'text'));
           if (!said.length) continue;
           const last = said[said.length - 1];
           if (path.resolve(last.cwd || '') !== path.resolve(CWD) || last.gitBranch !== 'main') continue;
           const text = last.message.content.filter((c) => c.type === 'text').map((c) => c.text).join('\n');
           const cites = findCites(text).filter((c) => c.path.includes('/'));
           if (!cites.length) continue;
           const sha = execFileSync('git', ['rev-list', '-1', '--before=' + last.timestamp, 'main'], { cwd: CHECKOUT, encoding: 'utf8' }).trim();
           rows.push({ source: s + '/' + path.basename(file), sha, text, n: cites.length });
       }
   }
   rows.sort((a, b) => b.n - a.n || a.source.localeCompare(b.source));
   fs.mkdirSync(OUT, { recursive: true });
   rows.forEach((r, i) => {
       const name = 'real-' + String(i + 1).padStart(2, '0') + '.txt';
       fs.writeFileSync(path.join(OUT, name), 'sha: ' + r.sha + '\nsource: ' + r.source + '\nwrong: none\n---\n' + r.text.replace(/\r\n/g, '\n') + '\n');
       console.log(name, r.sha.slice(0, 7), r.n, r.source);
   });
   console.log('eligible returns: ' + rows.length);
   EOF
   node "$S/harvest-readers.js" F:/ymlab/fankeel <checkout> "$S/eligible"
   ```

   `eligible returns:` 少於 20 就停下回報（見 Risks），不放寬條件。否則把前 20 份複製進 repo：

   ```sh
   mkdir -p <checkout>/tests/fixtures/cite-check
   for i in $(seq -w 1 20); do cp "$S/eligible/real-$i.txt" <checkout>/tests/fixtures/cite-check/; done
   ```

2. Write the failing test。在 `tests/cite-check.test.js` 檔尾加：

   `tests/cite-check.test.js`（接在 Task 1 的測試之後；`fs`、`path`、`spawnSync`、`findCites`、`checkReport` 已在檔頭 require）：

   ```js
   const FIX = path.join(__dirname, 'fixtures', 'cite-check');
   const ROOT = path.join(__dirname, '..');

   // real-NN.txt: a header (sha:, source:, one `wrong: <label> — <why>` line per
   // citation the reader got wrong, or `wrong: none`), a line `---`, then the
   // reader's return verbatim.
   function fixture(name) {
       const raw = fs.readFileSync(path.join(FIX, name), 'utf8').replace(/\r\n/g, '\n');
       const cut = raw.indexOf('\n---\n');
       const head = raw.slice(0, cut).split('\n');
       const field = (k) => head.filter((l) => l.startsWith(k + ': ')).map((l) => l.slice(k.length + 2));
       const wrong = field('wrong').filter((w) => w !== 'none').map((w) => w.split(' — ')[0]);
       return { name, sha: field('sha')[0], wrong, text: raw.slice(cut + 5) };
   }

   test('20 real reader returns, frozen at the commit each was read at: at most 2 citations flagged that the reader got right', (t) => {
       const names = fs.readdirSync(FIX).filter((n) => /^real-\d\d\.txt$/.test(n)).sort();
       assert.equal(names.length, 20);
       const all = names.map(fixture);
       for (const f of all) assert.match(f.sha || '', /^[0-9a-f]{40}$/, f.name);
       // A release clone may not carry these commits; the commit is the evidence, so without it there is nothing to check.
       const missing = all.filter((f) => spawnSync('git', ['cat-file', '-e', f.sha + '^{commit}'], { cwd: ROOT }).status !== 0);
       if (missing.length) {
           t.skip(missing.length + ' fixture commits are not in this clone: ' + missing.map((f) => f.name).join(', '));
           return;
       }
       const falsePositive = [];
       for (const f of all) {
           const results = checkReport(f.text, { root: ROOT, sha: f.sha, at: f.sha });
           assert.ok(results.length >= 1, f.name + ' holds no citation of this tree');
           for (const w of f.wrong) assert.ok(results.some((r) => r.why && r.cite.label === w), f.name + ': ' + w + ' is labelled wrong and not flagged');
           for (const r of results) if (r.why && !f.wrong.includes(r.cite.label)) falsePositive.push(f.name + ' ' + r.cite.label + ' — ' + r.why);
       }
       assert.ok(falsePositive.length <= 2, falsePositive.length + ' false positives:\n' + falsePositive.join('\n'));
   });

   test('the reader file shows the citation shape cite-check reads, and its example is a true line', () => {
       const reader = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-reader.md'), 'utf8').replace(/\r\n/g, '\n');
       const ret = reader.split('\n## Return\n')[1];
       assert.ok(ret, 'agents/fankeel-reader.md has no ## Return');
       assert.match(ret.replace(/\s+/g, ' '), /short sha/);
       assert.match(ret, /scripts\/cite-check\.js/);
       const cite = findCites(ret).find((c) => c.label === 'lib/refs.js:30');
       assert.ok(cite, 'the Return section shows no lib/refs.js:30 example');
       assert.match(cite.sha || '', /^[0-9a-f]{7}$/);
       assert.equal(cite.quote, 'function resolveRef(root, fromRel, ref) {');
       const line30 = fs.readFileSync(path.join(ROOT, 'lib', 'refs.js'), 'utf8').split(/\r?\n/)[29];
       assert.ok(line30.includes(cite.quote), 'lib/refs.js:30 no longer reads ' + cite.quote);
   });
   ```

3. Run it and watch it fail：`node --test tests/cite-check.test.js`。reader 檔測試必紅（`## Return` 還沒有範例）；真實測資測試多半也紅，印出被點名的引用。

4. 逐條判定真實測資印出的每一條點名，只有三種處置，不得混用：
   - 用 `git show <sha>:<path>` 看該行，reader 的行號或引句在該 sha 上確實不對，且在該檔下一個 commit（`git log --reverse --format=%H <sha>..main -- <path>` 的第一個）上也不對 → 在該份表頭加一行 `wrong: <label> — <該行實際寫什麼>`，放在 `wrong: none` 的位置（有任何 `wrong:` 就刪掉 `wrong: none`）。
   - 在下一個 commit 上是對的 → sha 近似失準，用 `$S/eligible/` 裡下一份（`real-21.txt` 起）換掉這一份，重新編號成同一個檔名並重跑。
   - 腳本誤讀（把 URL 尾段、版本號或句中 code span 當成引用或引句）→ 改 `scripts/cite-check.js`，並在 Task 1 的 `findCites` 測試陣列裡加一條同樣形狀的文字與期望值；不得用 `wrong:` 蓋過。

   判定完成後誤報應不超過 2 條。

5. Write the minimal implementation：reader 的 Return。在 `agents/fankeel-reader.md` 的 `## Return` 段、`A --rel--> B at=file:line` 那段之後、`A fact this task's later stages` 那段之前，加一段：

   `agents/fankeel-reader.md`（`## Return` 內新增的一段）：

   ```md
   Every `path:line` you cite carries, right after it, the short sha of the
   tree you read it in and the line's own words, verbatim and at most 120
   characters: `` `lib/refs.js:30` @ce8a705 `function resolveRef(root, fromRel, ref) {` `` —
   run `git rev-parse --short HEAD` once before your first read for the sha.
   `node <plugin>/scripts/cite-check.js` reads a return in this shape and
   names every citation whose line is past the file's end, whose words are
   not on that line, or whose line has changed since that sha.
   ```

6. Run it and watch it pass：`node --test tests/cite-check.test.js`，七個測試全綠；`git diff --stat` 只應出現本任務 Files 列的路徑。

7. Commit：`git add tests/fixtures/cite-check agents/fankeel-reader.md scripts/cite-check.js tests/cite-check.test.js` 後 `git commit -m "test: cite-check against 20 frozen reader returns; reader cites with sha and quote"`。

## Task 3: 安全 lens 交代看了什麼

**Files:**
- Modify: `agents/fankeel-reviewer.md:142-148` — `## Security` 段的結尾規則：`looked:`、`not looked:`、`security:` 三行，單字 none 不再算答案
- Read: `scripts/security-local.js` — `securitySection(text)`（`:44`）取出 `## Security` 段，測試用它讀；`candidates` 的 `LINE`（`:26`）不得收進新的三行
- Test: `tests/reviewer-lens.test.js`

**Interfaces:**
- Consumes: `securitySection(text: string) → string | null`（`scripts/security-local.js`）
- Produces: 安全 lens 的結尾三行：`looked: inject <n> sinks, access <n>, file <n>, secret <n>`、`not looked: <path> — <why>`（多檔以 `; ` 分隔，全讀過則 `not looked: none`）、`security: <N> findings.`

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:455).

1. 先確認原本綠：`node --test tests/agents.test.js tests/security-local.test.js`。

2. Write the failing test。

   `tests/reviewer-lens.test.js`（新檔）：

   ```js
   'use strict';

   // docs/90-agent/todo/stage-agents-19.md: a security lens that ends in the
   // single word `none` cannot tell a range with no hole from a range nobody
   // read. Its ending now says what was traced and what was not opened.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { securitySection, candidates } = require('../scripts/security-local.js');

   const lens = securitySection(fs.readFileSync(path.join(__dirname, '..', 'agents', 'fankeel-reviewer.md'), 'utf8'));
   const flat = (lens || '').replace(/\s+/g, ' ');

   const LOOKED = '`looked: inject <n> sinks, access <n>, file <n>, secret <n>`';
   const NOT_LOOKED = '`not looked: <path> — <why>`';
   const COUNT = '`security: <N> findings.`';

   test('the security lens ends in looked:, not looked: and the count, in that order', () => {
       assert.ok(lens, 'agents/fankeel-reviewer.md has no ## Security section');
       const a = flat.indexOf(LOOKED);
       const b = flat.indexOf(NOT_LOOKED);
       const c = flat.indexOf(COUNT);
       assert.ok(a !== -1, 'no ' + LOOKED);
       assert.ok(b > a, NOT_LOOKED + ' is missing or before looked:');
       assert.ok(c > b, COUNT + ' is missing or before not looked:');
       assert.match(flat, /`not looked: none`/);
   });

   test('the single word none is no longer an ending of the lens', () => {
       assert.doesNotMatch(flat, /or the single word `none`/);
       assert.match(flat, /The single word `none` is not an ending/);
   });

   test('the two new lines never reach security-local\'s candidates file', () => {
       const reply = ['looked: inject 2 sinks, access 0, file 1, secret 0', 'not looked: lib/x.js — generated', 'security: 0 findings.'].join('\n');
       assert.deepEqual(candidates(reply), []);
   });
   ```

3. Run it and watch it fail：`node --test tests/reviewer-lens.test.js`，前兩個測試紅（第三個本來就綠，它釘的是不變的行為）。

4. Write the minimal implementation。把 `agents/fankeel-reviewer.md` 第 142 到 148 行（`Trace from the source to the sink before writing the line, and end it only` 起，到 `file's own model, never a frontier one.` 止）整段換成：

   `agents/fankeel-reviewer.md:142-148` 換成：

   ```md
   Trace from the source to the sink before writing the line, and end it only
   when you can name what fails when the source reaches the sink; a sink with
   no untrusted source reaching it is not a finding, and neither is a line
   you cannot end that way. End with three lines, in this order:

   - `looked: inject <n> sinks, access <n>, file <n>, secret <n>` — how many
     sinks of each class you traced back to a source, zero included;
   - `not looked: <path> — <why>` — every file in the range you did not
     read, separated by `; `, or `not looked: none` when you read them all;
   - `security: <N> findings.` — `0` included.

   The single word `none` is not an ending: it cannot tell a range with no
   hole from a range nobody read, and where `security.local` has run the
   first pass the reader of this return needs `not looked:` most. A class
   not on this list is out of this lens's scope, not a finding. The lens
   runs on this file's own model, never a frontier one.
   ```

5. Run it and watch it pass：`node --test tests/reviewer-lens.test.js tests/agents.test.js tests/security-local.test.js`，全綠（`tests/agents.test.js:94` 的 `security: <N> findings\.` 仍在段內）。

6. Commit：`git add tests/reviewer-lens.test.js agents/fankeel-reviewer.md` 後 `git commit -m "feat: security lens ends in looked: and not looked:, never the single word none"`。

## Coverage

| promise | task |
|---|---|
| `scripts/cite-check.js` 讀 reader 回報文字，沿用 `lib/refs.js` 的 path:line 與引句比對，印出幾條引用、幾條對上、哪幾條對不上，對不上 exit 1。 | Task 1 |
| 植入測試：一份回報含三種錯（行號超過檔尾、引句不在該行、引的檔在所蓋 sha 之後被改過）加三條正確引用，腳本恰好點名那三條並 exit 1；全對的回報 exit 0。 | Task 1 |
| 另取 20 份真實回報當固定測資，誤報超過 2 條即失敗。 | Task 2 |
| `agents/fankeel-reader.md` 的 Return 加一句：每條引用附逐字引句與讀檔時的 short sha。 | Task 2 |
| 安全 lens 結尾一定有 `looked:` 與 `not looked:` 兩行，單字 none 不算答案（`agents/fankeel-reviewer.md:146`），有測試釘住 agent 檔。 | Task 3 |
