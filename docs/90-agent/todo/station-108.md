---
label: station
title: station 死程式碼｜重做後沒清
description: 現在：重做後 `station-ui/src/lib/live.ts` 的 groupsOf、ago、byLast、byGate、acctNames、agentsOf、unregOf、interceptsOf 與型別，`station-ui/src/lib/model.js:167` spendToday，`station-ui/src/components/Weekly.tsx:445` 的 Weekly（沒掛載），`station-ui/src/lib/route.ts` 的 OldKey 分支，`station-ui/src/components/List.tsx` 約十個匯出都沒人用（只剩 StaleCard、useStale）。 缺什麼：沒有人刪掉這些，也沒有檢查會抓到。 不補會怎樣：死碼留著會誤導後人、測試還要維護它們。
state: ready
---

來源：audit 階段，task-20261118T051205（station 重做），`station-ui/src/lib/live.ts`、`station-ui/src/components/Weekly.tsx:445`、`station-ui/src/lib/model.js:167`
要做成：刪掉上列沒人用的函式、型別、元件、OldKey 分支與 List.tsx 多餘匯出，連同只測它們的測試。
完成條件：grep 上列名稱在 `station-ui/src` 無引用；station-ui 測試與整套 suite 通過。
