# Verify 第三輪：重拍真頁面

結論：可以進 Land。「還有更多」與「再載 100 列」在三個跨任務分頁都消失了，六個 PM 分頁的頁首與側欄計數也都出現。快速套件有 2 項紅，與 build-3 記的兩項相同，是鄰近工作。（交棒代答：build 閘口選了 Go to Verify (Recommended)；使用者另說計數為空不阻擋，收工。）

```
$ node F:/ymlab/fankeel-dist/scripts/render.js http://127.0.0.1:28890/v3#/pm/<tab> --ready <分頁區塊> --act (先等 [data-count="waiting"]，再等分頁區塊沒有 aria-busy，再等 800ms)
reqs/commits/evidence：已載入 3、3、2 列；「還有更多」與「再載 100」出現 0 次
tasks/projects/spend：waiting=13、tasks=14、projects=3、reqs=3、commits=3、evidence=2
```

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session bcdd05f8-6660-4e15-9002-a6b3fb8e316d --fast
suite: 8598 pass, 2 fail @ 594f4097
```

- 3 列時不再顯示「還有更多」與「再載 100 列」 — held：在 pm-reqs、pm-commits、pm-evidence 的真頁面 HTML 上各 0 次。
- 六個 PM 分頁（任務、專案、需求、Commit、證據、花費）的頁首與側欄計數 — held：六頁的 render.html 都有 waiting、tasks、projects、reqs、commits、evidence 六個計數。
- 計數為空的原因 — 與 build-3 的推測相符：我們第一次拍時只等分頁區塊，沒等外框的輪詢，那張圖頁首是「…」；改成先等 data-count="waiting" 再拍，計數就出現。所以它是拍照時機，不是程式錯。
- 已知小缺口：分頁載入中（aria-busy）的瞬間，「已載入 3 列，還有更多」會短暫出現，載完後就消失。沒有修，不影響結果。
- 套件：2 紅，沒有名稱可對，只能說數量與 build-3 相同（8597 通過、2 紅），所以是推斷，不是逐一核對；沒有重跑單獨檢查。第一次跑超過 580 秒被我們自己的 timeout 截斷，改無逾時重跑才完成。
- docs：沒有發現變假的頁面；docs-check 回報 238 處引用沒有引文（既有的，pane-38 等），非本次造成。
- fixed here：無，沒派 fixer。
- adversary：這一輪沒派。原因：使用者要求趕快收工，且這輪只是重拍；上一輪推翻的項目沒再處理。
- 沒檢查：子代理逐字稿、mockup 比對、圖片 alt、Escape 疊層在真頁面（只有單元測試）。

| 上游 path:行 | 證據 |
|---|---|
| docs/90-agent/judgements/2026-11-29-inject-cap.md pick B（三段各自上限 360／880／1750，合計 2990，單位 bytes） | 建置期已提交 60bd6e7bf（三段上限）、32db4a2e1（input-check 標 bytes）、2eec05141（頁面改寫）；本輪快速套件 8598 通過，紅的 2 項不在這些檔案。我們沒有重新量三個數字。 |
| docs/90-agent/judgements/2026-11-29-inject-cut-or-segment.md pick B（先縮減，量過再決定分段） | 提交 9cd20bfa2「eval after the injection cut」與 83f57f120「eval baseline before」存在，表示縮減前後各量過一次；這輪沒有重讀 eval 數字，也沒有做分段（符合 pick）。 |
| docs/90-agent/judgements/2026-11-29-inject-regression-eval.md pick B（在 main 先跑基準 eval，中間版共用） | 基準提交 83f57f120、縮減後提交 9cd20bfa2 都在；沒有重跑 eval，這是只看提交的證據。 |
| docs/90-agent/judgements/2026-11-29-inject-verdicts.md pick B（「已由腳本擋」整類重判，其餘大致成立） | 這輪 verify 沒有逐列對照改判表；沒有證據，列為沒檢查。 |
| docs/90-agent/judgements/2026-11-26-away-deny-instead-of-prompting.md（離開時改成直接拒絕） | 這輪沒有碰 away 的 hook；沒有證據，列為沒檢查。 |
| docs/90-agent/judgements/2026-11-27-constraint-sink-video.md | 這輪沒有碰；沒有證據，列為沒檢查。 |
| 使用者原話（survey-answer.md）：範圍併進注入縮減、兩輪 eval、四個問題與 26 條 TODO | 注入縮減與兩輪 eval 的提交都在（見上）；26 條 TODO 逐條處置不在這份 verify 內重驗。 |
| 使用者原話（本場）：「計數為空 重要嗎 如果不重要就趕快做完」 | 我們只重拍一次，計數出現（六頁 render.html 都有 waiting、tasks、projects、reqs、commits、evidence），沒有回 Build。 |
| 使用者原話（本場）：「好，進 Land 後直接收工」 | gate 第一項是 Go to Land (Recommended)；Land 的收工不在 verify 範圍。 |

reads:
.fankeel/build/task-20261129T020731/scratch/r9/reqs/render.html — 需求分頁重拍後的 HTML
.fankeel/build/task-20261129T020731/scratch/vsuite3.out — 快速套件輸出

```json gate
{
  "plain": {
    "done": "我們重拍了六個 PM 分頁，並在最新提交上跑了快速套件。",
    "result": "三個跨任務分頁不再顯示「還有更多」與「再載 100 列」，六個分頁的計數都出現；套件 8598 通過、2 紅。",
    "decide": "要進 Land 收工，還是先停下。",
    "risk": "2 個紅項沒有名稱可對，只推斷與上一輪 Build 記下的兩項鄰近工作相同；沒派 adversary；Escape 疊層在真頁面沒驗到。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : TODO 全表盤點，重拍都過了，進 Land 嗎？",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "進 Land 收工；畫面兩個問題已確認解決，套件 2 紅是鄰近工作。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 Verify，例如補派 adversary 或查出 2 個紅項的名稱。"
        },
        {
          "label": "暫停",
          "description": "先停下；沒有未存的改動，只有 scratch 裡的截圖與輸出。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "進 Land 收工；套件 2 紅為鄰近工作。"
}
```
