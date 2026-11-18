---
label: station
title: station 死程式碼｜重做後沒清
description: 現在：重做後 `station-ui/src/lib/live.ts` 的 groupsOf、ago、byLast、byGate、acctNames、agentsOf、unregOf、interceptsOf 與型別，`station-ui/src/lib/model.js:167` spendToday，`station-ui/src/components/Weekly.tsx 原本的第 445 行（已刪）` 的 Weekly（沒掛載），`station-ui/src/lib/route.ts` 的 OldKey 分支，`station-ui/src/components/List.tsx` 約十個匯出都沒人用（只剩 StaleCard、useStale）。 缺什麼：沒有人刪掉這些，也沒有檢查會抓到。 不補會怎樣：死碼留著會誤導後人、測試還要維護它們。
state: done
done:
  at: 2026-11-19
  sha: 62c794b3a
  disposition: done
  session: 9ee11437-c379-4d13-928a-afa21ed78420
---

來源：audit 階段，task-20261118T051205（station 重做），`station-ui/src/lib/live.ts`、`station-ui/src/components/Weekly.tsx 原本的第 445 行（已刪）`、`station-ui/src/lib/model.js:167`
要做成：刪掉上列沒人用的函式、型別、元件、OldKey 分支與 List.tsx 多餘匯出，連同只測它們的測試。
完成條件：grep 上列名稱在 `station-ui/src` 無引用；station-ui 測試與整套 suite 通過。

## 完成紀錄

重做後的死碼已在這次 build 清掉。live.ts 的 groupsOf 等八個函式、model.js 的 spendToday、OldKey 分支、List.tsx 多餘匯出與沒掛載的 Weekly，都不在 station-ui/src 了。

- commit 62c794b3a
