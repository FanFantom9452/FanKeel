---
label: wait
title: waiter 測試｜缺三項
description: 現在：wait.js --for 與持有者顯示各自有測試 缺什麼：land 那行、gone 分支、兩端接合沒有測試 不補會怎樣：改壞了套件仍全綠
state: ready
link: scripts/wait.js
---

來源：task-20261113T134726（neighbour waiter）的 verify 與 audit，三個缺口都是缺測試、沒有找到行為錯誤。要做成：tests/skills.test.js 斷言 skills/fankeel-land/SKILL.md 的紅燈停那行含 `wait.js --for`；tests/wait.test.js 加 `is gone` 案例（鄰座 active 但行程已不在，exit 0）；加一個接合測試，用真正跑出來的 wait.js 寫下的 waitingFor 餵給 task.js show，斷言印出「有 1 個 session 在等你」。

完成條件：上述三個測試存在，而且各自在把對應程式改壞時轉紅。
