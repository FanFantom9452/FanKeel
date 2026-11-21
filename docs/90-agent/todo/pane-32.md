---
label: pane
title: Pane 任務膠囊｜多組沒數字
description: 現在：`hooks/pane-svg.ts:863` 的 tabCounts 只讀 input.plan，多組 build 沒 claim plan 時「任務」膠囊不顯示數字。 缺什麼：input.groups 有兩組以上時改用 input.total 的 done/total。 不補會怎樣：Desktop 多組 build 的任務膠囊永遠空白，與分頁內的每組列和總計列對不上。
state: done
done:
  at: 2026-11-21
  sha: 9d878da26
  disposition: done
---

來源：plan, task-20261120T223132（TODO patrol 組 A），hooks/pane-svg.ts:863
要做成：tabCounts 在 input.groups 有兩組以上時，tasks 取 total.done/total.total，其餘維持讀 input.plan。
完成條件：tests/pane-svg.test.js 新增多組無 plan 的 tabCounts 測試，修前紅、修後綠，且既有 tabCounts 測試仍綠。

## 完成紀錄

tabCounts 在 input.groups 兩組以上且有 total 時讀 input.total；測試在 tests/pane-svg-groups.test.js（修前紅、修後綠），tests/pane-svg.test.js 既有 tabCounts 測試仍綠

- commit 9d878da26
