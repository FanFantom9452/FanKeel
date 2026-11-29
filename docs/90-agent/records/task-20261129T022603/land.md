# Land — task-20261129T022603

58e8055 docs: record for pane hover drift probe task
要求: Pane TODO 列表 hover 漂移，先在桌面版量實際格高再修；把 TODO 區和任務區的模糊用語改清楚。
做了什麼:
  - 設 FANKEEL_PANE_PROBE 後，Pane 會畫一把尺並顯示滑鼠所在的格座標，可在桌面版量格高、格寬和縮放。
  - 沒有計畫的路線上，任務分頁會列出這一站的步驟，讀自 session 自己的 update_plan 或 TodoWrite 清單。
  - TODO 區改稱本輪 TODO、全部 TODO，分組改成要你決定、在等別的、先不做、沒歸類，並附一行說明。
  - 進度寫成「路線 第 2/5 站」和「做完 2/5 步」，沒挑的組會寫出為什麼沒挑。
為什麼這樣做: 執行中拿不到每格的像素數，所以先放量尺、等量完再選修法；放棄直接改點擊換算（A），因為拖拉改尺寸後偏移可能又變。
驗過・沒驗過: 驗過 validate --strict、Pane 測試 527 全過、整套測試綠、render 審查 ship；沒驗過桌面版上量尺和步驟清單的實際樣子，漂移本身還沒修。
花費: 合計 $18.82，2 小時 1 分；主 session $10.33；subagent 20 個 $8.49。
還剩什麼:
  - 還沒合進 main：main 工作目錄有鄰座「TODO 全表盤點」57 個未提交檔，land.js merge --branch claude/blissful-sinoussi-b48494 拒絕合併；鄰座提交後再跑，接著 task.js land、land.js release、plugin update，0.270.0 隨之發佈。
  - 桌面版量格高（TODO pane-40），量完再選漂移修法。
  - 收工清單（queued.sh，2 條，build 期舊指令，不需再跑）：
    1. grep -n "update_plan" lib/stages.js | head -5; mkdir -p ... brief-1.md
    2. sed -n 25,60p hooks/pane-steps.ts && ...
suite: 8906 pass, 3 fail @ 601d3958（三個重試單獨全過）；--check: record stands @ 601d3958
ci: unknown https://github.com/FanFantom9452/FanKeel/actions
紀錄: filed: docs/90-agent/records/2026-11.md#r-2026-11-29-7f59036c

```json gate
{
  "plain": [
    "做了什麼：我加了 Pane 量尺、任務分頁的本站步驟和新用語，寫好紀錄，提交在分支 58e8055。",
    "結果：整套測試綠；分支還沒合進 main，因為 main 工作目錄有鄰座 57 個未提交檔。",
    "要你決定：現在收工，還是等鄰座提交後由我合進 main 再收工。",
    "還沒驗過或有風險：桌面版上的量尺和步驟清單沒看過，漂移本身還沒修，要等你量格高。"
  ],
  "questions": [
    {
      "header": "Land→收工",
      "question": "Land -> 收工 | fankeel : Pane TODO 列表 hover 漂移，分支還沒合進 main，要收工嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Wrap up — 收工", "description": "結束這個任務；分支 58e8055 留著，還沒合進 main，要等鄰座提交後跑 land.js merge --branch 再發 0.270.0。量格高記在 pane-40。" },
        { "label": "Stay in Land", "description": "等 TODO 全表盤點把 main 上的 57 個檔案提交後，我再跑 merge、release 和 plugin update，然後才收工。" },
        { "label": "匯出並回顧", "description": "先跑 record.js session 匯出這次對話，再派 retro 提出 skill 修改建議給你看。" },
        { "label": "暫停 Land (Recommended)", "description": "停在 land；next 設為「等鄰座提交後跑 land.js merge --branch claude/blissful-sinoussi-b48494」。" }
      ]
    }
  ]
}
```
