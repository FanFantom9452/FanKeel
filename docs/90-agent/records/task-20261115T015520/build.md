# Build：Desktop Pane Client key 修正

- hooks/pane.ts +1/-1 — Client 的 key 從 `'hit'` 改成 `` `hit-${id}` ``，tabs 與 foot 兩層不再重複。
- tests/pane.test.js +13/-0 — 新增測試：空白與有任務的視圖，Client key 都不重複。

done: 1 of 1 — 檔案表一列（無 plan），commit 32d80f901（d762091c3..32d80f901）
suite: 8449 pass, 0 fail @ 32d80f90（--fast）
docs-check: 0 fixed and 5 left — 都是 docs/90-agent/todo/ 指向舊任務 task-20261104T042157 的 gone 連結，不是這次改的頁面
未查：沒另派 reviewer（我讀過整份 diff）；有任務的視圖仍只有 2 個 Client；真實 Desktop 的引擎探針沒跑。

reads:
hooks/pane.ts — 第 1085 行 key 改動
tests/pane.test.js — 新增的 Client key 測試（約 1849 行）

```json gate
{
  "plain": {
    "done": "做了什麼：實作者改了 Client 的 key 並加測試，我跑了 fast suite 與 docs-check。",
    "result": "結果：commit 32d80f901，suite 8449 通過 0 失敗；docs-check 剩 5 筆舊 todo 連結，與這次無關。",
    "decide": "要你決定：是否進 verify。",
    "risk": "還沒驗過或有風險：沒有在真實 Desktop 跑引擎探針，也沒另派 reviewer。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : Desktop Pane key 修正已 commit，進 verify 嗎？",
      "options": [
        { "label": "Go to Verify (Recommended)", "description": "核准：進 verify 檢查 key 改動、新測試，並可用引擎探針在 Desktop 上實測。" },
        { "label": "Stay in Build", "description": "留在 build，例如想先補派 reviewer 或讓有任務視圖也產生卡片 Client 的測試。" },
        { "label": "暫停", "description": "先不動；next 設成「進 verify：Pane Client key 修正 commit 32d80f901」。" }
      ],
      "multiSelect": false
    }
  ],
  "next": "進 verify：Pane Client key 修正 commit 32d80f901，suite 全綠"
}
```
