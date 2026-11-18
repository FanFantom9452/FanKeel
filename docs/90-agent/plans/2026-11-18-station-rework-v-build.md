---
status: design-intent
last_verified: 2026-11-18
---

# Station v2 建置產物（V build）Implementation Plan

**Goal:** 等所有 station-ui 組落地後重建一次 `assets/station-v2/`，讓 station 實際送出的頁面就是新的八頁、新殼，舊網址在建好的頁面上也轉到新頁；`tests/station-v2-bundle.test.js` 改釘新頁的名字，並把「舊網址落在新頁」變成 commit 進去的測試。
**Architecture:** 原始碼只改一個測試檔：`tests/station-v2-bundle.test.js` 先改成釘新殼與「現在」頁（對舊 bundle 紅），再用 `npm --prefix station-ui run build`（`station-ui/vite.config.ts`，入口 `src/main.tsx`）重寫 `index.html`、`app.js`、`app.css` 三個檔，讓它轉綠；型別檢查與既有 serve 測試把關；commit 這三個檔加那個測試檔。
**Tech Stack:** Vite 8.3.8（`build.lib`、`formats: ['iife']`）、React 19.3.1、Tailwind 4.3.5、TypeScript 7.0.2（`station-ui/package.json`）；Node `node:test`；Chromium 由 `lib/browser.js` `findBrowser()` 找。
**Spec:** [../../../.fankeel/build/task-20261118T051205/design.md](../../../.fankeel/build/task-20261118T051205/design.md)
**Planned at:** d33c7abd4

## Global Constraints

- 本 repo 沒有 `CLAUDE.md`；規則取自 `.fankeel/map.md`（HEAD d33c7abd4 生成）、`station-ui/` 與既有測試。
- `station-ui/` 是 station v2 的原始碼，建置產物 commit 在 `assets/station-v2/`，release clone 不帶 `station-ui/`（map.md:88）。所以原始碼改了而產物沒重建，使用者看到的仍是舊頁。
- 建置只用 `npm --prefix station-ui run build`（`package.json` `"build": "vite build"`，讀 `station-ui/vite.config.ts`）。`outDir` 是 `../assets/station-v2`、`emptyOutDir: true`、`sourcemap: false`，入口 `src/main.tsx`。絕不帶 `-c vite.render.config.ts`：那個設定同樣寫 `assets/station-v2` 且 `emptyOutDir: true`，入口是截圖 harness。
- `assets/station-v2/` 恰好三個檔：`app.css`、`app.js`、`index.html`（`tests/station-v2-bundle.test.js:31`）；serve 只認這三個名字（`scripts/station.js:93` `STATIC_V2`）。
- `index.html` 用相對路徑載 `app.css` 與 `app.js`，`app.js` 是 classic script，不帶 `type="module"`（`tests/station-v2-bundle.test.js:34-39`）；內容就是 `vite.config.ts` 的 `INDEX` 常數，所以重建後應與 commit 的版本一字不差。
- `app.js` 不含 `import.meta`、`import(`、`process.env`，且能以 `vm.Script` 解析（`tests/station-v2-bundle.test.js:41-47`）。
- 不加依賴：打進 bundle 的每個 devDependency 都要列在 `NOTICE.md`（`tests/station-v2-bundle.test.js:62-70`）；本組不改 `package.json`。
- 殼標目前頁用 `aria-current="page"`，側欄、手機分頁列與頂列「設定」都是 `hrefOf(key)` 寫的 `href`（`station-ui/src/components/Shell.tsx:153,187,227`）；`App.tsx` 傳 `current={route.page}`（`station-ui/src/App.tsx:206`）。測試以被標的那個 `<a>` 的 `href` 判斷落在哪頁，不靠字樣或 `title`。
- `.gitattributes`：`* text=auto eol=lf`。測試檔用 4 格縮排、`'use strict'`、`node:test` ＋ `node:assert/strict`（同檔既有風格）。
- 測試：repo 測試用 `node --test <file>`；station-ui 用 `cd station-ui && npx vitest run <file>`，型別檢查 `npm --prefix station-ui run check`（`tsc --noEmit`）。只跑本組列出的測試檔，不跑全套。
- 多個 session 共用同一個 checkout：commit 時只 `git add` 本組四個路徑，不用 `git add -A`／`-u`。
- commit 訊息英文、`feat:`／`fix:`／`chore:` 前綴（git log；上一次重建是 `a4c00a7e3 fix: …`、`ea4dab068 chore: …`）。

