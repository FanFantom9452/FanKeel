---
label: guard
title: guard｜skill 載入指令沒擋
description: 現在：guard 只接 PreToolUse 的 Bash 與 PowerShell（`.claude-plugin/plugin.json` 的 PreToolUse 項）。缺什麼：2.1.332 的 `PreSkillShellCommand` 事件讓 hook 在 skill 或指令載入時擋它內嵌的 shell 指令。不補會怎樣：別人的 plugin 的 skill 載入時跑的指令不經 guard，例如全樹 find。
state: watch
group: Desktop 升上 2.1.332 之後
timing: if: 本機 Desktop 的 session 跑到 2.1.332 以上
stamp: 2026-11-26
accept: 23067e7ff0efde9d6419927fb3f8ed0890b18a34879822a2d95588bec97e7f73
---

來源：2026-11-26 判決（CC 2.1.317–332）（docs/90-agent/judgements/2026-11-26-cc-2-1-317-332.md ）。changelog 2.1.332 原句："Added a `PreSkillShellCommand` hook event that can refuse a skill or command's inline shell commands as it loads; on 2.1.331 and older, a settings file naming it opens a dialog at start"。fankeel 自家的 skills、agents 沒有內嵌 shell，所以只對別人的 skill 有用；另見 docs/90-agent/judgements/2026-11-25-mcp2-flashwright.md:181 留的未查項。
要做成：在 plugin.json 登記 PreSkillShellCommand → hooks/guard.js，讓同一套規則也套用在 skill 載入時的指令。
為什麼現在不做：2.1.331 以前的版本一看到這個事件名會在啟動時跳對話框，Desktop 還在 2.1.330。和「plugin.json 沒宣告最低版本」那條一起做。
判決的邊界（不動、不重判、不憑名稱猜的項，照判決不在本條重開）（docs/90-agent/judgements/2026-11-26-cc-2-1-317-332.md ）：2026-11-26-cc-2-1-317-332.md:33、2026-11-26-cc-2-1-317-332.md:37、2026-11-26-cc-2-1-317-332.md:39、2026-11-26-cc-2-1-317-332.md:40、2026-11-26-cc-2-1-317-332.md:42、2026-11-26-cc-2-1-317-332.md:57、2026-11-26-cc-2-1-317-332.md:58、2026-11-26-cc-2-1-317-332.md:67、2026-11-26-cc-2-1-317-332.md:70、2026-11-26-cc-2-1-317-332.md:73、2026-11-26-cc-2-1-317-332.md:82、2026-11-26-cc-2-1-317-332.md:83、2026-11-26-cc-2-1-317-332.md:84、2026-11-26-cc-2-1-317-332.md:92、2026-11-26-cc-2-1-317-332.md:105、2026-11-26-cc-2-1-317-332.md:106、2026-11-26-cc-2-1-317-332.md:115、2026-11-26-cc-2-1-317-332.md:121、2026-11-26-cc-2-1-317-332.md:148 。另 docs/90-agent/judgements/2026-11-25-mcp2-flashwright.md:101 。

2026-11-26 補（冷讀 1）：位置是 .claude-plugin/plugin.json 第 159 行（Bash|PowerShell 接到 guard.js）與 hooks/guard.js 第 36 行。「自家 skills、agents 沒有 inline shell」是判決 reader grep 為零的結果，不是逐檔讀過。11-26 本機 12 個 session 有 11 個跑 2.1.330。判決否決開大任務，這條只當 TODO，和 plugin-2 一起做。（判決路徑：docs/90-agent/judgements/2026-11-26-cc-2-1-317-332.md ）

## 要做的
- .claude-plugin/plugin.json — PreToolUse 的 Bash|PowerShell 那項旁邊登記 PreSkillShellCommand → hooks/guard.js，和 plugin-2 的最低版本宣告一起上
- hooks/guard.js — PreSkillShellCommand 的輸入走和 PreToolUse Bash 同一套規則：被禁的指令（例如全樹 find）拒絕，一般指令放行
- tests/guard-skill-shell.test.js（新檔） — 餵一筆 PreSkillShellCommand 的輸入，被禁的指令被拒、一般指令放行

## 驗收
- measure: count-matches PreSkillShellCommand .claude-plugin/plugin.json >= 1
- measure: count-matches PreSkillShellCommand hooks/guard.js >= 1
- user: docs/90-agent/todo/guard-23.md 「在 2.1.332 以上實測過一次：別人 skill 載入時的被禁指令被 guard 擋下、一般指令照跑」

## 不算完成
- skip: tests/guard-false-positives.test.js
- skip: tests/guard-recursive.test.js

驗收改過：2026-11-29 改成三段驗收
