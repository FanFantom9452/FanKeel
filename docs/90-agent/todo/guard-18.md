---
label: guard
title: guard｜遞迴搜尋還有漏洞
description: 現在：guard 擋得下 grep -r foo ~/.claude。 缺什麼：括號包住、sudo 開頭、rg --files、先 cd 再搜都擋不到。 不補會怎樣：agent 換個寫法就照樣掃過整個 plugin 快取。
state: done
done:
  at: 2026-11-18
  sha: 56c79cccf
  disposition: done
  session: 5642cb2d-0ae2-409e-9d8b-726fa50e98c5
---

來源：2026-11-18 TODO 全表盤點 B 組複審（.fankeel/build/task-20261117T162222/build-g16.md），recursiveSearchReason 在 lib/guard.js。
要做成：recursiveSearchReason 也處理子殼括號、sudo 前綴、rg --files 與同一行先 cd 的情況。
完成條件：四種寫法各一條測試斷言被拒，原本放行的 grep -rn foo --include=*.js lib/ 仍放行。

## 完成紀錄

guard 擋下子殼層、sudo、rg --files 與先 cd 再搜這四種遞迴搜尋；verify 抓到的引號樣式回歸也已修好。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-18-5642cb2d)

- commit 74da82d7e
- commit 910974cf6
- commit 56c79cccf
