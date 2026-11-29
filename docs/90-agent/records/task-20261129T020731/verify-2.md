# Verify 第二輪：TODO 全表盤點

結論：這一版還不能進 Land，要回 Build。v3 各頁都拍成了，但渲染審查的結論是 fix（要修），因為 PM 的五個分頁在檢視時頁首計數是空的，Escape 只關最上層這一點也沒在真頁面上驗到。（交棒代答：build 閘口選了 Go to Verify (Recommended)。）

```
$ node F:/ymlab/fankeel-dist/scripts/render.js <url> --ready <各頁的 ready 選擇器> --layout   （逐頁，每頁自己的 ready）
v3-home、v3-list、v3-task、v3-gate、v3-review、v3-spend、pm-tasks、pm-tasks-305、pm-projects、pm-reqs、pm-commits、pm-evidence、pm-spend：ready 都到了，overflow/clipped/overlap 都是空的
```

```
$ node F:/ymlab/fankeel-dist/scripts/render.js http://127.0.0.1:28890/v3#/pm/tasks --act scratch/escape-steps.json --viewport 1280,900
before-escape：明細開著；after-escape：明細關了，列表恢復全寬，該列取得焦點
```

- 標頭、PM 明細表、需求線表 — held：pm-detail-rep 實拍，需求線表 R1、R2、R4 都在，沒有載入中或錯誤畫面。
- Escape 關最上層 — 部分：只有「明細單獨開著，Escape 關明細」在真頁面上成立。我們想拍「更多選單開著時第一下只關選單」，但 `.pm-nav-more > summary` 在 1280 寬的版面沒有出現，點擊沒有效果，所以這一格沒有證據；單元測試 escape-layers.test.tsx 另有兩種變異實測會紅（見 build-2）。
- 頁首計數 — did not hold：pm-projects、pm-reqs、pm-commits、pm-evidence、pm-spend 的頁首寫「… 個 gate 在等你」，側欄計數是空的；只有 pm-tasks 有 13 與各計數。
- 「已載入 3 列，還有更多」與「再載 100 列」按鈕出現在只有 3 列的 pm-reqs、pm-commits、pm-evidence — did not hold（疑為判斷是否還有下一頁的條件錯）。
- pm-tasks-305：搜尋框被截成「搜尋ε」 — 小瑕疵，沒有 overflow 報告。
- f-gate-wide-412 的報告表在手機寬度可橫向捲動，看得到內容；f-gate-wide 的 1280 版沒有逐格比對。
- 圖片 alt：所有 shot 都沒有 `<img>`，所以沒有驗到。
- v3-task 與 v3-gate 拍出同一張 PM 明細，沒有到達獨立的 /task 或 /gate 頁。
- 套件：沿用 build-2 的 HEAD 51aa9ae3 結果，快速套件 8598 通過、2 紅，皆為鄰近工作；這一輪沒有重跑，所以這一項是舊證據。
- docs：沒有新發現；上一輪的 pipeline.md、scanners.md 已改。
- fixed here：無，沒派 fixer。
- adversary：這一輪沒有重派；上一輪推翻的五項裡，標頭上限、Escape 空轉測試與舊數字已在 build-2 修正，吞掉 git 錯誤算 0/0 與偽造檢查可被繞過兩項沒處理。
- 沒檢查：子代理逐字稿、mockup 比對（沒有 mockup）、v3-list / v3-spend 的 empty 狀態、f-gate-wide 1280 的逐格比對。

- 補拍（使用者選 Stay in Verify）：我們在 412 寬度重拍 Escape 疊層，更多選單的按鈕在底部列，但明細全版蓋住底部列，更多選單沒有打開，第一下 Escape 就關了明細；所以「更多開著時只關最上層」仍沒有真頁面證據，只有單元測試（escape-layers.test.tsx）。在 1280 寬度更多選單是 display:none（shell.css:31），本來就開不出來。

reads:
.fankeel/build/task-20261129T020731/scratch/r5/pm-detail-rep.png — PM 明細與需求線表的實拍
.fankeel/build/task-20261129T020731/scratch/r4b/more-open.png — 更多選單沒有打開的那一格
station-ui/src/v3/pm/Tasks.tsx — Escape 處理（約 100-118 行）與頁首計數的來源
station-ui/src/v3/pm-tabs — 五個分頁計數為空、「再載 100 列」條件

```json gate
{
  "plain": {
    "done": "我們補拍了 412 寬度的 Escape 疊層，結果更多選單被明細蓋住，沒能在真頁面打開。",
    "result": "渲染審查仍是 fix：PM 五個分頁的頁首計數是空的、只有 3 列卻出現「再載 100 列」；Escape 疊層只有單元測試證據。",
    "decide": "要回 Build 修計數與再載條件、接受瑕疵進 Land，還是先停下。",
    "risk": "Escape 疊層在真頁面沒驗到，圖片 alt 沒驗到，套件結果沿用上一輪；進 Land 會帶著畫面瑕疵。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : TODO 全表盤點，渲染瑕疵還在，怎麼處理？",
      "options": [
        {
          "label": "Go to Land",
          "description": "接受 PM 分頁計數為空與多餘的「再載」按鈕，直接進 Land；這兩項會帶進主線。"
        },
        {
          "label": "Back to Build",
          "description": "回 Build 修 PM 五個分頁的頁首計數與只有 3 列卻顯示「再載 100 列」，再重拍渲染。"
        },
        {
          "label": "暫停 (Recommended)",
          "description": "先停下，由你決定要修還是接受；目前沒有改動程式檔，只留下 scratch 裡的步驟檔與截圖。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "暫停，等使用者決定修計數與再載條件或接受瑕疵。"
}
```
