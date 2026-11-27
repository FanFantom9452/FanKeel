---
label: test
title: source 測試｜related 沒人讀
description: 現在：`tests/source.test.js` 的「no frontmatter key nothing reads carries a repository path」是紅的，因為 judge.js record 在兩份判決寫入 related: 鍵。 缺什麼：讀 related: 的程式（why.js 反查）還沒有，或測試沒放行這個鍵。 不補會怎樣：整套測試一直紅，真的新紅燈被蓋住。
state: decision
---

來源：verify, task-20261127T143827, `tests/source.test.js`（no frontmatter key nothing reads carries a repository path）；`docs/90-agent/judgements/2026-11-27-mobbin-mobile-design.md`、`docs/90-agent/judgements/2026-11-27-constraint-sink-video.md` 的 related:
要做成：由人選一條——讓 why.js 讀 related:（接 judge-10 的反查），或測試明列 related: 為放行的鍵，或 judge.js record 不再寫 repository path。
完成條件：`node --test tests/source.test.js` 該測試綠，兩份判決不改也過。
