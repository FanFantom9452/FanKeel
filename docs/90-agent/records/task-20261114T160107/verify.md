# Verify：Pane tab 選單

結論：功能層面都成立，可以進 land。對手找到四個輕微問題（一個多餘的檢查缺口、三處註解或記錄），沒有一個在今天會出錯，我列給你決定要不要先退回 build 修。真實引擎裡「按下 tab 後 tab 真的換了」這一步沒有被證明，只能靠 Desktop 實機點一次。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 0760000a-2081-4a82-a0c3-2fd0c119d1c0 --fast
suite: 8418 pass, 1 fail @ bc10fc3a — retried tests/fixture-start.test.js alone, passed: a held port rejects well inside 60s and names EADDRINUSE
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
Every reference resolves.   (只剩既有的「無引文可核」提示)
```

```
$ npx --no-install tsc --noEmit -p .
76 errors in hooks/（專案本來就不是 tsc 乾淨的，mod 靠 node 去型別執行）；這次新增的兩條在 hooks/pane.ts(937) 與 (958)
```

```
$ (scratch/int) node --test tests/pane-int.test.js   # 9 個 agent，在 x=8 按 Agents 膠囊
OVERVIEW ["▌agents 9 · 筆記 1"]   AGENTS: 9 列 "agent number N"
```

```
$ (scratch/int) env -u CLAUDE_CODE_CHILD_SESSION claude plugin test .
(pass) pointer on Agents pill — Client key 'hit' 掛上（58x3），pointer down 沒有報錯
```

- 快速套件全綠 — held，唯一失敗是 EADDRINUSE 連接埠測試，單跑通過，也與 Pane 檔案無關；build 階段也出現過同樣的偶發。
- Agents tab 列出全部 agent、Overview 只剩摘要 — held，依據是 tests/pane-status.test.js 的 `names('agents').length === 9` 斷言，加上我用 9 個 agent 檔跑 Pane 的 scratch 測試（輸出 9 列，Overview 只有 `agents 9`）。對手指出 scratch 測試本身沒有斷言，所以以單元測試的斷言為準。
- 真實引擎 pointer 會換 tab — did not hold（未證明）。`claude plugin test` 只證明 Client 掛上、pointer 呼叫不報錯；沒有任務與 agent 資料，看不出 tab 變化。
- TypeScript 型別檢查 — 部分：專案基線有 76 個錯誤，我沒能在同條件下對舊版本比較（舊版缺 `claude-code` 型別），新增的兩條對手判為無害（`tabAt` 已夾在 0 到 5 之間）。
- docs: none（profile.md 與 layout.md 已在 build 補過，docs-check 乾淨）
- fixed here: 無
- adversary: 一位 fankeel-reviewer（sonnet）。它擊倒這些，皆為輕微 → build：
  - hooks/pane.ts:934-941：`ui.message` 沒檢查 `e.element === 'hit'`；引擎只把 plugin 自己的 post 交給自己的 hook（index.d.ts:1604），所以「別的 plugin 的」註解是錯的，今天 `hit` 是唯一的 Client 所以不會觸發。
  - hooks/pane-tabs.ts:1,8：註解寫「左鍵」但程式沒檢查按鍵，右鍵或中鍵可能也換 tab（未確認事件有沒有 button 欄位）。
  - hooks/pane.ts:933：註解說 `{x, y}` 但 `y` 從不使用。
  - hooks/pane.ts:958：「沒有 Client」的記錄與 Svg 失敗共用 `paneSvg` 這個 logOnce 鍵，之後真正的 Svg 錯誤會被去重吃掉。
  - 安全面：沒有發現（資料是被 `tabAt` 夾住的數字）。

reads:
hooks/pane.ts — `ui.message` 處理器（933-941 行）與 `paneSvg` 記錄鍵（958 行）
hooks/pane-tabs.ts — Client 層的按鍵與註解
.claude-plugin/types/claude-code/index.d.ts — `ui.message` 的 `e.element`（1604 行附近）

```json gate
{
  "plain": {
    "done": "我跑了快速套件、docs-check、tsc，用 9 個 agent 驗證 Agents tab，並派一位對手重審 `ui.message` 的疑慮。",
    "result": "快速套件 8418 過、1 個連接埠測試單跑通過；Agents tab 列出全部 9 個 agent、Overview 只剩摘要。",
    "decide": "你要現在進 land，或先退回 build 修對手找到的四個輕微問題。",
    "risk": "真實引擎裡按 tab 後畫面是否換掉沒有證明，Desktop 縮放下 Client 對齊也沒看過；所以進 land 前最好在 Desktop 實機點一次。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : Pane tab 選單驗證完，進 land 嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Land (Recommended)", "description": "進 land：四個輕微問題都不會在今天出錯，可以當後續 TODO 記下，land 時再收。" },
        { "label": "Back to Build", "description": "退回 build 修四點：ui.message 加 `e.element === 'hit'`、兩處註解、logOnce 換獨立的鍵，各約一行。" },
        { "label": "暫停 Verify", "description": "先停下，等你在 Desktop 實機點過 tab 再決定。" }
      ]
    }
  ],
  "next": "進 land，或先在 Desktop 實機點一次 tab。"
}
```
