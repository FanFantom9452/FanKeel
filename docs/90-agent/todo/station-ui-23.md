---
label: station-ui
title: 手機 gate 面板｜選項在首屏下
description: 現在：`station-ui/src/components/MobileSession.tsx:139` 的 GateSheet 把 gate 報告畫在選項上方，412×900 時選項在首屏下面，要捲過報告才能回答。缺什麼：答案列與送出鈕沒有釘在拇指區。不補會怎樣：手機上回答 gate 要先捲長報告，違背設計 §2 的承諾。
state: done
done:
  at: 2026-11-25
  sha: dbe4b61ca
  disposition: done
  session: 12404e2d-af65-4f62-8036-d871bcdae8e1
---

來源：verify render review, task-20261121T201432 (walk F1 stuck, 使用者接受先出貨後修), station-ui/src/components/MobileSession.tsx:139；設計 docs/99-archive/2026-11-23-mobile-station-design.md §2
要做成：GateSheet 把選項或答案列釘在底部拇指區，報告在上方自己捲動。
完成條件：412×900 下長報告時 gate 面板首屏就看得到選項（或釘住的答案列），並由 station-ui 測試守住。

## 完成紀錄

手機 gate 面板選項移進首屏. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-25-12404e2d)

- commit dbe4b61ca
- commit d2a8f95b8
- commit 112a0c776
- commit 436b961f0
- commit 0bedf78b1
- commit e30375ec8
- commit 2f7e28429
