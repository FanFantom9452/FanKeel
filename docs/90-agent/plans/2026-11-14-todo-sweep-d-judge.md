---
status: design-intent
last_verified: 2026-11-14
---

# 判決工具：sources 與修正記號 Implementation Plan

**Goal:** `judge.js record` 把 brief 的 `sources:` 正規化後抄進判決 frontmatter、標題跳過 `record:`／`sources:`、`--supersedes` 在舊判決蓋 `superseded_by:`；`why.js` 用 `lib/seen.js` 的正規化比對網址，並在被修正的判決列尾印記號。
**Architecture:** 兩支 script 各改各的，都只消費 C 組的 `lib/seen.js`（`normalize`、`parseSources`）。`why.js` 先做（Task 1），因為 Task 2 最後一步要用它在真實 repo 上驗 collide 判決的記號；兩個任務不共用任何檔。
**Tech Stack:** Node `>=22.13`（`package.json` engines），`node:test`，零相依。
**Spec:** [2026-11-14-todo-sweep-index.md](2026-11-14-todo-sweep-index.md)
**Planned at:** ce8a70565

## Global Constraints

本 repo 沒有 `CLAUDE.md`（`CONTRIBUTING.md:8`：「There is no `CLAUDE.md` and no `AGENTS.md` in this repository」），以下抄自 `CONTRIBUTING.md`、`.fankeel/map.md`、`package.json`：

- `lib/*.js`：「Pure functions, tested directly. Nothing in `lib/` reaches into `scripts/` or `hooks/` — only the other direction.」（`CONTRIBUTING.md:20`）——本組只改 `scripts/`，從 `scripts/` 引用 `lib/seen.js` 是允許的方向。
- `scripts/*.js`：「Thin wrappers over `lib/`.」（`CONTRIBUTING.md:21`）
- 測試：「`node --test`. Every exported name needs an importer, and a new file has to be staged (`git add`) before `tests/source.test.js` can see it.」（`CONTRIBUTING.md:24`）——新 export `supersede`、`supersedeProblem`、`sourcesOf` 都由 `tests/judge.test.js` 引用。
- 版號：「Run it to move the number. It is what keeps eighteen files in agreement」（`CONTRIBUTING.md:29`，`scripts/version.js`）——本組任務不動版號，land 時做。
- `package.json`：`"engines": { "node": ">=22.13" }`；`"test:fast": "node --test --test-timeout=300000 --test-force-exit --test-skip-pattern=@slow --require ./tests/subprocess-timeout.js"`。
- 零相依：「A real parser would be a dependency, and this plugin has none.」（`lib/docs.js:411`）——不得加 npm 套件。
- `scripts/judge.js` 的旗標表必須是字面物件：「`lib/skills.js`'s `acceptedFlags()` reads this shape (and two others) straight off the source text」（`scripts/judge.js:24-28`）。
- 測試的暫存資料夾一律由 `tests/tmp.js` 產生（`.fankeel/map.md`：「tests/tmp.js is where every scratch directory comes from」）。
- 檔案風格照既有：`'use strict';`、四格縮排、單引號。
- filing：`docs/90-agent/judgements — report`（`.fankeel/map.md:24`），所以 `why.js` 的 `ROLES` 已涵蓋判決，不必改 bucket。
- 共用介面（index `## 共用介面`）：`lib/seen.js` 的 `normalize(raw: string) → { kind, key, display, at }`、`parseSources(line: string) → Array<同上>`（逗號加空白分隔，空字串回 `[]`）；`superseded_by: <新判決相對路徑>`，`why.js` 在該列尾印 `（已被 <新判決檔名> 修正）`。

## Risks

- `lib/seen.js` 由 C 組產出，本計畫寫時不存在 — Task 1、Task 2 — 開工先跑 `node -e "const s=require('./lib/seen.js');console.log(s.normalize('https://github.com/MattPocock/skills.git'), s.parseSources('mattpocock/skills@abc1234, youtu.be/ZZ19zhYnDKY'))"`，確認 `key` 是 `mattpocock/skills`、`parseSources` 回兩筆；形狀不同就停下回報，不改 `lib/seen.js`。
- 一個不像網址的詞被 `URLISH` 當成網址，改變既有命中 — Task 1 — 既有 `tests/why.test.js` 全綠才算數；`URLISH` 要求第一個 `/` 前是帶點的網域，`docs/archive/…`、`.fankeel/…`、`lib/seen.js` 都不符。
- 舊判決有 `.html` 側檔，蓋 `superseded_by:` 後側檔不會跟著重產 — Task 2 — 側檔只在 `judge.js html` 時重產；本組不改頁面樣式，記號只承諾在 `why.js` 出現。
- 真實的 overlap 判決已經在 11-13 歸檔，不能為了 collide 再 record 一份 — Task 2 — 真實檔用同一個匯出函式 `supersede()` 蓋章；「跑一次帶 `--supersedes` 的 record」由測試在暫存 repo 以同名檔重現。
- 判決檔是 CRLF 時插入行的換行混用 — Task 2 — `supersede()` 依原檔的換行符插入，測試含一份 CRLF 檔。

