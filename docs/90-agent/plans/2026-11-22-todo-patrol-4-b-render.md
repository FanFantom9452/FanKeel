---
status: design-intent
task: task-20261121T160736
---

# TODO 全表盤點（第四輪）B：補拍三條截圖 Implementation Plan

**Goal:** 在 A 重建的 bundle 上拍 /m 305 與 412 寬的離開列、28888 上 station-ui-12 還存在的列、檔案頁深淺兩種主題的程式碼，每張都先證明拍的是哪一個 commit 的 bundle；過了才 `todo.js done`，沒過就 `todo.js new`。
**Architecture:** 三條的程式都已經在樹裡（`station-ui/src/components/Mobile.css:50`、`station-ui/src/components/FileViewer.tsx:64`、`12b2d2da7` 的重建），這組只拍、不改程式。每個 task 先把 origin 送的 `/station-v2/app.js`、`app.css`、`editor.js` 下載下來，用 `git hash-object --no-filters` 算 blob，再在 `git log -- assets/station-v2/<檔>` 裡找 blob 相同的 commit，印成 `bundle <檔>: <commit>`——這就是「拍的是哪個 bundle」的答案，寫進完成紀錄。拍照用 `render.js --config` 加只含這次要拍的格的暫存設定，判讀派 `fankeel:fankeel-render-reviewer`。
**Tech Stack:** Node >= 22.13（`package.json` engines）；`scripts/render.js` 走本機 Chrome（`--config`、`--layout`、`preflight`）；`scripts/todo.js` 的 `done --sha --record` 與 `new`。
**Spec:** [survey.md](../records/task-20261121T160736/survey.md)
**Planned at:** 0052474a8

這組在 index 的 build order 是「B after A」：A 改完 `station-ui/src/App.tsx`、`station-ui/src/lib/poll.js` 並用 `npm --prefix station-ui run build` 重建、commit 了 `assets/station-v2/` 之後才開始。28889 到 28891 是 `tests/fixtures/*.js` 起的 station，它們 `require('../../scripts/station.js')`，而 `scripts/station.js:79` 的 `PLUGIN` 是 checkout 本身，所以送的是 checkout 的 bundle（A 的那份）。28888 是 `hooks/inject.js:193` 用已安裝的 fankeel-dist 起的，送的是 dist 的 bundle；A 的 bundle 要等這次 land、plugin update 之後才到得了它。所以 Task 2、Task 3 不要求 28888 送 A 的 bundle：station-ui-12 要的是 `12b2d2da7` 之後的任何一份，station-ui-17 要的是含 `SYNTAX` 深淺兩套調色盤的那份；兩個 task 都把實際的 commit 寫進紀錄，並註明它是不是 HEAD 那份。

## Global Constraints

- 這組不改任何程式、CSS、`.fankeel/render.json` 或 `assets/station-v2/`：`assets/station-v2/` 只由 A 用 `npm --prefix station-ui run build` 產生（index `## 共用介面`），`CONTRIBUTING.md:26`「Never hand-edit a file `station.js serve` writes」同一個原則。拍照的設定寫在 scratch，不寫回 `.fankeel/render.json`。
- `docs/90-agent/todo/*.md` 一律透過 `scripts/todo.js` 改，不手改（index 第 41 行；`CONTRIBUTING.md:27`）。關檔：`node F:/ymlab/fankeel/scripts/todo.js done <id> --sha <sha> --record "<文字>"`，在 `F:/ymlab/fankeel` 下跑；`--sha` 必填（`lib/todo.js:582`），`--record` 會寫成條目的「完成紀錄」（`lib/todo.js:592`）。開新條：`todo.js new --label <w> --title <t> --description <d> --state <s> --body <text>`，`--description` 要依序各一次「現在：… 缺什麼：… 不補會怎樣：…」（`scripts/todo.js:25`），body 至少 200 字（`CONTRIBUTING.md:27`）。
- 只在拍照通過時關 station-ui-10、-12、-17；拍照沒過、或拍到的不是該拍的 bundle，就開新條，舊條不關。
- `FANKEEL_BROWSER` 要給 Chrome 的完整路徑 `C:\Program Files\Google\Chrome\Application\chrome.exe`；給 `Chrome` 這個字會退到 Edge，Edge 在這台機器 exit 0 卻不寫 PNG。`render.js` 接受並忽略 `--session`（`scripts/render.js:14`）。
- `render.js preflight` 只看不起（`scripts/render.js:17`-`:25`），每個 origin 印 `up:` 或 `down:`、它的 `start:` 與 `allow:` 規則找到沒有。起 server 是 build 中 hook 會擋的指令，見各 task 的 `**Blocked:**` 行。
- 不要 `find`／`grep` 進 `station-ui/.fankeel/`：hook guard-17 會擋。
- 共用 checkout：不 `git stash`、`git checkout`、`git reset`、`git clean`；commit 只 `git add` 這個 task 列在 Files 的路徑，加上同一個 task 裡 `todo.js new` 印出的新條目路徑（它印 `fankeel todo: docs/90-agent/todo/<新 id>.md`，`scripts/todo.js:127`；那個檔跟開它的 task 的 commit 一起進，各 task 的 Files 有一行註明）。commit 訊息結尾加 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。
- 暫存檔放 `F:/ymlab/fankeel/.fankeel/build/task-20261121T160736/scratch/b-render/`（先 `mkdir -p`），不放系統 temp。
- 這組沒有測試檔；三個 task 都只拍照與改 TODO 條目，整套 `suite.js --fast` 由 build session 照常跑。

