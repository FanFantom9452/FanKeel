---
label: record
title: 跨專案習慣｜記在單一專案
description: 現在：記憶依開啟的資料夾分開存。缺什麼：沒有把跨專案的習慣搬到使用者層的步驟。不補會怎樣：從工作區或專案資料夾開，讀到的記憶不同。
state: watch
group: home-repo
timing: if: 在別的專案或工作區開的對話又一次沒照某則通用習慣（例：沒用繁中回覆、網址沒獨立一行）
stamp: 2026-11-14
accept: a0a1a8ac62b90999b6b75528d29a61f4832ad60deddc83c589734ce6f94b6a93
---

來源：docs/90-agent/judgements/2026-11-13-home-repo-pattern.md 與 docs/90-agent/judgements/2026-11-13-home-repo-followup.md §五
判決的邊界（不動、不重判、不憑名稱猜的項，照判決不在本條重開）（`docs/90-agent/judgements/2026-11-13-home-repo-pattern.md`、`docs/90-agent/judgements/2026-11-13-home-repo-followup.md`）：2026-11-13-home-repo-pattern.md:11、2026-11-13-home-repo-pattern.md:15、2026-11-13-home-repo-pattern.md:67、2026-11-13-home-repo-pattern.md:98、2026-11-13-home-repo-pattern.md:100、2026-11-13-home-repo-pattern.md:101、2026-11-13-home-repo-pattern.md:109、2026-11-13-home-repo-pattern.md:111、2026-11-13-home-repo-pattern.md:112、2026-11-13-home-repo-pattern.md:179、2026-11-13-home-repo-pattern.md:221、2026-11-13-home-repo-followup.md:40、2026-11-13-home-repo-followup.md:41、2026-11-13-home-repo-followup.md:42、2026-11-13-home-repo-followup.md:43、2026-11-13-home-repo-followup.md:71、2026-11-13-home-repo-followup.md:109、2026-11-13-home-repo-followup.md:111、2026-11-13-home-repo-followup.md:141、2026-11-13-home-repo-followup.md:153、2026-11-13-home-repo-followup.md:154、2026-11-13-home-repo-followup.md:155、2026-11-13-home-repo-followup.md:187、2026-11-13-home-repo-followup.md:190、2026-11-13-home-repo-followup.md:205、2026-11-13-home-repo-followup.md:219、2026-11-13-home-repo-followup.md:221。

要做成：回答 1 說對話有時從工作區開、有時從專案資料夾開，記憶依開啟的資料夾分開存，兩種起點讀到的記憶不同。

## 為什麼還開著

建議 watch。重複檢查：只命中 init-2、init-3（done）；開之前要再 grep「記憶」。

## 要做的
- scripts/memory-check.js — 列出「內容沒提到這個專案」的記憶條目，標成可搬到使用者層 CLAUDE.md 的候選（user-level）。
- agents/fankeel-slimmer.md — 記憶步驟把上面的候選提議搬到使用者層 CLAUDE.md，使用者逐條同意後才搬，沒同意的不動。
- tests/memory-check.test.js — 加例：沒提到專案名的記憶被列為候選，提到專案名的不列。

## 驗收
- measure: count-matches user-level scripts/memory-check.js >= 1
- user: agents/fankeel-slimmer.md 「沒提到這個專案的記憶列出來給我逐條同意，同意的才搬到使用者層 CLAUDE.md」

## 不算完成
- skip: tests/memory-check.test.js
- touch: skills/fankeel-init/SKILL.md

驗收改過：2026-11-29 改成三段驗收
