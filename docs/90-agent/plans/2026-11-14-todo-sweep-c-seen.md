---
status: design-intent
last_verified: 2026-11-14
---

# 看過的外部來源索引 Implementation Plan

**Goal:** 新增 `lib/seen.js` 與 `scripts/seen.js`，把分析過的 GitHub 專案、影片、帳號與文章從判決 frontmatter 的 `sources:` 行生成一張 `docs/90-agent/reference/seen.md`，回填舊判決，並以它取代手寫的 `tiktok-sources.md`。
**Architecture:** `lib/seen.js` 是純函式：網址正規化（共用介面的 `normalize`／`parseSources`，D 組的 `judge.js` 與 `why.js` 也用它）、收集判決與側檔 `.fankeel/seen.json`、彙總成每個來源一列、渲染、查詢、候選、插入 frontmatter 行。`scripts/seen.js` 是薄殼（`gen [--check]`、`find`、`add`、`note`、`candidates`、`backfill`）。資料先回填、再生成、逐格核對四列 TikTok 事實，最後才刪舊頁、換索引列。
**Tech Stack:** Node `>=22.13`（`package.json:8`），`node:test`，無任何相依套件；`lib/docs.js` 的 `frontmatter`、`bucketFor`，`scripts/docs-audit.js` 的 `sweep`。
**Spec:** [2026-11-14-todo-sweep-index.md](2026-11-14-todo-sweep-index.md)
**Planned at:** ce8a70565

## Global Constraints

- 本 repo 沒有 `CLAUDE.md`；慣例在 `CONTRIBUTING.md`，以下逐字取自它、`package.json` 與 `.fankeel/map.md`。
- `lib/*.js`：「Pure functions, tested directly. Nothing in `lib/` reaches into `scripts/` or `hooks/` — only the other direction.」（`CONTRIBUTING.md:20`）
- `scripts/*.js`：「Thin wrappers over `lib/`.」（`CONTRIBUTING.md:21`）
- 測試：「`node --test`. Every exported name needs an importer, and a new file has to be staged (`git add`) before `tests/source.test.js` can see it.」（`CONTRIBUTING.md:24`；斷言在 `tests/source.test.js:144`，測試的 import 也算）
- 文件：「A new or renamed page gets its index row in the same change.」（`CONTRIBUTING.md:25`）；索引是 `docs/README.md`（`.fankeel/map.md:22`）。
- 不加相依套件：「no new dependency」（`CONTRIBUTING.md:41`）；`package.json` 沒有 `dependencies`。
- `engines.node` 是 `>=22.13`（`package.json:8`）。
- 只跑自己的測試檔：`node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/seen.test.js`（旗標抄自 `package.json:11`）。
- 暫存資料夾一律取自 `tests/tmp.js`（`.fankeel/map.md:89`：「tmp.js is where every scratch directory comes from」）。
- 生成頁 frontmatter 照 `docs/90-agent/reference/documents.md:259,261` 的約定：`status: generated`、`source_of_truth: generated-by scripts/seen.js`。
- `docs/90-agent/reference` 是 reference 桶，`docs/90-agent/judgements` 是 report 桶（`.fankeel/map.md:24-25`）；`docs-check` 不查 report 桶（`scripts/docs-check.js:258`）。
- `skills/fankeel-ask/SKILL.md` 的上限是 9400 bytes（index 的 `## 共用介面`，由 A 組寫進 `tests/skill-size.test.js`）；ce8a70565 時它是 8605 bytes。
- 改在來源 repo `F:/ymlab/fankeel`，不改 `F:/ymlab/fankeel-dist`。
- commit 標題沿用 `feat:`／`fix:`／`docs:`／`chore:` 前綴（`git log`），結尾加 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。

## Risks

- 共用介面寫「`key` 小寫」，設計（判決 92 Summary 三之 2）寫「路徑保留大小寫」、YouTube ID 分大小寫 — Task 1 — 只把 repo 的鍵、主機名與 handle 轉小寫，影片 ID 與文章路徑保留原樣；測試表裡 `ZZ19zhYnDKY` 以原大小寫出現。D 組的 `why.js` 本來就用小寫子字串比對，不受影響。
- Windows checkout 把 `seen.md` 轉成 CRLF，`gen --check` 會誤判過期 — Task 1 — `gen --check` 比對前把 `\r\n` 換成 `\n`，測試直接寫一份 CRLF 版本驗證。
- D 組之後歸檔一份帶 `sources:` 的判決，真實 repo 的 `gen --check` 測試就紅，直到有人重跑 `seen.js gen` — Task 2 — 測試名稱與失敗訊息寫明要跑 `node scripts/seen.js gen`；`judge.js record` 歸檔後重生是 D 組的事，不在 `## 共用介面`，見回報。
- mattpocock/skills 與 addyosmani/agent-skills 的分析是決策紀錄 `docs/03-decisions/2026-09-24-skill-repos.md`，沒有判決檔 — Task 2 — 用 `seen.js add --judgement docs/03-decisions/...` 登記進 `.fankeel/seen.json`；`find` 的輸出列那份決策紀錄與 2026-09-24。
- 回填要改二十多份判決，超過 `FILE_CAP`（3，`lib/plantasks.js:409`）— Task 2 — 每份只在 frontmatter 加一行，所以 Modify 都寫成 `:1-12` 的範圍；lint 的 FILE_CAP 那行照實留下。
- 判決 92 沒查 `docs-check` 會不會把 frontmatter 裡不帶 scheme 的網址當路徑 — Task 2 — 回填與生成後跑一次 `node scripts/docs-check.js`，判決在 report 桶本來就不查（`scripts/docs-check.js:258`），重點看 `seen.md` 有沒有新項目。
- docs-audit 是否把生成頁當過期：已核 `scripts/docs-audit.js:541` 的 `claims = claimsCurrent && !isGenerated`，與 `lib/docs.js:542` 的 `isGenerated` — Task 1 — 用 `audit.sweep` 對一份生成頁和一份同內容的手寫頁實跑，只有手寫頁進 drift；本組以外不必改任何檔。

## Task 1: `lib/seen.js`、`scripts/seen.js` 與 fankeel-ask 的 `sources:` 規則

**Files:**
- Modify: `lib/seen.js` — 新檔：正規化、解析、收集、彙總、渲染、查詢、候選、插入 frontmatter 行
- Modify: `scripts/seen.js` — 新檔：`gen [--check]`、`find`、`add`、`note`、`candidates`、`backfill`
- Modify: `skills/fankeel-ask/SKILL.md` — 步驟 1 加 `sources:` 規則；步驟 3 的 frontmatter 鍵清單加 `sources`
- Read: `lib/docs.js` — `frontmatter`（:412）、`bucketFor`（:272）、`write`、`PRESETS`
- Read: `scripts/docs-audit.js` — `sweep(root, since, now)` 與它的 `drift`（:541 的生成頁豁免）
- Read: `tests/tmp.js` — 暫存資料夾
- Read: `scripts/input-check.js` — the --skills size check
- Read: `tests/docs-audit.test.js` — `tree()` 以 mtime 定年齡的做法（:30-42、:89-99）
- Read: `tests/skill-size.test.js` — `'fankeel-ask'` 的上限（A 組改成 9400 後才開工）
- Read: `docs/90-agent/judgements/2026-11-13-analysed-sources-index.md` — Summary 三的正規化表、`@` 規則、頁的欄位
- Test: `tests/seen.test.js`

**Interfaces:**
- Consumes: `docs.frontmatter(text) → object | null`、`docs.bucketFor(root, 'judgements') → { rel }`、`audit.sweep(root, since, now) → { drift: [{ file }] }`；A 組的 `'fankeel-ask': 9400`。
- Produces（D 組依 `## 共用介面` 使用前兩個）:
  - `normalize(raw: string) → { kind: 'github' | 'video' | 'account' | 'article', key: string, display: string, at: string | null }`
  - `parseSources(line: string) → Array<同上>`（逗號加空白分隔，可帶 `sources:` 前綴，空字串回 `[]`）
  - `KINDS`、`HEADINGS`、`PAGE = 'docs/90-agent/reference/seen.md'`、`SIDE = '.fankeel/seen.json'`
  - `sightings(root) → Array<{ kind, key, display, at, title, rel, date, pick }>`、`rows(sightings, notes) → Array<{ kind, key, name, title, first, last, at, pick, note, records: [{ rel, date }] }>`、`render(rows, pageRel?) → string`、`find(rows, raw) → { query, hits, near }`、`candidates(root) → Array<{ rel, reasons, urls }>`、`insertSources(text, raws) → string`、`readSide(root)`、`writeSide(root, side)`、`dateOf(root, rel)`、`titleKey(title)`
  - `scripts/seen.js` 的 `main(argv) → { code, text }`；`find` 命中時 exit 0，每列記錄印成 `  <YYYY-MM-DD>  <repo 相對路徑>`；沒命中印 `not seen: <display>` 並 exit 1。

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:455).

