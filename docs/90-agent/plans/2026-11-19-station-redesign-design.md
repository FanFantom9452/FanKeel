---
status: design-intent
---

# station 版面重新設計與檔案檢視 — design

任務：TODO 全表盤點 + station 版面重新設計（從手機 /m 開始），task-20261119T031644。
情境、流程表與每個畫面看到什麼：`.fankeel/build/task-20261119T031644/design.md`（`## Situation`、`## Situation — 桌面 station 與檔案檢視`、`## Screens`、`## Flows`、`### 桌面流程`）。
核准的 mockup：

- 手機 /m：`.fankeel/build/2026-11-19-m-redesign/mockup.html`、`mockup-D6.html`
- 桌面：`.fankeel/build/2026-11-19-station-desktop/mockup.html`（外框＋檔案頁）、`mockup-F6.html`（改的檔）、`mockup-F9.html`（現在）

使用者原話：「APP 設計應該都是收闔 滑動操作等等 … 不要單個畫面 顯示太多」「希望 STATION 可以滿足大部分需求 甚至是 取代 IDE 可以查看檔案」「手機只能看 不能改」「我們這個不能太卡」。

## 1. 手機 /m

- 分頁只剩「現在」「完成」兩個，可以左右滑；原「等你」的 gate 卡放在「現在」最上面，打開不用捲就看得到第一張。
- session 列預設收闔，點開才顯示站別、最近一句、卡住原因。
- 額度是頁頂一條，點開看 5 小時與週的細節和重置時間。
- 遠端、composer、停止合成每個 session 的底部動作面板；沒接上時送出會先接上；停止要按兩次。
- `.m-rows` 列間距 16px；`.m-away-sum` 在 305px 寬時換行不破版。
- 「完成」分頁照現狀保留。

## 2. 桌面外框與「現在」

- 左側導覽六項：現在、Sessions、檔案、專案、花費、文件；頂列「N 個在等你」chip 打開最早那個 gate，⌘K、設定照舊。
- 「現在」拿掉卡你／額度／進度三張分段卡，由上到下是 gate 卡（選項直接列出、可在卡上送出；超過 2 個時第 3 個起收成一行，一個 gate 多題時一次顯示一題）、在跑的 session、額度條。
- Sessions、專案、花費、文件、設定、Gate 頁照現狀，只換進新外框；設定頁補上 `design.phone`。

## 3. 檔案檢視（新子系統）

- 檔案頁：左欄專案切換、檔案樹（git 狀態 M/A/?、被在跑 session 宣告的小標）、搜尋（檔名與內容）；右欄路徑、git 狀態、宣告者、內容（行號、語法上色），可切「內容 / diff（對 HEAD）」。
- 編輯：「編輯」→ 改 → Ctrl+S 存檔，顯示「已存 HH:MM」；檔被另一個在跑 session 宣告時，存前警告並寫出那個任務名。
- Session 詳細加「改的檔」分頁：這個任務改過的檔（路徑、+/−、最後改的時間），diff 對任務開始時的 commit；點一個檔右邊出 diff，可跳到檔案頁。
- 手機唯讀看檔：動作面板「看改的檔」→ 清單 → 全螢幕看檔（換行、行號可關、內容 / 改動、下載）；超過大小上限或二進位只給大小與下載；沒有編輯。
- 讀檔、下載只允許 git 追蹤的檔、不能有 `..`、有大小上限，比照 `scripts/docs-health.js:80` 的 readDoc；寫檔的路由放進 `lib/remote.js` 的 LOCAL 集合，配對手機一律 403。

## 4. 效能

- 不加 Electron；編輯器（CodeMirror 6）用動態 import 拆成獨立 chunk，只在檔案頁載入。
- 檔案樹、內容、diff 用虛擬捲動；檔案內容按需要一次抓一個檔，不放進每 3 秒重抓的 station-data。
- 預算：其他頁的 app.js 不比 801,766 bytes 大超過 5%；打開 5000 行的檔到看到內容 < 300 ms；捲動時長任務 < 50 ms（各五次取中位數）。

## 5. 同一任務的 Ready 與待決定

- group 報告檔名帶上計畫名，兩個平行組的報告不再互蓋（`lib/handoff.js:158`、`lib/render.js:757`、`skills/fankeel-build/SKILL.md:250`）。
- Pane 遠端 chip 被拒時，畫面顯示原因（`hooks/pane.ts:755`）。
- users.md 加 `nature: tool, app` 與 `## Screens`。
- 重建 `assets/station-v2/`，新 bundle 上重拍 station 各頁。
- Pane 的六個 tab 與 hover 在 Desktop 實機由使用者在 verify 點一次。
