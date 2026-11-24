---
status: design-intent
task: task-20261124T130719
---

# TODO 全表盤點（第五輪）L：重建 bundle、關檔與重拍 Implementation Plan

**Goal:** 在 H、J 都 commit 之後重建 `assets/station-v2/`，在 plugin update、28888 換上新 station 之後重拍「station 新 bundle｜沒重拍」（station-ui-12）列的每一列，同一次拍攝補上「手機 /m 離開列｜305 寬破版」（station-ui-10）要的 305 與 412 寬渲染，兩條都照 render reviewer 的回覆關檔或另開 TODO。
**Architecture:** Task 1 由 `npm --prefix station-ui run build` 產生 bundle，用三個 H、J 才有的字串證明它們的改動進了 app.js，跑讀 bundle 的測試再 commit。Task 2 在 session 內做：先跑 `Mobile.test.tsx` 守住 `.m-away-sum` 的那一案，再比 28888 送的 app.js 與 checkout 的位元組數，不一樣就等 land 的 release（version.js、dist pull、`claude plugin update fankeel@fankeel`）之後重啟 28888（重啟前後的 pid 寫進 scratch 比對），然後用 `render.js --config` 一次拍 station-ui-12 的格與 28891 手機 fixture 的 `/m#/sessions` 305、412 寬兩格，派 `fankeel:fankeel-render-reviewer` 判，關 station-ui-10 與 station-ui-12。
**Tech Stack:** Node >= 22.13（`package.json` engines）；station-ui 的 `vite` 8.3.8、`tailwindcss` 4.3.5、`react` 19.3.1、`typescript` 7.0.2、`vitest` 5.1.0（`station-ui/package.json`，版本釘死）；`scripts/render.js` 走本機 Chrome。
**Spec:** [2026-11-24-todo-patrol-5-design.md](2026-11-24-todo-patrol-5-design.md)
**Planned at:** bb829ffeb

index 的 build order 是「L after H and J」：H（`2026-11-24-todo-patrol-5-h-mobile.md`）與 J（`2026-11-24-todo-patrol-5-j-gate-todos.md`）對 `station-ui/src/**` 的改動都 commit 之後才開始，Task 1 的 build 才包得到它們。

design §15 說 station-ui-10 只要關檔（`Mobile.css:61` 的 `.m-away-sum` 已經自帶 `overflow-wrap: anywhere`，`Mobile.test.tsx:469` 守住）；但條目的完成條件是「渲染審查 /m 在 305 與 412 寬沒有 overflow page」。條目寫的 `m-away-long` 格已不在 `.fankeel/render.json`（現在只有 `m-away`，412 寬，`:23`），帶長 away 摘要的列仍由 `tests/fixtures/mobile-station.js:55` 的 `lab-away-long` 畫在 `/m#/sessions` 的 `.m-away-sum`（`Mobile.tsx:164`）。所以 station-ui-10 不只靠 CSS 規則測試關，Task 2 照它的完成條件拍 305 與 412 兩格、交 reviewer 判，再關。

## Global Constraints

