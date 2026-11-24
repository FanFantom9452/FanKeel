# Verify 報告：worktree gc

結論：fast suite 與 docs-check 的結果可用，orient 約 2.0 秒可接受；但對抗審查有 5 條被推翻的主張，其中兩條（暫存樹可能被刪、realpath 比對沒接上）要回 build 修。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session c0702a43-56de-423a-a80e-d643fc089bec --fast --root F:/ymlab/fankeel
suite: 7551 pass, 3 fail @ db8ebc98 — retried tests/station-v2-bundle.test.js alone; still red
```

```
$ FANKEEL_BROWSER="C:\Program Files\Google\Chrome\Application\chrome.exe" node --test tests/station-v2-bundle.test.js
ℹ tests 12 / ℹ pass 12 / ℹ fail 0
```

```
$ node scripts/orient.js（在 worktree 內跑三次，機器閒置時）
2053 ms / 1947 ms / 1994 ms，輸出 `worktrees: 0 閒置 (1 可清 — residue.js --sweep)`
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
只剩 bare-code 等舊頁的提示（docs/03-decisions/2026-10-02-worktree-habit.md:21 等），不是本次改動
```

- fast suite 全綠 — held（那 3 個紅燈全在 tests/station-v2-bundle.test.js，因為沒設 FANKEEL_BROWSER；設了 Chrome 路徑單獨重跑 12 通過 0 失敗，與本次改動無關）。build 報告寫的 7554／0 失敗，我這次跑出 7551／3，差在瀏覽器環境。
- orient 約 2.4 秒是否可接受 — held：閒置時整支 orient 實測約 2.0 秒（含 node 啟動），沒有超過太多，建議接受。先前量到 15 秒以上是因為 suite 同時在跑。
- removeWorktree 在 git 拒絕髒樹時不會刪目錄 — held：靠的是「`.git` 還在、且 git 沒說 not a working tree」這一條，不是 realpath。
- removeWorktree 以 realpath 比對路徑 — did not hold：lib/worktree.js:21 定義了 `real`，但 33-34 行的 `registered()` 只用 `norm()`，`real` 從未被呼叫；commit bcf26aaa0、build.md 與 context.md 的說法都不實。實際後果：路徑拼法與 git 列出的不同時，Windows 一秒重試被跳過，檔案被鎖會被當成拒絕。
- sweep 只刪沒人在用的 worktree — did not hold：暫存樹（fankeel-drive-plugin-*、fankeel-base-*）在 scripts/residue.js:622-640 只看 HEAD 提交超過 24 小時就 force 移除，沒檢查有沒有人在用；drive.js:130-134 與 suite.js:352-355 都可能用超過一天的舊提交建樹，另一個 session 的 `task.js start` 或 land 同時 sweep，就會刪掉執行中的樹。規格 §2 同樣有這個洞。
- 「已落地」判斷 — did not hold（有前提）：scripts/residue.js:493-500 用作者、作者日期、subject 三者相同算已落地；`--amend` 或 squash 都不改這三項，所以先落地過的提交後來又被修補，分支會被 `branch -D`，修補內容只剩懸空物件。需要 session 已結束、安靜 2 小時且工作樹乾淨才會發生。
- 測試能失敗 — did not hold：tests/worktree-remove.test.js:75-90 即使 `registered()` 恆為 false 也綠；沒有測試涵蓋使用中的暫存樹，也沒有以不同拼法登記的樹。
- orient 失敗不會被藏起來 — did not hold：scripts/orient.js:158 `catch` 回 null，sweep 出錯時使用者看不到任何提示，而 scripts/task.js:2156 會印一行「讀不到」。影響小（只是提示行）。
- docs: 沒有因本次改動而變假的頁面；docs-check 剩下的是舊頁的既有項目。（SKILL.md 的 claude/* 確認步驟仍寫 `git worktree remove`，屬 skills，歸 build。）
- fixed here: none（沒有只在 docs 的錯，沒派 fixer，沒有 verify-commit.md）
- adversary: 一個 opus reviewer 加一個 opus 確認者；5 條全被確認（5 CONFIRMED、0 PLAUSIBLE、0 DROPPED）→ build。資安面 0 發現。

沒檢查：兩個 registry 並存時（lib/projects.js twoRegistries）`findStateRoot` 會漏掉活著的 session；Windows 真的能對髒樹回「is not a working tree」的情形；macOS 與 8.3 短檔名；對抗審查沒有讀 subagent transcripts。ledger 沒有 init，所以沒有逐任務的 verifier，整體在本 session 驗證。

reads:
scripts/residue.js — 暫存樹那一段 622-640 與 holdsWork 493-500，是要修的地方
lib/worktree.js — `real` 未接上 registered()，21-34 行
tests/worktree-remove.test.js — 75-90 行的測試要能在 registered() 壞掉時變紅
scripts/orient.js — 158 行的 catch
docs/90-agent/plans/2026-11-24-worktree-gc-design.md — §2 暫存樹條件也要補一條「沒人在用」

```json gate
{
  "plain": {
    "done": "跑了 fast suite、docs-check、orient 計時，並請一位對抗審查者和一位確認者檢查證據。",
    "result": "suite 除了缺瀏覽器設定的 3 個無關測試外全綠，orient 約 2.0 秒可接受；但審查確認 5 個問題，其中暫存樹可能在使用中被刪，是會傷到別人的。",
    "decide": "要先回 build 修這 5 點，還是接受風險直接進 audit。",
    "risk": "另一個 session 的 sweep 可能刪掉執行中的暫存樹；被 amend 過的未合併修補可能隨分支一起遺失；兩個 registry 並存與 macOS 路徑沒有檢查。"
  },
  "questions": [
    {
      "header": "Verify→Audit",
      "question": "Verify -> Audit | fankeel : worktree gc，5 個被確認的問題要怎麼處理？",
      "options": [
        {
          "label": "Go to Audit",
          "description": "不修直接進 audit；暫存樹在使用中被刪與 amend 後遺失修補的風險會留到上線，只建議在你明確接受風險時選。"
        },
        {
          "label": "Back to Build (Recommended)",
          "description": "回 build 修暫存樹、已落地判斷、registered() 與其測試、orient 的 catch；orient 約 2.0 秒不用動。"
        },
        {
          "label": "暫停",
          "description": "停在 verify；報告與證據都在 verify.md，沒有任何程式被改動。"
        }
      ]
    }
  ],
  "next": "Verify 找到 5 個確認的問題；等你決定回 build 修還是進 audit。"
}
```
