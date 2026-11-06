---
label: away
title: 離開分鐘數兩邊差一分
description: band 用 Math.floor、手機用 Math.round 算離開了幾分鐘，離開 125.5 分時 band 寫 125、手機寫 126；同一筆紀錄兩邊要一致
state: done
link: hooks/pane-bar.ts
done:
  at: 2026-11-07
  sha: 8b271e5b4
  disposition: done
  session: 00d40354-f7b3-434a-bc0c-f9983af9ce01
---

來源：task-20261104T200130 的 verify adversary（docs/90-agent/records/task-20261104T200130/verify.md）。設計說同一筆紀錄經 band 與手機要列出相同的東西；代答的站名與停在哪都一致，只有離開分鐘數差：hooks/pane-bar.ts 用 Math.floor，lib/mobile.js 用 Math.round。verify 用臨時腳本跑過一次確認，但沒有提交的測試同時餵同一筆紀錄給 bandRows 與 mobileModel 比對兩邊。

要做的：兩邊共用一個算分鐘的函式（放 lib/registry.js 或 lib/mobile.js 都可，band 的 .ts 引擎模組要能 require 到），再補一條測試把同一筆 leavingAt 丟給兩邊，斷言分鐘數相同。順手把 verify 沒跑的 mutation 補上：拿掉 floor 改 round 時該測試要轉紅。

完成的樣子：tests 裡有一條同時讀 band 與 mobile 的離開列，分鐘數相等；docs/03-decisions/2026-11-05-away-entrance.md 不用改。

## 完成紀錄

離開分鐘數兩邊一致. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-00d40354)

- commit 8b271e5b4