- `assets/station-v2/` 只由 `npm --prefix station-ui run build` 產生，不手改（`CONTRIBUTING.md:26`「Never hand-edit a file `station.js serve` writes」同一個原則；index `## 共用介面` 的 `assets/station-v2/` 列：L 之外沒有組改它）。
- `assets/station-v2/app.js` 至多 841,854 bytes（`tests/station-bundle-size.test.js:24`、`:27`）；bundle 夾只放 `index.html`、`app.js`、`app.css`、`editor.js`、`review.js`，加上有 CSS 時的 `editor.css`、`review.css`，共 5 到 7 個檔（`tests/station-v2-bundle.test.js:43`-`:48`）。bb829ffeb 的 app.js 是 782,777 bytes。
- `.fankeel/render.json` 每格的 `ready`／`act` 名字都要在出貨的 bundle 裡（`tests/station-v2-render-json.test.js`）；這組不改 render.json，重拍用 scratch 裡自己的設定檔。
- station-ui 的 devDependencies 版本全部釘死；這組不加、不升任何套件。根目錄 `package.json` 沒有 `"dependencies"`。
- `FANKEEL_BROWSER` 要給 Chrome 的完整路徑 `C:\Program Files\Google\Chrome\Application\chrome.exe`；給 `Chrome` 這個字會退到 Edge，Edge 在這台機器 exit 0 卻不寫 PNG。`render.js` 接受並忽略 `--session`。
- 不要 `find`／`grep` 進 `station-ui/.fankeel/`：hook 會擋（它裝著每個任務的 build 檔）。
- 共用 checkout：不 `git stash`、`git checkout`、`git reset`、`git clean`；commit 前跑 `git diff --cached --name-only`，只能出現這個 task 列在 Files 的路徑，多了別人的檔就停下來回報。
- commit 訊息符合 `.fankeel/profile.json` 的 `commit.format`：`^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`，結尾加 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。
- `docs/90-agent/todo/*.md` 一律透過 `scripts/todo.js` 改，不手改：在 `F:/ymlab/fankeel` 下跑 `node F:/ymlab/fankeel/scripts/todo.js done <id> --sha <sha>`；`--record` 要配 `--commits`（`scripts/todo.js:70`）；另開條目用 `todo.js new --label --title --description --state --body`（`scripts/todo.js:69`）。
- 暫存檔放 `F:/ymlab/fankeel/.fankeel/build/task-20261124T130719/scratch/`（先 `mkdir -p`），不放系統 temp。shell 狀態不跨呼叫：每個用到 `$R` 的 code block 自己開頭重設 `R=`。
- 派出去的 implementer 只跑自己的測試指令；整套 `suite.js --fast` 由 build session 在 commit 一組前跑。
- 版本號（`scripts/version.js`）與 plugin update 是 land 的 release 做的事，build 不 bump 版本。

## Risks

