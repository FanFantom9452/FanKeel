# Verify 報告：TODO 全表盤點

結論：程式碼面能驗的都驗了，沒有發現要退回 Build 的程式問題；但 B、C、F 的畫面沒有在新 bundle 上驗證過，這一塊仍是未驗證。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session a69eaf73-e105-4d18-b35d-dae83c1b519c --fast
suite: 7218 pass, 3 fail @ 2de2fce8 — retried ... alone, passed: fixture-start; still red: tests/contract.test.js, tests/pane.test.js, tests/seen.test.js
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
bare-code: docs/90-agent/todo/station-102.md:21 / station-ui-7.md:18 / wait-2.md:21  （無 gone/moved/orphan）
```

- 快速測試除三支以外全綠 — held。三支紅燈都因為未追蹤檔案：contract 與 seen 因 `docs/90-agent/reference/tiktok-sources.md`，pane 因目錄 `docs/90-agent/todo/.fankeel/` 被當檔案讀（EISDIR）。我沒有在移除這兩個檔案後重跑，所以「移除即綠」是 build 報告的說法，這裡沒有親自驗證。
- `fixture-start` 第一次跑時逾時紅（埠被占住 29 秒才拒絕，上限 20 秒），單獨重跑通過，判定為機器負載造成 — held（對抗者指出原始 TAP 有 4 項失敗，這一項是其中之一）。
- 畫面（B、C、F）符合設計 — 未驗證。28888 的 station 還在服務舊 bundle，三位 render reviewer 都回 `recapture`，重建 bundle（5d5724292）之後沒有任何 render reviewer 再跑。這要等 station 重啟或 plugin update 後重拍。
- 各組 code review — held：B 三位、C 兩位、F 一位的 reviewer 都回 `clean`（對抗者在 subagents 目錄查到）。
- ledger：`ledger.js ranges` 回 `none yet`（索引計畫沒有 progress.md），所以沒有逐任務 verifier，沒有派出；這是 build 把 ledger 記在各組計畫的結果，不是遺漏。
- A 任務 3（桌面 Pane 實機測試）— 未驗證，人手項目，仍在 hands。
- docs: `station-ui-7.md:18` 的 bare-code 是本次改動（b00369b9c）新增，內容是裸寫的 `docs/90-agent/records/task-20261119T011018/survey.md`；`station-102.md:21`、`wait-2.md:21` 早於本次改動。三處都是 todo 紀錄的寫法問題，不是頁面說法變假。
- fixed here: none（沒有派 fixer，沒有 verify-commit 檔）。
- adversary: 一位 reviewer（sonnet）。它推翻的是我原先的數字（TAP 實為 4 項失敗，其中 fixture-start 為逾時）和「B、C、F 已驗證畫面」的說法，兩者都已改寫進上面；沒有退回 build 的程式碼項目。尚未驗證的：它沒重跑 docs-check，也沒確認 contract 的第 39 頁就是 tiktok-sources.md。

未驗證清單（要等 station 服務新 bundle）：B、C、F 的畫面重拍（Projects/Sessions 44px、Docs 搜尋輸入、640 與 1280 的 header Fankeel、Sessions duration），之後才能用 `--render` 完成三份 ledger。

reads:
- .fankeel/build/task-20261119T011018/build.md — 收工清單與 B、C、F 的 render 狀態
- .fankeel/build/task-20261119T011018/suite.tap — 三支紅燈的原因
- docs/90-agent/todo/station-ui-7.md — 18 行的 bare-code
- docs/90-agent/plans/2026-11-19-todo-patrol-2-index.md — 七組計畫索引

```json gate
{
  "plain": {
    "done": "我跑了快速測試與 docs-check，派了一位對抗者 reviewer 檢查證據。",
    "result": "快速測試 7218 項通過、3 項紅，三項都因未追蹤檔案；沒有發現需要退回 Build 的程式問題。",
    "decide": "是否進 Land；B、C、F 的畫面重拍與刪雜檔已在收工清單。",
    "risk": "B、C、F 畫面沒有在新 bundle 上驗證，A 任務 3 桌面實機未測，三支紅燈在移除雜檔前仍紅，一份 todo 紀錄有新的 bare-code。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : TODO 全表盤點，是否帶著 B、C、F 畫面未驗證的狀態進 Land？",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "進 Land；重啟 station 後重拍 B、C、F、刪雜檔讓三支測試轉綠，都在收工清單。依交棒選此項。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 Verify；現在無法重啟 station，所以停留也補不了畫面驗證。"
        },
        {
          "label": "暫停",
          "description": "先停住；你重啟 station 或 plugin update 後再回來，才能重拍並完成 B、C、F。"
        }
      ]
    }
  ],
  "next": "Land：重啟 station 後重拍 B、C、F，刪雜檔讓三支測試轉綠"
}
```
