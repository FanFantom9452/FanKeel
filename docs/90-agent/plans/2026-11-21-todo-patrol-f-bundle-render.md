---
status: design-intent
task: task-20261120T223132
---

# TODO 全表盤點 F：bundle 重建與重拍 Implementation Plan

**Goal:** 讓 `assets/station-v2/app.css` 在乾淨樹與髒樹建出逐位元組相同的檔並重建 bundle，讓 `.fankeel/render.json` 不再寫死磁碟路徑，再在新 bundle 上拍 /m 305 寬與 28888 各列並記下結果。
**Architecture:** Tailwind v4（`@import "tailwindcss"`）沒有 `source()` 時從 vite 的 root（`station-ui/`）自動掃描，沒被 git 忽略的 `station-ui/.fankeel/build/render/render.html` 也會被掃進去；先在 scratch 用 `git archive` 各建一棵乾淨樹與髒樹證明成因，再把掃描限在 `station-ui/src`。render.json 的 files 格拿掉 `project=`，交給 `Files.tsx:102` 的「最近更新的 session 的 pkey」；最後一個 task 在 session 內用 `render.js --config` 拍，派 `fankeel-render-reviewer` 判。
**Tech Stack:** Node >= 22.13（`package.json` engines）、`node:test`；station-ui 的 `tailwindcss` 4.3.5、`@tailwindcss/vite` 4.3.5、`vite` 8.3.8（`station-ui/package.json`，版本釘死）；`scripts/render.js` 走本機 Chrome。
**Spec:** [survey.md](../records/task-20261120T223132/survey.md)
**Planned at:** 3dfa3bc99

這組在 index 的 build order 是「F after C, D, E and I」：C、D、E、I 對 `station-ui/src/**` 的改動都 commit 之後才開始，Task 1 的重建才包得到它們。I 刪掉 D 留下的死碼（`2026-11-21-todo-patrol-i-dead-code.md`），所以 Task 1 重建後順帶驗 station-ui-14（E 改掉的「不問就畫」不在 app.js）與 station-ui-19（app.js 比 3dfa3bc99 的 814,765 bytes 小）。

## Global Constraints

- 根目錄 `package.json` 沒有 `"dependencies"`，也不加；`engines.node` 是 `>=22.13`。測試用 `node:test` 與 `node:assert/strict`，檔頭 `'use strict';`，四格縮排（`tests/render-json-cells.test.js` 的寫法）。
- `station-ui/package.json` 的 devDependencies 全部釘死版本；這組不加、不升任何套件。
- `assets/station-v2/` 只由 `npm --prefix station-ui run build` 產生，不手改（`CONTRIBUTING.md:26`「Never hand-edit a file `station.js serve` writes」同一個原則；index 的 `## 共用介面` 寫明 F 之外沒有組改它）。
- `assets/station-v2/app.js` 至多 841,854 bytes（`tests/station-bundle-size.test.js:24`、`:27`）；`assets/station-v2/` 只放五個 bundle 檔加 `editor.css`、`review.css`（`tests/station-v2-bundle.test.js:43`）。
- render.json 每一格的 `ready`／`act` 名字都要在出貨的 bundle 裡（`tests/station-v2-render-json.test.js:101`、`:119`）；工作頁三格的 url 與 ready 由 `tests/render-json-cells.test.js:30` 釘住。
- `FANKEEL_BROWSER` 要給 Chrome 的完整路徑 `C:\Program Files\Google\Chrome\Application\chrome.exe`，給 `Chrome` 這個字會退到 Edge，Edge 在這台機器 exit 0 卻不寫 PNG。`render.js` 接受並忽略 `--session`。
- 不要 `find`／`grep` 進 `station-ui/.fankeel/`：hook guard-17 會擋（它裝著每個任務的 build 檔），要看就用完整路徑讀單一檔。
- 共用 checkout：不 `git stash`、`git checkout`、`git reset`、`git clean`；commit 只 `git add` 這個 task 列在 Files 的路徑。commit 訊息結尾加 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。
- 暫存檔放 `F:/ymlab/fankeel/.fankeel/build/task-20261120T223132/scratch/`（先 `mkdir -p`），不放系統 temp。
- 派出去的 implementer 只跑自己的測試檔；整套 `suite.js --fast` 由 build session 在 commit 一組前跑。
- 每個 task 最後關掉它的 TODO：在 `F:/ymlab/fankeel` 下跑 `node F:/ymlab/fankeel-dist/scripts/todo.js done <id> --sha <這個 task 的 commit>`（`done` 要 `--sha`，`scripts/todo.js:9`）。
- `docs/90-agent/todo/*.md` 不手改：要記的結果放進 commit 訊息與 `todo.js done --record "<文字>"`（`lib/todo.js:589` 把它寫成條目的完成紀錄）。

