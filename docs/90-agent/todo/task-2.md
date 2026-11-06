---
label: task
title: 巡查分出的 --todo 可拿掉
description: 巡查 survey 把 Ready 條目分成獨立任務後，task.js 無法拿掉那個 --todo，land 仍印出關它的指令
state: done
done:
  at: 2026-11-07
  sha: 837b1b566
  disposition: done
  session: 00d40354-f7b3-434a-bc0c-f9983af9ce01
---

來源：跨 session 回顧 docs/90-agent/records/2026-11.md#x-2026-11-06。使用者 2026-11-06 裁定全部先記成 TODO，之後交給判官分析並一起討論，不直接套用。

20dc4607 turn 29：巡查以 --todo design-5 開始，survey gate 上使用者把它分成另一個任務，但 stage land 仍印出 todo.js done design-5；主控者自己發現才沒執行，規則沒有說要略過。若 scripts/task.js 提供 todo --drop <id>，或在記下分出決定時自動拿掉，land 就不會印出那行。

要做成：判官選擇顯式指令或自動拿掉；完成條件是分出去的條目不會出現在 land 的結案指令裡，有測試。

判決（2026-11-06）：docs/90-agent/judgements/2026-11-06-retro-all-decision-todos.md，處置照該紀錄的比較表。

## 完成紀錄

task.js todo --drop <id>. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-00d40354)

- commit 837b1b566