## Risks

- 28891、28888 沒起（上一輪就卡在這，`.fankeel/build/task-20261121T100802/land.md:16`）— Task 1、Task 2、Task 3 — 每個 task 第一步跑 `render.js preflight --wait 30`；起 server 被擋就照 `**Blocked:**` 行留到 land，不關條目。
- 拍到的不是要拍的 bundle：28891 送的是工作樹的 `assets/station-v2/`，工作樹若有沒 commit 的重建，blob 對不到任何 commit — Task 1 — Step 2 印 `not in history` 就停，回報，不拍。
- 28888 的 dist bundle 早於 `12b2d2da7`，或不含 `SYNTAX` — Task 2、Task 3 — Step 2 的 `is-ancestor` 與 `grep -c` 檢查；不過就不拍、不關，紀錄寫「等 land 後 plugin update 再拍」並開新條。
- 淺色主題要先在 `#/prefs` 按 `button[data-action="theme"]`（`station-ui/src/components/Shell.tsx:112`）再切到檔案頁，`render.js` 的 act 沒有換網址的步驟（`lib/act.js:6` 只有 click、drag、type、wait、shot、expect、key）；檔案頁的樹若不列 `package.json` 的連結，light 格會 fail — Task 3 — Step 4 讀 `index.json` 的 `error`，fail 就打開那格的 HTML 找樹裡真正的連結 selector，改 scratch 設定重拍一次；仍 fail 就開新條。
- files 格不帶 `project` 時開的是最近更新的 session 的專案，不一定是 fankeel — Task 2 — Step 4 的 reviewer 要回標題列是不是 `fankeel 的檔案`；不是就把那格記成 finding 開新條。Task 3 的格都帶 `project=F%3A%5Cymlab%5Cfankeel`，不受影響。
- 0.248.0（`4dcc379f1` 是它的版號 commit，只動 19 個版號檔）換成四頁外殼後，Projects 與 Sessions 頁在 `26ae5b605` 刪掉（`Projects.tsx`、`Sessions.tsx` 與測試），station-ui-12 列的「44px 點擊區」「Sessions stale 卡時長」兩列已無頁可拍；`#/docs` 也改由 `station-ui/src/lib/route.ts:82`-`:86` 轉到檔案頁 `mode=doc` — Task 2 — Step 1 先證明這些（`PageKey` 只剩五頁、`registerPage` 只有 now／work／files／review、兩個元件檔不在、刪檔 commit、`#/docs` 的轉址），輸出存 `$B/gone.txt` 寫進 `--record`；任何一項不成立就不記「頁已移除」，改把那一列加進 Step 4 的拍照。「Docs 搜尋」改拍檔案頁的 `#df-q`（`station-ui/src/components/Files.tsx:311`），因為使用者從 `#/docs` 進來就是落在檔案頁；`station-ui/src/components/Docs.tsx:415` 的 `#dk-q` 只在 `#/docs/prose` 畫（`station-ui/src/App.tsx:205`-`:214`），那是寫作風格卡，不是文件搜尋的入口。

## Task 1: 在 A 的 bundle 上拍 /m 離開列 305 與 412 寬，關 station-ui-10

station-ui-10 的完成條件：渲染審查 /m 在 305 與 412 寬，m-away-long 都沒有 overflow page 的發現。`.m-away-sum` 已經在 `station-ui/src/components/Mobile.css:50` 帶 `overflow-wrap: anywhere`，這裡只拍。28891 的 fixture 送 checkout 的 bundle，所以這張要對到 HEAD 的 `assets/station-v2/app.css`（A 的重建）。

**Files:**
- Modify: `docs/90-agent/todo/station-ui-10.md` — 只經 `todo.js done`（通過時）寫入完成紀錄
- Read: `assets/station-v2/` — A 重建、commit 的 bundle（`app.css` 等）；比 28891 送的 blob
- Read: `tests/fixtures/mobile-station.js` — `:49`-`:55` 的 `lab-away-long` 離開列；`--port 28891 --empty-ask --no-local`
- Read: `.fankeel/render.json` — `:21` m-away 格的 url 與 ready；`:52` 28891 的 start
- Read: `scripts/render.js` — `--config`、`--layout`、`preflight`（檔頭 `:7`-`:29`）
- Read: `agents/fankeel-render-reviewer.md` — 派它時 brief 要給什麼
- Read: `station-ui/src/components/Mobile.css` — `:50` 的 `.m-away-sum`
- 註：拍照沒過時 Step 4 的 `todo.js new` 會建 `docs/90-agent/todo/<新 id>.md`（路徑看它印的 `fankeel todo: …` 那行），那個檔在 Step 4 跟著 commit