## Risks

- 成因猜錯：乾淨樹與髒樹建出一樣大的 app.css — Task 1 — Step 2 先比兩棵樹；一樣就停在 Step 3 的分岔，用規則差集找真正多出來的 56 條規則的來源，不直接套 `source(".")`。
- `source(".")` 讓自動掃描漏掉 `station-ui/src` 之外真的在用的 class（例如 `vite.config.ts` 的 `INDEX` 只有 `class="dark"`，那是 custom variant 不是 utility）— Task 1 — Step 5 跑 `tests/station-v2-render-json.test.js`（每格等的 class 都要在 bundle 裡）與 `npm --prefix station-ui test`。
- I 把 station-ui-19 留給 F 關，或 I 刪得不夠讓 app.js 變小 — Task 1 — Step 6 量 app.js 與 3dfa3bc99 比；沒變小就停，不關 station-ui-19；變小且條目還是 ready 才由 Task 1 關。
- `tests/station-v2-render-json.test.js:19`、`:34`、`:70` 把 `F:\ymlab\fankeel` 與「files 格必帶 project」寫死，Task 2 一改 render.json 它就紅 — Task 2 — Step 4 在同一個 commit 改這三行，Step 5 連它一起跑。
- 拿掉 `project=` 後，28888 上「最近更新的 session」不是 fankeel 時 files 格會開到別的專案 — Task 2、Task 3 — Task 3 Step 7 看 files 格的 HTML 標題列是不是 `fankeel 的檔案`；不是就用 `todo.js new` 開一條，寫 render.js 填佔位符的做法（render.js 與 `lib/shots.js` 不在這組的 owns，見 notes）。
- 28888 是已安裝的 fankeel-dist 在送頁，新 bundle 要 land 之後的 plugin update 才到得了 — Task 3 — Step 5 先比 28888 送的 `app.css` 大小與 checkout 的；不一樣就不關 station-ui-12，在 commit 訊息寫明等 land。
- 305 寬仍溢出時要改的是 `station-ui/src/components/Mobile.css`，不在 F 的 owns — Task 3 — Step 3 看 layout.json；有溢出就用 `todo.js new` 另開條目，不改 Mobile.css。

## Task 1: 證明 app.css 不一致的成因、把 Tailwind 掃描限在 src，重建 bundle

關 station-ui-16；station-ui-19 若 I 沒關就在這裡關。完成條件：乾淨樹與髒樹各建一次，app.css 逐位元組相同，且與提交的檔一致；重建的 app.js 不含「不問就畫」，且比 3dfa3bc99 的 app.js 小。

**Files:**
- Modify: `station-ui/src/index.css` — 第 1 行 `@import "tailwindcss"` 加 `source(".")`
- Modify: `assets/station-v2/app.css` — `npm --prefix station-ui run build` 重建
- Modify: `assets/station-v2/app.js` — 同一次 build 重建，帶進 C、D、E、I 的改動
- Read: `station-ui/vite.config.ts` — `ROOT`、`OUT` 決定 vite root 與輸出夾；`lazyConfig` 不掛 tailwindcss
- Read: `station-ui/package.json` — `build` 指令與 Tailwind 版本
- Read: `docs/90-agent/todo/station-ui-16.md` — 完成條件
- Read: `docs/90-agent/todo/station-ui-19.md` — 完成條件「app.js 重建後變小」
- Read: `docs/90-agent/todo/station-ui-14.md` — 完成條件「app.js 不再出現不問就畫」
- Read: `tests/station-v2-bundle.test.js` — bundle 檔形狀
- Read: `tests/station-bundle-size.test.js` — app.js 上限

**Interfaces:**
- Consumes: C、D、E、I 已 commit 的 `station-ui/src/**`（index `## 共用介面`「station-ui 原始碼」）
- Produces: 由 HEAD 的 station-ui/src 建出的 `assets/station-v2/app.css` 與 `assets/station-v2/app.js`；同一次 build 寫的 editor.js、editor.css、review.js、review.css、index.html 必須和 HEAD 的逐位元組相同（C、D、E、I 都不動延後 bundle 的入口）；Task 3 拍的就是它

**Dispatch:** implementer, sonnet, high — 成因還沒證實；兩棵樹建得一樣時，implementer 要自己從規則差集找出真正的來源，而不是照抄修法。

