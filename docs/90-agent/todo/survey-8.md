---
label: survey
title: 盤點 gate｜只給 md 無頁
description: 現在：TODO 全表盤點的 survey 結束只印一個 md 路徑（`lib/stages.js:871` LINK_RULE 只在有 page 時才印 page 行），接著就問 Survey -> Plan。缺什麼：沒有 station gate 頁連結（桌面與手機），頁上也沒列這輪要做哪些 TODO、不能點開。不補會怎樣：使用者每次盤點都得自己開 md 找那 14 條，無法在 gate 前看一眼再決定。
state: watch
group: 盤點 gate 頁實點
timing: if: 使用者在盤點的 survey gate 頁上點開本輪的 TODO
stamp: 2026-11-26
---

來源：task-20261121T201432 design 階段，2026-11-23；Trovara（F:/ymlab/SBIR/ProjectWorkspace, task-20261123T050413）盤點只給 F:/ymlab/SBIR/ProjectWorkspace/.fankeel/build/task-20261123T050413/survey.md；`lib/stages.js:871`
要做成：盤點 survey gate 一律附 station gate 頁網址（桌面與手機），頁上列這輪要帶的 TODO，每條可點開看那一條。使用者原話：「紀錄到 TODO 像是這種 TODO 全表盤點的 每次都會這樣 就是只有一個 MD 應該是要跳到 STATION GATE 畫面看看 這次要做哪些 TODO 然後可以 CLICK 方便查看這樣」。每次盤點都會發生。
完成條件：跑一次 TODO 全表盤點，survey gate 前印出 station gate 頁網址，頁上列出這輪要做的每條 TODO，點了能打開那一條

2026-11-26 2026-11-26 TODO 全表盤點：還在等，條件不變。

2026-11-26 TODO 全表盤點（task-20261126T144538）：survey gate 前印 gate 頁網址、頁上列本輪 TODO 都已做好，只剩使用者在頁上實際點一次，從 Ready 移到 Watch。
