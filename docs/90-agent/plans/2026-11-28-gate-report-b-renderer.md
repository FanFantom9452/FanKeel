---
status: design-intent
last_verified: 2026-11-28
task: task-20261127T211413
---

# gate 報告 B：共用 md→HTML 渲染器與 gate 回應的 html Implementation Plan

**Goal:** `lib/judgepage.js` 的 `mdToHtml` 搬進新的 `lib/mdhtml.js`（判決頁照舊從它畫），同檔新增 gate 報告專用的 `reportHtml`，`lib/gatereport.js` `read()` 與 v3 `gateFrom` 回應多帶 server 端轉好的 `html`（gatereport 另帶 `toc`）。
**Architecture:** Task 1 只搬：`mdToHtml` 與它的 `esc`、`inline`、表格／條列 regex 原樣移到 `lib/mdhtml.js`，judgepage 改 require 並照舊 export，兩份 judge-page 測試不改照過。Task 2 在同檔加 `reportHtml(md) → { html, toc, truncated }`：去掉最後一個 ```json gate``` 塊，逐塊畫（巢狀一層條列、`key: value` 成 `<dl>`、表格包捲動容器、引用、程式碼、`path:line` 成 `#/files?…` 連結、同 key 超過 20 項收進 `<details>`），有 `##` 時每個 `##` 開一個 `<section id="r-<n>">`，沒有 `##` 時路徑條列／同 key 清單／欄位行群／`key:` 標頭塊各自成段；超過 102400 bytes 時以二分搜尋找最長能放下的原稿前綴並加截斷行。Task 3 把它接到 `read()` 與 `gateFrom`。
**Tech Stack:** Node >= 22.13（`package.json` engines），CommonJS、`'use strict'`、4 格縮排；`node:test` + `node:assert/strict`；不加任何套件（根目錄 `package.json` 沒有 `dependencies`）。
**Spec:** [2026-11-28-gate-report-design.md](2026-11-28-gate-report-design.md)
**Planned at:** 27f1c673b

index：[2026-11-28-gate-report-index.md](2026-11-28-gate-report-index.md) 的 B 列；`## 共用介面` 的 `reportHtml`、`mdToHtml`、gate 回應 `html`/`toc`、v3 `gateFrom.html` 由本組產出，C 組消費。本組不依賴其他組。

## Global Constraints

- 只動本組 owns：`lib/mdhtml.js`、`lib/judgepage.js`、`lib/gatereport.js`、`lib/station-v3-card.js`、`tests/mdhtml.test.js`、`tests/gatereport.test.js`（index B 列）。其餘一律只讀。
- `tests/judge-page.test.js`、`tests/judge-page-images.test.js`、`tests/judge-batch-page.test.js` 不改且照過（spec §2 第一條；`judge-batch-page` 用 judgepage 的 `inline`，經 `batchPageOf`）。`judgepage` 的 `module.exports` 維持 `{ PLAIN_MAX, plainOf, mdToHtml, pageOf, cardOf, batchPageOf }`（`lib/judgepage.js:400`）。
- `mdToHtml` 的簽名與輸出不變：`mdToHtml(md: string, svgs?: object) → string`（index 共用介面；`tests/judge-page.test.js:50-60` 鎖住 `<h1>T</h1>`、`<ul><li>one</li>…`、`<a href="docs/x.md">ok</a>`、不連 `javascript:`）。
- `reportHtml` 的形狀照 index 共用介面逐字：`reportHtml(md: string) → { html: string, toc: Array<{ id: string, title: string }>, truncated: boolean }`；段落 `<section id="r-<n>">`；`html` 不超過 102400 bytes，截斷時 `truncated: true` 且以 `<p class="md-cut">已截斷，全文見原稿</p>` 結尾；`path:line` 成 `<a class="md-ref" href="#/files?path=<encodeURIComponent(rel)>&mode=content&line=<n>">`。
- `read()` 回 `{ stage, path, text, gate, parts, html: string | null, toc: Array<{id,title}> }`，`text` 為空時 `html: null, toc: []`；錯誤回應（`{ error, stage, path }`）形狀不變（`tests/gatereport.test.js:171-174`、`:182` 以 deepEqual 鎖住）。`gateFrom` 多一欄 `html: string | null`（index 共用介面）。
- `lib/gatereport.js` 不得 require 網路或資料庫模組（`tests/gatereport-net.test.js:87-88`）；`lib/mdhtml.js` 只用 Node 內建的 `Buffer`，不 require 任何東西。
- v3 card 的整份 JSON 在 `tests/station-v3-card.test.js:402` 要 `< 100 * 1024`；`:438` 要 `cardOf(...).gate` deepEqual `gateOf(...)`——`html` 放在 `gateFrom` 裡兩者自然一致。
- 共用 checkout：不 `git stash`、`git checkout`、`git reset`、`git clean`；commit 前 `git diff --cached --name-only` 只能列這個 task 的 Files 路徑。commit 訊息結尾 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。
- 派出去的 implementer 只跑自己的測試指令；`suite.js --fast` 由 build session 在 commit 一組前跑。版本號是 land 的事，build 不 bump。
- 暫存檔放 `F:/ymlab/fankeel/.fankeel/build/task-20261127T211413/scratch/b-renderer/`（先 `mkdir -p`），不用系統 temp。

## Risks

- 搬 `mdToHtml` 時改到一個字，判決頁輸出跟著變 — Task 1 — 搬之前先跑 `tests/judge-page.test.js tests/judge-page-images.test.js tests/judge-batch-page.test.js` 記下綠；搬的是 `lib/judgepage.js:38-112` 原文，Step 4 再跑同三份。
- `esc`、`inline` 也被 judgepage 其他函式用（`batchPageOf` :356 的 `inline`，全檔的 `esc`）——只搬 `mdToHtml` 會讓它們 undefined — Task 1 — `lib/mdhtml.js` 同時 export `esc`、`inline`，judgepage 一起 require。
- `key: value` 的判斷把一般句子當成欄位行（例：小寫開頭帶冒號的句子）— Task 2 — key 限定小寫英文 2–30 字或 1–12 個漢字，冒號後必有空格（`R_KV`）；「Add a tab: it reads…」大寫開頭不算，測試裡有這條。
- 截斷：單一大區塊（一張 2000 項的清單）整塊超過 100 KB 時，以區塊為單位切會只剩截斷行 — Task 2 — 改以原稿行數二分搜尋，畫前 k 行，保留最長放得下的前綴；目錄從同一次畫出的結果取，id 一定對得上。
- 每次 `station.gather` 都對每個有 transcript 的 session 呼叫 `read()`（`lib/station.js:819`），現在多畫一次 html；細節檔（`serializeDetail`，`lib/station.js:1365`）也多帶 `html` — Task 3 — 20 KB 的報告是一次線性掃描；只有超過 100 KB 才走二分（約 12 次）。detail 檔與 v3 card 變大這件事寫在 notes 檔給握 plan 的 session。
- v3 `cardOf` 的 gate 也是 `gateFrom` 的結果，報告大時 card JSON 會被 `html` 撐過 100 KB 的預算（`tests/station-v3-card.test.js:402` 只用小 fixture，不會紅）— Task 3 — 照 index 介面放在 `gateFrom`；預算衝突寫進 notes 檔，不自行改介面。
- `gateOf` 走 `station.focusOf`，fixture 若缺 git 或 session 欄位會回 null — Task 3 — fixture 照抄 `tests/station-v3-card.test.js:20-41`（git init、`registry.ensureLayout`、`writeSession` 帶 `configDir`）與 `:348-361`（`handoff.handoffPath(root, data, 'design', 1)` 寫報告）。