1. 準備兩棵樹。乾淨樹是 HEAD 的 `station-ui/`；髒樹再加上那個沒追蹤的 `render.html`。`node_modules` 用 junction 指回本來那份，不重裝：

```bash
S=F:/ymlab/fankeel/.fankeel/build/task-20261120T223132/scratch/f-css
mkdir -p "$S/clean" "$S/dirty"
for t in clean dirty; do
  git -C F:/ymlab/fankeel archive HEAD station-ui | tar -x -C "$S/$t"
  mkdir -p "$S/$t/assets"
  cmd //c mklink /J "$(cygpath -w "$S/$t/station-ui/node_modules")" "F:\\ymlab\\fankeel\\station-ui\\node_modules"
done
mkdir -p "$S/dirty/station-ui/.fankeel/build/render"
cp F:/ymlab/fankeel/station-ui/.fankeel/build/render/render.html "$S/dirty/station-ui/.fankeel/build/render/"
```

2. 在還沒改 `index.css` 的狀態各建一次，比大小與位元組（預期：不同，證明成因）：

```bash
S=F:/ymlab/fankeel/.fankeel/build/task-20261120T223132/scratch/f-css
for t in clean dirty; do npm --prefix "$S/$t/station-ui" run build >"$S/$t-before.log" 2>&1 || tail -20 "$S/$t-before.log"; done
wc -c "$S/clean/assets/station-v2/app.css" "$S/dirty/assets/station-v2/app.css"
cmp "$S/clean/assets/station-v2/app.css" "$S/dirty/assets/station-v2/app.css" && echo SAME || echo DIFFERENT
```

3. 分岔。印 `DIFFERENT` 就是成因得證，往 Step 4。印 `SAME` 就不是 `render.html`：停下，列出髒樹多出來的規則再找來源，修法改成對那個來源用 `@source not "<相對 src 的路徑>";`（Tailwind 4.3 支援），並把找到的來源寫進 commit 訊息：

```bash
S=F:/ymlab/fankeel/.fankeel/build/task-20261120T223132/scratch/f-css
npm --prefix F:/ymlab/fankeel/station-ui run build >"$S/real-before.log" 2>&1
node -e "const f=require('fs');const r=(p)=>new Set(f.readFileSync(p,'utf8').match(/\.[A-Za-z0-9_\\\\:\-\[\]\/.%#()]+(?=[{,:])/g));const a=r(process.argv[1]),b=r(process.argv[2]);console.log([...b].filter(x=>!a.has(x)).join('\n'))" "$S/clean/assets/station-v2/app.css" F:/ymlab/fankeel/assets/station-v2/app.css
git -C F:/ymlab/fankeel status --porcelain --ignored station-ui
```

4. 寫修法。In `station-ui/src/index.css`, 第 1 行換成（`source(".")` 以這個 CSS 檔所在的 station-ui/src 為掃描根，`station-ui/` 底下其他東西不再被掃）：

```css
@import "tailwindcss" source(".");
```

5. 兩棵樹各換上修好的 `index.css` 再建一次，必須逐位元組相同；再在真的樹（有 `station-ui/.fankeel/`）建一次，必須和乾淨樹相同：

```bash
S=F:/ymlab/fankeel/.fankeel/build/task-20261120T223132/scratch/f-css
for t in clean dirty; do cp F:/ymlab/fankeel/station-ui/src/index.css "$S/$t/station-ui/src/index.css"; npm --prefix "$S/$t/station-ui" run build >"$S/$t-after.log" 2>&1 || tail -20 "$S/$t-after.log"; done
cmp "$S/clean/assets/station-v2/app.css" "$S/dirty/assets/station-v2/app.css" && echo clean=dirty
npm --prefix F:/ymlab/fankeel/station-ui run build
cmp "$S/clean/assets/station-v2/app.css" F:/ymlab/fankeel/assets/station-v2/app.css && echo clean=repo
for f in app.js editor.js review.js editor.css review.css index.html; do cmp "$S/clean/assets/station-v2/$f" "F:/ymlab/fankeel/assets/station-v2/$f" || echo "differs: $f"; done
wc -c F:/ymlab/fankeel/assets/station-v2/*
```

三行都要印出（`clean=dirty`、`clean=repo`，且沒有 `differs:`）。然後跑會讀 bundle 的測試：

```bash
cd F:/ymlab/fankeel
export FANKEEL_BROWSER='C:\Program Files\Google\Chrome\Application\chrome.exe'
node --test tests/station-v2-bundle.test.js tests/station-bundle-size.test.js tests/station-v2-render-json.test.js tests/render-json-repo.test.js
npm --prefix station-ui test
```

