# Build 2：補 verify 退回的兩個已確認缺口

結論：兩個已確認缺口都補好了，已提交為 71dde9ce6；兩個疑似項我沒有動，因為測試無法證實它們。

- hooks/pane.ts +1/-1 — todo 數量按鈕改走 pressStation，所以終端與 Desktop 一樣會顯示「開啟中…」。
- tests/pane.test.js +21/-2 — 新增 todo 按鈕測試（改回直接呼叫 openStation 就紅）；原計數測試改為每次按下重畫兩次。
- tests/suite-stall.test.js +39 — 新增兩條測試，走真實的 main() 與 --wait，刪掉 `stallLine(...)` 就紅。

疑似項：
- hooks/pane-tabs.ts:32：處理器收到 up 就送出，引擎在指標離開後是否仍送 up 無法在測試裡驗證，所以未改，留在 Desktop 實機點擊清單（docs/90-agent/todo/pane-21.md）。
- scripts/rejected.js:167-173：透過 main 製造不出讀取失敗，關閉或忽略 stdin 只會讀到空字串，沒有確認有靜默遺失，所以未改。

測試：fast suite 8571 過、3 敗，三條紅燈與 verify 時相同、都不是這次造成（tmp-clean 只在整套下紅、鄰居未提交 judgement 檔的引用、prose-1 與 station-101 在 base 就紅）。docs-check 乾淨。我沒派 reviewer 審這個修補，只讀過 diff 並重跑兩個測試檔；兩條 stall 測試我只同時刪掉兩處驗證過，沒有逐一刪除。

done: 2 of 2 — verify 退回的兩個已確認列
docs-check: clean

reads:
hooks/pane.ts — 1125 行 todo 按鈕改走 pressStation
tests/pane.test.js — 1562-1590 新測試與改過的計數斷言
tests/suite-stall.test.js — 86-123 的 main 與 --wait 測試
docs/90-agent/todo/pane-21.md — Desktop 實機點擊清單，含 pane-tabs 離開再放開

```json gate
{
  "plain": {
    "done": "我派了 1 位 sonnet 實作者補好 todo 按鈕的「開啟中…」與 stall 標記的兩條測試，已提交為 commit 71dde9ce6，並重跑 fast suite 與 docs-check。",
    "result": "fast suite 8571 過 3 敗，三條紅燈與 verify 時相同；docs-check 乾淨。",
    "decide": "要不要回 verify 重驗這兩個修補。",
    "risk": "pane-tabs 按下後移出再放開、rejected.js 讀不到 stdin 兩項沒有被測試證實所以未改；我沒派 reviewer 審修補；Desktop 實機滑過與按下仍要使用者親手點。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : TODO 全表盤點 Ready 五項，兩個已確認缺口補完，怎麼走？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "回 verify 重驗：todo 按鈕與 stall 測試已提交（commit 71dde9ce6），fast suite 只剩原本三條紅燈。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build：再派 reviewer 審這個修補，或硬做兩個疑似項。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，不丟進度，下次從 build 接手。"
        }
      ]
    }
  ],
  "next": "回 verify 重驗 todo 按鈕與 stall 測試兩個修補。"
}
```
