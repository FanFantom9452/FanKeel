---
label: test
title: 測試｜bench 分片移出快版
description: 現在：bench 的各角色分片在快跑裡跑，占快跑秒數 14%。 缺什麼：分片沒標 @slow。 不補會怎樣：每次改動的快跑都多花那 14% 的時間，卻幾乎沒抓到過東西。
state: ready
link: tests/bench-judge.js
---

來源：[suite-speed](../judgements/2026-11-17-suite-speed.md)（路線第 3 步）。證據：bench 角色分片全記在 tests/bench-judge.js 名下，占快跑秒數 14%。
要做成：bench 各角色分片標 @slow，快跑跳過，land 的完整跑照舊跑它們。
完成條件：快跑的測試清單不含 bench 分片、land 的完整清單含全部分片；拿掉一個分片的 @slow 標記就會失敗。
