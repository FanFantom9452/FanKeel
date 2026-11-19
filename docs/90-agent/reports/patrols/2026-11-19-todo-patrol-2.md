---
status: decision
last_verified: 2026-11-19
---

# TODO 全表盤點第二輪（11-19）：Pane、station 小修、標題改 Fankeel、design 手機版面只問一次

一句話：這輪把 survey 判成 do now 的十條、你在 survey 關卡決定的三條，以及 plan 關卡判官判的三條回饋，拆成七組 18 個任務；你在 plan gate 交棒，之後每個 gate 都由交棒代答選 Recommended；程式都已 commit，但 station 頁面沒能在新 bundle 上重拍。

任務紀錄在 2026-11 月紀錄（`docs/90-agent/records/2026-11.md`，本任務一節）。判決在 `docs/90-agent/judgements/2026-11-19-patrol-user-feedback.md`。計畫封存在 `docs/99-archive/2026-11-19-todo-patrol-2-index.md` 與同日的七份分組計畫。

## 做了什麼

- Pane：Desktop Pane 不再畫 main 列（main · 模型 · effort），CLI statusline 保留（pane-29）；遠端 chip 被拒時跳 toast 說原因，主機沒有 `command.run` 時也不再讓 `claude plugin validate` 變紅（pane-30 的程式那半）。
- 手機 /m：分頁間距 8px、問答框選項 44px 點擊區（station-ui-4、station-ui-9）。
- 專案頁與 Sessions 頁：點擊區加大到 44px（station-ui-8）。
- Docs 搜尋列：專案名不再先被截（station-ui-5）。
- Sessions 頁：停了沒收的卡片在時鐘落後資料時也顯示時長，不再是「—」（station-109）。
- TODO 卡片與專案頁：「Blocked」改寫「卡住」（station-ui-6）。
- station 標題：品牌字從「測站」換成「Fankeel」，只換標題。
- `assets/station-v2/` 重 build；手機頁重判（render-8）拍了 28889、28891 兩台 fixture，新找到兩條：`.m-away-sum` 在 305 寬溢出（station-ui-10）、`button.m-row` 間距 4px（station-ui-11）。
- design：新的 `design.phone` 設定，每個專案只問一次手機版面，答案寫回，可以再打開；design 依它決定要不要畫手機框、載入 mobile-web 規則；design skill 大小上限照你選的調到 21100。
- design 補讀：design 階段發現 survey 沒讀到的地方，自己派 reader 補讀，記成 `read at design: <path>`，audit 的 `survey.js --miss` 不把它算成 survey 的漏。
- TODO：knip 6.46.1 重量（build-17）、關掉 station-ui-7、Trovara 試跑從 11-19 開始等到 11-26（foreign-1）；cache-2、cache-3、prose-1 移到 Blocked；test-19、station-103、chartroom-1、audit-1 重蓋日期，station-103 記下你說手機版很難用的原話與判官找到的原因。

## 沒做什麼

- B、C、F 三組的畫面沒在新 bundle 上判過：28888 是已安裝的 fankeel-dist，仍送舊 bundle（還寫「測站」），`station.js serve --port` 被忽略，開不出第二台。三份計畫的 ledger 停在「已 commit、未 complete」，記成 station-ui-12。
- Pane 的 Desktop 實機測試（遠端 chip 三態、六個 tab）要你親手做；pane-21、pane-30 維持開放，等你點過再關或改寫。
- `design.phone` 在 station 設定頁沒有開關，記成 station-ui-13。

## 過程中的事

- 七組裡六組同時跑；各組的回報都寫成 `build-g1.md`，D、A 的回報被 E、B 蓋掉，記成 build-20。
- station-ui 的 worktree 沒有 `node_modules`，F 組改在主樹做；B 組在 worktree 用 junction 接過去。
- 快速套件最後 7218 過、3 紅；三條紅燈（`contract`、`seen`、`pane`）都點名你未追蹤的 `docs/90-agent/reference/tiktok-sources.md` 與 `docs/90-agent/todo/.fankeel/`，沒有把檔移開重跑對照。
