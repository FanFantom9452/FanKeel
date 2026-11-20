# Verify：station 版面重新設計

結論：測試與 bundle 大小守住，docs-check 沒有這次造成的新問題，但最後一個修正 commit（e1085f19c）之後沒有重拍 render，這是唯一被打破的一列。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 4496f155-b21c-4312-8c6e-6a26ca75ebf4 --fast
suite: 7375 pass, 4 fail @ e77e2149 — retried ... passed: fixture-start; still red: contract, pane, seen, source
```

```
$ stat assets/station-v2/app.js ；tests/station-bundle-size.test.js 的上限 841854
app.js 814765 bytes <= 841854（801,766 加 5%）
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
bare-code 只剩 docs/90-agent/todo/ 三個舊 TODO 檔（station-102、station-ui-7、wait-2）；reference 與導覽頁沒有 gone、moved
```

- 快速 suite 沒有紅在 station 檔 — held。四支紅的是 contract、pane、seen、source，TAP 失敗訊息指向 docs/README 頁數、pane EISDIR、seen.md、frontmatter 路徑，沒有一個指到 station-ui/src、assets/station-v2、scripts/station.js、lib/station.js；我沒有逐支追到各自的 commit。
- app.js 不超過預算 — held（814765 對 841854，整套 suite 內的 4 條 app.js 守門測試都過）。
- 手機頁與六頁 render 是 ship — did not hold 完整。render-m-1 拍在 555a483d0、render-l-1 拍在 1f8e83c13；之後 e1085f19c 改了 scripts/station.js 的 foreign() 跨站檢查、editor.js、FileViewer.tsx（CRLF）、MobileSession.tsx 與 phoneWhy.ts（只有註解），沒有重拍。這些改動都有單元測試，但畫面沒人再看過。
- 跨站寫檔、saveFile 不能寫出專案外 — held（審查員讀 lib/files.js:288 與 scripts/station.js:687；沒走 formOf 的 POST 都在 tailnet 或裝置閘門後；板子的 POST :1075 它沒追）。
- docs: none 新的。docs/90-agent/reference/station.md:922 只說 POST 要 nonce，沒提 Sec-Fetch-Site 檢查，不算錯，只是少一句。
- fixed here: none（沒有派 fixer，沒有 verify-commit）。
- adversary: 一個 reviewer（fankeel:fankeel-reviewer，high）；打破「render ship 涵蓋現在的程式」→ build 可重拍；其餘四項沒推翻。我自己用 git log 1f8e83c13..HEAD 確認只有 e1085f19c 一個 commit。沒有再派 confirmer，因為該列是 git 事實。
- 沒查證：真的 28888、iOS 安全區、Pane 六個 tab 與 hover（k-ready 與 l-bundle 各一個手動任務）、「被拒絕」用字。

reads:
.fankeel/build/task-20261119T031644/suite.tap — 五個紅的完整訊息
.fankeel/build/task-20261119T031644/render-l-1.txt — render 的 ship 範圍
scripts/station.js — foreign() 與 formOf（:687）
docs/90-agent/reference/station.md — :922 的 POST 說明

```json gate
{
  "plain": {
    "done": "我跑了快速 suite、docs-check、bundle 大小檢查，並派一位審查員讀證據。",
    "result": "suite 7375 過、4 紅且都不在 station 檔；app.js 814765 在上限 841854 內；docs-check 沒有這次造成的新問題。",
    "decide": "要不要在 audit 之前先重拍 render：最後修正 commit e1085f19c 之後沒拍過。",
    "risk": "commit e1085f19c 的 CRLF 與跨站檢查只有單元測試；真的 28888、iOS、Pane 手動點與「被拒絕」用字都沒查。"
  },
  "questions": [
    {
      "header": "Verify→Audit",
      "question": "Verify -> Audit | fankeel : TODO 全表盤點 + station 版面重新設計，進 audit 嗎？",
      "options": [
        {
          "label": "Go to Audit (Recommended)",
          "description": "進 audit；最後修正只動跨站檢查與 CRLF，有單元測試，未重拍 render 記在收工清單。"
        },
        {
          "label": "Back to Build",
          "description": "回 build 在 commit e1085f19c 之後重拍 render 再回來，多花一輪。"
        },
        {
          "label": "暫停",
          "description": "停在 verify，之後再決定。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "verify 完成，唯一缺口是最後修正後未重拍 render"
}
```
