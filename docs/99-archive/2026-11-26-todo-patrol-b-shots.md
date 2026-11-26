---
status: current
task: task-20261126T085711
date: 2026-11-26
---

# TODO 全表盤點 11-26 B：補拍三條畫面再關檔 Implementation Plan

**Goal:** 用 render reviewer 拍 pane-33（Pane TODO 的各狀態，含空狀態）、station-117（大字下的 `shell-header`）、station-ui-10（/m 在 305 與 412 寬的離開列），三條都拍到 `ship`，結果寫進 `docs/90-agent/reports/2026-11-26-patrol-shots.md`，由 land 的 `record.js write` 關檔。
**Architecture:** Task 1 不等任何組：跑 `tests/pane-todo-press.test.js` 重寫 `.fankeel/build/pane-todo/` 的兩張頁，用 scratch 的設定檔拍 `pane-todo`（含 `empty` 狀態與按第一條再 Esc 的 act）和 `pane-todo-412`，派 `fankeel:fankeel-render-reviewer` 判，寫報告的 pane-33 一節。Task 2 等 E 重建 `assets/station-v2/` 並 commit 之後，起 28890、28891 兩個 fixture（跑的是 checkout 的 `scripts/station.js`，送的就是 E 的 bundle），拍 `f-gate-survey` 加 `--stress`（station-117 的完成條件）和 `/m#/sessions` 305、412 寬兩格，派 reviewer 判，寫報告其餘兩節。源碼不動，除非一格沒過：Shell 那格的一行修正在 `Shell.tsx`；/m 那格（`Mobile.css` 是 E 的）與 pane 那格（`hooks/pane-*.ts` 不在本組）只寫進報告的 `found:`，由 land 立 TODO。
**Tech Stack:** Node >= 22.13（`package.json:8` engines）；`scripts/render.js` 走本機 Chrome（DevTools，`--config`、`--layout`、`--a11y`、`--stress`）；station-ui 是 React 19 + Tailwind 4，`vitest` 跑 `Shell.test.tsx`。
**Spec:** [2026-11-26-todo-patrol-design.md](2026-11-26-todo-patrol-design.md)
**Planned at:** eb7009bb5

index 的 build order 是「B and G after E」：Task 2 在 E 的 bundle commit 之後才做；Task 1 拍的是靜態檔，不讀 bundle，可以先做。

條目寫的格名與現在的 `.fankeel/render.json` 對照：station-ui-10 指名的 `m-away-long` 已不在 render.json（只有 `m-away`，412 寬，`:26`），長摘要那列是 `tests/fixtures/mobile-station.js:63` 的 `lab-away-long`，畫在 28891 的 `/m#/sessions`；station-117 指名 `f-gate-survey`（`render.json:40`，28890）。`Shell.tsx:131` 的 `min-h-14 flex-wrap` 是 701cdea87 加的，同一個 commit 重建過 `assets/station-v2/app.js`，所以 E 的 bundle 帶著它。

## Global Constraints

- `assets/station-v2/` 只由 E 重建（index `## 共用介面` 的 `assets/station-v2/` 列：「E rebuilds the bundle once with its /m changes; B shoots the station from that bundle and changes nothing under it」）；本組不跑 `npm --prefix station-ui run build`。
- `station-ui/src/components/Mobile.css` 是 E 的；本組只讀。`.m-away-sum`（`Mobile.css:63`）帶 `overflow-wrap: anywhere` 與 `min-inline-size: 0`，共用介面寫明 E 不改它。
- `.fankeel/render.json` 不改：拍用 scratch 裡自己的設定檔。`tests/pane-todo-press.test.js:245`-`:264` 斷言 render.json 的 `pane-todo`、`pane-todo-412` 兩頁與 `states`／`act` 的形狀，改了會紅。
- `FANKEEL_BROWSER` 給 Chrome 的完整路徑 `C:\Program Files\Google\Chrome\Application\chrome.exe`；給 `Chrome` 這個字會退到 Edge，Edge 在這台機器 exit 0 卻不寫 PNG。`render.js` 自己在 `--max`（預設 540 秒）停並收掉它開的瀏覽器：不包 `timeout`，前景跑。
- 不 `find`／`grep -r` 整棵樹或進 `station-ui/.fankeel/`、`.claude/worktrees`：hook 會擋（C 組這輪還會擋沒時限的全樹搜尋）。只對指名的檔 grep。
- 共用 checkout：不 `git stash`、`git checkout`、`git reset`、`git clean`；commit 前跑 `git diff --cached --name-only`，只能出現本 task Files 列的路徑，多了別人的檔就停下回報。`tests/notify-gone-settings.test.js`、`hooks/pane-band.ts` 是鄰居 session 的未追蹤檔，不碰。
- commit 訊息符合 `.fankeel/profile.json:22` 的 `commit.format`：`^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`，結尾加 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。
- TODO 條目不在本組改：index 寫「Each group closes its TODO entries through `record.js write` at land, not by editing the entry files」。本組把每條的 reviewer 回覆與 commit 寫進報告，land 照報告關 pane-33、station-117、station-ui-10；一格沒過就寫進報告的 `found:`，land 照它立新條目。
- 暫存檔放 `F:/ymlab/fankeel/.fankeel/build/task-20261126T085711/scratch/`（先 `mkdir -p`），不放系統 temp。shell 狀態不跨呼叫：每個用 `$R` 的 code block 開頭自己重設。
- 版本號與 plugin update 是 land 的 release；本組不 bump。

