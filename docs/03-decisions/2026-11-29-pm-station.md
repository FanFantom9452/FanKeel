---
status: decision
last_verified: 2026-11-29
---

# PM 視角的 station：左側分頁外框，一條需求線 R1 → 元件 → 任務 → 程式碼 → 證據（11-29）

一句話：station 的 /v3 改成給一個人管很多專案的 PM 外框：左側分頁列出任務、需求、Commit、證據、花費與專案。每個任務都有一條需求線，從 design 寫下的 R 編號一路接到 plan 任務、commit、證據，缺的那一站標紅。

設計在 [../99-archive/2026-11-28-pm-station-design.md](../99-archive/2026-11-28-pm-station-design.md)，計畫索引在 [../99-archive/2026-11-28-pm-station-index.md](../99-archive/2026-11-28-pm-station-index.md)。

## 決定

- design 的每條承諾以 `R<n>` 開頭。plan 的 `## Coverage` 改成 `| R | promise | task |`，每個任務寫 `**Covers:**`，`ledger.js lint` 擋缺的那邊。
- `commit.js --req R1,R3` 寫 `Fankeel-Req` trailer。`ledger.js complete` 對有 `Covers:` 的任務要 `--range`。verify 的證據列多一欄 `R`。
- `lib/thread.js` 讀檔組出一個任務的需求線，不寫檔、不留快取。每條 R 最多列 20 個 commit、20 列證據，多的只給數量。
- 新路由：`/station/v3/tasks`、`/station/v3/threads`、`/station/v3/s/<id>/thread`、`/station/v3/s/<id>/report?stage=`。
- `/v3#/`、`/v3#/task/<id>`、`/v3#/gate/<id>` 都開進 PM 外框。v2 留在 `/v2`。
- 寬度 305 時，分頁移到底部，表格變卡片，詳情開成全頁。

## 為什麼

- 使用者一個人跑很多專案的任務，自己當 PM。最想一眼看出「這個任務答應了什麼、做到哪、證據在哪」。
- 改之前，鏈子每一站都斷：承諾沒有編號，Coverage 用引文對，commit 只帶 task，證據列沒有對到哪一條。
- 需求線每次讀的時候現組，不另存一份會過期的索引，因為 spec、plan、ledger、git 已經是記錄本身。
- verify 第一輪打回 R17，因為 305 寬的三處 CSS 沒有會失敗的測試；`lib/thread.js:111` 也留了一個存活的突變。退回 build 補齊後，第二輪 verify 成立。

## 放棄了什麼

- 在舊 v3 首頁與任務頁上加欄位：那樣要在三個頁面重複放需求線，所以改成一個外框。
- 舊的 v3 閘門頁不再從 `#/gate/<id>` 進。main 同時落地的 html 報告渲染器，因此目前在 PM 詳情裡看不到。TODO「PM 詳情｜全文沒渲染表格」接著做，PM 詳情的全文暫時是純文字。
- 團隊、指派、提醒、權限，以及在 station 上改需求，都不在範圍內，因為使用者只有一個人，而 R 編號只由 design 與 plan 寫。
