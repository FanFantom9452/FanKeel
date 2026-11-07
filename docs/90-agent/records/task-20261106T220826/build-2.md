- tests/station-mobile-page.test.js +1/-1 — 假 DOM 的 `closest` 改成依選擇器回答：只有 `'label'` 回傳 label，其餘回傳 null

裁定（Ruling）：錯在測試的假物件，不在頁面。真實的 `closest` 依選擇器回答，`gateChanged`（assets/station/mobile.js:2246）對 `#gate-card` 查不到就走 null 分支，本來就有防呆；假物件對任何選擇器都回 label，才讓 `f.getAttribute` 不是函式。所以 mobile.js 沒動。

done: 9 of 9 — 計畫已全部完成，這一輪只是 Task 2 的 `fix`
suite: `suite.js --fast` 6861 pass, 0 fail（`FANKEEL_BROWSER` 與 `--session` 皆已帶）。單跑 station-mobile-page 測試檔的 pass/fail 行我沒抓到輸出，改以整個 suite 的綠燈為準。
docs-check: 未跑（只改一行測試，無 .md 變更）
commit 檔：.fankeel/build/task-20261106T220826/build-2-g1-commit.md（一個區塊）；此修正未派 reviewer，一行測試修正，屬自行判斷。

reads:
- .fankeel/build/task-20261106T220826/verify.md — 確認原本唯一的紅燈是否已消失

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : TODO 全表盤點 — 紅燈測試已修，fast suite 全綠，回 verify 嗎？","options":[{"label":"Go to Verify (Recommended)","description":"station-mobile-page 的假 DOM 已改成依選擇器回答，suite 6861 pass、0 fail，回 verify 重驗。"},{"label":"Stay in Build","description":"留在 build，再看一次這個修正或其他項目。"},{"label":"暫停","description":"先停在這裡，之後再繼續。"}]}],"next":"回 verify 重驗：boot 紅燈已修，fast suite 6861 pass、0 fail。"}
```
