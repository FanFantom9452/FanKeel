---
status: design-intent
last_verified: 2026-11-07
---

# TODO 整理（phone-html-1、skills-6、build-1）Implementation Plan

**Goal:** 把使用者在 survey gate 的兩個裁定（手機經 station 轉發、主 skill 另開詳細設計任務）寫進各自的新 Ready 條目並關掉舊 decision 條目，再把 build-1 的 knip 重量結果記進一條仍是 Blocked 的新條目。
**Architecture:** `scripts/todo.js` 沒有「改狀態」或「重蓋日期」的子命令，只有 `new`（開新檔）與 `done`（關檔、檔案保留）；id 不重用。所以每條都是「`todo.js new` 開出新條目，再 `todo.js done` 關掉舊條目」，全程不手改任何條目檔。
**Tech Stack:** Node（`scripts/todo.js`、`scripts/todo-check.js`），`npx knip@6.44.1`；不加任何依賴。
**Spec:** [../records/task-20261107T032623/survey.md](../records/task-20261107T032623/survey.md)

## Global Constraints

由 `node F:/ymlab/fankeel-dist/scripts/map.js` 產生的 `.fankeel/map.md`（HEAD 969ba5d9e，1787 markdown files）與 `CONTRIBUTING.md` 整理如下。本 repo 沒有 `CLAUDE.md`（根目錄與上一層皆無），所以沒有來自它的約束。

- `CONTRIBUTING.md`「TODO entries」：一條延後的事一個檔，在 `docs/90-agent/todo/`，由 `scripts/todo.js` 寫入；`state` 說它還缺什麼；body 至少 200 個字元，說明「從哪來、要變成什麼、做到什麼算完成」。沒有 `TODO.md`，`todo-check` 會拒絕與資料夾並存的 `TODO.md`。
- `docs/90-agent/reference/todo.md`：`todo.js new` 拒絕沒有 `--body` 或不足 200 字元的條目，也拒絕扣掉 migration 樣板與 description 後不足 200 字元的條目（`no reason`），並對新檔跑 `scripts/docs-check.js`（路徑不存在、符號沒人宣告、引用行的引文對不上都會被拒絕且不留檔）。引用尚未存在的檔案時，名字不加反引號。
- 條目欄位：`title` 至多 28 欄（CJK 字算 2 欄）；`label`、`link` 與 `description` 合計至多 200 字元；`blocked` 條目要有 `stamp`（`YYYY-MM-DD`）、`group`（至多 28 欄）、`timing`（`upstream: <release>` 這種）；`ready` 與 `decision` 不帶 `group`、`timing`、`stamp`。
- `todo.js done <id> --sha <sha>` 要真實 commit sha；`--disposition` 只能是 `done`、`measured-no-change`、`abandoned`；關檔是改狀態，檔案留著；`--record` 要同時給 `--commits`。
- id 是小寫 kebab slug 且永不重用（`todo.js new` 遇到已存在的 id 會拒絕）。
- 版本號只用 `scripts/version.js` 移動，不手改；本計畫只動文件，收尾跑 `node scripts/todo-check.js`（見 MEMORY 的 release 規則，版本與提交由 controller 在三組之後統一處理，本計畫不 commit）。
- 不手改 `docs/90-agent/todo/` 內任何檔：所有編輯只經過 `node F:/ymlab/fankeel-dist/scripts/todo.js`。

## Risks

- `todo.js` 無原地改狀態的子命令 — 三個 task 都會碰到 — 每個 task 先跑 `todo.js list` 確認舊 id 仍開著、新 id 尚未存在，再開新條目、最後才關舊條目（開檔被 docs-check 拒絕時舊條目原封不動）。
- 新 id 由 `todo.js new` 依 label 自動取下一號（預期 `phone-html-2`、`skills-8`、`build-17`）；若別的 session 同時開了同 label 條目，號碼會不同 — Task 1、2、3 — 以 `new` 印出的 `fankeel todo: <file>` 為準，不寫死。
- body 內的反引號路徑會被 docs-check 驗證存在 — Task 1、2、3 — body 只引用已存在的檔（`scripts/station.js`、`tests/skill-size.test.js`、`skills/fankeel/SKILL.md`、`knip.json`、`docs/01-guide/development.md`），不引用行號。
- build-1 的重量若這次找得到 import，代表 knip 已修好，條目不該再是 Blocked — Task 3 — 第 2 步先看輸出，不是 `(no imports found)` 就停下回報，不執行第 3、4 步。
- 兩組若同時關條目會互相踩 sha — 不會：本組只動 `phone-html-*`、`skills-*`、`build-1`/`build-17`，與其他組的檔無交集。