## Risks

- `.fankeel/build/pane-todo/index.html` 是 `tests/pane-todo-press.test.js:214` 那一案寫出來的，舊檔可能早於 A2 的最後改動 — Task 1 — Step 1 先跑那支測試重寫兩張頁，測試紅就停下回報，不拍舊檔。
- scratch 設定檔裡的相對 url 會對 scratch 目錄解（`tests/pane-todo-press.test.js:221` 的註解：「a url that is not http(s) is a path against the render.json directory」）— Task 1 — Step 2 寫絕對路徑 `F:/ymlab/fankeel/.fankeel/build/pane-todo/…`，Step 3 檢查 `index.json` 三格（`pane-todo`、`pane-todo__empty`、`pane-todo-412`）都 `ok: true`。
- E 還沒 commit 它的 bundle，Task 2 拍到的是舊的 app.js — Task 2 — Step 1 比 `assets/station-v2/app.js` 最後一個 commit 與 `eb7009bb5`：沒有晚於它的 commit、或 `git status --porcelain assets/station-v2 station-ui/src` 有輸出，就停下等 E。
- E 改 `Mobile.css` 時動到 `.m-away-sum` — Task 2 — Step 1 grep `Mobile.css` 的那一行，要同時有 `overflow-wrap: anywhere` 與 `min-inline-size: 0`；沒有就停下回報 E 違反共用介面。
- 28891 fixture 沒帶 `lab-away-long` 那列，305 寬拍到的是短摘要，拍了也證明不了什麼 — Task 2 — Step 4 grep 兩張 HTML 的「交棒後重訓 Whisper small 的 LoRA」，是 0 就停下回報，station-ui-10 不寫關。
- station-117 的 stress 仍報 `overflow shell-header x`，而修正之後要重建 bundle 才拍得到，bundle 是 E 的 — Task 2 — Step 6 照下面的一行改 `Shell.tsx`、跑 `Shell.test.tsx`、commit，然後停下：「重建並重拍 f-gate-survey」寫進報告 `found:`，由握 build 的 session 決定誰重建（見 notes 檔）。
- 這個 design 的 `## Situation` 沒有 `Q1.` 那種問題行，reviewer 會在第一行說 — Task 1、Task 2 — brief 直接寫明這幾格不在流程表、沒有 Q 行，不算缺口。

## Task 1: 拍 Pane TODO 各狀態（pane-33），寫報告

pane-33 的完成條件：「render.js --config 對 pane-todo 截出這四格與一個按下第一條再按 Esc 的步驟，render reviewer 回 ship」。四格是 extreme、412、空狀態、tasks 底下的 notes；頁上的 frame 是 `pane-todo-extreme`、`pane-todo-empty`、`pane-todo-notes`（`tests/pane-todo-press.test.js:206`-`:209`），412 是 `pane-todo-412` 那頁，空狀態另有 `empty.html`。

