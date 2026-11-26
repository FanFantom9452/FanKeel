---
label: station
title: `Shell.tsx`｜大字溢出
description: 現在：render stress（字約 2.5 倍）時 f-gate-survey 回報 overflow shell-header x。缺什麼：header 在放大字下不換行或不收縮。不補會怎樣：大字使用者的頁首被切掉或出現橫向捲動。
state: done
done:
  at: 2026-11-26
  sha: 345745aa5
  disposition: done
  session: 3d70308b-ebda-4f6c-91b8-aa67dfe2def8
---

來源：verify, task-20261124T130719, station-ui/src/components/Shell.tsx:130（verify-2.md:15）；Shell.tsx 最後改動 2026-11-20 (77ee4134f)，早於本任務，未以基準截圖確認
要做成：讓 shell-header 在 2.5 倍字下換行或收縮，不橫向溢出
完成條件：render stress 下 f-gate-survey 不再出現 overflow shell-header x

## 完成紀錄

大字設定下 gate 頁頂列的 stress 拍攝沒有溢出，render reviewer 回 ship，不必改 Shell.tsx。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-26-3d70308b)

- commit 345745aa5
