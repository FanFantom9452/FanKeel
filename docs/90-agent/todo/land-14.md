---
label: land
title: 改動前就紅的測試會擋住 land
description: suite 紅燈若在改動前的 base 也一樣紅，task.js land 仍拒絕記錄整合，沒有正式的收尾路徑
state: done
link: lib/suite.js
done:
  at: 2026-11-07
  sha: 2e0cf4dda
  disposition: done
---

來源：2026-11-07 task-20261106T192215 的 land。整套三次都紅同樣四條，改動前的 6432d808c 在乾淨 worktree 跑也紅同樣四條；lib/suite.js blocker 只看紅綠，task.js land 沒有旗標可略過，使用者只好選「照樣發版」，這次整合沒有被 task.js land 記錄。
要做：讓 suite.js 能在 base sha 的乾淨 worktree 跑一次基準並存進 suite.json；blocker 在「紅的測試全都也在基準裡紅」時改成放行並在 task.js land 印出那幾條測試名，而不是拒絕。新紅（基準沒紅的）照樣擋。
完成條件：測試：基準紅 A、B，這次紅 A、B → task.js land 記錄並印出 A、B；這次紅 A、C → 照樣拒絕並點名 C。