## Task 1: `mdToHtml` 搬進 `lib/mdhtml.js`，判決頁改從它畫

**Files:**
- Modify: `lib/mdhtml.js` — 新檔：`SCHEME`、`esc`、`LINK`/`link`、`IMG`/`image`、`inline`、`TABLE`/`RULE`/`ITEM`/`BREAK`/`cells`、`mdToHtml`，原文搬自 `lib/judgepage.js:16`、`:18`、`:38-112`
- Modify: `lib/judgepage.js` — 刪 `:16`、`:18`、`:38-112`，改 `require('./mdhtml.js')`；`module.exports` 不變
- Test: `tests/mdhtml.test.js` — 新檔，第一條測試
- Read: `tests/judge-page.test.js` — `:50-60` 鎖住 `mdToHtml` 的輸出，不改
- Read: `tests/judge-page-images.test.js` — `:24-50` 鎖住圖片規則，不改
- Read: `tests/judge-batch-page.test.js` — 經 `batchPageOf` 用到 `inline`，不改

**Interfaces:**
- Consumes: none
- Produces: `lib/mdhtml.js` export `{ esc(s: any) → string, inline(s: string) → string, mdToHtml(md: string, svgs?: object) → string }`；`lib/judgepage.js` 的 `mdToHtml` 與 `require('./mdhtml.js').mdToHtml` 是同一個函式

**Components:** none
**Flows:** none
**Dispatch:** implementer, opus, high — class architectural：architectural 類 floor 自動抬到 opus、effort high。

1. 先記下判決頁三份測試是綠的：

```bash
cd F:/ymlab/fankeel/.fankeel/worktrees/dcd8776b
node --test tests/judge-page.test.js tests/judge-page-images.test.js tests/judge-batch-page.test.js
```

2. 寫會失敗的測試。In `tests/mdhtml.test.js`, create the file:

```js
'use strict';
// gate-report §2 (docs/90-agent/plans/2026-11-28-gate-report-design.md): lib/mdhtml.js is the one
// md→HTML renderer. mdToHtml moved here from lib/judgepage.js unchanged; reportHtml draws a gate report.
const test = require('node:test');
const assert = require('node:assert/strict');
const mdhtml = require('../lib/mdhtml.js');
const judgepage = require('../lib/judgepage.js');

test('judgepage draws through lib/mdhtml.js: one mdToHtml, the same output', () => {
    assert.equal(judgepage.mdToHtml, mdhtml.mdToHtml);
    assert.equal(mdhtml.mdToHtml('# T\n\n- one\n- `two`\n'), '<h1>T</h1>\n<ul><li>one</li><li><code>two</code></li></ul>');
    assert.equal(mdhtml.esc('<a href="x">&\''), '&lt;a href=&quot;x&quot;&gt;&amp;&#39;');
    assert.equal(mdhtml.inline('**b** [ok](docs/x.md)'), '<strong>b</strong> <a href="docs/x.md">ok</a>');
});
```

```bash
cd F:/ymlab/fankeel/.fankeel/worktrees/dcd8776b
node --test tests/mdhtml.test.js
```

失敗：`Cannot find module '../lib/mdhtml.js'`。

3. 建新檔。In `lib/mdhtml.js`, create the file (lines after the header are `lib/judgepage.js:16`, `:18`, `:38-112` moved word for word):

```js
'use strict';

// gate-report §2 (docs/90-agent/plans/2026-11-28-gate-report-design.md): the one md→HTML renderer.
// `mdToHtml` is the judgement page's (moved from lib/judgepage.js unchanged, which still draws
// through it); `reportHtml` draws a gate report for the station's gate page. No dependency.
const SCHEME = /^[a-z][a-z0-9+.-]*:/i;

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Escaped first, so every tag below is ours; a link keeps a relative path or
// an http(s) url and leaves any other scheme as text.
const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;
const link = (all, t, href) => (SCHEME.test(href) && !/^https?:/i.test(href) ? all : '<a href="' + href + '">' + t + '</a>');
// ask-4 A11 (judgement 108:175): an image filed beside the record is a bare
// file name, no slash and no scheme, and is drawn; any other ![..](..) falls
// to the link rule. Never a data URI: the page is a tracked file, so an
// inlined image would be in git. Code spans are left alone, so a record that
// quotes the syntax in backticks does not draw a broken image.
const IMG = /!\[([^\]]*)\]\(([^)\s/\\]+)\)/g;
const image = (all, alt, src) => (SCHEME.test(src) ? all : '<img src="' + src + '" alt="' + alt + '" loading="lazy">');
function inline(s) {
    return esc(s)
        .split(/(`[^`]+`)/)
        .map((part, i) => (i % 2 ? '<code>' + part.slice(1, -1) + '</code>' : part.replace(IMG, image)))
        .join('')
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(LINK, link);
}

