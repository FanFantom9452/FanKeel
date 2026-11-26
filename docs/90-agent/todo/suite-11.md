---
label: suite
title: suite 對照組｜跳過算通過
description: 現在：對照組沒裝 station-ui 套件時 vitest 測試被跳過。缺什麼：跳過沒有和通過分開。不補會怎樣：main 本來就紅的測試被判成分支造成，land 被擋。
state: ready
---

來源：task-20261126T160536 的 land。suite.js --baseline mine 在暫存的乾淨 checkout 跑，沒有 station-ui/node_modules，tests/station-v2-ui.test.js:13 的 skip 讓 Shell.test.tsx 的紅在對照組變成通過，於是 --check 拒絕 land。
目標：對照組裡跳過的測試標成「base 未跑」而不是通過，或對照組先接上 node_modules 目錄連結。
完成條件：對照組沒裝套件時，一個 main 上也紅的 vitest 測試會被列成 red at base 或 not run at base，--check 不再把它判成這條分支造成。
