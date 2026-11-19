# Build 收尾：TODO 全表盤點（七組）

- hooks/pane.ts +2/-3 — 遠端 chip 不再把 `$.command.run` 當值讀，改在 catch 裡用 `TypeError` 判斷主機沒有 command.run（commit cce30d7ab）。這是 pane-30 的改動讓 `claude plugin validate` 變紅，已修。
- 其餘各組的檔案見 build-g1.md、build-g1-c.md、build-g1-f-title.md、build-g1-g.md、build-g2-g.md。

done: A、D、E、G 已 complete；B（任務 1-3）、C（任務 1-3）、F（任務 1）已 commit 且 code review 乾淨，但 ledger 尚未 complete。A 的任務 3（桌面 Pane 實機測試）是人手項目，仍開著。
docs-check: 已執行，輸出為 `docs: not recorded`，無 gone/moved/orphan 發現。
task-check: none
listed: none
fast suite（修前）：7217 通過、4 失敗；修後重跑 plugin-validate 與 pane-remote-press 兩支，全綠（11 通過）。其餘三個紅燈都不是本次建置造成的：
- `tests/contract.test.js`（頁數）與 `tests/seen.test.js`（tiktok-sources.md 應已不存在）：因為工作樹裡有一份未追蹤的 `docs/90-agent/reference/tiktok-sources.md`，它在 HEAD 並不存在；移除它兩個都會綠。
- `tests/pane.test.js`（TODO 頭計數，EISDIR）：因為未追蹤目錄 `docs/90-agent/todo/.fankeel/` 被測試當檔案讀。
這三個要刪的是未列入的檔案，依交棒規則記到收工清單，我沒有刪。

## 為什麼 B、C、F 還沒 complete
render reviewer 回 `recapture`：28888 上的 station 是外掛 fankeel-dist 實例，仍提供舊 bundle（801676 B，還寫「測站」）；repo 重建的 bundle（5d5724292）是 801766 B。用原始碼樹另開 station 失敗（`--port` 被忽略）。重啟 station／plugin update 屬於啟動動作，記入收工清單；之後重拍 28888 的列（Projects/Sessions 44px、Docs 搜尋輸入、header Fankeel 於 640 與 1280、Sessions duration），再用 `--render` 完成三份 ledger。

## 新開的 TODO
C 提了 station-ui-10（`.m-away-sum` 在 305 寬溢出）與 station-ui-11（`button.m-row` 4px 間距）。

## 收工清單（交棒期間不問，land 時處理）
- 重啟 station／plugin update，重拍後完成 B、C、F 的 ledger。
- 刪除未追蹤的 `docs/90-agent/reference/tiktok-sources.md`、`docs/90-agent/todo/.fankeel/`、`station-ui/.fankeel/`（先確認）、暫存 e1.js；清理未用 worktree（agent-a8c4d090749082515、B 的三個帶 node_modules junction 者、station-ui/Cu7nRKWf/）；確認 28895 上殘留的 `station.js serve --idle 30`。
- TODO：報告與 review 檔名衝突（build-g1.md、review-<n>.txt）；A 任務 3 桌面 Pane 實機測試；pane-21/pane-30 的結果；station-ui 設定精靈要有 design.phone 的標籤。
- 不要 stage `.fankeel/profile.json`。

hands: 3（A 任務 3，桌面 Pane 實機測試）

reads:
- .fankeel/build/task-20261119T011018/build.md — 本報告與收工清單
- .fankeel/build/task-20261119T011018/build-g1-c.md — C 組的 render 與新 TODO
- docs/90-agent/plans/2026-11-19-todo-patrol-2-index.md — 七組計畫索引

```json gate
{
  "plain": {
    "done": "七組都已建完；我另外修了遠端 chip 改動造成的 plugin validate 紅燈（commit cce30d7ab）。",
    "result": "A、D、E、G 已 complete；B、C、F 已 commit 且 code review 乾淨。fast suite 修前 4 項紅，修好 1 項，其餘 3 項是未追蹤雜檔造成的。",
    "decide": "是否照交棒進 Verify；重啟 station 後重拍畫面、刪雜檔都排進收工清單。",
    "risk": "B、C、F 的 render reviewer 回 recapture，因為 28888 的 station 還在服務舊 bundle（仍寫「測站」），畫面沒有在新 bundle 上驗證；A 任務 3 的桌面 Pane 實機測試沒做；contract、seen、pane 三支測試在雜檔移除前仍紅。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : TODO 全表盤點，是否帶著 B、C、F 尚未 render 驗證的狀態進 Verify？",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 Verify；B、C、F 的重拍與雜檔清理已記到收工清單，在 station 重啟後處理。依交棒選此項。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 Build，不進 Verify；現在無法重啟 station，所以留下也補不了 render 驗證。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡；你重啟 station 後再回來，B、C、F 才能重拍並完成 ledger。"
        }
      ]
    }
  ],
  "next": "Verify：先重啟 station 重拍 B、C、F，再清雜檔讓三支測試轉綠"
}
```
