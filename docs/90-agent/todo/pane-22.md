---
label: pane
title: Pane 圓盤｜Desktop 沒畫出
description: 現在：Desktop 的 Pane 在任務區塊最後有主對話那一列時，路線雙環圓盤整個不畫，只剩一行行站名文字。 缺什麼：找路線列時要跟著路線的摺疊標頭走，不論它在區塊哪個位置，圓盤取代那幾列，主對話列留在圓盤下方。 不補會怎樣：使用者在 Desktop 一直看不到 11-15 做好的路線圓盤，以為圓盤功能壞了或從沒上線。
state: done
link: hooks/pane-svg.ts
done:
  at: 2026-11-15
  sha: 08a381b55
  disposition: done
---

來源：task-20261115T061851 的 survey。11-14 加入的主對話列接在任務區塊最後，而 Pane 的畫法只從區塊尾端往上找路線列，最後一列不是路線列就一列都找不到，所以 Desktop 從沒畫出圓盤；Pane 畫法的測試都沒給主對話資料，所以沒抓到。
要變成：路線列跟著路線的摺疊標頭找，前面的列照留，圓盤取代路線列，後面的主對話列接在圓盤下；補一條帶主對話列的測試。
完成條件：tests/pane-svg.test.js 新增的「帶主對話列仍畫出路線圓盤」那條修前失敗、修後通過，整個 pane-svg 測試檔通過。

## 驗收證據

2026-11-30 實跑輸出（pane-22.txt，345 行，末 40 行）：

```text
  ...
# Subtest: F2, F5-F8: an overview block with a jump is one drawing with its › and one target, a tab; on a Client the gate is the ask row's second target; the clash has none
ok 51 - F2, F5-F8: an overview block with a jump is one drawing with its › and one target, a tab; on a Client the gate is the ask row's second target; the clash has none
  ---
  duration_ms: 0.4681
  type: 'test'
  ...
# Subtest: F5-F8 on the engine: a press on a jumping block opens the tab it names; the overview with the clash and a plan fits 44 rows unscrolled
ok 52 - F5-F8 on the engine: a press on a jumping block opens the tab it names; the overview with the clash and a plan fits 44 rows unscrolled
  ---
  duration_ms: 2.7262
  type: 'test'
  ...
# Subtest: 362 agents: at most 20 rows a level, a spend on every agent row, and a folded second level draws no rows under it and Σ its subtree
ok 53 - 362 agents: at most 20 rows a level, a spend on every agent row, and a folded second level draws no rows under it and Σ its subtree
  ---
  duration_ms: 15.0936
  type: 'test'
  ...
# Subtest: §4 timeline: a dot a station on one line, the current one large with its name and minutes, done ones their minutes, ahead hollow
ok 54 - §4 timeline: a dot a station on one line, the current one large with its name and minutes, done ones their minutes, ahead hollow
  ---
  duration_ms: 0.6029
  type: 'test'
  ...
# Subtest: §4 foot: one row — the two buttons and the version; no model chip, effort bar or remote chip
ok 55 - §4 foot: one row — the two buttons and the version; no model chip, effort bar or remote chip
  ---
  duration_ms: 0.9892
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
# duration_ms 367.3069
```
