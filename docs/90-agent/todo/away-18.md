---
label: away
title: 交棒判斷｜stop 與 gate 不同
description: 現在：交棒後使用者說過話，gate 仍當交棒中擋問題，Stop hook 卻當人在、催做下一步。缺什麼：兩處共用的「人在不在」判斷。不補會怎樣：照規則暫停後還被催一次，多一輪空轉。
state: ready
accept: 63fe298e7c090aa458b2b71d410c25b1c763e9abd2b1106c3dd971cd990265a6
---

來源：判決 docs/90-agent/judgements/2026-11-30-why-paused-unstable.md（task-20261129T142248，2026-11-30 03:35）。
範圍：判決第 197-207 行的修法分成四處，本條只做其中一項。修正輪沒有 render 判決不能離開 build（docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:198）已在 14705e9c2 落地（0.272.2）；人在不在不一致（docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:205）是 away-18；bundle 新舊檢查（docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:204）是 station-ui-34；commit 檔格式（docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:206）是 stage-agents-20；叫醒整個 stage agent 要不要鬆（docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:207）判決說是另一題，這次不開。暫停本身照設計（docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:68），不改 hooks/gate.js:221。
判決裡的否定句已讀，本條不違反：docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:48 docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:68 docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:78 docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:87 docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:116 docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:156 docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:198 docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:199 docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:207 docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:226 

## 要做的

- lib/stop.js：inHandover（126-135 行）在使用者交棒後說過話時回 false，Stop hook 當成人在，催「verify is open… Do the next step now」。
- hooks/gate.js：awayMiss（301-306 行）同一情況仍當交棒中，照擋問題；改讀與 lib/stop.js 同一個共用判斷，擋下改走暫停之後，Stop hook 不再要求做下一步。
- tests/stop-handover-spoke.test.js（新檔）：交棒後說過話、gate 以暫停作答的 session，Stop hook 不印 nothing in the background will wake this session；tests/gate-handover.test.js 照樣全過。

## 驗收

- run: node --test tests/stop-handover-spoke.test.js

## 不算完成

- skip: tests/stop-handover-spoke.test.js

驗收改過：2026-11-30 cold read 第 1 輪：補範圍行與漏寫處