**Files:**
- Modify: `docs/90-agent/reports/2026-11-26-patrol-shots.md` — 新檔；pane-33 一節與整份的開頭、`found:` 區塊
- Read: `tests/pane-todo-press.test.js` — `:194`-`:212` 頁上有哪些 frame，`:214` 那案寫出 `.fankeel/build/pane-todo/index.html` 與 `empty.html`
- Read: `.fankeel/render.json` — `:30`-`:31` 的 `pane-todo`、`pane-todo-412`：url、ready、states、act
- Read: `scripts/render.js` — 檔頭 `:7`-`:69`：`--config`、`--layout`、index.json 的形狀（`:371`：`{ config, size, cells }`）
- Read: `lib/probes/stress.js` — `:55`-`:63`：stress 的 `findings` 是 `<kind> <block>`
- Read: `agents/fankeel-render-reviewer.md` — brief 要給 ask、mockup、render 設定、design.md（`:25`-`:44`）
- Read: `docs/90-agent/todo/pane-33.md` — 完成條件
- Read: `docs/90-agent/plans/2026-11-26-todo-patrol-design.md` — reviewer 讀的 `## Situation` 與 `## Use`

**Interfaces:**
- Consumes: none
- Produces: `docs/90-agent/reports/2026-11-26-patrol-shots.md`，有 `## pane-33`、`## station-117`、`## station-ui-10` 三節與最後的 `found:` 區塊；Task 2 填後兩節、往 `found:` 加行

**Flows:** none
**Dispatch:** in-session — 這個 task 要派 `fankeel:fankeel-render-reviewer`，派出去的 implementer 不能再派 agent。

1. 重寫 pane-todo 的兩張頁，確認 frame 都在：

```bash
cd F:/ymlab/fankeel
node --test tests/pane-todo-press.test.js
for f in pane-todo-empty pane-todo-notes pane-todo-press pane-todo-extreme; do printf '%s ' "$f"; grep -c "data-block=\"$f\"" .fankeel/build/pane-todo/index.html; done
grep -c 'data-block="pane-todo-empty"' .fankeel/build/pane-todo/empty.html
```

測試要全綠，每行數字至少 1；不成立就停下回報，不拍。

2. 寫只含 pane 兩頁的設定（url 用絕對路徑，act 與 render.json `:30` 一字不差）：

```sh
R=F:/ymlab/fankeel/.fankeel/build/task-20261126T085711/scratch/b-shots
mkdir -p "$R"
cat > "$R/pane.json" <<'JSON'
{
  "pages": [
    { "name": "pane-todo", "url": "F:/ymlab/fankeel/.fankeel/build/pane-todo/index.html", "src": ["hooks/pane-status.ts", "hooks/pane-svg.ts", "hooks/pane-lang.ts", "hooks/pane.ts", "hooks/pane-survey.ts", "tests/pane-todo-press.test.js"], "ready": "[data-block=\"pane-todo\"] svg", "states": { "empty": "F:/ymlab/fankeel/.fankeel/build/pane-todo/empty.html" }, "act": [{ "click": "[data-block=\"pane-todo-press\"] button[data-action=\"open-todo\"]" }, { "expect": "[data-block=\"pane-todo-press\"][data-state=\"open\"]", "within": 2000 }, { "shot": "open" }, { "key": "Escape" }, { "expect": "[data-block=\"pane-todo-press\"][data-state=\"list\"]", "within": 2000 }, { "wait": 200 }] },
    { "name": "pane-todo-412", "url": "F:/ymlab/fankeel/.fankeel/build/pane-todo/index.html", "src": ["hooks/pane-status.ts", "hooks/pane-svg.ts", "hooks/pane-lang.ts", "hooks/pane.ts", "hooks/pane-survey.ts", "tests/pane-todo-press.test.js"], "viewport": "412,900", "ready": "[data-block=\"pane-todo\"] svg" }
  ],
  "roles": [{ "name": "guest" }]
}
JSON
```

3. 拍一輪 layout＋a11y，再拍一輪 stress，看三格都 ok：

```bash
R=F:/ymlab/fankeel/.fankeel/build/task-20261126T085711/scratch/b-shots
cd F:/ymlab/fankeel
export FANKEEL_BROWSER='C:\Program Files\Google\Chrome\Application\chrome.exe'
node scripts/render.js --config "$R/pane.json" --layout --a11y --out "$R/pane"
node scripts/render.js --config "$R/pane.json" --layout --stress --out "$R/pane-stress"
node -e "for (const d of ['pane','pane-stress']) { const x=require(process.argv[1]+'/'+d+'/index.json'); for (const c of x.cells) console.log(d, c.page, c.ok, JSON.stringify((c.layout||{}).overflow||[]), JSON.stringify(((c.a11y||{}).findings)||[]), JSON.stringify(((c.stress||{}).findings)||[])) }" "$R"
```