- H 或 J 還沒全部 commit，build 出來的 bundle 少了它們的改動 — Task 1 — Step 2 grep app.js 裡 `gate-todos`、`todo-open`（J）與 `m-mic-hint`（H），bb829ffeb 的 app.js 三個都是 0；任何一個還是 0 就停下回報是哪一組沒進。
- H 或 J 改到延後載入的入口（`station-ui/src/lazy/*.tsx`），build 改寫了 `editor.js`、`review.js` 或 `index.html`，而 Task 1 的 Files 只列 app.js、app.css — Task 1 — Step 1 的 `git status --porcelain assets/station-v2` 只能列 `app.js` 與 `app.css`；列出別的檔就停下回報，由握 build 的 session 決定要不要把那個檔加進 Task 1 的 Files。
- 新 bundle 超過 841,854 bytes（H 加了 GateSheet 切題與麥克風提示，J 加了 TODO 清單與面板）— Task 1 — Step 3 跑 `tests/station-bundle-size.test.js`；紅了就停下回報兩個數字，不改上限。
- 28888 送的是已安裝的 plugin 的 bundle，而 plugin update 要等 land 的 release 才會拿到這次的版本（station-ui-12 的條目本身就是上一輪卡在這裡）— Task 2 — Step 2 先比 28888 送的 app.js 與 checkout 的位元組數；不一樣就把 Step 3 起列進收工清單，等 land 跑完 `claude plugin update fankeel@fankeel` 再做，Task 2 在那之前不標 complete。station-ui-10 跟著一起等：它的兩格在同一次拍攝裡。
- station-ui-10 的完成條件指名 `m-away-long` 格，那格已不在 render.json — Task 2 — Step 6 自己寫兩格 `m-away-305`、`m-away-412`，拍 28891 fixture（`tests/fixtures/mobile-station.js --port 28891 --empty-ask --no-local`）的 `/m#/sessions`，`ready` 等 `.m-away-sum`；這個 fixture 跑的是 checkout 的 `scripts/station.js`，送的就是 Task 1 的 bundle。對應寫進 station-ui-10 的完成紀錄。
- station-ui-12 列的頁有三列已被 4dcc379f1 的四頁外殼（現在／工作／檔案／回顧）換掉：Projects 與 Sessions 的 44px 點擊區、Docs 搜尋、Sessions stale 卡時長 — Task 2 — 照現在的頁對應重拍：44px 改看 `shell-header` 的 nav 與工具鈕（`Shell.tsx:29` 的 `min-h-11 min-w-11`），Docs 搜尋改拍檔案頁 `#df-q`（`Files.tsx:311`），stale 卡改看現在頁的 `now-stale`（`Now.tsx:269`）；對應寫進完成紀錄。
- 「header Fankeel」那一列：現在的 `shell-header`（`Shell.tsx:130`-`:173`）沒有「Fankeel」字樣，頂列只有專案切換、四分頁與工具鈕；「Fankeel」只剩偏好 › 關於的 h2（`Shell.tsx:85`，`#/prefs/about`），分頁標題是 `fankeel station`（`assets/station-v2/index.html:6`）— Task 2 — Step 6 改拍 `#/prefs/about` 的 640 與 1280 寬、grep 兩張 HTML 的 `<title>` 與 `about-h`；完成紀錄寫明「頂列不再帶 Fankeel，字在關於頁 h2 與分頁標題」。
- 28888 上這時沒有 stale 的 session，現在頁不畫 `now-stale` — Task 2 — Step 6 先 grep 兩張現在頁的 HTML；兩張都沒有就在 R12 寫「沒有 stale session 可拍」，不為了它造資料。
- 重啟 28888 時停掉的是使用者正在用的 station — Task 2 — Step 4 先等 station 自己的 stale 重啟（`scripts/station.js:485` 的 `restart`，頁面載入時發現自己的程式碼在磁碟上改了）；拿 Step 2 存的 `pid-before.txt` 比，pid 沒換才停掉舊的、從新的 cache 起新的。

## Task 1: 在 H、J 之後重建 `assets/station-v2/`

**Files:**
- Modify: `assets/station-v2/app.js` — `npm --prefix station-ui run build` 重建，帶進 H、J 的改動
- Modify: `assets/station-v2/app.css` — 同一次 build 重建
- Read: `station-ui/vite.config.ts` — `lazyEntries()`、`lazyBundles()` 決定 editor.js、review.js 是不是同一次 build 寫的
- Read: `station-ui/package.json` — `build` 是 `vite build`，`test` 是 `vitest run`
- Read: `tests/station-v2-bundle.test.js` — bundle 夾的檔名與檔數（`:43`）
- Read: `tests/station-bundle-size.test.js` — app.js 上限 841,854（`:24`）
- Read: `tests/station-v2-render-json.test.js` — render.json 的 ready／act 名字都要在 bundle 裡

**Interfaces:**
- Consumes: H、J 已 commit 的 `station-ui/src/**`（index `## 共用介面` 的 `assets/station-v2/` 列：由 H、J 改完並 commit 的 `station-ui/src/**` 產生）
- Produces: `assets/station-v2/app.js` 與 `assets/station-v2/app.css`，含 `gate-todos`、`todo-open`、`m-mic-hint`；同一次 build 寫的 `index.html`、`editor.js`、`review.js` 與 HEAD 逐位元組相同；Task 2 拍的就是它

**Flows:** none
**Dispatch:** implementer, sonnet — the plan carries the commands; build, grep, tests, commit.

1. 確認 H、J 都已 commit、工作樹的 station-ui 沒有別人的半成品，再 build，看 build 改了哪些 bundle 檔：

```bash
cd F:/ymlab/fankeel
git status --porcelain station-ui/src   # 要沒有輸出；有就停下回報，那是還沒 commit 的改動
npm --prefix station-ui run build
git status --porcelain assets/station-v2   # 只能列 app.js 與 app.css；列出別的檔就停下回報
wc -c assets/station-v2/*
```

