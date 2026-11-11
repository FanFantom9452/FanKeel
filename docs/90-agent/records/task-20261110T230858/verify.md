```
$ node suite.js --root F:/ymlab/fankeel --session 2624ae72-… --fast   (FANKEEL_BROWSER=chrome.exe)
suite: 7589 pass, 0 fail @ fab12be7 — workers: 31 — halved for 1 other active session
```

```
$ node docs-check.js
50 舊有 finding（皆在其他頁），沒有一條指向本次改動的檔案
```

結論：快速套件在提高 skill 大小上限之後重跑，全數通過，所以 build 報告裡「沒重跑」的缺口已補上。但對抗審查打掉了數條，其中一條正好是 build 留下的未解點（`--idle` 預設回退沒有測試），所以建議退回 build 補齊。

- 快速套件全綠（7589 過 0 敗，commit fab12be7）— held
- `land.js clean` 只關本任務 worktree/scratch 的 node 程序，只列出其餘的；路徑邊界（`aaaaaaaab`、`Repo-dist`）有測試釘住 — held（對抗審查確認 left/closed 分流在 repo 是 worktree 上層時仍正確）
- 測試站閒置自行退出 — 部分 held：`--idle 0.02` 有測試；`7fbabe8da` 的「壞值回退 10」沒有測試，還原該修正後套件仍是綠的 — did not hold
- Task 2 的 idle 測試是否真能變紅 — 未能驗證：我派出兩個 `fankeel:fankeel-mutator`（sonnet，`isolation: "worktree"`），但它們複製的是主 checkout 的 HEAD，沒有 `lib/reap.js` 和 `fixture-station-idle.test.js`，所以兩者都拒絕、沒有改任何東西。這一項與 `carrying` 邊界的變異測試都沒做成。
- Task 3 第一次執行的那次不明失敗 — 本次完整套件含瀏覽器測試一次全過，但沒有重現也沒有查出原因，不能算已解釋
- 計畫 Coverage 逐行：除 `docs/01-guide/what-runs.md` 那半（頁面沒有 `land.js` 一列，build 已劃掉）和 5 秒上限放寬為 20 秒（fixture 先 seed 再 listen）外都有對應；20 秒上限意味著 5 到 20 秒才失敗的退步抓不到 — 有偏差，已記錄
- docs: none（`docs-check` 的 50 條舊有 finding 沒有一條引用本次改動的檔案）
- fixed here: none（未派 fixer，沒有 commit 檔）
- adversary: （`fankeel:fankeel-reviewer`，一次，唯讀，只讀 diff，沒有跑測試；沒有再派 opus 複核，因此以下是未經複核的條目）→ build：
  1. `scripts/land.js:36`：`reap.processes` 在 PowerShell 逾時或輸出壞掉時回傳 `[]`，`clean` 看起來就像沒有殘留，靜默失敗 → build
  2. `scripts/land.js:35-38`：只排除自己的 pid，祖先程序若 argv 含 worktree 路徑會被一併 SIGKILL；沒找到實際觸發者，也沒有測試 → build
  3. `--idle` 壞值回退 10 沒有測試（`tests/fixtures/focus-station.js:43-44`、`mobile-station.js:35-36`）→ build
  4. `tests/render-gate-plain.test.js:30-34`：`startFixture` 之後的 `tmp()`/`writeFileSync` 在 try/finally 之外，丟錯時測試站會留著 → build
  5. `scripts/land.js:112-116` 的 `locate`：worktree 目錄已被手動或 sweep 移除時，在 `procLines` 之前就回傳「not a worktree any more」，scratch 的程序不會被關 → build
  6. 計畫偏差（what-runs.md 劃掉、20 秒上限）如上

沒檢查到的：被 SIGKILL 的程序在 Windows 上是否仍握著 handle 而讓 `git worktree remove` 失敗（計畫已標未測）；子代理 transcript 沒有逐一開啟比對。

reads:
scripts/land.js — procLines 與 clean、locate 的順序（第 1、2、5 項）
lib/reap.js — processes 失敗回 `[]`、carrying 邊界
tests/fixtures/focus-station.js — `--idle` 回退解析（第 3 項）
tests/render-gate-plain.test.js — 清理順序（第 4 項）
tests/fixture-start.test.js — 20 秒上限

```json gate
{
  "plain": {
    "done": "快速套件在提高 skill 大小上限後重跑，7589 過 0 敗；另派一位唯讀對抗審查者，並嘗試派兩個變異測試。",
    "result": "套件全綠，但對抗審查指出五個具體缺口，其中 `--idle` 壞值回退沒有測試，是 build 留下的未解點；兩個變異測試因為複製到錯的 HEAD 而沒有跑成。",
    "decide": "是否退回 build 補測試與清理順序，還是接受現況進入 audit。",
    "risk": "閒置退出測試是否真能變紅沒有驗證；PowerShell 列舉失敗會讓 clean 靜默地什麼都不關；審查條目沒有經過第二位複核。"
  },
  "questions": [
    {
      "header": "Verify→Build",
      "question": "Verify -> Build | fankeel : land 收尾自動關閉殘留，退回 build 補缺口？",
      "options": [
        {"label": "Back to Build (Recommended)", "description": "補 `--idle` 回退測試、列舉失敗提示、try/finally；其中一項是 build 自己留下的未解點。"},
        {"label": "Stay in Verify", "description": "先不決定，留在 verify 補查（例如在正確的 worktree 重跑變異測試）。"},
        {"label": "Go to Audit", "description": "接受現況；`--idle` 回退無測試、列舉失敗會靜默，這些會帶進 land。"},
        {"label": "暫停", "description": "先停在這裡，不進入下一階段。"}
      ]
    }
  ],
  "next": "Verify 發現 5 個缺口，建議退回 Build 補測試與失敗提示。"
}
```
