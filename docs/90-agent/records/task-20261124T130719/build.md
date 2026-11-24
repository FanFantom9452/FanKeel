# Build：TODO 全表盤點（中途回報，未收尾）

- station-ui 的 H 修正、fixture 旗標、render.json、shots-origins 測試已提交（70b550f8f..112a0c776）
- assets/station-v2/app.js 已重建並提交（112a0c776..e780470f5）
- render-h3b/ (new) — H 第三項與 H2 第一項的 render 證據

done: 未重算；依 relay，a2 2/3、h 2/3、h2 1/2、j 1/3、l 0/2 仍未 complete，其餘群組已完成
docs-check: 未跑
task-check: 未跑
listed: none

## 實際狀況（說清楚沒做的）

1. render 審查：H3 的三個 mic/JUSSAY 格（mic-wait、jussay-null、jussay-on）在 412 寬判為 ship，佈局與 a11y 無錯。H2 的 m-ask、m-undo、m-ask-flip 回傳 `disposition: fix`（quality: ship），唯一發現是 `m-gate-sheet` 的 overflow y 與 `m-phone|m-gate-sheet` 重疊；我判斷這是底部抽屜在內部捲動，屬設計，但審查者沒有 base 圖，所以不是 ship。ledger 要求第一行 `disposition: ship`，我不能改寫審查者的結論，所以 H task 3 與 H2 task 1 尚未 `complete`。
2. fixture 伺服器第一次用 nohup 啟動，Bash 呼叫結束後就被收掉，造成兩次 recapture；之後改用背景 Bash 才穩定。伺服器仍在那個背景工作中跑著。
3. J 任務 2、3：a11y probe 會量未展開的 `<details>` 與內層捲動容器下的列，尚無 ship；建議開 TODO（`lib/probes/a11y.js`）。
4. 未做：l-bundle-shoot task 1 的 complete、`todo.js done` 關單、`suite.js --fast`、docs-check、整支分支審查。第一波之後許多 commit 沒有第二位審查者再看。
5. hands：A2 task 3（貼上截圖）、N 群組三個 user 任務。
6. 背景伺服器的 Bash 工作 id bx25qwt0m 仍在跑，收尾前請停掉。

reads:
.fankeel/build/task-20261124T130719/relay-ace17d3ed62f2d035.md — 剩餘步驟清單
.fankeel/build/task-20261124T130719/render-h3b/ — 本輪 render 證據
.fankeel/build/task-20261124T130719/render-j2d/ — J 的證據

```json gate
{
  "plain": {
    "done": "H 修正與 station-v2 bundle 已提交，H3 的 mic 格 render 判為 ship",
    "result": "H2 抽屜格回 fix，只因抽屜內部捲動被判 overflow，所以 H 與 H2 還不能 complete",
    "decide": "要不要把抽屜捲動當設計、補 base 圖或 allow-list 後再審，還是先進 Verify",
    "risk": "J 的 render 沒有 ship；suite、docs-check、整支審查都沒跑；許多 commit 沒有第二審查"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : TODO 全表盤點，render 判 fix 的抽屜捲動與未跑的收尾檢查要怎麼處理？",
      "options": [
        {"label": "Go to Verify (Recommended)", "description": "帶著未 complete 的 H、H2、J、L 進 Verify；verify 會重跑 suite 與 docs-check，抽屜捲動以設計行為記錄"},
        {"label": "Stay in Build", "description": "再派一位 build 補 base 圖或 allow-list、重審 H2 與 J，再跑 suite、docs-check、整支審查，之後才收尾"},
        {"label": "暫停", "description": "先停在這裡，等你看過 render-h3b 的圖再決定"}
      ]
    }
  ],
  "next": "H、H2、J 的 render 未 ship，收尾檢查未跑；等你決定進 Verify 或留在 Build"
}
```
