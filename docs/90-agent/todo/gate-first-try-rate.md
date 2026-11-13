---
label: gate
title: stage gate 首次通過率
description: 0.218.0 上線後量 stage gate 一次過的比例
state: watch
link: hooks/gate.js
group: gate 首次通過率
timing: if: 0.218.0 上線後累積 30 個 stage gate
stamp: 2026-11-13
---

來源：2026-11-13 gate 一次寫對的設計（docs/90-agent/plans/2026-11-13-gate-first-try-design.md 的成功標準）。上線後要量的是 0.218.0 上線後的頭 30 個連續 stage gate：跑 node scripts/sessions.js --intercepts --since <0.218.0 上線日>，等 stage gates 那一行到 30 時讀 first try 的數字；指令加總整段日期，所以超過 30 時加 --until <第 30 個 stage gate 那天> 切在那天，那天仍超過 30 就以 first try 的百分比換算 30 個裡的數量。
完成條件：上線後連續 30 個 stage gate 至少 24 個一次過（first try ≥ 24/30），用上面的指令量；未達就開一條修正條目。
