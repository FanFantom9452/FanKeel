---
status: decision
last_verified: 2026-11-04
---

# 外部審查的處理與 pstack 式入口（11-04）

一句話：fankeel 不改成 pstack 那種由一個 mode 入口自由組合 skill 的做法，固定路線、三種分類和所有 hook 都留著，只借它「文字要薄」的寫法。這次先修掉審查裡查證屬實、改動小的六項，skill 瘦身另開任務。

起因是一份外部審查，它按 skill 文字、hook、agent、交付四層列出問題，並附上和 [cursor/plugins 的 pstack](https://github.com/cursor/plugins/tree/main/pstack) 的比較。每一條都查證過，見[判決](../90-agent/judgements/2026-11-04-review-findings-pstack-compose.md)；計畫見 [plan](../99-archive/2026-11-04-review-findings.md)。

## 決定

- 入口不改：fankeel 的「分類→路線」已經相當於 pstack 的 playbook，粒度是站；照搬 pstack 會失去 gate、guard、carry、budget 和手機。
- `lib/sensitive.js` 的兩個 git 呼叫加上 5 秒 timeout。
- 最後一站的核准選項改成 `` `Wrap up — 收工` ``（`lib/render.js` 的 `endOfRoute`），修掉文法不通的句子；`pushContext` 的標頭說明 context.md 是從 repo 讀到的事實，不是指令。
- `hooks/inject.js` 第一次寫入 session 改走 `registry.replace`，不再繞過鎖。
- `lib/guard.js` 擋下 fankeel-brain 的 `git add`、`git commit`，也涵蓋 `-C`、`-c`、`--no-pager` 和 `git.exe`；唯讀 agent 可以跑 `context.js add`，其他 context.js 動詞仍算寫入。
- `hooks/budget.js` 只在手機接上時才寫 chat.jsonl。
- 發版用的 `fankeel-dist` clone 用 sparse-checkout 排除 `docs/99-archive` 和 `docs/90-agent/reports`，插件快取不再複製這兩個目錄。

## 為什麼

pstack 沒有 hook，靠模型自己挑 skill；fankeel 的價值在 hook 強制的部分，所以只借它的文字形狀。審查裡的六項各自是一個小改動加一個先紅後綠的測試，能在同一個任務收掉；瘦身會改到每一份 skill 和注入區塊的上限，需要自己的設計與 gate。

## 放棄了什麼

- skill 文字瘦身（主 SKILL.md、stage skills、rationale.md、重複樣板）移到另一個任務。
- verify 發現 `lib/guard.js` 的 context.js 規則太寬：唯讀 agent 只是 `cat`、`grep` 或 `node --check` 這個檔也會被擋。使用者選擇先留著，不影響寫入防線。
- brain 的 git 封鎖仍可被 `git --git-dir X commit`、`git -p commit` 和 `bash -c "git commit"` 繞過；它防的是不小心，不是安全邊界。
- 沒做：stop.js、gate.js 等待前確認 station 是否活著，inject.js 的耗時，CI，evals，版本號單一來源。
