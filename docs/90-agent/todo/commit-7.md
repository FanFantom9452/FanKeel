---
label: commit
title: commit 重跑會重複 trailer
description: withTrailers 不檢查訊息已有 Fankeel-Task，重跑 commit 檔會多一組 trailer
state: ready
link: scripts/commit.js
---

來源：TODO 全表盤點（11-09）第二輪 verify 的 adversary。缺口：scripts/commit.js 的 withTrailers 組訊息時不檢查內文是否已有 Fankeel-Task，同一份 commit 檔重跑（例如第一次 hook 擋下後再提交）會在尾端接出兩組 Fankeel-Task／Fankeel-Session。第一刀：withTrailers 先看訊息尾端是否已有這兩個 trailer，有就不再接。完成條件：tests/commit-trailer.test.js 加一個測試，訊息已含 Fankeel-Task 時只出現一組；該測試在修之前是紅的。