每格都要 `true`，`pane-todo`、`pane-todo__empty`、`pane-todo-412` 三個名字都要出現；有 `false` 就照它的 `error` 重拍一次，再 false 就停下回報。

4. 派一個 `fankeel:fankeel-render-reviewer`，brief 照這段（`<R>` 換成 `F:/ymlab/fankeel/.fankeel/build/task-20261126T085711/scratch/b-shots`）：

```text
ask: docs/90-agent/todo/pane-33.md 的完成條件——pane-todo 的 extreme、412、空狀態、tasks 底下 notes 四格，與按下第一條再按 Esc 的步驟，回 ship。
mockup: none；這是已出貨的 Pane TODO 分頁的展示頁，拍來看各狀態有沒有壞。
render: <R>/pane.json，shots 已在 <R>/pane/ 與 <R>/pane-stress/（index.json、guest/*.png、*.html、*.layout.json）；你自己重拍時用同一個設定檔。
design: docs/90-agent/plans/2026-11-26-todo-patrol-design.md（這幾格不在 ## Use 的 F1、F2，## Situation 沒有 Q 行；Walkthrough 寫 none）。
問，每列一行 ship 或 finding：
1. pane-todo：pane-todo-extreme、pane-todo-empty、pane-todo-notes 三個 frame 都畫出來、字沒被截；notes 那格在 tasks 分頁底下。
2. pane-todo 的 act：shot open 是第一條展開（「完成條件：12 條都關掉」），Esc 之後回到清單。
3. pane-todo__empty：空狀態那張只有一格、有 svg、文案說清楚現在沒有挑。
4. pane-todo-412：412 寬沒有 overflow page，每個 frame 不比 viewport 寬。
5. 每格的 overflow、clipped、overlap，與 a11y、stress 的 findings。
最後一行 disposition: ship | fix | recapture。
```

5. 寫報告。`<pane 回覆>` 換成 reviewer 每列的那一行與 disposition 才寫；回 `fix` 的列另在 `found:` 下加一行 `- pane-33：<格>｜<壞在哪>（hooks/pane-*.ts 不在本組，land 立條目）`，pane-33 那節的「關檔」寫「不關」。

In `docs/90-agent/reports/2026-11-26-patrol-shots.md`, write:

```md
---
status: current
last_verified: 2026-11-26
---

# TODO 盤點 11-26 補拍：pane-33、station-117、station-ui-10

一句話：三條都只差一次 render reviewer 的 ship；這頁記下每格拍了什麼、reviewer 怎麼回，land 照它關檔或立新條目。

設定檔與截圖在 `.fankeel/build/task-20261126T085711/scratch/b-shots/`（不進 git）。

## pane-33

拍：`pane-todo`（`.fankeel/build/pane-todo/index.html`，含 `empty` 狀態與按第一條再 Esc 的 act）、`pane-todo-412`；一輪 `--layout --a11y`，一輪 `--stress`。頁由 `tests/pane-todo-press.test.js` 重寫。

reviewer：

<pane 回覆>

關檔：pane-33，由 land 的 `record.js write` 關，sha 是本報告的 commit。

## station-117

（Task 2 填）

## station-ui-10

（Task 2 填）

found:
```

6. Commit 報告：

```bash
cd F:/ymlab/fankeel
git add docs/90-agent/reports/2026-11-26-patrol-shots.md
git diff --cached --name-only   # 只能印出這一個檔
git commit -m "docs: pane-33 補拍，render reviewer 的回覆" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git log -1 --format=%h
```

## Task 2: E 的 bundle 上拍大字頂列與 /m 305、412 寬（station-117、station-ui-10），補報告

station-117 的完成條件：「render stress 下 f-gate-survey 不再出現 overflow shell-header x」。station-ui-10 的完成條件：「渲染審查 /m 在 305 與 412 寬，m-away-long 都沒有 overflow page 的發現」。

