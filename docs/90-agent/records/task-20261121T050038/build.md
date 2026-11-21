# TODO 全表盤點 build 收尾報告

- D 組：程式早已在 main；Task 1、2 缺 render 判定（fixture 沒有 stale session），Task 3 九個舊檔刪除被 hook 擋下。ledger 0 of 3。
- M 組（scripts-fix）：hooks/pane-svg.ts、lib/stages.js 與兩個新測試檔完成，done 2 of 2；pane-32、plan-5 已關檔。
- N 組（close-out）：Task 2、3 完成；Task 1 缺 render 判定，且 `phoneWhy.test.ts` 因 station-ui 沒裝 vitest 未跑；station-111、station-ui-14、-15 已關；prose-1 與 station-115 未關。
- F 組（bundle 重建）：`assets/station-v2/app.js` 重建，done 2 of 3；Task 3 的重拍未做，因為 28888 仍送舊 bundle。
- I 組延後：D 的九個刪檔被擋，I 的死碼刪除也跟著延後；G 組只剩 Dispatch: user 的遠端 chip 實按。

done: M 2 of 2、N 2 of 3、F 2 of 3、D 0 of 3、I 與 G 未做
docs-check: 未修；仍列出 bare-code（todo 三筆）與一批 moved（lib/scripts 行號漂移），都不是本次造成，未進修正輪
task-check: none
listed: none
suite: 7448 pass、2 fail @ 47b97d84。兩個紅：「index 頁數與 docs/ 一致」與「四個 TikTok 列的事實都在 seen.md，tiktok-sources.md 已刪」，原因是工作樹裡未追蹤的 docs/90-agent/reference/tiktok-sources.md（不是這次任務所建，也不是隔壁鎖定的四個檔）。contract.test.js 重跑一次後仍紅，起因未查，我沒有判定它屬於誰。tune.js 與 task.js 相關測試未見紅。FANKEEL_BROWSER 沒設，render 測試用預設瀏覽器。
未檢查：沒有整枝 whole-branch review（各組程式多為先前 commit）；沒有 gate 前的 render 補拍。
deferred: 收工清單 — D 九檔刪除（queued.sh）、prose-1 的 `git apply --cached` scratch/prose-style.patch、檔案頁語法色與 Pane 實機兩條關檔、D 的 fixture 加 stale session 後補拍、N Task 1 與 F Task 3 的重拍（station-ui-10、-12、-17）、G 遠端 chip 實按、station-115 的 review.ts:84。

reads:
- .fankeel/build/task-20261121T050038/queued.sh — 被擋的刪檔指令
- .fankeel/build/task-20261121T050038/build-g9-2026-11-21-todo-patrol-f-bundle-render.md — bundle 與重拍狀況
- tests/fixtures/focus-station.js — 補 stale session

```json gate
{"plain":{"done":"四組 build 回報收齊並跑了 fast suite 與 docs-check；M 組完成，N、F 組部分完成，D 組程式已在 main 但 ledger 未記完成。","result":"suite 7448 過、2 紅；紅是未追蹤的 tiktok-sources.md 造成的頁數與 TikTok 測試，以及 contract.test.js 重跑仍紅。","decide":"要不要帶著缺 render 判定與九檔刪除未做的狀態進 Verify。","risk":"沒有整枝 review；D 與 N 的頁面任務缺 render 判定；contract.test.js 紅的原因未查；刪檔、重拍、remote chip 都留在收工清單。"},"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : TODO 全表盤點，帶著缺 render 判定的任務進 Verify 嗎？","options":[{"label":"Go to Verify (Recommended)","description":"進 Verify 檢查已完成的 M、N、F 部分；D、I、G 與重拍已列入收工清單，suite 兩個紅也交給 Verify 判斷。"},{"label":"Stay in Build","description":"留在 Build 先補 stale fixture 並重拍、查 contract.test.js 的紅；較慢，且刪檔仍被 hook 擋下。"},{"label":"暫停","description":"先停在這裡，之後再決定。"}]}],"next":"build 收尾完成，待進 verify；刪檔與重拍在收工清單"}
```
