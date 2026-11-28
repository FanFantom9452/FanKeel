# Build 報告 — TODO 三段驗收（task-20261128T145612）

- lib/todolint.js、lib/todo.js、scripts/todo.js、scripts/todo-check.js — 新增 lint、done 實跑驗收、new／rewrite／amend 的 CLI 與擋繞過規則（A 到 D 組）
- lib/todo.js、scripts/todo.js +/- — 最後一輪把 close 對 conversation／live／detail 的 require 改成呼叫端傳入，解開 import 迴圈
- hooks/pane-survey.ts、scripts/station.js — Pane 詳情讀所有 `## 驗收` 段、station 新增 TODO 也過 lint（G 組）
- skills/ 三份加 land／retro-all／init 的 TODO 寫法 — 改成三段與驗收，done 被拒就停（F 組）
- docs/90-agent/todo/*.md — 75 條條目全部改寫成要做的／驗收／不算完成（E 組，56 檔在最後一批）
- tests/ — 新增與調整 lint、done、CLI、Pane、station 測試；最後補 init-todo-ask、todo-check-claims、todo-check-gap、todo-done-verify

done: 8 組合計 A 2 of 2、B 2 of 2、C 3 of 3、D 1 of 1 已記 complete；E 0 of 2、F 0 of 3（實為 2 項）、G 0 of 3 的程式與審查都做完，但 ledger 記不進去。原因：這三份計畫的 task-check.json 沒有基準，`complete` 因 `task check: red` 被拒；刪掉那個檔再跑 `suite.js --task-baseline` 才能解，而交棒中的刪除被擋，已排進收工清單。
docs-check: 修了這次造成的 2 條（station.md:1059、subagents.md:640），docs-moved 另順手重寫約 100 條舊位移；剩 126 條都是舊的
task-check: red（只有 `node scripts/ban-check.js` 11 行 renameSync，與主幹相同，無一個任務新增）
listed: 起點就紅：.: node scripts/ban-check.js、11 行（每個任務同一條）
deferred: 無
hands: none

suite: 8424 pass、1 fail @ 47eeb35c。唯一的紅是 tests/source.test.js（STATION-HISTORY-261124 與 template-first-design 的引用，屬於 task-20261128T124440，不是這次造成）。

## 這輪做了什麼
- E 組第二批審查：56 檔，lint 全 0 failing，一個審查者 + 一個確認者；確認成立三點（test-19 的門檻、station-ui-24 的五條 TODO 名稱、test-14 的連跑全套），已補回（commit 9186126bd）。判決路徑逐行附註是 lint 規則要求，不算缺陷。
- G 組第三項（Pane 詳情）的 render 審查回 `fix`：標籤仍是「完成條件：」（由 TODO pane-39 追蹤）、頁面 fixture 沒畫 `## 驗收` 條目、tap-target 與 412 橫向捲動是舊問題。依裁決不在 build 修；因此這項 `fix` 沒記進 ledger，verify 要手動打開一條有驗收的詳情看。
- 抓出並修掉這次自己造成的紅：map-reading-order（B 組新增的 require 讓 import 迴圈變大）、init-todo-ask、todo-check-claims、todo-check-gap。
- pane-39 改引程式碼行，todo-check 現在 0 問題。

## 風險與未查
- E、F、G 沒記 `complete`（見上），verify 的分母會顯示 7 of 12 以外的缺口。
- 弱證明（不算缺陷）：flaky-1/3/4、test-1/14/8 等 `run:` 現在已綠；很多 count-matches 只比字；design-37、entry-1、explain-2 等對新檔名是猜的；away-14、audit-10 等只有 `user:`。
- 設計缺口：`measured-no-change` 容許數字沒達標、`heardIn` 不看時間戳；`--command` 讓白名單的 suite.js 跑任意命令；station 表單回覆怎麼顯示 lint 行沒驗；`registry.md:873`、`lib/todo.js:36`、`scripts/todo-check.js:283` 仍有「完成條件」字樣。
- 3 個 map-reading-order 以外還有 `live <-> registry <-> shelf` 迴圈未檢查。
- 渲染：render 審查沒有 mockup；沒跑 `--stress`。
- 還剩什麼（收工清單）：刪三份 task-check.json 後重跑基準與 `complete`；刪主 checkout 的 inject-8/9/10、upstream-1、station-ui-28、pane-39 未追蹤副本；清 scratch 與 `.claude/worktrees/*.bak`；`.claude/worktrees/agent-*` 的隔離 worktree。

reads:
docs/90-agent/reference/todo.md — 新的三段寫法與 lint 規則
lib/todolint.js — lint 實作
lib/todo.js — close／verifyClose／heardIn
scripts/todo.js — new／rewrite／done／lint
hooks/pane-survey.ts — Pane 詳情讀驗收
F:/ymlab/fankeel/.fankeel/build/2026-11-28-todo-acceptance-g-surfaces/progress.md — 裁決與 render 結果

```json gate
{
  "plain": {
    "done": "八組計畫的程式、測試與 76 條 TODO 條目都改完並審查過，最後修掉自己造成的五個紅測試。",
    "result": "快測試 8424 過、1 失敗，那一個是別的任務留下的 source.test；ledger 只有 A 到 D 組記了完成，E、F、G 因為 task-check 沒有基準而記不進去。",
    "decide": "是否進 verify；E、F、G 的 complete 要等收工時刪 task-check.json 重跑基準後補記。",
    "risk": "Pane 詳情的 render 審查回 fix 未處理、很多驗收只是弱證明、source.test 紅燈不是這次造成。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : TODO 三段驗收，build 已完成，要進 verify 嗎？",
      "options": [
        {"label": "Go to Verify (Recommended)", "description": "快測試只剩 source.test 一個別人的紅；E、F、G 的 complete 排進收工清單，verify 會逐條檢查驗收與 Pane 詳情。"},
        {"label": "Stay in Build", "description": "留在 build 再處理 Pane render 的 fix 與弱證明，但不能刪 task-check.json，complete 仍記不進去。"},
        {"label": "暫停", "description": "先停在這裡，等你決定是否放行刪除 task-check.json 後再補記 ledger。"}
      ]
    }
  ],
  "next": "Build 完成，進 Verify；E、F、G 的 complete 待刪 task-check.json 後補記"
}
```
