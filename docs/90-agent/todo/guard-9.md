---
label: guard
title: 引號內交給直譯器的 rm 仍放行
description: python -c、ssh host "…"、node -e 引號內的 rm 被 maskQuoted 遮掉而放行 — [lib/guard.js](lib/guard.js).
state: done
link: lib/guard.js
stamp: 2026-11-06
done:
  at: 2026-11-07
  sha: 1235bd4b2
  disposition: done
  session: 00d40354-f7b3-434a-bc0c-f9983af9ce01
---

來源：away-queue 實作（2026-11-06）。records/2026-11.md:180 已把它列為已知限制，但一直沒有 TODO。

現況：lib/guard.js 的 preanswerHit 先用 maskQuoted 遮掉引號內文字，且只有 SHELL_WRAPPER 的 shell（`sh -c`）算 `wrapped`。所以 `python -c "import os;os.system('rm -rf /etc/y')"`、`ssh h "rm -rf /etc/y"`、`node -e "…rm…"` 的 rm 都在被遮的引號裡，刪除硬停回 FREE。

修法方向：把 `-c`、`-e`、`--eval`、`-Command` 的引號參數，以及 `ssh host "…"` 的引號參數視為指令（加進 `wrapped`）。

完成條件：tests/guard-split.test.js 加上上述三種都判 delete 的測試，並釘住良性的 `git commit -m "fix rm handling"` 仍放行。

## 驗收證據

2026-11-30 實跑輸出（guard-9.txt，185 行，末 40 行）：

```text
  ...
# Subtest: task.js stuck carries a merge, a launch or a push in its quoted --run without hitting it
ok 25 - task.js stuck carries a merge, a launch or a push in its quoted --run without hitting it
  ---
  duration_ms: 0.337
  type: 'test'
  ...
# Subtest: a pre-answered task changing land.integration or land.push is the rules stop
ok 26 - a pre-answered task changing land.integration or land.push is the rules stop
  ---
  duration_ms: 0.389
  type: 'test'
  ...
# Subtest: after the handover the deny names the layer that stopped it and what lifts it
ok 27 - after the handover the deny names the layer that stopped it and what lifts it
  ---
  duration_ms: 0.4247
  type: 'test'
  ...
# Subtest: the away queue and the present-user ask keep their words
ok 28 - the away queue and the present-user ask keep their words
  ---
  duration_ms: 0.0996
  type: 'test'
  ...
# Subtest: through the hook, the handover deny reads the profile it was stopped under
ok 29 - through the hook, the handover deny reads the profile it was stopped under
  ---
  duration_ms: 294.4601
  type: 'test'
  ...
1..29
# tests 29
# suites 0
# pass 29
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 562.1863
```

## 完成紀錄

引號內交給直譯器的 rm 也算刪除. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-00d40354)

- commit 1235bd4b2
