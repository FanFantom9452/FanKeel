---
label: build
title: build｜修正輪也派 reviewer
description: 現在：verify 退回 build 後的修正輪沒有計畫 ledger，task-20261126T160536 的 build 第 2 輪沒派 reviewer 與 render reviewer，412 寬被裁留給 verify 抓。缺什麼：沒有計畫的修正輪也照 step 5 派 reviewer，改到頁面就派 render reviewer，並把 verify 這輪新加的檢查列進修正輪的 brief。不補會怎樣：同一種漏檢一再讓 verify 退回，交棒中第二次退回就停下等人。
state: ready
---

來源：docs/90-agent/records/2026-11-28-build-verify-loops.md（away-17）。
完成條件：skills/fankeel-build/SKILL.md 寫明沒有計畫的修正輪照 step 5 派 reviewer、頁面改動派 render reviewer；有測試釘住這句。
