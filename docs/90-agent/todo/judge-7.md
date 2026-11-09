---
label: judge
title: 判決頁 station 網址指到 ..
description: judge.js 的 stationUrl 以 path.relative(registry 根, 判決 html) 算路由；專案根在 registry 根外時以 .. 開頭，station 的 /station/page 以 registry 根為底，serve 不到。計畫假設兩根相同。
state: done
link: scripts/judge.js
done:
  at: 2026-11-10
  sha: 477a1d227
  disposition: done
  session: 84f2054f-63d1-4b41-a366-693c783a6db2
---

2026-11-09 build 審查確認（讀碼，未跑兩根不同的案例）。要決定是讓 pageFile 認專案根，還是在專案根在外時不印 station: 行。動手前先寫兩根不同的測試：專案根在 registry 根之外時，判決輸出的 station 網址不得以 .. 開頭，且該網址 station 實際 serve 得到。完成的標準是這個測試由紅轉綠，且兩根相同的既有案例維持不變，並且全套測試通過。

## 完成紀錄

判決頁的 station 網址不再跳出 registry root. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-09-84f2054f)

- commit 477a1d227
