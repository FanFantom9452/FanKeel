---
label: station-ui
title: 設定頁｜design.phone 沒得改
description: 現在：新的 design.phone 鍵只決定 design 關卡 A 題 2 哪一項當建議項，每次都會問。 缺什麼：station 設定頁沒有它的標籤與開關。 不補會怎樣：使用者想重開手機版面只能手改設定檔。
state: done
done:
  at: 2026-11-20
  sha: 37579264f
  disposition: done
  session: 4496f155-b21c-4312-8c6e-6a26ca75ebf4
---

來源：land stage, task-20261119T011018，判決 docs/90-agent/judgements/2026-11-19-patrol-user-feedback.md 第 4 條（使用者要「之後要做可以再打開」）；鍵在 lib/profile.js:46，設定頁在 station-ui/src/components/Settings.tsx 與 station-ui/src/lib/settings.ts。
要做成：設定頁列出 design.phone，標籤「關卡 A 題 2 預設建議加畫手機版」，三態開關（未設／要／不要）。
完成條件：設定頁顯示 design.phone 與標籤；切換會寫回專案設定；settings 測試涵蓋。

## 完成紀錄

快速設定加了 design.phone 一題，寫回專案設定，ProfileSetup 測試涵蓋. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-20-4496f155)

- commit 37579264f
