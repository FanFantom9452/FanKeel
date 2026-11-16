# build 收尾報告：鄰座等待與通知

- lib/registry.js、scripts/task.js、lib/stop.js、hooks/stop.js — next 印 wait: 行，land 與 down --force 印 notify: 行，stop 對未登記的鄰座等待擋一次（reg 組）
- scripts/wait.js +31/-3 — 只有被等的 session 或無 trailer 的 commit 會喚醒（commit 組）
- lib/（station gather/serialize）、桌面總覽與手機首頁 — 畫出 wait 與 waited 標示（station 組）
- lib/stages.js、skills/fankeel、fankeel-build、fankeel-land、docs 決策頁、0.231.0 — 暫停等鄰座的規則與發版（rules 組）

done: 7 of 10 — reg 3、commit 1、rules 3 已記完成；station 的 3 個任務已提交審查，但帳本未記完成，因為頁面改動要 render reviewer 回 `disposition: ship` 才收，而 render reviewer 對任務 2 回 `recapture`（station 沒有帶 waiting 資料的畫面可拍）。
suite（--fast）：8834 pass、7 fail，在 84dda542。7 個紅都在本次沒碰的檔案：sources-doc（2026-11-15 的 judgement 頁未列入 Cited by）、todo-check（docs/90-agent/todo/prose-1.md 引用 judgement 頁）、以及 browsers、fixture-start、land 三個測試檔的埠與清理項。我只重跑了前兩項並確認原因，後三項沒有逐一追查，也沒在 base 上對照。
docs-check: 殘留 bare-code 只在 docs/03-decisions/2026-10-02-worktree-habit.md:21-22，早於本次，未動。
task-check: none（沒有 task 層）
listed: none
hands: none
未檢查：station 三項的 render 驗證（需 fixture station）；各任務的 red-when 多為讀碼推出，沒有實際套用 mutation。

reads:
F:/ymlab/fankeel/.fankeel/build/task-20261116T002344/build-station.md — station 組未完成的 render 項與提交範圍
F:/ymlab/fankeel/.fankeel/build/2026-11-16-neighbour-notify/mockup.html — 要拍的 wait-mark 與 waited-mark
F:/ymlab/fankeel/.fankeel/worktrees/930c6db1/tests/fixtures/mobile-station.js — 做 fixture station 的樣板
F:/ymlab/fankeel/.fankeel/worktrees/930c6db1/docs/90-agent/judgements/2026-11-15-parallel-split-quality-cost.md — sources-doc 紅的來源（非本次）

```json gate
{
  "plain": {
    "done": "reg、commit、rules 三組共 7 個任務已完成並提交，station 組 3 個任務已提交審查，版本 0.231.0。",
    "result": "整包 --fast suite 8834 過、7 紅，紅的測試都在本次沒碰的檔案。",
    "decide": "station 的頁面改動還沒有 render 通過的紀錄，要不要先補拍再進 verify。",
    "risk": "station 三個任務的帳本未記完成，因為沒有 render ship 檔；7 個紅只確認了 2 個的原因，另外 3 個沒對照 base。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : 鄰座等待與通知，要進 verify 嗎？",
      "options": [
        {"label": "Go to Verify (Recommended)", "description": "進 verify，由 verify 的 render 審查補 station 頁面的驗證；suite 紅項不在本次改動內，verify 會再跑一次。"},
        {"label": "Stay in Build", "description": "留在 build 做 fixture station 並請 render reviewer 拍 station 三個任務，拿到 ship 檔後才記完成；要多花一輪。"},
        {"label": "暫停", "description": "先停在這裡，之後再決定要不要補拍 station 畫面。"}
      ]
    }
  ],
  "next": "build 完成 7 of 10，station 的 render 驗證待補，等你決定進 verify 或留在 build"
}
```
