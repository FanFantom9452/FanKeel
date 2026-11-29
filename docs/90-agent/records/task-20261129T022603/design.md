# design — Pane TODO 列表 hover 漂移：先量實際格高，再修

## Situation

who: 使用者本人，在 Claude Desktop 側欄的 Pane。
situation: survey／TODO 全表盤點或 build 正在跑，使用者盯進度時瞄一眼 TODO 分頁與任務分頁。
questions:
- Q1 這輪要做哪幾條 TODO？
- Q2 其餘 TODO 為什麼沒被挑、各卡在哪？
- Q3 這個任務走到哪、計畫步驟還剩幾步？

volume: now 12 · year 12 · payload 0 B — 任務分頁的站內步驟最多 12 條（update_plan 上限 12）；TODO 分頁只列 survey 這輪挑的與分組計數，不列 docs/90-agent/todo 全部 859 檔；Pane 讀本機檔，不走網路（users.md ## Scale「Pane overview … 0 B over the network」）
budget: 首屏在 41x32 格內答 Q1–Q3，不捲動
confirmed: 我盯進度時看 (Recommended)
mockup: one · phone no — 使用者：「直接畫一張；只畫桌面；多一個主要操作畫面」

## Approach

Pane 加三件事：probe 開著時畫一塊量測尺規（Text 格與固定 px 的 SVG 條紋並排，印 hover 格座標與 bodyColumns/bodyRows），量完再選漂移修法；TODO／任務分頁照 wording-mockup.html 改用詞；沒有 plan 時任務分頁列「本站步驟」，從 `$.session.messages()` 的 toolUses 還原。

| file | change | dispatch |
|---|---|---|
| hooks/pane.ts | probe 尺規層（Box rows 格、Svg 帶明確 px width/height、上疊 probe 專用 Client）；probe 行加印最後 hover 的格 x/y、`fine`、bodyColumns/bodyRows；planOf 為 null 時才讀 `messages()`，依訊息數快取 | implementer, sonnet |
| hooks/pane-tabs.ts | probe 時多送 pointer 的 x/y/fine（不只 target index） | implementer, sonnet |
| hooks/pane-steps.ts（新） | 從 toolUses 還原本站步驟：`mcp__…__update_plan`（尾碼比對同 scripts/escape-scan.js:22）`items[{content,status}]` 整份取代，`advance` 完成 in_progress 並開下一個 pending，`done:[n]`/`start:n` 1 起算；`TodoWrite` `todos[{content,status}]` 整份取代；取最後狀態 | implementer, sonnet |
| hooks/pane-status.ts | 任務分頁無 plan 時畫本站步驟（>6 步照計畫步驟收法）；讀不到步驟時保留舊空白句並加「這個 session 讀不到步驟清單」；分組標題與說明行；未被挑的 TODO 用 `survey.skip`（whyOf 已含分組列的 why，hooks/pane-status.ts:775） | implementer, sonnet |
| hooks/pane-svg.ts | Desktop 版畫本站步驟、分組說明行、尺規條紋 | implementer, sonnet |
| hooks/pane-lang.ts | 新字串照 mockup 的 zh/en 表 | implementer, sonnet |
| tests/pane-steps.test.js（新） | update_plan items/advance/done/start 與 TodoWrite 的還原；空 messages 回 null | implementer, sonnet |
| tests/pane-status.test.js, pane-svg.test.js, pane-lang.test.js, pane-todo.test.js, pane-todo-svg.test.js, pane-status-groups.test.js, pane-svg-groups.test.js, pane-picks-tab.test.js | 舊字串斷言改新字串；尺規只在 probe 開時畫 | implementer, sonnet |
| 使用者 | Desktop 設 `FANKEEL_PANE_PROBE`（setx 後重開），依序截圖：預設寬、拖窄、拖寬、縮放 90/125%、列表最底 hover | user |

漂移修法：量完再選。拖拉時偏移若會變，不選 A（改常數換算），改走「畫與點同一單位」（hover 列用格畫，或 SVG `isInteractive` 自己 `:hover`）。

proves it done: tests/pane-steps.test.js 現在不存在（失敗），做完通過；舊字串斷言改完後全 pane 測試通過。尺規判準：每張截圖算出 格高 = 條紋 px ÷ 格數、縮放比 = 畫出寬 ÷ 328；hover 在第 k 條條紋時 probe 印的格 y 等於 k 才算對齊，不等就記下差幾格。Desktop 讀不到 toolUses 時任務分頁顯示「讀不到」那句，不算完成，記成 TODO。
against the map: docs/90-agent/judgements/2026-10-17-pane-tasks-size.md（計畫步驟收法，沿用不衝突）
unverified: Desktop 上 `$.session.messages()` 的 toolUses 是否帶得到 update_plan（這個 session 帶 CLAUDE_CODE_CHILD_SESSION，可能沒有逐字稿）
spec: .fankeel/build/task-20261129T022603/wording-mockup.html

## Design review

fankeel-reviewer 8 項：
1. 尺規 hover 座標需要 pointer x/y，pane-tabs.ts 只送 index — 已加 pane-tabs.ts 列。
2. 尺規沒有 SVG 路徑、probe 型別只是 string — 已把尺規列進 pane.ts／pane-svg.ts。
3. 條紋不帶尺寸會跟著縮放，比較是循環的 — 已改成明確 px width/height，並印 bodyColumns/bodyRows。
4. toolUses 還原的欄位是猜的 — 已寫明 update_plan 與 TodoWrite 的 input 形狀與套用規則（取自本 session 的工具定義），新檔 pane-steps.ts。
5. 每次刷新讀 messages 成本無界 — 已改成 planOf 為 null 才讀、依訊息數快取。
6. 完成判準不會失敗 — 已加尺規判準與「讀不到」的退路，不算完成。
7. 範圍超出「先量再修」；「為什麼沒挑」缺資料 — 範圍不改：用詞與本站步驟是使用者在這個任務裡提的；理由資料已在 whyOf（hooks/pane-status.ts:775），不缺。
8. 測試 glob 藏了舊字串斷言 — 已逐檔列出。

- design-review: 8 items, 7 fixed

```json gate
{
  "plain": {
    "done": "做了什麼：我畫了 TODO 分頁、點開一條 TODO、任務分頁三個畫面的新舊並排，寫好量測尺規，並按審查改了 7 項。",
    "result": "結果：每個概念只剩一個名字，分組多一行說明，沒有 plan 的路線也會列出本站步驟；尺規能算出格高與縮放比。",
    "decide": "要你決定：照這張提案頁與檔案表進 build，以及之後的站要不要交棒都走推薦選項。",
    "risk": "還沒驗過或有風險：Desktop 讀不讀得到 update_plan 清單還沒驗，漂移修法要等你在 Desktop 量完才選。"
  },
  "questions": [
    {
      "header": "Design→Build",
      "question": "Design -> Build | fankeel : Pane TODO 列表 hover 漂移：先量實際格高，再修，照提案頁做？",
      "short": "照提案頁做",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "批准提案頁的新用詞、本站步驟與 probe 尺規；之後各站自動走推薦。量測截圖仍要你在 Desktop 做（記進收工清單）。不刪任何檔。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "批准同一份設計，但 build、verify、land 每站結束都停下來問你。"
        },
        {
          "label": "Stay in Design",
          "description": "用詞或本站步驟還要改：說哪一塊，我只改那一塊再給你看。"
        },
        {
          "label": "暫停 Design",
          "description": "停在 design；next 設為「提案頁待批，之後做尺規與本站步驟」。"
        }
      ]
    }
  ]
}
```