**Files:**
- Modify: `docs/90-agent/reports/2026-11-26-patrol-shots.md` — 填 station-117、station-ui-10 兩節，往 `found:` 加行
- Modify: `station-ui/src/components/Shell.tsx` — 只在 Step 5 判定 stress 仍報 `overflow shell-header x` 時：`:151` 的工具鈕列加 `flex-wrap`
- Read: `station-ui/src/components/Shell.test.tsx` — 改了 Shell 才跑它，不改它
- Read: `station-ui/src/components/Mobile.css` — `:63` 的 `.m-away-sum`（E 的檔，只讀）
- Read: `assets/station-v2/` — E 重建的 bundle，Step 1 看 `app.js` 的 commit
- Read: `tests/fixtures/focus-station.js` — 28890 起法（`:6`、`:52`）
- Read: `tests/fixtures/mobile-station.js` — 28891 起法（`:8`），`:63` 的 `lab-away-long` 列
- Read: `.fankeel/render.json` — `:26` 的 `m-away`、`:40` 的 `f-gate-survey`、`:61`-`:62` 兩個 origin 的 `start`
- Read: `scripts/render.js` — `preflight [<render.json>] [--wait <seconds>]`（`:10`、`:25`-`:33`）
- Read: `lib/probes/stress.js` — `:55`-`:63`
- Read: `agents/fankeel-render-reviewer.md` — brief 的欄位
- Read: `docs/90-agent/todo/station-117.md` — 完成條件
- Read: `docs/90-agent/todo/station-ui-10.md` — 完成條件

**Interfaces:**
- Consumes: E 重建並 commit 的 `assets/station-v2/`（index `## 共用介面` 的 `assets/station-v2/` 列）；`Mobile.css` 的 `.m-away-sum`（`:63`）不變（同表的 `Mobile.css` 列）；Task 1 的報告與它的三節標題
- Produces: none

**Flows:** none
**Dispatch:** in-session — 要起兩個 fixture station 並派 `fankeel:fankeel-render-reviewer`，派出去的 implementer 兩件都不能做。
**Blocked:** station — role fankeel-verifier

1. 確認 E 的 bundle 已 commit、樹上沒有 E 的半成品、`.m-away-sum` 沒被動：

```bash
cd F:/ymlab/fankeel
git log -1 --format='%h %ad %s' --date=iso -- assets/station-v2/app.js
git merge-base --is-ancestor eb7009bb5 "$(git log -1 --format=%h -- assets/station-v2/app.js)" && git log -1 --format=%h eb7009bb5..HEAD -- assets/station-v2/app.js
git status --porcelain assets/station-v2 station-ui/src
grep -n '^\.m-away-sum' station-ui/src/components/Mobile.css
```

第二條要印出一個 sha（eb7009bb5 之後有 bundle commit），第三條要沒有輸出，第四條那一行要同時有 `overflow-wrap: anywhere` 與 `min-inline-size: 0`。任何一條不成立就停下：前兩條是 E 還沒好，等；最後一條是 E 動了共用介面，回報。

2. 起兩個 fixture（命令照 `render.json:61`-`:62` 的 `start`），用 preflight 等它們起來：

```bash
cd F:/ymlab/fankeel
node tests/fixtures/focus-station.js &
node tests/fixtures/mobile-station.js --port 28891 --empty-ask --no-local &
```

3. 寫這次的設定，preflight，拍一輪 layout＋a11y、一輪 stress：

```sh
R=F:/ymlab/fankeel/.fankeel/build/task-20261126T085711/scratch/b-shots
mkdir -p "$R"
cat > "$R/station.json" <<'JSON'
{
  "pages": [
    { "name": "f-gate-survey", "url": "http://127.0.0.1:28890/f/f0c05000-0000-4000-8000-000000000013/gate", "src": ["station-ui/src/components/Shell.tsx", "station-ui/src/components/GatePage.tsx", "scripts/station.js", "tests/fixtures/focus-station.js", "assets/station-v2/**"], "ready": "[data-block=\"gate-todos\"]" },
    { "name": "now-header", "url": "http://127.0.0.1:28890/#/", "src": ["station-ui/src/components/Shell.tsx", "station-ui/src/components/Now.tsx", "tests/fixtures/focus-station.js", "assets/station-v2/**"], "viewport": "1280,900", "ready": "[data-block=\"now-page\"]" },
    { "name": "m-away-305", "url": "http://127.0.0.1:28891/m#/sessions", "src": ["station-ui/src/components/Mobile.tsx", "station-ui/src/components/Mobile.css", "tests/fixtures/mobile-station.js", "assets/station-v2/**"], "viewport": "305,900", "ready": "[data-block=\"m-sessions\"] .m-away-sum" },
    { "name": "m-away-412", "url": "http://127.0.0.1:28891/m#/sessions", "src": ["station-ui/src/components/Mobile.tsx", "station-ui/src/components/Mobile.css", "tests/fixtures/mobile-station.js", "assets/station-v2/**"], "viewport": "412,900", "ready": "[data-block=\"m-sessions\"] .m-away-sum" }
  ],
  "roles": [{ "name": "guest" }],
  "origins": [
    { "origin": "http://127.0.0.1:28890", "start": "node tests/fixtures/focus-station.js" },
    { "origin": "http://127.0.0.1:28891", "start": "node tests/fixtures/mobile-station.js --port 28891 --empty-ask --no-local" }
  ]
}
JSON
cd F:/ymlab/fankeel
node scripts/render.js preflight "$R/station.json" --wait 30
export FANKEEL_BROWSER='C:\Program Files\Google\Chrome\Application\chrome.exe'
node scripts/render.js --config "$R/station.json" --layout --a11y --out "$R/station"
node scripts/render.js --config "$R/station.json" --layout --stress --out "$R/station-stress"
```

