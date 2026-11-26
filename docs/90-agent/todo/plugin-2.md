---
label: plugin
title: plugin｜沒宣告最低版本
description: 現在：`.claude-plugin/plugin.json` 只有 version，沒有 engines。缺什麼：2.1.323 起可寫 `engines["claude-code"]`，版本範圍外的 Claude Code 不裝、不更新、不載入 fankeel。不補會怎樣：太舊的 Claude Code 照樣載入 fankeel，碰到它沒有的 hook 事件或 mod 介面才壞，壞在半路而不是安裝時。
state: watch
group: Desktop 升上 2.1.332 之後
timing: if: 本機 Desktop 的 session 跑到 2.1.332 以上
stamp: 2026-11-26
---

來源：2026-11-26 判決（CC 2.1.317–332）。changelog 2.1.323 原句："Added `engines["claude-code"]` to `plugin.json`: plugins outside their stated Claude Code version range are not installed, updated or loaded, and install and update pick the newest version that fits"。
要做成：在 .claude-plugin/plugin.json 加 engines，下限取 fankeel 實際用到的最新功能所需版本（先列出 hooks、mod 介面各自要哪一版）。
完成條件：plugin.json 有 engines；tests 有一條檢查它存在且下限不高於本機 Desktop 的版本；development.md 寫明下限怎麼定。
為什麼現在不做：11-26 本機 12 個 session 有 11 個是 Desktop 跑 2.1.330，下限定高了自己先被擋。
判決的邊界（不動、不重判、不憑名稱猜的項，照判決不在本條重開）：2026-11-26-cc-2-1-317-332.md:33、2026-11-26-cc-2-1-317-332.md:37、2026-11-26-cc-2-1-317-332.md:39、2026-11-26-cc-2-1-317-332.md:40、2026-11-26-cc-2-1-317-332.md:42、2026-11-26-cc-2-1-317-332.md:57、2026-11-26-cc-2-1-317-332.md:58、2026-11-26-cc-2-1-317-332.md:67、2026-11-26-cc-2-1-317-332.md:70、2026-11-26-cc-2-1-317-332.md:73、2026-11-26-cc-2-1-317-332.md:82、2026-11-26-cc-2-1-317-332.md:83、2026-11-26-cc-2-1-317-332.md:84、2026-11-26-cc-2-1-317-332.md:92、2026-11-26-cc-2-1-317-332.md:105、2026-11-26-cc-2-1-317-332.md:106、2026-11-26-cc-2-1-317-332.md:115、2026-11-26-cc-2-1-317-332.md:121、2026-11-26-cc-2-1-317-332.md:148。

2026-11-26 補（冷讀 1）：位置 .claude-plugin/plugin.json 第 3 行只有 version；changelog 行號 :1410（已抽查）。和 guard-23（skill 載入時的指令過 guard）一起做，條件相同。