2. 驗 H、J 的改動進了 app.js。三個字串在 bb829ffeb 的 app.js 都是 0，這裡每個都要至少 1：

```bash
cd F:/ymlab/fankeel
for s in gate-todos todo-open m-mic-hint; do printf '%s ' "$s"; grep -c -- "$s" assets/station-v2/app.js; done
old=$(git cat-file -s bb829ffeb:assets/station-v2/app.js); new=$(wc -c < assets/station-v2/app.js); echo "app.js $old -> $new"
```

任何一行印 `0`，就停下回報：`gate-todos`、`todo-open` 是 J 的，`m-mic-hint` 是 H 的。

3. 跑讀 bundle 的測試與 station-ui 的測試，全部要綠：

```bash
cd F:/ymlab/fankeel
export FANKEEL_BROWSER='C:\Program Files\Google\Chrome\Application\chrome.exe'
node --test tests/station-v2-bundle.test.js tests/station-bundle-size.test.js tests/station-v2-render-json.test.js tests/render-json-portable.test.js
npm --prefix station-ui test
```

`station-bundle-size` 紅了就停下回報 Step 2 的兩個數字，不改上限。

4. Commit，訊息寫 Step 2 的 app.js 前後大小（`<old>`、`<new>` 換成 Step 2 印的數字才跑）：

```bash
cd F:/ymlab/fankeel
git add assets/station-v2/app.js assets/station-v2/app.css
git diff --cached --name-only   # 只能印出這兩個檔
git commit -F - <<'MSG'
chore: 重建 station-v2 bundle，帶進第五輪 H、J 的改動

手機 gate 面板切題、麥克風灰掉與提示（H），survey gate 頁的 TODO 清單與面板（J）。app.js <old> -> <new> bytes。

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
MSG
git log -1 --format=%h
```

## Task 2: plugin update 並重啟 28888 之後重拍，關 station-ui-10 與 station-ui-12

station-ui-12 的完成條件：render reviewer 對每一列在新 bundle 上回 ship（或 finding 已另立 TODO），結果記在本條。station-ui-10 的完成條件：渲染審查 /m 在 305 與 412 寬沒有 overflow page。條目列的頁對應到現在的畫面：

| 條目列 | 現在拍什麼 |
|---|---|
| Projects 與 Sessions 44px 點擊區 | `shell-header` 的 nav（現在／工作／檔案／回顧）與工具鈕，640 與 1280 寬 |
| Docs 搜尋輸入查詢字 | 檔案頁 `#df-q` 打進 `render` |
| header Fankeel，640 與 1280 寬 | 頂列已不帶這個字；拍 `#/prefs/about` 的 h2「Fankeel」（`Shell.tsx:85`）640 與 1280 寬，並看分頁標題 `fankeel station` |
| Sessions stale 卡時長 | 現在頁的 `now-stale`（28888；沒有就看 28890 的 fixture） |
| station-ui-10：m-away-long 在 305 與 412 寬 | 28891 fixture 的 `/m#/sessions`，`lab-away-long` 那列的 `.m-away-sum`，305 與 412 寬 |