6. 驗 E 與 I 的改動進了 bundle。兩行都要印出前半句（`no-old-auto-text`、`smaller:`）；印出 `still in app.js` 就停，回報 E 的 `profile-setup.ts` 沒進這次 build；印出 `not smaller` 就停，回報 I 刪的還不夠，station-ui-19 不關：

```bash
cd F:/ymlab/fankeel
n=$(grep -c 不問就畫 assets/station-v2/app.js); [ "$n" = 0 ] && echo no-old-auto-text || echo "不問就畫 still in app.js: $n"
old=$(git cat-file -s 3dfa3bc99:assets/station-v2/app.js); new=$(wc -c < assets/station-v2/app.js)
[ "$new" -lt "$old" ] && echo "smaller: $old -> $new" || echo "not smaller: $old -> $new"
```

7. Commit，再關 TODO。commit 訊息寫兩棵樹建前的位元組數（Step 2 的 `wc -c`）、建後的位元組數，與 Step 6 的 app.js 前後大小。station-ui-19 只在 `todo.js list` 還把它列成 `ready` 時關（I 的計畫若已自己關它，這裡什麼都不做）：

```bash
cd F:/ymlab/fankeel
git status --porcelain assets/station-v2   # 只能列 app.css 與 app.js；列出別的檔就停，回報是哪個組改到延後 bundle
git add station-ui/src/index.css assets/station-v2/app.css assets/station-v2/app.js
git commit -F - <<'MSG'
fix: Tailwind 只掃 station-ui/src，乾淨樹與髒樹建出同一份 app.css

<Step 2 的兩個位元組數與成因>；source(".") 之後兩棵樹與 repo 的 app.css 逐位元組相同。重建 assets/station-v2/，含 C、D、E、I 的改動：app.js 不再有「不問就畫」，大小 814765 -> <Step 6 的新位元組數>。

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
MSG
SHA=$(git rev-parse --short HEAD)
node F:/ymlab/fankeel-dist/scripts/todo.js done station-ui-16 --sha "$SHA"
if node F:/ymlab/fankeel-dist/scripts/todo.js list | grep -q '^ready station-ui-19 '; then
  node F:/ymlab/fankeel-dist/scripts/todo.js done station-ui-19 --sha "$SHA" --record "D、I 刪完舊頁與未用 export 後由 F 重建：app.js 814765 -> <Step 6 的新位元組數> bytes。"
fi
```

## Task 2: render.json 的 files 格不再寫死磁碟路徑

關 render-10。完成條件寫的是在 `tests/render-json-cells.test.js` 加測試；index 給這組的測試檔是 `tests/render-json-portable.test.js`，測試放這裡，擋的東西一樣：任何 url 含寫死的磁碟路徑（如 `F%3A`）就紅。

**Files:**
- Modify: `.fankeel/render.json` — files 格的 url 拿掉 `project=F%3A%5Cymlab%5Cfankeel`
- Modify: `tests/station-v2-render-json.test.js` — `:19` 拿掉 `FANKEEL` 常數，`:34` files 格的期望 url 不帶 project，`:70` 不再要求 project
- Test: `tests/render-json-portable.test.js`
- Read: `station-ui/src/components/Files.tsx` — `:102` 沒有 `project` 參數時取最近更新的 session 的 pkey
- Read: `lib/shots.js` — `cells()`（`:137`）只把非 http 的 url 當檔案路徑解析，不填佔位符
- Read: `tests/render-json-cells.test.js` — 同一份 render.json 的其他斷言與寫法
- Read: `docs/90-agent/todo/render-10.md` — 完成條件

**Interfaces:**
- Consumes: none
- Produces: render.json 的 files 格 url 是 http://127.0.0.1:28888/#/files?path=package.json&mode=content，`ready` 仍是 `.cm-content .cm-line`；Task 3 拍它

**Dispatch:** implementer, sonnet — 計畫帶著全部程式碼；照抄加跑測試。

1. Write the failing test. In `tests/render-json-portable.test.js`, write：

