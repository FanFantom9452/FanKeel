---
label: guard
title: context.js 讀檔被當寫入
description: guard 的 context.js 子句太寬，唯讀 agent 只是讀這個檔（cat、grep、node --check）也會被當成寫入擋下
state: done
link: lib/guard.js
done:
  at: 2026-11-07
  sha: 5e20ba91c
  disposition: done
  session: 00d40354-f7b3-434a-bc0c-f9983af9ce01
---

來源：2026-11-04 外部審查處理任務的 verify。writesFiles 把命令裡出現 scripts/context.js 就當寫入（除了 add），結果 cat scripts/context.js、grep add scripts/context.js、node --check scripts/context.js 都回 true，唯讀 agent 讀這個檔會被擋。要變成：只有真正用 node 執行 context.js 且動詞不是 add 時才算寫入。順帶決定要不要處理 brain 的 git 封鎖被 bash -c 包裝、git --git-dir、git -p 繞過，以及 context.js add 引號內 $(...) 逃過 writesFiles。完成條件：有測試確認 cat、grep、node --check 這個檔不算寫入，node scripts/context.js clear 仍算。

## 完成紀錄

唯讀 agent 讀 context.js 只有真的用 node 執行才算寫入. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-00d40354)

- commit 5e20ba91c
