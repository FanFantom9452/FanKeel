---
label: survey
title: 盤點 gate｜只給 md 無頁
description: 現在：TODO 全表盤點的 survey 結束只印一個 md 路徑（`lib/stages.js:871` LINK_RULE 只在有 page 時才印 page 行），接著就問 Survey -> Plan。缺什麼：沒有 station gate 頁連結（桌面與手機），頁上也沒列這輪要做哪些 TODO、不能點開。不補會怎樣：使用者每次盤點都得自己開 md 找那 14 條，無法在 gate 前看一眼再決定。
state: watch
group: 盤點 gate 頁實點
timing: if: 使用者在盤點的 survey gate 頁上點開本輪的 TODO
stamp: 2026-11-26
accept: d4069675272720b59b3702a24908bb99657c7b6fc1eb2497fbf41c343104c2fd
---

來源：task-20261121T201432 design 階段，2026-11-23；Trovara（F:/ymlab/SBIR/ProjectWorkspace, task-20261123T050413）盤點只給 F:/ymlab/SBIR/ProjectWorkspace/.fankeel/build/task-20261123T050413/survey.md；`lib/stages.js:871`

2026-11-26 2026-11-26 TODO 全表盤點：還在等，條件不變。

2026-11-26 TODO 全表盤點（task-20261126T144538）：survey gate 前印 gate 頁網址、頁上列本輪 TODO 都已做好，只剩使用者在頁上實際點一次，從 Ready 移到 Watch。

## 要做的
- lib/render.js — gateLinks 給盤點 survey gate 的 station gate 頁網址（桌面與手機）；使用者在頁上點本輪某條 TODO 打不開時在這裡修。
- lib/stages.js — 盤點 survey gate 的 LINK_RULE（:896）；使用者跑盤點時 survey gate 前沒印出 gate 頁網址，就在這裡修。

## 驗收
- user: lib/render.js 「點開了這輪的 TODO」

## 不算完成
- skip: tests/gate-survey-links.test.js
- skip: tests/survey-gate-url.test.js

驗收改過：2026-11-29 改成三段驗收