```js
'use strict';
// render-10（TODO 全表盤點 2026-11-21，F 組）：.fankeel/render.json 是 repo 裡的檔，
// 換到 worktree 或別台機器的 checkout 也要拍得到同一頁。所以任何 url 或 start 指令裡
// 都不能有磁碟路徑——磁碟代號加冒號再接分隔符，原樣或百分比編碼（F:\、F:/、F%3A%5C）。
// files 格不帶 project，交給 Files.tsx 取最近更新的 session 的專案。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const REPO = path.join(__dirname, '..');
const FILE = path.join(REPO, '.fankeel', 'render.json');
const text = () => fs.readFileSync(FILE, 'utf8');
const json = () => JSON.parse(text());

// 前面不是字母的單一字母、冒號（或 %3A）、再接 \ / %5C %2F：抓得到 F:\ 與 F%3A%5C，抓不到 http:// 與 html:not(。
const DRIVE = /(^|[^A-Za-z])[A-Za-z](?::|%3A)(?:\\|\/|%5C|%2F)/i;

function urlsOf(t) {
    const out = [];
    for (const p of t.pages) {
        out.push([p.name, p.url]);
        for (const [s, u] of Object.entries(p.states || {})) out.push([p.name + '__' + s, u]);
    }
    for (const o of t.origins || []) out.push(['origin ' + o.origin, String(o.start || '')]);
    return out;
}

test('the drive pattern catches a Windows path in a url, raw or encoded, and not an origin or a selector', () => {
    for (const bad of ['project=F%3A%5Cymlab%5Cfankeel', 'project=c%3a%2fwork', 'F:\\ymlab\\fankeel', 'file:///D:/x', 'C:/Users/x']) assert.match(bad, DRIVE, bad);
    for (const ok of ['http://127.0.0.1:28888/#/files?path=package.json&mode=content', 'html:not(.dark)', '../assets/station-v2/index.html', 'node scripts/station.js serve --detach']) assert.doesNotMatch(ok, DRIVE, ok);
});

test('no render.json url or start command names a disk path, so the file means the same in any checkout', () => {
    for (const [name, url] of urlsOf(json())) assert.doesNotMatch(url, DRIVE, name + ': ' + url);
});

test('render.json does not carry this checkout\'s own path in any form', () => {
    const t = text();
    for (const form of [REPO, encodeURIComponent(REPO), REPO.split(path.sep).join('/'), JSON.stringify(REPO).slice(1, -1)]) {
        assert.ok(!t.includes(form), 'render.json holds ' + form);
    }
});

test('the files cell opens package.json in content mode and leaves the project to the page', () => {
    const p = json().pages.find((x) => x.name === 'files');
    assert.ok(p, 'no files cell');
    const q = new URLSearchParams(p.url.split('#/files?')[1] || '');
    assert.equal(q.get('path'), 'package.json');
    assert.equal(q.get('mode'), 'content');
    assert.equal(q.get('project'), null, 'files names a project: ' + q.get('project'));
    assert.equal(p.ready, '.cm-content .cm-line');
});
```

2. Run it and watch it fail（第二、三、四條紅，第一條綠）：

```bash
cd F:/ymlab/fankeel && node --test tests/render-json-portable.test.js
```

3. Write the minimal implementation. In `.fankeel/render.json`, 第 3 行 files 格的 `"url"` 換成：

```json
"url": "http://127.0.0.1:28888/#/files?path=package.json&mode=content",
```

同一行的 `name`、`src`、`ready` 不動。

4. In `tests/station-v2-render-json.test.js`, 刪掉第 19 行 `const FANKEEL = 'F:\\ymlab\\fankeel';`，第 34 行換成：

```js
    ['files', LIVE + '#/files?' + new URLSearchParams({ path: 'package.json', mode: 'content' }).toString(), '.cm-content .cm-line'],
```

In `tests/station-v2-render-json.test.js`, 第 70 行換成：

```js
            assert.ok(q.get('path'), p.name + ' opens no file');
```

5. Run it and watch it pass，連同同一份 render.json 的其他測試：

```bash
cd F:/ymlab/fankeel && node --test tests/render-json-portable.test.js tests/station-v2-render-json.test.js tests/render-json-cells.test.js tests/render-json-repo.test.js tests/render-json-keys.test.js
```

6. Commit，再關 TODO：

```bash
cd F:/ymlab/fankeel
git add .fankeel/render.json tests/render-json-portable.test.js tests/station-v2-render-json.test.js
git commit -F - <<'MSG'
fix: render.json 的 files 格不寫死磁碟路徑，加測試擋

files 格拿掉 project=F%3A%5Cymlab%5Cfankeel，交給檔案頁取最近更新的 session 的專案；tests/render-json-portable.test.js 對任何 url 或 start 含磁碟路徑就紅；tests/station-v2-render-json.test.js 不再要求 files 格帶 project。

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
MSG
node F:/ymlab/fankeel-dist/scripts/todo.js done render-10 --sha "$(git rev-parse --short HEAD)"
```

