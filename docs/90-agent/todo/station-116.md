---
label: station
title: `/phone/attach`｜沒人呼叫
description: 現在：POST `/phone/attach` 在 `station-ui/src` 沒有呼叫端，`scripts/station.js:1390` 仍提供，`lib/peers.js:175` allow-list 與 station.md 仍列。缺什麼：確認 `/phone/say` 已自己接上後，刪掉 endpoint、allow-list 項與文件。不補會怎樣：多一條無用要維護的路由，peer allow-list 比實際用途寬。
state: done
done:
  at: 2026-11-25
  sha: b337f030c
  disposition: done
  session: 12404e2d-af65-4f62-8036-d871bcdae8e1
---

來源：mobile-station-redesign stage, task-20261121T201432, scripts/station.js:1390
要做成：確認 /phone/say 已自己接上，刪 /phone/attach endpoint、lib/peers.js:175 allow-list 項、docs/90-agent/reference/station.md 相關段，以及 tests/ 裡只測它的測試
完成條件：git grep "phone/attach" 在 scripts/ lib/ station-ui/ tests/ docs/ 只剩歷史紀錄

## 完成紀錄

拿掉沒人呼叫的 /phone/attach. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-25-12404e2d)

- commit b337f030c
- commit 3161831d6
