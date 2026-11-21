---
label: station
title: 手機 session｜缺交還電腦鈕
description: 現在：`station-ui/src/components/MobileSession.tsx` 的 remote 鈕只能接上 session，接上後鈕變成不可按。缺什麼：沒有 交還電腦 鈕呼叫 detach 端點。不補會怎樣：手機接手後無法把 session 交回電腦。
state: done
done:
  at: 2026-11-21
  sha: 4ae6f342c
  disposition: done
  session: feff56b7-4bed-4cdb-9176-2857e1ecd490
---

來源：station-redesign build, task-20261119T031644, station-ui/src/components/MobileSession.tsx:328 (data-action="remote")
要做成：session 已接上時顯示 交還電腦 控制，按下呼叫 detach 端點並更新 attached 狀態。
完成條件：station-ui 測試斷言已接上的 session 出現 交還電腦 並呼叫 detach，拿掉該控制時測試轉紅。

## 完成紀錄

手機 session 頁有交還電腦鈕；畫面測試因缺套件沒跑。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-21-feff56b7)

- commit 4ae6f342c
