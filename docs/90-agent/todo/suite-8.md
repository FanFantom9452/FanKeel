---
label: suite
title: suite｜文件狀態測試分層
description: 現在：`tests/sources-doc.test.js:13` 這類測試讀活的 docs 樹，跟著每次改動的快跑一起跑。 缺什麼：`.fankeel/suite.json` 沒有獨立的一層給它們。 不補會怎樣：任何 session 沒歸檔的報告就讓別人的快跑變紅，白白重跑與重審。
state: ready
link: .fankeel/suite.json
---

來源：[suite-speed](../judgements/2026-11-17-suite-speed.md)（路線第 2 步）、[suite-speed-runtime](../judgements/2026-11-17-suite-speed-runtime.md)。證據：sources.md 在 203 次跑中紅過，frontmatter path 143 次，TODO 索引 117 次，都不是該次改動造成的。
要做成：讀活的 docs 樹的測試（如 tests/sources-doc.test.js:13）移到 .fankeel/suite.json 的獨立一層，由 docs-check 與 land 跑，每次改動的快跑不跑。
完成條件：只動一個程式檔、docs 樹有一份沒歸檔報告時，快跑為綠，docs-check 與 land 的跑仍為紅；把該層併回快跑就會失敗。
