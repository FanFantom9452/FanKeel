---
label: land
title: land 紀錄｜原狀存檔續跑
description: 現在：land 的副作用只印不存，中斷後重跑可能版號升兩次、record 多一節。缺什麼：每步前後各記一行的預寫日誌。不補會怎樣：中斷重跑會重複副作用。
state: ready
---

來源：docs/90-agent/judgements/2026-11-13-ai-engineer-summit-2026.md。land 步驟紀錄加原狀存檔（預寫日誌形狀）：land 每個副作用前後各記一行。現況：scripts/land.js:89,99 的合併只印不存；record.js write 重跑會多一節；版號重跑可能升兩次。中斷後重跑從沒做完的那一步接著做；push 是硬停，只記「待推」。須與 docs/90-agent/judgements/2026-11-13-parallel-sessions-overlap.md 的「land.js 鎖在版號第二次被蓋時重開」併案，進 design。

完成條件：在合併後、升版前模擬中斷，重跑一次後版號只升一次、record 只一節、步驟紀錄顯示每步各完成一次。
