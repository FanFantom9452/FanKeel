---
label: test
title: source 測試｜related 沒人讀
description: 現在：`tests/source.test.js` 的「no frontmatter key nothing reads carries a repository path」是紅的，因為 judge.js record 在兩份判決寫入 related: 鍵。 缺什麼：讀 related: 的程式（why.js 反查）還沒有，或測試沒放行這個鍵。 不補會怎樣：整套測試一直紅，真的新紅燈被蓋住。
state: decision
accept: fb4f67b1937880de0206437d520a047317231b286e15a6899c99c7ffd0030c22
---

來源：verify, task-20261127T143827, `tests/source.test.js`（no frontmatter key nothing reads carries a repository path）；`docs/90-agent/judgements/2026-11-27-mobbin-mobile-design.md`、`docs/90-agent/judgements/2026-11-27-constraint-sink-video.md` 的 related:
要談的：由人選一條——讓 why.js 讀 related:（接 judge-10 的反查），或測試明列 related: 為放行的鍵，或 judge.js record 不再寫 repository path。選定後 `node --test tests/source.test.js` 該測試綠，兩份判決不改也過（`docs/90-agent/judgements/2026-11-27-mobbin-mobile-design.md`、`docs/90-agent/judgements/2026-11-27-constraint-sink-video.md`）。

判決的邊界（不動、不重判、不憑名稱猜的項，照判決不在本條重開）（`docs/90-agent/judgements/2026-11-27-mobbin-mobile-design.md`、`docs/90-agent/judgements/2026-11-27-constraint-sink-video.md`）：2026-11-27-mobbin-mobile-design.md:40、2026-11-27-mobbin-mobile-design.md:45、2026-11-27-mobbin-mobile-design.md:50、2026-11-27-mobbin-mobile-design.md:52、2026-11-27-mobbin-mobile-design.md:83、2026-11-27-mobbin-mobile-design.md:85、2026-11-27-mobbin-mobile-design.md:86、2026-11-27-mobbin-mobile-design.md:112、2026-11-27-mobbin-mobile-design.md:116、2026-11-27-mobbin-mobile-design.md:120、2026-11-27-mobbin-mobile-design.md:126、2026-11-27-mobbin-mobile-design.md:149、2026-11-27-mobbin-mobile-design.md:153、2026-11-27-mobbin-mobile-design.md:158、2026-11-27-mobbin-mobile-design.md:164、2026-11-27-mobbin-mobile-design.md:165、2026-11-27-mobbin-mobile-design.md:173、2026-11-27-mobbin-mobile-design.md:177、2026-11-27-mobbin-mobile-design.md:182、2026-11-27-mobbin-mobile-design.md:198、2026-11-27-mobbin-mobile-design.md:210、2026-11-27-mobbin-mobile-design.md:211、2026-11-27-mobbin-mobile-design.md:227、2026-11-27-mobbin-mobile-design.md:228、2026-11-27-mobbin-mobile-design.md:233、2026-11-27-mobbin-mobile-design.md:249、2026-11-27-constraint-sink-video.md:31、2026-11-27-constraint-sink-video.md:39、2026-11-27-constraint-sink-video.md:44、2026-11-27-constraint-sink-video.md:46、2026-11-27-constraint-sink-video.md:62、2026-11-27-constraint-sink-video.md:82、2026-11-27-constraint-sink-video.md:83、2026-11-27-constraint-sink-video.md:120、2026-11-27-constraint-sink-video.md:134、2026-11-27-constraint-sink-video.md:197、2026-11-27-constraint-sink-video.md:209、2026-11-27-constraint-sink-video.md:274

## 要做的
- scripts/why.js — 選第一條時：讀 related:，接 judge-10 的反查
- tests/source.test.js — 選第二條時：明列 related: 為放行的鍵
- scripts/judge.js — 選第三條時：record 不再把 repository path 寫進 related:

## 驗收
- user: docs/90-agent/todo/test-30.md 「source 測試｜related 沒人讀」

## 不算完成
- touch: docs/90-agent/judgements/2026-11-27-mobbin-mobile-design.md
- touch: docs/90-agent/judgements/2026-11-27-constraint-sink-video.md
- skip: tests/source.test.js

驗收改過：2026-11-29 改成三段驗收
