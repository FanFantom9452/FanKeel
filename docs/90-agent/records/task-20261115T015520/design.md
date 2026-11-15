# Design：Desktop Pane 全白（兩層 Client 同用 key hit）

spec: in chat（bounded，本檔即 build 的 handoff）。mockup：不畫。這次只改一個 key，Pane 的版面不變。

改法：在 hooks/pane.ts:1085，把 Client 的 key 從 `'hit'` 改成 `` `hit-${id}` ``。另外在 tests/pane.test.js 加一個測試：在 Desktop 介面掛 Client 時，把畫出來的樹裡每個 Client 的 key 收集起來，斷言沒有重複。空白視圖（只有 tabs 與 foot）和有任務的視圖各跑一次。

| 檔案 | 改什麼 |
|---|---|
| hooks/pane.ts:1085 | Client 的 key 改成 `` `hit-${id}` ``。圖層 id 本來就不會重複（tabs、fold-*、foot、cards），點擊靠 props.id 找圖層，不看 key |
| tests/pane.test.js | 在 `DESK`/`desktop`/`nodes` 那幾個 helper 旁邊加測試：所有 Client 的 key 都不重複，空白視圖和有任務的視圖都要測 |

完成的證據：新測試在原本的程式上會失敗，因為 tabs 和 foot 兩層的 key 都是 `hit`，改完之後通過。另外，/tmp/fkpane 的引擎探針（`claude plugin test`）在 Desktop 介面上通過。

刪掉的範圍：不把 `claude plugin test` 加進 suite。因為它需要 claude 執行檔，還要先清掉子 session 的標記，這不是這次要修的東西。

map 核對：.fankeel/map.md 只把 Pane 的判決頁列為歷史，沒有跟這次改法衝突的現行頁面。

```json gate
{
  "plain": {
    "done": "做了什麼：我讀了 Desktop 測試的 helper 和 map，定下一個改法。",
    "result": "結果：改 hooks/pane.ts 一行 key，並在 tests/pane.test.js 加 Client key 不重複的測試。",
    "decide": "要你決定：你要決定是否照這個改法進 build。",
    "risk": "還沒驗過或有風險：引擎探針沒收進 suite，所以以後引擎改規則時，suite 仍可能抓不到。"
  },
  "questions": [
    {
      "header": "Design→Build",
      "question": "Design -> Build | fankeel : Desktop Pane 全白，照這個改法進 build 嗎？",
      "options": [
        { "label": "Go to Build (Recommended)", "description": "核准：key 改成 hit-${id}，tests/pane.test.js 加 Client key 不重複的測試，先看它在舊碼上失敗。" },
        { "label": "Stay in Design", "description": "沒有還沒決定的事；除非你想把 claude plugin test 的引擎探針也收進 suite，就留下來重新設計。" },
        { "label": "暫停", "description": "先不動；next 設成「進 build：pane.ts:1085 key 改 hit-${id}＋Client key 不重複測試」。" }
      ],
      "multiSelect": false
    }
  ]
}
```