## Task 1: why.js 用 lib/seen.js 比對網址、印修正記號

**Files:**
- Modify: `scripts/why.js` — 網址詞經 `normalize` 比對；讀 `superseded_by:` 並在列尾印記號
- Read: `lib/seen.js` — `normalize`、`parseSources`（C 組產出，不改）
- Read: `lib/docs.js` — `frontmatter(text)`（`lib/docs.js:412`），讀 `superseded_by`
- Test: `tests/why.test.js`

**Interfaces:**
- Consumes: `seen.normalize(raw: string) → { kind: 'github' | 'video' | 'account' | 'article', key: string, display: string, at: string | null }`；`seen.parseSources(line: string) → Array<同上>`；`docs.frontmatter(text) → object | null`。
- Produces: `why()` 的列多一欄 `superseded: string | null`（新判決檔名去 `.md`）；`format()` 對有該欄的列在列尾印 `  （已被 <superseded> 修正）`。Task 2 最後一步在真實 repo 上靠這個字串驗收。

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:455).

1. 寫會失敗的測試。在 `tests/why.test.js` 檔尾加：

   In `tests/why.test.js`, at the end of the file, add:

   ```js
   // survey-7: a source written any way hits the same judgement, through lib/seen.js.
   test('a term written as a link hits a sources: line and a body link to the same repo, however each is written', () => {
       const dir = seed();
       put(dir, 'docs/judgements/2026-01-07-skills.md', '---\njudged: 2026-01-07T00:00:00.000Z\nsources: mattpocock/skills@abc1234\n---\n\n# Skills repo\n\nRead it.\n');
       put(dir, 'docs/decisions/2026-01-08-borrow.md', '# Borrow\n\nFrom https://github.com/MattPocock/skills/tree/main we take one rule.\n');
       for (const term of ['https://github.com/MattPocock/skills.git', 'github.com/mattpocock/skills/', 'github.com/mattpocock/skills']) {
           const rows = why(dir, [term]).filter((r) => r.page);
           const wheres = rows.map((r) => r.where.split(':')[0]).sort();
           assert.deepEqual(wheres, ['docs/decisions/2026-01-08-borrow.md', 'docs/judgements/2026-01-07-skills.md'], term);
       }
       const judged = why(dir, ['https://github.com/MattPocock/skills.git']).find((r) => r.where.startsWith('docs/judgements/2026-01-07'));
       assert.equal(judged.where, 'docs/judgements/2026-01-07-skills.md:3');
   });

   test('a word that is not a link still matches by substring only', () => {
       const dir = seed();
       put(dir, 'docs/decisions/2026-01-08-borrow.md', '# Borrow\n\nFrom https://github.com/MattPocock/skills/tree/main we take one rule.\n');
       assert.deepEqual(why(dir, ['skills.git']).filter((r) => r.page), []);
       assert.equal(why(dir, ['mattpocock']).filter((r) => r.page).length, 1);
   });

   // judge-8: a judgement a later one corrected says so on its row.
   test('a page with superseded_by: carries the newer file name, and format prints the mark at the row end', () => {
       const dir = seed();
       put(dir, 'docs/judgements/2026-01-04-pane-old.md', '---\njudged: 2026-01-04T00:00:00.000Z\nsuperseded_by: 2026-01-09-pane-again.md\n---\n\n# Old pane\n\npane-12 stays.\n');
       const rows = why(dir, ['pane-12']);
       const old = row(rows, 'docs/judgements/2026-01-04-pane-old.md');
       assert.equal(old.superseded, '2026-01-09-pane-again');
       assert.equal(row(rows, 'docs/judgements/2026-01-03-pane.md').superseded, null);
       const lines = format(['pane-12'], rows, 50).split('\n');
       const line = lines.find((l) => l.includes('2026-01-04-pane-old.md'));
       assert.ok(line.endsWith('  （已被 2026-01-09-pane-again 修正）'), line);
       assert.ok(!lines.find((l) => l.includes('2026-01-03-pane.md')).includes('已被'));
   });
   ```

