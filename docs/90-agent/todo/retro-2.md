---
label: retro
title: slimmer、retro｜被拒會重提
description: 現在：audit 已把使用者拒絕的提議記在 .fankeel/audit.json 的 rejected，下次不再提；slimmer 與 retro 沒有這種紀錄。 缺什麼：slimmer 的 merge、刪除提議與 retro 的 skill 修改 diff 在 gate 被拒後沒有寫下來，下一次派出時不知道。 不補會怎樣：同一條被拒的刪減或修改可能每次都再提一次；目前沒有重複發生的證據，優先序低。
state: ready
---

來源：docs/90-agent/plans/2026-11-14-land-log-design.md 第 3 節最後一條。audit 被拒紀錄這輪只做 audit（scripts/docs-audit.js 的 --reject 與 `.fankeel/audit.json` 的 rejected），slimmer 與 retro 有同樣的缺口，設計時決定另開這條。`agents/fankeel-slimmer.md` 的 Refuse 段要使用者核准才刪記憶檔或合併，但被拒的 merge 與刪除沒有地方記；`agents/fankeel-retro.md` 的 diff 在下一個 gate 被拒後同樣沒有紀錄，下一次 retro 讀到同樣的對話又會提同一塊。要變成：兩個 agent 被拒的提議寫進一份紀錄（可沿用 audit 的 rejected 欄位與 --reject，或各自一份），session 派出它們時把紀錄放進 brief，不再提同一條。優先序低，目前沒有重複發生的證據。
完成條件：slimmer 與 retro 被拒的提議各自寫進一份紀錄，下次派出時 brief 帶著它，有測試或檢查釘住同一條不再出現。
