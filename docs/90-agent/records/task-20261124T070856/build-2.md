# Build 第二輪：修 verify 確認的五個問題

五個問題都已修好，由一個 opus implementer 實作，一個 reviewer 審過，審出的三點再由一個 implementer 補完；程式在 worktree F:/ymlab/fankeel/.claude/worktrees/agent-a0cd182703f27d4eb，尚未提交，等控制端依 commit 檔 cherry-pick。

- scripts/residue.js +75/-… — 暫存樹要「`.git` 建立超過 24 小時且 2 小時內沒有檔案被改」才刪；holdsWork 除了作者、日期、subject，還要分支提交的增刪行都出現在對應的 HEAD 提交
- lib/worktree.js +6/-2 — registered() 同時比 norm 與 real，`real` 終於被用到
- scripts/orient.js +3/-2 — sweep 出錯時印 `worktrees: not read — <原因>`，不再靜默（照 scripts/task.js:2221 的措辭，該處不是「讀不到」）
- tests/worktree-remove.test.js、tests/residue-sweep-gc.test.js、tests/worktree-limit.test.js — 新測試；registered() 恆為 false 與只用 norm 兩種破壞各讓兩個測試變紅，暫存樹三種情況、amend 後的提交（加行與刪行各一）、orient 錯誤行都有紅燈證明
- docs/01-guide/scanners.md、docs/90-agent/plans/2026-11-24-worktree-gc-design.md、…-d-docs.md、docs/90-agent/reference/documents.md — 條件改寫；documents.md 的 orient.js 引用行號 287 改 288，因為 orient.js 多了行

done: 5 of 5 — 無 ledger（verify 時未 init），以 verify.md 的五點為分母
docs-check: clean（改到的頁無發現；design.md:7 指向 judgements/2026-11-24-worktree-gc-open-points.md 的斷連結早於本輪，未動）
task-check: none
listed: none
fast suite: 未在本輪跑；實作者跑了相關測試共 220 通過 0 失敗，另一輪 137 通過 0 失敗

已接受的限制（Ruling）：holdsWork 比較的是「行集合」，不分檔案與次數，所以只重複既有行、或把相同文字搬到別的檔案的 amend 仍算已落地；純二進位、純改權限、純改名的提交一律視為已含。這比原本的洞窄很多，design §3 與 holdsWork 註解已如實寫明。

沒檢查：macOS /private 與 Windows 8.3 短檔名；上一輪 reviewer 用記憶體內 hook 套用破壞，非真檔案；未重跑完整 fast suite；SKILL.md 的 claude/* 確認步驟仍寫 `git worktree remove`（skills，不在這五點內）。orient 約 2.0 秒依指示未動。

reads:
scripts/residue.js — 暫存樹那段與 holdsWork／changedLines
lib/worktree.js — registered()
tests/worktree-remove.test.js — 兩個新測試
docs/01-guide/scanners.md — 改寫的 44、46 行

```json gate
{
  "plain": {
    "done": "修了 verify 確認的五點：暫存樹加入沒人在用的條件、判斷分支是否已併入時加比對增刪行、registered() 接上 real、補會變紅的測試、orient 出錯會印提示。",
    "result": "相關測試 220 通過 0 失敗，各新測試都用破壞驗證會變紅；reviewer 審出的文件舊句與缺少刪行測試也已補上。",
    "decide": "是否進 verify 重新驗證，或留在 build 再看。",
    "risk": "判斷分支是否已併入時只比行集合，重複既有行的 amend 仍會漏；macOS 與 8.3 短檔名沒檢查；這輪沒重跑完整 fast suite。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : worktree gc，五個問題都修了，要進 verify 嗎？",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進 verify 重跑 fast suite、docs-check 與對抗審查，確認這五點真的被修掉；修改在 worktree 裡，由 commit 檔提交後才會進分支。"
        },
        {
          "label": "Stay in Build",
          "description": "再留在 build，例如要先改掉行集合比較的限制；目前它是已記錄的接受限制。"
        },
        {
          "label": "暫停",
          "description": "停在 build；改動在 implementer 的 worktree，尚未提交，commit 檔已備好。"
        }
      ]
    }
  ],
  "next": "五點已修並待提交；等你決定進 verify 或留在 build。"
}
```
