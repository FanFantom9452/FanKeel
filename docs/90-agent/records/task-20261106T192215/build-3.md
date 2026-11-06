# Build 第三輪：補 sources.md 的 Cited by

- docs/90-agent/reference/sources.md +1/-1 — 判決頁那一列的 Cited by 補上 build-2 與 verify-2 兩份紀錄副本
- skills/fankeel-build/SKILL.md +2/-0 — 收尾段加一段：重跑 `tests/sources-doc.test.js`，或報告別引用會產生新 Cited by 的頁面

done: 1 of 1 — 沒有 plan，這一輪只有 verify 退回的一項修補
docs-check: clean（未新增提示）

## verify 抓到而 build 審查沒抓到的是什麼

sources-doc 測試掃描 `docs/` 下所有頁面，包含 land 時才會產生的 `docs/90-agent/records/<task>/` 紀錄副本。build 報告引用了判決頁，審查時副本還不存在，所以 build 審查沒看到；verify 跑整套 suite 時副本已在，測試才轉紅。這一輪還發現 verify-2 的副本也有同樣問題，一併補上。已把檢查加進 build 的收尾段（見上方 SKILL.md）。

## 驗證

- `node --test tests/sources-doc.test.js`：2 pass，0 fail。
- `suite.js --fast`：6832 pass，1 fail。唯一失敗是 serve 測試中「探測站台的程序 3 秒內自行結束」，這是計時測試，單獨重跑 `tests/serve.test.js` 通過，判斷為負載造成。FANKEEL_BROWSER 未設定，suite 已警告，渲染測試改用 Edge 或 Chrome。
- 因為改了 `skills/`，已跑整套 fast suite。

reads:
- docs/90-agent/reference/sources.md — 判決頁那一列 Cited by 已含兩份紀錄副本，確認格式一致
- skills/fankeel-build/SKILL.md — 第 574 行新增的收尾提醒

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : 評估更好的 git workflow 設計","options":[{"label":"Go to Verify (Recommended)","description":"sources-doc 測試已綠；整套 fast suite 只剩一項計時測試，單獨重跑通過。請 verify 再跑一次整套確認。"},{"label":"Stay in Build","description":"留在 build，再處理計時測試或調整 SKILL.md 新增的那段提醒。"},{"label":"暫停","description":"先停在這裡，任務保留，之後再回來。"}],"multiSelect":false}],"next":"verify：重跑整套 suite，確認 sources-doc 已綠"}
```
