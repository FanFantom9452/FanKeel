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
