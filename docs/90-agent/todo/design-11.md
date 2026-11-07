---
label: design
title: 手機間距刪非 4 倍數值
description: `assets/station/mobile.css` 的間距有 5、7、9、3、11px 等不是 4 的倍數的值，ui-guide 規則 8 未修正
state: done
link: assets/station/mobile.css
done:
  at: 2026-11-08
  sha: 7512a2b53
  disposition: done
  session: bae6cf91-edfe-4e07-926c-1fffcee10540
---

來源：ui-guide 審查結果規則 8（原轉 design-9）。範圍只刪非 4 倍數的間距值，改成最近的 4 倍數；整份改成 8 倍數不在此任務，另議。
要做：列出 mobile.css 的 margin／padding／gap 中不是 4 的倍數的值（5、7、9、3、11px 等），逐一改為最近的 4 的倍數，並在手機寬度看過沒有跑版。
完成條件：mobile.css 的 margin／padding／gap 沒有不是 4 倍數的 px 值，手機頁看起來沒有跑版。

## 完成紀錄

手機頁的 margin、padding、gap 都改成 4 的倍數；經 tailnet 逐頁渲染沒有溢出，計畫分頁被事件分隔線規則擠歪的問題一併修好。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-07-bae6cf91)

- commit f53cd50bf
- commit 7512a2b53
