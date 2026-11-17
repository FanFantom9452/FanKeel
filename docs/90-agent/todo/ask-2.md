---
label: ask
title: ask entry｜正式任務接不走
description: 現在：judge.js open 會開 stage 為 ask 的 entry。 缺什麼：task.js 只接受 stage 為 init 的 entry 來接手。 不補會怎樣：問完判官再開正式任務時會被拒或留下兩個 entry。
state: ready
---

來源：2026-11-18 TODO 全表盤點 E 組（docs/99-archive/2026-11-18-todo-sweep-e-ask-notes.md 第 2 條）；scripts/task.js:594 與 :1582 只認 stage === 'init'。
要做成：task.js start 遇到同 session 的 ask entry 時直接接手，改寫成正式任務。
完成條件：測試先跑 judge.js open 再跑 task.js start，斷言只剩一個 active entry 且 stage 是路線的第一站；把接手條件改回只認 init 就失敗。