**Interfaces:**
- Consumes: A 的 `assets/station-v2/`（index `## 共用介面`）；A 的 gzip `/station/station-data.js`（m-away 頁讀它，curl 用 `--compressed`）
- Produces: none

**Dispatch:** in-session — 要起 28891 的 fixture 並派 `fankeel:fankeel-render-reviewer`，派出去的 implementer 兩件都不能做。
**Blocked:** station — land（握 build 的 session 先跑 Step 1；preflight 對 28891 印的 `allow:` 已找到就直接起，被擋或要問就把 Step 1 到 Step 5 寫進收工清單 `.fankeel/build/task-20261121T160736/queued.sh`，land 時起 server 再拍；station-ui-10 那時才關）

1. 看 28891 有沒有起；`down:` 就在背景起它，再等一次：

```bash
cd F:/ymlab/fankeel
B=F:/ymlab/fankeel/.fankeel/build/task-20261121T160736/scratch/b-render
mkdir -p "$B"
node scripts/render.js preflight --wait 5 | grep 28891
node tests/fixtures/mobile-station.js --port 28891 --empty-ask --no-local >"$B/28891.log" 2>&1 &
node scripts/render.js preflight --wait 30 | grep 28891   # 要印 up:
```

2. 證明 28891 送的是 HEAD 的 bundle。三行都要印 commit，而且 `app.css` 那行的 commit 要等於最後一行的 HEAD bundle commit；印 `not in history` 或兩者不同就停，回報，不拍：

```bash
cd F:/ymlab/fankeel
B=F:/ymlab/fankeel/.fankeel/build/task-20261121T160736/scratch/b-render
which_bundle() {
  curl -s --compressed "$1/station-v2/$2" -o "$B/$3-$2" || { echo "$2: not served"; return; }
  h=$(git hash-object --no-filters "$B/$3-$2")
  for c in $(git log --format=%h -- "assets/station-v2/$2"); do
    [ "$(git rev-parse "$c:assets/station-v2/$2" 2>/dev/null)" = "$h" ] && { echo "bundle $2: $c"; return; }
  done
  echo "bundle $2: not in history ($h)"
}
for f in app.js app.css editor.js; do which_bundle http://127.0.0.1:28891 "$f" 28891; done
echo "HEAD bundle: $(git log -1 --format=%h -- assets/station-v2/app.css)"
grep -o '\.m-away-sum{[^}]*}' "$B/28891-app.css"   # 要含 overflow-wrap:anywhere
```

3. 寫只含兩格的設定，拍 305 與 412 寬：

```bash
cd F:/ymlab/fankeel
B=F:/ymlab/fankeel/.fankeel/build/task-20261121T160736/scratch/b-render
cat > "$B/m-away.json" <<'JSON'
{
  "pages": [
    { "name": "m-away-305", "url": "http://127.0.0.1:28891/m#/", "src": ["assets/station-v2/**"], "viewport": "305,900", "ready": "[data-block=\"m-sessions\"] .m-away-sum" },
    { "name": "m-away-412", "url": "http://127.0.0.1:28891/m#/", "src": ["assets/station-v2/**"], "viewport": "412,900", "ready": "[data-block=\"m-sessions\"] .m-away-sum" }
  ],
  "roles": [{ "name": "guest" }]
}
JSON
FANKEEL_BROWSER='C:\Program Files\Google\Chrome\Application\chrome.exe' node scripts/render.js --config "$B/m-away.json" --layout --out "$B/m-away"
for w in 305 412; do node -e "const l=require(process.argv[1]);console.log(process.argv[2], JSON.stringify(l.overflow))" "$B/m-away/guest/m-away-$w.layout.json" "$w"; done
```

4. 派一個 `fankeel:fankeel-render-reviewer`。brief：沒有 mockup、沒有 design.md，判的是 station-ui-10 的完成條件；給它 `$B/m-away/index.json`、兩張 PNG、兩份 HTML、Step 3 印的兩行 overflow；問：m-away-long 列（`交棒後重訓 Whisper small 的 LoRA`）在 305 與 412 寬有沒有 overflow page、有沒有被截字。它回 `ship` 就往 Step 5。回 `fix` 或 overflow 不是空的，就開新條、不關 station-ui-10：

