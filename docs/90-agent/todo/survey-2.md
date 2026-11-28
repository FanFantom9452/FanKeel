---
label: survey
title: survey｜graphify 還不能接
description: 現在：graphify（把程式碼建成關係圖來查的外部工具）可以接成 survey 的查詢工具，但獨立實測沒有穩定省錢。缺什麼：它的 PreToolUse hook（工具執行前先跑的檢查）會擋 Read，和 fankeel 的 guard 衝突；在 Windows 上它的 hook 還會靜默失效（它的 issue #140），兩件都還沒解決。不補會怎樣：專案大到 grep 加 read 找不到跨檔關係時，survey 還接不上 graphify 這個查詢工具。
state: watch
link: scripts/survey.js
group: 程式碼大到要查結構
timing: if: 某個專案的程式碼大到 grep 加 read 找不到跨檔關係
stamp: 2026-11-07
accept: 486bb2266b0e07caadb9964c64d5b09ebb98779f521e9c54bf132039b819e926
---

來源：2163ed9b（2026-09-27，graphify／orbit 分析的七條）把這行放進 TODO.md：graphify 可接為查詢工具，但獨立實測未穩定省錢，接之前要先解決它的 PreToolUse hook 擋 Read 與 guard 衝突，以及 Windows 上 hook 靜默失效（其 issue #140）。


## 要做的
- scripts/survey.js — 程式碼大到 grep 加 read 找不到跨檔關係時，把 graphify 接成 survey 可呼叫的查詢工具；接之前先排除它的 PreToolUse hook 擋 Read 與 guard 衝突，以及 Windows 上 hook 靜默失效（其 issue #140）。完成要在一個真實的大專案上，接了 graphify 的 survey 比不接的省 token，且 hook 在 Windows 上確實觸發、不與 guard 衝突。

## 驗收
- user: docs/90-agent/todo/survey-2.md 「survey｜graphify 還不能接」

## 不算完成
- touch: hooks/guard.js

驗收改過：2026-11-29 改成三段驗收
