---
label: task
title: start｜holder 不認 claudeDir
description: 現在：`scripts/task.js:680` 的拒絕查 holder 時，設定目錄取自環境變數而非 claudeDir(opts)。 缺什麼：--claude-dir 與 CLAUDE_CONFIG_DIR 不同時，查不到 orient 標 在做 的 id。 不補會怎樣：start --todo 不拒絕已被別的 live session 拿走的 id，兩邊做同一條。
state: ready
---

來源：verify, task 入口避讓 (task-20261126T152440), scripts/task.js:680
要做成：holder 查找改傳 claudeDir(opts)；加測試，--claude-dir 指向假設定目錄，其鄰居 session 為 live。
完成條件：新測試在 --claude-dir 不同於 CLAUDE_CONFIG_DIR 時，start --todo 對在做的 id 拒絕；修前紅、修後綠。