## Task 1: phone-html-1 轉成「station 轉發 gate 頁」的 Ready 條目

**Files:**
- Modify: `docs/90-agent/todo/phone-html-1.md` — 以 `todo.js done` 關成 abandoned（被新條目取代），不手改
- Modify: `docs/90-agent/todo/phone-html-2.md` — 由 `todo.js new` 新開的 Ready 條目（id 以實際印出為準）

**Interfaces:**
- Consumes: none
- Produces: 一條 `state: ready`、label `phone-html` 的條目，供後續 patrol 當規格；舊條目 `phone-html-1` 變 `done`

**Dispatch:** in-session — 兩條純 `todo.js` 命令，全文已在本計畫，派出去只多一次讀取；沒有程式碼可寫。

- [ ] **Step 1: 確認舊條目還開著、新 id 還沒被用**

```
node F:/ymlab/fankeel-dist/scripts/todo.js list | grep phone-html
```

預期只看到 `decision phone-html-1 — …`，沒有 `phone-html-2`。

- [ ] **Step 2: 開新的 Ready 條目**

```
node F:/ymlab/fankeel-dist/scripts/todo.js new --label phone-html --title "station 轉發 gate 頁" --state ready --link scripts/station.js --description "手機經已配對連線開 gate 的 HTML 頁：station 新增路由轉發 .fankeel/build/** 的頁面與樣式表，gate 與聊天裡的 127.0.0.1 連結改寫成該路由" --body "來源：phone-html-1（手機點 gate 或聊天裡的 127.0.0.1 mockup 連結是死連結）。2026-11-07 第二輪 TODO 盤點的 survey gate 上，使用者裁定「經 station 轉發」：由 station 代為提供 gate 產生的 HTML，手機走已配對的連線開，並拆成這個新任務；舊條目因此關閉。現況：手機關卡分頁只顯示 mockup 截圖 PNG，即時頁由 tune.js 在 127.0.0.1 提供，只限 loopback，scripts/station.js 的 remote.policy 會拒絕 tailnet 上的 loopback-only 路由。要變成：station 新增一條路由，提供該 session 的 .fankeel/build/** HTML 與它連到的專案樣式表，remote.policy 只對已配對裝置放行；手機聊天與關卡把 127.0.0.1 的 build 連結改寫成該路由，並附在手機開的按鈕。仍待設計時決定：tune overlay 在手機上可用還是僅檢視。完成標準：已配對手機經 tailnet 點關卡中的 mockup 連結，開出有樣式的頁面且每個樣式表都回 200；未配對的請求被拒；有測試涵蓋 policy 與連結改寫。"
```

預期印出 `fankeel todo: docs/90-agent/todo/phone-html-2.md`。若被 docs-check 拒絕，照它列出的項目修正 body 再重跑，舊條目此時尚未動。

- [ ] **Step 3: 關掉舊條目**

```
node F:/ymlab/fankeel-dist/scripts/todo.js done phone-html-1 --sha "$(git rev-parse --short HEAD)" --disposition abandoned --record "使用者在 2026-11-07 的 survey gate 裁定經 station 轉發，這條決定條目因此由新的 Ready 條目 phone-html-2 取代，不再單獨留著。" --commits "$(git rev-parse --short HEAD)"
```

預期印出 `fankeel todo: closed docs/90-agent/todo/phone-html-1.md`。

- [ ] **Step 4: 核對**

```
node F:/ymlab/fankeel-dist/scripts/todo.js list | grep phone-html
node F:/ymlab/fankeel-dist/scripts/todo-check.js
```

預期 list 只剩 `ready phone-html-2 — station 轉發 gate 頁`，todo-check 無失敗行。

## Task 2: skills-6 轉成「主 skill 瘦身詳細設計」的 Ready 條目

**Files:**
- Modify: `docs/90-agent/todo/skills-6.md` — 以 `todo.js done` 關成 abandoned（被新條目取代），不手改
- Modify: `docs/90-agent/todo/skills-8.md` — 由 `todo.js new` 新開的 Ready 條目（id 以實際印出為準）

