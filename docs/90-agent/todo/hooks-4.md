---
label: hooks
title: 文件｜其餘釘版本句子沒重量
description: 現在：stop.js 那句在 2.1.332 重量過。缺什麼：agent-end.js、title.js、pane-agents.ts、registry.md 與 subagents.md 其餘幾處還沒量。不補會怎樣：量測日期越來越舊，分不出行為變了還是沒驗過。
state: decision
---

來源：hooks-3（c18343a5e）只量了 hooks/stop.js:71、:104 與 subagents.md 的對應句。位置：hooks/agent-end.js:45、hooks/title.js:6、hooks/pane-agents.ts:7、docs/90-agent/reference/registry.md:942、subagents.md:379、:691、:710、:719、:729、:1009。
要做成：逐句在目前的 CLI 版本重量，版本與日期寫回句子旁。
完成條件：上列每一處都標上量測版本，被推翻的改寫成新行為。
