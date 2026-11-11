- lib/station.js — 站台 session 列帶攔截摘要，今日攔截計數，已讀失敗的列下一輪重讀
- assets/station/session-page.js/.css (+) — 經過頁新增 攔截 區塊，列高 44px、列距 8px
- assets/station/live-page.js/.css (+) — 等你回答 最下方新增 今日攔截 列（載入、錯誤、空、計數）
- tests/station-intercepts.test.js, tests/station-today-intercepts.test.js (new) — 站台攔截的單元與端到端測試
- docs/90-agent/reference/station.md — 行號引用跟著程式搬動

done: 4 of 4（B 組）；A 組 12 個與 C 組已完成，詳見 build-g1.md、build-c-report.md
docs-check: 已用 docs-moved 修正 station.md 的引用；剩下的 gone/moved 在 collisions.md、subagents.md（guard.js 行號）、model-3.md 與 C 組計畫檔，不是 B 組改的，未處理
suite: 7761 通過、2 失敗（快速套件）。失敗的兩項都來自設計階段新增的文件，不在 B 組範圍：`tests/source.test.js` 的「no frontmatter key nothing reads carries a repository path」指向 `docs/90-agent/plans/2026-11-11-plan-handover-design.md` 的 judgement 路徑；`tests/sources-doc.test.js` 要求 `docs/90-agent/judgements/2026-11-11-task-closing-card.md` 列入 sources.md 的 Cited by。
render: 經過頁 攔截 區塊與首頁 今日攔截 列均 ship；載入狀態無法用資料重現，只靠單元測試與讀碼。

reads:
docs/90-agent/plans/2026-11-11-plan-handover-index.md — 三組介面與 build 順序
.fankeel/build/task-20261111T131810/suite.json — 兩個失敗測試名
docs/sources.md — 補 Cited by 的位置
docs/90-agent/plans/2026-11-11-plan-handover-design.md — frontmatter 的 judgement 路徑

```json gate
{"plain":{"done":"B 組四個任務全部完成並逐一審查，攔截摘要出現在站台經過頁與首頁；A、C 組早已完成。","result":"快速套件 7761 通過、2 失敗，兩個失敗都來自設計階段新增的文件，不是這次程式的問題。","decide":"要直接進 Verify，還是先在 Build 補完那兩個文件登記再進。","risk":"loading 狀態沒有實拍；docs-check 還剩幾筆 guard.js 行號與 C 組計畫的舊引用沒處理；兩個失敗測試未修。"},"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : 離開後工作流強化，兩個文件測試失敗要怎麼處理？","options":[{"label":"Go to Verify (Recommended)","description":"進驗證；兩個失敗測試只涉及設計階段文件的登記，Verify 會再跑並可一併修。"},{"label":"Stay in Build","description":"先在 Build 補 sources.md 的 Cited by 並移除 design 檔無人讀取的 judgement 路徑，讓快速套件全綠再進 Verify。"},{"label":"暫停","description":"先停在這裡，之後再決定；已完成的提交都在版控裡。"}]}],"next":"Build 已完成，等你決定直接進 Verify 或先修兩個文件測試"}
```