```bash
cd F:/ymlab/fankeel
B=F:/ymlab/fankeel/.fankeel/build/task-20261121T160736/scratch/b-render
node scripts/todo.js new --label station-ui --state ready --title "手機 /m 離開列｜305 寬仍溢出" \
  --description "現在：A 重建的 bundle（<Step 2 的 app.css commit>）上，/m 在 305 寬時 m-away-long 列 <layout.json 的 overflow>。 缺什麼：Mobile.css:50 的 .m-away-sum 已有 overflow-wrap: anywhere，溢出的是 <reviewer 指出的 data-block 或選擇器>。 不補會怎樣：窄手機畫面橫向溢出，渲染審查一直報 overflow page。" \
  --body "來源：build, task-20261121T160736, plan 2026-11-22-todo-patrol-4-b-render Task 1，截圖在 .fankeel/build/task-20261121T160736/scratch/b-render/m-away/。要做成：改 station-ui/src/components/Mobile.css 的 <選擇器>，讓 m-away-long 列在 305 寬不超出頁面。完成條件：渲染審查 /m 在 305 與 412 寬，m-away-long 都沒有 overflow page 的發現；station-ui-10 跟著一起關。" \
  | tee "$B/new-10.txt"
NEW=$(sed -n 's/^fankeel todo: //p' "$B/new-10.txt")   # todo.js new 印的新條目路徑
git add "$NEW"
git commit -m "docs: station-ui-10 實拍沒過，開新條" -m "$NEW；station-ui-10 不關。" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

5. 通過時關 station-ui-10，`--sha` 用 Step 2 的 `app.css` commit（拍的那份 bundle），再 commit 條目檔：

```bash
cd F:/ymlab/fankeel
SHA=<Step 2 的 app.css commit>
node scripts/todo.js done station-ui-10 --sha "$SHA" --record "28891 /m 在 305 與 412 寬拍 m-away（bundle $SHA，app.js、app.css、editor.js 的 blob 都對到 git log），layout.json 的 overflow 為 <305 的值>／<412 的值>；fankeel-render-reviewer 回 ship。.m-away-sum 在 Mobile.css:50 帶 overflow-wrap: anywhere，這次沒改 CSS。"
git add docs/90-agent/todo/station-ui-10.md
git commit -m "docs: station-ui-10 在 305、412 寬實拍通過，關檔" -m "bundle $SHA；截圖在 .fankeel/build/task-20261121T160736/scratch/b-render/m-away/。" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Task 2: 重拍 28888 上 station-ui-12 還存在的列，關 station-ui-12

station-ui-12 的完成條件：render reviewer 對每一列在新 bundle 上回 ship（或 finding 已另立 TODO），結果記在本條。「新 bundle」指 0.248.0 換外殼、`12b2d2da7` 重建之後的任何一份；28888 送的若是 dist 的，只要它的 commit 在 `12b2d2da7` 之後就算數，紀錄裡寫出那個 commit 與它是不是 HEAD 的那份。

**Files:**
- Modify: `docs/90-agent/todo/station-ui-12.md` — 只經 `todo.js done`（通過，或 finding 都已另立條目時）寫入完成紀錄
- Read: `assets/station-v2/` — HEAD 的 bundle（`app.js`），比 28888 送的
- Read: `.fankeel/render.json` — `:3` files 格的 url 與 ready；`:49` 28888 的 start
- Read: `scripts/station.js` — Step 2 的 `serve --detach`
- Read: `station-ui/src/lib/route.ts` — `:7` 的 `PageKey`、`:21` 的 `PAGE_KEYS`、`:82`-`:86` 的 `#/docs` 轉址
- Read: `station-ui/src/App.tsx` — `:204` 的 `pageOf`、`:205`-`:214` 只在 `#/docs/prose` 畫 `Docs`
- Read: `station-ui/src/components/Docs.tsx` — `:415` 的 `#dk-q`（只在 prose 路由出現）
- Read: `station-ui/src/components/Files.tsx` — `:311` 的搜尋框 `#df-q`
- Read: `station-ui/src/components/Shell.tsx` — header 與 `:141` 的 `top-tabs`
- Read: `scripts/render.js` — `--config`、`--layout`、`preflight`
- Read: `lib/act.js` — `type` 步驟要 `text`，`expect` 有 `within`
- Read: `agents/fankeel-render-reviewer.md` — brief 要給什麼
- 註：Step 3 不過或 Step 5 有 finding 時，`todo.js new` 會建 `docs/90-agent/todo/<新 id>.md`（路徑看它印的 `fankeel todo: …` 那行，收在 `$B/new-12.txt`），那些檔在 Step 6 跟著 commit

**Interfaces:**
- Consumes: A 的 `assets/station-v2/`（index `## 共用介面`，只用來比 HEAD 的 blob）
- Produces: none

**Dispatch:** in-session — 可能要起 28888 的 station 並派 `fankeel:fankeel-render-reviewer`，派出去的 implementer 兩件都不能做。
**Blocked:** station — land（28888 平常由 `hooks/inject.js:193` 起著；Step 2 的 preflight 印 `down:` 且起它被擋，就把 Step 2 到 Step 6 寫進收工清單 `.fankeel/build/task-20261121T160736/queued.sh`，land 的 plugin update 之後再拍，那時 28888 送的就是 A 的 bundle；Step 1 不用 server，先跑）