## Risks

- 在其他 station-ui 組還沒全部落地前就重建，產物是一半新一半舊 — Task 1 — 第 0 步逐一確認 K、L、M、N、O、P、Q、R、T 的檔案都在、`route.ts` 已是八鍵、`Home.tsx`／`List.tsx` 已刪，任一不符就停下回報，不建；Task 2 第 0 步再跑一次。
- `station-ui/vite.render.config.ts` 與 `src/render-main.tsx` 是另一個 session 留下、未追蹤的截圖用臨時 harness：它的 `outDir` 同樣是 `assets/station-v2`、`emptyOutDir: true`，入口是 `render-main.tsx`；用它建會把正式產物換成截圖 harness — Task 2 — 只跑 `npm --prefix station-ui run build`（預設讀 `vite.config.ts`），建完確認 `index.html` 沒有 diff、`app.js` 帶 `data-v2-ready`；不刪、不改那兩個檔。
- `render-main.tsx` 仍呼叫舊的 `Shell` props（`running`、`onOpenGate`）與已拆的頁（`Live`、`List`、`Home`），`tsc --noEmit` 會在它身上報錯 — Task 2 — 型別檢查只容許 `src/render-main.tsx` 的錯；它不在 bundle 裡（入口是 `main.tsx`）。
- 測試新釘的 `now-page`、`now-kpi`、`now-card-blocked`、`clear-stale` 是 L 組 `Now.tsx` 的字面值，`shell-brand`、`hex6` 是 K 組 `Shell.tsx` 的；這些不在 `## 共用介面` 表上（見 notes）— Task 1 — 第 0 步 `grep` 確認落地的原始碼真的帶這些字面值，缺一個就停下回報是哪組、哪個字，不改測試去遷就。
- 建好的頁從 `file://` 開時讀不到 station 資料：「現在」頁的 `卡在你身上` 卡由 `BlockState` 畫 `data-state="error"`（`station-ui/src/components/BlockState.tsx:29-31`）— Task 1 — 錯誤狀態的測試釘這張卡；舊網址測試只看殼的 `aria-current`，不看頁內資料。
- Task 1 改好的測試對舊 bundle 是紅的，單獨 commit 會讓 repo 在重建前一直紅 — Task 1 — Task 1 不 commit；Task 2 重建後把測試與三個產物同一個 commit 送出。
- 舊網址測試每個 hash 開一次 Chromium（8 次，各約 3 s 虛擬時間）— Task 1 — 沿用同檔 `domFromFile` 的 60 s 單次逾時；沒有瀏覽器時整條 skip，與既有兩條 file:// 測試相同。

## Task 1: bundle 測試改釘新殼、「現在」與舊網址落點（對舊 bundle 紅）

**Files:**
- Modify: `tests/station-v2-bundle.test.js` — `domFromFile(hash)`；data-block 清單改新殼與「現在」；錯誤狀態改看 `now-card-blocked`；新增舊網址落點測試
- Test: `tests/station-v2-bundle.test.js`
- Read: `station-ui/src/lib/route.ts` — K 組的 `PageKey`、`hrefOf` 與 `parseRoute`（舊鍵轉新頁）
- Read: `station-ui/src/components/Shell.tsx` — K 組的五項側欄、`aria-current`、`data-block="shell-brand"`、`data-glyph="hex6"`
- Read: `station-ui/src/components/Now.tsx` — L 組的 `Now`：`now-page`、`now-kpi`、`now-card-blocked`、`clear-stale`
- Read: `station-ui/src/components/BlockState.tsx` — 沒資料又有錯時的 `data-state="error"`
- Read: `lib/browser.js` — `findBrowser()`
- Read: `tests/tmp.js` — 測試用暫存目錄

