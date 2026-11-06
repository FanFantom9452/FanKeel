---
label: gate
title: gate-write 也檢查 Edit
description: gate-write hook 的 matcher 從 Write 擴成 Write|Edit，Edit 改 gate 時同樣即時退件
state: done
done:
  at: 2026-11-07
  sha: 311612df4
  disposition: done
  session: 00d40354-f7b3-434a-bc0c-f9983af9ce01
---

來源：判決 docs/90-agent/judgements/2026-11-05-gate-json-by-script.md。.claude-plugin/plugin.json 的 gate-write PostToolUse matcher 只寫 Write，站 agent 用 Edit 改 json gate 時 hook 不會跑，代理只能從自己跑的 gate-check 知道錯在哪。hooks/gate-write.js 經 lib/guard.js 的 targetOf 取 file_path，Edit 的輸入也帶 file_path，判官推定改 matcher 就能生效，但沒有實跑。要變成：matcher 改成 Write|Edit，並在 tests/gate-write.test.js 加一個 Edit 輸入的案例。完成標準：用 Edit 把 option one 改成小寫 stage 名時，hook 回 additionalContext 退件。

## 完成紀錄

gate-write 對 Edit 也生效. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-00d40354)

- commit 311612df4
