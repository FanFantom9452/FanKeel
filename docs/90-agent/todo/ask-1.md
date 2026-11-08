---
label: ask
title: ask 判決即時顯示在 station
description: 使用者每次 ASK 都不會馬上知道 judge 分析了什麼；希望有 HTML 或可在 station 直接看；之後主 session agent 輸出的 path file 一併附 station 特定 URL（與路徑並列，不取代）。分兩步：先 ask，再其他 stage。
state: ready
---

來源：使用者每次送出 ASK 都不會馬上知道 judge 分析了什麼，目前要等 html: yes 才有判決頁，或自己去開 md 檔。目標：judge 的分析能在 station 即時看到，主 session agent 輸出 path file 時一併附 station 特定 URL（與路徑並列，不取代）；分兩步，先做 ask，再擴到其他 stage。完成條件：送出 /fankeel-ask 後 30 秒內 station 有該判決的固定網址，且不需 html: yes 也有頁。
