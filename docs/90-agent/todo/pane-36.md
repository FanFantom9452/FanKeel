---
label: pane
title: Pane 本輪 TODO｜兩個分頁重複
description: 現在：survey 挑的本輪 TODO 從 survey gate 到 plan 寫好之間，同時列在 Tasks 分頁的「本輪 TODO k/n」和 TODO 分頁的「survey 挑的這輪任務」，名稱不同。缺什麼：使用者在 11-26 的 gate 定了歸屬：gate 答完前只在 TODO 分頁；答完後搬到 Tasks 分頁、帶完成記號，TODO 分頁只留其餘分組、從總覽跳過去；plan 有步驟後 Tasks 換成計畫步驟。程式還沒照做。不補會怎樣：同一批條目出現兩次，看的人分不清哪一份是這輪要做的。
state: ready
---

來源：task-20261126T144538 survey 的 Needs a decision；使用者原話「TODO 可以查看所有的這樣 從 OVERVIEW 跳轉過去的功能 然後 TASKS 是這次包含進來的 TODO 還有任務」
要做成：`hooks/pane-status.ts` 的 picksBlock 只在 survey 之後畫；surveyBlock 在 survey 之後不列 picks，改列其餘分組與一列「本輪 n 條在 Tasks 分頁」；總覽的 TODO 區塊在有 survey 時按下開 TODO 分頁；`hooks/pane-svg.ts` 的分頁計數跟著搬
完成條件：`tests/pane-picks-tab.test.js` 綠：survey 站時 Tasks 分頁沒有本輪 TODO、TODO 分頁有；survey 之後 TODO 分頁不列 picks、Tasks 分頁列出帶 ● ○；總覽 TODO 區塊的 jump 是 todo
