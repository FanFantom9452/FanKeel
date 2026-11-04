- skills/fankeel-design/rules/motion.md +1/-1 — 第 24 行 `scale()`、`translate()` 去掉括號，不再被當成孤立引用
- docs/90-agent/plans/2026-11-04-design-rule-modules.md +1/-1 — 第 17 行把反引號內的 `[design-guide.md](design-guide.md)` 改寫成文字描述（docs-check 把它當成斷鏈）

done: 2 of 2 — 驗證退回的兩個 docs-check 發現
docs-check: 2 fixed and 0 left（重跑後這兩頁沒有任何發現）
fast suite: 6374 pass、2 fail。失敗的是 `renders a PNG and a DOM that shows what the inline script wrote` 與 `a relative --out still lands the PNG`，兩者都是需要瀏覽器的截圖測試，與本次只改 .md 的修正無關；我沒有設 FANKEEL_BROWSER 為 chrome.exe 完整路徑，所以無法確認是環境問題，這點沒有查證。
未做：tests/design-traits.test.js 補斷言與 lib/designtraits.js 靜默吞錯，brief 只要求兩個 docs 修正，未動。

reads:
.fankeel/build/task-20261104T110354/suite.tap — 兩個截圖測試失敗的細節
skills/fankeel-design/rules/motion.md — 第 24 行修正後的樣子

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : 提煉 71 個設計 skill 進 fankeel-design","options":[{"label":"Go to Verify (Recommended)","description":"兩個 docs-check 發現已修，重跑乾淨；fast suite 只剩兩個需要瀏覽器的截圖測試失敗，與本次修正無關。"},{"label":"Stay in Build","description":"先補 design-traits 測試斷言與 lib/designtraits.js 的靜默吞錯處理，再回驗證。"},{"label":"暫停","description":"先停在這裡，之後再繼續。"}]}],"next":"驗證兩個 docs-check 修正，並確認兩個截圖測試在設好 FANKEEL_BROWSER 後是否通過"}
```
