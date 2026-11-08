---
label: commit
title: mergeOf 異常 started 失敗
description: started 不符 8 位日期 T 6 位時間時 land 不寫 Fankeel-Task，任務卡 merge 無聲成 null
state: done
link: lib/taskcard.js
done:
  at: 2026-11-09
  sha: 66d401f7421b6b80685c281230e24f7d6ba80df8
  disposition: measured-no-change
  session: 79968ebf-23a9-4ec7-ad95-96b60564201b
---

來源：TODO 全表盤點（11-09）第二輪 verify 的 adversary。缺口：lib/taskcard.js 的 mergeOf 與 scripts/land.js 寫 trailer 的地方，只認 started 符合 \d{8}T\d{6} 的條目；不符時 merge 不寫 Fankeel-Task，退路又找不到，任務卡存 merge: null 且沒有任何警告。目前沒找到會產生這種 started 的真實呼叫者，機率低。變成什麼：land 在這種輸入下要明說，或在 registry 寫入端擋掉。完成條件：先找到真實呼叫者，補一個測試證明 merge 不再靜默成 null；找不到呼叫者就在這條寫明後關掉。

## 完成紀錄

mergeOf 只有一個呼叫者 cardOf；registry 的 started 只由 new Date().toISOString() 寫入（scripts/task.js:631、664、1449），必符合 \d{8}T\d{6}；commit.js 的 taskTrailers（不是 land.js）只在手改 registry 時才丟 Fankeel-Task。沒有真實呼叫者碰得到這個缺口，未新增程式。

- commit 66d401f7421b6b80685c281230e24f7d6ba80df8
