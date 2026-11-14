---
label: land
title: land 紀錄｜原狀存檔續跑
description: 現在：land 的副作用只印不存，中斷後重跑可能版號升兩次、record 多一節。缺什麼：每步前後各記一行的預寫日誌。不補會怎樣：中斷重跑會重複副作用。
state: done
done:
  at: 2026-11-14
  sha: da4d537324b615ccd927167cf762dc1cc5bf521b
  disposition: done
  session: 27ffc78a-d0f9-4068-8502-5acb1d0995ea
---

來源：docs/90-agent/judgements/2026-11-13-ai-engineer-summit-2026.md。land 步驟紀錄加原狀存檔（預寫日誌形狀）：land 每個副作用前後各記一行。現況：scripts/land.js:89,99 的合併只印不存；record.js write 重跑會多一節；版號重跑可能升兩次。中斷後重跑從沒做完的那一步接著做；push 是硬停，只記「待推」。須與 docs/90-agent/judgements/2026-11-13-parallel-sessions-overlap.md 的「land.js 鎖在版號第二次被蓋時重開」併案，進 design。

完成條件：在合併後、升版前模擬中斷，重跑一次後版號只升一次、record 只一節、步驟紀錄顯示每步各完成一次。

## 2026-11-14 盤點的決定（task-20261113T200112）

使用者在 survey gate 選「先開設計任務」：這條不進這輪 build，下一次從 design 站開始，和平行 session 判決裡「land.js 鎖在版號第二次被蓋時重開」一起設計成一份 design，再排 plan。

## 完成紀錄

land 每步前後在 land-log.jsonl 各記一行，重跑時已完成的步驟略過；合併前取鎖並確認在 main；讀紀錄只把檔案不存在當成沒做過。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-14-27ffc78a)

- commit 589ea5e8a
- commit 9a7f76e4e
- commit da4d53732
- commit c3c98bce4
- commit 59f1fbca2
