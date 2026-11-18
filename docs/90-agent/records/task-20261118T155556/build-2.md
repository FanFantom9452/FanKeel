# Build 第二輪：修 render 選擇器與重拍

- .fankeel/render.json +8/-9 — m-attach、m-undo 換成「現在」頁的選擇器；m-away、m-away-long 改走 :28891 的 #/progress；m-gate-plan 刪掉；projects、project、sessions 加 ready，等資料讀到才拍
- tests/fixtures/mobile-station.js +10/-7 — 新增 `--no-local`，不種本機 session，進度面板才會列出對方機器的交棒列
- docs/90-agent/todo/station-ui-8.md、station-ui-9.md (new) — radio 20x20 與桌面點擊區 24–38px 兩條 TODO；m-seg-tab 4px 已有 station-ui-4；sessions「停了 —」新開 station-109

done: G 仍是 0 of 3（render 判決是 fix，m-away 兩格沒拍到）；索引 19 of 23 不變
docs-check: none（只動 render.json、fixture 與 TODO）
task-check: none
listed: none
deferred: station-109 — sessions 停了沒收卡片顯示「停了 —」，N 時 M 分從沒在真頁面出現

實際做的事：派 1 個 sonnet implementer 改上面兩個檔，commit a0d97ba..13b520f；1 個 reviewer 只提出計畫檔仍寫舊的 28891 啟動行與 m-gate-plan（計畫是歷史，不改）；1 個 render reviewer 重拍。結果：m-attach、m-undo、projects、project、sessions、m-home、m-ask-sheet 都拍得到；專案頁看到「今天起卡住」、不再有「找不到這個專案」；加照片按鈕有 44px 的 ::before 點擊區，探針沒報；底部分頁 8px 過。沒過：sessions 沒看到「N 時 M 分」；m-seg-tab 仍 4px（使用者留給改版）。

兩件事做不到，已記到收工清單：
1. 刪 station-ui/src/render-main.tsx 與 vite.render.config.ts：fankeel-mover 被 hook 擋下（preanswer.deletes 沒列這兩個），兩檔仍在磁碟上，主樹 tsc 仍會因 render-main.tsx:19 失敗。
2. :28891 還跑舊 fixture，m-away、m-away-long 沒法拍；要用 `node tests/fixtures/mobile-station.js --port 28891 --empty-ask --no-local` 重啟（啟動程式被擋）。我在 :28895 自己的副本上確認這兩格能渲染，之後已關掉。另外 v2-home-empty 在舊 fixture 上就失敗（ready 選擇器與頁面不合），沒處理。
F Task 3 的 prose.style 仍由使用者自己設。

reads:
.fankeel/build/task-20261118T155556/render-verify-2.txt — 這輪 render 重拍結果
.fankeel/render.json — 修過的格子與 28891 啟動行
tests/fixtures/mobile-station.js — --no-local 旗標
station-ui/src/render-main.tsx — 待刪檔，仍在磁碟上

```json gate
{
  "plain": {
    "done": "我修了 render.json 的 5 格選擇器、給 fixture 加 --no-local，並重拍專案頁、sessions 與手機頁。",
    "result": "7 個格子拍得到，專案頁看到「卡住」；m-away 兩格因為 28891 還跑舊 fixture 沒拍到，G 因此仍是 0 of 3。",
    "decide": "要不要帶著 m-away 未驗證直接去 Verify，還是你先重啟 28891 再回來重拍。",
    "risk": "兩個核可的刪除被 hook 擋下，檔案還在；sessions 的「N 時 M 分」沒看到；v2-home-empty 本來就失敗未處理。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : TODO 全表盤點，m-away 兩格未拍，要進 Verify 嗎？",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 Verify；選擇器已修、7 格拍到，m-away 兩格與兩個刪除記在收工清單，由 Land 前處理。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 Build；你先重啟 :28891（加 --no-local），我再重拍 m-away 並記 G 完成。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，已提交的內容保留，你想好再回來。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "Build 修了 render 選擇器，m-away 兩格待 :28891 重啟，建議進 Verify。"
}
```