1. 確認 A 組已落地：`tests/skill-size.test.js` 裡 `'fankeel-ask'` 是 `9400`。不是就停下回報。

2. Write the failing test. Create `tests/seen.test.js`:

   In `tests/seen.test.js`, the whole file:

   ```js
   'use strict';

   // lib/seen.js and scripts/seen.js: the analysed-sources index. The design is
   // Summary 三 of docs/90-agent/judgements/2026-11-13-analysed-sources-index.md.

   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const tmp = require('./tmp.js');
   const docs = require('../lib/docs.js');
   const audit = require('../scripts/docs-audit.js');
   const seen = require('../lib/seen.js');
   const { KINDS, normalize, parseSources } = seen;
   const { main } = require('../scripts/seen.js');

   // [raw, kind, key, at]. The first six forms have occurred in judgements; the
   // rest are the ones the design expects next.
   const TABLE = [
       ['https://www.youtube.com/live/ZZ19zhYnDKY', 'video', 'youtube.com/watch?v=ZZ19zhYnDKY', null],
       ['https://vt.tiktok.com/ZSpN3Uqeb/', 'video', 'vt.tiktok.com/ZSpN3Uqeb', null],
       ['https://www.tiktok.com/@janm_ux/video/7702490324710542614', 'video', 'tiktok.com/@janm_ux/video/7702490324710542614', null],
       ['https://www.tiktok.com/@ux_snacks?_r=1&_t=ZS-9B78SK4Dfnx', 'account', 'tiktok.com/@ux_snacks', null],
       ['https://x.com/karpathy/status/2015883857489522876', 'article', 'x.com/karpathy/status/2015883857489522876', null],
       ['https://arxiv.org/abs/2401.01234', 'article', 'arxiv.org/abs/2401.01234', null],
       ['youtube.com/watch?v=ZZ19zhYnDKY', 'video', 'youtube.com/watch?v=ZZ19zhYnDKY', null],
       ['youtu.be/ZZ19zhYnDKY', 'video', 'youtube.com/watch?v=ZZ19zhYnDKY', null],
       ['https://m.youtube.com/watch?v=ZZ19zhYnDKY&t=42s&si=abc', 'video', 'youtube.com/watch?v=ZZ19zhYnDKY', null],
       ['https://www.youtube.com/shorts/ZZ19zhYnDKY', 'video', 'youtube.com/watch?v=ZZ19zhYnDKY', null],
       ['https://www.youtube.com/@SomeChannel', 'account', 'youtube.com/@somechannel', null],
       ['https://www.tiktok.com/@UX_Snacks/photo/7702490324710542614?is_from_webapp=1', 'video', 'tiktok.com/@ux_snacks/photo/7702490324710542614', null],
       ['https://mobile.twitter.com/karpathy/status/2015883857489522876', 'article', 'x.com/karpathy/status/2015883857489522876', null],
       ['https://arxiv.org/pdf/2401.01234v2', 'article', 'arxiv.org/abs/2401.01234', null],
       ['https://zed.dev/blog/delta-public-beta/?utm_source=news&b=2&a=1#top', 'article', 'zed.dev/blog/delta-public-beta?a=1&b=2', null],
       ['（https://zed.dev/blog/delta-public-beta）。', 'article', 'zed.dev/blog/delta-public-beta', null],
       ['https://github.com/MattPocock/Skills.git', 'github', 'mattpocock/skills', null],
       ['github.com/mattpocock/skills/tree/main/skills', 'github', 'mattpocock/skills', null],
       ['github.com/mattpocock/skills/issues/12', 'github', 'mattpocock/skills', null],
       ['GoogleChrome/modern-web-guidance@4dd9683', 'github', 'googlechrome/modern-web-guidance', '4dd9683'],
       ['tiktok.com/@ux_snacks@2026-10-26', 'account', 'tiktok.com/@ux_snacks', '2026-10-26'],
   ];

   test('every way of writing one source normalises to one key', () => {
       for (const [raw, kind, key, at] of TABLE) {
           const got = normalize(raw);
           assert.deepEqual([got.kind, got.key, got.at], [kind, key, at], raw);
           assert.ok(KINDS.includes(got.kind), raw);
       }
   });

   test('display keeps a repo\'s case and the @ suffix; the key does neither', () => {
       assert.deepEqual(normalize('https://github.com/GoogleChrome/modern-web-guidance@4dd9683'),
           { kind: 'github', key: 'googlechrome/modern-web-guidance', display: 'GoogleChrome/modern-web-guidance@4dd9683', at: '4dd9683' });
       assert.equal(normalize('tiktok.com/@ux_snacks@2026-10-26').display, 'tiktok.com/@ux_snacks@2026-10-26');
   });

   test('only a final @ counts, a sha only on a repo and a date only on an address', () => {
       assert.equal(normalize('tiktok.com/@ux_snacks').at, null);
       assert.equal(normalize('owner/name@2026-10-26').at, null);
       const addr = normalize('example.com/page@abcdef1');
       assert.equal(addr.at, null);
       assert.equal(addr.key, 'example.com/page@abcdef1');
   });

   test('parseSources splits on a comma and a space; an empty line is no sources', () => {
       assert.deepEqual(parseSources(''), []);
       assert.deepEqual(parseSources('sources: GoogleChrome/modern-web-guidance@4dd9683, youtube.com/watch?v=ZZ19zhYnDKY, tiktok.com/@ux_snacks@2026-10-26, zed.dev/blog/delta-public-beta')
           .map((s) => s.display), ['GoogleChrome/modern-web-guidance@4dd9683', 'youtube.com/watch?v=ZZ19zhYnDKY', 'tiktok.com/@ux_snacks@2026-10-26', 'zed.dev/blog/delta-public-beta']);
   });

   const J = 'docs/90-agent/judgements/';
   function fixture() {
       const root = tmp('fankeel-seen-');
       const put = (rel, body) => {
           const f = path.join(root, ...rel.split('/'));
           fs.mkdirSync(path.dirname(f), { recursive: true });
           fs.writeFileSync(f, body);
       };
       const judgement = (date, h1, sources, pick) => '---\njudged: ' + date + 'T10:00:00.000Z\nmodel: fable\n'
           + (sources ? 'sources: ' + sources + '\n' : '') + '---\n\n# ' + h1 + '\n\n## Question\n\nq\n\n## Answer\n\npick: ' + pick + '\n';
       put(J + '2026-11-08-ux-snacks-deep-extract.md', judgement('2026-11-08', '@ux_snacks 深度提取', 'tiktok.com/@ux_snacks@2026-10-26', 'take the rules'));
       put(J + '2026-11-08-janm-ux-design-skills.md', judgement('2026-11-08', 'janm', 'tiktok.com/@janm_ux/video/7702490324710542614', 'no'));
       put(J + '2026-11-13-ai-engineer-summit-2026.md', judgement('2026-11-13', 'summit', 'youtube.com/watch?v=ZZ19zhYnDKY', 'cite-check first'));
       put(J + '2026-11-13-video-five-repos.md', judgement('2026-11-13', 'five repos', 'GoogleChrome/modern-web-guidance@4dd9683, shadcn/improve', 'take two'));
       put(J + '2026-11-13-video-five-repos.html', '<html></html>\n');
       put(J + '2026-11-10-tiktok-ux-by-project-type.md', judgement('2026-11-10', 'TikTok UX by project type', '', 'split by nature'));
       put('docs/03-decisions/2026-09-24-skill-repos.md', '# skill repos\n');
       return { root, put, read: (rel) => fs.readFileSync(path.join(root, ...rel.split('/')), 'utf8') };
   }

   test('gen writes four-section page, newest first; --check is green until a judgement changes', () => {
       const { root, put, read } = fixture();
       assert.equal(main(['gen', '--check', '--root', root]).code, 1, 'no page yet is a stale page');
       assert.equal(main(['gen', '--root', root]).code, 0);
       const page = read(seen.PAGE);
       assert.match(page, /^---\nstatus: generated\nsource_of_truth: generated-by scripts\/seen\.js\n---\n/);
       assert.match(page, /^# 看過的外部來源$/m);
       assert.deepEqual(page.match(/^## .+$/gm), ['## GitHub 專案', '## 影片', '## 帳號、頻道與清單'], 'an empty section is not printed');
       assert.match(page, /^\| 來源 \| 第一次看 \| 最近一次看 \| 涵蓋到 \| 結論一句 \| 備註 \| 紀錄 \|$/m);
       assert.match(page, /\| \[tiktok\.com\/@ux_snacks\]\(https:\/\/tiktok\.com\/@ux_snacks\) \| 2026-11-08 \| 2026-11-08 \| 2026-10-26 \| take the rules \|  \| \[2026-11-08\]\(\.\.\/judgements\/2026-11-08-ux-snacks-deep-extract\.md\) \|/);
       assert.match(page, /\[GoogleChrome\/modern-web-guidance\]\(https:\/\/github\.com\/GoogleChrome\/modern-web-guidance\) \| 2026-11-13 \| 2026-11-13 \| 4dd9683 \|/);
       assert.ok(page.indexOf('ZZ19zhYnDKY') < page.indexOf('janm_ux'), 'newest first within 影片');
       assert.equal(main(['gen', '--check', '--root', root]).code, 0);
       fs.writeFileSync(path.join(root, ...seen.PAGE.split('/')), page.replace(/\n/g, '\r\n'));
       assert.equal(main(['gen', '--check', '--root', root]).code, 0, 'CRLF from a Windows checkout is the same page');
       put(J + '2026-11-14-new.md', '---\njudged: 2026-11-14T00:00:00.000Z\nsources: zed.dev/blog/delta-public-beta\n---\n\n# new\n');
       const stale = main(['gen', '--check', '--root', root]);
       assert.equal(stale.code, 1);
       assert.match(stale.text, /run node scripts\/seen\.js gen/);
   });

   test('find: every spelling hits one row; an account lists its videos, a video falls back to its account', () => {
       const { root } = fixture();
       const yt = main(['find', 'youtu.be/ZZ19zhYnDKY', '--root', root]);
       assert.equal(yt.code, 0);
       assert.match(yt.text, /^  2026-11-13  docs\/90-agent\/judgements\/2026-11-13-ai-engineer-summit-2026\.md$/m);
       assert.match(main(['find', 'https://www.youtube.com/live/ZZ19zhYnDKY?si=x', '--root', root]).text, /ai-engineer-summit-2026/);
       assert.match(main(['find', 'https://github.com/googlechrome/modern-web-guidance', '--root', root]).text,
           /^GoogleChrome\/modern-web-guidance — GitHub 專案 — 第一次看 2026-11-13，最近一次看 2026-11-13，看到 4dd9683$/m);
       assert.match(main(['find', 'tiktok.com/@ux_snacks/video/1', '--root', root]).text,
           /^tiktok\.com\/@ux_snacks — 帳號、頻道與清單 — .*，涵蓋到 2026-10-26$/m);
       assert.match(main(['find', 'tiktok.com/@janm_ux', '--root', root]).text, /tiktok\.com\/@janm_ux\/video\/7702490324710542614/);
       const none = main(['find', 'youtube.com/watch?v=nope', '--root', root]);
       assert.equal(none.code, 1);
       assert.match(none.text, /^not seen: youtube\.com\/watch\?v=nope$/m);
       assert.match(none.text, /^near: youtube\.com\/watch\?v=ZZ19zhYnDKY/m);
   });

   test('add, note and backfill write the side file and one frontmatter line, and gen draws them', () => {
       const { root, read } = fixture();
       const decision = 'docs/03-decisions/2026-09-24-skill-repos.md';
       assert.equal(main(['add', 'github.com/mattpocock/skills', '--judgement', decision, '--root', root]).code, 0);
       assert.equal(main(['add', '--kind', 'video', '--title', 'pstack 影片摘要', '--judgement', J + '2026-11-13-video-five-repos.md', '--root', root]).code, 0);
       assert.equal(main(['add', '--title', 'x', '--judgement', J + '2026-11-13-video-five-repos.md', '--root', root]).code, 2, 'a title with no --kind');
       assert.equal(main(['note', 'https://www.tiktok.com/@ux_snacks?_r=1', '184 篇讀 183 篇', '--root', root]).code, 0);
       const target = J + '2026-11-10-tiktok-ux-by-project-type.md';
       const before = read(target);
       const out = main(['backfill', target, 'https://www.tiktok.com/@uxerflow?_r=1&_t=x', 'tiktok.com/@ux_snacks', '--root', root]);
       assert.match(out.text, /sources: tiktok\.com\/@uxerflow, tiktok\.com\/@ux_snacks/);
       assert.equal(read(target).replace(/^sources: .*\n/m, ''), before, 'only the one line is new');
       main(['backfill', target, 'tiktok.com/@uxerflow@2026-11-09', '--root', root]);
       assert.match(read(target), /^sources: tiktok\.com\/@uxerflow@2026-11-09, tiktok\.com\/@ux_snacks$/m);
       main(['gen', '--root', root]);
       const page = read(seen.PAGE);
       assert.match(page, /\[mattpocock\/skills\]\(https:\/\/github\.com\/mattpocock\/skills\) \| 2026-09-24 .*\[2026-09-24\]\(\.\.\/\.\.\/03-decisions\/2026-09-24-skill-repos\.md\)/);
       assert.match(page, /^\| pstack 影片摘要 \|/m);
       assert.match(page, /184 篇讀 183 篇/);
       assert.match(page, /tiktok\.com\/@ux_snacks\)[^\n]*\[2026-11-10\][^\n]*\[2026-11-08\]/, 'records newest first');
       assert.match(main(['find', 'github.com/mattpocock/skills', '--root', root]).text, /^  2026-09-24  docs\/03-decisions\/2026-09-24-skill-repos\.md$/m);
   });

   test('candidates names judgements with no sources: line by url, topic and the TikTok page', () => {
       const { root, put } = fixture();
       put(J + '2026-11-08-zed-delta-vs-fankeel.md', '---\njudged: 2026-11-08T03:43:14.433Z\n---\n\n# Zed Delta\n\n## Question\n\nhttps://zed.dev/blog/delta-public-beta and http://localhost:3000\n');
       put(J + '2026-11-09-ux-dose-extract.md', '---\njudged: 2026-11-09T00:00:00.000Z\n---\n\n# dose\n\n## Question\n\nq\n');
       put('docs/90-agent/reference/tiktok-sources.md', '| @ux_dose | [x](../judgements/2026-11-09-ux-dose-extract.md) |\n');
       const text = main(['candidates', '--root', root]).text;
       assert.match(text, /^docs\/90-agent\/judgements\/2026-11-08-zed-delta-vs-fankeel\.md — url — https:\/\/zed\.dev\/blog\/delta-public-beta$/m);
       assert.match(text, /^docs\/90-agent\/judgements\/2026-11-10-tiktok-ux-by-project-type\.md — topic$/m);
       assert.match(text, /2026-11-09-ux-dose-extract\.md — tiktok-sources$/m);
       assert.doesNotMatch(text, /ux-snacks-deep-extract/, 'a judgement with sources: is done');
   });

   test('docs-audit leaves the generated page out of drift and still names a hand-kept twin', () => {
       const root = tmp('fankeel-seen-audit-');
       const NOW = Date.UTC(2026, 10, 14, 12);
       const put = (rel, body, age) => {
           const f = path.join(root, ...rel.split('/'));
           fs.mkdirSync(path.dirname(f), { recursive: true });
           fs.writeFileSync(f, body);
           const at = (NOW - age * 864e5) / 1000;
           fs.utimesSync(f, at, at);
       };
       put('docs/seen.md', seen.render([]) + 'see `lib/badge.js`\n', 60);
       put('docs/hand.md', '# 手寫\n\nsee `lib/badge.js`\n', 60);
       put('lib/badge.js', 'x\n', 3);
       docs.write(root, docs.PRESETS.flat);
       assert.deepEqual(audit.sweep(root, 14, NOW).drift.map((d) => d.file), ['docs/hand.md']);
   });

   test('fankeel-ask tells a brief to declare sources: and run seen.js find first', () => {
       const skill = fs.readFileSync(path.join(__dirname, '..', 'skills', 'fankeel-ask', 'SKILL.md'), 'utf8');
       assert.match(skill, /one `sources:` line/);
       assert.match(skill, /scripts\/seen\.js find/);
       assert.match(skill, /TikTok or YouTube account/);
   });
   ```

