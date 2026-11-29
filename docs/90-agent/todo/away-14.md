---
label: away
title: 離開時｜MCP 伺服器詢問沒人接
description: 現在：外部 MCP 伺服器的 elicitation 詢問不經 fankeel 的 gate，離開或用手機時沒人接。缺什麼：Elicitation hook，離開時 decline 並排進收工清單。不補會怎樣：接上會發詢問的伺服器後，交接期間的工具呼叫會卡在對話框。
state: watch
group: MCP elicitation
timing: if: 接上會發 elicitation 的 MCP 伺服器
stamp: 2026-11-25
accept: 503efb5eb5e1659957727749117c285225ccf94668f8036bf0c2433e00702917
---

來源：判決 [2026-11-25-mcp2-flashwright.md](../judgements/2026-11-25-mcp2-flashwright.md)（/fankeel-ask，2026-11-25，問「MCP 2.0」四項功能我們有沒有）。 [docs/90-agent/judgements/2026-11-25-mcp2-flashwright.md]

Claude Code 從 2.1.76（2026-03-14）起就支援 MCP elicitation，不是影片說的新功能：外部 MCP 伺服器可以在工具呼叫中途跳出對話框，請使用者填答或確認。它不保證刪東西前一定會問，要看伺服器自己有沒有寫。Claude Code 另外提供 `Elicitation`／`ElicitationResult` 兩個 hook 事件（型別見 Claude Code 型別檔 .claude-plugin/types/claude-code/index.d.ts 第 3884-3900 行，那份檔不在 repo 裡）。fankeel 自己的詢問都走 gate 與 guard：離開模式下會改成 deny 並排進收工清單（`hooks/guard.js:282-290`），手機作答走 station（`hooks/gate.js:144-150` 的 `stationAnswers`）。但 fankeel 沒有註冊 `Elicitation` hook（`.claude-plugin/plugin.json:11` 起的 hooks 表裡沒有這個事件）。所以使用者離開，或只用手機時，外部伺服器跳出的詢問沒有人接，也不會進收工清單。

判決說 fankeel 現在不用改，只記一筆「先觀察」的待辦（判決 docs/90-agent/judgements/2026-11-25-mcp2-flashwright.md:101）。所以這筆是 watch，現在不動手。理由：fankeel 的 skills 除了桌面 session 工具，不呼叫任何 MCP 工具；agents 沒有 `mcp__` 工具；`~/.claude.json` 只接了 playwright，它不會發 elicitation。等接上會發詢問的伺服器，又跑了一次交接，才會真的碰到。

應變成：
- 在 `.claude-plugin/plugin.json` 的 hooks 表註冊 `Elicitation`，新增 hooks/elicitation.js。
- 離開模式時，比照 `hooks/guard.js:286` 的 away 規則回 decline 並附理由，把這筆詢問排進收工清單（`hooks/inject.js`）。
- 要轉到手機的話，走 `hooks/gate.js` 的 station 路徑。

借的做法：手術前的 time-out，外來團隊也照主場的檢查表。外部伺服器的詢問也要走 fankeel 唯一那道門，使用者離開時也一樣（判決 docs/90-agent/judgements/2026-11-25-mcp2-flashwright.md:145）。

先查（判決沒查到）：已接的伺服器有沒有提供 skills、跑 tasks 或發詢問；桌面 Code 分頁會不會顯示 elicitation 對話框；MCP 送來的 skills 能不能用 inline shell 繞過 guard.js。最後一項如果成立，就另開一筆。 [docs/90-agent/judgements/2026-11-25-mcp2-flashwright.md]

轉成 ready 的條件：接上任何一個會發 elicitation 的 MCP 伺服器，或使用者回報離開時有外部詢問懸著。

判決的翻轉條件：一直沒有接上會發詢問的伺服器，就照判決選項 A 把這筆關掉（判決 docs/90-agent/judgements/2026-11-25-mcp2-flashwright.md:72）。使用者解除「MCP 不做」或零依賴的限制時，改成重新考慮讓 fankeel 自己做一個帶 skills 的 MCP 伺服器，這筆的範圍也要跟著重看。

判決的其他結論（不在這筆範圍，已另外處理）： [docs/90-agent/judgements/2026-11-25-mcp2-flashwright.md]
- 影片的更正：「MCP 2.0」只是外號，官方規格用日期命名版本。這點和 flashwright 都已記進 seen（`.fankeel/seen.json` 的 xcodebeast/flashwright@0721c79 與「MCP 2.0 介紹影片」兩筆）。
- 整套工具的方向（記憶 fankeel-whole-suite-direction）：判決把更快的瀏覽器操作留給外部工具；在使用者解除限制之前，零依賴與不連資料庫的限制照舊。 [docs/90-agent/judgements/2026-11-25-mcp2-flashwright.md]

判決裡不採用的部分（不在這筆範圍）：不改用 flashwright；不為 Tasks、Skills、File Uploads 做任何事（fankeel 已有 `scripts/await.js`、`scripts/wait.js` 與 plugin 自帶的 skills；File Uploads 不在 MCP 規格裡）。 [docs/90-agent/judgements/2026-11-25-mcp2-flashwright.md]

## 要做的
- hooks/elicitation.js（新檔） — Away 時對 Elicitation 事件立刻回 decline 並附理由，比照 hooks/guard.js:286 的 away 規則；不在 Away 時不攔
- hooks/inject.js — 把 Away 時被 decline 的那筆詢問排進收工清單
- .claude-plugin/plugin.json — hooks 表註冊 Elicitation，指向 hooks/elicitation.js
- tests/away-elicitation.test.js（新檔） — Away 時 decline 加理由、詢問出現在收工清單、不在 Away 時照常顯示對話框

## 驗收
- measure: count-matches Elicitation .claude-plugin/plugin.json >= 1
- user: docs/90-agent/todo/away-14.md 「Away 時一筆 Elicitation 事件立刻得到 decline 和理由、出現在收工清單，不在 Away 時照常顯示對話框」

## 不算完成
- touch: package.json
- skip: tests/away-deny.test.js
- skip: tests/away-queue.test.js

驗收改過：2026-11-29 改成三段驗收
