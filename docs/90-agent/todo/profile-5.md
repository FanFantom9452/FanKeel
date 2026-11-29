---
label: profile
title: profile｜鍵對規則對照表
description: 現在：profile-4 關掉了，`lib/guard.js:987` 交棒中已讀 land.integration（1777a3ce5），但其餘 profile 鍵有沒有被 hook 或 stage 規則默默蓋掉沒人查過。 缺什麼：一張「profile 鍵 → 讀它的檔:行 → 影響的規則或注入文字」表，以及每個不一致處一條 hook 依 profile 行事的測試。 不補會怎樣：使用者設的 profile 在 hook 被蓋掉時沒人發現，「人當下的話 > profile > 交棒預答 > hook 預設」守不住。
state: done
link: lib/profile.js
done:
  at: 2026-11-18
  sha: 03b472c1d
  disposition: done
  session: 857d9661-8e92-4a05-a400-e6303b65d18e
---

來源：2026-11-17 survey，使用者選關掉 profile-4、對照表另開一條窄的（.fankeel/build/task-20261116T163417/survey-answer.md）。
要做：(1) 列出 node scripts/task.js profile show 印的每一個鍵；(2) 每個鍵 grep lib/、hooks/、scripts/，記下讀它的檔:行，以及它影響的 stage 規則（lib/stages.js）、hook 行為或注入文字（UserPromptSubmit、PostToolUse）；(3) 標出 hook 或規則沒讀該鍵、或和它打架的地方，每處判「改 hook 讀 profile」或「改規則」。
已有的：tests/guard-preanswer.test.js:279 證明 land.integration=merge 時 landAllows 放行 land 的 merge 與自己的 clean。
完成條件：表寫進 docs/90-agent/reference/ 下一頁（新頁在 docs/README.md 加一列）；每個不一致處有判決，判「改 hook」的各有一條測試證明 hook 依 profile 行事，測試檔名為 tests/hook-reads-profile.test.js。

## 驗收證據

2026-11-30 實跑輸出（profile-5.txt，199 行，末 40 行）：

```text
# cancelled 0
# skipped 0
# todo 0
# duration_ms 3979.255

$ node --test tests/hook-reads-profile.test.js
TAP version 13
# Subtest: every key in lib/profile.js KEYS has one row, and every row is a key
ok 1 - every key in lib/profile.js KEYS has one row, and every row is a key
  ---
  duration_ms: 0.9917
  type: 'test'
  ...
# Subtest: every file a row cites still names its key, and the cited line is inside the file
ok 2 - every file a row cites still names its key, and the cited line is inside the file
  ---
  duration_ms: 21.5403
  type: 'test'
  ...
# Subtest: a ruling that is not 一致 links a TODO entry that is on disk
ok 3 - a ruling that is not 一致 links a TODO entry that is on disk
  ---
  duration_ms: 0.7013
  type: 'test'
  ...
# Subtest: the stage.agents section names the value it set and the measurement it rests on
ok 4 - the stage.agents section names the value it set and the measurement it rests on
  ---
  duration_ms: 0.2164
  type: 'test'
  ...
1..4
# tests 4
# suites 0
# pass 4
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 103.1894
```

## 完成紀錄

profile-keys.md 列出每個 profile 鍵由哪條規則讀，並有測試鎖住。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-17-857d9661)

- commit 03b472c1d
- commit 7bced4261
