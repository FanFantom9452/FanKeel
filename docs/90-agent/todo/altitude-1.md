---
label: altitude
title: 追蹤 altitude 幾行有沒有用
description: survey 改寫成結果、design 準則列、ask 跨領域候選：10 次內沒改變任何結果就刪掉
state: done
link: skills/fankeel-survey/SKILL.md
group: altitude 文字的效果
timing: if: 接下來 10 個任務或 10 個開放式 ask 跑完
stamp: 2026-11-08
done:
  at: 2026-11-10
  sha: aaa4f6eb0
  disposition: done
---

來源是判官讀 Felix Rieseberg 與 Sam Altman 兩篇文章後的判決（pick A），以及使用者提出跨領域思考適合放進 ask 的意見。這次加了三段文字：survey 第 5 步把步驟式 ask 改寫成結果、design 的 Ask→Criterion 表多一列、ask 第 1 步對開放式問題要求判官從別的領域補候選。每段文字都佔進站閱讀的成本，而且目前沒有證據顯示它會改變任何決定，所以要設一個會失敗的期限。

完成條件：接下來 10 個任務或 10 個開放式 ask 裡，至少有一次這幾行改變了分類、成功準則或 pick，就把條目結案並保留文字。一次都沒有，就刪掉這三段文字、對應的測試 tests/skill-altitude-text.test.js，並把 tests/skill-size.test.js 的三個上限調回去。

## 驗收證據

2026-11-30 實跑輸出（altitude-1.txt，59 行，末 40 行）：

```text
  ...
1..3
# tests 3
# suites 0
# pass 3
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 77.322

$ node --test tests/skill-size.test.js
TAP version 13
# Subtest: input-check --skills lists every stage skill with its size
ok 1 - input-check --skills lists every stage skill with its size
  ---
  duration_ms: 33.5349
  type: 'test'
  ...
# Subtest: every SKILL.md has its own byte cap, and none grows past it
ok 2 - every SKILL.md has its own byte cap, and none grows past it
  ---
  duration_ms: 5.0258
  type: 'test'
  ...
# Subtest: design step 3 lives in mockup.md, and SKILL.md points at it once
ok 3 - design step 3 lives in mockup.md, and SKILL.md points at it once
  ---
  duration_ms: 0.4542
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
# duration_ms 145.604
```
