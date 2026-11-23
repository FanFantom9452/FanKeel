---
status: decision
last_verified: 2026-11-24
---

# 換手對回上游：判決與原話是上游，TODO 只是索引（11-24）

一句話：一個任務的上游原文是它的 TODO 所連的判決檔與使用者原話，不是 TODO 或計畫；判決→TODO、TODO→survey、design、verify 四個換手點各補一道對回上游的檢查，其餘換手點不加。

設計與換手點清單在 [../99-archive/2026-11-24-handoff-upstream-design.md](../99-archive/2026-11-24-handoff-upstream-design.md)，各組計畫的索引在 [../99-archive/2026-11-24-handoff-upstream-index.md](../99-archive/2026-11-24-handoff-upstream-index.md)。TODO：「換手｜細節一層層流失」（[handoff-5](../90-agent/todo/handoff-5.md)）。

## 決定

- `scripts/upstream.js sources` 從 TODO 找出上游：正文連到 `judgements/` 的判決，以及「使用者原話」小節的行號範圍。
- script 只抓一類：否定句（`negations`）。判決裡含「不要／不得／不採用／never」等的行，產出既沒寫到關鍵詞也沒引那一行，就是 MISSING。改變行為的條件與走樣交給冷讀（`brief` 與 `tally`）。
- 判決→TODO：`todo.js new --from <判決>` 有漏就拒收並刪檔；ask 與 todo-writer 開 TODO 後再冷讀最多兩輪。
- TODO→survey：第一站 read first 先列判決與原話；離開 survey 時 `reads:` 要列出每份判決。
- design：gate 前冷讀一輪，`upstream:` 行要與重跑的 `tally` 對得上，回覆檔要逐條有判定。
- verify：需求來源是判決與原話，報告要有 `| 上游 path:行 | 證據 |` 表。
- 只有原話、沒有判決的 TODO 同樣受這三站檢查。

## 不做

- 不在 plan、implementer brief、每題 reviewer 加冷讀：這三層都對 plan 原文，verify 一次對回上游比每層各付一輪（約 4.5 萬 token、80 秒）划算。
- 不給判決加 supersedes 欄位：被取代的句子由冷讀的 CHANGED 抓。
- 不驗證 TODO 的「使用者原話」與 transcript 一字不差。

## 已知限制

`negations` 會把片段與問句裡的「要不要」當成規定（ask-4 第一版草稿 23 行命中裡不少是這類），`todo.js new --from` 可能誤擋；冷讀 reader 會自行截短回覆。
