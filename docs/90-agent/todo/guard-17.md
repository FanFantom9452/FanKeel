---
label: guard
title: guard｜限制遞迴搜尋
description: 現在：agent 可以對整個 `~/.claude` 或 `plugins/cache` 下 grep -r，沒有任何限制。 缺什麼：guard 沒有擋遞迴搜尋大目錄，也不要求範圍。 不補會怎樣：一次 grep 就掃過上百個舊版本與全部 transcript，吃光系統資源。
state: ready
---

來源：使用者 2026-11-17 要求：「AGENT 流程 如果要使用 GREP 不要隨便框選特定資料夾底線的內容 要有限制 避免系統資源消耗」。證據：[suite-speed-runtime](../judgements/2026-11-17-suite-speed-runtime.md)（grep.exe 58.7 秒、224,756 次掃描）。
要做成：guard 拒絕對 ~/.claude/plugins/cache、~/.claude/projects、.fankeel/build 做遞迴 grep、rg、find；repo 外的遞迴搜尋必須帶路徑範圍或檔案 glob。
完成條件：測試斷言 grep -r foo ~/.claude 被拒，grep -rn foo --include=*.js lib/ 放行；把拒絕規則拿掉就會失敗。
