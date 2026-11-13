---
label: stage-agents
title: 安全 lens｜沒交代看了什麼
description: 現在：安全 lens 收尾只回 none，可能是沒洞，也可能是沒看。 缺什麼：收尾沒有要求交代每類追了幾個 sink、範圍內有哪些檔沒讀。 不補會怎樣：開了 security.local 本地初篩後 lens 不再讀整段，漏看會被當成沒問題。
state: done
done:
  at: 2026-11-14
  sha: 92353bf1c
  disposition: done
  session: bcd92c3e-febb-44b6-9ab7-10719ceb032c
---

來源：docs/90-agent/judgements/2026-11-13-video-five-repos.md 值得拿的五件第 1 件；借自 codex-security examples/legacy-completed-scan/coverage.json:12-21。要變成：agents/fankeel-reviewer.md:146 的收尾改成兩行：looked:（每類 lens 追了幾個 sink）與 not looked:（範圍內沒讀的檔與原因，或 none）；單字 none 不再算答案。security.local 設定時（skills/fankeel-verify/SKILL.md:281-282）更要看這兩行。
完成條件：安全 lens 結尾一定有 looked:／not looked: 兩行，單字 none 不算答案，有測試或 agent 檔檢查釘住。

## 完成紀錄

安全 lens 結尾一定有 looked: 與 not looked:，單字 none 不算答案，測試釘住 agent 檔。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-13-bcd92c3e)

- commit 92353bf1c
- commit 9a08a01d0