## Task 3: 在新 bundle 上拍 /m 305 與 412 寬、重拍 28888，結果記進 commit 與完成紀錄

關 station-ui-10 與 station-ui-12。station-ui-10 的完成條件：渲染審查 /m 在 305 與 412 寬，m-away-long 都沒有 overflow page 的發現。station-ui-12 的完成條件：render reviewer 對每一列在新 bundle 上回 ship（或 finding 已另立 TODO），結果記在本條。條目檔不手改：結果寫進這個 task 的空 commit 訊息，並由 `todo.js done --record` 寫成條目的完成紀錄。`.m-away-sum` 已經在 `station-ui/src/components/Mobile.css:50` 帶 `overflow-wrap: anywhere`，所以這裡只拍、不改 CSS。

station-ui-12 列的頁有兩列已被四頁外殼（4dcc379f1）拿掉：Projects 與 Sessions 的 44px 點擊區、Sessions stale 卡時長。這兩列記成「頁已移除」，不另拍；Docs 搜尋改拍檔案頁的搜尋框（`Files.tsx:311` 的 `#df-q`），header Fankeel 拍現在頁在 640 與 1280 寬。

**Files:**
- Read: `docs/90-agent/todo/station-ui-10.md` — 完成條件
- Read: `docs/90-agent/todo/station-ui-12.md` — 完成條件與要重拍的列
- Read: `docs/90-agent/todo/station-ui-17.md` — 完成條件「深色與淺色主題下程式碼都讀得清楚」
- Modify: `assets/station-v2/app.js` — 第三輪（`2026-11-21-todo-patrol-3-index.md`）在 O、I 之後重建；Task 1 在 I 之前就跑完了，它建的 bundle 沒有 I 的刪除
- Modify: `assets/station-v2/app.css` — 同一次重建
- Modify: `.fankeel/render.json` — `f-plan`、`f-plan-shell` 兩格的 `src` 把 `station-ui/src/components/GatePage.tsx`、`station-ui/src/components/Docs.tsx` 換成 `station-ui/src/components/Work.tsx`；也讀 m-away 格的 url、ready，files 格的新 url（Task 2）
- Read: `assets/station-v2/app.css` — Task 1 重建的 bundle（Step 4 比 28888 送的大小）
- Read: `scripts/render.js` — `--config`、`--layout`、`preflight` 的用法（檔頭 `:7`-`:29`）
- Read: `lib/act.js` — `act` 步驟的形狀（`type` 要 `text`，`expect` 有 `within`）
- Read: `agents/fankeel-render-reviewer.md` — 派它時的 brief 要給什麼
- Read: `station-ui/src/components/Files.tsx` — `:311` 的搜尋框
- Read: `station-ui/src/components/Mobile.css` — `:50` 的 `.m-away-sum`

**Interfaces:**
- Consumes: Task 1 重建的 app.css、app.js；Task 2 的 files 格 url http://127.0.0.1:28888/#/files?path=package.json&mode=content
- Produces: none

**Dispatch:** in-session — 這個 task 要派 `fankeel:fankeel-render-reviewer` 並重啟 28888 的 station，派出去的 implementer 兩件都不能做。
**Blocked:** station — script `scripts/station.js`（in-session 由握 build 的 session 自己重啟；跳出權限詢問就照問）

動手拍之前，先在 O、I 都 commit 之後重建 bundle，量 app.js，變小才關 station-ui-19（它的完成條件：「上述程式與其測試都刪掉，app.js 重建後變小，station-ui 與根目錄測試整套綠」）。`git status --porcelain assets/station-v2` 只能列 `app.css` 與 `app.js`；列出別的檔就停下來回報。印出 `not smaller` 就不關 station-ui-19，把兩個數字寫進 build 報告的 `found:`：

```bash
cd F:/ymlab/fankeel
npm --prefix station-ui run build
npm --prefix station-ui test
old=$(git cat-file -s 3dfa3bc99:assets/station-v2/app.js); new=$(wc -c < assets/station-v2/app.js)
[ "$new" -lt "$old" ] && echo "smaller: $old -> $new" || echo "not smaller: $old -> $new"
git status --porcelain assets/station-v2
git add assets/station-v2/app.js assets/station-v2/app.css
git diff --cached --name-only
git commit -m "chore: 重建 station-v2 bundle，帶進第三輪 O、I 的改動" -m "app.js $old -> $new bytes。" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
if node F:/ymlab/fankeel-dist/scripts/todo.js list | grep -q '^ready station-ui-19 ' && [ "$new" -lt "$old" ]; then
  node F:/ymlab/fankeel-dist/scripts/todo.js done station-ui-19 --sha "$(git rev-parse --short HEAD)" --record "D、I 刪完舊頁與未用 export 後重建：app.js $old -> $new bytes。"
fi
```