1. 證明 Projects、Sessions 兩頁在 HEAD 已不存在、`#/docs` 轉到檔案頁，輸出存成 `$B/gone.txt` 給 Step 6 的紀錄。要看到：`PageKey` 只有 `now | work | files | review | prefs`；`registerPage(` 只有 review、files、now、work；`ls` 對兩個檔都印 `No such file`；import 那段印 `no import`；`4dcc379f1` 是 0.248.0 的版號 commit；刪檔那段印 `26ae5b605`；`#/docs` 那段呼叫 `files(...)` 並設 `mode=doc`。任一項不成立就不記「頁已移除」，把那頁照 Step 4 的格式加一格拍：

```bash
cd F:/ymlab/fankeel
B=F:/ymlab/fankeel/.fankeel/build/task-20261121T160736/scratch/b-render
mkdir -p "$B"
{
  echo "== HEAD $(git rev-parse --short HEAD)"
  echo "== route table"; grep -n "export type PageKey\|export const PAGE_KEYS" station-ui/src/lib/route.ts
  echo "== registerPage"; grep -n "registerPage(" station-ui/src/App.tsx station-ui/src/components/*.tsx | grep -v "\.test\.tsx" | grep -v "import "
  echo "== components"; ls station-ui/src/components/Projects.tsx station-ui/src/components/Sessions.tsx 2>&1
  echo "== imports"; grep -rn "components/Projects'\|components/Sessions'" station-ui/src --include=*.tsx --include=*.ts || echo "no import"
  echo "== 4dcc379f1"; git show --stat --format='%h %s' 4dcc379f1 | sed -n '1p;$p'
  echo "== deleted in"; git log --diff-filter=D --format='%h %s' -- station-ui/src/components/Projects.tsx station-ui/src/components/Sessions.tsx
  echo "== #/docs"; sed -n '82,86p' station-ui/src/lib/route.ts
  echo "== Docs drawn only for prose"; sed -n '205,214p' station-ui/src/App.tsx | grep -n "prose\|<Docs"
} | tee "$B/gone.txt"
```

2. 看 28888 有沒有起；`down:` 才起：

```bash
cd F:/ymlab/fankeel
node scripts/render.js preflight --wait 5 | grep 28888
node scripts/station.js serve --detach
node scripts/render.js preflight --wait 30 | grep 28888   # 要印 up:
```

3. 說出 28888 送的是哪個 bundle。`app.js` 那行要印 commit，且 `is-ancestor` 要印 `new`；印 `not in history` 或 `old` 就不拍、不關，紀錄寫「等 land 後 plugin update 再拍」，照 Step 5 開新條、照 Step 6 的「不關」那段 commit：

```bash
cd F:/ymlab/fankeel
B=F:/ymlab/fankeel/.fankeel/build/task-20261121T160736/scratch/b-render
mkdir -p "$B"
which_bundle() {
  curl -s --compressed "$1/station-v2/$2" -o "$B/$3-$2" || { echo "$2: not served"; return; }
  h=$(git hash-object --no-filters "$B/$3-$2")
  for c in $(git log --format=%h -- "assets/station-v2/$2"); do
    [ "$(git rev-parse "$c:assets/station-v2/$2" 2>/dev/null)" = "$h" ] && { echo "bundle $2: $c"; return; }
  done
  echo "bundle $2: not in history ($h)"
}
for f in app.js app.css editor.js; do which_bundle http://127.0.0.1:28888 "$f" 28888; done
C=<上面 app.js 那行的 commit>
git merge-base --is-ancestor 12b2d2da7 "$C" && echo new || echo old
echo "HEAD bundle: $(git log -1 --format=%h -- assets/station-v2/app.js)"
```

4. 拍還存在的三列（header 640 與 1280、檔案頁搜尋、files 格）：

```bash
cd F:/ymlab/fankeel
B=F:/ymlab/fankeel/.fankeel/build/task-20261121T160736/scratch/b-render
cat > "$B/live.json" <<'JSON'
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
FANKEEL_BROWSER='C:\Program Files\Google\Chrome\Application\chrome.exe' node scripts/render.js --config "$B/live.json" --layout --out "$B/live"
```

5. 派一個 `fankeel:fankeel-render-reviewer`。brief：沒有 mockup、沒有 design.md，判的是 station-ui-12 的完成條件；給它 `$B/live/index.json` 與四格的 PNG、HTML、Step 3 印的 bundle commit；問：header 在 640 與 1280 寬是不是寫 `Fankeel`、沒有被截；檔案頁搜尋框打進 `render` 之後有沒有列出結果；files 格的標題列是不是 `fankeel 的檔案`、開的是不是 `package.json`。每個 finding 開一條新條（下面是格式，一個 finding 跑一次，印的路徑都收進 `$B/new-12.txt`），全部開完才往 Step 6：

