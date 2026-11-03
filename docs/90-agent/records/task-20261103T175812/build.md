# Build 完成報告：station token 組成圖

- docs/90-agent/reference/station.md +2/-0 — 加入 `turn-cost`（每輪成本）與派工條 `.sv-disp` 的段落，以及 `token-vs-usd`（按 token 數 vs 按 USD）與 `station.accounts` 帳號名稱的段落；每句都對過程式碼。
- tests/station-token-docs.test.js (new) — 釘住兩段所需的名稱。
- lib/detail.js、tests/survey-affected.test.js — 收尾修正：註解與文件說「點加起來等於 ownUsd」，但沒有時間戳的請求沒有點，故補上例外；`profile.js` 的 lazy require 行號從 212 移到 218，測試跟著改。

done: 6 of 6 — 任務 1 至 6 皆已 complete（task 6 範圍 07f1362d..ea049091，審查一輪，一個低嚴重度發現已修）。
suite --fast：6312 通過、0 失敗（第一次跑有 4 個失敗，其中 3 個是 board-page 的 fetch failed，環境問題，重跑後消失；1 個是上述行號測試，已修）。
docs-check：`docs-moved.js` 已改 `docs/90-agent/reference/subagents.md` 的行號（未提交，因該檔同時有另一個 session 的未提交修改，不宜由本 build 一併提交）；剩下 `subagents.md:601` 與 `todo/model-3.md:12` 兩筆左著，以及 todo 的兩筆 bare-code，都不在本 build 範圍。
未能檢查：日期 tooltip 與改名點擊的實頁截圖、turn-cost 的 hover 與鍵盤狀態只有單元測試（見 build-g2.md）。

reads:
- .fankeel/build/task-20261103T175812/build-g2.md — 哪些狀態沒有實頁截圖，verify 要補看
- docs/90-agent/plans/2026-11-04-token-composition-design.md — verify 對照的設計
- docs/90-agent/reference/station.md:444 — 新增的兩段文件

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : station token 組成圖（按 token 數 vs 按 USD）","options":[{"label":"Go to Verify (Recommended)","description":"六個任務都完成，fast suite 6312 通過、0 失敗；日期 tooltip、改名、turn-cost 互動只有單元測試，請 verify 補看。"},{"label":"Stay in Build","description":"留在 build：先處理 subagents.md 的行號修正（與另一 session 的修改混在同一檔，尚未提交）。"},{"label":"暫停","description":"先停在這裡，之後再回來進 verify。"}],"multiSelect":false}],"next":"Verify：對照設計逐項驗，補看 tooltip、改名、turn-cost 的實頁狀態"}
```
