# Build 收尾報告：TODO 全表盤點

- lib/profile.js +1/-1 — worktree 說明補上 `.claude/worktrees` 那句，讓產生的設定表與指南一致
- assets/station/station.css +3/-2 — station-92 手機規則還原成原本一行，圓角與邊框改放第二個 media 區塊
- docs/ 與 skills/fankeel-survey/SKILL.md — docs-moved 機械改行號；away-entrance 決定頁拆一個過長句子

done: 8 of 8 — ledger（任務 1 至 8 皆完成，範圍 4c955d93c..de6b97ac1，收尾修正 de6b97ac1..8a9324ce9）
docs-check: 修了 `long-sentence` 一條與 docs-moved 可機械改的行號；仍留 18 條行號漂移（多數是本次之前就有的 reference 頁引用，`lib/station.js`、`hooks/guard.js`、`lib/docs.js` 等），未再送第二輪。

快速測試：第一次 7580 過 2 敗（profile 表與 station-92 的精確比對，都是本次任務造成），修正後 7582 過 0 敗。全分支審查（一個 reviewer）無阻擋，三條小意見：`hooks/gate.js` 的 `backGate` 沒檢查問題是否屬於本站、`awayAnswers` 的 `stage` 參數沒用到、`lib/guard.js` 的 `PROFILE_PATH` 略寬，皆未動。

已清掉本任務留下的測試站（port 28897、28899，命令列與父程序都屬本 session）。另外，我誤跑了一次 `git checkout` 還原 `docs/01-guide/profile.md`，只丟掉我自己剛產生的暫時改動，無其他影響。

reads:
- .fankeel/build/task-20261110T211738/build-g1.md — 各任務做了什麼、哪些尚無 render 判定
- .fankeel/build/task-20261110T211738/render-3.txt — 任務 3 的 render 判定（不涵蓋任務 4 的頁面）
- docs/90-agent/plans/2026-11-11-todo-patrol-4.md — 計畫與各任務完成條件
- tests/serve.test.js — 任務 8 的緩解，flaky-5 是否仍出現

```json gate
{
  "plain": {
    "done": "八個任務都完成並提交，整套快速測試 7582 過 0 敗，全分支審查沒有阻擋項。",
    "result": "預答停止涵蓋 session 記錄、已在 .claude/worktrees 就不再開 fk worktree、週報標題在窄螢幕獨佔一列、away 預答整條路線、Back to 每站預答一次、serve 測試加等待。",
    "decide": "是否進入 Verify，讓 verify 檢查英文封存設定頁與 serve 測試偶發失敗。",
    "risk": "任務 4（英文封存設定頁）是拿任務 3 的 render 判定檔標為完成，該檔並不判這一頁，只有探針測試、沒有 render 審查；serve 測試偶發失敗 沒有重現（前後各 24 次都 0 次失敗），所以任務 8 只是緩解，不是證明修好；docs-check 仍留 18 條多為舊的行號漂移。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : TODO 全表盤點，要進入 Verify 嗎？",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進入 Verify：測試全綠，但英文封存設定頁（任務 4）沒有自己的 render 判定、serve 測試偶發失敗 只是緩解，這兩項留給 verify 檢查。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 Build：先替任務 4 補一次 render 審查，或處理 docs-check 剩下的 18 條行號漂移，再進 Verify。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，不進 Verify；任務與提交都已落地，之後可從 Verify 接手。"
        }
      ]
    }
  ],
  "next": "Build 完成：8 of 8，快速測試全綠；任務 4 無 render 判定，等你決定進 Verify。"
}
```
