---
label: away
title: 硬停在人不在時改為排隊
description: leavingAt 有值時 push／delete／merge／launch 不再等人，改回 deny 並記進排隊清單，agent 繼續做不相干的事
state: done
link: lib/guard.js
stamp: 2026-11-06
done:
  at: 2026-11-06
  sha: 655d44b7f
  disposition: done
  session: f5b464d1-4188-432e-9392-cac31bd6b991
---

來源：docs/90-agent/judgements/2026-11-05-slim-quality-away-stops-review.md。lib/guard.js 的 preanswerStop 在人不在時仍發 ask 等人；hooks/mod.ts:24-27 的註解寫「沒人 → 引擎拒絕」，但 lib/guard.js:427 的 reason 與 11-04 夜間量測顯示實際是等，共等了 40 分鐘。

要做：lib/guard.js preanswerStop 與 hooks/guard.js 在 leavingAt 有值時回 deny，reason 為「已排隊：略過這一步、繼續做不相干的工作、列進交接」；lib/registry.js setStopped 的 stopped 改成清單；下一道 gate 與回報摘要列出每一條排隊指令；hooks/mod.ts:24-27 的註解改成與實際一致。

涉及檔案：lib/guard.js、hooks/guard.js、lib/registry.js、hooks/mod.ts。

完成條件：leavingAt 有值時 push、delete、merge、launch 都回 deny 且 reason 含排隊說明；stopped 為清單；下一道 gate 與回報摘要列出所有排隊指令；有測試；mod.ts 註解已更正。

## 完成紀錄

人不在時 push、刪除、merge、啟動程式改回拒絕並排進 stopped 清單，回來時產生每行註解掉的 queued.sh，手機、監控站與面板顯示最新一條與 +N。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-f5b464d1)

- commit edcfbd15f
- commit 01495b833
- commit 7ca57e402
- commit e25932d4b
- commit 16fca0cdb
- commit f27ff7ef3
- commit b1c4a4597
- commit b17838b54
- commit f0d08e310
- commit b6f7ddaa8
- commit c206a6abb
- commit 4d903183d
- commit 7b2ba7a8a
- commit c2983cf63
- commit dd0c4c593
- commit 864c64248
- commit a92420254
- commit 748605ea9
- commit 3cfafac29
- commit 2bf860440
- commit 17cbf97ea
- commit 40100cbb3
- commit f76c456a6
- commit 2b8b1ce27
- commit 655d44b7f
