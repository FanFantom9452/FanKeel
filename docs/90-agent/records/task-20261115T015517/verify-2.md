# 卡頓取證 verify 第二輪

結論：上一輪退回的缺陷已修好，四個突變檢查這次真的跑了，三個被測試殺掉、一個存活。存活的是 `lib/stall-report.js:69` 的平手選擇（兩張警報快照 CPU 相同時選最新的），沒有任何測試守它。它只影響報告引用哪一張快照，不影響快照、看門狗或關程序的範圍，所以我認為可以帶著它進 audit，但照規則它是一個要回 build 補測試的列，由你決定。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --root F:/ymlab/fankeel --session c4ec5cd5-2782-4ea0-aa15-30dc1843420d --fast
suite: 8535 pass, 1 fail @ f521362c — retried tests/land.test.js alone, passed: clean removes the task's scratch directory and keeps its reports
```

```
$ node --test tests/stall-report.test.js tests/land-clean-procs.test.js
ℹ pass 19  ℹ fail 0
```

突變檢查在 `.fankeel/worktrees/c4ec5cd5`（HEAD f521362c2）上跑，每個突變前後 `git diff --stat` 都是空的，我最後再看過 `git status --short` 也是空的。

| 突變 | 前 | 後 | 結果 |
|---|---|---|---|
| lib/stall-watch.js:259 `cur.status !== 0 &&` 改 `false &&`（crontab -l 失敗不再回報） | 36 過 | 31 過 5 敗 | 殺掉 |
| lib/stall-watch.js:129 schtasks 的 `absent` 改成永遠 false | 36 過 | 32 過 4 敗 | 殺掉 |
| scripts/land.js:51 `TUNE_SERVE.test` 條件改 `true` | tests/land.test.js 17 過 | 17 過 0 敗 | 存活於 land.test.js；但 tests/land-clean-procs.test.js:100 的 @slow 測試殺掉它（5 過 → 4 過 1 敗） |
| lib/stall-report.js:69 `>=` 改 `>`（平手選最舊） | 14 過 | 14 過 0 敗 | 存活，未被任何測試涵蓋 |

套用 4、殺掉 3、存活 1（`lib/stall-report.js:69`）。land.js:51 那條只被 @slow 測試守住，所以 fast suite 不會紅，land 階段會跑到它；這點要記在 risk。

- 沒有基線時報告與 docs/01-guide/stall.md:115 一致 — held：新測試 tests/stall-report.test.js:285 起用真正的 `report()`，斷言程序段不含「基線」與「+」，空資料時寫「這筆快照沒有程序資料。」，我重跑 19 個測試全過。
- fast suite — held（8535 過；那條 land 紅單獨重跑通過，原因是套件自己的程序被當成殘留，與本次無關）
- 四個突變檢查 — 3 killed、1 survived（見表）
- docs: none（本輪沒動 docs/；docs-check 剩下的是早於本次的 docs/90-agent/todo 舊報告引用）
- fixed here: none
- adversary: 本輪未再派；上輪已派過，質疑的缺陷與突變兩項這輪都已處理。仍無法在此驗證：`conhost.exe --headless` 真實執行、非 Windows 的 launchctl／systemctl／crontab 錯誤文字、@slow 測試（land 會跑）。

reads:
lib/stall-report.js — 第 64-70 行，pickCited 的平手選擇（突變存活處）
tests/stall-report.test.js — 要補一個兩張警報 CPU 相同的測試
tests/land-clean-procs.test.js — 第 100 行，守住 TUNE_SERVE 範圍的 @slow 測試

```json gate
{
  "plain": {
    "done": "我確認沒有基線的報告已與 stall.md 一致，並在這個任務的 worktree 上真的跑了四個突變檢查。",
    "result": "快速套件 8535 通過；四個突變殺掉三個，存活的是 stall-report.js:69 的平手選擇。",
    "decide": "要帶著這個未被測試守住的平手選擇進 audit，還是回 build 補一條平手測試。",
    "risk": "land.js:51 只由 @slow 測試守住，land 才會跑；conhost --headless 與非 Windows 的錯誤文字從未真跑。"
  },
  "questions": [
    {
      "header": "Verify→Audit",
      "question": "Verify -> Audit | fankeel : 卡頓取證，四個突變殺三個，存活的平手選擇要不要補測試？",
      "options": [
        {"label": "Go to Audit (Recommended)", "description": "進 audit：存活的只有報告引用哪張警報快照的平手規則，不影響快照與關程序；land.js:51 由 @slow 測試守住，land 階段會跑。"},
        {"label": "Back to Build", "description": "回 build：補一條兩張警報 CPU 相同、應選最新的測試，讓 lib/stall-report.js:69 的突變被殺掉；多一輪 build 與 verify。"},
        {"label": "Stay in Verify", "description": "留在 verify：不改任何東西，等你想看更多證據再決定。"},
        {"label": "暫停", "description": "先停在這裡，所有提交都留在這個任務的分支上，之後再接。"}
      ]
    }
  ],
  "next": "Verify 第二輪完成，四個突變殺三個，等你決定進 audit 或回 build 補測試。"
}
```
