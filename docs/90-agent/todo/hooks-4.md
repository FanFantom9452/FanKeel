---
label: hooks
title: 文件｜其餘釘版本句子沒重量
description: 現在：stop.js 那句在 2.1.332 重量過。缺什麼：agent-end.js、title.js、pane-agents.ts、registry.md 與 subagents.md 其餘幾處還沒量。不補會怎樣：量測日期越來越舊，分不出行為變了還是沒驗過。
state: decision
accept: a9e4dbd4f977f10f6f31dabf5cd259b719fcf6c4775ab64cee9806f0e3ad8a07
---

來源：hooks-3（c18343a5e）只量了 hooks/stop.js:71、:104 與 subagents.md 的對應句。位置：hooks/agent-end.js:45、hooks/title.js:6、hooks/pane-agents.ts:7、docs/90-agent/reference/registry.md:942、subagents.md:379、:691、:710、:719、:729、:1009。
要談的：逐句在目前的 CLI 版本重量，版本與日期寫回句子旁；被推翻的改寫成新行為。要不要現在花一輪 CLI 量測，由使用者決定。

## 要做的
- hooks/agent-end.js — :45 那句在目前 CLI 版本重量，寫上量測版本與日期，被推翻的改寫成新行為
- hooks/title.js — :6 那句同上
- hooks/pane-agents.ts — :7 那句同上
- docs/90-agent/reference/registry.md — :942 那句同上
- docs/90-agent/reference/subagents.md — :379、:691、:710、:719、:729、:1009 各句同上

## 驗收
- user: docs/90-agent/todo/hooks-4.md 「文件｜其餘釘版本句子沒重量」

## 不算完成
- touch: hooks/stop.js

驗收改過：2026-11-29 改成三段驗收