1. 看要拍的四個 origin 有沒有在跑；沒在跑的照它印的 `start:` 在背景起來（28891：`node tests/fixtures/mobile-station.js --port 28891 --empty-ask --no-local`；28890：`node tests/fixtures/focus-station.js`）：

```bash
cd F:/ymlab/fankeel && node scripts/render.js preflight --wait 30
```

2. 寫兩份只含這次要拍的格的設定，拍 /m 的 m-away 在 305 與 412 寬：

```sh
R=F:/ymlab/fankeel/.fankeel/build/task-20261120T223132/scratch/f-render
mkdir -p "$R"
cat > "$R/m-away.json" <<'JSON'
{
  "pages": [
    { "name": "m-away-305", "url": "http://127.0.0.1:28891/m#/", "src": ["assets/station-v2/**"], "viewport": "305,900", "ready": "[data-block=\"m-sessions\"] .m-away-sum" },
    { "name": "m-away-412", "url": "http://127.0.0.1:28891/m#/", "src": ["assets/station-v2/**"], "viewport": "412,900", "ready": "[data-block=\"m-sessions\"] .m-away-sum" }
  ],
  "roles": [{ "name": "guest" }]
}
JSON
cd F:/ymlab/fankeel
FANKEEL_BROWSER='C:\Program Files\Google\Chrome\Application\chrome.exe' node scripts/render.js --config "$R/m-away.json" --layout --out "$R/m-away"
```

3. 讀 `$R/m-away/guest/m-away-305.layout.json` 與 `m-away-412.layout.json` 的 `overflow`，再派一個 `fankeel:fankeel-render-reviewer`，給它 $R/m-away/index.json、兩張 PNG 與兩份 HTML，問：m-away-long 列在 305 與 412 寬有沒有 overflow page。回 ship 就往下；有溢出，就用 `todo.js new` 開一條 `--label station-ui`，`--description` 寫「現在：305 寬時 <量到的寬度>px… 缺什麼：… 不補會怎樣：…」，`--body` 寫要改 `station-ui/src/components/Mobile.css` 哪個選擇器。

4. 讓 28888 送 checkout 的 bundle：起 checkout 的 station（`render.json` 的 origins 就是這行），再比它送的 app.css 與 checkout 的大小：

```bash
cd F:/ymlab/fankeel
node scripts/station.js serve --detach
curl -s http://127.0.0.1:28888/station-v2/app.css | wc -c
wc -c assets/station-v2/app.css
```

5. 兩個數字不一樣，就是 28888 還在送已安裝的 fankeel-dist：Step 6、Step 7 不做，station-ui-12 不關，Step 8 的 R12 改寫成「28888 送的仍是 dist 的 bundle（<兩個位元組數>），等這次 land 之後 plugin update 再重拍」，且不跑 Step 8 最後一行。一樣就往 Step 6。

6. 拍 station-ui-12 還存在的三列：

```sh
R=F:/ymlab/fankeel/.fankeel/build/task-20261120T223132/scratch/f-render
cat > "$R/live.json" <<'JSON'
{
  "pages": [
    { "name": "header-640", "url": "http://127.0.0.1:28888/#/", "src": ["assets/station-v2/**"], "viewport": "640,900", "ready": "[data-block=\"now-page\"]" },
    { "name": "header-1280", "url": "http://127.0.0.1:28888/#/", "src": ["assets/station-v2/**"], "viewport": "1280,900", "ready": "[data-block=\"now-page\"]" },
    { "name": "files-search", "url": "http://127.0.0.1:28888/#/files?path=package.json&mode=content", "src": ["assets/station-v2/**"], "ready": "#df-q", "act": [{ "type": "#df-q", "text": "render" }, { "wait": 800 }] },
    { "name": "files", "url": "http://127.0.0.1:28888/#/files?path=package.json&mode=content", "src": ["assets/station-v2/**"], "ready": ".cm-content .cm-line" }
  ],
  "roles": [{ "name": "guest" }]
}
JSON
cd F:/ymlab/fankeel
FANKEEL_BROWSER='C:\Program Files\Google\Chrome\Application\chrome.exe' node scripts/render.js --config "$R/live.json" --layout --out "$R/live"
```

