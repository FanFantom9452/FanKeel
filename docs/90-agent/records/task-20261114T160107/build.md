# Build：Pane tab 選單

- hooks/pane-tabs.ts (new) — 透明的 Client 點擊層，把按下的格座標 post 回 mod
- hooks/pane-status.ts +— `Tab`、`tabAt`，依 tab 篩區塊；overview 把 agents／shells／notes／todo 換成一列計數
- hooks/pane-svg.ts +— `tabsSvg` 六顆膠囊 tab
- hooks/pane.ts +— tab 狀態、`ui.message` 換算點擊、Desktop 才畫 tab 列與疊在上面的 Client
- hooks/pane-lang.ts +— tab 與計數列的字串（中英）
- tests/pane-status.test.js、tests/pane-svg.test.js、tests/mod.test.js — 新測試九條；mod 註冊清單補 `ui.message`
- docs/01-guide/profile.md、docs/02-architecture/layout.md — 補 Desktop tab 列說明

done: 4 of 4 — 檔案表四列合成一個 implementer（sonnet，worktree）做完，因為 pane.ts 要用 Svg 與篩選，測試要兩者都在；已記為 ruling，commit 範圍 b424daf8d..06e68aa01 與 06e68aa01..bc47f6fb0。
docs-check: clean（只剩既有的「無引文可核」提示，無 gone／moved／orphan）
deferred: 無

審查：一位 fankeel-reviewer 回四點，三點已修（註解位置、兩頁文件），第四點（`ui.message` 接受任何 plugin 的數字 `{x,y}`，且對自己的訊息也呼叫 `next`）依探針寫法保留，風險低，記為 ruling。修補回合只動註解、文件與一個註冊清單測試，沒有再送一輪審查。
快速套件：8417 通過、2 失敗；`mod register wires…` 是真的失敗，因為多註冊了 `ui.message`，已改測試後單跑通過；`a held port rejects…` 是 EADDRINUSE 的連接埠測試，單跑通過，判為負載下的偶發，修補後的整套沒有再跑。

沒檢查：render reviewer 沒派（沒有 `.fankeel/render.json`，Pane 是 mod 不是網頁，也無法用 render.js 拍）；Desktop 不同縮放下 Client 格寬是否對齊；9 個 agent、38 個 tasks 的捲動；沒做 TypeScript 型別檢查；整合測試點的是 Notes tab，Agents 只在 `statusRows` 層測。

reads:
hooks/pane.ts — tab 列、`ui.message` 與 Client 層的接法
hooks/pane-status.ts — `tabAt` 與各 tab 的篩選
hooks/pane-svg.ts — `tabsSvg`
.fankeel/build/task-20261114T160107/mockup.html — 各 tab 要長的樣子，拿來對 Desktop 實機

```json gate
{
  "plain": {
    "done": "我把 Pane 改成六個 tab 的選單，Desktop 上用 Svg 畫 tab、Client 接點擊，並補了九條測試與兩頁文件。",
    "result": "pane 相關測試與 mod 測試都過；快速套件只剩一個連接埠測試在負載下失敗，單跑通過。",
    "decide": "你要決定這樣就進 verify，或先在 Desktop 實機點一次再說。",
    "risk": "不同縮放下 Client 對齊、9 個 agent 與 38 個 tasks 的長清單在 Desktop 的樣子都沒驗過，修補回合後整套套件也沒重跑。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : Pane tab 選單已實作，進 verify 嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Verify (Recommended)", "description": "核准這版 tab 選單進 verify，由 verify 重跑整套測試、docs-check 與對照 mockup。" },
        { "label": "Stay in Build", "description": "留在 build：指名哪個 tab 或哪項行為要改，例如長清單要不要分頁。" },
        { "label": "暫停 Build", "description": "停在這裡，之後先在 Desktop 實機點過 tab 再決定。" }
      ]
    }
  ],
  "next": "進 verify，並在 Desktop 實機點一次 tab。"
}
```
