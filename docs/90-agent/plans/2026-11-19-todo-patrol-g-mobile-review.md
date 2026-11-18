---
status: design-intent
---

# TODO 全表盤點 — G 組：手機 /m 重判 Implementation Plan

**Goal:** 派一個獨立的 `fankeel:fankeel-render-reviewer` 對 /m 重判，把上一輪 fix/polish 的四項逐條修掉或附理由駁回，獨立判決存成 `docs/90-agent/records/task-20261118T155556/render-mobile.md`。
**Architecture:** 三步：B2 落地後先重判一次（Task 1，存原始判決），再只在 `station-ui/src/components/Mobile.css` 修兩項（Task 2：底部 `a.m-tab` 之間 0px、加照片的 `input.sr-only` 1x1），最後再重判一次確認、把四項的處置寫完（Task 3）。4px 間距那一項不修，記成駁回並指向 station 版面重新設計的任務。
**Tech Stack:** station-ui：React 19.3.1、Vite 8.3.8、Tailwind 4.3.5、vitest 5.1.0（`station-ui/package.json`）；render：`scripts/render.js` 的 `--a11y`／`--layout` 探針（`lib/probes/a11y.js`：`TAP = 44`、`GAP = 8`）。
**Spec:** [../todo/render-8.md](../todo/render-8.md)
**Planned at:** 13ff4537a

## Global Constraints

- 這個 repo 沒有 `CLAUDE.md`；`.fankeel/map.md` 記 `station-ui/` 是 station v2 的 React + Vite 原始碼，build 輸出提交在 `assets/station-v2/`（`.fankeel/map.md:88`）。`npm --prefix station-ui run build` 只寫 `assets/station-v2/{index.html,app.js,app.css}` 三個檔（`tests/station-v2-bundle.test.js:2`、`:37`）。
- 本組只准改四個檔：`station-ui/src/components/Mobile.css`、`docs/90-agent/records/task-20261118T155556/render-mobile.md`、`assets/station-v2/app.js`、`assets/station-v2/app.css`（索引 G 列 owns）。`station-ui/src/components/Mobile.tsx`、`Mobile.test.tsx` 是 B2 的，只讀；`MobileMedia.tsx` 沒有任何組擁有，只讀。修法只能寫在 Mobile.css。
- `assets/station-v2/app.js`、`app.css` 歸本組：索引把 G 排在 B2、C、D、E 之後，所以 Task 2 重 build 一次就收進全部 station-ui 改動並提交；`index.html` 引用固定檔名，不該變。
- Mobile.css 的間距階 4/8/16/24/32、外框圓角 10（`Mobile.css:1`）；點擊目標 44x44、點擊間距 8px（`lib/probes/a11y.js:11-12`）。
- Mobile.css 是無 layer 的一般樣式表（不 `@import "tailwindcss"`），所以它的規則壓過 Tailwind `@layer utilities` 裡的 `.sr-only`，不必靠 specificity。
- `Mobile.test.tsx:30` 從磁碟讀 Mobile.css 並以 regex 斷言（`:1186-1187` 釘 `.m-seg` 的 `grid-template-columns: repeat(3, minmax(0, 1fr))` 與 `.m-seg-tab` 的 `min-block-size: 44px`）；本組不動 `.m-seg`、`.m-seg-tab`，改完要跑 `npm --prefix station-ui test -- Mobile` 確認仍綠。
- 使用者在 survey 決定：手機 /m 分頁間距只有 4px（TODO `docs/90-agent/todo/station-ui-4.md`）留給 station 版面重新設計的任務（`docs/90-agent/todo/station-103.md`），這組不修（索引 :37）。
- render 在這台機器要 `FANKEEL_BROWSER='C:\Program Files\Google\Chrome\Application\chrome.exe'`；/m 的格子由 `.fankeel/render.json` 的四個 origin 供出（28888 `node scripts/station.js serve --detach`、28889 `node tests/fixtures/mobile-station.js`、28890 `node tests/fixtures/focus-station.js`、28891 `node tests/fixtures/mobile-station.js --port 28891 --empty-ask`）。
- render reviewer 沒有 Write（`agents/fankeel-render-reviewer.md:12-15`），它的回傳由派它的 session 原樣存檔。
- commit 標題 `type: what changed, under 60 characters`（`tests/skills.test.js:915`）；升版不在任何一組，land 時在 main 做。

