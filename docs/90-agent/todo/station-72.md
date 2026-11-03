---
label: station
title: station 英文文案三處瑕疵
description: 粗體領句後缺空格、1 compactions 單複數、turn-cost 浮框右側截斷
state: ready
---

verify 在實頁截圖看到（.fankeel/build/task-20261103T175812/vshots/sess-hover.png）：
- assets/station/days-page.js:491-492 與 assets/station/session-page.js:343-344：粗體領句與後句之間沒有空格，顯示「($3461).Cache read」「lands.Median」。
- assets/station/session-page.js:61：單數也印「1 compactions」。
- turn-cost hover 浮框在右側被截斷（「median of 15 $0.07…」），只有截圖證據。