2. 跑它、看它失敗：

   ```sh
   node --test tests/why.test.js
   ```

   預期三個新測試失敗（`.git` 那個詞不命中、`superseded` 是 `undefined`）。

3. 寫最小實作。

   In `scripts/why.js`, beside the other requires at the top (after `const docsearch = require('../lib/docsearch.js');`), add:

   ```js
   const seen = require('../lib/seen.js');

   // survey-7: a term that reads as a link — a dotted host, then a path — is
   // matched by lib/seen.js's key, so every way of writing one source hits the
   // same pages. Any other term keeps the plain substring match.
   const URLISH = /^(?:https?:\/\/)?(?:[a-z0-9-]+\.)+[a-z]{2,}\/\S*$/i;
   const LINK = /(?:https?:\/\/)?(?:[a-z0-9-]+\.)+[a-z]{2,}\/[^\s)\]>'"`|,]+/gi;

   function keyOf(term) {
       return URLISH.test(term) ? seen.normalize(term).key : null;
   }

   // The keys one line names: a `sources:` line through parseSources, any
   // other link through normalize.
   function keysOf(line) {
       const keys = [];
       const src = /^sources:\s*(.*)$/i.exec(line.trim());
       if (src) for (const s of seen.parseSources(src[1])) keys.push(s.key);
       for (const m of line.match(LINK) || []) keys.push(seen.normalize(m).key);
       return keys;
   }

   function lineHits(line, term, key) {
       if (line.toLowerCase().includes(term)) return true;
       return key !== null && keysOf(line).some((k) => k === key || k.startsWith(key + '/'));
   }
   ```

   In `scripts/why.js`, replace the whole `pageRow` function (currently `function pageRow(dir, rel, kind, terms, skipped) {` through its closing `}`) with:

   ```js
   function pageRow(dir, rel, kind, terms, keys, skipped) {
       const file = path.join(dir, ...rel.split('/'));
       let text;
       try {
           if (fs.statSync(file).size > MAX_BYTES) {
               skipped.push(rel + ' 過大');
               return null;
           }
           text = fs.readFileSync(file, 'utf8');
       } catch (e) {
           skipped.push(rel + ' 讀不了');
           return null;
       }
       const hay = (rel + '\n' + text).toLowerCase();
       const lines = text.split(/\r?\n/);
       const has = (t, i) => hay.includes(t) || (keys[i] !== null && lines.some((l) => lineHits(l, t, keys[i])));
       if (!terms.every(has)) return null;
       const at = lines.findIndex((l) => lineHits(l, terms[0], keys[0]));
       const near = at < 0 ? [] : [lines[at - 1], lines[at + 1]].filter((l) => l !== undefined && l.trim() !== '').map(cut);
       // judge-8: `judge.js record --supersedes` stamps the older judgement.
       const by = (docs.frontmatter(text) || {}).superseded_by;
       return {
           date: dateOf(dir, rel, text),
           kind,
           where: rel + ':' + (at < 0 ? 1 : at + 1),
           text: at < 0 ? docsearch.titleOf(text, rel) : cut(lines[at]),
           around: near,
           link: kind === 'TODO' ? todoSha(text) : null,
           superseded: by ? path.posix.basename(by.replace(/\\/g, '/')).replace(/\.md$/, '') : null,
           page: true,
       };
   }
   ```

   In `scripts/why.js`, in `why(dir, raw)`, replace the first line `const terms = raw.map((t) => String(t).toLowerCase());` and the two `pageRow(` calls so the top of the function reads:

   ```js
   function why(dir, raw) {
       const terms = raw.map((t) => String(t).toLowerCase());
       const keys = raw.map((t) => keyOf(String(t)));
       const rows = [];
       const skipped = [];
       if (!docs.read(dir).tree && !docs.detect(dir)) skipped.push('docs 樹（沒有 .fankeel/docs.json，也認不出 docs/ 的樣式）');
       for (const p of docsearch.pagesOf(dir, ROLES)) {
           const r = pageRow(dir, p.rel, kindOf(p), terms, keys, skipped);
           if (r) rows.push(r);
       }
       for (const rel of briefs(dir)) {
           const r = pageRow(dir, rel, 'brief', terms, keys, skipped);
           if (r) rows.push(r);
       }
   ```

   （其後 `const notes = [];` 起不動。）

   In `scripts/why.js`, in `format()`, replace the row line `lines.push([r.date || '----------', r.kind, r.where, r.text].join('  ') + (r.link ? '  ' + r.link : ''));` with:

   ```js
           lines.push([r.date || '----------', r.kind, r.where, r.text].join('  ') + (r.link ? '  ' + r.link : '') + (r.superseded ? '  （已被 ' + r.superseded + ' 修正）' : ''));
   ```

4. 跑它、看它通過：

   ```sh
   node --test tests/why.test.js tests/why-no-tree.test.js tests/why-skills.test.js
   ```

   預期全綠；既有的 11 個 `tests/why.test.js` 測試不改一行。

5. Commit：`git add scripts/why.js tests/why.test.js`，訊息 `feat: why.js matches links through lib/seen.js and marks superseded judgements`。

## Task 2: judge.js 的 sources:、標題與 --supersedes，並為 collide 判決蓋章

**Files:**
- Modify: `scripts/judge.js` — `firstLine()` 跳過 `record:`／`sources:`；frontmatter 加 `sources:`；`--supersedes` 旗標與 `supersede()`、`supersedeProblem()`
- Modify: `docs/90-agent/judgements/2026-11-13-parallel-sessions-collide.md` — frontmatter 多一行 `superseded_by: 2026-11-13-parallel-sessions-overlap.md`
- Read: `lib/seen.js` — `parseSources`（C 組產出，不改）
- Read: `lib/docs.js` — `frontmatter(text)`
- Read: `docs/90-agent/judgements/2026-11-13-parallel-sessions-overlap.md` — 修正 collide 的那份新判決（`:76`「上一份判決寫『升版零重複』不成立」）
- Test: `tests/judge.test.js`

**Interfaces:**
- Consumes: `seen.parseSources(line: string) → Array<{ kind, key, display, at }>`；`docs.frontmatter(text) → object | null`；Task 1 的 `format()` 列尾 `（已被 <檔名> 修正）`（只用在步驟 6 的真實 repo 驗收）。
- Produces: `judge.js record ... --supersedes <舊判決.md>`；`module.exports` 加 `sourcesOf(brief: string) → string[]`、`supersedeProblem(oldFile: string) → string | null`、`supersede(oldFile: string, newFile: string) → string`（回寫進的相對路徑）。舊判決 frontmatter 一行 `superseded_by: <從舊檔資料夾到新檔的 posix 相對路徑>`。

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:455).

1. 寫會失敗的測試。

   In `tests/judge.test.js`, replace the import line `const { firstLine, freePath, indexRow } = require('../scripts/judge.js');` with:

   ```js
   const { firstLine, freePath, indexRow, sourcesOf, supersede, supersedeProblem } = require('../scripts/judge.js');
   const seen = require('../lib/seen.js');
   ```

   In `tests/judge.test.js`, at the end of the file, add:

   ```js
   // survey-7: judgement 92's judged column read `record: …` — the brief's
   // header lines name nothing, so the title is the first line after them.
   test('firstLine skips record: and sources: header lines as it skips html: yes', () => {
       assert.equal(firstLine('record: docs/90-agent/judgements/x.md\n\n# 88 — 撞過嗎？\n'), '88 — 撞過嗎？');
       assert.equal(firstLine('sources: github.com/a/b@abc1234\nhtml: yes\n# Which repo?\n'), 'Which repo?');
       assert.equal(firstLine('# Which ramp?\nsources: x\n'), 'Which ramp?');
   });

   test('record copies the brief\'s sources: line into the frontmatter, normalised through lib/seen.js', () => {
       const root = seed();
       const line = 'https://github.com/MattPocock/skills.git@abc1234, https://youtu.be/ZZ19zhYnDKY';
       fs.writeFileSync(path.join(root, 'brief.md'), 'record: docs/judgements/old.md\nsources: ' + line + '\n\n# Which repo?\n\noptions: a, b\n');
       const out = run(root, ['record', '--session', A, '--brief', path.join(root, 'brief.md'), '--answer', path.join(root, 'answer.md'), '--slug', 'repo']);
       assert.equal(out.code, 0, out.out);
       const text = fs.readFileSync(judgementFile(root), 'utf8');
       const fm = text.split('\n---\n')[0];
       const want = 'sources: ' + seen.parseSources(line).map((s) => s.display).join(', ');
       assert.ok(fm.split('\n').includes(want), fm);
       assert.match(want, /mattpocock\/skills@abc1234/i);
       assert.ok(!want.includes('https://'), want);
       assert.match(text, /^# Which repo\?$/m);
       assert.deepEqual(sourcesOf('# Title\nsources: ' + line + '\n'), [], 'a sources: line below the title is body text');
   });

   test('a brief with no sources: line writes no sources: key', () => {
       const root = seed();
       run(root, ['record', '--session', A, '--brief', path.join(root, 'brief.md'), '--answer', path.join(root, 'answer.md'), '--slug', 'ramp']);
       assert.ok(!/^sources:/m.test(fs.readFileSync(judgementFile(root), 'utf8')));
   });

   // judge-8: the collide judgement read as its old conclusion after overlap.md:76 corrected it.
   function oldJudgement(root, name, eol) {
       const dir = path.join(root, 'docs', 'judgements');
       fs.mkdirSync(dir, { recursive: true });
       const file = path.join(dir, name);
       fs.writeFileSync(file, ['---', 'judged: 2026-11-13T07:50:27.506Z', 'model: fable 5.2', 'human: yes', '---', '', '# 87 — 撞檔嗎？', '', '升版零重複', ''].join(eol || '\n'));
       return file;
   }

   test('record --supersedes stamps superseded_by: on the old judgement and changes nothing else in it', () => {
       const root = seed();
       const old = oldJudgement(root, '2026-11-13-parallel-sessions-collide.md');
       const before = fs.readFileSync(old, 'utf8');
       const out = run(root, ['record', '--session', A, '--brief', path.join(root, 'brief.md'), '--answer', path.join(root, 'answer.md'), '--slug', 'parallel-sessions-overlap', '--supersedes', old]);
       assert.equal(out.code, 0, out.out);
       const fresh = fs.readdirSync(path.dirname(old)).find((f) => f.endsWith('-parallel-sessions-overlap.md'));
       assert.ok(fresh, 'no new judgement');
       const after = fs.readFileSync(old, 'utf8');
       assert.match(after, new RegExp('^superseded_by: ' + fresh.replace(/\./g, '\\.') + '$', 'm'));
       assert.equal(after.replace(/^superseded_by: .*\n/m, ''), before);
       assert.ok(after.indexOf('superseded_by:') < after.indexOf('\n---\n', 4) + 1);
       assert.match(out.out, /^superseded: .+parallel-sessions-collide\.md — superseded_by: \d{4}-\d{2}-\d{2}-parallel-sessions-overlap\.md$/m);
   });

   test('record without --supersedes leaves every other judgement byte-identical', () => {
       const root = seed();
       const old = oldJudgement(root, '2026-11-13-parallel-sessions-collide.md');
       const before = fs.readFileSync(old);
       assert.equal(run(root, ['record', '--session', A, '--brief', path.join(root, 'brief.md'), '--answer', path.join(root, 'answer.md'), '--slug', 'parallel-sessions-overlap']).code, 0);
       assert.deepEqual(fs.readFileSync(old), before);
   });

   test('--supersedes on a missing file, a file with no frontmatter, or one already superseded exits 1 and files nothing', () => {
       const root = seed();
       const args = ['record', '--session', A, '--brief', path.join(root, 'brief.md'), '--answer', path.join(root, 'answer.md'), '--slug', 'next'];
       const missing = run(root, args.concat(['--supersedes', path.join(root, 'nope.md')]));
       assert.equal(missing.code, 1);
       assert.match(missing.out, /--supersedes/);
       const bare = path.join(root, 'bare.md');
       fs.writeFileSync(bare, '# no frontmatter\n');
       assert.equal(run(root, args.concat(['--supersedes', bare])).code, 1);
       const old = oldJudgement(root, '2026-11-13-a.md');
       supersede(old, path.join(path.dirname(old), '2026-11-13-b.md'));
       const twice = run(root, args.concat(['--supersedes', old]));
       assert.equal(twice.code, 1);
       assert.match(twice.out, /2026-11-13-b\.md/);
       assert.equal(fs.readdirSync(path.dirname(old)).filter((f) => f.endsWith('-next.md')).length, 0);
   });

   test('supersede keeps a CRLF file CRLF and returns the relative path it wrote', () => {
       const root = seed();
       const old = oldJudgement(root, '2026-11-13-crlf.md', '\r\n');
       assert.equal(supersedeProblem(old), null);
       const rel = supersede(old, path.join(root, 'docs', 'judgements', 'later', '2026-11-14-new.md'));
       assert.equal(rel, 'later/2026-11-14-new.md');
       const text = fs.readFileSync(old, 'utf8');
       assert.ok(text.includes('human: yes\r\nsuperseded_by: later/2026-11-14-new.md\r\n---\r\n'), JSON.stringify(text.slice(0, 120)));
   });
   ```

2. 跑它、看它失敗：

   ```sh
   node --test tests/judge.test.js
   ```

   預期新測試失敗（`sourcesOf` 不是函式、`--supersedes` 被忽略、標題是 `record: …`）。

3. 寫最小實作。

   In `scripts/judge.js`, beside the other requires (after `const { parseModel } = require('../lib/title.js');`), add:

   ```js
   const seen = require('../lib/seen.js');
   ```

   In `scripts/judge.js`, in the literal `OPTIONS` table, after `answers: { type: 'string' },`, add:

   ```js
       supersedes: { type: 'string' },
   ```

   In `scripts/judge.js`, replace the whole `firstLine` function with:

   ```js
   // judge-12: `html: yes` opened briefs while it decided the page; it names nothing.
   // survey-7: `record:` (judgement 92's judged column) and `sources:` head a
   // brief the same way and name nothing either.
   const HEADER = /^(?:html:\s*yes|record:.*|sources:.*)$/i;

   function firstLine(text) {
       const line = text.split('\n').map((l) => l.replace(/^#+\s*/, '').trim()).find((l) => l && !HEADER.test(l)) || '';
       return line.length > 120 ? line.slice(0, 117) + '…' : line;
   }

   // survey-7: the brief's own `sources:` line, read among the header lines
   // above its first other line, each source written as lib/seen.js displays it.
   function sourcesOf(brief) {
       for (const raw of brief.split('\n')) {
           const l = raw.replace(/^#+\s*/, '').trim();
           if (!l) continue;
           const m = /^sources:\s*(.*)$/i.exec(l);
           if (m) return seen.parseSources(m[1]).map((s) => s.display);
           if (!HEADER.test(l)) return [];
       }
       return [];
   }

   // judge-8: overlap.md:76 corrected the collide judgement, and collide still
   // read as its old conclusion. The older file says so in its own frontmatter,
   // so why.js can print it beside the row.
   const FRONTMATTER_CLOSE = /^(---\r?\n[\s\S]*?)(\r?\n---\r?(?:\n|$))/;

   function supersedeProblem(oldFile) {
       if (!fs.existsSync(oldFile)) return '--supersedes: no judgement at ' + oldFile;
       const text = fs.readFileSync(oldFile, 'utf8');
       if (!FRONTMATTER_CLOSE.test(text)) return '--supersedes: ' + oldFile + ' has no frontmatter to stamp.';
       const by = (docs.frontmatter(text) || {}).superseded_by;
       if (by) return '--supersedes: ' + oldFile + ' is already superseded_by ' + by + '; it is stamped once.';
       return null;
   }

   function supersede(oldFile, newFile) {
       const text = fs.readFileSync(oldFile, 'utf8');
       const head = FRONTMATTER_CLOSE.exec(text)[1];
       const eol = text.includes('\r\n') ? '\r\n' : '\n';
       const rel = posix(path.relative(path.dirname(oldFile), newFile));
       fs.writeFileSync(oldFile, head + eol + 'superseded_by: ' + rel + text.slice(head.length));
       return rel;
   }
   ```

   In `scripts/judge.js`, in `record(opts)`, directly after the line `if (!/^[a-z0-9][a-z0-9-]*$/.test(opts.slug)) fail('--slug is lowercase ascii, digits and dashes.');`, add:

   ```js
       const oldFile = opts.supersedes ? path.resolve(opts.supersedes) : null;
       if (oldFile) {
           const problem = supersedeProblem(oldFile);
           if (problem) fail(problem + ' Nothing was filed.');
       }
   ```

   In `scripts/judge.js`, in `record(opts)`, replace the line `'human: ' + (human ? 'yes' : 'no'),` in the `body` array with:

   ```js
           'human: ' + (human ? 'yes' : 'no'),
           ...(sourcesOf(brief).length ? ['sources: ' + sourcesOf(brief).join(', ')] : []),
   ```

   In `scripts/judge.js`, in `record(opts)`, directly after `fs.writeFileSync(file, body);`, add:

   ```js
       const stamped = oldFile ? supersede(oldFile, file) : null;
   ```

   In `scripts/judge.js`, in `record(opts)`, replace the line `'fankeel — judgement filed: ' + file,` in the `lines` list with:

   ```js
           'fankeel — judgement filed: ' + file,
           stamped ? 'superseded: ' + oldFile + ' — superseded_by: ' + stamped : [],
   ```

   In `scripts/judge.js`, in `main(argv)`, replace the whole `if (verb !== 'record') fail(...)` usage line with:

   ```js
       if (verb !== 'record') fail('judge.js record --session <id> --brief <path> (--answer <path|-> | --transcript <jsonl>) --slug <slug> [--model <m>] [--root <dir>] [--project <dir>] [--supersedes <old judgement.md>]\njudge.js answered --session <id> --record <judgement.md> --answers <path|->\njudge.js followup --session <id> --record <judgement.md> --answers <path|->\njudge.js html <judgement.md>');
   ```

   In `scripts/judge.js`, replace the last line `module.exports = { firstLine, freePath, indexRow, answerFromTranscript };` with:

   ```js
   module.exports = { firstLine, freePath, indexRow, answerFromTranscript, sourcesOf, supersede, supersedeProblem };
   ```

   （`'superseded: …'` 那格在沒有 `--supersedes` 時是 `[]`，`warned.concat(...)` 會把空陣列攤平掉，所以輸出不多一行。）

4. 跑它、看它通過：

   ```sh
   node --test tests/judge.test.js tests/judge-reply.test.js tests/judge-followup.test.js tests/judge-page.test.js tests/judge-station.test.js tests/judge-station-roots.test.js tests/skills.test.js
   ```

   預期全綠；`tests/skills.test.js` 證明新旗標被 `acceptedFlags()` 讀到。

5. 為真實的 collide 判決蓋章。overlap 判決已在 11-13 歸檔，不再 record 第二份；用同一個 `supersede()`：

   ```sh
   node -e "const j=require('./scripts/judge.js');const o='docs/90-agent/judgements/2026-11-13-parallel-sessions-collide.md';const p=j.supersedeProblem(o);if(p)throw new Error(p);console.log(j.supersede(o,'docs/90-agent/judgements/2026-11-13-parallel-sessions-overlap.md'))"
   ```

   預期印 `2026-11-13-parallel-sessions-overlap.md`。`git diff docs/90-agent/judgements/2026-11-13-parallel-sessions-collide.md` 只多一行：

   ```text
   +superseded_by: 2026-11-13-parallel-sessions-overlap.md
   ```

6. 在真實 repo 上驗 Task 1 的記號（Task 1 已完成才跑）：

   ```sh
   node scripts/why.js 2026-11-13-parallel-sessions-collide --limit 50
   ```

   預期 collide 那列（`判決  docs/90-agent/judgements/2026-11-13-parallel-sessions-collide.md:1`）尾端是 `（已被 2026-11-13-parallel-sessions-overlap 修正）`；overlap 那列沒有記號。

7. Commit：`git add scripts/judge.js tests/judge.test.js docs/90-agent/judgements/2026-11-13-parallel-sessions-collide.md`，訊息 `feat: judge.js records sources: and --supersedes; collide judgement superseded by overlap`。

## Coverage

| promise | task |
|---|---|
| `judge.js record` 把 brief 首行的 `sources:` 經 `lib/seen.js` 正規化後抄進判決 frontmatter。 | Task 2 |
| `judge.js` 對 `record:` 首行的 brief 印出正確標題（`firstLine()` 跳過 `record:` 與 `sources:`）。 | Task 2 |
| `why.js` 改用 `lib/seen.js` 的正規化，任何網址寫法都命中同一份判決。 | Task 1 |
| 對 collide 判決跑一次帶 `--supersedes` 的 record 後，why.js 命中 collide 的列印出「已被 overlap 修正」記號；不帶參數時舊檔 front matter 不變。 | Task 2（`--supersedes`、不帶參數不變、真實 collide 蓋章與驗收）、Task 1（`why.js` 列尾記號） |