```bash
cd F:/ymlab/fankeel
B=F:/ymlab/fankeel/.fankeel/build/task-20261121T160736/scratch/b-render
node scripts/todo.js new --label station-ui --state ready --title "<頁>｜<reviewer 的一句話>" \
  --description "現在：28888（bundle <Step 3 的 commit>）上 <格名> <reviewer 看到的>。 缺什麼：<哪個元件、哪個 data-block>。 不補會怎樣：<使用者在那頁會碰到的>。" \
  --body "來源：build, task-20261121T160736, plan 2026-11-22-todo-patrol-4-b-render Task 2，截圖在 .fankeel/build/task-20261121T160736/scratch/b-render/live/<格名>.png。要做成：<reviewer 的修法方向，指到 station-ui/src/components/ 的檔>。完成條件：render reviewer 對 <格名> 在新 bundle 上回 ship。" \
  | tee -a "$B/new-12.txt"
```

6. 每列都 ship，或 finding 都已在 Step 5 開成新條，就關 station-ui-12，`--sha` 用 Step 3 的 commit；紀錄裡「頁已移除」與「Docs 搜尋改拍 #df-q」的理由取自 Step 1 的 `$B/gone.txt`。新條目路徑從 `$B/new-12.txt` 取出，跟條目檔一起 commit：

```bash
cd F:/ymlab/fankeel
B=F:/ymlab/fankeel/.fankeel/build/task-20261121T160736/scratch/b-render
SHA=<Step 3 app.js 那行的 commit>
NEW=$(sed -n 's/^fankeel todo: //p' "$B/new-12.txt" 2>/dev/null)   # todo.js new 印的新條目路徑，沒有就空
node scripts/todo.js done station-ui-12 --sha "$SHA" --record "28888 送的 bundle 是 $SHA（<是／不是> HEAD 的 <HEAD bundle commit>；在 12b2d2da7 之後）。Projects 與 Sessions 的 44px 點擊區、Sessions stale 卡時長：不再拍，兩頁在 HEAD <Step 1 印的 HEAD> 已不存在——route.ts 的 PageKey 只剩 now／work／files／review／prefs，registerPage 只有 now、work、files、review，Projects.tsx 與 Sessions.tsx 不在、沒有任何 import，兩檔在 26ae5b605 刪除（0.248.0 四頁外殼，版號 commit 4dcc379f1）；證據在 .fankeel/build/task-20261121T160736/scratch/b-render/gone.txt。Docs 搜尋改拍檔案頁搜尋框 #df-q：route.ts:82-86 把 #/docs 轉到檔案頁 mode=doc，使用者從 Docs 入口打字的就是 #df-q；Docs.tsx 的 #dk-q 只在 #/docs/prose 寫作風格卡畫（App.tsx:205-214），不是文件搜尋入口。#df-q：<reviewer 回覆>。header Fankeel 在 640／1280 寬：<reviewer 回覆>。files 格開的專案：<標題列>。另立條目：<新條 id，沒有寫 none>。"
git add docs/90-agent/todo/station-ui-12.md $NEW
git commit -m "docs: station-ui-12 在 28888 重拍通過，關檔" -m "bundle $SHA；截圖在 .fankeel/build/task-20261121T160736/scratch/b-render/live/。另立：${NEW:-none}" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

不關（Step 3 印 `old` 或 `not in history`）時只 commit 新條：

```bash
cd F:/ymlab/fankeel
B=F:/ymlab/fankeel/.fankeel/build/task-20261121T160736/scratch/b-render
NEW=$(sed -n 's/^fankeel todo: //p' "$B/new-12.txt")   # todo.js new 印的新條目路徑
git add $NEW
git commit -m "docs: station-ui-12 的 28888 bundle 太舊，開新條等 plugin update" -m "$NEW；station-ui-12 不關。" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Task 3: 拍檔案頁深淺兩種主題的程式碼，關 station-ui-17

station-ui-17 的完成條件：render 截圖在深色與淺色主題下程式碼都讀得清楚。`station-ui/src/components/FileViewer.tsx:64` 已有 `SYNTAX.light`／`SYNTAX.dark`，`:83` 的 `syntaxFor` 照 `html.dark` 換。頁面預設深色（`station-ui/src/App.tsx:83` 讀 `localStorage` 的 `fk-v2-theme`，沒有就是 dark），淺色要先在 `#/prefs` 按主題鈕。格都帶 `project=F%3A%5Cymlab%5Cfankeel`：暫存設定不進 repo，不受 render-10 的「不寫死路徑」約束。

**Files:**
- Modify: `docs/90-agent/todo/station-ui-17.md` — 只經 `todo.js done`（通過時）寫入完成紀錄
- Read: `station-ui/src/components/FileViewer.tsx` — `:64`-`:83` 兩套調色盤與 `syntaxFor`
- Read: `station-ui/src/components/FileViewer.test.tsx` — 新條 body 引的 4.5:1 對比量測
- Read: `scripts/station.js` — Step 1 的 `serve --detach`；Step 3 用 `git log` 取它最近的 commit 當 diff
- Read: `station-ui/src/components/Shell.tsx` — `:112` 的 `button[data-action="theme"]`、`:141` 的 `top-tabs`
- Read: `assets/station-v2/` — HEAD 的 bundle（`editor.js`），比 28888 送的
- Read: `scripts/render.js` — `--config`、`--layout`
- Read: `lib/act.js` — `click`、`expect`、`wait` 的形狀
- Read: `agents/fankeel-render-reviewer.md` — brief 要給什麼
- 註：Step 2 不過或 Step 4 有 finding 時，`todo.js new` 會建 `docs/90-agent/todo/<新 id>.md`（路徑看它印的 `fankeel todo: …` 那行，收在 `$B/new-17.txt`），那些檔在 Step 4 跟著 commit

