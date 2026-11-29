---
label: station-ui
title: k-ready 計畫｜第三項沒做
description: 現在：`docs/90-agent/plans/2026-11-19-station-redesign-k-ready.md:548` 的 Task 3 沒建，帳上 3 項只完成 2 項 缺什麼：group brain 審查檔名、users.md 的 nature 與 Screens、遠端 chip 被拒原因的 Desktop 實按都沒做，計畫也沒封存 不補會怎樣：group brain 審查檔名不一致，design 與渲染審查不套 app 規則，遠端 chip 被拒原因沒人看過
state: watch
group: Remote Control 等官方支援
timing: if: Claude 官方支援從外部開啟目前 session 的 Remote Control
stamp: 2026-11-26
accept: fe4152ec6fc8dc18cad063a926c9556ef7b2d7ab86d911bc109e4e46e5d92277
---

來源：land, task 「TODO 全表盤點 + station 版面重新設計」, `docs/90-agent/plans/2026-11-19-station-redesign-k-ready.md:548`

2026-11-26 2026-11-26 TODO 全表盤點：使用者說遠端 chip 現在點下去只有訊息，改成 Watch，等 Claude 官方能從外部開啟目前 session 的 RC 再做。

2026-11-29 查：agents/fankeel-brain.md:134 已寫 group brain 的審查檔名 `review-<plan stem>-<n>.txt`；docs/02-architecture/users.md:11 已有 `nature: tool, app`、:16 已是 V4 頂列與 /m 的那句、:89 已有 `## Screens`。剩遠端 chip 的 Desktop 實按、users.md 的 toast 那句（計畫 :641-647），與封存計畫。

## 要做的
- docs/02-architecture/users.md — 使用者在 Desktop 按過遠端 chip、toast 原文對得上 hooks/pane.ts:1045 之後，照計畫 :644-647 在 Pane 段的遠端 chip 句後補一句被拒時 toast 說什麼。
- docs/99-archive/2026-11-19-station-redesign-k-ready.md（新檔） — 執行 `node scripts/archive.js docs/90-agent/plans/2026-11-19-station-redesign-k-ready.md docs/90-agent/plans/2026-11-19-station-redesign-k-ready-notes.md` 封存計畫與 notes。

## 驗收
- measure: count-matches toast docs/02-architecture/users.md >= 1
- user: hooks/pane.ts 「遠端沒打開：session 在跑，等它停下或打 /remote-control」

## 不算完成
- touch: hooks/pane.ts
- touch: skills/fankeel-build/SKILL.md

驗收改過：2026-11-29 改成三段驗收
