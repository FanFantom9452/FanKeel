---
label: station-ui
title: 閘門頁｜點擊區不足 44x44
description: 現在：station 閘門頁（fixture f-gate-survey，/f/<id>/gate）render reviewer 的 a11y 探針回報 div.wk-split 4x935（分割把手）與三個 13x13 input 點擊目標小於 44x44，元件在 `station-ui/src/components/GatePage.tsx`。缺什麼：這四個控件沒有擴張的點擊區，也沒有寫下的豁免。不補會怎樣：觸控使用者難以點中，render 審查每次都帶這四條 tap-target 發現。
state: done
done:
  at: 2026-11-27
  sha: 4656b3b3c
  disposition: done
  session: d6c0d3de-5efe-476e-b96c-26443c430ed2
---

來源：stage 為 render，task-20261126T085711（station-117 shots），docs/90-agent/reports/2026-11-26-patrol-shots.md:52，元件 station-ui/src/components/GatePage.tsx
要做成：div.wk-split 與三個 13x13 input 的可點區達 44x44（擴張 hit area，例如偽元素或 padding），或在文件寫下豁免理由。
完成條件：f-gate-survey 的 a11y 探針不再列出這四條 tap-target 發現（div.wk-split 4x935 與三個 13x13 input）。

## 完成紀錄

選項的 input 蓋滿整個選項，分割把手本身 44px，畫面仍是 4px 的線。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-26-d6c0d3de)

- commit 824384e2c
- commit 4656b3b3c