6b. 拍 station-ui-18 要的 `f-plan` 與 `f-plan-shell`（28890，D 組 Task 1 讓 `/f/<id>/plan` 畫任務卡）：先在 `.fankeel/render.json` 把這兩格 `src` 裡的 `"station-ui/src/components/GatePage.tsx", "station-ui/src/components/Docs.tsx"` 換成 `"station-ui/src/components/Work.tsx"`，再用 Step 6 同一個 `render.js --config` 寫法拍這兩格（設定只含這兩格，`--out $R/fplan`）。跑 `node --test tests/station-v2-render-json.test.js tests/render-json-portable.test.js` 確認 render.json 還過。 同一份設定再加一格：檔案頁 diff 模式、`html` 帶 `dark` class（K 組的深色語法色；設定裡的 act 先切深色主題再開一個有改動的檔），拍 1280 與 412 兩個寬度，`--out $R/fplan` 一起交給 Step 7 的 reviewer，問深色底上的程式碼字與改動行讀不讀得清楚。

7. 再派一個 `fankeel:fankeel-render-reviewer`，給它 $R/live/index.json 與四格的 PNG、HTML，加上 $R/fplan 的兩格，也問 f-plan 兩格畫的是不是任務卡、沒有「這個分頁還沒有做好。」；問：header 在 640 與 1280 寬是不是寫 `Fankeel`、沒有被截；檔案頁搜尋框打進 `render` 之後有沒有列出結果；files 格開的是不是 fankeel 的 `package.json`（標題列 `fankeel 的檔案`，Task 2 的風險）。每個 finding 用 `todo.js new` 另開一條。

8. 用一個空 commit 帶結果，再關 TODO，把同一段結果寫進完成紀錄。R10、R12 照實填量到的數字與 reviewer 的回覆，角括號都換掉才跑：

```bash
cd F:/ymlab/fankeel
R10='28891 /m 在 305 與 412 寬拍 m-away，layout.json 的 overflow 為 <305 的值>／<412 的值>；fankeel-render-reviewer 回 <ship 或 finding 與新條目 id>。.m-away-sum 已在 Mobile.css:50 帶 overflow-wrap: anywhere，這次沒改 CSS。'
R12='Projects 與 Sessions 的 44px 點擊區、Sessions stale 卡時長：這兩頁在 4dcc379f1 換成四頁外殼時拿掉了，不再拍。Docs 搜尋改拍檔案頁搜尋框 #df-q：<reviewer 回覆>。header Fankeel 在 640／1280 寬：<reviewer 回覆>。files 格不帶 project 時開的專案：<標題列>。拍的 bundle 是 <Task 1 的 commit>。'
git commit --allow-empty -F - <<MSG
docs: 新 bundle 上 /m 305、412 寬與 28888 重拍的結果

station-ui-10：$R10

station-ui-12：$R12

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
MSG
SHA=$(git rev-parse --short HEAD)
node F:/ymlab/fankeel-dist/scripts/todo.js done station-ui-10 --sha "$SHA" --record "$R10"
node F:/ymlab/fankeel-dist/scripts/todo.js done station-ui-12 --sha "$SHA" --record "$R12"
# K 組的深色語法色：Step 6b 的深色 diff 截圖 reviewer 回讀得清楚才關；回 finding 就先另開 TODO 再關
node F:/ymlab/fankeel-dist/scripts/todo.js done station-ui-17 --sha "$SHA" --record "深色 diff 截圖在 $R/fplan（1280、412）"
```

## Coverage

| promise | task |
|---|---|
| station-ui-16 app.css｜重建與提交不一致 — station-ui/.fankeel/ 這個未追蹤的目錄可能被 Tailwind 掃進去，原因還沒證實 — do now | Task 1 |
| station-ui-19 station 舊頁｜死碼進 bundle — 完成條件「app.js 重建後變小」要等 D、I 刪完再重建 — do now（I 沒關才由 F 關） | Task 1 |
| render-10 render 檔案格｜網址寫死路徑 — .fankeel/render.json:3 寫死本機路徑，也沒有測試擋 — do now | Task 2 |
| station-ui-10 手機 /m 離開列｜305 寬破版 — station-ui/src/components/Mobile.css:50 已經有 `overflow-wrap: anywhere`，但還沒在 305 寬實拍 — do now（拍一張確認就關檔） | Task 3 |
| station-ui-12 station 新 bundle｜沒重拍 — 0.248.0 換了外殼，28888 上的頁還沒重拍 — do now | Task 3 |
| station-ui-17 檔案頁語法色｜深色看不清 — FileViewer.tsx:68 已做兩套語法色；剩深淺兩種主題各拍一次再關檔 — do now | Task 3 |