## Risks

- B2 還沒落地就重判，判的是舊的 Mobile.tsx — Task 1 — 動手前 `git log --oneline -5 -- station-ui/src/components/Mobile.tsx`，看不到 B2 的 commit 就停下回報。
- 上一輪的四項是從 `render-mobile.txt:3` 的一句話轉述的，選擇器是推的（`a.m-tab|a.m-tab` 0px、`input.sr-only` 1x1、disabled 的送出鈕被探針判沒有 focus 指示、`.m-rows`／`.m-seg` 的 4px）— Task 1 — 重判的 a11y findings 原文抄進紀錄，Task 2 只修 findings 裡真的出現的選擇器。
- `input.sr-only` 撐成 44x44 後，它和左右的 textarea、送出鈕（`MobileMedia.tsx:177` 的 `gap-1`，4px）會變成新的 tap-spacing 對 — Task 2 — 同一步把那一列的 gap 調成 8px，Task 3 的重判確認沒有新的 `input.sr-only|…` 對。
- 被判「沒有 focus 指示」的按鈕若不是 disabled 的送出鈕，而是 Mobile.css 真的沒蓋到的按鈕 — Task 1 — 打開那格的 `.html` 查該選擇器有沒有 `disabled`；沒有就不是誤報，寫成新項目交 TODO（Task 3），不在本組猜修。
- 重判出現四項以外的新 finding — Task 3 — 不修，寫進紀錄的「新項目」並列在回報的 `found:` 下，由主控派 `fankeel:fankeel-todo-writer` 開條目；本組只承諾四項。
- 本組 owns 裡沒有測試檔：Mobile.test.tsx 是 B2 的 — Task 2 — 測試循環用 render 探針（Task 1 紅、Task 3 綠）加上跑 B2 的 Mobile 測試確認沒壞。

## Task 1: B2 落地後對 /m 重判，存原始判決

**Files:**
- Modify: `docs/90-agent/records/task-20261118T155556/render-mobile.md` — 新檔，`## 重判 1` 一節放 reviewer 原文
- Read: `.fankeel/render.json` — /m 的 11 格（`m-home` … `m-gate-plan`）與四個 origin
- Read: `.fankeel/build/task-20261118T051205/render-mobile.txt` — 上一輪的四項
- Read: `.fankeel/build/task-20261118T051205/render-mobile-r1.txt` — 第一輪原文
- Read: `.fankeel/build/2026-11-18-station-rework/mockup.html` — 手機 screen-phone，核可的 mockup
- Read: `.fankeel/build/2026-11-17-station-v2/mockup-F10.html` — /m 關卡與單一 sheet 的 mockup
- Read: `.fankeel/build/task-20261118T051205/design.md` — flow 表 F1、F10
- Read: `agents/fankeel-render-reviewer.md` — 輸入、回傳格式

**Interfaces:**
- Consumes: none
- Produces: `render-mobile.md` 的 `## 重判 1`（reviewer 原文）與 `## 上一輪四項` 表，Task 2 照表修、Task 3 補完表

**Flows:** none — render-8 沒有 flow 表；reviewer 走的是 task-20261118T051205 design.md 的 F1、F10

**Dispatch:** in-session — 這一步是派一個 `fankeel:fankeel-render-reviewer`（它的檔案釘 sonnet）並存它的回傳；沒有程式要寫，派 implementer 只多一層轉手。

1. 確認 B2 已落地，四個 origin 都起來：

