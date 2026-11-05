# Build 收尾報告

- lib/diagram/measure.js +1/-1 — 收尾時 fast suite 抓到 `LINE_HEIGHT` 匯出卻無人匯入，已從匯出拿掉。
- agents/fankeel-render-reviewer.md +1/-1 — 全分支審查指出 `svgText`、`svgOverlap` 沒說明是否影響判定；補上「只是註記，不決定 disposition」。
- docs/README.md +2 — 新決策頁 `2026-11-06-diagram-guarantees.md` 補上索引（表列與清單各一）。這個檔案還有鄰居未提交的 59、60 兩列，我沒有動，也沒有納入 commit；索引兩行仍未提交，留給 land 一併處理。

done: 4 of 4 — ledger（`ledger.js show`）。收尾修正已提交，範圍 49d41067..5bad9a24。
docs-check: 本次相關頁面無新發現；全庫既有的 7 項（如 `docs/README.md:414` 的 `scripts/tour-record.js`）不是本次造成，未動。
suite: 第一次 6480 通過、1 失敗（上述 `LINE_HEIGHT`），修正後 6481 通過、0 失敗（`--fast`，FANKEEL_BROWSER 指向 chrome.exe）。

未能檢查的部分：全分支審查者沒有跑 `@slow` 的真 Chrome 測試，瀏覽器內的 `collect` svg 分支只有我先前在第 3 組實測過（`pinned-overlap.board` 回 `a|b`，其餘為空）；收尾這兩處小修正沒有再派單獨的審查者，由 suite 與全分支審查涵蓋。

reads:
- docs/03-decisions/2026-11-06-diagram-guarantees.md — 本次決策與「只回報、不阻擋」的承諾，verify 要對照程式碼。
- lib/diagram/verify.js — I1–I7 的檢查，verify 做變異測試的主要目標。
- tests/diagram-verify.test.js — 每條不變式的臨界與近似案例。
- lib/layout.js — `svgText`、`svgOverlap` 的分類，與真 Chrome 實測對照。
- .fankeel/build/task-20261105T165851/suite.tap — 最近一次 suite 輸出。

```json gate
{"questions": [{"header": "Build→Verify", "question": "Build -> Verify | fankeel : 自有圖引擎 Phase 1（量測保守化、換行、I1–I7 驗證）", "options": [{"label": "Go to Verify (Recommended)", "description": "4 個任務全部完成並審查過，fast suite 6481 通過、0 失敗；進入 verify 以變異測試與對抗審查驗證 I1–I7 與換行。"}, {"label": "Stay in Build", "description": "留在 build，再處理 docs/README.md 的決策頁索引兩行（目前未提交，因該檔含鄰居的未提交變更）。"}, {"label": "暫停", "description": "先停在這裡，之後再繼續。"}], "multiSelect": false}], "next": "進入 verify：對 I1–I7 與長標籤換行做變異測試與對抗審查；README 決策索引留 land 提交。"}
```
