---
status: decision
last_verified: 2026-11-19
---

# TODO 全表盤點（11-19）：等子喚醒改由主控派出，外加 13 條 station、文件與寫法的小改

一句話：這輪把 stage agent 等子 agent 的做法改成「寫成待派清單交回、主控派出並等齊」，並把其餘 13 條 do now 排成八組 23 個任務；使用者在 plan gate 交棒，之後每個 gate 都由交棒代答選 Recommended，verify 退回 build 一次修 render 選擇器。

任務紀錄在 2026-11 月紀錄（`docs/90-agent/records/2026-11.md`，本任務一節）。計畫封存在 `docs/99-archive/2026-11-19-todo-patrol-index.md` 與同日的八份分組計畫。

## 做了什麼

- 等子喚醒：stage agent 要等的 fan-out 用 `scripts/fanout.js write --agents` 寫成 items 檔、帶 `fanout:` 行交回；`scripts/await.js` 讀到後印派出行，`--resume` 照 workflow 的同一條路決定喚醒原 brain 或換新的；`lib/handoff.js` 多了 `fanoutOf`；`agents/fankeel-brain.md` 與 `lib/children.js` 的拒絕文字指向這條路（cache-3 的程式那半）。
- station 共用 helper：`station-ui/src/lib/format.ts` 收 `dur`、`median`、`toneOf`；Now、Mobile、Session、Projects 改用它，四份手寫時長與三份 median 收成一份（station-107）。
- 額度色調：手機與桌面用同一個 `toneOf`，門檻照使用者選的桌面 20/50（station-104）。
- 停止鈕：Mobile 與 Session 收到 403、409 時顯示中文說明，不再接英文 reason（station-106）。
- 死程式碼：拿掉 `OldKey`、`spendToday`、`Weekly`、`List.tsx` 沒人用的 export，`live.ts` 的 `groupsOf`、`acctNames`（station-108，build 收尾時已結案）。
- UI 小修：Button 最小尺寸與 Docs 搜尋框的 focus-visible、Spend 兩種連結都帶 title、四個 CSS 的死 class 清到 0（station-ui-1、station-ui-2、css-1）。
- 專案頁 chip 不再寫「Blocked N 天」，改成「卡住」（station-ui-3）。
- 手機頁：底部分頁欄距 8px、加照片的 file input 蓋滿 44px label；`assets/station-v2/` 重 build。
- 文件：`docs/90-agent/reference/station.md` 的引用行號對齊，docs-check 不再報（docs-20）；`docs/01-guide/troubleshooting.md` 寫明兩條 @slow 測試偶發紅是負載（test-27）。
- 報告寫法：`.fankeel/prose.md` 改寫成使用者挑的乙，判決檔記下挑選（prose-1 的一半）。
- render 設定：`.fankeel/render.json` 的 m-attach、m-undo、m-away、m-away-long 換成現在頁面的選擇器，m-gate-plan 刪掉；`tests/fixtures/mobile-station.js` 多了 `--no-local`。

## 沒做什麼

- 手機頁重判（render-8、G 組 0 of 3）：第二輪 verify 拍到全部格子，但判決是 fix——m-away-long 的 `.m-away-sum`（`station-ui/src/components/Mobile.css:82`）沒有 `overflow-wrap`，Windows 路徑把頁面撐寬；`button.m-row` 之間只有 4px；m-away 總覽讀 `/station/phone.json` 回 404。
- 兩個核可的刪除沒做：`station-ui/src/render-main.tsx` 與 `station-ui/vite.render.config.ts` 被守衛擋下（沒列進 `preanswer.deletes`），主樹 `tsc` 仍因 render-main.tsx:19 失敗（station-105 維持開放）。
- `prose.style: custom` 沒設：守衛擋下對 `.fankeel/profile.json` 的修改，要使用者自己跑 `node scripts/task.js profile set prose.style custom`（prose-1 維持開放）。
- cache-3 的完成條件要上線後在新 session 上量 `conversation.js --rewrites`，這輪量不到，維持開放。
- sessions 頁的「N 時 M 分」從沒在畫面上看到；session 停了卡片沒收時顯示「停了 —」，另開 station-109。
- 新開的 TODO：TodoPanel 仍寫「Blocked」（station-ui-6）、B1 留下兩行 re-export（station-ui-7）、手機 radio 20x20（station-ui-8）、桌面點擊區 24–38px（station-ui-9）、Pane 拿掉 main 列的模型名（pane-29）、Pane 遠端 chip 按了沒反應（pane-30）。

## 過程中的事

- 第一個 build brain 做完 A、B1 就停了，主控另派第二個接手其餘六組；B2 Task 3 與 Task 2 在 `Mobile.test.tsx` 撞到，重派在新的 HEAD 上做。
- 四台 render 伺服器裡的三個 fixture 閒置 10 分鐘會自己結束，主控改用 `--idle 60` 重開兩次；啟動伺服器在交棒下會被排隊，這輪是使用者在對話裡兩次選了「現在開」。
- G Task 2 順手修了底部分頁間距，這項本來約好留給 station 版面重新設計；主控請審查對照索引，最後保留這筆改動。
- 快速套件最後是 7199 過；仍紅的 `contract`、`seen` 兩條，失敗訊息都點名使用者自己未追蹤的 `docs/90-agent/reference/tiktok-sources.md`，沒有把檔移開重跑對照。
