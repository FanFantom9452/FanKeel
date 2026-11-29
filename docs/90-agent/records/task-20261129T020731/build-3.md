# Build 第三輪：修 verify 找到的兩個畫面問題

結論：「3 列卻顯示還有更多」已修好並有會變紅的測試；「PM 五個分頁計數為空」在 jsdom、StrictMode 與真 server 都重現不出來，所以沒改程式，只加了守住它的測試。你選了回 Build 修，這一輪就是那次修。

- station-ui/src/v3/pm-tabs/model.ts +3/-1 — usePages 多一個 fill：列數不到 fill、沒出錯又有 next，就自己接下一頁
- station-ui/src/v3/pm-tabs/CrossTab.tsx +2/-1 — 需求、Commit、證據傳 100，所以 3 列不再寫「還有更多」、不放「再載 100 列」
- station-ui/src/v3/pm-tabs/CrossTab.test.tsx — 兩個新測試（短頁帶 next 自動接下去；出錯或滿 100 列就停），把假設短頁要手動再載的兩個舊測試改成整頁 100 列；拿掉 PAGE 引數兩個新測試都紅
- station-ui/src/v3/pm/shell-counts.test.tsx — 五個分頁各驗頁首與側欄計數（含 StrictMode）；外框只在任務分頁輪詢時五個都紅，但目前程式下是綠的，不是針對回報問題變紅
- assets/station-v3/app.js — 重建
- skills/fankeel-build/SKILL.md +1/-1 — 審查 Part 3 加一行（受 48400 位元組上限限制，寫得很短）

原因：server 一頁最多建 10 個任務（lib/station-v3-tasks.js:373），所以 14 任務的測試資料第一頁只有 3 列卻帶 next；畫面照 next 顯示「還有更多」。計數為空最可能是上一輪拍照時 /station/v3/tasks 第一次輪詢還沒回來（它要算所有任務的 thread），不是程式錯；已用 task.js note 記到 later。

verify 抓到、build 審查沒抓到的檢查：游標清單沒有用「短頁仍帶 next」測過；多個路由共用的外框只在一個路由拍過，且 ready 選擇器沒等外框自己的資料。這兩項已加進審查範本的 Part 3。

done: 無 plan；兩個畫面問題中一個修好，一個重現不出
docs-check: 未跑（只改程式、測試與一行 skill）
task-check: none
listed: none
suite 在 5a0e4342：8597 通過、2 紅（frontmatter 路徑測試、TODO.md 是索引測試），兩項上一輪就是紅的、與本輪檔案無關；FANKEEL_BROWSER 沒設（會有提醒）
沒檢查：重建後沒有重拍真頁面；計數為空的真因沒證實

reads:
station-ui/src/v3/pm-tabs/model.ts — usePages 的 fill
station-ui/src/v3/pm-tabs/CrossTab.test.tsx — 兩個新測試
station-ui/src/v3/pm/shell-counts.test.tsx — 五分頁計數守門測試
lib/station-v3-tasks.js — threadsOf 與 THREAD_BUILDS（約 373 行）、countsOf

```json gate
{
  "plain": {
    "done": "我們修了 CrossTab 在短頁帶 next 時的「還有更多」與「再載 100 列」，重建了 v3 bundle，並替五個分頁的計數加了守門測試。",
    "result": "短頁問題有會變紅的測試；計數為空重現不出來所以沒改程式；快速套件 8597 通過、2 紅，兩個紅是上一輪就有的鄰近工作。",
    "decide": "要進 Verify 重拍三個跨任務分頁與五個分頁的計數，還是先停下。",
    "risk": "重建後沒有重拍真頁面；計數為空的真因是推測（第一次輪詢太慢），沒證實。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : 兩個畫面問題處理完，進 Verify 重拍嗎？",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 Verify 重拍需求、Commit、證據與五個分頁的頁首計數，確認「還有更多」消失、計數在等輪詢回來後出現。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 Build，例如先把計數為空的真因查清楚；目前沒有未完成的程式工作。"
        },
        {
          "label": "暫停",
          "description": "先停下，不進 Verify；目前程式與 bundle 都已提交，沒有未存的改動。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "進 Verify 重拍三個跨任務分頁與五個分頁的計數。"
}
```