**Files:**
- Modify: `docs/90-agent/todo/station-ui-10.md` — `todo.js done` 關檔，305／412 寬的 reviewer 回覆寫進完成紀錄
- Modify: `docs/90-agent/todo/station-ui-12.md` — `todo.js done` 關檔，結果寫進完成紀錄；注意：Step 7 的 `todo.js new` 會為每個 finding 新增 `docs/90-agent/todo/<id>.md`（id 由 todo.js 配發，現在不知道），那些檔與本檔一起在 Step 8 commit
- Read: `station-ui/src/components/Mobile.test.tsx` — `:466`-`:472` 的「the away line wraps at 305px instead of overflowing」那一案
- Read: `station-ui/src/components/Mobile.css` — `:61` 的 `.m-away-sum` 規則
- Read: `tests/fixtures/mobile-station.js` — `:8` 的 28891 起法、`:55` 的 `lab-away-long` 列
- Read: `assets/station-v2/app.js` — Task 1 重建的 bundle（Step 2 比 28888 送的大小）
- Read: `scripts/render.js` — `--config`、`--layout`、`preflight [<render.json>]` 的用法（檔頭 `:7`-`:40`）
- Read: `scripts/station.js` — `serve --detach`（`:6`）、第二個 serve 會併進第一個、`restart`（`:485`）的 stale 重啟、`/station/health` 回 `pid`（`:319`）
- Read: `scripts/todo.js` — `done <id> --sha <sha> [--record <text> --commits <sha,sha>]`（`:70`）、`new`（`:69`）
- Read: `agents/fankeel-render-reviewer.md` — brief 要給 ask、mockup、render 設定、design.md（`:26`-`:43`）
- Read: `docs/90-agent/records/task-20261124T130719/design.md` — reviewer 要讀的 `## Situation` 與 `## Use` 流程表
- Read: `station-ui/src/components/Shell.tsx` — `:20`-`:29` 四頁 nav 與 `min-h-11 min-w-11`，`:85` 關於頁 h2「Fankeel」，`:130`-`:173` 的 `shell-header`（沒有 Fankeel 字樣）
- Read: `station-ui/src/components/Files.tsx` — `:311` 的 `#df-q`
- Read: `station-ui/src/components/Now.tsx` — `:269` 的 `now-stale`

**Interfaces:**
- Consumes: Task 1 的 `assets/station-v2/app.js`、`assets/station-v2/app.css`（含 `gate-todos`、`todo-open`、`m-mic-hint`）
- Produces: none

**Flows:** none
**Dispatch:** in-session — 這個 task 要重啟使用者在 28888 的 station 並派 `fankeel:fankeel-render-reviewer`，派出去的 implementer 兩件都不能做；plugin update 又只在 land 的 release 之後才拿得到新版本。
**Blocked:** station — land

1. 確認守住 `.m-away-sum` 規則的測試還在且綠（它讀 H 改完的 CSS，斷言 `overflow-wrap: anywhere` 與 `min-inline-size: 0`）：

```bash
cd F:/ymlab/fankeel
grep -n "the away line wraps at 305px" station-ui/src/components/Mobile.test.tsx
npm --prefix station-ui test -- src/components/Mobile.test.tsx -t "the away line wraps at 305px"
```

grep 要印出一行、測試要綠；任何一條不成立就停下回報，station-ui-10 不關。

2. 比 28888 送的 app.js 與 checkout 的位元組數，把 station 的 pid 存進 `pid-before.txt`：

```bash
R=F:/ymlab/fankeel/.fankeel/build/task-20261124T130719/scratch/l-render
mkdir -p "$R"
cd F:/ymlab/fankeel
curl -s http://127.0.0.1:28888/station-v2/app.js | wc -c
wc -c < assets/station-v2/app.js
curl -s http://127.0.0.1:28888/station/health | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>process.stdout.write(String(JSON.parse(s).pid)))" > "$R/pid-before.txt"
echo "pid-before $(cat "$R/pid-before.txt")"
```

兩個數字一樣：28888 已送新 bundle，直接到 Step 5。不一樣：28888 還在送已安裝的舊版本，Step 3 起寫進收工清單「L Task 2：land release 的 `claude plugin update fankeel@fankeel` 之後重拍 station-ui-12 與 station-ui-10」，等 land 跑完 release 再接著做；在那之前 Task 2 不標 complete，build 報告的 `found:` 寫兩個數字。

3. （land 的 release 之後）確認新版本進了 cache，再載一次 28888 的頁，讓 station 自己發現程式碼改了而重啟，再拿新 pid 與 `pid-before.txt` 比：