```sh
git -C F:/ymlab/fankeel log --oneline -5 -- station-ui/src/components/Mobile.tsx
# B2、C、D、E 的 ledger 都要全部 complete 才往下（本組要重 build 並提交 bundle）：
for g in b2-pages c-dead d-ui e-projects; do node F:/ymlab/fankeel/scripts/ledger.js --plan F:/ymlab/fankeel/docs/90-agent/plans/2026-11-19-todo-patrol-$g.md show | tail -1; done
npm --prefix F:/ymlab/fankeel/station-ui run build
node F:/ymlab/fankeel/scripts/render.js preflight
```

有 `down:` 的 origin 就照它印的 `start:` 行起來，再跑一次 preflight，全部 `up:` 才往下。

2. 把 /m 的格子抽成一份只拍手機的 config（暫存，不提交）：

```sh
mkdir -p F:/ymlab/fankeel/.fankeel/build/task-20261118T155556/scratch
node -e "const f=require('F:/ymlab/fankeel/.fankeel/render.json');f.pages=f.pages.filter(p=>p.name.startsWith('m-'));require('fs').writeFileSync('F:/ymlab/fankeel/.fankeel/build/task-20261118T155556/scratch/render-m.json',JSON.stringify(f,null,2))"
```

應有 11 格：m-home、m-attach、m-offline、m-rc、m-ask、m-ask-sheet、m-undo、m-away、m-away-long、m-ask-empty、m-gate-plan。

3. 在同一回應派一個 `fankeel:fankeel-render-reviewer`（不寫 model），說出口：「派一個 render reviewer，sonnet，重判 /m」。brief 原文：

```text
重判手機頁 /m（TODO render-8）。上一輪 build agent 把你的 fix/polish 自行改判 ship，這次要獨立判決。
config：.fankeel/build/task-20261118T155556/scratch/render-m.json（.fankeel/render.json 的 11 個 m- 格）。
mockup：.fankeel/build/2026-11-18-station-rework/mockup.html（screen-phone）與 .fankeel/build/2026-11-17-station-v2/mockup-F10.html，size 412x900。
design.md：.fankeel/build/task-20261118T051205/design.md（flow 表 F1、F10；沒有 ## Situation）。
base：沒有 base 截圖，照你的規則每個 finding 都算新的。
環境：FANKEEL_BROWSER='C:\Program Files\Google\Chrome\Application\chrome.exe'。
每一格加 --layout --a11y，再 --stress 一次。上一輪留下的四項，請各給一行「仍在／已消失」並附 a11y findings 原文：
1) focus-visible：一個已有 focus-visible 樣式的按鈕被判沒有指示（推測是 disabled 的 button[data-action="send"]，請從該格 .html 看它有沒有 disabled）
2) tap-spacing 4px（進度分頁的 button.m-row 或 button.m-seg-tab）
3) tap-spacing a.m-tab|a.m-tab 0px（底部分頁列）
4) tap-target input.sr-only 1x1（加照片的 input[data-action="pick"]）
回傳照你的 Return 格式。
```

4. reviewer 回來後，寫 `docs/90-agent/records/task-20261118T155556/render-mobile.md`，`## 重判 1` 下面貼 reviewer 回傳全文（不改字），然後填上一輪四項的表——第三欄先照 reviewer 的「仍在／已消失」填，第四欄留給 Task 2、Task 3：

```md
# Mobile /m render 重判（TODO render-8）

上一輪：`.fankeel/build/task-20261118T051205/render-mobile.txt` — reviewer 判 disposition fix、quality polish，build agent 自行改判 ship。這一份是 B2（三個頁面）落地後，另派 `fankeel:fankeel-render-reviewer` 的獨立判決。

## 上一輪四項

| # | 項目 | 重判 1 | 處置 |
|---|---|---|---|
| 1 | focus-visible：已有 focus-visible 樣式的按鈕被判沒有指示 | <仍在／已消失，附 finding 原文> | 待 Task 3 |
| 2 | tap-spacing 4px（進度分頁） | <仍在／已消失，附 finding 原文> | 駁回 — 使用者在 survey 決定留給 station 版面重新設計的任務：`docs/90-agent/todo/station-ui-4.md`，等 `docs/90-agent/todo/station-103.md` |
| 3 | tap-spacing `a.m-tab|a.m-tab` 0px（底部分頁列） | <仍在／已消失，附 finding 原文> | 待 Task 2 |
| 4 | tap-target `input.sr-only` 1x1（加照片） | <仍在／已消失，附 finding 原文> | 待 Task 2 |

## 重判 1

<reviewer 回傳全文>
```

