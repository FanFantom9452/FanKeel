---
status: decision
last_verified: 2026-11-24
---

# worktree gc：收尾集中到 residue.js --sweep（11-24）

一句話：worktree 的收尾全交給既有的 `residue.js --sweep`，land 與 `task.js start` 都會跑它。它認得已落地的 `fk/<id8>`、超過一天沒人用的暫存樹和孤兒目錄，刪除一律經 `lib/worktree.js` 的 `removeWorktree`。`claude/*` 只列出來，交給人確認。

設計在 [../99-archive/2026-11-24-worktree-gc-design.md](../99-archive/2026-11-24-worktree-gc-design.md)，各組計畫的索引在 [../99-archive/2026-11-24-worktree-gc-index.md](../99-archive/2026-11-24-worktree-gc-index.md)。四個開放點的判決是 [../90-agent/judgements/2026-11-24-worktree-gc-open-points.md](../90-agent/judgements/2026-11-24-worktree-gc-open-points.md)，pick 為 1A+2C+3B+4C。

## 決定

- 刪 worktree 只走 `removeWorktree`：先讓 git 刪，git 解除登記後目錄還在，才補刪殘殼。git 拒絕刪有未提交修改的樹時，一律保留。
- `residue.js --sweep` 會刪四種：已落地且 session 已結束的 `fk/<id8>`，兩小時沒動的孤兒目錄，超過 24 小時、兩小時內沒改過的暫存樹，以及目錄已不在的登記。
- 「已落地」除了 `git cherry`，也認作者、author date、subject 都相同，而且增刪行都在 HEAD 那筆裡的 commit。
- `residue.js --dry-run` 只印會刪與會留的清單。orient 和 land 會印一行 `worktrees:`。新的 profile 鍵 `worktree.limit` 預設 10，閒置數超過時只提醒，不擋建立。
- `claude/*` 分支與 worktree 不由程式刪，land 收尾時問一題，讓人決定。

## 為什麼

- 11-24 那天手清了 41 個 worktree、約 20 個孤兒目錄。原本為了省事引進 worktree，結果累積到要花更多時間收拾。
- 擴充 sweep，每次 land 就會生效。另寫一支 `worktree.js` 要多一個入口，也要多記一個指令。
- 實測發現，含 junction 的目錄 git 刪不乾淨，會留下殘殼，所以要有一個共用的補刪。
- 建立方抓不到自己被中途砍掉的情況，只有事後掃描才看得到，所以不要求建立方自己收尾。

## 放棄了什麼

- 獨立的 `worktree.js gc` 指令。
- 用 `worktree.limit` 擋住新的 worktree。
- 比對未提交的 diff，去判斷它是否已經進了 main。
- 已知限制：比對增刪行的集合，騙不過它的只有一種 amend，就是只動空檔案、只搬文字、或只重複既有行的那種。
- 這次沒做的：land skill 的 `claude/*` 步驟改走 `removeWorktree`（land-19），交代 `land.js clean` 的 unregistered 行（land-20），以及 audit skill 補 `--sweep`（audit-14）。
