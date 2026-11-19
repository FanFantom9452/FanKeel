---
label: station-ui
title: 手機問答框｜選項框僅20px
description: 現在：手機 gate sheet（m-ask-sheet）的 radio/checkbox input 為 20x20px，位於 `station-ui/src/components/Mobile.tsx:178` 的 label.sd-opt.m-opt 內，label 列很大但控制本身不夠大。 缺什麼：控制點擊區沒到 44px（探針門檻 TAP = 44）。 不補會怎樣：手機上點選答案容易點偏，a11y 探針持續報小點擊目標。
state: done
done:
  at: 2026-11-19
  sha: ae37ad22e
  disposition: done
  session: a69eaf73-e105-4d18-b35d-dae83c1b519c
---

來源：verify, task-20261118T155556, station-ui/src/components/Mobile.tsx:178（render 審查員回報；門檻在 lib/probes/a11y.js）
要做成：把 m-ask-sheet 選項 input 的點擊區放大到至少 44px（加大控制或讓整個 label 承接點擊並由探針認得）。
完成條件：render --a11y 的 m-ask-sheet 回報沒有小於 44px 的點擊目標。

## 完成紀錄

手機問答框的選項從 20px 改成 44px 點擊區；從 CSS 讀過，沒量像素。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-19-a69eaf73)

- commit ae37ad22e
