---
status: design-intent
---

# station 版面重新設計與檔案檢視 — design

任務：TODO 全表盤點 + station 版面重新設計（從手機 /m 開始），task-20261119T031644。
情境、流程與決定經過：`.fankeel/build/task-20261119T031644/design.md`（`## Situation`、`## Screens`、`## 方向定案`、`## 資料缺口`）；遺漏盤點：`missing-features.md`（同資料夾）。
判決：`docs/90-agent/judgements/2026-11-19-station-desktop-ia.md`（四頁架構）、`docs/90-agent/judgements/2026-11-19-station-profile-prefs.md`（偏好＝就地改、存回 profile；這輪只做面板選單）。

核准的 mockup（`.fankeel/build/`）：

- 桌面 現在／工作：`2026-11-19-station-concepts/synthesis.html`
- 桌面 檔案：`2026-11-19-station-desktop/mockup.html`、`mockup-F6.html`
- 桌面 回顧：`2026-11-19-station-concepts/review-final.html`（子分頁 花費 的來源：`spend.html`）
- 外框比較：`2026-11-19-station-concepts/sidebar.html`（選 V4）
- 手機：`2026-11-19-m-redesign/mockup.html`、`mockup-D6.html`

使用者原話：「APP 設計應該都是收闔 滑動操作等等 … 不要單個畫面 顯示太多」「希望 STATION 可以滿足大部分需求 甚至是 取代 IDE 可以查看檔案」「手機只能看 不能改」「我們這個不能太卡」「盡可能減少顯示文字 盡可能使用 SVG」「這個數據 對我來說非常重要 因為之後我們才可以做 跨版本 跨任務 比較 到底好不好」「我原本想要設計成專業的平台的感覺」。

## 1. 外框（V4）

- 頂列滿寬：專案切換、四個分頁 現在／工作／檔案／回顧（目前那頁底線 2px）、右側 ⌘K、鈴鐺「N 個在等你」、偏好齒輪。沒有左側導覽欄。
- 舊 8 頁的去處：now、gate → 現在＋工作 › Gate 分頁；sessions、session → 工作；projects → 頂列專案切換＋工作左欄 TODO；spend → 回顧 › 花費；docs → 檔案（文件＝已算繪檢視）＋回顧（文件健康、週報）；settings → 偏好（這輪照舊頁搬進外框）。

## 2. 現在

- 由上到下：gate 卡（選項直接送、展開進工作 › Gate）、撞檔、停了沒收（清掉可復原）、在跑的 session 一行一個（附今日花費占比條）、各帳號 5h／7d 額度環（重置前會用完才上色）、今日落地（件數、每件 $）。
- 每個數字都是連結，點進對應的詳細層。

## 3. 工作

- 左欄 Sessions／TODO 切換；中央任務卡（任務、站別點、卡在哪、開始、耗時、$ 與占今日／本週、改的檔數、各站 gate 紀錄、「在 Desktop 開對話」）。
- 中央分頁：diff、Gate（站報告、選項 1–9、自由輸入＋麥克風、Ctrl+Enter、送出可復原、背景工作、白板）、派工（依 $ 排、最貴標亮、展開看 prompt 與步驟）、經過（時間軸＋攔截）、對話。
- 右側改的檔抽屜：檔、+/−、點檔開 diff 分頁、「到檔案頁」。
- 面板選單：移到左／右／下、隱藏、放回預設位置；分隔線可拖；位置自動記住（寫 profile 機器層 `ui.*`，寬度只記 localStorage）。

## 4. 檔案（新子系統）

- 左側四種檢視：改動（工作區 vs HEAD、某 session、某 commit）／只看檔案（最近開過）／路徑（目前檔＋上層資料夾）／完整樹；搜尋檔名與內容。
- 右側內容：行號、語法上色、內容／diff 切換、上下一處改動。
- 編輯：「編輯」→ 改 → Ctrl+S 存檔；檔被另一個在跑 session 宣告時存前警告。
- 讀檔只許 git 追蹤的檔、不能有 `..`、有大小上限（比照 `scripts/docs-health.js:80` readDoc）；寫檔路由放進 `lib/remote.js` 的 LOCAL，配對手機一律 403。
- 手機：session 頁「改過 N 檔」→ 清單 → 全螢幕唯讀看檔（內容／改動、行號、下載）；沒有編輯。

## 5. 回顧

- 一頁四個子分頁，共用期間與版本段篩選：總覽（大數字＋主曲線＋自動結論，每句附 n、連到證據）／儀表板（面板格、發版標記、共用十字線）／探索（指標×拆分×篩選×比較、存成報表，例「哪種 agent 最貴」）／花費（舊花費頁全部圖＋組成往下點 全部›任務›站›agent）。
- 同一指標全頁一種算法（中位數或平均擇一，寫在指標說明）。
- 以任務為單位彙總（同任務多個 session 合為一筆）；版本日期取 `chore: 0.x.0 -` commit。

## 6. 資料要先補

- registry `spend` 補 agent 類型與每次派工的花費（今天只在 transcript 裡，`lib/usage.js:510`、`:539`）；transcript 不在就算不出，跨版本比較要靠它。
- 未收集的指標（verify 失敗、審查退回重做、改了幾行）先在畫面上標「未收集」；任務類別、gate 退回理由、改檔數由「補派工量測」任務補，plan 時對齊不重做。

## 7. 手機 /m

- 分頁只剩「現在」「完成」；gate 卡在現在最上面，點卡進該 session 的聊天；session 列點進完整 session 頁；額度移到頁頂一條點開；自由輸入都有麥克風；停止要按兩次。
- `.m-rows` 列間距 16px；`.m-away-sum` 在 305px 寬時換行不破版。

## 8. 效能

- 不加 Electron；CodeMirror 6 與回顧圖表各自動態 import，只在用到的分頁載入。
- 檔案樹、內容、diff、長表用虛擬捲動；檔案內容按需一次抓一個，不進每 3 秒重抓的 station-data。
- 預算：其他頁 app.js 不比 801,766 bytes 大超過 5%；打開 5000 行的檔到看到內容 < 300 ms；捲動長任務 < 50 ms（各五次取中位數）。

## 9. 同一任務的 Ready 與延後

- group 報告檔名帶計畫名，平行組不再互蓋（`lib/handoff.js:158`、`lib/render.js:757`、`skills/fankeel-build/SKILL.md:250`）。
- Pane 遠端 chip 被拒時顯示原因（`hooks/pane.ts:755`）。
- users.md 加 `nature: tool, app` 與 `## Screens`；設定頁補 `design.phone`。
- 重建 `assets/station-v2/`，新 bundle 上重拍 station 各頁；Pane 六個 tab 與 hover 由使用者在 verify 點一次。
- 延後：偏好設定頁（十項 `ui.*` 總表）、習慣統計、手機推播、`POST /profile` 依裝置限制可寫的鍵（判決 profile-prefs §4 的風險，記 TODO）。
