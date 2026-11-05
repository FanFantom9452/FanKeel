# 建置收尾

- docs/90-agent/reference/station.md、subagents.md、skills/fankeel-survey/SKILL.md — docs-moved 把幾處移動的行號引用改對（共 4 處）
- 任務 8 補記完成（範圍 7e5885e0..06fcb181，審查者先前已回 clean）；補記一則 `Ruling: render skipped`，理由是使用者指示 gate 頁真實畫面截圖延到 verify

done: 9 of 9 — ledger show
快速測試：6449 通過、1 項失敗（tests/station-serve-docs-settings.test.js 的 docs-health），單獨重跑通過，判定為偶發。
docs-check: 4 fixed and 25 left（多為舊有的 moved、bare-code、long-sentence，不在本次範圍）
未做：整支分支的總審查沒有另外派出，只靠每個任務各自的審查；gate 頁真實畫面截圖未拍，留給 verify。另外，docs-moved 改了 skills/ 底下一行後，我沒有再跑一次完整快速測試。
deferred: 無

reads:
F:/ymlab/fankeel/docs/90-agent/plans/2026-11-06-gate-longtext.md — 計畫與九項任務，verify 對照用
F:/ymlab/fankeel/assets/station/diagram.js — 全螢幕 dialog 與摺疊按鈕，需要實際截圖
F:/ymlab/fankeel/.fankeel/render.json — verify 的畫面截圖設定

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : 九項任務全部完成，進 verify 並補拍 gate 頁真實畫面？","options":[{"label":"Go to Verify (Recommended)","description":"九項任務都完成並審查過，快速測試除一項偶發失敗（單獨重跑通過）外全過；真實畫面截圖留給 verify 拍。"},{"label":"Stay in Build","description":"先補派整支分支的總審查，再進 verify。"},{"label":"暫停","description":"先停在這裡，之後再繼續。"}]}],"next":"九項任務完成，進 verify 補拍 gate 頁畫面並驗證"}
```