**Interfaces:**
- Consumes: `station-ui/src/lib/route.ts` `PageKey` — `'now' | 'session' | 'gate' | 'sessions' | 'projects' | 'spend' | 'docs' | 'settings'`，舊鍵 `home`、`live` → `now`，`list` → `sessions`，`project` → `projects`，`weekly` → `docs`（`query.tab = 'weekly'`），由 `parseRoute` 轉；`hrefOf` — `hrefOf('now')` → `#/`、`'sessions'` → `#/sessions`、`'projects'` → `#/projects`、`'docs'` → `#/docs`、`'settings'` → `#/settings`；`station-ui/src/components/Now.tsx` `export default function Now(p: PageProps): JSX.Element`；`station-ui/src/components/Shell.tsx`（只讀：側欄五項與 LOGO）；`station-ui/src/components/Dash.tsx` 的 `AskBanner`、`KpiTile`、`ToolCard`（`block` 寫進 `data-block`）、`Sparkline`（只是打進 bundle，不直接呼叫）
- Produces: `tests/station-v2-bundle.test.js` `module.exports = { domFromFile }` — 簽名改成 `domFromFile(hash?: string): string`（預設 `''`，舊呼叫照舊）；Task 2 用它跑綠

**Flows:** F1

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries every command; build, check and commit.

0. 確認上游都落地了。每一條都要成立，否則停下，回報缺哪一組的哪個檔或字，不建：

```bash
cd /f/ymlab/fankeel
for f in station-ui/src/components/Dash.tsx station-ui/src/components/Now.tsx station-ui/src/components/Sessions.tsx \
         station-ui/src/components/Session.tsx station-ui/src/components/Projects.tsx station-ui/src/components/Spend.tsx \
         station-ui/src/components/Docs.tsx station-ui/src/components/Settings.tsx station-ui/src/components/Mobile.tsx; do
  test -f "$f" || echo "missing $f"
done
for f in station-ui/src/components/Home.tsx station-ui/src/components/Live.tsx station-ui/src/components/List.tsx; do
  test -f "$f" && echo "still there $f (group L or M not landed)"
done
grep -q "export type PageKey = 'now' | 'session' | 'gate' | 'sessions' | 'projects' | 'spend' | 'docs' | 'settings';" station-ui/src/lib/route.ts || echo "route.ts is not the eight keys yet (group K)"
grep -q 'data-glyph="hex6"' station-ui/src/components/Shell.tsx || echo "Shell.tsx has no hexagon ring yet (group K)"
grep -q 'data-block="shell-brand"' station-ui/src/components/Shell.tsx || echo "Shell.tsx has no shell-brand yet (group K)"
grep -q "import Now from '@/components/Now'" station-ui/src/App.tsx || echo "App.tsx does not route now to Now yet (group K)"
for s in now-page now-kpi now-card-blocked clear-stale; do
  grep -q "\"$s\"" station-ui/src/components/Now.tsx || echo "Now.tsx has no \"$s\" (group L)"
done
git status --short station-ui/src
```

   Expected：沒有任何 `missing`／`still there`／`not … yet`／`has no` 行；`git status` 只列出 `?? station-ui/src/render-main.tsx`（另一個 session 的臨時 harness，不動它）。有其他未 commit 的 `M` 行表示有組還在改，停下回報。

1. 改測試，讓它釘新頁。把 `tests/station-v2-bundle.test.js` 整檔換成：

   File: `tests/station-v2-bundle.test.js`

