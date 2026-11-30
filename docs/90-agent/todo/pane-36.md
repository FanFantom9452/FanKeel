---
label: pane
title: Pane 本輪 TODO｜兩個分頁重複
description: 現在：survey 挑的本輪 TODO 從 survey gate 到 plan 寫好之間，同時列在 Tasks 分頁的「本輪 TODO k/n」和 TODO 分頁的「survey 挑的這輪任務」，名稱不同。缺什麼：使用者在 11-26 的 gate 定了歸屬：gate 答完前只在 TODO 分頁；答完後搬到 Tasks 分頁、帶完成記號，TODO 分頁只留其餘分組、從總覽跳過去；plan 有步驟後 Tasks 換成計畫步驟。程式還沒照做。不補會怎樣：同一批條目出現兩次，看的人分不清哪一份是這輪要做的。
state: done
done:
  at: 2026-11-27
  sha: 85fe7863c
  disposition: done
  session: d6c0d3de-5efe-476e-b96c-26443c430ed2
---

來源：task-20261126T144538 survey 的 Needs a decision；使用者原話「TODO 可以查看所有的這樣 從 OVERVIEW 跳轉過去的功能 然後 TASKS 是這次包含進來的 TODO 還有任務」
要做成：`hooks/pane-status.ts` 的 picksBlock 只在 survey 之後畫；surveyBlock 在 survey 之後不列 picks，改列其餘分組與一列「本輪 n 條在 Tasks 分頁」；總覽的 TODO 區塊在有 survey 時按下開 TODO 分頁；`hooks/pane-svg.ts` 的分頁計數跟著搬
完成條件：`tests/pane-picks-tab.test.js` 綠：survey 站時 Tasks 分頁沒有本輪 TODO、TODO 分頁有；survey 之後 TODO 分頁不列 picks、Tasks 分頁列出帶 ● ○；總覽 TODO 區塊的 jump 是 todo

## 驗收證據

2026-11-30 實跑輸出（pane-36.txt，63 行，末 40 行）：

```text
  ...
# Subtest: once the plan has tasks the tasks tab is the plan and the TODO tab still lists no picks
ok 4 - once the plan has tasks the tasks tab is the plan and the TODO tab still lists no picks
  ---
  duration_ms: 1.1777
  type: 'test'
  ...
# Subtest: with no ids to hand over, or the bucket unread, the TODO tab keeps the picks
ok 5 - with no ids to hand over, or the bucket unread, the TODO tab keeps the picks
  ---
  duration_ms: 1.3554
  type: 'test'
  ...
# Subtest: the terminal, with no tab, still draws the picks at survey
ok 6 - the terminal, with no tab, still draws the picks at survey
  ---
  duration_ms: 0.3296
  type: 'test'
  ...
# Subtest: the overview TODO block opens the TODO tab where a survey is there, and keeps its station presses where none is
ok 7 - the overview TODO block opens the TODO tab where a survey is there, and keeps its station presses where none is
  ---
  duration_ms: 10.7375
  type: 'test'
  ...
# Subtest: steps.none is the empty tasks tab line, in zh and en
ok 8 - steps.none is the empty tasks tab line, in zh and en
  ---
  duration_ms: 0.7359
  type: 'test'
  ...
1..8
# tests 8
# suites 0
# pass 8
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 151.3467
```

## 完成紀錄

survey 的 picks 只在 Tasks 分頁出現，未讀時 Tasks 有標記。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-26-d6c0d3de)

- commit 1a35fe5a8
- commit f4ed22489
- commit 85fe7863c
