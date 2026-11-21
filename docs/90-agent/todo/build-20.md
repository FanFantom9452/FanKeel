---
label: build
title: build 報告檔名｜平行組互蓋
description: 現在：並行 build 組的報告固定寫 build-g1.md、審查檔寫 review-<n>.txt，檔名只帶 ledger 組號，不帶計畫，後寫的蓋掉先寫的。 缺什麼：報告與審查檔名帶計畫 slug。 不補會怎樣：同一 index 的多份計畫並行時 D、A 組報告被 E、B 蓋掉，只能靠人工改名 build-g1-c.md、review-g-1.txt。
state: done
done:
  at: 2026-11-21
  sha: 3c35e9bac
  disposition: done
  session: feff56b7-4bed-4cdb-9176-2857e1ecd490
---

來源：land stage, task-20261119T011018, .fankeel/build/task-20261119T011018/build.md；組號檔名在 `scripts/await.js:493`（build-g<N>.md）與 build stage 規則的報告檔名。
要做成：報告檔名改 build-g<N>-<plan-slug>.md、審查檔名改 review-<plan-slug>-<n>.txt；await.js 與主控規則讀新檔名。
完成條件：同一 index 的兩份 group 計畫並行 build 後留下兩份獨立報告與兩份獨立審查檔；有測試涵蓋檔名；await.js 仍找得到報告。
