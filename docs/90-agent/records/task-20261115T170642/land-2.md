# Land — 修 fankeel 分支管理缺陷

004dcc0af docs: land record for branch-gap; close land-18
要求: 從 Trovara 的分支現況找出 fankeel skill 的分支管理缺陷，全部修好
做了什麼:
  - 收尾時看得到目前分支離 main 多遠：領先、落後、離開幾天、沒推幾筆，任務卡也會顯示
  - 不在 main 又沒開 worktree 時，收尾不再假記合併，改成用 land.js 的 --branch 真的併回，或記成 land stay 留在分支
  - 收尾一律問要併回還是留在分支；超過 branch.limit 又有沒推的 commit 時，會問要不要推所有遠端
  - 起跑在別的分支上時會問要切回 main 還是疊上去；用 branch.theme 宣告過的主題線不問
  - 可以用 land.js tag 從 main 打快照 tag，主題線併回時會問一次
  - implementer 先 detach 的 agent 分支併完就自動刪掉，land.js clean 改掃專案自己的 repo
  - 在子目錄 repo 裡跑 profile show，讀到的是那個 repo 的設定
為什麼這樣做: 新增 lib/branchgap.js 當唯一量法，land、start、任務卡都讀它；放棄預設開 worktree，因為 Trovara 的 docker 綁在主 checkout
驗過・沒驗過: 完整套件在鄰座修完紅燈後的 main 上跑過，剩 7 個紅燈在這次接手 build 的起點上就紅；沒在 Trovara 實際跑過新的收尾流程
花費: 合計 $48.85，6 小時 40 分；主 session（opus-5-5）$15.16；subagent 85 個（sonnet-5-5、opus-5-5、fable-5-2）$33.69。
還剩什麼: Trovara 實戰另開任務：role-workbench 併回 main、清 66 條 agent 分支、推兩邊遠端
suite: red at f783b68c as at base a0444a1f — clean after a merge removes the worktree and deletes the branch @slow; clean appends the sweep lines after a successful clean @slow; clean removes the task's scratch directory and keeps its reports; @slow --max 1 stops a single-page screenshot of a page that never answers, with no browser left behind; no frontmatter key nothing reads carries a repository path; every docs/ page that cites a sources.md report is in that row's Cited by, and every Cited by path exists; this project's own TODO.md is an index
紀錄: docs/90-agent/records/2026-11.md#r-2026-11-15-1916517e

整合：直接在 main 上（`task.js land direct`），沒有分支要併；profile 不 push，所以沒有 ci 行。版本 0.229.0（48d0df0a4），fankeel-dist 已拉到最新，外掛已更新到 0.229.0，重開 Claude Code 才會套用。

收工清單（`.fankeel/build/task-20261115T170642/queued.sh`，12 條排隊、1 條親手做）：
- 1–6、8–10、12：交棒期間被當成 merge／launch／push 擋下的讀檔與寫交接檔指令，那些步驟後來都由別的方式做完，不必再跑。
- 7：一條 context.js 事實（`projectRootFor` 先看 cwd 的 repo），已寫進決策紀錄與任務紀錄，不必再跑。
- 11：verify 的變異副本指令，scratch 已被 `task.js land` 清掉，不必再跑。
- 未進清單、被擋下的：`land.js clean`（關這個任務的行程、刪用完的 `worktree-agent-*` 分支與 `.claude/worktrees` 下的 agent worktree）。要你親手跑：`node F:/ymlab/fankeel-dist/scripts/land.js clean --session 1916517e-428f-450d-91db-f87a3b838aba`。
- h1：「暫停等鄰座」不會叫醒自己 → 本任務 land 後另開任務。
- 這次另記的待辦：station-102「總覽｜等鄰座沒顯示」、wait-2「wait.js｜自己提交也醒」。
- todo-check 仍報 prose-1 一條過時引用，是 565059f13 加的，不是這個任務的。

```json gate
{
  "plain": {
    "done": "我升到 0.229.0、寫了決策紀錄與任務紀錄、關了「agent 分支子目錄 repo 沒清」那條待辦、重產地圖，並把外掛更新到 0.229.0。",
    "result": "完整套件只剩 7 個基準上就紅的紅燈；整合記成直接在 main 上，沒有分支要併。",
    "decide": "要不要收工；收工後 land.js clean 要你親手跑一次。",
    "risk": "新的收尾流程沒在 Trovara 實跑過；agent worktree 和分支還沒清，因為交棒期間刪除被擋下。"
  },
  "questions": [
    {
      "header": "Land→收工",
      "question": "Land -> 收工 | fankeel : 修 fankeel 分支管理缺陷，收工？",
      "multiSelect": false,
      "options": [
        {"label": "Wrap up — 收工 (Recommended)", "description": "結束這個任務；紀錄在 docs/90-agent/records/2026-11.md#r-2026-11-15-1916517e。之後請親手跑一次 land.js clean。"},
        {"label": "Stay in Land", "description": "沒有待決的事；要先在這裡跑 land.js clean 或處理收工清單時選這個。"},
        {"label": "匯出並回顧", "description": "匯出這次的對話，接著回顧這次哪裡可以改進，把建議列給你核准；整個 session 經過一個 opus context，長的會花上萬 token，匯出檔包含這裡說過的一切。"},
        {"label": "暫停", "description": "先停在 land，紀錄與版本都已提交，之後再收工。"}
      ]
    }
  ],
  "next": "收工，之後親手跑 land.js clean，再另開 Trovara 實戰與等鄰座叫醒的任務"
}
```