尖括號是這一步當下要換成 reviewer 給的字，不留在檔裡。

5. Commit：

```sh
git -C F:/ymlab/fankeel add docs/90-agent/records/task-20261118T155556/render-mobile.md
git -C F:/ymlab/fankeel commit -m "docs: render-8 mobile re-judge, round one"
```

## Task 2: Mobile.css 修底部分頁間距與加照片的 input

**Files:**
- Modify: `station-ui/src/components/Mobile.css` — `.m-tabs` 加 8px 欄距；加照片的 `input.sr-only` 撐滿它的 44px label，那一列 gap 8px
- Modify: `assets/station-v2/app.js` — 提交進 repo 的 bundle；本組排在 B2、C、D、E 之後，所以這裡重 build 一次就收進全部 station-ui 改動，並提交
- Modify: `assets/station-v2/app.css` — 同一次 build 的產物
- Read: `station-ui/src/components/MobileMedia.tsx` — :177 那一列 `flex items-end gap-1`，:182-186 `label.relative` 包 `input[type=file][data-action=pick].sr-only`，`ROUND` 是 `size-11`（44px）

**Interfaces:**
- Consumes: Task 1 的 `## 上一輪四項` 表
- Produces: none

**Flows:** none — render-8 沒有 flow 表；改的是 /m 底部分頁列（每個 flow 都經過）與遠端分頁的輸入列

**Dispatch:** implementer, sonnet — 兩條 CSS 照抄，加上跑一個既有測試檔。

1. 看紅：Task 1 的表裡第 3、4 列是「仍在」，那就是這一步的失敗測試（a11y 探針）。兩列都是「已消失」就跳過第 2、3 步、在紀錄的處置欄寫「重判 1 已不見，未改」，第 4 步起照做（bundle 一定要重 build 並提交）。

2. 第 3 列「仍在」才做：在 `station-ui/src/components/Mobile.css` 把第 15 行整行換成（加 `column-gap: 8px` 與 `padding-inline: 8px`，四格在 412 寬各約 93px，仍遠大於 44）：

```css
.m-tabs { inset-block-end: 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); column-gap: 8px; padding-inline: 8px; padding-block-end: max(8px, env(safe-area-inset-bottom)); border-block-start: 1px solid var(--border); }
```

3. 第 4 列「仍在」才做：在 `station-ui/src/components/Mobile.css`，第 104 行 `.m-pair-type .m-own[aria-invalid]` 那行之後、第 105 行 `/* 現在（mockup.html screen-phone）` 註解之前，插入：

```css
/* 加照片的 file input 用 sr-only 才 tab 得到（MobileMedia.tsx:182-186），但 1x1 的可聚焦框被 a11y 探針當成點擊目標；讓它透明地蓋滿 44px 的 label（label 是 relative），焦點環仍由 label 的 has-focus-visible 畫。蓋滿後它和左右的 textarea、送出鈕成了 44px 對，原本 gap-1 的 4px 拉到 8px。 */
:is(.m-phone, .m-sheet) input[type="file"][data-action="pick"].sr-only { inset: 0; inline-size: 100%; block-size: 100%; margin: 0; clip: auto; clip-path: none; opacity: 0; cursor: pointer; }
:is(.m-phone, .m-sheet) div:has(> label > input[data-action="pick"]) { gap: 8px; }
```

