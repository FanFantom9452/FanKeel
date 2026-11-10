---
label: station
title: 手機版 plain 缺段不顯示
description: lib/mobile.js plainOf 缺任一段就整段不顯示，桌面版卻顯示已有的段
state: ready
---

來源：2026-11-10 TODO 全表盤點的 build 收尾，整枝審查與各組報告留下的遺留項。 lib/mobile.js 第 285 至 291 行 plainOf 在 done、result、decide、risk 不是四段都有字串時回傳空陣列，桌面 gatePlain 則顯示現有的段，兩邊對同一份 gate 的行為不一致，手機使用者會少看到資訊。完成條件：兩邊對只有部分段的 gate 顯示相同內容，並有手機版測試在改回舊行為時轉紅。
