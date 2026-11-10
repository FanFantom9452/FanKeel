---
status: current
last_verified: 2026-11-11
---

# 類別圖示的出處與授權聲明 Implementation Plan

**Goal:** fankeel 抄進來的 Lucide／Feather 圖示，在 repo 根目錄有一份帶著原授權全文的 `NOTICE.md`，`lib/board-look.js` 註明每個類別圖示的來源，一條測試守住兩者不脫節。
**Architecture:** 不改任何圖示、不改任何畫法；只新增 `NOTICE.md`（Lucide `LICENSE` 原文照錄，含 Feather 衍生圖示的 MIT 段），改 `lib/board-look.js:8-9` 的註解，新增 `tests/notice.test.js` 掃 `lib/` 與 `assets/`（略過 `vendor/`，那裡的檔自帶授權檔）裡提到 Lucide 的檔，要求每個都列在 `NOTICE.md`。
**Tech Stack:** Node >=22.13（`package.json` `engines.node`），`node:test`，零 dependency。
**Spec:** [../judgements/2026-11-10-homelab-diagram-polish-rejudge.md](../judgements/2026-11-10-homelab-diagram-polish-rejudge.md)

## Global Constraints

- Node `>=22.13`（`package.json:7-9`），`"license": "MIT"`（`package.json:6`）；不得新增 dependency。
- `lib/` 是 CJS：`'use strict';` 開頭、4 空格縮排（`lib/board-look.js:1`）。
- 測試用 `node:test` 與 `node:assert/strict`，一個主題一個 `tests/<name>.test.js`（`tests/station-jsqr-served.test.js:1-12`）；`npm run test:fast` 是 `node --test ... --test-skip-pattern=@slow`（`package.json:12`）。
- 第三方授權原文照錄，不改寫：repo 先例是 `assets/station/vendor/PELE-LICENSE:25-40`（一個 Lucide 圖示附完整 ISC 聲明）。
- Lucide `LICENSE` 原文取自 https://raw.githubusercontent.com/lucide-icons/lucide/main/LICENSE （2026-11-11 下載，43 行）：ISC「Copyright (c) 2026 Lucide Icons and Contributors」，加 Feather 衍生圖示清單與 MIT「Copyright (c) 2013-present Cole Bemis」。
- commit 訊息第一行符合 `^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`（profile `commit.format`）。

## Risks

- `NOTICE.md` 放在根目錄，docs 健康檢查可能把它當成未宣告的頁 — Task 1 — 跑完 `npm run test:fast` 看有沒有 docs-health／map 類測試失敗；有就把它照 `CONTRIBUTING.md` 的處理方式宣告，不搬位置。
- ui、service、store 三個圖示只是「接近」Lucide monitor、server、database（判決抽查未親比）— Task 1 — 註解寫「drawn after」，保守地一併列入聲明，不宣稱逐字相同。

## Task 1: NOTICE.md 與類別圖示出處

**Files:**
- Modify: `NOTICE.md` — 目前不存在，這個 task 新建它（lint 只認 Modify／Read／Test 三種）：Lucide 授權全文與用到它的檔案清單
- Modify: `lib/board-look.js:8-9` — `CATEGORIES` 上方註解加出處
- Read: `assets/station/vendor/PELE-LICENSE` — 授權照錄的先例
- Test: `tests/notice.test.js`

**Interfaces:**
- Consumes: none
- Produces: `NOTICE.md`，以反引號列出每個含 Lucide 圖示的檔（repo 相對路徑、正斜線）

**Dispatch:** in-session — 一個小檔加一段註解，授權原文已在這個 session 下載核對過，派出去要重抓一次。

1. Write the failing test.

In `tests/notice.test.js`, write:

```js
'use strict';
// NOTICE.md carries the licences of the icons fankeel copied
// (docs/90-agent/judgements/2026-11-10-homelab-diagram-polish-rejudge.md, task 1).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const NOTICE = path.join(ROOT, 'NOTICE.md');

// vendor/ is skipped: every file there ships beside its own licence file.
function walk(dir, out) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) { if (e.name !== 'vendor') walk(p, out); }
        else if (/\.(js|css|html)$/.test(e.name)) out.push(p);
    }
    return out;
}

test('NOTICE.md carries Lucide\'s ISC notice and the Feather MIT notice whole', () => {
    const text = fs.readFileSync(NOTICE, 'utf8');
    assert.match(text, /Copyright \(c\) 2026 Lucide Icons and Contributors/);
    assert.match(text, /provided that the above\s+copyright notice and this permission notice appear in all copies\./);
    assert.match(text, /Copyright \(c\) 2013-present Cole Bemis/);
    assert.match(text, /The above copyright notice and this permission notice shall be included in all\s+copies or substantial portions of the Software\./);
});

test('every file that says it holds Lucide icons is named in NOTICE.md', () => {
    const text = fs.readFileSync(NOTICE, 'utf8');
    const files = [...walk(path.join(ROOT, 'lib'), []), ...walk(path.join(ROOT, 'assets'), [])]
        .filter((f) => /Lucide/.test(fs.readFileSync(f, 'utf8')))
        .map((f) => path.relative(ROOT, f).split(path.sep).join('/'));
    assert.ok(files.includes('lib/board-look.js'), 'board-look.js names its source');
    for (const f of files) assert.ok(text.includes('`' + f + '`'), f + ' is not in NOTICE.md');
});
```