```bash
R=F:/ymlab/fankeel/.fankeel/build/task-20261124T130719/scratch/l-render
V=$(node -p "require('F:/ymlab/fankeel/.claude-plugin/plugin.json').version")
ls "$HOME/.claude/plugins/cache/fankeel/fankeel/$V/assets/station-v2/"
curl -s http://127.0.0.1:28888/ > /dev/null
node -e "const fs=require('fs');const before=fs.readFileSync(process.argv[1]+'/pid-before.txt','utf8').trim();const t=Date.now();(function p(){fetch('http://127.0.0.1:28888/station/health').then(r=>r.json()).then(b=>{const now=String(b.pid);if(now!==before){console.log('pid changed',before,'->',now);process.exit(0)}if(Date.now()-t<30000)setTimeout(p,500);else{console.log('pid same',now);process.exit(2)}},()=>Date.now()-t<30000?setTimeout(p,500):process.exit(1))})()" "$R"
curl -s http://127.0.0.1:28888/station-v2/app.js | wc -c
```

印 `pid changed` 且最後一行等於 checkout 的 app.js 位元組數就到 Step 5。印 `pid same`（exit 2）或位元組數仍不同，到 Step 4。

4. 舊 station 跑的不是新 cache 的程式碼。停掉 `pid-before.txt` 裡的 pid，從新 cache 起一個，再比一次：

```bash
R=F:/ymlab/fankeel/.fankeel/build/task-20261124T130719/scratch/l-render
OLD=$(cat "$R/pid-before.txt")
powershell -NoProfile -Command "Stop-Process -Id $OLD"
V=$(node -p "require('F:/ymlab/fankeel/.claude-plugin/plugin.json').version")
node "$HOME/.claude/plugins/cache/fankeel/fankeel/$V/scripts/station.js" serve --detach
curl -s http://127.0.0.1:28888/station/health
curl -s http://127.0.0.1:28888/station-v2/app.js | wc -c
```

`/station/health` 的 pid 要不等於 `$OLD`，位元組數要等於 checkout 的 app.js；還是不同就停下，把三個數字與 `/station/health` 的回覆寫進 build 報告的 `found:`，兩條都不關。

5. 起兩個 fixture：28890（`node tests/fixtures/focus-station.js`）與 28891（`node tests/fixtures/mobile-station.js --port 28891 --empty-ask --no-local`，`mobile-station.js:8`），各在背景跑（Step 6 的 preflight 再確認三個 origin 都起來了）：

```bash
cd F:/ymlab/fankeel
node tests/fixtures/focus-station.js &
node tests/fixtures/mobile-station.js --port 28891 --empty-ask --no-local &
```

6. 寫只含這次要拍的格的設定，拍：

