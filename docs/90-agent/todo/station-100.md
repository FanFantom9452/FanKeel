---
label: station
title: 監控站｜清單專案的鍵
description: 現在：監控站的頁面鍵仍是 root + '/' + project，清單上資料夾以外的專案頁鍵已是絕對路徑。缺什麼：session 列沒用 pkeyFor，且 task.js start 存的是清單名字不是路徑。不補會怎樣：該專案的 session 對不上它的頁，station.hide 也藏不到它的 session。
state: done
done:
  at: 2026-11-14
  sha: 2ec3b2ca2
  disposition: done
  session: 27ffc78a-d0f9-4068-8502-5acb1d0995ea
---

位置：lib/station.js:896、1176、1379 仍以 root + '/' + project 組出 session 的頁鍵。
來源：todo-sweep 組 B 的 Task 3 審查（record-6 完成後發現）。要做成：session 的頁鍵經 pkeyFor，並先用清單把名字解析成路徑。這條是 todo-sweep 組 B 審查時發現的缺口，簡言之，做到下一行的完成條件就算完成。
完成條件：清單上資料夾以外的專案，其 session 與 docs、todos 同一把鍵，station.hide 能藏它的 session，有測試。

## 完成紀錄

監控站、手機頁與 pane 對清單上的專案都經過專案清單取鍵，專案不在 root 底下時也一致。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-14-27ffc78a)

- commit 2ec3b2ca2
- commit 5fbde6c82
- commit 5e31e735b