```js
'use strict';
// station-v2 design §2: `npm --prefix station-ui run build` writes exactly three files into
// assets/station-v2/; index.html loads app.js as a classic script by a relative path, so the same
// file opens from file:// and from `serve`; app.js is an IIFE with no import/export, no
// import.meta and no import(). The file:// tests open the page in a real browser.
// 2026-11-18 station rework: the shell is five rows plus 設定, home/live merged into 現在, and old
// hashes (#/home, #/live, #/list, #/p/<name>, #/weekly[/<date>]) land on the new pages.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { findBrowser } = require('../lib/browser.js');
const tmp = require('./tmp.js');

const DIR = path.join(__dirname, '..', 'assets', 'station-v2');
const read = (name) => fs.readFileSync(path.join(DIR, name), 'utf8');
const NO_BROWSER = !findBrowser() && 'no Chromium-family browser (set FANKEEL_BROWSER)';

// The DOM a headless Chromium holds after running the page from file:// (plus `hash`) for three virtual seconds.
function domFromFile(hash = '') {
    const browser = findBrowser();
    const profile = tmp('fankeel-v2-chrome-');
    const r = spawnSync(browser, ['--headless=new', '--disable-gpu', '--no-first-run', '--user-data-dir=' + profile,
        '--virtual-time-budget=3000', '--dump-dom', pathToFileURL(path.join(DIR, 'index.html')).href + hash],
    { encoding: 'utf8', timeout: 60000 });
    assert.equal(r.error, undefined, String(r.error));
    return r.stdout;
}

// The distinct hrefs of the links the shell marks aria-current="page" (side nav, tab bar, header 設定).
const markedHrefs = (dom) => [...new Set([...dom.matchAll(/<a\b[^>]*aria-current="page"[^>]*>/g)]
    .map((m) => (m[0].match(/href="([^"]*)"/) || [])[1]))];

test('assets/station-v2 holds exactly index.html, app.js and app.css', () => {
    assert.deepEqual(fs.readdirSync(DIR).sort(), ['app.css', 'app.js', 'index.html']);
});

test('index.html loads app.css and app.js by relative path, app.js as a classic script', () => {
    const html = read('index.html');
    assert.match(html, /<link rel="stylesheet" href="app\.css">/);
    assert.match(html, /<script src="app\.js"><\/script>/);
    assert.doesNotMatch(html, /type="module"/);
});

test('app.js is a classic script: no import/export, no import.meta, no import(), no process.env', () => {
    const js = read('app.js');
    assert.doesNotThrow(() => new vm.Script(js, { filename: 'app.js' }), 'app.js does not parse as a classic script');
    assert.doesNotMatch(js, /import\.meta/);
    assert.doesNotMatch(js, /\bimport\s*\(/);
    assert.doesNotMatch(js, /process\.env/);
});

test('index.html opened from file:// runs app.js and React draws the page', { skip: NO_BROWSER }, () => {
    assert.match(domFromFile(), /data-v2-ready="1"/);
});

test('app.js carries every data-block and data-action the shell, 現在 and pages draw', () => {
    const js = read('app.js');
    const SHELL = ['shell-header', 'shell-brand', 'hex6', 'side-nav', 'gate-drawer', 'cmdk-palette', 'toast', 'open-gate', 'send', 'undo'];
    const NOW = ['now-page', 'now-kpi', 'now-card-blocked'];
    const FLOWS = ['answer', 'compare', 'clear-stale', 'open-todo', 'open-doc', 'reply', 'pair'];
    for (const b of [...SHELL, ...NOW, ...FLOWS]) {
        assert.match(js, new RegExp('["\'`]' + b + '["\'`]'), b);
    }
    // Home and List are gone: their blocks must not ship any more.
    for (const b of ['home', 'home-waiting']) {
        assert.doesNotMatch(js, new RegExp('data-block["\'`]?\\s*[:=]\\s*["\'`]' + b + '["\'`]'), b + ' still ships');
    }
});

test('NOTICE.md names the v2 bundle and every package built into it', () => {
    const notice = fs.readFileSync(path.join(__dirname, '..', 'NOTICE.md'), 'utf8');
    assert.match(notice, /## Station v2 bundle/);
    assert.ok(notice.includes('`assets/station-v2/app.js`'));
    const dev = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'station-ui', 'package.json'), 'utf8')).devDependencies;
    const BUILD_ONLY = new Set(['vite', '@vitejs/plugin-react', '@tailwindcss/vite', 'typescript', 'vitest', 'jsdom', 'shadcn']);
    const shipped = Object.keys(dev).filter((n) => !BUILD_ONLY.has(n) && !n.startsWith('@types/') && !n.startsWith('@testing-library/'));
    for (const n of shipped) assert.ok(notice.includes('`' + n + '`'), n + ' is bundled but not in NOTICE.md');
});

test('index.html opened from file:// draws the shell with the hexagon brand and says the station cannot be read', { skip: NO_BROWSER }, () => {
    const dom = domFromFile();
    assert.match(dom, /data-block="shell-header"/);
    assert.match(dom, /data-block="shell-brand"[\s\S]*?data-glyph="hex6"/);
    assert.match(dom, /data-block="now-card-blocked"[\s\S]*data-state="error"/);
});