```sh
R=F:/ymlab/fankeel/.fankeel/build/task-20261124T130719/scratch/l-render
mkdir -p "$R"
cat > "$R/live.json" <<'JSON'
{
  "pages": [
    { "name": "header-640", "url": "http://127.0.0.1:28888/#/", "src": ["assets/station-v2/**"], "viewport": "640,900", "ready": "[data-block=\"shell-header\"]" },
    { "name": "header-1280", "url": "http://127.0.0.1:28888/#/", "src": ["assets/station-v2/**"], "viewport": "1280,900", "ready": "[data-block=\"now-page\"]" },
    { "name": "about-640", "url": "http://127.0.0.1:28888/#/prefs/about", "src": ["assets/station-v2/**"], "viewport": "640,900", "ready": "#about-h" },
    { "name": "about-1280", "url": "http://127.0.0.1:28888/#/prefs/about", "src": ["assets/station-v2/**"], "viewport": "1280,900", "ready": "#about-h" },
    { "name": "files-search", "url": "http://127.0.0.1:28888/#/files?path=package.json&mode=content", "src": ["assets/station-v2/**"], "ready": "#df-q", "act": [{ "type": "#df-q", "text": "render" }, { "wait": 800 }] },
    { "name": "now-fixture", "url": "http://127.0.0.1:28890/#/", "src": ["assets/station-v2/**"], "viewport": "1280,900", "ready": "[data-block=\"now-page\"]" },
    { "name": "m-away-305", "url": "http://127.0.0.1:28891/m#/sessions", "src": ["station-ui/src/components/Mobile.tsx", "station-ui/src/components/Mobile.css", "tests/fixtures/mobile-station.js", "assets/station-v2/**"], "viewport": "305,900", "ready": "[data-block=\"m-sessions\"] .m-away-sum" },
    { "name": "m-away-412", "url": "http://127.0.0.1:28891/m#/sessions", "src": ["station-ui/src/components/Mobile.tsx", "station-ui/src/components/Mobile.css", "tests/fixtures/mobile-station.js", "assets/station-v2/**"], "viewport": "412,900", "ready": "[data-block=\"m-sessions\"] .m-away-sum" }
  ],
  "roles": [{ "name": "guest" }]
}
JSON
cd F:/ymlab/fankeel
node scripts/render.js preflight "$R/live.json" --wait 30
FANKEEL_BROWSER='C:\Program Files\Google\Chrome\Application\chrome.exe' node scripts/render.js --config "$R/live.json" --layout --out "$R/live"
grep -c 'data-block="now-stale"' "$R/live/guest/header-1280.html" "$R/live/guest/now-fixture.html"
grep -o '<title>[^<]*</title>' "$R/live/guest/about-640.html" "$R/live/guest/about-1280.html"
grep -c 'Fankeel' "$R/live/guest/header-640.html" "$R/live/guest/about-640.html"
grep -c 'lab-away-long\|重訓 Whisper small' "$R/live/guest/m-away-305.html" "$R/live/guest/m-away-412.html"
```

preflight 對 28888、28890、28891 都要印 `up:`；有 `down:` 就照它印的 `start:` 起，不繞過它印的 `allow:`。`index.json` 裡八格都要 `ok: true`；有格失敗就照它的 `error` 重拍一次。`now-stale` 那行兩個檔都是 `:0`，R12 的 stale 一列寫「28888 與 28890 都沒有 stale session 可拍」。`<title>` 兩行要是 `fankeel station`。`Fankeel`（分大小寫）計數：about-640 至少 1；header-640 的數字照實寫進 R12（預期 0，頂列不帶這個字）。最後一行兩張都要至少 1，表示 `lab-away-long` 那列有畫出來；是 0 就停下回報，fixture 沒帶長 away 列，station-ui-10 不關。

7. 派一個 `fankeel:fankeel-render-reviewer`，brief 照下面這段（`<R>` 換成 `F:/ymlab/fankeel/.fankeel/build/task-20261124T130719/scratch/l-render`）：

```text
ask: docs/90-agent/todo/station-ui-12.md 與 docs/90-agent/todo/station-ui-10.md 的完成條件——station 新 bundle 上每一列回 ship 或 finding；/m 在 305 與 412 寬沒有 overflow page。
mockup: none；這些是已出貨的頁，拍來看新 bundle 有沒有壞。
render: <R>/live.json，shots 在 <R>/live/（index.json、guest/*.png、*.html、*.layout.json）。
design: docs/90-agent/records/task-20261124T130719/design.md（這八格不在它的流程表裡，Walkthrough 寫 none）。
問，每列一行 ship 或 finding：
1. header-640、header-1280：現在／工作／檔案／回顧與工具鈕每個點擊區至少 44×44px（layout 的 firstScreen），沒有被截。
2. about-640、about-1280：h2「Fankeel」與六角 glyph 完整、沒有被截；分頁標題是 fankeel station。頂列（shell-header）本來就不帶 Fankeel 字樣，不算 finding。
3. files-search：#df-q 打進 render 之後列出了結果；開的是 fankeel 的 package.json。
4. header-1280、now-fixture：有 now-stale 的那張，stale 卡寫出停了多久。
5. m-away-305、m-away-412：「交棒後重訓 Whisper small 的 LoRA」那列的 .m-away-sum 換行而不是撐寬；layout 沒有 overflow page，每列不比 viewport 寬。
6. 八格的 overflow、clipped、overlap。
```

