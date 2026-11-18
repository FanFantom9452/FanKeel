# plan — TODO 全表盤點：station 重排、Pane、搜尋範圍、情境先行

docs/90-agent/plans/2026-11-18-station-rework-index.md — 22 組，50 tasks

規則與資料：A guard（搜尋範圍、guard-19、情境擋點）· B stall · C cache（cache-2 一半）· D suite-10 · E spend-8 · H1 5h 預估 · H2 station 資料（entry-8、series、每專案關卡）· I 情境先行與 mockup 自審 · J 週報 token · U prose-1 並排頁
Pane：F 第一列／一列 foot／型別診斷 · G 遠端按下、圓盤一次、entry-7
station：K 殼＋Dash＋SegTabs＋刪 Home/Live · L 現在 · M Sessions · N session＋/station/stop · O 專案 · P 花費 · Q 文件＋週報 · R 設定 · T /m · V 重建

constraints: 每組 plan 自帶 Global Constraints，取自 map.js、CONTRIBUTING.md、package.json 與既有測試
lint: index clean；各組只剩他組的 promise
reviewer: 4 漏 2 不符，已修（SegTabs、刪舊頁順序、forecast5、MobileMedia、verify 親手三件）
Dispatch: 50 個任務都是 implementer, opus, high（class architectural floor）

verify 親手做：pane-21 Desktop 點六個 tab；prose-1 並排頁挑一邊；cache-2 讀 --rewrites；遠端 chip 在 Desktop 按一次。

found:
- cache-2 最大來源「等子 agent」這輪改不到（per-child wake 前沒有閒置檢查；lib/stages.js build 區塊 1355/1400）— cache-3

```json gate
{
  "plain": {
    "done": "我把這輪拆成 22 組 50 個任務，每組各派一個 planner 寫，再請審查員對過 design、九條 TODO 和搜尋範圍判決，補了 4 個漏洞。",
    "result": "總表 lint 乾淨，和其他 session 的檔沒有重疊；50 個任務都用 opus、high，因為這輪是 architectural；只刪 Home／Live 五個檔。",
    "decide": "你要決定這份 plan 能不能開工，以及要交棒讓 build 之後每站自動走 Recommended，還是每站照問。",
    "risk": "plan 裡的程式都還沒跑過；遠端 chip 用的 $.command.run 以前在 hook 裡被拒過，要 verify 在 Desktop 按才知道；cache-2 只修一半，另一半記成 cache-3。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : TODO 全表盤點，照這 22 組 plan 開工嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)", "description": "核准並交棒；刪 station-ui/src/components/ 的 Home.tsx、Home.test.tsx、Live.tsx、Live.test.tsx、Live.css。" },
        { "label": "Go to Build — 每站照問", "description": "核准同一份 plan 與同五個刪除，但 build 之後每個關卡都停下來問你。" },
        { "label": "Stay in Plan", "description": "plan 還要改：說哪一組或哪個任務不對，改完再問一次。" },
        { "label": "暫停 Plan", "description": "plan 先存著不開工；next 設為「plan 關卡：22 組 50 任務待核准」。" }
      ]
    }
  ]
}
```
