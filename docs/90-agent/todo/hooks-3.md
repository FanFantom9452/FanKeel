---
label: hooks
title: 文件｜釘版本的句子要重量
description: 現在：hooks、reference 文件裡有 30 多處句子釘在某個 Claude Code 版本量到的行為（例：`hooks/stop.js:71` 釘 2.1.319、`hooks/pane-agents.ts:7` 釘 2.1.322、subagents.md:752-754 寫 SubagentStop 是否觸發未量）。缺什麼：在 2.1.332 重量一次。不補會怎樣：句子沒有被推翻，但量測日期越來越舊，之後無法分辨是行為變了還是從沒驗過。
state: done
done:
  at: 2026-11-27
  sha: c18343a5e
  disposition: done
  session: d6c0d3de-5efe-476e-b96c-26443c430ed2
---

來源：2026-11-26 判決（CC 2.1.317–332）。2.1.317–332 沒有一條推翻這些句子，但有相關改動：2.1.331 "Fixed Stop hooks that read the transcript missing the last reply in Claude Desktop; SubagentStop hooks now wait for it too"（changelog :176）；2.1.326 "Changed a hook's `"decision": "block"` to hold in more cases, so a hook that always prints one may start blocking calls"（:1192）。位置：docs/90-agent/reference/subagents.md:657、:735-738、:752-754；hooks/stop.js:71、:104；hooks/agent-end.js:45；hooks/title.js:6；hooks/pane-agents.ts:7；docs/90-agent/reference/registry.md:942。
要做成：逐句在 2.1.332 重量，量到的版本與日期寫回句子旁。
完成條件：判決列的每一處都標上 2.1.332 的量測結果，被推翻的改寫成新行為。
判決的邊界（不動、不重判、不憑名稱猜的項，照判決不在本條重開）：2026-11-26-cc-2-1-317-332.md:33、2026-11-26-cc-2-1-317-332.md:37、2026-11-26-cc-2-1-317-332.md:39、2026-11-26-cc-2-1-317-332.md:40、2026-11-26-cc-2-1-317-332.md:42、2026-11-26-cc-2-1-317-332.md:57、2026-11-26-cc-2-1-317-332.md:58、2026-11-26-cc-2-1-317-332.md:67、2026-11-26-cc-2-1-317-332.md:70、2026-11-26-cc-2-1-317-332.md:73、2026-11-26-cc-2-1-317-332.md:82、2026-11-26-cc-2-1-317-332.md:83、2026-11-26-cc-2-1-317-332.md:84、2026-11-26-cc-2-1-317-332.md:92、2026-11-26-cc-2-1-317-332.md:105、2026-11-26-cc-2-1-317-332.md:106、2026-11-26-cc-2-1-317-332.md:115、2026-11-26-cc-2-1-317-332.md:121、2026-11-26-cc-2-1-317-332.md:148。

2026-11-26 補（冷讀 1）：判決 reader 另回報的相關條目（沒抽查）：2.1.331 :174、2.1.327 :778、2.1.326 :1003、:1144、2.1.332 :51。另有釘版本的位置 subagents.md:379、:691、:710、:719、:729、:1009。批次做比逐條做省，所以合成一條；狀態 ready 表示隨時可做，判決沒排進這次。

2026-11-26 補（冷讀 2）：上面引的 2.1.331 :176 與 2.1.326 :1192 兩句，判決已回 changelog 原檔抽查過。

## 完成紀錄

stop.js 的句子在 CLI 2.1.332 重量，subagents.md 跟著改，其餘地方另開一條。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-26-d6c0d3de)

- commit c18343a5e
