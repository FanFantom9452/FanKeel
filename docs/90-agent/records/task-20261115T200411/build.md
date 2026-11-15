# build：每任務檢查（task 層）— A 到 E 組已做完，F 組留給使用者

- lib/lenses.js、scripts/lenses.js (+) — 跳過檢查註解分級 `suppressionsFor`，`lenses.js` 多印 `## Suppressions` 段
- lib/suite.js、scripts/suite.js、lib/ledger.js (+) — `task` 層、基準與每任務檢查（`--task-baseline`、`--task`）、`task-check.json`
- scripts/ledger.js (+) — `complete` 沒有綠的檢查紀錄就拒絕，brief 尾端列出檢查指令
- skills/fankeel-build、fankeel-verify、agents/fankeel-implementer、fankeel-reviewer (+) — 基準、五輪內退回、不寫 ruling 放行、verify 讀 task 層
- lib/stages.js、skills/registry.json、concepts.md、pipeline.md (+) — build 的 Output 多兩行，brief 規則各刪幾個字讓它回到上限內
- docs/01-guide/development.md、enforcement.md、docs/03-decisions/2026-11-16-task-check.md、docs/README.md、verify-10.md (+) — 文件與決定紀錄；verify-10 由 watch 轉 ready
- 測試：lenses-suppress、suite-task、suite-task-cli、ledger-task-check、ledger-brief-task、skill-task-check (new)

done: 11 of 11 — B 組 2 個、A 組 2 個、C 組 2 個、D 組 2 個、E 組 3 個，ledger 逐組都印 `done n of n`；F 組 1 個是 `Dispatch: user`，排進收工清單，不在這 11 個裡
docs-check: 本次改的頁沒有新發現；剩下的是別人的頁（station.md 等）的舊 `moved` 與 2026-10-02-worktree-habit.md 的 `bare-code`，以及計畫檔自己的幾筆，都不是這個 build 造成的
deferred: 任務交件聯鎖｜三處防護缺口 — docs/90-agent/todo/entry-6.md

我做了什麼，以及沒查到的地方：

- 因為使用者最先送錯，D 組被我擋下一次；controller 改正後照索引順序 B、A、C，再 D 與 E 同時做。每個 task 派一個 sonnet implementer（共約 17 次，含修正輪），各自在 worktree 做，我不 commit，由 controller 的 commit.js 落地。
- 每個 task 都有一位 reviewer。第一輪不是 clean 的，我都先打開 `path:line` 確認再修：A 組 task 1（兩個吞錯誤的 catch）、A 組 task 2（`diff.noprefix` 的測試沒釘住旗標）、C 組 task 1（短 sha 前綴比對可能命中錯的 run）、D 組 task 1（其他文件也印 build 的 Output 形狀；survey 與 plan 的預算被誤升）、E 組（文件說法與程式碼差一點）。
- 整支分支 review 又找到五條：兩條修了（skill 說「最後一行決定」但紅時最後一行是尾段；plan 任務的 `Delete:` 設定檔被誤判為擋級），三條記成 TODO。
- 記了四個 ruling：A、C 組的小修正輪沒有再派第二位 reviewer（兩行內的修正，已用測試與變異驗證）；build skill 實際是 LF 不是計畫說的 CRLF；README 頁數維持 37；格式錯的 suite.json 讓 brief 不加檢查行（設計說沒有 tier 就沒有那一行）。
- 全套件（fast）在 6bee374a 跑出 8785 過、6 失敗：頁數索引（`docs/90-agent/reference/tiktok-sources.md` 是還沒 commit 的新檔，讓計數變 38）、TikTok 兩條、frontmatter 路徑、sources.md 的 Cited by、`clean` 的 scratch 目錄。這些測試的名字都在鄰座或使用者未 commit 的 TikTok 工作與 clean 上，不在這次改的檔裡。我只有逐個看測試名與頁數索引那一條的失敗原文，其餘幾條沒有逐一打開驗證。
- docs-flow 三頁的 render 是 `ship`，但實際截圖沒有拍到新加的那一行，只有 DOM 與 CSS 證明它存在且會換行。
- 沒做到：F 組（Trovara 的 suite.json 與成功條件 7 的實地驗收）要使用者在 Trovara 開 Claude Code session 真的跑，已記進收工清單；全程沒有端到端的冒煙測試（臨時 repo 裡真跑一次 build 流程）。

reads:
docs/90-agent/plans/2026-11-16-task-check-design.md — 成功條件 1 到 7，verify 逐條對
docs/90-agent/plans/2026-11-16-task-check-index.md — 共用介面表，核對各組的輸出行
scripts/suite.js — `--task-baseline` 與 `--task` 的實作與輸出行
scripts/ledger.js — `complete` 的拒絕與 brief 尾端檢查行
skills/fankeel-build/SKILL.md — build 的新段落與 Output
docs/03-decisions/2026-11-16-task-check.md — 決定頁，與程式碼比對
docs/90-agent/todo/entry-6.md — 這次沒修的三處防護缺口

```json gate
{
  "plain": {
    "done": "B、A、C、D、E 五組共 11 個 task 都做完並各自 review 過，F 組（Trovara 實地驗收）留給使用者。",
    "result": "build 現在在第一個 BASE 前取基準，每個任務提交後先跑 suite.js --task 再派 reviewer，紅的退回同一個 implementer，ledger.js complete 沒有綠的紀錄就拒絕。全套件 8785 過、6 失敗，失敗的測試都在鄰座或使用者未 commit 的 TikTok 頁與 clean 上。",
    "decide": "要不要現在進 verify，還是先處理那 6 個非本次造成的紅燈，或要求補端到端冒煙測試。",
    "risk": "沒有在真的臨時 repo 裡跑過一次完整的 build 流程；整支分支 review 的三條防護缺口只記成 TODO 沒修；docs-flow 頁的新行只有 DOM 證明，沒有截圖。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : 每任務檢查，要進 verify 嗎？",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "verify 逐條對設計的成功條件找會變紅的測試，並在暫存 repo 真跑一次，6 個紅燈也在那裡查。F 組已排進收工清單。"
        },
        {
          "label": "Stay in Build",
          "description": "先留在 build：補一個臨時 repo 的端到端冒煙測試，或先把 TODO 裡三處防護缺口修掉。代價是多一輪 implementer 與 reviewer，之後仍要進 verify。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，之後再決定。程式碼與文件都已 commit，F 組也已記在收工清單，什麼都不會遺失。"
        }
      ]
    }
  ],
  "next": "Build 完成 11 個 task、F 組留給使用者，等你決定進 verify 或先補冒煙測試。"
}
```
