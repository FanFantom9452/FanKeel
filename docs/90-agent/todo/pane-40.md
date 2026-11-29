---
label: pane
title: Pane 尺規｜待桌面版量格高
description: 現在：probe 尺規已做完，但沒人在桌面版量過。缺什麼：照截圖算格高、縮放比與格 y。不補會怎樣：hover 漂移的修法無從選。
state: ready
accept: 040f34a08170ebf5e5578bcf40639e0dd627abf1405a4cca2e1396094da84ed9
---

source: task-20261129T022603 build

## 要做的
- hooks/pane.ts：量完後依截圖選漂移修法；先在桌面版設 FANKEEL_PANE_PROBE（setx 後重開），截圖預設寬、拖窄、拖寬、縮放 90 與 125 百分比、列表最底 hover，算格高 = 條紋 px ÷ 格數、縮放比 = 畫出寬 ÷ 328，並比對 probe 印的格 y。

## 驗收
- user: hooks/pane.ts 的 probe 尺規在桌面版截完六張圖後，說「量好了」

## 不算完成
- limit: 只量一個寬度
- skip: 讀不到 toolUses 時任務分頁的「讀不到」句另記一筆