**Interfaces:**
- Consumes: none
- Produces: 一條 `state: ready`、label `skills` 的 architectural 條目；舊條目 `skills-6` 變 `done`

**Dispatch:** in-session — 同 Task 1：純 `todo.js` 命令，全文已寫在計畫裡。

- [ ] **Step 1: 確認舊條目還開著、新 id 還沒被用**

```
node F:/ymlab/fankeel-dist/scripts/todo.js list | grep skills
```

預期看到 `decision skills-6 — …`，沒有 `skills-8`（skills-7 是既有條目，不是本任務的）。

- [ ] **Step 2: 開新的 Ready 條目**

```
node F:/ymlab/fankeel-dist/scripts/todo.js new --label skills --title "主 skill 瘦身詳細設計" --state ready --link skills/fankeel/SKILL.md --description "依 2026-11-04 slim-core-concepts judgement 逐條決定哪些規則改由程式碼承載，作為 architectural 任務；目標是把主 skill 從 44100 上限再往 30000 壓" --body "來源：skills-6（skill-slim 計畫在 tests/skill-size.test.js 把 skills/fankeel/SKILL.md 的上限釘在量到的 44100，原定的 30000 沒達成，保留清單約 31.4k、Subagents 段約 9.3k，再壓就得刪保留下來的規則）。2026-11-07 第二輪 TODO 盤點的 survey gate 上，使用者裁定「另開詳細設計任務」，舊條目因此關閉。要變成：一個 architectural 任務，從 docs/90-agent/judgements/2026-11-04-slim-core-concepts.md 逐條讀過每條規則與它現有的程式碼載體，決定哪些規則可以改由程式碼（lib/stages.js 的注入、script 的檢查或拒絕、測試）承載而從主 skill 拿掉，哪些段落可以拆到 reference；每一條都要在設計裡有「搬／留」的結論與理由。做法是先走 survey、design，產出設計文件，再依設計 plan 與 build，不在這一條裡直接刪字。完成標準：設計文件對 judgement 的每條規則都有處置；採納的搬移落地後 tests/skill-size.test.js 的上限降到新量到的位元組數，且被搬走的規則在程式碼或測試裡仍有載體。"
```

預期印出 `fankeel todo: docs/90-agent/todo/skills-8.md`。

- [ ] **Step 3: 關掉舊條目**

```
node F:/ymlab/fankeel-dist/scripts/todo.js done skills-6 --sha "$(git rev-parse --short HEAD)" --disposition abandoned --record "使用者在 2026-11-07 的 survey gate 裁定另開詳細設計任務，這條決定條目因此由新的 Ready 條目 skills-8 取代，不再單獨留著。" --commits "$(git rev-parse --short HEAD)"
```

預期印出 `fankeel todo: closed docs/90-agent/todo/skills-6.md`。

- [ ] **Step 4: 核對**

```
node F:/ymlab/fankeel-dist/scripts/todo.js list | grep skills
node F:/ymlab/fankeel-dist/scripts/todo-check.js
```

預期 list 有 `ready skills-8 — 主 skill 瘦身詳細設計`、沒有 `skills-6`，todo-check 無失敗行。

## Task 3: build-1 重量 knip 並重蓋日期

**Files:**
- Modify: `docs/90-agent/todo/build-1.md` — 以 `todo.js done --disposition measured-no-change` 關檔，不手改
- Modify: `docs/90-agent/todo/build-17.md` — 由 `todo.js new` 開的 Blocked 條目，帶今天的 stamp（id 以實際印出為準）

**Interfaces:**
- Consumes: none
- Produces: 一條 `state: blocked`、`group: knip 認得 CJS namespace`、`timing: upstream: knip 認得 CJS namespace property access`、`stamp: 2026-11-07` 的條目，body 含全部歷次重測加上今天這一次

**Dispatch:** in-session — 一條 `npx` 重量加兩條 `todo.js` 命令，結果決定要不要繼續，由跑它的人當場判斷。

- [ ] **Step 1: 確認 knip 最新版**

```
npm view knip version
```

survey 當時是 6.44.1。若印出更新的版本，下面所有 `6.44.1` 換成該版本號（命令與 body 都換）。

- [ ] **Step 2: 重量**

