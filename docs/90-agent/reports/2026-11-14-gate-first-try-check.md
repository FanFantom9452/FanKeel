---
status: current
last_verified: 2026-11-14
---

# gate 首次通過率手對（11-14）：8 筆退件逐筆分類

一句話：0.218.0 上線後連續頭 30 個 stage gate 一次過 22 個；8 筆退件裡 5 筆 `gate19-format`、1 筆 `plain-shape` 是格式退件，1 筆 `unchanged`（重問）與 1 筆 `no-report`（沒有報告）是非格式退件；扣掉這 2 筆是 24/30，剛好達標。

來源條目：[gate-first-try-rate](../todo/gate-first-try-rate.md)。

## 量法

`node scripts/sessions.js --intercepts --since 2026-11-13` 印：

    stage gates 32, first try 24 (75%)

加 `--until 2026-11-13` 印同一行：32 個 pass 全落在 2026-11-13（UTC），切不掉 #31、#32。條目的量法是取連續頭 30 個；#31、#32 都是一次過，所以頭 30 個是 22/30。

`--since` 切掉更早 deny 的偏差這裡不成立：#1 的 session（8c79fa61）只出現在 2026-11-13 的日誌裡。

退件的列（`.fankeel/build/intercepts/*.jsonl`）只記規則名與第一題的題目文字，不記 `refuse(` 印出的細節；下表的「為什麼」是規則名、`hooks/gate.js` 那條 `refuse(` 的文字，與退件和隨後放行兩列的題目文字對照得來的。

## 8 筆退件

| # | 時間（UTC） | session | stage | 模式 | 退件規則 | 分類 | 為什麼 |
|---|---|---|---|---|---|---|---|
| 2 | 2026-11-13T08:06 | 05164184 | design | present | gate19-format | 格式 | 規則只在 session 自己打的 stage gate 上判題目格式（`hooks/gate.js:560-567`，「Rewrite it in the gate-19 format」）；3 秒後放行的題目文字一字不差，錯在日誌沒記的 header 或選項，改題目就過 |
| 3 | 2026-11-13T12:05 | 05164184 | design | present | gate19-format | 格式 | 同 #2：同一條格式規則，7 秒後同一題文字放行，改的是題目的其他欄位 |
| 8 | 2026-11-13T13:34 | 9d7e05f6 | land | handover | gate19-format | 格式 | 同一條格式規則，handover 模式下由 session 自己打的 land gate；12 秒後同一題文字放行 |
| 10 | 2026-11-13T13:55 | 3e073ad0 | survey | present | unchanged | 非格式（重問） | `unchanged` 規則觸發（`hooks/gate.js:685-689`）：它拿報告檔裡的題目雜湊比對上一次開過的 gate，雜湊與答覆列都不在日誌裡，所以「同一題被重問」無法從日誌核對；日誌裡同 session、同 stage 較早那列放行的題目文字是「…照 bounded 進 design？」，與 13:55 這兩列的「…live.js 不動、只在 wait.js 擋殭屍，進 design？」不同。分類取決於規則名，不取決於這句；扣掉 #10 的 24/30 因此有這一項未核對的前提 |
| 14 | 2026-11-13T14:46 | fc3d9b0b | design | present | gate19-format | 格式 | 題目寫成 `Design -> Wrap up`，放行那一列改成 `Design -> Land`：題目裡的下一站寫錯，是題目文字的格式錯 |
| 19 | 2026-11-13T15:15 | 3e073ad0 | land | handover | gate19-format | 格式 | 同 #8：handover 模式下 session 自己打的 land gate，13 秒後同一題文字放行，改的是題目的其他欄位 |
| 22 | 2026-11-13T16:24 | 42edf8e4 | design | present | plain-shape | 格式 | 報告 `json gate` 區塊的 `plain` 形狀不對（`hooks/gate.js:571-574`），是卡片本身寫錯；放行那列帶 `fixed`，hook 另外補正了題目 |
| 30 | 2026-11-13T18:09 | 42edf8e4 | land | handover | no-report | 非格式（沒有報告） | 題目沒錯，報告檔不存在或沒有 json gate 區塊（`hooks/gate.js:412-416`、554-558）；7 秒後同一題文字放行 |

沒有一筆是 `away-hold` 或 `already-answered`。

## 結論

| 讀法 | 扣掉的退件 | 一次過 | 達 24/30？ |
|---|---|---|---|
| 照數字 | 無 | 22/30 | 否 |
| 扣掉非格式退件（重問、沒有報告） | #10、#30 | 24/30 | 是，剛好 |

若只把重問算成非格式（較嚴的讀法），是 23/30，未達。

格式退件有 6 筆，5 筆是 `gate19-format`，其中 2 筆在 handover 模式。條目的完成條件是未達就開一條修正條目；開不開、修哪一條規則，在 land 時由使用者決定，本報告不開條目。
