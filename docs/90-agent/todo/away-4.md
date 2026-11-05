---
label: away
title: 硬停在人不在時改為排隊
description: leavingAt 有值時 push／delete／merge／launch 不再等人，改回 deny 並記進排隊清單，agent 繼續做不相干的事
state: ready
link: lib/guard.js
stamp: 2026-11-06
---

來源：docs/90-agent/judgements/2026-11-05-slim-quality-away-stops-review.md。lib/guard.js 的 preanswerStop 在人不在時仍發 ask 等人；hooks/mod.ts:24-27 的註解寫「沒人 → 引擎拒絕」，但 lib/guard.js:427 的 reason 與 11-04 夜間量測顯示實際是等，共等了 40 分鐘。

要做：lib/guard.js preanswerStop 與 hooks/guard.js 在 leavingAt 有值時回 deny，reason 為「已排隊：略過這一步、繼續做不相干的工作、列進交接」；lib/registry.js setStopped 的 stopped 改成清單；下一道 gate 與回報摘要列出每一條排隊指令；hooks/mod.ts:24-27 的註解改成與實際一致。

涉及檔案：lib/guard.js、hooks/guard.js、lib/registry.js、hooks/mod.ts。

完成條件：leavingAt 有值時 push、delete、merge、launch 都回 deny 且 reason 含排隊說明；stopped 為清單；下一道 gate 與回報摘要列出所有排隊指令；有測試；mod.ts 註解已更正。
