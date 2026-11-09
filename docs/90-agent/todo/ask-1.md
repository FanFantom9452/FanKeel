---
label: ask
title: ask 判決即時顯示在 station
description: 使用者每次 ASK 都不會馬上知道 judge 分析了什麼；希望有 HTML 或可在 station 直接看；之後主 session agent 輸出的 path file 一併附 station 特定 URL（與路徑並列，不取代）。分兩步：先 ask，再其他 stage。
state: done
done:
  at: 2026-11-10
  sha: 3acf1601b
  disposition: done
  session: 79968ebf-23a9-4ec7-ad95-96b60564201b
---

來源：使用者每次送出 ASK 都不會馬上知道 judge 分析了什麼，目前要等 html: yes 才有判決頁，或自己去開 md 檔。目標：judge 的分析能在 station 即時看到，主 session agent 輸出 path file 時一併附 station 特定 URL（與路徑並列，不取代）；分兩步，先做 ask，再擴到其他 stage。完成條件：送出 /fankeel-ask 後 30 秒內 station 有該判決的固定網址，且不需 html: yes 也有頁。

## 完成紀錄

判決頁現在會即時出現在 station，不必等 session 回報。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-09-79968ebf)

- commit b5391c6ef
- commit 773697f5f
- commit 3acf1601b
