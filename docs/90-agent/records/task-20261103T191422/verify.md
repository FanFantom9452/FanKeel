# Verify：手機頁緊湊化——測試全過，但「延後送出」有兩個會靜默丟答案的缺陷，建議退回 build

結論：快速測試與版面都沒問題，但對抗審查找到兩處我親自打開程式碼確認過的缺陷。答案在送出前的 5 秒只存在記憶體裡，兩種情況下會被無聲丟掉，所以不建議直接 land。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session eaa7d23f-79c5-46b8-b53a-2b40ad703ec9 --fast
suite: 6328 pass, 0 fail @ 9aa1fee8

$ node F:/ymlab/fankeel-dist/scripts/ledger.js --plan docs/90-agent/plans/2026-11-04-mobile-compact.md ranges
1 3c5d30a5..a2766ee0 / 2 a2766ee0..a2257714 — 兩列不重疊

$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
（只剩他處既有的 moved/gone/long-sentence/bare-code；沒有指向 mobile 頁或 station.md 的項目）
```

- 快速測試 6328 通過、0 失敗 — held（這是 fast 紀錄，land 會跑完整套件）
- 版面對照 mockup — held，但範圍有限：render reviewer 判 ship，檢查了 m-home、m-ask、m-rc 等 11 個區塊（只有 guest 角色、412x900）；答題面板 m-ask-sheet、復原提示 m-undo、空的「等你」狀態、詳情頁 m-detail-* 沒有截圖（沒有 --act 步驟檔，詳情頁不在 render.json），未驗證
- 保留期間清單不刷新（build 的疑點）— held：`patchList` 在 `st.ui.gate || st.ui.undo` 時直接 return（mobile.js:1692），所以不會重新顯示未送出的 gate
- 保留期間輪詢失敗仍會送出答案 — did not hold：`load()` 失敗呼叫 `offline()`（mobile.js:1570）把 `st.ui` 換成 `{mode:'off'}`，下一次 tick 執行 `st.ui.undo.s = h.left`（約 1864）會丟 TypeError，計時鏈中斷，`send()` 永遠不跑，使用者也看不到任何提示；401 重新配對（約 1770）同理
- 兩個 gate 連續回答 — did not hold：`answer()` 直接覆寫 `st.held`（約 1855），第一個答案的計時器看到 `st.held !== h` 就退出，第一個答案不會送出也無法復原
- 拒絕或失敗時 `reopen` 路徑有測試 — did not hold：`tests/station-mobile-compact-flow.test.js:122-149` 只測 201 與復原；刪掉 `reopen` 套件仍全綠
- 復原或失敗後選項還原 — 未承諾：`reopen`/復原只重開預設面板，已選項與「其他」文字會遺失；設計沒有承諾還原，僅屬行為提醒
- docs: none（station.md 的新段落與行號 build 已修正）
- fixed here: none（沒有 docs-only 修正，無 commit 檔）
- adversary: 上述兩個靜默丟答案的缺陷與缺少 reopen 失敗測試 → build（一個 sonnet 對抗審查、一個 sonnet render reviewer；未再派 opus 確認者，因為我已親自打開 mobile.js:1570、1692、1770 確認缺陷一的成因）。另外它指出 review-1.txt/review-2.txt 其實是實作回報而非審查輸出，且它沒有開啟 subagents 逐字稿，所以「審查有跑」我也沒有獨立確認。

沒能檢查的：答題面板、復原提示、空狀態的真實截圖；詳情頁；非 guest 角色；完整（非 fast）套件。

reads:
assets/station/mobile.js — answer/send/reopen（約 1840-1895）、offline（1570）、patchList（1690）、undo 處理（1988）
tests/station-mobile-compact-flow.test.js — 122-149 行，補 reopen 失敗與輪詢失敗的測試
.fankeel/build/task-20261103T191422/verify.md — 本報告

```json gate
{"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : 修改 mobile 手機頁畫面設計","options":[{"label":"Go to Land","description":"接受現狀直接 land：快速測試 6328 通過、版面 ship，但答案在 5 秒內遇到離線或連答兩題會無聲遺失，且 reopen 失敗路徑無測試。"},{"label":"Back to Build (Recommended)","description":"修兩個會靜默丟答案的缺陷（保留期間輪詢失敗使計時中斷、連續回答兩個 gate 覆寫前一個），並補 reopen 失敗路徑的測試；這是 land 前該做的。"},{"label":"Stay in Verify","description":"先留在驗證：補一份 --act 步驟檔，替答題面板與復原提示拍真實截圖。"},{"label":"暫停","description":"先停在這裡，之後再決定。"}],"multiSelect":false}],"next":"退回 build 修延後送出的兩個丟答案缺陷並補測試"}
```
