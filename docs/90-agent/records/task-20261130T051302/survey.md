> fankeel map — 4157 markdown files, 74 planned, not built, 1063 retired, 1474 undeclared（snapshot of HEAD 6df3efb28）

> fankeel survey — 4920 files, matching: pressstation, openstation, footsvg, idlelong, nostation, ensureserve
> source: git
> skipped: 3 over the size cap, 1744 with no pattern for their extension
> declarations: hooks/pane-svg.ts:879 footSvg · hooks/pane.ts:1017 openStation · hooks/pane.ts:1041 pressStation · lib/serve.js:169 ensureServe · lib/tailscale.js:83 ensureServe（同名，不相干）

- hooks/pane.ts:1025 — `$.process.run` 只有 CLI 引擎有；別的引擎會丟錯，所以 Desktop 上能不能在背景啟動 station 要先確認。
- hooks/pane.ts:782 — `stationOf` 每個 tick 重讀 serve.json，所以 station 一起來，按鈕下一輪就會自己變成實心可點。
- hooks/pane.ts:1092 — `pressRemote` 已經有「忙碌中、5 秒逾時、失敗字樣留 4 秒」的寫法，可以照抄給啟動用。
- hooks/pane-svg.ts:906 — 無站台的虛線槽沒有 hit，按不到；hooks/pane-svg.ts:1262 只在前一列是 `foot.noStation` 純文字時才畫它。
- hooks/pane-status.ts:896 — 終端機在無站台時只印灰字，沒有 Button。
- scripts/station.js:2041 — `serve --detach` 已活就印 url，否則背景起一個並等 serve.json 最多 5 秒，失敗 exit 1。這支檔案另一個 session 正在改，所以只呼叫、不修改。
- tests/pane-remote-press.test.js:23 — 假引擎 rig 可以照用；tests/pane-foot-labels.test.js:32 現在斷言虛線槽寫著 /fankeel，改了要跟著改。

- modules: docs/01-guide/profile.md — not touched — 只講 pane.lang
- modules: docs/01-guide/what-runs.md — touched — 第 50 行描述底部兩顆按鈕，要補「沒開時按下會啟動」
- modules: docs/01-guide/getting-started.md — not checked
- modules: docs/01-guide/tailscale-setup.md — not touched — 講遠端連線，不講 Pane 底列
- modules: skills/fankeel-station/SKILL.md — not checked

planned, not built: none（這一區沒有 design-intent 頁）
not found: none
unknown: Desktop 引擎上 `$.process.run` 能不能跑 node；`node` 是否在 PATH 上
skipped: 1744 個沒有宣告樣式的檔（json、html、授權檔），跟 Pane 底列無關；3 個超過大小上限
users: docs/02-architecture/users.md
scale: | Pane overview | 1 session | 1 session | 0 B over the network — the mod reads this machine's files |
considerations: stops=none; away=n; neighbours=docs/01-guide/what-runs.md
branch: fk/d4f709ef（worktree .fankeel/worktrees/d4f709ef）
class: bounded — 結果是「沒開站台時，按 Pane 底列就能把 station 開起來再點開，失敗會說並能重按」；改的是既有的 Pane 底列流程。
route: unchanged

reads:
hooks/pane.ts — pressStation、pressRemote、stationOf、piece()
hooks/pane-svg.ts — footSvg 的虛線槽分支與 1262 行
hooks/pane-status.ts — stationRows 無站台分支
hooks/pane-lang.ts — foot.* 文字
scripts/station.js — serve --detach 的行為（只讀）
tests/pane-remote-press.test.js — 假引擎 rig
tests/pane-foot-labels.test.js — 現有的底列斷言

```json gate
{
  "plain": {
    "done": "我讀了 Pane 底列、監控站按鈕和 station 啟動指令的程式碼，也跑了掃描。",
    "result": "現有程式已經有啟動指令和「忙碌中」的寫法可以重用，所以這件事歸為 bounded，下一步是 design。",
    "decide": "你要決定是否接受 bounded 分類並進 design。",
    "risk": "我沒有確認 Desktop 上能不能在背景跑 node，因為程式註解說這個呼叫只有 CLI 能用；design 要先驗證。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : Pane 無站台按鈕可啟動 station，接受 bounded 分類進 design？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Design (Recommended)", "description": "接受 bounded：design 畫出按鈕的四種狀態，並先確認 Desktop 能否在背景啟動 station。使用者地圖照舊。" },
        { "label": "Stay in Survey", "description": "留在 survey，改分類或修正使用者地圖；不會多讀程式。" },
        { "label": "暫停", "description": "先停在這裡，之後從 survey 的結論接著做。" }
      ]
    }
  ],
  "next": "接受 bounded 後進 design，先確認 Desktop 能否在背景啟動 station。"
}
```
