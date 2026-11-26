---
status: current
last_verified: 2026-11-26
---

# 發版 0.256.0 檢查（11-26）

一句話：0.256.0 已經在原始碼 commit（fba396367），這次只把它送到已安裝的外掛，讓 Pane TODO 分頁的盤點清單（pane-34、pane-35）看得到。沒有升版號。鄰居 session 之後又升到 0.256.3，所以實際送到的是 0.256.3（含 0.256.0 的內容）。

## 做了什麼

| 步驟 | 指令 | 印出 |
|---|---|---|
| dist 拉之前 | `git -C F:/ymlab/fankeel-dist log --oneline -1` | `0c99d9b04 chore: 0.256.3 - Code Mode reader bench: keep the reader layers`，版本 `0.256.3`（status 無 `M`、無 `[ahead`，只有 `??`） |
| dist 拉 | `git -C F:/ymlab/fankeel-dist pull --ff-only` | `Fast-forward`（2 files changed, 63 insertions(+)），HEAD `4dd17344a docs: task-20261126T103141 verify conclusion`，版本 `0.256.3` |
| marketplace | `claude plugin marketplace update fankeel` | `✔ Successfully updated marketplace: fankeel` |
| 外掛 | `claude plugin update fankeel@fankeel` | `fankeel is read from its folder, F:\ymlab\fankeel-dist: nothing to update. Edits there take effect at the next session start or /reload-plugins.` / `✔ fankeel is already at the latest version (0.256.3).` |
| cache 目錄 | `ls ~/.claude/plugins/cache/fankeel/fankeel/` | 0.234.0 … 0.255.0、0.256.1、0.256.2、0.256.3（無 0.256.0 目錄） |
| GATED | `grep -n GATED …/0.256.3/hooks/pane.ts` | `832:const GATED = /^`{3}json gate\r?$/m`、`852:      hit = { stamp, value: { survey: parseSurvey(text), gated: GATED.test(text) } }` |

## 結果

已安裝外掛的 `hooks/pane.ts` 帶 `GATED`：是。最新 cache 目錄是 0.256.3（版本 `0.256.3`），不是計畫寫的 0.256.0，因為鄰居 session 已升版；外掛從 dist 資料夾讀取，故 update 回報已是最新。

## 使用者確認

待使用者重開後確認。
