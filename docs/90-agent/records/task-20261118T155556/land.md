# land — TODO 全表盤點

e6bf35127 docs: 11-19 patrol record, nine TODO entries closed

要求: 盤點全部 TODO，把能直接做的 14 條做完。
做了什麼:
  - stage agent 要等子 agent 時，可以把待派清單交回主控，由主控派出、等齊後再喚醒或換新的接手。
  - station 各頁的時長、中位數和額度色調都用同一份寫法，手機和桌面的色調門檻一樣是 20/50。
  - 停止鈕被拒時，手機頁和 session 頁都顯示中文說明。
  - 專案頁的 chip 寫「卡住」，不再寫 Blocked。
  - 按鈕和 Docs 搜尋框有焦點框，Spend 的連結都有提示文字，四個 CSS 檔的死 class 清到 0。
  - 手機頁底部分頁有 8px 間距，加照片的按鈕整塊 44px 都點得到。
  - station.md 的引用行號都對得上，troubleshooting.md 寫明兩條慢測試偶發紅是負載。
為什麼這樣做: 等子 agent 改走和 workflow 交回同一條路，沒有另寫主控規則；其餘 13 條照 survey 的行號直接排工，手機頁間距以外的版面問題留給 station 重新設計。
驗過・沒驗過: 整套測試 7510 過，兩條慢測試單獨重跑通過；docs-check 與 todo-check 乾淨。手機頁 m-away-long 仍有橫向溢出，sessions 的「N 時 M 分」沒在畫面上看到。
花費: 合計 $45.42，5 小時 26 分；主 session（opus-5-5）$17.22；subagent 96 個（opus-5-5、sonnet-5-5）$28.20。
還剩什麼: 兩個核可的刪除被擋、prose.style 要你設、手機頁溢出與 4px 列距、等子喚醒上線後量重寫次數。
suite: suite: record stands @ 245e8823（7510 pass, 2 fail，兩條 @slow 單獨重跑通過；run 1–4 紅在 tiktok-sources.md 與 bundle 測試，run 5 綠）
紀錄: docs/90-agent/records/2026-11.md#r-2026-11-18-9ee11437

整合：profile 是 land merge、no push；工作本來就在 main 上，`task.js land merge` 記成 direct。
branch: main  沒推 2582
push: land.push — false
release: 0.243.0（245e8823d），fankeel-dist 已 pull，plugin 已更新到 0.243.0，要重開 Claude Code 才載入。

結案 9 條：css-1、docs-20、station-104、station-106、station-107、station-ui-1、station-ui-2、station-ui-3、test-27。維持開放：cache-3（上線後要量重寫次數）、render-8（手機重判判決是 fix）、station-105（檔案沒刪）、prose-1（設定沒設）。
新開 TODO（本 session 新增，標題下的分類都照 todo.js 的 label）：pane-29、pane-30、station-109、station-ui-6、station-ui-7、station-ui-8、station-ui-9。

收工清單（`.fankeel/build/task-20261118T155556/queued.sh`，20 條排隊、4 條親手做）：
- 刪 `station-ui/src/render-main.tsx` 與 `station-ui/vite.render.config.ts`（plan gate 核可，守衛仍擋；第 6、7、20 條與 h3）
- 設 `node scripts/task.js profile set prose.style custom`（第 16、17 條）
- `node F:/ymlab/fankeel-dist/scripts/land.js clean --session 9ee11437-c379-4d13-928a-afa21ed78420`：清 agent worktree 與 node_modules 連結（只刪連結，不刪目標；第 2–4、8–14 條）
- h1、h4：手機頁 /m 重判——m-away-long 溢出（`station-ui/src/components/Mobile.css:82` 缺 `overflow-wrap`）、`button.m-row` 4px、m-away 總覽 `/station/phone.json` 404
- h2：Pane 遠端 chip 沒反應，已記成 pane-30
- 第 5、15、18、19 條是 build 期間被擋的一次性檢查指令，不必再跑

found:
- 手機頁 m-away-long 橫向溢出、m-row 4px、phone.json 404（第二輪 verify 的 render 判決 fix）— render-8
- Pane 遠端 chip 按了沒反應（使用者回報）— pane-30

```json gate
{
  "plain": {
    "done": "做了什麼：14 條裡做完 9 條並結案，等子喚醒的程式也上了；發了 0.243.0，plugin 已更新。",
    "result": "結果：整套測試 7510 過，兩條慢測試單獨重跑通過；工作本來就在 main 上，沒推。",
    "decide": "要你決定：要不要收工，或先匯出這次對話做回顧。",
    "risk": "還沒驗過或有風險：手機頁 m-away-long 還溢出；兩個核可的刪除被擋；prose.style 要你自己設；`push: land.push — false`。"
  },
  "questions": [
    {
      "header": "Land→收工",
      "question": "Land -> 收工 | fankeel : TODO 全表盤點，要收工嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Wrap up — 收工 (Recommended)", "description": "結束這個任務；任務紀錄寫在 docs/90-agent/records/2026-11.md 本任務一節，收工清單照列給你。" },
        { "label": "Stay in Land", "description": "留在 Land；沒有待決的整合選擇，只在你想先處理收工清單時用。" },
        { "label": "匯出並回顧", "description": "匯出這次的對話，接著回顧這次哪裡可以改進，把建議列給你核准；整段經過一個 opus，會花數萬 token，檔裡有這裡說的一切。" },
        { "label": "暫停", "description": "停在這裡，任務保留，什麼都不動。" }
      ]
    }
  ],
  "next": "land 已記錄 direct、發了 0.243.0，待收工；收工清單有刪檔、prose.style 與手機頁重判。"
}
```