reviewer 的每個 finding 用 `todo.js new` 另開一條，記下印出的 id 與路徑（`docs/90-agent/todo/<id>.md`，Step 8 一起 commit）：

```bash
R=F:/ymlab/fankeel/.fankeel/build/task-20261124T130719/scratch/l-render
cd F:/ymlab/fankeel
node F:/ymlab/fankeel/scripts/todo.js new --label station-ui --title "<頁>｜<壞在哪>" --state ready --description "現在：<reviewer 看到的>。缺什麼：<哪個檔哪一處>。不補會怎樣：<使用者碰到什麼>。" --body "來源：task-20261124T130719 L 組 Task 2 重拍，$R/live/guest/<格>.png"
```

8. 關 station-ui-10 與 station-ui-12 並 commit 條目。R10、R12 照實填 reviewer 的回覆與新條目 id，角括號都換掉才跑；`<bundle>` 是 Task 1 的 commit，`<new-todo-files>` 是 Step 7 `todo.js new` 印出的路徑（沒有就刪掉這個字）。m-away 兩格任何一格回 finding，station-ui-10 不關，改在它的 finding 條目裡寫：

```bash
cd F:/ymlab/fankeel
R10='c6b409582 在 Mobile.css:61 的 .m-away-sum 規則自帶 overflow-wrap: anywhere 與 min-inline-size: 0，Mobile.test.tsx 的「the away line wraps at 305px instead of overflowing」守住。條目指名的 m-away-long 格已不在 render.json，改拍 28891 fixture 的 /m#/sessions（lab-away-long 那列）305 與 412 寬，在 <bundle> 的 bundle 上：<回覆>。'
node F:/ymlab/fankeel/scripts/todo.js done station-ui-10 --sha c6b409582 --record "$R10" --commits c6b409582,<bundle>
R12='28888 換上 <版本> 的 station 後在 <bundle> 的 bundle 上重拍（四頁外殼取代了 Projects、Sessions、Docs 頁）。44px 點擊區改看 shell-header 的 nav 與工具鈕：<回覆>。Docs 搜尋改拍檔案頁 #df-q：<回覆>。header Fankeel：頂列 shell-header 已不帶 Fankeel 字樣，字在偏好 › 關於的 h2 與分頁標題 fankeel station，改拍 #/prefs/about 640／1280 寬：<回覆>。stale 卡時長改看現在頁 now-stale：<回覆或沒有 stale session 可拍>。另開：<新條目 id 或 none>。'
node F:/ymlab/fankeel/scripts/todo.js done station-ui-12 --sha <bundle> --record "$R12" --commits <bundle>
git add docs/90-agent/todo/station-ui-10.md docs/90-agent/todo/station-ui-12.md <new-todo-files>
git diff --cached --name-only   # 只能印出 station-ui-10.md、station-ui-12.md 與 Step 7 另開的條目檔
git commit -m "docs: 關 station-ui-10 與 station-ui-12，新 bundle 重拍完" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

兩個 `done` 各要印出 `fankeel todo: closed docs/90-agent/todo/<id>.md`。

## Coverage

| promise | task |
|---|---|
| 手機 /m 離開列｜305 寬破版：`Mobile.css:61` 已經有 `overflow-wrap: anywhere`，`Mobile.test.tsx:469` 也有測試守住，所以只要關檔。 | Task 2（Step 1 守規則測試，Step 6 補 305／412 寬渲染，Step 8 關檔） |
| station 新 bundle｜沒重拍：plugin update 並重啟 28888 上的 station 之後，派 render reviewer 重拍那條 TODO 列出的每一列，每一列都要回 ship；有 finding 的就另外開一條 TODO。 | Task 2（新 bundle 由 Task 1 重建） |
