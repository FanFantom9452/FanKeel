- docs/90-agent/reference/sources.md +3/-3 — 補三列 Cited by：PROCESS-REVIEW-260902 加兩份 state-machines 判決頁，SKILL-SLIM-EVAL-BEFORE-261104 加本任務 records 的 verify.md，SKILL-SLIM-EVAL-AFTER-261104 加 evals.md

done: 修補一輪（原計畫已完成）
docs-check: 未重跑；只改 sources.md 一個表格儲存格
deferred: 無

說明：被指名的兩份判決頁補上後，測試又依序露出兩個同類缺口（本任務 records 的 verify.md、本任務改過的 evals.md 各自引用了 sources.md 的報告 id 卻不在 Cited by），因為都是同一檔同一測試，我一併補上。`node --test tests/sources-doc.test.js` 現在 2 過 0 敗。render-layout 與 render-max 兩個負載造成的紅燈未動。這三筆是否要與先前的 build 同一個 commit 由 controller 決定，commit 檔另成一塊。

reads:
docs/90-agent/reference/sources.md — 第 43、91、92 列的 Cited by

```json gate
{"plain":{"done":"在 sources.md 補了三列的 Cited by，含兩份 state-machines 判決頁。","result":"tests/sources-doc.test.js 現在全過（2 過 0 敗）。","decide":"是否回到 Verify 再走一次並進入 Land。","risk":"沒有重跑整套測試；render-layout 與 render-max 兩個負載造成的紅燈單獨跑過是綠的，這次沒再驗。"},"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : sources.md 的 Cited by 已補齊、該測試全過，是否進入驗證？","options":[{"label":"Go to Verify (Recommended)","description":"只改了 sources.md 的三個儲存格，測試已綠，進入驗證後即可回 Land。"},{"label":"Stay in Build","description":"留在 Build 再檢查其他項目；目前沒有未完成的工作。"},{"label":"暫停","description":"先停在這裡，commit 檔已備好，之後再接。"}]}],"next":"Build 補完 sources.md 三列 Cited by，等待進入 Verify 或暫停。"}
```
