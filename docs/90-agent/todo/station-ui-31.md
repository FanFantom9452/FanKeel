---
label: station-ui
title: v3 舊首頁閘門頁｜到不了
description: 現在：PM shell 建好後，`station-ui/src/v3/home/Home.tsx`、`home/Rail.tsx`（含測試）、`station-ui/src/v3/task/GatePage.tsx` 與 gate.css 到不了，因為 `station-ui/src/v3/route.ts:50` 的 pmOf 把首頁和閘門頁送去 PmShell，pm-tasks 永遠註冊；約 706 行仍進 v3 bundle。缺什麼：沒有刪掉這些頁面。不補會怎樣：死碼繼續佔 bundle，日後改動會誤改到用不到的頁面。
state: ready
accept: 5a38a898680a372130b69967547fd102fb2e9ed4451398c08389f2f526f2edd2
---

來源：build 階段，task-20261127T225042 整支分支 review，`station-ui/src/v3/route.ts:50-57`

此建置刻意保留這些頁面（G bundle 計畫讓它們仍出貨）；只有 `#/task/<id>?tab=` 和 `#/list` 仍用舊頁，bits.tsx 保留（TaskList 在用）。station-ui-32 要先把 GatePage 的 html renderer 抽出，才能刪 GatePage。

## 要做的
- station-ui/src/v3/home/Home.tsx — 刪除；station-ui/src/v3/home/index.ts 同步拿掉它的 import。
- station-ui/src/v3/home/Home.test.tsx — 刪除（測的是已刪的 Home）。
- station-ui/src/v3/home/Rail.tsx — 刪除。
- station-ui/src/v3/home/Rail.test.tsx — 刪除。
- station-ui/src/v3/task/GatePage.tsx — 刪除；station-ui/src/v3/task/index.ts 拿掉 import，GateAnswer.test.tsx 拿掉 GatePage 那一組測試。
- station-ui/src/v3/task/gate.css — 刪掉只有 GatePage 用的規則；GateAnswer.tsx 第 8 行仍 import 它，GateAnswer 用到的規則留下。
- station-ui/src/v3/render-fixes2.test.tsx — 拿掉對 `HomeBody` 的測試。
- station-ui/src/components/GatePage.test.tsx — 拿掉 `V3GatePage` 的 import 與用它的測試，以及讀 `v3/task/gate.css` 中 gp3- 規則的斷言（GateAnswer 用的 ga- 規則仍留在 gate.css）。
- tests/v3-dead-pages.test.js（新檔） — 斷言 Home.tsx、Home.test.tsx、Rail.tsx、Rail.test.tsx、GatePage.tsx 都不在磁碟上，bits.tsx 與 TaskList.tsx 仍在。

## 驗收
- run: node --test tests/v3-dead-pages.test.js

## 不算完成
- skip: station-ui/src/v3/home/TaskList.test.tsx
- skip: tests/station-v3-budget.test.js
- touch: station-ui/src/v3/route.ts

驗收改過：2026-11-29 main 合進來的舊寫法，改成三段
