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

## 完成紀錄

引號內交給直譯器的 rm 也算刪除. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-00d40354)

- commit 1235bd4b2
