---
label: guard
title: 預答快照可被改 session 記錄
description: 直接編輯 .fankeel/sessions/<id>.json 仍可改寫 preanswer.rules 快照，guard 讀到被改過的規則
state: ready
---

來源：docs/90-agent/plans/2026-11-10-patrol-6.md Risks 第一條。lib/registry.js 在預答開始時凍結 preanswer.rules 快照，快照擋的是 profile 的編輯，擋不住直接改 session 記錄（.fankeel/sessions/<id>.json）本身；改了那份記錄，guard 讀到的快照就是被改過的規則。

目標：lib/registry.js（凍結與寫入快照處）與 hooks/guard.js（guard 讀取快照處）。

完成條件：對 session 記錄 preanswer.rules 的寫入被 guard 拒絕，或在讀快照時被偵測出與凍結時不符，並有測試覆蓋（改記錄後預答仍照原規則停）。
