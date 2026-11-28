---
label: agent
title: Code Mode｜推出後再測
description: 現在：Code Mode（CLAUDE_CODE_EXPERIMENTAL_CODE_MODE=1）讓模型在 REPL 裡用一段腳本連續呼叫工具；但它只能在互動式終端機開，-p、Desktop 和 Remote Control 都開不了，而 fankeel 的派工與主 session 多半在這些地方。 缺什麼：11-26 量了四次（reader、440 個 session、planner brief、各站腳本串），能省的都在雜訊內或約 2%，又只能在終端機裡用。 不補會怎樣：現在硬接只會多一條沒人走得到的分支；所以先放觀察，等它推出到 -p 或 Desktop，再照四份報告的做法重量一次。
state: blocked
link: agents/fankeel-reader.md
group: Code Mode 的開放條件
timing: upstream: Code Mode 能在 claude -p 或 Desktop 開啟，或脫離實驗功能
stamp: 2026-11-26
accept: 6f6755fb0473141e566921c02e1e4fcbc9158f7c811a21f2aec4328142078d0a
---

來源：2026-11-26 使用者說「CODE MODE 記錄到 WATCH TODO 之後他推出後再測試」。四份量測：docs/90-agent/reports/2026-11-26-code-mode-reader-bench.md、2026-11-26-code-mode-session-scan.md、2026-11-26-planner-brief-map.md、2026-11-26-planner-length-and-stage-scripts.md。已知：hook 在 REPL 內逐次觸發，REPL 裡的 agent 維持唯讀；內層呼叫在 transcript 裡是 <synthetic>。要做：推出後先重跑 reader bench（evidence/2026-11-26-code-mode-bench/ 的 prompts 與 usage.js），再用 -p 跑 planner 與 brain 各一組。

## 要做的
- docs/90-agent/reports/code-mode-rerun.md（新檔） — Code Mode 推出到 -p 或 Desktop 後，重跑 reader bench，再用 -p 跑 planner 與 brain 各一組，寫成一份新報告，說明採用到哪一站，或續放 Watch。
- agents/fankeel-reader.md — 報告說要採用時，才在這裡接上 Code Mode；REPL 裡的 agent 維持唯讀。

## 驗收
- user: docs/90-agent/todo/agent-4.md 「Code Mode｜推出後再測」

## 不算完成
- touch: hooks/guard.js

驗收改過：2026-11-29 改成三段驗收
