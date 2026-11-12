---
status: decision
last_verified: 2026-11-13
---

# TODO 全表盤點（11-13）：七組 19 個任務，離開後不再卡住、開場分組列出 TODO、retro 看得到 cache 重寫、station 看得到 Pane

一句話：這輪把 Ready 與 Decision 的條目排成七組計畫共 19 個任務，程式全部做完並提交，十條 TODO 結案；使用者在 plan gate 交棒離開，所以不能啟動程式，五個任務的畫面判定沒有拿到，等它的三條 TODO 維持開放。

任務紀錄在 2026-11 月紀錄（`docs/90-agent/records/2026-11.md`，本任務一節）。計畫封存在 `docs/99-archive/2026-11-13-patrol-index.md` 與同日的七份分組計畫。

## 做了什麼

- 離開後的問題：交棒或 `task.js away` 之後，答不了的問題改成拒絕並要求自己選推薦選項、記進收工清單，不再把回合停住等人（away-12）。`docs/90-agent/reference/away-stops.md` 列出每一個停點。
- 開場：`orient.js` 的 `todo:` 區塊最後加一段「every entry, by heading:」，`/fankeel` 開場問「做哪個任務」之前先把條目分組列出來。這是使用者在這輪 survey 中途提出的要求，併進這次任務。
- ledger：`brief --prefix` 只取自己那份計畫的任務前文，不再印到別組的內容（ledger-1）。
- retro：`lib/rewrite.js` 從 transcript 讀出 cache 重寫倍數，`conversation.js --rewrites` 列出每個 agent 的重寫與原因，retro 列出 1.5 倍以上的重寫，retro-all 統計原因（retro-1）。
- station：`/v2` 和 `/`、`/f/` 一樣在程式過期時重啟（station-97）；Pane 把畫出的內容寫到 `.fankeel/build/pane/<session>.json`，session 頁多一張 Pane 卡，離開期間通過與停下的次數列在攔截旁邊（pane-20）。
- ERD：只看改到的表時，帶上有外鍵相連的相鄰表；開關對螢幕閱讀器說明自己（verify-9 的程式部分）。`lib/erd.js` 與 `lib/gatereport.js` 各有一個測試證明不開網路連線（audit-12 的程式部分）。
- 小補丁：docs-health 多一格 flows（docs-16）；`bench --cap` 的迴圈抽到 `lib/benchcap.js`，不用 claude 就能數（audit-7）；`record show` 印出任務卡路徑有測試（audit-8）；station-95、audit-9 結案。
- `.fankeel/render.json` 補上任務卡、流程圖、兩個 ERD 共四格，並有測試檢查格的形狀（audit-6 的程式部分）。
- verify 修了三頁仍寫舊行為的文件：`what-runs.md`、`layout.md`、`enforcement.md` 的 away 欄。

## 沒做什麼

- 畫面判定一個都沒拿到。fixture（28890）與 station（28888）不能啟動，所以 ERD 兩個任務、station 的 `/v2` 與 Pane 卡、`render.json` 的四格都沒有在真的頁面上看過；四格的選擇器沒有對照過活頁面。audit-6、audit-12、verify-9 因此維持開放，ledger 記為 G 組 1 of 3、B 組 1 of 3。
- 變異驗證跑了八筆，七筆讓測試轉紅。`scripts/bench.js:161` 把失敗訊息換成 null 後 43 個測試仍全過：把 `callError` 轉成「call N of M」停止訊息的那一行沒有測試。沒有回 build 補。
- 八筆變異不涵蓋全部分支：`hooks/gate.js` 的 `away-unanswered` 拒絕、Pane 卡的 `paneLoad` 讀取路徑都沒有變異過。
- `tests/away-sim.test.js` 沒有釘住 `awayVerdict`，是 `tests/away-stops.test.js` 釘住的。
- 快速套件有一個失敗：`a held port rejects well inside 60s and names EADDRINUSE`。單獨跑通過，測試綁的是 port 0，檔案在這次任務前就沒改過；沒有在舊提交上重現。
- `lib/rewrite.js` 在 bundle 2026-11-07-bae6cf91 把「等待使用者 gate 答案」算給上一輪只呼叫 SubagentHandback 的情形，可能歸因錯誤，沒有查。
- 三頁文件的新措辭取自 `away-stops.md`，fixer 沒有逐行對照 `hooks/gate.js` 與 `hooks/wrap-up.js`。
- land-16、phone-qr-1、station-96 需要使用者在場，這輪沒有排進計畫。

## 過程中的事

- 隔離 worktree 是從 `origin/main` 切的。交棒後 push 在排隊，`origin/main` 停在舊提交，所以 verify 第一次派的四個 mutator 全部拿到沒有這次程式的樹而拒絕。控制端另開了一個 HEAD 的 worktree（`.claude/worktrees/verify-mutate`）才跑成。
- C 組為了新段落把 `fankeel-retro-all` 的大小上限從 4700 調到 5300，這不在它的範圍內；改動先留在工作樹，land 時經交棒的推薦選項提交。
- A 組的開場規則讓 `skills/fankeel/SKILL.md` 超過 38200 上限，由 A 組刪字改回 38185，上限沒動。
- B 組一開始用 D 組的提交結掉 Pane 條目，後來改指到真正的提交。
