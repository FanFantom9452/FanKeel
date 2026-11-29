---
label: skills
title: 主 skill 瘦身詳細設計
description: 依 2026-11-04 slim-core-concepts judgement 逐條決定哪些規則改由程式碼承載，作為 architectural 任務；目標是把主 skill 從 44100 上限再往 30000 壓
state: done
link: skills/fankeel/SKILL.md
done:
  at: 2026-11-08
  sha: 1b83a7198
  disposition: done
  session: a14cabe8-4598-4d7a-a2dd-b32479f93a46
---

來源：skills-6 與 2026-11-07 第二輪盤點的 survey gate；設計已於 2026-11-08 寫成 docs/99-archive/2026-11-08-skill-slim-detail-design.md，對 docs/90-agent/judgements/2026-11-04-slim-core-concepts.md 的 18 條規則逐條給了「搬／留」結論與現行載體的 path:line（18 條都留），並列出主 skill 每個 ## 段的位元組數與可搬到 reference 的部分（約 7,800 B）。還沒做的是後續 build：依設計的「後續 build」順序把採納的搬移落地（Subagents、survey 細節、registry 與 orient 說明），每一步先補必要的載體（把錨在被搬行上的測試改指 reference 頁），最後把 tests/skill-size.test.js 的 CAPS.fankeel 降到搬完後量到的位元組數向上取到 100 的倍數。完成標準不變：採納的搬移落地、上限降到新量到的位元組數、被搬走的規則在程式碼或測試裡仍有載體。

## 驗收證據

2026-11-30 實跑輸出（skills-8.txt，29 行）：

```text
$ node --test tests/skill-size.test.js
TAP version 13
# Subtest: input-check --skills lists every stage skill with its size
ok 1 - input-check --skills lists every stage skill with its size
  ---
  duration_ms: 28.5062
  type: 'test'
  ...
# Subtest: every SKILL.md has its own byte cap, and none grows past it
ok 2 - every SKILL.md has its own byte cap, and none grows past it
  ---
  duration_ms: 6.6374
  type: 'test'
  ...
# Subtest: design step 3 lives in mockup.md, and SKILL.md points at it once
ok 3 - design step 3 lives in mockup.md, and SKILL.md points at it once
  ---
  duration_ms: 0.4125
  type: 'test'
  ...
1..3
# tests 3
# suites 0
# pass 3
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 133.7617
```

## 完成紀錄

主 skill 依設計瘦身，細節搬到 reference；判官確認規則沒丟. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-08-a14cabe8)

- commit dcf8f053b
- commit 1b83a7198