4. 確認 B2 的 Mobile 測試仍綠、bundle 重建得出來：

```sh
npm --prefix F:/ymlab/fankeel/station-ui test -- Mobile
npm --prefix F:/ymlab/fankeel/station-ui run build
```

預期：vitest 全綠（B2 的 Mobile 測試只釘 .m-seg 與 .m-seg-tab，見 Global Constraints，本組不動它們）；build 改的只在 `assets/station-v2/` 底下（`git -C F:/ymlab/fankeel status --short assets/station-v2`）——app.js 也會變，因為 B2、C、D、E 的原始碼改動在這次才進 bundle。

5. 看綠：單拍兩格，確認 findings 裡沒有 `a.m-tab|a.m-tab`、沒有 `input.sr-only` 的 tap-target，也沒有新的 `input.sr-only|…` tap-spacing 對：

```sh
FANKEEL_BROWSER='C:\Program Files\Google\Chrome\Application\chrome.exe' node F:/ymlab/fankeel/scripts/render.js "http://127.0.0.1:28889/m#/" --out .fankeel/build/render/g-m-home --viewport 412,900 --layout --a11y
FANKEEL_BROWSER='C:\Program Files\Google\Chrome\Application\chrome.exe' node F:/ymlab/fankeel/scripts/render.js "http://127.0.0.1:28889/m#/rc" --out .fankeel/build/render/g-m-rc --viewport 412,900 --layout --a11y
```

有新對就停下，回報原文，不自己再改。

6. Commit（bundle 歸本組，一起提交）：

```sh
git -C F:/ymlab/fankeel add station-ui/src/components/Mobile.css assets/station-v2/app.js assets/station-v2/app.css
git -C F:/ymlab/fankeel status --short assets/station-v2   # index.html 引用固定檔名 app.js／app.css，不該變；變了就停下回報
git -C F:/ymlab/fankeel commit -m "fix: mobile tab spacing, photo input; rebuild bundle"
```

## Task 3: 修完再重判，四項處置寫完

**Files:**
- Modify: `docs/90-agent/records/task-20261118T155556/render-mobile.md` — 加 `## 重判 2`，把四項的處置欄填完，加 `## 新項目`
- Read: `.fankeel/build/task-20261118T155556/scratch/render-m.json` — Task 1 抽出的 11 格 config
- Read: `docs/90-agent/todo/render-8.md` — 完成條件
- Read: `docs/90-agent/todo/station-ui-4.md` — 4px 那一項駁回指向的條目
- Read: `docs/90-agent/todo/station-103.md` — station 版面重新設計的任務

**Interfaces:**
- Consumes: Task 1 的表與 `## 重判 1`；Task 2 改過的 Mobile.css（經 `assets/station-v2/app.css` 重建）
- Produces: none

**Flows:** none — render-8 沒有 flow 表；reviewer 同 Task 1 走 F1、F10

**Dispatch:** in-session — 同 Task 1：派一個 render reviewer 並存它的回傳，再填表；沒有程式要寫。

1. 確認 `assets/station-v2/app.css` 是 Task 2 改後重建的、四個 origin 都 `up:`：

```sh
npm --prefix F:/ymlab/fankeel/station-ui run build
node F:/ymlab/fankeel/scripts/render.js preflight
```

2. 同一回應派一個 `fankeel:fankeel-render-reviewer`，說出口：「派一個 render reviewer，sonnet，修完後再判 /m」。brief 用 Task 1 第 3 步的原文，最前面加一句：

```text
這是修完之後的第二次重判：Mobile.css 已把底部分頁列加了 8px 欄距、加照片的 file input 撐滿它的 44px label 且那一列 gap 8px。第 2 項（4px）使用者決定不修，仍請回報它在不在。
```

3. 在 `docs/90-agent/records/task-20261118T155556/render-mobile.md` 末尾加 `## 重判 2`，貼 reviewer 回傳全文；把 `## 上一輪四項` 表的處置欄換成下面的字（第 2 列不動）：

