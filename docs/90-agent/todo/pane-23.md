---
label: pane
title: Pane 花費卡｜Subagent 改名
description: 現在：Pane 花費區有一張卡叫 Subagent，可是它只算前景 agent，背景 agent 也是 subagent，兩張卡讀起來重疊；主對話在不同地方叫主對話或主 session。 缺什麼：卡名改成前景 agent，叫法統一為主對話、前景 agent、背景 agent、Workflow。 不補會怎樣：使用者看花費時分不出錢花在前景還是背景，同一個東西兩種叫法也讓人以為是兩回事。
state: done
link: hooks/pane-lang.ts
done:
  at: 2026-11-15
  sha: 0ff1a957a
  disposition: done
---

來源：task-20261115T061851 的 survey gate，使用者要求把 Subagent 卡改名為 Foreground agent（中文前景 agent）；mockup 審查另指出主 session／主對話、workflow／Workflow 兩種寫法。花費分類本身照舊：只有非同步派出的 agent 算背景，其餘算前景。
要變成：字串表裡花費卡的四個名字改成主對話、前景 agent、背景 agent、Workflow，英文 Main session、Foreground agent、Background agent、Workflow。
完成條件：tests/pane-lang.test.js 新增的叫法測試通過，三種語言的花費卡名字都不含 subagent。

## 驗收證據

2026-11-30 實跑輸出（pane-23.txt，81 行，末 40 行）：

```text
  ...
# Subtest: langAt reads ui.lang from <configDir>/fankeel/profile.json, and is zh for anything else
ok 7 - langAt reads ui.lang from <configDir>/fankeel/profile.json, and is zh for anything else
  ---
  duration_ms: 0.3519
  type: 'test'
  ...
# Subtest: the spend cards and the main row share one naming, and Open station reads 開啟中… while it opens
ok 8 - the spend cards and the main row share one naming, and Open station reads 開啟中… while it opens
  ---
  duration_ms: 0.4536
  type: 'test'
  ...
# Subtest: the agents tree words: stalled, its count beside running and done, and Σ of a folded subtree
ok 9 - the agents tree words: stalled, its count beside running and done, and Σ of a folded subtree
  ---
  duration_ms: 0.2686
  type: 'test'
  ...
# Subtest: the six tab names, and 不明 for a Remote Control that could not be read
ok 10 - the six tab names, and 不明 for a Remote Control that could not be read
  ---
  duration_ms: 25.9779
  type: 'test'
  ...
# Subtest: fold.steps, steps.from and route.count carry the approved words in zh and en
ok 11 - fold.steps, steps.from and route.count carry the approved words in zh and en
  ---
  duration_ms: 0.4441
  type: 'test'
  ...
1..11
# tests 11
# suites 0
# pass 11
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 139.006
```