```
npx knip@6.44.1 --trace-export clearBadge
```

預期輸出含 `(no imports found)`。若不是（找得到 import），代表 knip 已修好：停在這裡，不做第 3、4 步，回報輸出，由 controller 改走解封流程（打開 `knip.json` 的 exports 一格）。

- [ ] **Step 3: 開新的 Blocked 條目（舊歷史全文加今天這一次）**

```
node F:/ymlab/fankeel-dist/scripts/todo.js new --label build --title "knip unused exports 未開" --state blocked --link docs/01-guide/development.md --group "knip 認得 CJS namespace" --timing "upstream: knip 認得 CJS namespace property access" --stamp 2026-11-07 --description "knip 的 unused exports 一格關著：6.44.1 仍認不得 CJS namespace 取用（clearBadge 追不到，11-07 重跑），開著回 196 個假陽性（6.39.0，10-01） — [docs/development.md](docs/01-guide/development.md)." --body "來源：3dc97182（2026-09-13）寫下 knip.json 時，unused files 已解，剩 unused exports 一格因 knip 不認 CJS namespace 取用而關著；74e03177（2026-10-01）用 6.39.0 重測，clearBadge 仍追不到，開著回 196 個假陽性。2026-10-07 的盤點用 6.40.0 重跑 knip --trace-export clearBadge，仍是 (no imports found)。2026-10-10 的盤點用 6.41.0 重跑 npx knip@6.41.0 --trace-export clearBadge，仍是 (no imports found)。2026-10-14 的盤點查 npm view knip version，仍是 6.41.0，沒有新版可試。2026-10-19 用 6.42.0、2026-10-21 用 6.42.1、2026-10-26 用 6.43.0、2026-10-30 用 6.44.0、2026-11-01 用 6.44.1 重跑同一條 trace-export，都是 (no imports found)。2026-11-07 的盤點查 npm view knip version，最新仍是 6.44.1，與 11-01 重跑的是同一版，再用 npx knip@6.44.1 --trace-export clearBadge 量一次，仍是 (no imports found)；本條目因此是把 11-01 的結果在今天再確認一次並重蓋日期，沒有新版可試，仍關著。

要做成：等 knip 認得 CJS namespace property access 的版本出來，把 knip.json 的 exports 一格打開。

完成條件：knip --trace-export clearBadge 找得到 import，knip --include exports 只剩真的未用 export，並更新 docs/01-guide/development.md 的 knip 一節。"
```

預期印出 `fankeel todo: docs/90-agent/todo/build-17.md`（號碼以印出為準）。若 Step 1 的版本不是 6.44.1，body 中「最新仍是 6.44.1」與「同一版」兩句要改成新版號與「新版」的說法，並維持結果與 Step 2 一致。

- [ ] **Step 4: 關掉舊條目**

```
node F:/ymlab/fankeel-dist/scripts/todo.js done build-1 --sha "$(git rev-parse --short HEAD)" --disposition measured-no-change --record "2026-11-07 的盤點重量 knip 6.44.1，clearBadge 仍追不到；條目以新的 Blocked 條目 build-17 接續並重蓋日期，原條目關閉，不改現況。" --commits "$(git rev-parse --short HEAD)"
```

預期印出 `fankeel todo: closed docs/90-agent/todo/build-1.md`。

- [ ] **Step 5: 核對**

```
node F:/ymlab/fankeel-dist/scripts/todo.js list | grep "build-1[^0-9]\|build-17"
node F:/ymlab/fankeel-dist/scripts/todo-check.js
```

預期只剩 `blocked build-17 — knip unused exports 未開`，沒有 `build-1 `，todo-check 無失敗行。

## Coverage

| promise | task |
|---|---|
| phone-html-1 — 手機開 gate 的 HTML 頁，範圍過大；needs the user（gate 第 3 題） | Task 1 |
| skills-6 — 主 skill 壓到 30000 需先討論哪些規則改由程式碼承載；needs the user（gate 第 4 題） | Task 2 |
| build-1 — knip 現在最新是 6.44.1，條目最後一次重測是 6.41.0，可重量一次；do now（只量，仍關著） | Task 3 |
| decision 條目：away-3、phone-html-1、skills-6、guard-5 見上。 | Task 1、Task 2（away-3 見 H 組、guard-5 見 A 組） |