```md
| 1 | focus-visible：已有 focus-visible 樣式的按鈕被判沒有指示 | <重判 1 原文> | 駁回 — 探針的誤報：`lib/probes/a11y.js:91` 對 disabled 的按鈕呼叫 `focus()` 不會生效，樣式沒變就記成沒有指示；該按鈕在重判 1 的 `.html` 裡帶 `disabled`，它啟用時有 `focus-visible:outline-2`（`MobileMedia.tsx:19`、`:187`） |
| 3 | tap-spacing `a.m-tab|a.m-tab` 0px（底部分頁列） | <重判 1 原文> | 已修 — `Mobile.css` `.m-tabs` 加 `column-gap: 8px; padding-inline: 8px`；重判 2 沒有這一對 |
| 4 | tap-target `input.sr-only` 1x1（加照片） | <重判 1 原文> | 已修 — `Mobile.css` 讓它透明蓋滿 44px 的 label，那一列 gap 8px；重判 2 沒有這一項 |
```

第 1 列只在 Task 1 第 3 步查到那個按鈕帶 `disabled` 時用上面的駁回字；沒帶 `disabled` 就寫「未修 — 不是探針誤報，交 TODO，見新項目」並照第 4 步開條目。第 3、4 列在重判 2 仍出現時，處置寫「未修好 — 重判 2 仍有：<finding 原文>」，並照第 4 步開條目。

4. 重判 2 裡上一輪四項以外的每個 finding（以及第 3 步說要交 TODO 的），在紀錄末尾 `## 新項目` 下各列一行 `- <cell>：<finding 原文> — <path:line>`。本 task 不自己開 TODO：回報時把這幾行列在 `found:` 下，由主控派 `fankeel:fankeel-todo-writer` 一條一條開（下面是要給它的內容）：

```sh
node F:/ymlab/fankeel/scripts/todo.js new --label station-ui --title "手機 /m｜重判 2 新項目" --description "現在：render-8 的重判 2 在 /m 找到上一輪沒有的 a11y／layout 項目。缺什麼：沒有修。不補會怎樣：手機頁的點擊與焦點問題留著。" --state ready --body "來源：docs/90-agent/records/task-20261118T155556/render-mobile.md 的「新項目」。要做成：逐條修或駁回。完成條件：再拍 /m 的 m- 格，這些 findings 消失或各有駁回理由。"
```

重判 2 沒有新項目就寫 `## 新項目` 下一行「無」，不開條目。

5. 檢查 render-8 的完成條件：紀錄裡有 reviewer 的獨立判決（重判 1、重判 2 全文），四項每一列都是「已修」或「駁回 — 理由」。是就 commit：

```sh
git -C F:/ymlab/fankeel add docs/90-agent/records/task-20261118T155556/render-mobile.md
git -C F:/ymlab/fankeel commit -m "docs: render-8 mobile re-judge recorded"
```

## Coverage

| promise | task |
|---|---|
| 要做成：派 render reviewer 對 /m 重判，把原判 fix/polish 的項目逐條處理或明確駁回。 | Task 1（重判 1）、Task 2（修 3、4 兩項）、Task 3（重判 2、四項處置） |
| 完成條件：render reviewer 對 /m 給出獨立判決，並附在 render-mobile 紀錄；fix/polish 項目已修或有理由駁回。 | Task 1、Task 3（`docs/90-agent/records/task-20261118T155556/render-mobile.md`） |
| 索引：G 在 B2、C、D、E 之後重 build 並提交 `assets/station-v2/app.js`、`app.css` | Task 1 第 1 步（確認四組 ledger 都 complete）、Task 2 第 4、6 步 |
| 4px 間距那一項（使用者留給 station 版面重新設計） | struck — 不修，Task 1 的表記駁回並指向 `docs/90-agent/todo/station-ui-4.md`、`docs/90-agent/todo/station-103.md`（索引 :37） |