// [hash opened, href of the one page the shell marks]
const HOPS = [
    ['', '#/'], ['#/home', '#/'], ['#/live', '#/'],
    ['#/list', '#/sessions'], ['#/p/fankeel', '#/projects'],
    ['#/weekly', '#/docs'], ['#/weekly/2026-11-14', '#/docs'],
    ['#/settings', '#/settings'],
];

test('old hashes land on the new pages: the built shell marks exactly that page', { skip: NO_BROWSER }, () => {
    for (const [hash, want] of HOPS) {
        const marked = markedHrefs(domFromFile(hash));
        assert.deepEqual(marked, [want], (hash || '(none)') + ' marks ' + JSON.stringify(marked));
    }
});

module.exports = { domFromFile };
```

2. 對舊 bundle 跑，確認新條是紅的（證明測試真的在看新頁）：

```bash
cd /f/ymlab/fankeel
node --test tests/station-v2-bundle.test.js
```

   Expected：`app.js carries every data-block …`、`… hexagon brand …`、`old hashes land on the new pages …` 三條紅（舊 bundle 沒有 `now-page`、`shell-brand`，`#/list` 標的是舊列）；前四條與 NOTICE 那條綠。沒有瀏覽器時兩條 file:// 測試與舊網址測試是 skip：先設 `FANKEEL_BROWSER` 為 Chrome 的完整路徑再跑，不能讓它們 skip 著過。

3. 不 commit：這個測試對舊 bundle 是紅的，由 Task 2 重建後與產物一起 commit。

## Task 2: 重建 assets/station-v2，讓 Task 1 的測試轉綠並一起 commit

**Files:**
- Modify: `assets/station-v2/app.js` — 由 `npm --prefix station-ui run build` 重寫
- Modify: `assets/station-v2/app.css` — 同上
- Modify: `assets/station-v2/index.html` — 同上；內容應不變
- Test: `tests/station-v2-bundle.test.js` — Task 1 改好的版本
- Read: `station-ui/vite.config.ts` — 建置設定（`OUT`、`INDEX`、入口 `src/main.tsx`）
- Read: `station-ui/package.json` — `build`、`check` 兩個 script
- Read: `tests/station-v2-serve.test.js` — serve 送這三個檔
- Read: `tests/station-root.test.js` — `GET /` 與 `GET /m` 送建好的頁
- Read: `tests/station-spend-account-name.test.js` — bundle 已重建的檢查
- Read: `tests/render-json-repo.test.js` — `assets/station-v2/app.js` 對到 render 目標頁

**Interfaces:**
- Consumes: Task 1 的 `tests/station-v2-bundle.test.js`；`station-ui/src/lib/route.ts` `hrefOf`（bundle 寫新網址、不寫舊 hash）；其餘同 Task 1（K 的 `Shell.tsx`、`Dash.tsx`，L 的 `Now.tsx`，都只是打進 bundle）
- Produces: none — 只有三個建置產物，沒有新名字

**Flows:** F1, F2, F3, F4, F5, F6, F7, F8, F9

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries every command; build, check and commit.

0. 先把 Task 1 第 0 步整段再跑一次（兩個任務之間上游可能又動了）；Expected 相同，不符就停下回報，不建。

1. 型別檢查，記下目前 bundle 的狀態作為對照：

```bash
cd /f/ymlab/fankeel
npm --prefix station-ui run check 2>&1 | grep -E "error TS" | grep -v "^src/render-main.tsx" ; echo "exit-filter-done"
node --test tests/station-spend-account-name.test.js
```

   Expected：第一行只印 `exit-filter-done`（`render-main.tsx` 以外零錯；有錯就停下，回報錯所在的檔與它屬於哪一組）。`station-spend-account-name` 此時兩條都綠（舊 bundle 已帶新帳號名）。

2. 重建。只用預設設定（`vite.config.ts`），不要帶 `-c vite.render.config.ts`：

