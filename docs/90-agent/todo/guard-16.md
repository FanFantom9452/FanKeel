---
label: guard
title: 預答快照可被改 session 記錄
description: 直接編輯 .fankeel/sessions/<id>.json 仍可改寫 preanswer.rules 快照，guard 讀到被改過的規則
state: done
done:
  at: 2026-11-11
  sha: 1720e30ea
  disposition: done
  session: 2624ae72-988f-4968-b5cb-ea36a0771433
---

來源：docs/90-agent/plans/2026-11-10-patrol-6.md Risks 第一條。lib/registry.js 在預答開始時凍結 preanswer.rules 快照，快照擋的是 profile 的編輯，擋不住直接改 session 記錄（.fankeel/sessions/<id>.json）本身；改了那份記錄，guard 讀到的快照就是被改過的規則。

目標：lib/registry.js（凍結與寫入快照處）與 hooks/guard.js（guard 讀取快照處）。

完成條件：對 session 記錄 preanswer.rules 的寫入被 guard 拒絕，或在讀快照時被偵測出與凍結時不符，並有測試覆蓋（改記錄後預答仍照原規則停）。

## 完成紀錄

預答期間用 Edit 或 Write 改 session 記錄，guard 會照 rules 停下來問人，和改 profile.json 一樣，並有測試鎖住。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-10-2624ae72)

- commit 1720e30ea
