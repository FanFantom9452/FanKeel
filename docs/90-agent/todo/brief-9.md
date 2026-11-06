---
label: brief
title: plan brief 的 task 過長
description: plan brain brief 在 task 約 1100 字元起超過 BRIEF_MAX
state: done
done:
  at: 2026-11-07
  sha: 69d587611
  disposition: done
  session: 00d40354-f7b3-434a-bc0c-f9983af9ce01
---

fit() 丟光 18 條 facts、touched 剩一條後，task 行本身（1548 字元時）仍讓 plan brain brief 達 9965，超過 BRIEF_MAX 9500，Claude Code 會存成檔，兩個 brain 不開。build brain 在 1500 字元仍可。做法：fit() 末尾加一步截短 task 行並指向 task 檔，或限制 plan brief 的 task 長度；完成條件：tests/brief.test.js 的 plan 半邊改回 1500 字元仍通過。

## 完成紀錄

plan brief 的 task 行在最後一步截短. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-00d40354)

- commit 69d587611
