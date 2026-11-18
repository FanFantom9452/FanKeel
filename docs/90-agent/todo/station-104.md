---
label: station
title: 額度色調｜手機桌面門檻不同
description: 現在：手機 `station-ui/src/components/Mobile.tsx:249` 的 toneOf 以剩餘 10% 以下為 bad、有 out 時為 warn，桌面 `station-ui/src/components/Now.tsx:41` 以 20% 以下 bad、50% 以下 warn。缺什麼：兩邊沒有共用同一個門檻函式。不補會怎樣：同一個額度在手機與桌面顯示不同顏色，使用者看到互相矛盾的警示。
state: done
done:
  at: 2026-11-19
  sha: 03b578eab
  disposition: done
  session: 9ee11437-c379-4d13-928a-afa21ed78420
---

來源：station 重做 build/verify，task-20261118T051205，station-ui/src/components/Mobile.tsx:249 對 station-ui/src/components/Now.tsx:41
要做成：先決定以哪一組門檻為準（桌面 20/50 或手機 10 加 out），再抽成共用函式，兩邊都用它。
完成條件：同一組剩餘比例輸入，手機與桌面 tile 得到相同色調，並有測試鎖住。

## 完成紀錄

手機 tile 改用桌面的 toneOf，門檻照使用者選的 20/50，測試鎖住同一組輸入得到同一色調. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-18-9ee11437)

- commit f5eebc409
- commit 8e704165b
- commit 03b578eab
