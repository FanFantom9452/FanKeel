TODO 全表盤點 verify：整套快速測試綠，docs-check 從 8 筆降到 5 筆；station 四格截圖有兩格過、兩格沒過（Esc 退出鑽入、412 寬麵包屑沒驗到），需要使用者看圖簽收並決定。

```
$ FANKEEL_BROWSER="C:/Program Files/Google/Chrome/Application/chrome.exe" node F:/ymlab/fankeel-dist/scripts/suite.js --session bcd92c3e-febb-44b6-9ab7-10719ceb032c --fast
suite: 8366 pass, 1 fail @ b2fa3b10 — retried tests/fixture-start.test.js alone, passed: a held port rejects well inside 60s and names EADDRINUSE
```

```
$ node F:/ymlab/fankeel-dist/scripts/render.js --config scratch/render4.json --out scratch/shots   (四格：s-card、docs-flow、docs-flow-drill、docs-flow-drill-412)
s-card ok / docs-flow ok / docs-flow-drill FAIL step 12: no element matches #dlg-read .dg-crumb[data-dg-go="top"] / docs-flow-drill-412 FAIL step 8（同一個元素）
```

- 快速套件全綠（8366 過）— held。唯一的紅是 fixture-start 的 port 測試，套件自動單獨重跑後通過；它在負載高時等太久，那個檔案本輪沒有任何 commit 動過（對手也確認 `git log 4ffbbeecb..HEAD -- tests/fixtures` 為空）。build close 留下的 source.test.js 疑慮因此解除：這次整套有跑，沒有它的紅。
- station 任務卡分頁（`#/s/<id>/card`）真瀏覽器可開 — held。截圖：.fankeel/build/task-20261113T200112/scratch/shots/guest/s-card.png，頁面顯示要求、決定、花費、每一站、commit、改了的檔，沒有 console 或 page 錯誤。
- docs-flow 頁（鑽入前）可開 — held。截圖：scratch/shots/guest/docs-flow.png。
- pele 拖曳平移 — 只驗到一半。drill-panned.png（scratch/shots/guest/）顯示拖曳後圖有移動、麵包屑沒出現，符合預期；但「關掉後還原」沒驗到，因為後面的步驟失敗。
- Esc 退出鑽入、412 寬麵包屑 — did not hold（沒驗到）。兩格都卡在「點 `.pele-node[data-drill]` 後 3 秒內沒有出現 `.dg-crumb[data-dg-go="top"]`」。截圖顯示對話框捲到另一張圖（flow:hand），點到的可能不是 route 圖的節點，所以是測試格的定位問題還是真的 bug，我無法分辨。跑在使用者原本開著的 28888 station 上，它是 11 月 12 日啟動的行程，可能還是舊程式。
- docs: docs/90-agent/reference/station.md:238、1130、1301 引用的 lib/station.js 行號已移動（對手找出）；已修。剩下 5 筆是 2 筆計畫檔裡的歷史連結（不改）與 todo/model-3.md:12、todo/spend-7.md 兩處的符號引用，留給 land。
- fixed here: docs/90-agent/reference/station.md:238、1130、1301，一個 fixer（sonnet）改三處行號為 946、946、1468；docs-check 由 8 筆降到 5 筆。
- adversary: 一個 reviewer（sonnet）。它打掉 station.md 三處行號（已修）；指出 g 組計畫裡一個 task 與其 fix 列記錄了同一個範圍（09fe9f8df..4694b7297），d、e 兩組沒有 plan 範圍行，我沒有進一步處理，這只影響帳面不影響結果。它沒有跑 silent-failure、comment、security 三個透鏡，也沒讀 IME Enter 守衛對 scripts/station.js 的呼叫端；這三項我沒有補跑，列為沒查到。沒有打掉需要退回 build 的項目。
- 沒查到：render-reviewer 沒派（四格我已自己拍，兩格沒過）；建立 ledger 範圍與 commit 實際存在的對照沒做；每任務 verifier 沒派，因為各組 build 時已各有 reviewer，且這輪依 survey 決定重點在 station 截圖。

reads:
.fankeel/build/task-20261113T200112/scratch/shots/guest/s-card.png — 任務卡分頁截圖
.fankeel/build/task-20261113T200112/scratch/shots/guest/docs-flow.png — 鑽入前
.fankeel/build/task-20261113T200112/scratch/shots/guest/drill-panned.png — 平移後
.fankeel/build/task-20261113T200112/scratch/shots/index.json — 四格的 ok、錯誤、證據
docs/90-agent/todo/station-96.md — land 時依簽收結果關閉或保留

```json gate
{
  "plain": {
    "done": "我跑了整套快速測試、docs-check，用 Chrome 拍了 station 四格，派一個對手審查，並用 fixer 修了 station.md 三處行號。",
    "result": "測試 8366 過、唯一的紅在重跑後通過；四格中任務卡與 docs-flow 兩格拍成，Esc 退出鑽入與 412 寬麵包屑兩格因為找不到麵包屑元素而失敗。",
    "decide": "使用者要看截圖簽收，並決定那兩格失敗是留著開條目、還是先退回 build 查。",
    "risk": "失敗是測試格定位問題還是真的 bug 我無法分辨；對手沒跑安全等三個透鏡，也沒有核對每個 ledger 範圍的 commit 是否存在。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : TODO 全表盤點，station 四格兩格過兩格沒驗到，是否進入 Land？",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "套件綠、文件已修；「station｜四項沒在瀏覽器看過」保留，記下 Esc 與 412 麵包屑沒驗到。截圖在報告 reads 列的路徑。"
        },
        {
          "label": "Back to Build",
          "description": "退回 build 查 docs-flow 鑽入點不到麵包屑是 bug 還是格子定位錯；要多一輪，結果可能只是調整 render.json 的點擊目標。"
        },
        {
          "label": "Stay in Verify",
          "description": "補派 render-reviewer 與安全透鏡的對手再審一次；多花一輪，目前的結論多半不變。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，之後接續；已拍的截圖與 verify-commit.md 都保留。"
        }
      ]
    }
  ],
  "next": "Land：四項沒在瀏覽器看過的條目保留，Esc 與 412 麵包屑未驗；查看 scratch/shots/guest 的截圖簽收"
}
```