preflight 兩個 origin 都要印 `up:`；印 `down:` 就照它的 `start:` 起，不繞過它印的 `allow:`。

4. 讀兩輪的結果，並確認長摘要那列有畫：

```bash
R=F:/ymlab/fankeel/.fankeel/build/task-20261126T085711/scratch/b-shots
node -e "for (const d of ['station','station-stress']) { const x=require(process.argv[1]+'/'+d+'/index.json'); for (const c of x.cells) console.log(d, c.page, c.ok, JSON.stringify((c.layout||{}).overflow||[]), JSON.stringify(((c.a11y||{}).findings)||[]), JSON.stringify(((c.stress||{}).findings)||[])) }" "$R"
grep -c '交棒後重訓 Whisper small 的 LoRA' "$R/station/guest/m-away-305.html" "$R/station/guest/m-away-412.html"
```

八行都要 `true`，有 false 就照 `error` 重拍一次。grep 兩個檔都要至少 1，是 0 就停下回報（fixture 沒帶 `lab-away-long`，station-ui-10 不寫關）。記下 `station-stress f-gate-survey` 那行的 stress findings 有沒有 `overflow shell-header x`，與 `m-away-305`、`m-away-412` 的 layout overflow 有沒有 `page`。

5. 派一個 `fankeel:fankeel-render-reviewer`，brief 照這段（`<R>` 同 Task 1）：

```text
ask: docs/90-agent/todo/station-117.md 與 docs/90-agent/todo/station-ui-10.md 的完成條件——render stress（字約 2.5 倍）下 f-gate-survey 不再出現 overflow shell-header x；/m 在 305 與 412 寬，lab-away-long 那列沒有 overflow page。
mockup: none；這些是已出貨的頁，拍在這輪 E 組重建的 assets/station-v2/ 上。
render: <R>/station.json，shots 已在 <R>/station/ 與 <R>/station-stress/；你自己重拍時用同一個設定檔（28890、28891 已起）。
design: docs/90-agent/plans/2026-11-26-todo-patrol-design.md（這幾格不在 ## Use 的 F1、F2，## Situation 沒有 Q 行；Walkthrough 寫 none）。
問，每列一行 ship 或 finding：
1. f-gate-survey（stress 那輪）：shell-header 換行或把分頁字縮成刪節號，不橫向溢出；stress findings 沒有 overflow shell-header x。
2. now-header：1280 寬的頂列——專案切換、四分頁、即時燈、鈴鐺、⌘K、齒輪——每個點擊區至少 44×44px，沒被截。
3. m-away-305、m-away-412：「交棒後重訓 Whisper small 的 LoRA」那列的 .m-away-sum 換行而不是撐寬；layout 沒有 overflow page，每列不比 viewport 寬。
4. 四格的 overflow、clipped、overlap，與 a11y、stress 的 findings。
最後一行 disposition: ship | fix | recapture。
```

6. 只在 Step 4 或 reviewer 說 f-gate-survey 的 stress 仍有 `overflow shell-header x` 時做這步，否則跳到 Step 7。工具鈕列（即時燈、鈴鐺、⌘K、齒輪）在 2.5 倍字下比剩下的寬度還寬時不能換行；讓它自己也換行。

In `station-ui/src/components/Shell.tsx`, replace line 151:

