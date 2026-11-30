---
label: pane
title: Pane 按鈕｜四種狀態沒畫
description: 現在：Pane 上的 tab、計數卡、摺疊標頭和兩顆按鈕只有一種樣子，滑過沒反應，按下看不出壓下，選中的 tab 和 Open station 都是實心灰底，外框和灰字在深淺底對比不夠。 缺什麼：照使用者挑定的 mockup A 畫出平常、滑過、按下、按完四種樣子，只留 Open station 一個實心按鈕，外框至少 3:1、灰字至少 4.5:1。 不補會怎樣：使用者按了不確定有沒有按到，分不清哪顆是主要按鈕，視力較弱的人看不清外框和灰字。
state: done
link: hooks/pane-svg.ts
done:
  at: 2026-11-15
  sha: c4a37e886
  disposition: done
---

來源：task-20261115T061851 的 design，使用者在盲測裡挑了 mockup A；三張共同的審查問題寫在 .fankeel/build/task-20261115T061851/mockup-review.md。開啟中的文字與空 tab 的文字在同一輪的 pane-23 那個 commit 已進字串表與文字列。
要變成：Pane 的 Svg 依呼叫端傳來的游標與按下位置畫出狀態；選中的 tab 用外框加底線；外框改用 #7a7a7a；淺色主題時灰字轉深；花費標頭的總額等於卡片金額相加。
完成條件：tests/pane-svg.test.js 新增的四種狀態、對比與花費總額測試通過，整個 pane-svg 測試檔通過；Desktop 實機滑過與按下由 verify 親手看。

## 驗收證據

2026-11-30 實跑輸出（pane-24.txt，345 行，末 40 行）：

```text
  ...
# Subtest: F2, F5-F8: an overview block with a jump is one drawing with its › and one target, a tab; on a Client the gate is the ask row's second target; the clash has none
ok 51 - F2, F5-F8: an overview block with a jump is one drawing with its › and one target, a tab; on a Client the gate is the ask row's second target; the clash has none
  ---
  duration_ms: 0.5238
  type: 'test'
  ...
# Subtest: F5-F8 on the engine: a press on a jumping block opens the tab it names; the overview with the clash and a plan fits 44 rows unscrolled
ok 52 - F5-F8 on the engine: a press on a jumping block opens the tab it names; the overview with the clash and a plan fits 44 rows unscrolled
  ---
  duration_ms: 3.5966
  type: 'test'
  ...
# Subtest: 362 agents: at most 20 rows a level, a spend on every agent row, and a folded second level draws no rows under it and Σ its subtree
ok 53 - 362 agents: at most 20 rows a level, a spend on every agent row, and a folded second level draws no rows under it and Σ its subtree
  ---
  duration_ms: 16.49
  type: 'test'
  ...
# Subtest: §4 timeline: a dot a station on one line, the current one large with its name and minutes, done ones their minutes, ahead hollow
ok 54 - §4 timeline: a dot a station on one line, the current one large with its name and minutes, done ones their minutes, ahead hollow
  ---
  duration_ms: 0.6797
  type: 'test'
  ...
# Subtest: §4 foot: one row — the two buttons and the version; no model chip, effort bar or remote chip
ok 55 - §4 foot: one row — the two buttons and the version; no model chip, effort bar or remote chip
  ---
  duration_ms: 1.081
  type: 'test'
  ...
1..55
# tests 55
# suites 0
# pass 55
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 370.9054
```
