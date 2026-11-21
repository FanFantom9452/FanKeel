# Build 報告：TODO 全表盤點（停在刪檔與 render 審查）

- 28 個 task 裡 25 個已 commit 並審查，審查發現都修完；I 組 3 個沒做，F 組 task 3 與 G 組 task 3 是使用者的事。
- ledger 記了 complete 15 of 28（A 3、F 1、G 2、H 2、J 1、外加 B、C、D、E、K 的 task 因 render 審查未過而沒記）。B、C、D、E、K 與 F task 1 動到會進 render.json 的檔，ledger 要 render 審查 `disposition: ship` 才肯記；render 審查要起 28889、28890、28891 三台 station，放手之後啟動程式被擋，所以沒拍（F task 3 的 305／412 寬重拍同理）。
- 已關的 TODO：station-110、pane-31、build-20、away-13、build-21、render-10、render-9。其餘等 render 審查才能關。
- 還沒做：I 組三個 task（要先刪 D 組留下的 9 個舊頁檔，使用者核准過，但刪檔 hook 擋下，原因是 `lib/stages.js` 的 `planNamedIn` 只讀 plan.md 第一行，我改過首行仍被擋，已開 plan-5）；`TodoPanel.test.tsx:163` 讀 Project.tsx，刪檔時要一併處理；H 組 task 2 的 k-ready ledger `complete 3`、`archive.js`、`todo.js done station-ui-21`；G 組 task 3 使用者實按。
- 裁決：render 審查延到起得了 station 時；plan skill 大小上限提到 23700；F task 1 連 editor.js、review.js 一起提交（它們的來源被 K、D 改過）；A3、K2、C3 等待上游 task 後才發。

done: 15 of 28 complete，25 of 28 已 commit
docs-check: not run（sub-agent 回報 station.md 還有約 36 筆指向 lib 與 scripts 的位移引用，是其他組的行號）
task-check: none
listed: none
deferred: render 審查與舊頁刪除 — 在收工清單

reads:
.fankeel/build/task-20261120T223132/build-g1-wave1-commit.md — 各 commit 區塊
docs/90-agent/plans/2026-11-21-todo-patrol-i-dead-code.md — 還沒做的一組
docs/90-agent/plans/2026-11-21-todo-patrol-f-bundle-render.md — task 3 的拍攝步驟

```json gate
{
  "plain": {
    "done": "25 個 task 已 commit 並審查，ledger 記了 15 個 complete，7 條 TODO 已關。",
    "result": "I 組沒做，B、C、D、E、K 組與 F 組的 bundle 重建缺 render 審查所以沒記 complete。",
    "decide": "要先把 verify 能驗的送去，還是等刪檔和 render 審查補完。",
    "risk": "因為三台 station 起不來，B、C、D、E、K 的畫面沒有實機確認，舊頁 9 個檔也還在。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : TODO 全表盤點，I 組與 render 審查未完成，要怎麼走？",
      "options": [
        {"label": "Go to Verify (Recommended)", "description": "把已 commit 並審查的 25 個 task 送去驗證；verify 階段可起 station 補拍畫面，舊頁刪除與 I 組記在收工清單。"},
        {"label": "Stay in Build", "description": "留在 build，等你解除刪檔與啟動 station 的限制後，我補做 I 組與 render 審查。"},
        {"label": "暫停", "description": "先停在這裡，之後再決定。"}
      ]
    }
  ],
  "next": "送 verify，舊頁刪除、I 組與 render 審查記在收工清單"
}
```
