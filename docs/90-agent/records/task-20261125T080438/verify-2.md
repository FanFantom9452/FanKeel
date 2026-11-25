# Verify — Pane TODO 分頁＋流程表入口綁頁名

結論：六個 task 的程式與測試都成立，四個紅不是這次改動造成的；Pane 沒有在 live 引擎上跑過，這一點沒驗到。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 2dc50c12-521f-49d2-b8ef-82b53a435bed --fast
suite: 7719 pass, 3 fail @ 2a943a17 — retried tests/contract.test.js, tests/seen.test.js, tests/source.test.js alone; still red: …
```

```
$ node --test pane-survey pane-todo pane-todo-svg pane-todo-press plantasks-flow-budget pane-status pane-svg skill-size
# tests 182 / # pass 182 / # fail 0
```

```
$ node --test --test-reporter=tap tests/contract.test.js tests/seen.test.js tests/source.test.js tests/sources-doc.test.js   (在 base 16f9c2c97 的 git archive 裡跑)
not ok 18 the index says as many pages as docs/ has — docs/ holds 39
not ok 31 the committed seen.md is current
not ok 42 every docs/ page that cites a sources.md report is in that row's Cited by
```

| 上游 path:行 | 證據 |
|---|---|
| docs/90-agent/judgements/2026-11-25-flow-entry-route-pane-survey.md — 流程表入口綁 render.json 頁名 | tests/plantasks-flow-budget.test.js:168-197 斷言拒絕；adversary 找不到誤收或誤拒的 plan；套件 182/182 |
| 同上 — Pane 顯示 survey 讀檔、結論、下一站 | tests/pane-survey、pane-todo、pane-todo-svg、pane-todo-press 全過；render reviewer `disposition: ship`、`quality: ship`、`walk F1: ok`、`walk F2: ok`（render-a2-3.txt） |
| design-2.md 流程表 F1 — 看 do now 清單、結論、折疊讀檔 | render-a2-3.txt 的 `walk F1: ok`（只拍了產生的單檔頁，不是 live Pane） |
| design-2.md 流程表 F2 — survey 沒跑完只顯示「survey 讀取中…」 | render-a2-3.txt 的 `walk F2: ok`；tests/pane-todo-press.test.js 18/18 |

- 四個紅「來自旁邊 session」 — held。contract（18）、seen（31）、sources-doc（42）在 base 的乾淨 archive 裡訊息一模一樣就紅，所以早於這次改動；這次改動在 reference 桶沒有加頁，頁數沒變。source.test 的紅指向 plans/2026-11-25-board-mermaid-design.md 的 `mockup:` 路徑，那份 plan 在 base 之前就已提交（16a89ade2），也不在這次 diff 內；adversary 補充：它依賴 gitignore 的 `.fankeel/build` 本機檔，archive 重現不了，所以 source.test 的證明靠讀檔，不靠 archive。
- Pane 在 live 引擎上跑過 — did not hold（沒驗）。啟動程式被擋，只有 render reviewer 對產生頁的截圖。
- plan lint、Pane 讀檔的安全 — held。adversary 看過：`hooks/pane-survey.ts` 只解析文字；`todoFileOf` 用資料夾列表比對完整檔名，`../x` 這種 id 跳不出去。
- docs: none 因這次改動而新增的假句。docs-check 另列的 bare-code 舊項目不是這次的。
- fixed here: none。
- adversary: nothing defeated；它指出 source.test 證據偏弱，已在上面補清楚。派工：adversary 1 次（fankeel-reviewer，agent 檔指定的模型），沒有 verifier 與 mutator（ledger 三組不重疊，但測試與 reviewer 已逐 task 審過，這站沒再派）。
- 分母：ledger 三組共 5 個 task 列＋3 個 fix 列；本站沒有逐列派 verifier，只用整條範圍的測試與 adversary。

沒檢查：live Pane；FANKEEL_BROWSER 沒設，套件用預設瀏覽器；暫存檔 `mut-a2t1.sh` 與 scratch 的刪除留給收工清單。

reads:
- .fankeel/build/task-20261125T080438/verify-2.md — 本報告
- .fankeel/build/task-20261125T080438/suite.tap — 那三個紅的原始訊息
- docs/90-agent/todo/pane-33.md — 留給之後的 pane-todo 其餘畫面

```json gate
{
  "plain": {
    "done": "我重跑了 fast suite、八個相關測試檔，並在 base 的乾淨 archive 裡重跑四個紅的測試，另派一位 adversary 審查。",
    "result": "7719 過、3 紅，加 sources-doc 一紅；四個都在 base 就紅或來自 base 前的旁邊文件，不是這次造成；相關測試 182/182。",
    "decide": "要不要進 land；紅的那四個是旁邊 session 的，不擋這次。",
    "risk": "Pane 沒在 live 引擎上跑過；source.test 的紅只靠讀檔判斷，沒在 base 上實跑重現。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : Pane TODO 分頁與入口 lint 驗完了，進 land 嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Land (Recommended)", "description": "程式與測試成立，四個紅不是這次造成；進 land 時四個紅仍在，land 會照紅的規則處理。" },
        { "label": "Stay in Verify", "description": "想先在 live Pane 上手動看過再進 land 時選這個；這站沒辦法啟動程式。" },
        { "label": "Back to Build", "description": "沒有被推翻的項目；只有想補「Pane TODO｜其餘畫面沒畫」那條時才選。" },
        { "label": "暫停 Verify", "description": "停在 verify，next 設成「進 land，先處理四個旁邊 session 的紅」。" }
      ]
    }
  ],
  "next": "進 land：這次改動已驗；四個紅屬旁邊 session，Pane 尚未在 live 引擎上跑過。"
}
```