**Interfaces:**
- Consumes: A 的 `assets/station-v2/`（index `## 共用介面`，只用來比 HEAD 的 blob）
- Produces: none

**Dispatch:** in-session — 可能要起 28888 的 station 並派 `fankeel:fankeel-render-reviewer`，派出去的 implementer 兩件都不能做。
**Blocked:** station — land（同 Task 2：28888 起不來就把 Step 1 到 Step 5 寫進收工清單 `.fankeel/build/task-20261121T160736/queued.sh`，land 的 plugin update 之後再拍）

1. 看 28888 有沒有起；`down:` 才起：

```bash
cd F:/ymlab/fankeel
node scripts/render.js preflight --wait 5 | grep 28888
node scripts/station.js serve --detach
node scripts/render.js preflight --wait 30 | grep 28888   # 要印 up:
```

2. 說出 28888 送的是哪個 bundle，並確認它有深色調色盤。`editor.js` 那行要印 commit，最後一行的數字要大於 0；印 `not in history` 或 `0` 就不拍、不關，照 Step 4 的格式開新條寫「28888 的 bundle 沒有 SYNTAX，等 land 後 plugin update 再拍」：

```bash
cd F:/ymlab/fankeel
B=F:/ymlab/fankeel/.fankeel/build/task-20261121T160736/scratch/b-render
mkdir -p "$B"
which_bundle() {
  curl -s --compressed "$1/station-v2/$2" -o "$B/$3-$2" || { echo "$2: not served"; return; }
  h=$(git hash-object --no-filters "$B/$3-$2")
  for c in $(git log --format=%h -- "assets/station-v2/$2"); do
    [ "$(git rev-parse "$c:assets/station-v2/$2" 2>/dev/null)" = "$h" ] && { echo "bundle $2: $c"; return; }
  done
  echo "bundle $2: not in history ($h)"
}
for f in app.js editor.js; do which_bundle http://127.0.0.1:28888 "$f" 28888; done
echo "HEAD bundle: $(git log -1 --format=%h -- assets/station-v2/editor.js)"
cat "$B/28888-app.js" "$B/28888-editor.js" | grep -c '0.76 0.13 310'
```

3. 拍深色內容、深色 diff、淺色內容，各 1280 與 412 寬。diff 用最近一次改 `scripts/station.js` 的 commit（A 的 gzip），有加有刪：

```bash
cd F:/ymlab/fankeel
B=F:/ymlab/fankeel/.fankeel/build/task-20261121T160736/scratch/b-render
D=$(git log -1 --format=%h -- scripts/station.js)
P='project=F%3A%5Cymlab%5Cfankeel'
cat > "$B/theme.json" <<JSON
{
  "pages": [
    { "name": "dark-content-1280", "url": "http://127.0.0.1:28888/#/files?$P&path=scripts%2Fstation.js&mode=content", "src": ["assets/station-v2/**"], "viewport": "1280,900", "ready": "html.dark .cm-content .cm-line" },
    { "name": "dark-content-412", "url": "http://127.0.0.1:28888/#/files?$P&path=scripts%2Fstation.js&mode=content", "src": ["assets/station-v2/**"], "viewport": "412,900", "ready": "html.dark .cm-content .cm-line" },
    { "name": "dark-diff-1280", "url": "http://127.0.0.1:28888/#/files?$P&path=scripts%2Fstation.js&mode=diff&scope=commit%3A$D", "src": ["assets/station-v2/**"], "viewport": "1280,900", "ready": "html.dark .cm-content .cm-line" },
    { "name": "dark-diff-412", "url": "http://127.0.0.1:28888/#/files?$P&path=scripts%2Fstation.js&mode=diff&scope=commit%3A$D", "src": ["assets/station-v2/**"], "viewport": "412,900", "ready": "html.dark .cm-content .cm-line" },
    { "name": "light-content-1280", "url": "http://127.0.0.1:28888/#/prefs", "src": ["assets/station-v2/**"], "viewport": "1280,900", "ready": "button[data-action=\"theme\"]", "act": [{ "click": "button[data-action=\"theme\"]" }, { "expect": "html:not(.dark)" }, { "click": "[data-block=\"top-tabs\"] a[href^=\"#/files\"]" }, { "wait": 800 }, { "click": "a[href*=\"path=package.json\"]" }, { "expect": "html:not(.dark) .cm-content .cm-line", "within": 4000 }, { "wait": 300 }] },
    { "name": "light-content-412", "url": "http://127.0.0.1:28888/#/prefs", "src": ["assets/station-v2/**"], "viewport": "412,900", "ready": "button[data-action=\"theme\"]", "act": [{ "click": "button[data-action=\"theme\"]" }, { "expect": "html:not(.dark)" }, { "click": "[data-block=\"top-tabs\"] a[href^=\"#/files\"]" }, { "wait": 800 }, { "click": "a[href*=\"path=package.json\"]" }, { "expect": "html:not(.dark) .cm-content .cm-line", "within": 4000 }, { "wait": 300 }] }
  ],
  "roles": [{ "name": "guest" }]
}
JSON
FANKEEL_BROWSER='C:\Program Files\Google\Chrome\Application\chrome.exe' node scripts/render.js --config "$B/theme.json" --layout --out "$B/theme"
node -e "for (const r of require(process.argv[1]).cells) if (!r.ok) console.log('failed', r.page, r.error)" "$B/theme/index.json"
```

