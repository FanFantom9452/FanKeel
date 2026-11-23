# 建置收尾報告：handoff-upstream 五組

五組都已落在 fk/3afce359（A 397ebb3cb、B 4891d3771、D e3a88175b、E ca28eda9b、C eff4ebeec），沒有未完成的任務，也沒有交給使用者的 hands。

- lib/upstream.js、scripts/upstream.js、tests/upstream.test.js (new) — A 組：上游 CLI（sources、negations、brief、tally）
- scripts/todo.js +36 — B 組：`todo.js new --from` 跑判決否定比對
- skills/fankeel-ask、fankeel-design、fankeel-verify、agents/fankeel-todo-writer.md — D 組：兩輪冷讀與上游對照
- scripts/task.js +79、lib/render.js +26、tests/task-upstream.test.js (new) — C 組：離開 survey、design、verify 時檢查上游；第一站先讀判決與原話
- tests/skill-size.test.js +3/-3 — E 組：三份 skill 的大小上限依實測調高

done: 5 組全落地（A、B、D、E、C）；各組的 ledger 因主樹有同名舊記錄而無法逐組寫入，所以我沒有用 `ledger.js show` 的數字，改以 git log 與各組報告為準。
docs-check: 193 行輸出都在與本任務無關的舊頁（decisions、todo、舊 plans），沒有一行指向本任務的檔案；我沒有修。
task-check: none（沒有跑，本專案沒有宣告 task tier 的結果可讀）
listed: none
快速 suite：7511 過、0 敗（@ eff4ebee）。全分支審查（一位 reviewer）跑了四個相關測試檔，50 過、0 敗，跨組的旗標與輸出格式都對得上，禁改的四個檔案沒被碰。

未能確認：reviewer 沒有把分支拿掉看測試會不會變紅；各組 implementer 與 reviewer 也因 hook 擋寫入沒實跑 mutation。

審查留下兩點，我都沒有改：
1. docs/02-architecture/layout.md:137 沒有列新的 `scripts/upstream.js` 與 `lib/upstream.js`，是文件落差，不是行為錯誤；不在計畫內，建議 verify 判斷要不要補。
2. skills/fankeel-design/SKILL.md:303 要求只要 `sources` 印出 `words` 就冷讀，但 task.js 的 `upstreamRefusal` 只在有判決時才擋；只有原話沒有判決的 TODO 不會被強制。大概是刻意的，但兩邊讀起來不一致。

reads:
docs/90-agent/plans/2026-11-24-handoff-upstream-index.md — 切分計畫的索引與共用介面
scripts/task.js — upstreamRefusal 與 cmdStage 的新檢查
skills/fankeel-design/SKILL.md — 第 303 行附近的冷讀規則，對照上面第 2 點
docs/02-architecture/layout.md — 第 137 行附近，對照上面第 1 點

```json gate
{
  "plain": {
    "done": "五組計畫的 commit 都已進這個任務的分支，快速 suite 7511 過、0 敗，全分支審查沒有擋下的問題。",
    "result": "上游檢查、todo.js --from、三份 skill 的冷讀規則、第一站先讀判決都已就位。",
    "decide": "是否進 verify；layout.md 沒列新腳本、design skill 與 task.js 對只有原話的 TODO 規則不一致，兩點留給 verify 判斷。",
    "risk": "沒有實跑 mutation，也沒把分支拿掉看測試變紅；各組 ledger 沒逐組記錄。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : handoff-upstream-index，建置已收尾，進 verify 嗎？",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify 逐項核對需求與上游；layout.md 少列新腳本、design skill 與 task.js 對只有原話的 TODO 規則不一致，這兩點會帶過去判斷。"
        },
        {
          "label": "Stay in Build",
          "description": "留在 build，先補 layout.md 的腳本列與統一那條冷讀規則，再重跑快速 suite；多花一輪，但 verify 會少兩個待辦。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，不進 verify；已落地的 commit 都在 這個任務的分支，之後可從 verify 接手。"
        }
      ]
    }
  ],
  "next": "建置完成，等你決定進 verify、留在 build 或暫停"
}
```
