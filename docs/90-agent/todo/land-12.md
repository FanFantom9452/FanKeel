---
label: land
title: TODO 只在 land 紀錄後結案
description: TODO 結案時機錯：太早關沒掛紀錄，或巡查已分出去的條目仍被關
state: done
done:
  at: 2026-11-07
  sha: e5c39e44b
  disposition: done
  session: 00d40354-f7b3-434a-bc0c-f9983af9ce01
---

來源：跨 session 回顧 docs/90-agent/records/2026-11.md#x-2026-11-06。使用者 2026-11-06 裁定全部先記成 TODO，之後交給判官分析並一起討論，不直接套用。

出現在 9f451488 turn 120（紀錄還沒寫就先關）、7ca77e38 turn 9（build 簡報要求完工就關，design-6 與 station-73 因此沒有完成紀錄）、20dc4607 turn 29（巡查 survey 已把 design-5 分成另一個任務，land 仍印出關它的指令），共 3 個 bundle。回顧給的修改是在 skills/fankeel-land/SKILL.md 結案段前加：todo.js done 只在 record.js write 印出 filed: 之後；巡查分出去的 Ready 條目保持開著，略過 stage land 印的那行。

要做成：判官決定文字修改是否足夠，或要搭配 task.js 拿掉 --todo、todo.js 補完成紀錄兩則程式 TODO；完成條件是不再有沒掛紀錄就結案的條目。

判決（2026-11-06）：docs/90-agent/judgements/2026-11-06-retro-all-decision-todos.md，處置照該紀錄的比較表。

使用者 2026-11-06 選：結案指令改由 record.js 在印出 filed: 之後才印，task.js 進站不再印。

## 完成紀錄

結案指令只在 record.js write 印出 filed: 之後才出現. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-00d40354)

- commit e5c39e44b