印出 `failed light-…` 時：打開 `$B/theme/guest/light-content-1280.html`，找檔案頁樹裡 `package.json` 那一項真正的 selector，換掉 `theme.json` 兩格的 `a[href*="path=package.json"]`，只重拍一次；仍 failed 就把 light 記成 finding 走 Step 4。

4. 派一個 `fankeel:fankeel-render-reviewer`。brief：沒有 mockup、沒有 design.md，判的是 station-ui-17 的完成條件；給它 `$B/theme/index.json` 與六格的 PNG、HTML、Step 2 的 bundle commit；問：深色底上關鍵字、字串、數字、註解與行號讀不讀得清楚；diff 的加減行底色上的字讀不讀得清楚、`+`／`−` 記號欄在不在；淺色底上同樣幾種字讀不讀得清楚。每個 finding 開一條新條，全部開完才往 Step 5：

```bash
cd F:/ymlab/fankeel
B=F:/ymlab/fankeel/.fankeel/build/task-20261121T160736/scratch/b-render
node scripts/todo.js new --label station-ui --state ready --title "檔案頁語法色｜<reviewer 的一句話>" \
  --description "現在：28888（bundle <Step 2 的 commit>）上 <格名> 的 <哪種字> 在 <深色／淺色> 底上 <reviewer 看到的>。 缺什麼：FileViewer.tsx:64 SYNTAX.<light|dark> 的 <欄位> 不夠亮或不夠深。 不補會怎樣：<深色／淺色> 主題下看程式碼讀不清。" \
  --body "來源：build, task-20261121T160736, plan 2026-11-22-todo-patrol-4-b-render Task 3，截圖在 .fankeel/build/task-20261121T160736/scratch/b-render/theme/<格名>.png。要做成：調 station-ui/src/components/FileViewer.tsx 的 SYNTAX.<light|dark>.<欄位>，FileViewer.test.tsx 的 4.5:1 量測跟著過。完成條件：render 截圖在深色與淺色主題下程式碼都讀得清楚。" \
  | tee -a "$B/new-17.txt"
```

開完新條（station-ui-17 這時不關）就 commit 它們：

```bash
cd F:/ymlab/fankeel
B=F:/ymlab/fankeel/.fankeel/build/task-20261121T160736/scratch/b-render
NEW=$(sed -n 's/^fankeel todo: //p' "$B/new-17.txt")   # todo.js new 印的新條目路徑
git add $NEW
git commit -m "docs: station-ui-17 實拍有 finding，開新條" -m "$NEW；station-ui-17 不關。" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

5. reviewer 回 `ship`、Step 4 沒有開任何新條，才關 station-ui-17（有 finding 時不關，它留給新條一起關）：

```bash
cd F:/ymlab/fankeel
SHA=<Step 2 editor.js 那行的 commit>
node scripts/todo.js done station-ui-17 --sha "$SHA" --record "28888 送的 bundle 是 $SHA（<是／不是> HEAD 的 <HEAD bundle commit>，含 SYNTAX 深色調色盤）。拍 scripts/station.js 的內容與 commit <D> 的 diff：深色 1280／412、淺色 1280／412；fankeel-render-reviewer 回 ship：<reviewer 的一句話>。截圖在 .fankeel/build/task-20261121T160736/scratch/b-render/theme/。"
git add docs/90-agent/todo/station-ui-17.md
git commit -m "docs: station-ui-17 深淺主題實拍通過，關檔" -m "bundle $SHA。" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

## Coverage

| promise | task |
|---|---|
| station-ui-10 手機 /m 離開列｜305 寬破版 — `station-ui/src/components/Mobile.css:50` 的 .m-away-sum 已經會斷行，只差 305 與 412 寬的 render 審查 — do now | Task 1 |
| station-ui-12 station 新 bundle｜沒重拍 — bundle 在 12b2d2da7 重建過，但 28888 的重拍沒做，因為上一輪 28888 到 28891 沒起（`.fankeel/build/task-20261121T100802/land.md:16`） — do now | Task 2 |
| station-ui-17 檔案頁語法色｜深色看不清 — `station-ui/src/components/FileViewer.tsx:64` 已有深淺兩套調色盤，不用再選配色；剩深淺主題各拍一次再關檔 — do now | Task 3 |