2. Run it and watch it fail:

```
node --test tests/notice.test.js
```

Both tests fail: `NOTICE.md` does not exist (ENOENT).

3. Write the notice.

In `NOTICE.md`, write (the licence block is Lucide's `LICENSE` verbatim, indented four spaces):

```md
# Third-party notices

fankeel itself is MIT (`package.json`). Some icons in it were copied from
others; their licences ask for the notices below to travel with every copy.
Files under `assets/station/vendor/` ship beside their own licence files
and are not listed here.

## Lucide icons

Icons from Lucide (https://lucide.dev), some of them derived from Feather,
are inlined in:

- `lib/board-look.js` — the board's category glyphs: step is
  circle-arrow-right (Feather-derived), gate is user-check; ui, service and
  store are drawn after monitor, server and database (Feather-derived)
- `assets/station/board-edit.css`
- `assets/station/board-edit.js`
- `assets/station/days-page.js`
- `assets/station/mobile.css`
- `assets/station/mobile.js`
- `assets/station/nav.js`
- `assets/station/remote-card.js`
- `assets/tune/overlay.js`

Lucide's licence, as published at
https://raw.githubusercontent.com/lucide-icons/lucide/main/LICENSE
(fetched 2026-11-11):

    ISC License

    Copyright (c) 2026 Lucide Icons and Contributors

    Permission to use, copy, modify, and/or distribute this software for any
    purpose with or without fee is hereby granted, provided that the above
    copyright notice and this permission notice appear in all copies.

    THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
    WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
    MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
    ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
    WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
    ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
    OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

    ---

    The following Lucide icons are derived from the Feather project:

    airplay, alert-circle, alert-octagon, alert-triangle, aperture, arrow-down-circle, arrow-down-left, arrow-down-right, arrow-down, arrow-left-circle, arrow-left, arrow-right-circle, arrow-right, arrow-up-circle, arrow-up-left, arrow-up-right, arrow-up, at-sign, calendar, cast, check, chevron-down, chevron-left, chevron-right, chevron-up, chevrons-down, chevrons-left, chevrons-right, chevrons-up, circle, clipboard, clock, code, columns, command, compass, corner-down-left, corner-down-right, corner-left-down, corner-left-up, corner-right-down, corner-right-up, corner-up-left, corner-up-right, crosshair, database, divide-circle, divide-square, dollar-sign, download, external-link, feather, frown, hash, headphones, help-circle, info, italic, key, layout, life-buoy, link-2, link, loader, lock, log-in, log-out, maximize, meh, minimize, minimize-2, minus-circle, minus-square, minus, monitor, moon, more-horizontal, more-vertical, move, music, navigation-2, navigation, octagon, pause-circle, percent, plus-circle, plus-square, plus, power, radio, rss, search, server, share, shopping-bag, sidebar, smartphone, smile, square, table-2, tablet, target, terminal, trash-2, trash, triangle, tv, type, upload, x-circle, x-octagon, x-square, x, zoom-in, zoom-out

    The MIT License (MIT) (for the icons listed above)

    Copyright (c) 2013-present Cole Bemis

    Permission is hereby granted, free of charge, to any person obtaining a copy
    of this software and associated documentation files (the "Software"), to deal
    in the Software without restriction, including without limitation the rights
    to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
    copies of the Software, and to permit persons to whom the Software is
    furnished to do so, subject to the following conditions:

    The above copyright notice and this permission notice shall be included in all
    copies or substantial portions of the Software.

    THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
    IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
    FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
    AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
    LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
    OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
    SOFTWARE.
```

4. Name the source in the code.

In `lib/board-look.js`, replace lines 8-9:

```js
// Glyphs are 24×24 stroke paths, drawn in the category's colour. `def` is the
// legend's sentence (docs/99-archive/2026-11-08-gate-board-design.md §7).
```

with, in `lib/board-look.js`:

```js
// Glyphs are 24×24 stroke paths, drawn in the category's colour. `def` is the
// legend's sentence (docs/99-archive/2026-11-08-gate-board-design.md §7).
// Sources, licences in NOTICE.md: step is Lucide circle-arrow-right (Feather-
// derived, MIT, Cole Bemis); gate is Lucide user-check (ISC); ui, service and
// store are drawn after Lucide monitor, server and database (Feather-derived);
// queue and external are our own.
```

5. Run it and watch it pass:

```
node --test tests/notice.test.js
```

Both tests pass.

6. Run the fast suite, then commit `NOTICE.md`, `lib/board-look.js` and `tests/notice.test.js`:

```
npm run test:fast
```

## Coverage

| promise | task |
|---|---|
| 圖示出處與授權聲明：五個類別圖示註明來源，根目錄新增聲明檔（Lucide ISC、Feather MIT 全文），加一條測試 | Task 1 |
| 其餘 11 項（標題換行、圓角加粗、主題暗色、`<img>` 暗色、卡片、字母方塊、框免座標、框淡色、等寬吸附、折行、拖動收尾） | struck — 這個任務只做第 1 項；其餘各自開任務 |