```bash
cd /f/ymlab/fankeel
npm --prefix station-ui run build
ls assets/station-v2
git diff --stat -- assets/station-v2/index.html
grep -c 'data-v2-ready' assets/station-v2/app.js
```

   Expected：`ls` 恰好 `app.css  app.js  index.html`；`index.html` 沒有 diff（`INDEX` 常數沒變）；`grep -c` 至少 `1`。`index.html` 有 diff、多出別的檔或 `app.js` 沒有 `data-v2-ready`，就是用錯了設定：`git checkout -- assets/station-v2` 之後回報，不 commit。

3. 確認 bundle 不再寫舊網址：

```bash
cd /f/ymlab/fankeel
node - <<'EOF'
const fs = require('node:fs');
const js = fs.readFileSync('assets/station-v2/app.js', 'utf8');
const need = ['測站', '#/sessions', '?tab=weekly'];
const miss = need.filter((s) => !js.includes(s));
// hrefOf 的舊鍵寫出的是新網址，所以 bundle 裡不該再有一個字面的舊 hash 開頭。
const old = ['"#/list"', '"#/live"', '"#/weekly"', '"#/p/"'].filter((s) => js.includes(s));
console.log(miss.length || old.length ? 'FAIL missing=' + JSON.stringify(miss) + ' old=' + JSON.stringify(old) : 'ok');
EOF
```

   Expected：`ok`。

4. 跑會讀這三個檔的測試（含 Task 1 改好的那個）：

```bash
cd /f/ymlab/fankeel
node --test tests/station-v2-bundle.test.js tests/station-v2-serve.test.js tests/station-root.test.js tests/station-spend-account-name.test.js tests/render-json-repo.test.js
cd station-ui && npx vitest run src/App.test.tsx
```

   Expected：全綠，沒有 skip（瀏覽器找不到就先設 `FANKEEL_BROWSER`）。`station-v2-bundle` 的舊網址那條若紅，訊息會寫 `<hash> marks [...]`：把原文抄進回報、`git checkout -- assets/station-v2`，不 commit，也不改測試去遷就（落點錯是 K 的 `parseRoute`／`Shell` 的事）。`App.test.tsx` 由 K 組維護；它紅就回報，不改。

5. Commit，只加本組四個路徑（Task 1 的測試與三個產物）：

```bash
cd /f/ymlab/fankeel
git add tests/station-v2-bundle.test.js assets/station-v2/app.js assets/station-v2/app.css assets/station-v2/index.html
git commit -m "chore: rebuild station v2 bundle - eight pages, old hashes land on them"
```

## Coverage

| promise | task |
|---|---|
| LOGO 換回舊版六段蜂巢環 SVG ＋「測站」（舊版 `assets/station/index.html:23`，a76361f4f 之前），取代 `Shell.tsx:130` 的 `Hexagon`。 | 原始碼是 K Task 3；送出的頁帶它是 Task 1 步驟 1 的 bundle 測試、Task 2 跑綠（測試釘 `shell-brand`、`hex6`，file:// 測試看到 `shell-brand` 內的 `hex6`；Task 2 步驟 3 `測站`） |
| 側欄五項：現在 · Sessions · 專案 · 花費 · 文件；週報是文件裡的一個分頁（gate 上決定，operate 規則最多 5 項）；設定留在頂列。 | 原始碼是 K Task 1、Task 3；送出的頁上是 Task 1 步驟 1 的舊網址測試、Task 2 步驟 4 跑綠（`#/weekly` 標的是 `#/docs`，`#/settings` 標的是頂列 `#/settings`，各頁恰好標一個 href） |
| removed screens: home 與 live 併成「現在」；sessions 與 list 併成「Sessions」；projects 與 project 併成主從的「專案」。舊網址轉到新頁。 | 轉換邏輯是 K Task 1 `parseRoute`；建好的頁上 `#/home`、`#/live`、`#/list`、`#/p/<name>`、`#/weekly[/<date>]` 落在新頁是 Task 1 步驟 1 的測試（Task 2 步驟 4 跑綠、步驟 5 commit）；bundle 不再帶 `home-waiting` 也在同檔 |
| 建置產物：`assets/station-v2/` 重建並 commit（release clone 只帶它，map.md:88） | Task 2 步驟 2、5 |