const TABLE = /^\s*\|.*\|\s*$/;
const RULE = /^\s*\|[\s:|-]+\|\s*$/;
const ITEM = /^\s*(?:[-*]|\d+\.)\s+(.*)$/;
const BREAK = /^(```|#{1,4}\s|\s*\||\s*(?:[-*]|\d+\.)\s)/;
const cells = (l) => l.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'));

// The markdown a judgement holds: headings to h4, fenced code, pipe tables,
// flat lists and paragraphs. The n-th ```chartroom fence takes svgs[n].
function mdToHtml(md, svgs) {
    const lines = String(md).replace(/\r\n/g, '\n').split('\n');
    const out = [];
    let drawn = 0;
    let i = 0;
    while (i < lines.length) {
        const line = lines[i];
        const fence = /^```(\S*)\s*$/.exec(line);
        if (fence) {
            const body = [];
            for (i++; i < lines.length && !/^```\s*$/.test(lines[i]); i++) body.push(lines[i]);
            i++;
            if (fence[1] === 'chartroom') out.push('<figure class="board">' + ((svgs || [])[drawn++] || '<pre>' + esc(body.join('\n')) + '</pre>') + '</figure>');
            else out.push('<pre><code>' + esc(body.join('\n')) + '</code></pre>');
            continue;
        }
        const h = /^(#{1,4})\s+(.*)$/.exec(line);
        if (h) {
            out.push('<h' + h[1].length + '>' + inline(h[2]) + '</h' + h[1].length + '>');
            i++;
            continue;
        }
        if (TABLE.test(line) && i + 1 < lines.length && RULE.test(lines[i + 1])) {
            const head = cells(line);
            const rows = [];
            for (i += 2; i < lines.length && TABLE.test(lines[i]); i++) rows.push(cells(lines[i]));
            out.push('<table><thead><tr>' + head.map((c) => '<th>' + inline(c) + '</th>').join('') + '</tr></thead><tbody>'
                + rows.map((r) => '<tr>' + r.map((c) => '<td>' + inline(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table>');
            continue;
        }
        if (ITEM.test(line)) {
            const tag = /^\s*\d+\./.test(line) ? 'ol' : 'ul';
            const items = [];
            for (; i < lines.length && ITEM.test(lines[i]); i++) items.push(ITEM.exec(lines[i])[1]);
            out.push('<' + tag + '>' + items.map((t) => '<li>' + inline(t) + '</li>').join('') + '</' + tag + '>');
            continue;
        }
        if (!line.trim()) {
            i++;
            continue;
        }
        const para = [line];
        for (i++; i < lines.length && lines[i].trim() && !BREAK.test(lines[i]); i++) para.push(lines[i]);
        out.push('<p>' + inline(para.join('\n')).replace(/\n/g, '<br>') + '</p>');
    }
    return out.join('\n');
}

module.exports = { esc, inline, mdToHtml };
```

4. 改 judgepage。In `lib/judgepage.js`, delete line 16 (`const SCHEME = …`), line 18 (`const esc = …`) and lines 38-112 (from the comment `// Escaped first, so every tag below is ours;` through the closing `}` of `mdToHtml`). Then, after line 11 (`const { tokens } = require('./weekly-render.js');`), add:

```js
// The markdown renderer lives in lib/mdhtml.js (gate-report §2), shared with the gate page; this
// page draws through it unchanged and still exports mdToHtml.
const { esc, inline, mdToHtml } = require('./mdhtml.js');
```

`PLAIN`、`PLAIN_MAX` 與 `module.exports`（原 `:400`）不動。

5. 跑測試，四份都要綠：

```bash
cd F:/ymlab/fankeel/.fankeel/worktrees/dcd8776b
node --test tests/mdhtml.test.js tests/judge-page.test.js tests/judge-page-images.test.js tests/judge-batch-page.test.js
grep -n "SCHEME\|function mdToHtml\|const esc" lib/judgepage.js
```

grep 必須沒有輸出（三者都已搬走）。

6. Commit：

```bash
cd F:/ymlab/fankeel/.fankeel/worktrees/dcd8776b
git add lib/mdhtml.js lib/judgepage.js tests/mdhtml.test.js
git diff --cached --name-only
git commit -m "chore: move mdToHtml into lib/mdhtml.js" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Task 2: `reportHtml` — gate 報告排版、目錄與截斷

**Files:**
- Modify: `lib/mdhtml.js` — 在 `module.exports` 前加 `reportHtml` 與它的 regex／helper，export 加 `reportHtml`、`REPORT_MAX`
- Test: `tests/mdhtml.test.js` — 加真實 survey fixture（內嵌，見 notes 檔）與 §2 每條規則的測試
- Read: `.fankeel/build/task-20261127T211413/survey.md` — 沒有 `##` 的真實報告，fixture 從這裡抄
- Read: `.fankeel/build/task-20261127T211413/scratch/report-render-D.js` — mockup 的原型渲染器，看輸出形狀，不照抄（它的 class、fold 門檻 8、id `rp-s<n>` 都與 index 介面不同）
- Read: `station-ui/src/components/Files.tsx` — `:2` 的網址格式 `#/files?path=<rel>&mode=content&line=<n>`

**Interfaces:**
- Consumes: Task 1 的 `lib/mdhtml.js` `esc(s) → string`、模組內的 `SCHEME`、`TABLE`、`RULE`、`cells`
- Produces: `reportHtml(md: string) → { html: string, toc: Array<{ id: string, title: string }>, truncated: boolean }`、`REPORT_MAX = 102400`，皆由 `lib/mdhtml.js` export

**Components:** none
**Flows:** none
**Dispatch:** implementer, opus, high — class architectural floor；渲染規則多，切段與截斷要推理，不是照抄。

1. 寫會失敗的測試。In `tests/mdhtml.test.js`, append after the first test:

```js
// task-20261127T211413's own survey (.fankeel/build/task-20261127T211413/survey.md), which has no `##`:
// its path:line list, its modules: list (60 entries there; one pattern here), its field lines, its
// reads: block and the gate block it ends in. Lines copied as written, a few cut for length.
const SURVEY = [
    '# Survey：gate 只印 station 連結＋共用報告渲染器；Pane SVG build 進度條',
    '',
    '結論：要改的地方兩份判決都已點名，行號在 worktree HEAD da80d83d1 上重新核對過，全部對得上。',
    '',
    '> fankeel map — 3829 markdown files, 51 planned, not built, 963 retired, 1316 undeclared（snapshot of HEAD da80d83d1）',
    '',
    '- scripts/await.js:366 — handoff 行叫主控「print this path」，md 路徑就是從這裡印出來的。',
    '- scripts/await.js:409-415 — `pageLine` 只在 probe 通時印 `page:`，從來不印 `phone:`。',
    '- lib/stages.js:891-892、:900、:939 — `LINK_RULE`、`REPORT_RULE`、`SURVEY_LINKS_RULE` 與「Print a returned path」。',
    '- lib/gatereport.js:502 — server 回 `text`，也就是 md 原文；整條路上沒有 md 轉 HTML。',
    '- hooks/pane-svg.ts:104 `well()`、hooks/pane-bar.ts:38 `DIM=#585858`、hooks/pane-status.ts:577 `DONE=#87af5f` — ctx/5h/7d 長條用的就是這些現成零件和顏色。',
    '- 歷史讀者（1 位，sonnet）：7555eb21c 加入 `station.link`，2e8fbaa92 加入 `mdToHtml`。',
    '',
    ...Array.from({ length: 60 }, (_, k) => '- modules: lib/m' + k + '.js — not checked'),
    '',
    'planned, not built: station v3 計畫組（docs/90-agent/plans/2026-11-27-station-v3-*.md，status: design-intent）。',
    'not found: buildprogress，「station 沒開」這句字串也沒有找到。',
    'unknown: 手機 `/m` 的 gate 頁沒讀；沒有在瀏覽器實際看過畫面。',
    'class: architectural — 這次改的是每一站主控都照著做的 gate 輸出規則。',
    'route: unchanged（已經是七站）',
    '',
    'reads:',
    'docs/90-agent/judgements/2026-11-27-gate-station-only.md — 要改的地方與渲染器的補件順序',
    '.fankeel/build/task-20261127T211413/context.md — 本 task 已記下的事實',
    '',
    '```json gate',
    '{ "questions": [] }',
    '```',
    '',
].join('\n');
const sections = (html) => html.match(/<section id="r-\d+">/g) || [];

test('a survey with no ## is cut by its shapes: the path:line list, the modules: list, the field lines and reads:', () => {
    const got = mdhtml.reportHtml(SURVEY);
    assert.equal(got.truncated, false);
    assert.ok(got.html.includes('href="#/files?path=scripts%2Fawait.js&mode=content&line=409"'));
    assert.ok(got.html.includes('<a class="md-ref" href="#/files?path=scripts%2Fawait.js&mode=content&line=409">scripts/await.js:409-415</a>'));
    assert.ok(got.html.includes('href="#/files?path=lib%2Fstages.js&mode=content&line=900">:900</a>'), 'a 、:n after a path:line opens the same file');
    assert.ok(sections(got.html).length >= 3);
    assert.deepEqual(got.toc.map((t) => t.title), ['檔案位置', 'modules', 'planned, not built 等 5 項', 'reads']);
    assert.equal(got.toc.length, sections(got.html).length);
    for (const t of got.toc) assert.ok(got.html.includes('<section id="' + t.id + '">'), t.id);
    assert.ok(!got.html.includes('json gate') && !got.html.includes('"questions"'));
    assert.match(got.html, /<dl class="md-kv"><div><dt>planned, not built<\/dt><dd>/);
    assert.match(got.html, /<h2>Survey：gate 只印/);
    assert.match(got.html, /<blockquote><p>fankeel map — /);
});

test('a same-key list over 20 entries folds into one details; 20 or fewer stay open', () => {
    const got = mdhtml.reportHtml(SURVEY);
    assert.equal((got.html.match(/<details/g) || []).length, 1);
    const fold = /<details class="md-fold">[\s\S]*?<\/details>/.exec(got.html)[0];
    assert.equal(fold.match(/<li>/g).length, 60);
    assert.match(fold, /<summary>modules · 60 項<\/summary>/);
    assert.match(fold, /<li>lib\/m0\.js — not checked<\/li>/);
    const open = mdhtml.reportHtml(Array.from({ length: 20 }, (_, k) => '- modules: m' + k).join('\n'));
    assert.ok(!open.html.includes('<details'));
    assert.match(open.html, /<h4>modules<\/h4><ul class="md-keyed"><li>m0<\/li>/);
});

test('lists nest one level, any deeper indent joins that level; an indented line continues its item', () => {
    assert.equal(mdhtml.reportHtml('- a\n  - b\n    - c\n- d\n  more of d\n').html,
        '<ul><li>a<ul><li>b</li><li>c</li></ul></li><li>d more of d</li></ul>');
    assert.equal(mdhtml.reportHtml('1. one\n2. two\n').html, '<ol><li>one</li><li>two</li></ol>');
});

test('tables scroll in their own box, quotes and code keep their shape, and markup is escaped', () => {
    const got = mdhtml.reportHtml('| a | b |\n|---|---|\n| 1 | lib/x.js:2 |\n\n> quoted\n> twice\n\n```js\nif (a < b) x();\n```\n\n<script>alert(1)</script> [ok](docs/x.md) [bad](javascript:alert(1))\n').html;
    assert.match(got, /<div class="md-table" role="region" tabindex="0"><table><thead><tr><th>a<\/th><th>b<\/th><\/tr><\/thead><tbody><tr><td>1<\/td><td><a class="md-ref" href="#\/files\?path=lib%2Fx\.js&mode=content&line=2">lib\/x\.js:2<\/a><\/td><\/tr><\/tbody><\/table><\/div>/);
    assert.match(got, /<blockquote><p>quoted<br>twice<\/p><\/blockquote>/);
    assert.match(got, /<pre><code>if \(a &lt; b\) x\(\);<\/code><\/pre>/);
    assert.ok(!got.includes('<script>'));
    assert.match(got, /<a href="docs\/x\.md">ok<\/a>/);
    assert.ok(!/href="javascript:/i.test(got));
});

test('only a path with a slash and a line links; a code span links too; a url, a bare file name and a clock do not', () => {
    const got = mdhtml.reportHtml('`lib/a.js:3` and Files.tsx:2 at 12:30, https://x.io/docs/a.md:4\n').html;
    assert.equal((got.match(/<a /g) || []).length, 1);
    assert.ok(got.includes('<code><a class="md-ref" href="#/files?path=lib%2Fa.js&mode=content&line=3">lib/a.js:3</a></code>'));
});

test('field lines need a lowercase or CJK key and a space after the colon; prose with a colon stays a paragraph', () => {
    assert.equal(mdhtml.reportHtml('class: small — one file\n要求: 每個任務留一份紀錄。\n').html,
        '<section id="r-1">\n<dl class="md-kv"><div><dt>class</dt><dd>small — one file</dd></div><div><dt>要求</dt><dd>每個任務留一份紀錄。</dd></div></dl>\n</section>');
    assert.equal(mdhtml.reportHtml('Add a tab: it reads the file.\n').html, '<p>Add a tab: it reads the file.</p>');
});

test('with ## headings the toc is the ## headings, each opening a section; what comes before stays outside', () => {
    const got = mdhtml.reportHtml('# T\n\nlead\n\n## One\n\ntext\n\n### Sub\n\n## Two `x`\n\n- lib/a.js:1 — x\n');
    assert.deepEqual(got.toc, [{ id: 'r-1', title: 'One' }, { id: 'r-2', title: 'Two x' }]);
    assert.ok(got.html.startsWith('<h2>T</h2>\n<p>lead</p>\n<section id="r-1">\n<h3>One</h3>'));
    assert.match(got.html, /<h4>Sub<\/h4>\n<\/section>\n<section id="r-2">/);
    assert.equal(sections(got.html).length, 2);
});

test('the gate block that ends a report is dropped; an empty report draws nothing', () => {
    const got = mdhtml.reportHtml('body\n\n```json gate\n{"questions":[]}\n```\nthen AskUserQuestion\n');
    assert.equal(got.html, '<p>body</p>');
    assert.deepEqual(mdhtml.reportHtml(''), { html: '', toc: [], truncated: false });
});

test('a 120 KB report draws to at most 100 KB, ends in the cut line, and its toc still points at its sections', () => {
    const md = 'reads:\nx — y\n\n' + Array.from({ length: 2100 }, (_, k) => '- lib/a' + k + '.js:' + (k + 1) + ' — ' + 'x'.repeat(40)).join('\n') + '\n';
    assert.ok(Buffer.byteLength(md) >= 120 * 1024);
    const got = mdhtml.reportHtml(md);
    assert.equal(got.truncated, true);
    assert.ok(Buffer.byteLength(got.html) <= mdhtml.REPORT_MAX, Buffer.byteLength(got.html) + ' B');
    assert.equal(mdhtml.REPORT_MAX, 102400);
    assert.ok(got.html.endsWith('<p class="md-cut">已截斷，全文見原稿</p>'));
    assert.ok(got.html.includes('line=500"'), 'the cut keeps the longest prefix that fits, not one block or none');
    assert.equal(got.toc.length, sections(got.html).length);
    for (const t of got.toc) assert.ok(got.html.includes('<section id="' + t.id + '">'), t.id);
});
```

```bash
cd F:/ymlab/fankeel/.fankeel/worktrees/dcd8776b
node --test tests/mdhtml.test.js
```

失敗：`mdhtml.reportHtml is not a function`（第一條 Task 1 的測試仍綠）。

2. 寫 `reportHtml`。In `lib/mdhtml.js`, replace the last line `module.exports = { esc, inline, mdToHtml };` with:

```js
// ---- reportHtml: a stage's gate report for the station's gate page (gate-report §2) ----
// The last ```json gate fence and everything after it is the question, not report text. `#`–`####`
// draw one level down (h2–h5) so the page keeps its own h1. Where any `##` exists each opens a
// <section id="r-<n>"> and the toc is those headings; with none, the report's own shapes are its
// sections: a list whose items mostly lead with path:line, a list where every item carries one key
// (`- modules: …`), a run of `key: value` lines, and a bare `key:` line heading what is under it.
// Nothing else carries an id, so the toc and the html's sections always count the same.
const REPORT_MAX = 102400;
const CUT = '<p class="md-cut">已截斷，全文見原稿</p>';
const FOLD_OVER = 20;
const GATE_FENCE = /^```json gate[ \t]*$/gm;
// path:line, a range, and more `、:n` of the same file. A slash is required, so a bare `Files.tsx:2`
// or a clock stays text; the lookbehind keeps a url's or a longer path's tail from matching.
const REF = /(?<![\w./:-])((?:[\w.-]+\/)+[\w.-]+\.[A-Za-z0-9]{1,6}):(\d+)((?:-\d+)?)((?:、:\d+(?:-\d+)?)*)/g;
const LEADS_REF = /^`?(?:[\w.-]+\/)+[\w.-]+\.[A-Za-z0-9]{1,6}:\d+/;
const R_ITEM = /^(\s*)([-*]|\d+\.)\s+(.*)$/;
const KEY = '([a-z][a-z0-9 ,-]{0,28}[a-z0-9]|[\\u3400-\\u9fff][\\u3400-\\u9fff・]{0,11})';
const R_KV = new RegExp('^' + KEY + ': (\\S.*)$');
const R_BARE = new RegExp('^' + KEY + ':\\s*$');
const R_BREAK = /^(```|#{1,4}\s|>|\s*\||\s*(?:[-*]|\d+\.)\s)/;

const refA = (p, n, label) => '<a class="md-ref" href="#/files?path=' + encodeURIComponent(p) + '&mode=content&line=' + n + '">' + label + '</a>';
// `s` is escaped already: a path holds no character esc changes.
const refs = (s) => s.replace(REF, (all, p, n, range, more) => refA(p, n, p + ':' + n + range)
    + more.replace(/、:(\d+)((?:-\d+)?)/g, (m, k, r) => '、' + refA(p, k, ':' + k + r)));
const prose = (s) => refs(esc(s)).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
const MDLINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;
// Code spans first (their paths link too), then [text](href) apart from the prose around it, so a
// path inside a link label never nests a second <a>.
function rInline(s) {
    return String(s).split(/(`[^`]+`)/).map((part, i) => {
        if (i % 2) return '<code>' + refs(esc(part.slice(1, -1))) + '</code>';
        let out = '';
        let at = 0;
        part.replace(MDLINK, (all, t, href, idx) => {
            out += prose(part.slice(at, idx));
            out += SCHEME.test(href) && !/^https?:/i.test(href) ? esc(all) : '<a href="' + esc(href) + '">' + esc(t) + '</a>';
            at = idx + all.length;
            return all;
        });
        return out + prose(part.slice(at));
    }).join('');
}

const indentOf = (m) => m[1].replace(/\t/g, '    ').length;
// One level of nesting: an item indented past the list's first item is a child of the item above
// it, and any deeper indent joins that same child list. A non-blank indented line continues the
// item above it. A blank line ends the list.
function readList(L, i) {
    const base = indentOf(R_ITEM.exec(L[i]));
    const items = [];
    for (; i < L.length; i++) {
        const m = R_ITEM.exec(L[i]);
        if (m && indentOf(m) > base && items.length) items[items.length - 1].kids.push(m[3]);
        else if (m) items.push({ text: m[3], ord: /\d/.test(m[2]), kids: [] });
        else if (L[i].trim() && /^\s+\S/.test(L[i]) && items.length) {
            const last = items[items.length - 1];
            if (last.kids.length) last.kids[last.kids.length - 1] += ' ' + L[i].trim();
            else last.text += ' ' + L[i].trim();
        } else break;
    }
    return { items, next: i };
}
function listHtml(items) {
    const tag = items[0].ord ? 'ol' : 'ul';
    return '<' + tag + '>' + items.map((it) => '<li>' + rInline(it.text)
        + (it.kids.length ? '<ul>' + it.kids.map((k) => '<li>' + rInline(k) + '</li>').join('') + '</ul>' : '')
        + '</li>').join('') + '</' + tag + '>';
}
// The one key every item of a flat list opens with (`- modules: …`), or null.
function keyOf(items) {
    let key = null;
    for (const it of items) {
        const m = R_KV.exec(it.text);
        if (!m || it.kids.length || (key !== null && m[1] !== key)) return null;
        key = m[1];
    }
    return key;
}
function keyedHtml(key, items) {
    const lis = items.map((it) => '<li>' + rInline(R_KV.exec(it.text)[2]) + '</li>').join('');
    if (items.length <= FOLD_OVER) return '<h4>' + esc(key) + '</h4><ul class="md-keyed">' + lis + '</ul>';
    return '<details class="md-fold"><summary>' + esc(key) + ' · ' + items.length + ' 項</summary><ul class="md-keyed">' + lis + '</ul></details>';
}

// The report as blocks: { html, head } where head is a `##` title, { html, title } where title is a
// shape's toc entry, or { html } alone.
function blocksOf(L) {
    const out = [];
    let i = 0;
    while (i < L.length) {
        const line = L[i];
        const fence = /^```(\S*)\s*$/.exec(line);
        if (fence) {
            const body = [];
            for (i++; i < L.length && !/^```\s*$/.test(L[i]); i++) body.push(L[i]);
            i++;
            out.push({ html: '<pre><code>' + esc(body.join('\n')) + '</code></pre>' });
            continue;
        }
        const h = /^(#{1,4})\s+(.*)$/.exec(line);
        if (h) {
            const n = h[1].length + 1;
            out.push({ html: '<h' + n + '>' + rInline(h[2]) + '</h' + n + '>', head: h[1].length === 2 ? h[2].replace(/`/g, '').trim() : null });
            i++;
            continue;
        }
        if (TABLE.test(line) && i + 1 < L.length && RULE.test(L[i + 1])) {
            const head = cells(line);
            const rows = [];
            for (i += 2; i < L.length && TABLE.test(L[i]); i++) rows.push(cells(L[i]));
            out.push({ html: '<div class="md-table" role="region" tabindex="0"><table><thead><tr>' + head.map((c) => '<th>' + rInline(c) + '</th>').join('')
                + '</tr></thead><tbody>' + rows.map((r) => '<tr>' + r.map((c) => '<td>' + rInline(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>' });
            continue;
        }
        if (/^>/.test(line)) {
            const q = [];
            for (; i < L.length && /^>/.test(L[i]); i++) q.push(L[i].replace(/^>\s?/, ''));
            out.push({ html: '<blockquote><p>' + rInline(q.join('\n')).replace(/\n/g, '<br>') + '</p></blockquote>' });
            continue;
        }
        if (R_ITEM.test(line)) {
            const got = readList(L, i);
            i = got.next;
            const key = keyOf(got.items);
            if (key) out.push({ html: keyedHtml(key, got.items), title: key });
            else {
                const led = got.items.filter((it) => LEADS_REF.test(it.text)).length;
                out.push({ html: listHtml(got.items), title: led >= got.items.length * 0.7 ? '檔案位置' : null });
            }
            continue;
        }
        const bare = R_BARE.exec(line);
        if (bare) {
            let body = '';
            i++;
            if (i < L.length && R_ITEM.test(L[i])) {
                const got = readList(L, i);
                i = got.next;
                body = listHtml(got.items);
            } else {
                const under = [];
                for (; i < L.length && L[i].trim() && !TABLE.test(L[i]) && !R_BARE.test(L[i]); i++) under.push(L[i].trim());
                if (under.length) body = '<ul>' + under.map((x) => '<li>' + rInline(x) + '</li>').join('') + '</ul>';
            }
            out.push({ html: '<h4>' + esc(bare[1]) + '</h4>' + body, title: bare[1] });
            continue;
        }
        if (R_KV.test(line)) {
            const kv = [];
            for (; i < L.length && R_KV.test(L[i]); i++) kv.push(R_KV.exec(L[i]));
            out.push({
                html: '<dl class="md-kv">' + kv.map((m) => '<div><dt>' + esc(m[1]) + '</dt><dd>' + rInline(m[2]) + '</dd></div>').join('') + '</dl>',
                title: kv.length > 1 ? kv[0][1] + ' 等 ' + kv.length + ' 項' : kv[0][1],
            });
            continue;
        }
        if (!line.trim()) {
            i++;
            continue;
        }
        const para = [line];
        for (i++; i < L.length && L[i].trim() && !R_BREAK.test(L[i]) && !R_KV.test(L[i]) && !R_BARE.test(L[i]); i++) para.push(L[i]);
        out.push({ html: '<p>' + rInline(para.join('\n')).replace(/\n/g, '<br>') + '</p>' });
    }
    return out;
}

// Blocks into sections, numbered r-1, r-2, … in order, one toc entry each.
function assemble(blocks) {
    const toc = [];
    const parts = [];
    const byHead = blocks.some((b) => b.head);
    let open = false;
    const start = (title) => {
        if (open) parts.push('</section>');
        const id = 'r-' + (toc.length + 1);
        toc.push({ id, title });
        parts.push('<section id="' + id + '">');
        open = true;
    };
    for (const b of blocks) {
        if (byHead) {
            if (b.head) start(b.head);
            parts.push(b.html);
        } else if (b.title) {
            start(b.title);
            parts.push(b.html, '</section>');
            open = false;
        } else parts.push(b.html);
    }
    if (open) parts.push('</section>');
    return { html: parts.join('\n'), toc };
}

function bodyLines(md) {
    const text = String(md == null ? '' : md).replace(/\r\n?/g, '\n');
    let cut = -1;
    for (const m of text.matchAll(GATE_FENCE)) cut = m.index;
    const body = (cut >= 0 ? text.slice(0, cut) : text).replace(/\s+$/, '');
    return body ? body.split('\n') : [];
}

function reportHtml(md) {
    const L = bodyLines(md);
    const whole = assemble(blocksOf(L));
    if (Buffer.byteLength(whole.html) <= REPORT_MAX) return { html: whole.html, toc: whole.toc, truncated: false };
    // Too long: the longest run of whole source lines whose drawing still fits beside the cut line.
    const room = REPORT_MAX - Buffer.byteLength('\n' + CUT);
    let best = { html: '', toc: [] };
    let lo = 0;
    let hi = L.length - 1;
    while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        const got = assemble(blocksOf(L.slice(0, mid)));
        if (Buffer.byteLength(got.html) <= room) {
            best = got;
            lo = mid + 1;
        } else hi = mid - 1;
    }
    return { html: (best.html ? best.html + '\n' : '') + CUT, toc: best.toc, truncated: true };
}

module.exports = { esc, inline, mdToHtml, reportHtml, REPORT_MAX };
```

3. 跑測試，全綠，判決頁三份照綠：

```bash
cd F:/ymlab/fankeel/.fankeel/worktrees/dcd8776b
node --test tests/mdhtml.test.js tests/judge-page.test.js tests/judge-page-images.test.js tests/judge-batch-page.test.js
```

若「a 120 KB report」那條的 `line=500"` 斷言紅：二分的下界或 `room` 算錯，不是把斷言拿掉；印 `Buffer.byteLength(got.html)` 與保留的行數回報。

4. 拿真實報告跑一次看輸出（不進測試，只確認沒有例外、段數合理）：

```bash
cd F:/ymlab/fankeel/.fankeel/worktrees/dcd8776b
node -e "const r=require('./lib/mdhtml.js').reportHtml(require('fs').readFileSync('F:/ymlab/fankeel/.fankeel/build/task-20261127T211413/survey.md','utf8'));console.log(r.truncated,Buffer.byteLength(r.html),JSON.stringify(r.toc))"
```

要印出 `false`、一個遠小於 102400 的數字、四個以上的目錄項（含 `檔案位置`、`modules`、`reads`）。

5. Commit：

```bash
cd F:/ymlab/fankeel/.fankeel/worktrees/dcd8776b
git add lib/mdhtml.js tests/mdhtml.test.js
git diff --cached --name-only
git commit -m "feat: reportHtml draws a gate report with a toc and a 100 KB cut" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Task 3: gate 回應與 v3 `gateFrom` 帶 `html`

**Files:**
- Modify: `lib/gatereport.js` — require `reportHtml`；`read()` 的回傳（`:502`）加 `html`、`toc`
- Modify: `lib/station-v3-card.js` — `gateFrom()` 的回傳物件（`:307-321`）加 `html`
- Test: `tests/gatereport.test.js` — 加三條：survey 報告的 `html`／`toc`、空報告、v3 `gateOf` 的 `html`
- Read: `tests/station-v3-card.test.js` — `:20-41` 的 fixture 與 `:341-361` 的 `gated()`，抄來用，不改
- Read: `lib/station.js` — `:1460` `focusOf` 用 `gatereport.read` 填 `detail.gate`，`gateFrom` 從那裡拿
- Read: `lib/handoff.js` — `handoffPath(root, data, stage, lap)` 決定報告寫在哪

**Interfaces:**
- Consumes: Task 2 的 `reportHtml(md: string) → { html: string, toc: Array<{ id: string, title: string }>, truncated: boolean }`（`lib/mdhtml.js`）
- Produces: `read()` 回 `{ stage, path, text, gate, parts, html: string | null, toc: Array<{id,title}> }`（`text` 為空時 `html: null, toc: []`）；`gateFrom(...)` 多一欄 `html: string | null`——index 共用介面，C 組消費

**Components:** none
**Flows:** none
**Dispatch:** implementer, opus, high — class architectural floor。

1. 寫會失敗的測試。In `tests/gatereport.test.js`, replace line 13 (`const tmp = require('./tmp.js');`) with:

```js
const tmp = require('./tmp.js');
const { execFileSync } = require('node:child_process');
const handoff = require('../lib/handoff.js');
const card = require('../lib/station-v3-card.js');
```

Then append at the end of `tests/gatereport.test.js`:

```js
// gate-report §3 (docs/90-agent/plans/2026-11-28-gate-report-design.md): the gate response carries
// the report drawn server-side by lib/mdhtml.js reportHtml, its toc beside it; `text` stays.
const sectionIds = (html) => [...html.matchAll(/<section id="(r-\d+)">/g)].map((m) => m[1]);

test('read hands back the report drawn as html, its toc one entry per section, the gate block left out', () => {
    const { r, dir } = root();
    put(path.join(dir, 'survey.md'), TEXT);
    const got = read(r, { stage: 'survey', started: STARTED, moves: [['survey', 1]] });
    assert.equal(got.text, TEXT);
    assert.equal(typeof got.html, 'string');
    assert.ok(!got.html.includes('json gate') && !got.html.includes('"questions"'));
    assert.ok(got.html.includes('href="#/files?path=assets%2Fstation%2Fstation.js&mode=content&line=1654"'));
    assert.deepEqual(got.toc.map((t) => t.id), sectionIds(got.html));
    assert.equal(got.toc.length, sectionIds(got.html).length);
    assert.deepEqual(got.toc.map((t) => t.title), ['盤點（patrol）']);
});

test('an empty report reads with html null and an empty toc', () => {
    const { r, dir } = root();
    put(path.join(dir, 'design.md'), '');
    const got = read(r, { stage: 'design', started: STARTED, moves: [['design', 1]] });
    assert.equal(got.text, '');
    assert.equal(got.html, null);
    assert.deepEqual(got.toc, []);
});

// The v3 gate (lib/station-v3-card.js gateFrom), on the fixture tests/station-v3-card.test.js:20-41 builds.
const V3 = 'ffffffff-6666-4666-8666-666666666666';
const V3_GATE = {
    plain: { done: '畫了 mockup。', result: '照 D。', decide: '收下 spec。', risk: '沒有。' },
    questions: [{ header: 'Design→Plan', question: 'Design -> Plan | fankeel : 照 spec 進 plan？', multiSelect: false,
        options: [{ label: 'Go to Plan (Recommended)', description: '收下 spec。' }, { label: 'Stay in Design', description: '再改。' }] }],
    next: '看完 spec 再決定',
};
function v3(extra) {
    const r = tmp('fankeel-gatereport-v3-');
    const g = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...a], { cwd: r, stdio: 'ignore' });
    g('init', '-q');
    g('config', 'core.autocrlf', 'false');
    fs.writeFileSync(path.join(r, '.gitignore'), '.fankeel/\n');
    g('add', '.');
    g('commit', '-q', '-m', 'base');
    registry.ensureLayout(r);
    const data = Object.assign({
        active: true, task: 'v3 html', stage: 'design', route: ['survey', 'design', 'plan', 'build', 'verify', 'land'],
        started: new Date(Date.now() + 5000).toISOString(), claims: [], configDir: path.join(r, 'cfg'),
    }, extra);
    registry.writeSession(r, V3, data);
    return { r, data };
}

test('the v3 gate carries the same html the gate response does, and null with no report', () => {
    const f = v3();
    const report = handoff.handoffPath(f.r, f.data, 'design', 1);
    put(report, 'Approach: v3 first.\n\n- lib/a.js:3 — a\n\n```json gate\n' + JSON.stringify(V3_GATE, null, 2) + '\n```\n', 60e3);
    const got = card.gateOf(f.r, V3, {});
    assert.equal(got.question, 'Design -> Plan | fankeel : 照 spec 進 plan？');
    assert.equal(typeof got.html, 'string');
    assert.ok(got.html.includes('<a class="md-ref" href="#/files?path=lib%2Fa.js&mode=content&line=3">lib/a.js:3</a>'));
    assert.ok(!got.html.includes('json gate'));
    assert.equal(got.html, read(f.r, f.data).html);
    // A terminal-only question (tests/station-v3-card.test.js:432): no report, so no html.
    const bare = v3({ task: '', stage: 'ask', route: [], gateAt: 5000 });
    const none = card.gateOf(bare.r, V3, {});
    assert.notEqual(none, null);
    assert.equal(none.html, null);
});
```

```bash
cd F:/ymlab/fankeel/.fankeel/worktrees/dcd8776b
node --test tests/gatereport.test.js
```

三條新測試失敗（`got.html` 是 `undefined`）；既有測試照綠。

2. 接到 `read()`。In `lib/gatereport.js`, after line 19 (`const erd = require('./erd.js');`), add:

```js
// gate-report §2-§3: the report drawn server-side for the gate page; `text` stays for 看原稿.
const { reportHtml } = require('./mdhtml.js');
```

In `lib/gatereport.js`, replace line 502 (`return { stage, path: rel(file), text, gate: gate && !gate.invalid ? gate : null, parts };`) with:

```js
    const drawn = text.trim() ? reportHtml(text) : null;
    return { stage, path: rel(file), text, gate: gate && !gate.invalid ? gate : null, parts, html: drawn ? drawn.html : null, toc: drawn ? drawn.toc : [] };
```

3. 接到 v3 `gateFrom`。In `lib/station-v3-card.js`, in `gateFrom()`, replace line 319 (`        basis: basisOf(report),`) with:

```js
        basis: basisOf(report),
        // gate-report §3: the report drawn server-side (lib/gatereport.js read), null with none.
        html: report && !report.error && typeof report.html === 'string' ? report.html : null,
```

4. 跑本組測試與會碰到 `read()`／`gateFrom` 的既有測試，全綠：

```bash
cd F:/ymlab/fankeel/.fankeel/worktrees/dcd8776b
node --test tests/gatereport.test.js tests/mdhtml.test.js tests/station-v3-card.test.js tests/gatereport-net.test.js tests/gatereport-decisions.test.js tests/station-focus.test.js tests/mobile-gate-page.test.js
```

`tests/station-v3-card.test.js` 紅在 `:402`（card 超過 100 KB）或 `:438`（deepEqual）時停下回報，不改那份測試（不在本組 owns）。

5. Commit：

```bash
cd F:/ymlab/fankeel/.fankeel/worktrees/dcd8776b
git add lib/gatereport.js lib/station-v3-card.js tests/gatereport.test.js
git diff --cached --name-only
git commit -m "feat: gate response and v3 gateFrom carry the report as html" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Coverage

| promise | task |
|---|---|
| 由 `lib/judgepage.js:66` 的 `mdToHtml` 長出 `lib/mdhtml.js`，judgepage 改用它；`tests/judge-page.test.js`、`tests/judge-page-images.test.js` 不改照過。 | Task 1 |
| 支援條列一層巢狀、`key: value` 欄位行（`<dl>`）、表格（包在可橫向捲動的容器裡）、引用塊、程式碼塊。 | Task 2 |
| `path:line` 成連結，href 是 `#/files?path=<rel>&mode=content&line=<n>`（Files.tsx:2 的網址格式），開「檔案」分頁並捲到該行。 | Task 2（href 與 class）；開分頁並捲動是 C 組的頁面行為 |
| 報告沒有 `##` 時，依結構切段給目錄：連續的 `- path:line` 條列、`- modules:` 群、欄位行群、`reads:` 各成一段，每段一個 id；有 `##` 時目錄用 `##`。 | Task 2 |
| 同前綴超過 20 項的清單（如 `modules:`）收成一個 `<details>`。 | Task 2 |
| 去掉結尾的 ```json gate``` 塊；輸出超過 100 KB 時截斷，結尾加一行「已截斷，全文見原稿」。 | Task 2 |
| `lib/gatereport.js:502` 的 gate 回應多帶 `html`（server 端用 §2 轉好），`text` 保留；路由與參數不變。 | Task 3 |
| 現行版 `station-ui/src/components/GatePage.tsx:165-168` 的報告摺疊把 `<pre>` 換成 `html`，上方一列「跳到」目錄，摺疊標題列加「看原稿」入口 | group C（2026-11-28-gate-report-c-page.md）；本組供 `html`、`toc`（Task 3） |
| 回應沒有 `html`（舊 server）時退回原稿 `<pre>`，這時不顯示「看原稿」；讀取中、空報告、讀取錯誤各有一種畫法。 | group C；本組讓空報告回 `html: null`（Task 3） |
| v3 的 `gateFrom`（`lib/station-v3-card.js:297-320`）同樣帶 `html`（server 端，可測）；v3 gate 卡顯示 `html` 只做到「有就顯示、沒有照舊」 | Task 3（server 端）；卡片顯示是 group C |
| proves it done：`tests/mdhtml.test.js`（新）：沒有 `##` 的 survey.md 轉出的 HTML 含 `href="#/files?path=scripts%2Fawait.js&mode=content&line=409"`、至少三個帶 id 的段落、`modules:` 60 項收在一個 `<details>`、巢狀條列成 `<ul><li><ul>`、欄位行成 `<dl>`、表格包在捲動容器、不含 ```json gate```；120 KB 的輸入轉出不超過 100 KB 並以「已截斷」結尾。 | Task 2 |
| proves it done：`tests/gatereport.test.js`：gate 回應帶 `html`，目錄的段數等於 `html` 裡帶 id 的段落數。 | Task 3 |
