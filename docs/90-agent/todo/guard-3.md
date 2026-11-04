---
label: guard
title: context.js 讀檔被當寫入
description: lib/guard.js 的 context.js 子句太寬，唯讀 agent cat、grep 或 node --check scripts/context.js 都會被擋
state: ready
link: lib/guard.js
---

來源：2026-11-04 外部審查處理任務的 verify。writesFiles 把命令裡出現 scripts/context.js 就當寫入（除了 add），結果 cat scripts/context.js、grep add scripts/context.js、node --check scripts/context.js 都回 true，唯讀 agent 讀這個檔會被擋。要變成：只有真正用 node 執行 context.js 且動詞不是 add 時才算寫入。順帶決定要不要處理 brain 的 git 封鎖被 bash -c 包裝、git --git-dir、git -p 繞過，以及 context.js add 引號內 $(...) 逃過 writesFiles。完成條件：有測試確認 cat、grep、node --check 這個檔不算寫入，node scripts/context.js clear 仍算。