3. Run it and watch it fail:

   ```
   node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/seen.test.js
   ```

   預期：`Cannot find module '../lib/seen.js'`。

4. Write the minimal implementation of the library.

   In `lib/seen.js`, the whole new file:

   ```js
   'use strict';

   // The outside sources fankeel has analysed — GitHub repos, videos, accounts
   // and articles — keyed so every way of writing one address lands on one row,
   // read from each judgement's `sources:` line and from .fankeel/seen.json, and
   // drawn as one generated page. The design is Summary 三 of
   // docs/90-agent/judgements/2026-11-13-analysed-sources-index.md.

   const fs = require('node:fs');
   const path = require('node:path');
   const docs = require('./docs.js');

   const KINDS = ['github', 'video', 'account', 'article'];
   const HEADINGS = { github: 'GitHub 專案', video: '影片', account: '帳號、頻道與清單', article: '文章與網頁' };
   const PAGE = 'docs/90-agent/reference/seen.md';
   const SIDE = '.fankeel/seen.json';
   // Query parameters that say who shared a link, not which page it is.
   const TRACKING = new Set(['si', 'ref', 'ref_src', 'fbclid', 'gclid', 'feature', 'pp', '_r', '_t']);
   const LEAD = /^[\s(<[{"'`（「『【]+/;
   const TRAIL = /[\s)>\]}"'`.,;:!?，。、；：！？）」』】]+$/;
   // The version suffix: the last `@`, not right after a `/`, then a sha or a date.
   const AT = /^(.*[^/])@([0-9a-f]{7,40}|\d{4}-\d{2}-\d{2})$/i;
   const SHA = /^[0-9a-f]{7,40}$/i;
   const DATE = /^\d{4}-\d{2}-\d{2}$/;
   const TOPIC = /影片|文章|貼文|講座|TikTok|YouTube|\b(?:video|article|post|lecture)s?\b|@[A-Za-z0-9_.]{2,}/i;
   const SELF = /localhost|127\.0\.0\.1|ntfy|tailscale|\.ts\.net|FanFantom9452/i;

   function repo(rest, at) {
       const [owner = '', name = ''] = rest.replace(/[?#].*$/, '').split('/').filter(Boolean);
       const id = name ? owner + '/' + name.replace(/\.git$/i, '') : owner;
       const sha = at && SHA.test(at) ? at.toLowerCase() : null;
       return { kind: 'github', key: id.toLowerCase(), display: id + (sha ? '@' + sha : ''), at: sha };
   }

   function generic(host, p, params) {
       const kept = [...params].filter(([k]) => !TRACKING.has(k) && !/^utm_/i.test(k))
           .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
       return host + p + (kept.length ? '?' + kept.map(([k, v]) => k + '=' + v).join('&') : '');
   }

   // [kind, key] for an address whose host is already lower-cased and stripped.
   function classify(host, p, params) {
       if (host === 'youtu.be' && p.length > 1) return ['video', 'youtube.com/watch?v=' + p.slice(1).split('/')[0]];
       if (host === 'youtube.com') {
           if (p === '/watch' && params.get('v')) return ['video', 'youtube.com/watch?v=' + params.get('v')];
           let m = /^\/(?:live|shorts|embed)\/([^/]+)/.exec(p);
           if (m) return ['video', 'youtube.com/watch?v=' + m[1]];
           if (p === '/playlist' && params.get('list')) return ['account', 'youtube.com/playlist?list=' + params.get('list')];
           m = /^\/@([^/]+)/.exec(p);
           if (m) return ['account', 'youtube.com/@' + m[1].toLowerCase()];
           m = /^\/channel\/([^/]+)/.exec(p);
           if (m) return ['account', 'youtube.com/channel/' + m[1]];
       }
       if (host === 'tiktok.com') {
           const m = /^\/@([^/]+)(?:\/(video|photo)\/(\d+))?$/.exec(p);
           if (m && m[2]) return ['video', 'tiktok.com/@' + m[1].toLowerCase() + '/' + m[2] + '/' + m[3]];
           if (m) return ['account', 'tiktok.com/@' + m[1].toLowerCase()];
       }
       // A short link cannot be expanded offline: kept as written, still a video.
       if (host === 'vt.tiktok.com' || host === 'vm.tiktok.com' || (host === 'tiktok.com' && p.startsWith('/t/'))) return ['video', host + p];
       if (host === 'x.com' || host === 'twitter.com') {
           const m = /^\/([^/]+)\/status\/(\d+)/.exec(p);
           if (m) return ['article', 'x.com/' + m[1] + '/status/' + m[2]];
       }
       if (host === 'arxiv.org') {
           const m = /^\/(?:abs|pdf)\/(.+?)(?:v\d+)?(?:\.pdf)?$/.exec(p);
           if (m) return ['article', 'arxiv.org/abs/' + m[1]];
       }
       return ['article', generic(host, p, params)];
   }

   function normalize(raw) {
       let s = String(raw || '').trim().replace(LEAD, '').replace(TRAIL, '');
       let at = null;
       const m = AT.exec(s);
       if (m) [s, at] = [m[1], m[2]];
       s = s.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '');
       const cut = s.search(/[/?#]/);
       const first = cut < 0 ? s : s.slice(0, cut);
       const host = first.toLowerCase().replace(/^(?:www|m|mobile)\./, '');
       if (host === 'github.com') return repo(s.slice(first.length), at);
       if (!first.includes('.')) return repo(s, at);
       // A sha belongs to a repo; on an address it was part of the path.
       if (at && !DATE.test(at)) [s, at] = [s + '@' + at, null];
       const rest = s.slice(first.length).replace(/#.*$/, '');
       const qi = rest.indexOf('?');
       const p = (qi < 0 ? rest : rest.slice(0, qi)).replace(/\/+$/, '');
       const [kind, key] = classify(host, p, new URLSearchParams(qi < 0 ? '' : rest.slice(qi + 1)));
       return { kind, key, display: key + (at ? '@' + at : ''), at };
   }

   function parseSources(line) {
       return String(line || '').replace(/^\s*sources\s*:/i, '').split(/,\s+/)
           .map((v) => v.trim()).filter(Boolean).map(normalize);
   }

   const full = (root, rel) => path.join(root, ...String(rel).split('/'));
   const readText = (root, rel) => (rel && fs.existsSync(full(root, rel)) ? fs.readFileSync(full(root, rel), 'utf8') : '');

   function judgementFiles(root) {
       const rel = docs.bucketFor(root, 'judgements').rel;
       if (!fs.existsSync(full(root, rel))) return [];
       return fs.readdirSync(full(root, rel)).filter((f) => f.endsWith('.md')).sort().map((f) => rel + '/' + f);
   }

   function titleOf(text) {
       const m = /^# (.+)$/m.exec(String(text).replace(/^---\r?\n[\s\S]*?\r?\n---/, ''));
       return m ? m[1].trim() : '';
   }

   function pickOf(text) {
       const at = text.indexOf('\n## Answer');
       const m = /^pick:\s*(.*)$/m.exec(at < 0 ? text : text.slice(at));
       return m ? m[1].trim() : '';
   }

   // The day a record was made: its `judged`, else the date its file name opens with.
   function dateOf(root, rel) {
       const fm = docs.frontmatter(readText(root, rel)) || {};
       const m = /\d{4}-\d{2}-\d{2}/.exec(fm.judged || path.posix.basename(String(rel)));
       return m ? m[0] : '';
   }

   function readSide(root) {
       try {
           const data = JSON.parse(fs.readFileSync(full(root, SIDE), 'utf8'));
           return {
               entries: Array.isArray(data.entries) ? data.entries : [],
               notes: data.notes && typeof data.notes === 'object' ? data.notes : {},
           };
       } catch (e) {
           return { entries: [], notes: {} };
       }
   }

   function writeSide(root, side) {
       fs.mkdirSync(path.dirname(full(root, SIDE)), { recursive: true });
       fs.writeFileSync(full(root, SIDE), JSON.stringify(side, null, 2) + '\n');
   }

   // The key a source with no address goes by until its address is found.
   const titleKey = (title) => 'title:' + title;

   // One entry per time a source was looked at: each `sources:` value of each
   // judgement, then each entry of the side file.
   function sightings(root) {
       const out = [];
       for (const rel of judgementFiles(root)) {
           const text = readText(root, rel);
           const fm = docs.frontmatter(text) || {};
           if (!fm.sources) continue;
           for (const s of parseSources(fm.sources)) out.push({ ...s, title: null, rel, date: dateOf(root, rel), pick: pickOf(text) });
       }
       for (const e of readSide(root).entries) {
           const s = e.source ? normalize(e.source) : { kind: e.kind, key: titleKey(e.title), display: e.title, at: null };
           out.push({ ...s, kind: e.kind || s.kind, title: e.title || null, rel: e.judgement, date: e.date, pick: pickOf(readText(root, e.judgement)) });
       }
       return out;
   }

   const byDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);

   // One row per key: first and last seen, the newest version and pick, records newest first.
   function rows(list, notes) {
       const by = new Map();
       for (const s of [...list].sort(byDate)) {
           if (!by.has(s.key)) {
               by.set(s.key, { kind: s.kind, key: s.key, name: s.at ? s.display.slice(0, -s.at.length - 1) : s.display,
                   title: s.title, first: s.date, last: s.date, at: null, pick: '', note: (notes || {})[s.key] || '', records: [] });
           }
           const r = by.get(s.key);
           r.last = s.date;
           if (s.at) r.at = s.at;
           if (s.pick) r.pick = s.pick;
           if (!r.records.some((x) => x.rel === s.rel)) r.records.unshift({ rel: s.rel, date: s.date });
       }
       return [...by.values()].sort((a, b) => (a.last < b.last ? 1 : a.last > b.last ? -1 : a.key < b.key ? -1 : 1));
   }

   const cell = (s) => String(s || '').replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();
   const clip = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

   function sourceCell(r) {
       if (r.key.startsWith('title:')) return cell(r.title);
       return '[' + cell(r.name) + '](https://' + (r.kind === 'github' ? 'github.com/' : '') + r.name + ')';
   }

   function render(list, pageRel) {
       const from = path.posix.dirname(pageRel || PAGE);
       const out = ['---', 'status: generated', 'source_of_truth: generated-by scripts/seen.js', '---', '', '# 看過的外部來源', '',
           '程式生成，不要手改：跑 `node scripts/seen.js gen` 重生。資料來自判決 frontmatter 的 `sources:` 行與 `.fankeel/seen.json`。'];
       for (const kind of KINDS) {
           const mine = list.filter((r) => r.kind === kind);
           if (!mine.length) continue;
           out.push('', '## ' + HEADINGS[kind], '',
               '| 來源 | 第一次看 | 最近一次看 | ' + (kind === 'account' ? '涵蓋到' : '看到哪版') + ' | 結論一句 | 備註 | 紀錄 |',
               '|---|---|---|---|---|---|---|');
           for (const r of mine) {
               const records = r.records.map((x) => '[' + x.date + '](' + path.posix.relative(from, x.rel) + ')').join('、');
               out.push('| ' + [sourceCell(r), r.first, r.last, r.at || '', cell(clip(r.pick, 160)), cell(r.note), records].join(' | ') + ' |');
           }
       }
       return out.join('\n') + '\n';
   }

   // Both directions of prefix: an account lists the videos under it, and a
   // video with only its account on the table gets the account row.
   function find(list, raw) {
       const q = normalize(raw);
       const hits = list.filter((r) => r.key === q.key || r.key.startsWith(q.key + '/') || q.key.startsWith(r.key + '/'));
       const word = String(raw || '').trim().toLowerCase();
       const host = (k) => k.split('/')[0];
       const near = hits.length ? [] : list.filter((r) => (q.kind !== 'github' && r.kind !== 'github' && host(r.key) === host(q.key))
           || (r.title && r.title.toLowerCase().includes(word)) || r.key.includes(word));
       return { query: q, hits, near };
   }

   // Judgements with no `sources:` line that look like they analysed one: an
   // outside address in the first 25 lines of `## Question`, a topic word in the
   // H1 or `task:`, or a link from the hand-kept TikTok page while it exists.
   function candidates(root) {
       const ts = readText(root, 'docs/90-agent/reference/tiktok-sources.md');
       const listed = new Set(ts.match(/[\w.-]+\.md(?=\))/g) || []);
       const out = [];
       for (const rel of judgementFiles(root)) {
           const text = readText(root, rel);
           const fm = docs.frontmatter(text) || {};
           if (fm.sources) continue;
           const q = text.indexOf('## Question');
           const head = q < 0 ? '' : text.slice(q).split('\n').slice(0, 25).join('\n');
           const urls = [...new Set((head.match(/https?:\/\/[^\s)>\]`'"，。、）」]+/g) || []).filter((u) => !SELF.test(u)))];
           const reasons = [];
           if (urls.length) reasons.push('url');
           if (TOPIC.test(titleOf(text) + ' ' + (fm.task || ''))) reasons.push('topic');
           if (listed.has(path.posix.basename(rel))) reasons.push('tiktok-sources');
           if (reasons.length) out.push({ rel, reasons, urls });
       }
       return out;
   }

   // The frontmatter with one `sources:` line, merged with any already there; a
   // value with the same key replaces the old one, so a backfill can add `@`.
   function insertSources(text, raws) {
       const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
       if (!m) throw new Error('no frontmatter to put a sources: line in');
       const lines = m[1].split(/\r?\n/);
       const old = lines.find((l) => /^sources\s*:/i.test(l));
       const all = parseSources(old || '');
       for (const s of raws.map(normalize)) {
           const i = all.findIndex((x) => x.key === s.key);
           if (i < 0) all.push(s);
           else all[i] = s;
       }
       const kept = lines.filter((l) => l !== old);
       return '---\n' + kept.concat('sources: ' + all.map((s) => s.display).join(', ')).join('\n') + '\n---' + text.slice(m[0].length);
   }

   module.exports = {
       KINDS, HEADINGS, PAGE, SIDE, normalize, parseSources, sightings, rows, render, find, candidates,
       insertSources, readSide, writeSide, dateOf, titleKey,
   };
   ```

5. Write the command line.

   In `scripts/seen.js`, the whole new file:

   ```js
   #!/usr/bin/env node
   'use strict';

   // The command line over lib/seen.js, the analysed-sources page and its lookups.
   //   gen [--check]        write docs/90-agent/reference/seen.md, or exit 1 when it is stale
   //   find <source>        every time a source was looked at; exit 1 when never
   //   add [<source>] --judgement <file> [--kind k] [--title t] [--date YYYY-MM-DD]
   //   note <source> <sentence> | note --title <t> <sentence>
   //   candidates           judgements with no sources: line that look like they analysed one
   //   backfill <judgement> <source>...   one sources: line in an old judgement's frontmatter

   const fs = require('node:fs');
   const path = require('node:path');
   const { parseArgs } = require('node:util');
   const seen = require('../lib/seen.js');

   const USAGE = 'usage: seen.js gen [--check] | find <source> | add [<source>] --judgement <file> [--kind '
       + seen.KINDS.join('|') + '] [--title <t>] [--date YYYY-MM-DD] | note <source> <sentence> | note --title <t> <sentence>'
       + ' | candidates | backfill <judgement> <source>... — each takes --root <dir>';
   const DATE = /^\d{4}-\d{2}-\d{2}$/;
   const usage = () => ({ code: 2, text: USAGE });
   const relOf = (root, p) => path.relative(root, path.resolve(root, p)).split(path.sep).join('/');
   const fileOf = (root, rel) => path.join(root, ...rel.split('/'));
   const table = (root) => seen.rows(seen.sightings(root), seen.readSide(root).notes);
   const then = '\nthen: node scripts/seen.js gen';

   function gen(root, check) {
       const file = fileOf(root, seen.PAGE);
       const list = table(root);
       const text = seen.render(list);
       if (check) {
           // CRLF from a Windows checkout is the same page.
           const old = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n') : null;
           return old === text
               ? { code: 0, text: seen.PAGE + ' is current — ' + list.length + ' sources' }
               : { code: 1, text: seen.PAGE + ' is stale — run node scripts/seen.js gen' };
       }
       fs.mkdirSync(path.dirname(file), { recursive: true });
       fs.writeFileSync(file, text);
       return { code: 0, text: 'wrote ' + seen.PAGE + ' — ' + list.length + ' sources' };
   }

   function find(root, query) {
       if (!query.trim()) return usage();
       const res = seen.find(table(root), query);
       if (!res.hits.length) {
           return { code: 1, text: ['not seen: ' + res.query.display]
               .concat(res.near.map((r) => 'near: ' + r.name + ' — ' + seen.HEADINGS[r.kind] + ' — ' + r.last)).join('\n') };
       }
       const out = [];
       for (const r of res.hits) {
           const ver = r.at ? (r.kind === 'account' ? '，涵蓋到 ' : '，看到 ') + r.at : '';
           out.push(r.name + ' — ' + seen.HEADINGS[r.kind] + ' — 第一次看 ' + r.first + '，最近一次看 ' + r.last + ver);
           for (const x of r.records) out.push('  ' + x.date + '  ' + x.rel);
           if (r.pick) out.push('  結論：' + r.pick);
           if (r.note) out.push('  備註：' + r.note);
       }
       return { code: 0, text: out.join('\n') };
   }

   function add(root, source, o) {
       if (!o.judgement || (!source && !o.title)) return usage();
       if (o.kind && !seen.KINDS.includes(o.kind)) return { code: 2, text: '--kind is one of ' + seen.KINDS.join(', ') };
       if (!source && !o.kind) return { code: 2, text: 'a source with no address needs --kind and --title' };
       const judgement = relOf(root, o.judgement);
       if (!fs.existsSync(fileOf(root, judgement))) return { code: 1, text: 'no such file: ' + judgement };
       const date = o.date || seen.dateOf(root, judgement);
       if (!DATE.test(date)) return { code: 2, text: '--date is YYYY-MM-DD; ' + judgement + ' carries no date of its own' };
       const s = source ? seen.normalize(source) : null;
       const entry = { source: s ? s.display : null, kind: o.kind || (s ? s.kind : null), title: o.title || null, judgement, date };
       const side = seen.readSide(root);
       if (side.entries.some((e) => e.source === entry.source && e.title === entry.title && e.judgement === judgement)) {
           return { code: 0, text: 'already in ' + seen.SIDE };
       }
       side.entries.push(entry);
       seen.writeSide(root, side);
       return { code: 0, text: 'added ' + (entry.source || entry.title) + ' — ' + judgement + ' ' + date + then };
   }

   function note(root, rest, o) {
       const source = o.title ? null : rest[0];
       const sentence = (o.title ? rest : rest.slice(1)).join(' ').trim();
       if ((!source && !o.title) || !sentence) return usage();
       const key = source ? seen.normalize(source).key : seen.titleKey(o.title);
       const side = seen.readSide(root);
       side.notes[key] = sentence;
       seen.writeSide(root, side);
       return { code: 0, text: 'note on ' + key + then };
   }

   function candidates(root) {
       const list = seen.candidates(root);
       if (!list.length) return { code: 0, text: 'no candidates' };
       return { code: 0, text: list.map((c) => c.rel + ' — ' + c.reasons.join(', ') + (c.urls.length ? ' — ' + c.urls.join(' ') : '')).join('\n') };
   }

   function backfill(root, file, sources) {
       if (!file || !sources.length) return usage();
       const target = relOf(root, file);
       if (!fs.existsSync(fileOf(root, target))) return { code: 1, text: 'no such file: ' + target };
       let next;
       try {
           next = seen.insertSources(fs.readFileSync(fileOf(root, target), 'utf8'), sources);
       } catch (e) {
           return { code: 1, text: target + ': ' + e.message };
       }
       fs.writeFileSync(fileOf(root, target), next);
       return { code: 0, text: 'backfilled ' + target + ' — ' + /^sources: .*$/m.exec(next)[0] + then };
   }

   function main(argv) {
       let parsed;
       try {
           parsed = parseArgs({ args: argv, allowPositionals: true, options: {
               root: { type: 'string' }, check: { type: 'boolean' }, kind: { type: 'string' },
               title: { type: 'string' }, judgement: { type: 'string' }, date: { type: 'string' },
           } });
       } catch (e) {
           return { code: 2, text: e.message + '\n' + USAGE };
       }
       const o = parsed.values;
       const [cmd, ...rest] = parsed.positionals;
       const root = path.resolve(o.root || process.cwd());
       if (cmd === 'gen') return gen(root, Boolean(o.check));
       if (cmd === 'find') return find(root, rest.join(' '));
       if (cmd === 'add') return add(root, rest[0], o);
       if (cmd === 'note') return note(root, rest, o);
       if (cmd === 'candidates') return candidates(root);
       if (cmd === 'backfill') return backfill(root, rest[0], rest.slice(1));
       return usage();
   }

   if (require.main === module) {
       const r = main(process.argv.slice(2));
       process.stdout.write(r.text + '\n');
       process.exitCode = r.code;
   }

   module.exports = { main };
   ```

6. Write the skill rule. In `skills/fankeel-ask/SKILL.md`, step 1, right after the line ending `the pages and commits readers would otherwise hunt for.` (:55), insert:

   In `skills/fankeel-ask/SKILL.md`, after :55:

   ```md
      Where the question analyses an outside source — a GitHub repo, a video,
      an account, an article — the brief opens with one `sources:` line, values
      separated by a comma and a space: a repo as `owner/name@<sha>`, anything
      else as its address, `@YYYY-MM-DD` optional. Run
      `node <plugin>/scripts/seen.js find <source>` first and paste what it
      prints into the background; before fetching a TikTok or YouTube account,
      fetch only the posts after the date it prints as 涵蓋到.
   ```

   And in `skills/fankeel-ask/SKILL.md` step 3, replace :90-91 so the frontmatter sentence names the new key:

   ```md
      The frontmatter carries `judged`, `model`, `agent: fankeel-judge`, `task`,
      `session`, `stage` and `human`, plus `sources` when the brief opens with one; the brief and the answer follow it whole. A
   ```

   改完跑 `node scripts/input-check.js --skills`，`skills/fankeel-ask/SKILL.md` 必須 ≤ 9400 bytes；超過就在本段縮字，不改 `tests/skill-size.test.js`。

7. Run it and watch it pass — 只跑自己的測試檔：

   ```
   node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/seen.test.js tests/skill-size.test.js tests/source.test.js
   ```

   `tests/source.test.js` 會看到新檔前要先 `git add`。

8. Commit:

   ```
   git add lib/seen.js scripts/seen.js tests/seen.test.js skills/fankeel-ask/SKILL.md
   git commit -m "feat: seen.js indexes the outside sources fankeel has analysed"
   ```

## Task 2: 回填判決、生成 seen.md、刪 tiktok-sources.md

**Files:**
- Modify: `docs/90-agent/judgements/2026-11-13-ai-engineer-summit-2026.md:1-12` — 加 `sources:` 行
- Modify: `docs/90-agent/judgements/2026-11-08-janm-ux-design-skills.md:1-12` — 同上
- Modify: `docs/90-agent/judgements/2026-11-08-ux-snacks-deep-extract.md:1-12` — 同上
- Modify: `docs/90-agent/judgements/2026-11-08-uxerflow-ux.md:1-12` — 同上
- Modify: `docs/90-agent/judgements/2026-11-09-ux-dose-extract.md:1-12` — 同上
- Modify: `docs/90-agent/judgements/2026-11-09-uxerflow-frontend.md:1-12` — 同上
- Modify: `docs/90-agent/judgements/2026-11-09-ux-snacks-design-capability.md:1-12` — 同上
- Modify: `docs/90-agent/judgements/2026-11-10-tiktok-ux-by-project-type.md:1-12` — 同上
- Modify: `docs/90-agent/judgements/2026-11-08-zed-delta-vs-fankeel.md:1-12` — 同上
- Modify: `docs/90-agent/judgements/2026-11-03-station-prices.md:1-12` — 同上
- Modify: `docs/90-agent/judgements/2026-10-26-karpathy-skills.md:1-12` — 同上
- Modify: `docs/90-agent/judgements/2026-11-13-video-five-repos.md:1-12` — 同上
- Modify: `docs/90-agent/judgements/2026-10-18-cursor-plugins-pstack.md:1-12` — 同上
- Modify: `docs/90-agent/judgements/2026-10-18-tencentdb-agent-memory.md:1-12` — 同上
- Modify: `docs/90-agent/judgements/2026-10-22-graphify-knowledge-graph.md:1-12` — 同上
- Modify: `docs/90-agent/judgements/2026-10-22-i-have-adhd-explain.md:1-12` — 同上
- Modify: `docs/90-agent/judgements/2026-10-22-understand-anything.md:1-12` — 同上
- Modify: `docs/90-agent/judgements/2026-10-22-ponytail-5-diff.md:1-12` — 同上（上游名取得到才改）
- Modify: `docs/90-agent/judgements/2026-10-26-archify-vs-chartroom.md:1-12` — 同上
- Modify: `docs/90-agent/judgements/2026-11-01-agent-desktop.md:1-12` — 同上
- Modify: `docs/90-agent/judgements/2026-11-02-mcp-toolbox-db.md:1-12` — 同上
- Modify: `docs/90-agent/judgements/2026-11-08-academic-humanizer-writer.md:1-12` — 同上
- Modify: `docs/90-agent/judgements/2026-11-08-dsh-superagent-vs-fankeel.md:1-12` — 同上
- Modify: `docs/90-agent/judgements/2026-11-08-tester-army-e2e.md:1-12` — 同上
- Modify: `docs/90-agent/judgements/2026-11-10-anthropics-skills-borrow.md:1-12` — 同上
- Modify: `docs/90-agent/judgements/2026-11-10-homelab-diagram-polish.md:1-12` — 同上
- Modify: `docs/90-agent/judgements/2026-11-13-playwright-alternatives.md:1-12` — 同上
- Modify: `docs/90-agent/reference/seen.md` — 新檔，由 `seen.js gen` 寫出
- Modify: `docs/90-agent/reference/tiktok-sources.md` — 四列事實確認都在 seen.md 後刪除
- Modify: `docs/README.md` — :51 那列改指 seen.md
- Modify: `.fankeel/seen.json` — 新檔，由 `seen.js add`／`note` 寫出
- Read: `scripts/seen.js` — Task 1 的命令列
- Read: `lib/seen.js` — Task 1 的正規化與渲染
- Read: `.fankeel/build/ask/src/ponytail-upstream` — 選用的本機 checkout（可能不存在），第 4 步只讀它的 origin
- Read: `docs/03-decisions/2026-09-24-skill-repos.md` — mattpocock/skills 與 addyosmani/agent-skills 的分析
- Read: `docs/90-agent/judgements/2026-11-02-pstack-video-summary.md`、`docs/90-agent/judgements/2026-11-08-ambition-articles-borrow.md`、`docs/90-agent/judgements/2026-10-19-explain-output-formats.md`、`docs/90-agent/judgements/2026-11-10-sdlc-lectures-vs-fankeel.md` — 沒有網址的來源，以標題登記進側檔，判決本身不改
- Read: `scripts/docs-check.js`、`scripts/docs-audit.js` — 收尾時各跑一次
- Test: `tests/seen.test.js`

**Interfaces:**
- Consumes: Task 1 的 `scripts/seen.js` 命令（`backfill`、`add`、`note`、`gen`、`find`、`candidates`）與 `main(argv) → { code, text }`；`seen.PAGE`。
- Produces: 判決 frontmatter 的 `sources:` 行（`## 共用介面` 的格式，D 組 `why.js` 讀得到）；`docs/90-agent/reference/seen.md`；`.fankeel/seen.json`。

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:455).

1. Write the failing test. Append to `tests/seen.test.js`:

   In `tests/seen.test.js`, at the end of the file:

   ```js
   // The real repository: the committed page matches what gen draws, the two
   // lookups survey-7 names both answer, and the hand-kept TikTok page is gone
   // with every fact of its four rows on seen.md.
   const REPO = path.join(__dirname, '..');

   test('the committed seen.md is current — when this is red, run node scripts/seen.js gen', () => {
       const r = main(['gen', '--check', '--root', REPO]);
       assert.equal(r.code, 0, r.text);
   });

   test('the two lookups survey-7 names print their record and its date', () => {
       const gh = main(['find', 'github.com/mattpocock/skills', '--root', REPO]);
       assert.equal(gh.code, 0, gh.text);
       assert.match(gh.text, /^  2026-09-24  docs\/03-decisions\/2026-09-24-skill-repos\.md$/m);
       const yt = main(['find', 'youtu.be/ZZ19zhYnDKY', '--root', REPO]);
       assert.equal(yt.code, 0, yt.text);
       assert.match(yt.text, /^  2026-11-13  docs\/90-agent\/judgements\/2026-11-13-ai-engineer-summit-2026\.md$/m);
   });

   test('every fact of the four TikTok rows is on seen.md, and tiktok-sources.md is gone', () => {
       const page = fs.readFileSync(path.join(REPO, ...seen.PAGE.split('/')), 'utf8');
       for (const fact of [
           'tiktok.com/@ux_snacks', '2026-10-26', '2026-11-04 至 11-08', '184 篇讀 183 篇', '2026-05-03', '368 條規則', 'ui-guide.md', '.fankeel/tmp/ux_snacks/',
           'tiktok.com/@uxerflow', '標示 353、抓到 327', '只讀貼文說明文字', '.fankeel/build/ask/',
           'tiktok.com/@ux_dose', '全部 100 篇公開輪播', '多為轉貼', '.playwright-mcp/ux_dose-corpus.json',
           'tiktok.com/@janm_ux/video/7702490324710542614', '三個 Claude 設計 skill',
       ]) assert.ok(page.includes(fact), fact);
       assert.equal(fs.existsSync(path.join(REPO, 'docs', '90-agent', 'reference', 'tiktok-sources.md')), false);
       const index = fs.readFileSync(path.join(REPO, 'docs', 'README.md'), 'utf8');
       assert.ok(!index.includes('tiktok-sources.md'), 'docs/README.md still links tiktok-sources.md');
       assert.ok(index.includes('](90-agent/reference/seen.md)'), 'docs/README.md has no seen.md row');
   });
   ```

2. Run it and watch it fail（三個新案例都紅：seen.md 不存在）：

   ```
   node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/seen.test.js
   ```

3. 影片、帳號與文章的回填（判決 92 Summary 三之 7、8 的表；`@` 日期照表，@uxerflow 與 @ux_dose 用抓取結束日 2026-11-09）：

   ```sh
   S="node scripts/seen.js"; J=docs/90-agent/judgements
   $S backfill $J/2026-11-13-ai-engineer-summit-2026.md https://www.youtube.com/live/ZZ19zhYnDKY
   $S backfill $J/2026-11-08-janm-ux-design-skills.md https://www.tiktok.com/@janm_ux/video/7702490324710542614
   $S backfill $J/2026-11-08-ux-snacks-deep-extract.md tiktok.com/@ux_snacks@2026-10-26
   $S backfill $J/2026-11-08-uxerflow-ux.md tiktok.com/@uxerflow@2026-11-09
   $S backfill $J/2026-11-09-ux-dose-extract.md tiktok.com/@ux_dose@2026-11-09
   $S backfill $J/2026-11-09-uxerflow-frontend.md tiktok.com/@uxerflow
   $S backfill $J/2026-11-09-ux-snacks-design-capability.md tiktok.com/@ux_snacks
   $S backfill $J/2026-11-10-tiktok-ux-by-project-type.md tiktok.com/@ux_snacks tiktok.com/@uxerflow tiktok.com/@ux_dose tiktok.com/@janm_ux/video/7702490324710542614
   $S backfill $J/2026-11-08-zed-delta-vs-fankeel.md https://zed.dev/blog/delta-public-beta
   $S backfill $J/2026-11-03-station-prices.md https://platform.claude.com/docs/en/about-claude/pricing https://claude.com/pricing
   $S backfill $J/2026-10-26-karpathy-skills.md multica-ai/andrej-karpathy-skills https://x.com/karpathy/status/2015883857489522876
   $S backfill $J/2026-11-13-video-five-repos.md GoogleChrome/modern-web-guidance@4dd9683 openai/codex-security@f26b669 shadcn/improve@cac56e1 meta/astryx@55e6666 TheAlgorithms/Java
   ```

4. repo 判決的回填。每一行跑之前先開該判決 `## Question` 的前 25 行，確認那個 repo 是「問題點名要分析的對象」而不是順帶提到（判決 91「只認宣告行，內文連結不算」）；不是就跳過那行，在回報裡寫下哪份、為什麼。sha 只填判決自己記下的（dsh-superagent 的 `8c32a9dc`、anthropics/skills 的 `2c5958ec`，判決 91 Summary 五之 3）：

   ```sh
   S="node scripts/seen.js"; J=docs/90-agent/judgements
   $S backfill $J/2026-10-18-cursor-plugins-pstack.md cursor/plugins
   $S backfill $J/2026-10-18-tencentdb-agent-memory.md TencentCloud/TencentDB-Agent-Memory
   $S backfill $J/2026-10-22-graphify-knowledge-graph.md Graphify-Labs/graphify
   $S backfill $J/2026-10-22-i-have-adhd-explain.md ayghri/i-have-adhd
   $S backfill $J/2026-10-22-understand-anything.md Egonex-AI/Understand-Anything
   $S backfill $J/2026-10-26-archify-vs-chartroom.md tt-a1i/archify
   $S backfill $J/2026-11-01-agent-desktop.md vercel-labs/agent-desktop
   $S backfill $J/2026-11-02-mcp-toolbox-db.md googleapis/mcp-toolbox
   $S backfill $J/2026-11-08-academic-humanizer-writer.md AIScientists-Dev/academic-humanizer
   $S backfill $J/2026-11-08-dsh-superagent-vs-fankeel.md deepseek-ai/dsh-superagent-prototype@8c32a9dc
   $S backfill $J/2026-11-08-tester-army-e2e.md tester-army/e2e
   $S backfill $J/2026-11-10-anthropics-skills-borrow.md anthropics/skills@2c5958ec
   $S backfill $J/2026-11-10-homelab-diagram-polish.md Goblinmine/homelab-diagram
   $S backfill $J/2026-11-13-playwright-alternatives.md h4ckf0r0day/obscura
   git -C .fankeel/build/ask/src/ponytail-upstream remote get-url origin
   ```

   最後一行印得出 `github.com/<owner>/ponytail` 才跑 `$S backfill $J/2026-10-22-ponytail-5-diff.md <那個網址>`；資料夾不在或沒有 origin 就不改這份，寫進回報。`2026-10-19-chartroom-mermaid-station.md` 與 `2026-11-13-trovara-session-stall.md` 只是順帶提到 repo，不回填。

5. 沒有判決檔或沒有網址的來源登記進側檔，再寫備註（四列 TikTok 的「抓的時間、讀了什麼、語料在哪」都進備註）：

   ```sh
   S="node scripts/seen.js"; J=docs/90-agent/judgements
   $S add github.com/mattpocock/skills --judgement docs/03-decisions/2026-09-24-skill-repos.md
   $S add github.com/addyosmani/agent-skills --judgement docs/03-decisions/2026-09-24-skill-repos.md
   $S add --kind video --title "pstack 介紹影片（使用者貼的中文摘要）" --judgement $J/2026-11-02-pstack-video-summary.md
   $S add --kind article --title "Felix Rieseberg, How to be more ambitious: A tutorial for humans with models（2026-10-13）" --judgement $J/2026-11-08-ambition-articles-borrow.md
   $S add --kind article --title "Sam Altman, How To Be Successful" --judgement $J/2026-11-08-ambition-articles-borrow.md
   $S add --kind video --title "YouTube 整理〈想把 AI 用得好，你得再瘋一點〉" --judgement $J/2026-11-08-ambition-articles-borrow.md
   $S add --kind article --title "Andrej Karpathy 的輸出格式階梯貼文（使用者貼上）" --judgement $J/2026-10-19-explain-output-formats.md
   $S add --kind video --title "講座 A〈AI 辅助软体工程与系统架构开发经验分享〉（2026-11-09）" --judgement $J/2026-11-10-sdlc-lectures-vs-fankeel.md
   $S add --kind video --title "講座 B〈AI輔助軟體開發生命週期與架構設計教學〉（2026-11-09）" --judgement $J/2026-11-10-sdlc-lectures-vs-fankeel.md
   $S note tiktok.com/@ux_snacks "抓取 2026-11-04 至 11-08；184 篇讀 183 篇，最早 2026-05-03；讀輪播圖，整理出 368 條規則；成品 docs/90-agent/reference/ui-guide.md；語料在 .fankeel/tmp/ux_snacks/"
   $S note tiktok.com/@uxerflow "抓取 2026-11-08 至 11-09；帳號標示 353、抓到 327（清單到底，26 篇沒露出）；只讀貼文說明文字；語料在 .fankeel/build/ask/"
   $S note tiktok.com/@ux_dose "抓取 2026-11-09；全部 100 篇公開輪播，讀輪播圖；帳號多為轉貼別人的內容；語料在 .fankeel/build/ask/，貼文清單在 .playwright-mcp/ux_dose-corpus.json"
   $S note tiktok.com/@janm_ux/video/7702490324710542614 "抓取 2026-11-08；一支影片，介紹三個 Claude 設計 skill；短網址 vt.tiktok.com/ZSpN3Uqeb"
   $S note "youtube.com/watch?v=ZZ19zhYnDKY" "只讀了使用者貼的第三方摘要，沒看原片（AI Engineer Code Summit 2026 直播）"
   ```

   `fable-52-opus-nerf` 那篇「削弱」文章判決裡沒有題名、作者或網址，不登記，寫進回報。

6. 跑 `$S candidates`，把印出的每一行和第 3、4、5 步對照：清單上但三步都沒處理的判決，開它的 `## Question` 判斷是不是分析對象；是的話不要改（它不在本任務的 Files），把檔名與來源寫進回報，交主控另開條目。

   ```sh
   node scripts/seen.js candidates
   ```

7. 生成並逐格核對：

   ```sh
   node scripts/seen.js gen
   node scripts/seen.js find github.com/mattpocock/skills
   node scripts/seen.js find youtu.be/ZZ19zhYnDKY
   ```

   打開 `docs/90-agent/reference/seen.md`，對著 `docs/90-agent/reference/tiktok-sources.md:13-16` 逐格看：帳號、抓的時間、涵蓋到、讀了什麼、成品與判決，每一格的事實都要在 seen.md 的某一列（來源、涵蓋到、備註或紀錄欄）上；:18 的統整判決要在三個帳號列的紀錄欄出現，:20 的語料位置要在備註。少一格就補 `note`、重跑 `gen`，不往下做。

8. 刪舊頁、換索引列：

   ```sh
   git rm docs/90-agent/reference/tiktok-sources.md
   ```

   In `docs/README.md`, replace :51 (the `tiktok-sources.md` row) with:

   ```md
   | Which outside sources — GitHub repos, videos, TikTok and YouTube accounts, articles — have been analysed, when, up to which version, and in which judgement; run `scripts/seen.js find` before fetching one again | [seen.md](90-agent/reference/seen.md) — *generated by `scripts/seen.js`, 繁體中文* |
   ```

9. Run it and watch it pass，再跑兩支文件檢查，看 seen.md 有沒有新項目：

   ```
   node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js tests/seen.test.js
   node scripts/docs-check.js
   node scripts/docs-audit.js
   ```

   `docs-check` 或 `docs-audit` 若點名 `docs/90-agent/reference/seen.md`（例如把某個鍵當成路徑），在 `lib/seen.js` 修不了——它不在本任務 Files——停下回報那一行。

10. Commit:

    ```
    git add -u docs/90-agent/judgements docs/README.md docs/90-agent/reference/tiktok-sources.md tests/seen.test.js
    git add docs/90-agent/reference/seen.md .fankeel/seen.json
    git commit -m "docs: seen.md replaces tiktok-sources.md; sources: backfilled into analysed judgements"
    ```

## Coverage

| promise | task |
|---|---|
| 設計照 `docs/90-agent/judgements/2026-11-13-analysed-sources-index.md` 的 Summary 第三節與要改的檔表，`lib/seen.js` 與 `scripts/seen.js`（`gen [--check]`、`find`、`add`、`note`、`candidates`、`backfill`）照共用介面的形狀。 | Task 1 |
| `node scripts/seen.js find github.com/mattpocock/skills` 與 `find youtu.be/ZZ19zhYnDKY` 都印出對應判決與日期。 | Task 2（Task 1 在測資上先驗同一行格式） |
| `seen.js gen --check` 綠且在測試裡；生成頁 `docs/90-agent/reference/seen.md` 是 `status: generated`，分四節：GitHub 專案、影片、帳號頻道清單、文章網頁。 | Task 1（`gen --check` 與四節）、Task 2（真實 repo 的 `gen --check` 測試） |
| docs-audit 不把 seen.md 當過期頁。 | Task 1 — 已核 `scripts/docs-audit.js:541` 本來就豁免生成頁，測試以 `audit.sweep` 實跑釘住；本組以外不必改檔 |
| `tiktok-sources.md` 已刪，四列事實都在 seen.md 上，`docs/README.md` 的列改指 seen.md。 | Task 2 |
| `skills/fankeel-ask/SKILL.md` 加一條 `sources:` 規則：抓 TikTok 或 YouTube 帳號前先跑 `seen.js find`，只抓涵蓋到之後的。 | Task 1 |
