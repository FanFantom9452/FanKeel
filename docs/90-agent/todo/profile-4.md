---
label: profile
title: profile｜hook不讀profile
description: 現在：交棒後 guard 的 merge 檢查只看 handoverAt 就擋 merge，不讀 land.integration: merge，hook 與 stage 規則和 profile 各說各話。 缺什麼：沒有一張 profile 鍵對應「哪個檔讀它、影響哪條規則或注入文字」的清單。 不補會怎樣：使用者設的 profile 在 hook 被默默蓋掉，優先順序「人當下的話 > profile > 交棒預答 > hook 預設」守不住，hook 變成決定者。
state: done
done:
  at: 2026-11-18
  sha: a7e4d6ca7
  disposition: done
  session: 1f5af144-0c0f-4025-9cec-3eaa2275ed4f
---

來源：2026-11-16 使用者＋判決 docs/90-agent/judgements/2026-11-16-handover-land-stall.md。
現況：交棒後 lib/guard.js:956 只看 handoverAt 就擋 merge，不讀 land.integration: merge。使用者定的優先順序是「人當下的話 > profile > 交棒預答 > hook 預設」，hook 只執行、不決定。相關：land-stay-1、down-land-1、handover-hands-1。
要決定：盤點 task.js profile show 列出的每一個 profile 設定，分別影響哪些 stage 規則、hook 行為與 skill 注入文字（UserPromptSubmit 注入的 stage rules、PostToolUse 注入）；列出 hook／規則不讀 profile 或和 profile 打架的地方，再審查一次，每個打架處判「改 hook 讀 profile」或「改規則」。
完成條件：一張「profile 鍵 → 讀它的檔:行 → 影響的規則/注入文字」表，每個打架處有判決或修正；加一條測試證明 hook 依 profile 行事（例如交棒中 land.integration=merge 不被 deny）。

2026-11-17 S5：使用者在 survey 選關掉這條。交棒中 merge 被擋的那一處已修：lib/guard.js:987 的 landAllows 讀 land.integration，值是 merge 時放行 land 的 merge 與本 session 的 land.js clean（1777a3ce5），測試在 tests/guard-preanswer.test.js:279。「profile 鍵 → 讀它的檔:行 → 影響的規則／注入文字」對照表與每個不一致處的測試，另開 profile-5，範圍只有那張表。關閉在 land 做。

## 驗收證據

2026-11-30 實跑輸出（profile-4.txt，163 行，末 40 行）：

```text
  ...
# Subtest: the merge stays queued off land, without merge in the profile, and for any other merge
ok 21 - the merge stays queued off land, without merge in the profile, and for any other merge
  ---
  duration_ms: 0.2877
  type: 'test'
  ...
# Subtest: after the handover at land, this session's own land.js clean runs and no other deletion does
ok 22 - after the handover at land, this session's own land.js clean runs and no other deletion does
  ---
  duration_ms: 0.4597
  type: 'test'
  ...
# Subtest: through the hook, the profile lets land's merge and the own clean through after the handover
ok 23 - through the hook, the profile lets land's merge and the own clean through after the handover
  ---
  duration_ms: 688.5554
  type: 'test'
  ...
# Subtest: through the hook, with land.integration pr, keep or unset the merge and the clean stay queued
ok 24 - through the hook, with land.integration pr, keep or unset the merge and the clean stay queued
  ---
  duration_ms: 1310.5711
  type: 'test'
  ...
# Subtest: a task with no pre-answer is left to the user's own rules whatever the profile says
ok 25 - a task with no pre-answer is left to the user's own rules whatever the profile says
  ---
  duration_ms: 309.3388
  type: 'test'
  ...
1..25
# tests 25
# suites 0
# pass 25
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 4009.7822
```

## 完成紀錄

land.integration 為 merge 時交棒中的 merge 放行；對照表另開 profile-5. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-17-1f5af144)

- commit a7e4d6ca7