```tsx
          <div className="ms-auto flex min-w-0 items-center gap-2">
```

with this, in `station-ui/src/components/Shell.tsx` line 151:

```tsx
          <div className="ms-auto flex min-w-0 max-w-full flex-wrap items-center gap-2">
```

然後跑 Shell 的測試，綠了 commit；紅了就還原這一行（用 Edit 改回上面那行，不用 `git checkout`），停下回報：

```bash
cd F:/ymlab/fankeel
npm --prefix station-ui test -- src/components/Shell.test.tsx
git add station-ui/src/components/Shell.tsx
git diff --cached --name-only   # 只能印出 Shell.tsx
git commit -m "fix: Shell 工具鈕列在大字下換行（station-117）" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git log -1 --format=%h
```

這個修正要重建 `assets/station-v2/` 才拍得到，而 bundle 是 E 的：在報告 `found:` 加 `- station-117：Shell.tsx 已改（<sha>），要重建 assets/station-v2/ 再重拍 f-gate-survey 的 stress；重建不在 B 組`，station-117 那節寫「不關」，停下交給握 build 的 session。

7. 填報告的兩節。`<…>` 換成實際的回覆才寫；/m 兩格任一回 `fix`，不改 `Mobile.css`（E 的），在 `found:` 加 `- station-ui-10：<格>｜<壞在哪>（Mobile.css 是 E 組的，land 立條目）`，那節寫「不關」。

In `docs/90-agent/reports/2026-11-26-patrol-shots.md`, replace the `## station-117` 與 `## station-ui-10` 兩節的「（Task 2 填）」 with:

```md
## station-117

拍：28890 fixture 的 `f-gate-survey`（`/f/f0c05000-0000-4000-8000-000000000013/gate`）與 `now-header`（`#/`，1280 寬），在 E 組重建的 bundle（<E 的 bundle commit>）上；一輪 `--layout --a11y`，一輪 `--stress`。`Shell.tsx:131` 的 `min-h-14 flex-wrap` 來自 701cdea87。

stress 那輪 f-gate-survey 的 findings：<Step 4 印的那串>

reviewer：

<station-117 回覆>

關檔：<station-117，由 land 的 record.js write 關，sha 701cdea87 | 不關，見 found:>

## station-ui-10

拍：28891 fixture（`--empty-ask --no-local`）的 `/m#/sessions`，305 與 412 寬兩格 `m-away-305`、`m-away-412`；條目指名的 `m-away-long` 格已不在 render.json，長摘要那列是 `tests/fixtures/mobile-station.js:63` 的 `lab-away-long`。`.m-away-sum`（`Mobile.css:63`）自帶 `overflow-wrap: anywhere` 與 `min-inline-size: 0`。

reviewer：

<station-ui-10 回覆>

關檔：<station-ui-10，由 land 的 record.js write 關，sha 是本報告的 commit | 不關，見 found:>
```

`found:` 底下沒有任何行時，把那行改成 `found: none`。

8. Commit 報告：

```bash
cd F:/ymlab/fankeel
git add docs/90-agent/reports/2026-11-26-patrol-shots.md
git diff --cached --name-only   # 只能印出這一個檔
git commit -m "docs: station-117 與 station-ui-10 補拍，render reviewer 的回覆" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git log -1 --format=%h
```

## Coverage

| promise | task |
|---|---|
| pane-33 「Pane TODO｜其餘畫面沒畫」: shoot the `pane-todo` states `.fankeel/render.json:30` declares (empty included) through the render reviewer, to a `ship` disposition. | Task 1 |
| station-117 「`Shell.tsx`｜大字溢出」: the header wraps since 701cdea87 (`station-ui/src/components/Shell.tsx:131`); shoot it at the large-text setting, to `ship`. | Task 2（Step 3 的 `--stress` 那輪，Step 6 是沒過時的一行修正） |
| station-ui-10 「手機 /m 離開列｜305 寬破版」: `.m-away-sum` has `overflow-wrap: anywhere` (`station-ui/src/components/Mobile.css:63`); shoot /m at 305 and 412 wide, to `ship`. | Task 2 |
| No source change unless a shot fails; a failing shot gets the one-line fix in the same task. | Task 2 Step 6（Shell.tsx）；/m 與 pane 沒過的格不在本組的檔，寫進報告 `found:` 由 land 立條目——見 notes 檔 |
