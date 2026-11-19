---
label: station-ui
title: 手機 /m 分頁｜間距只有 4px
description: 現在：手機 /m 的分頁切換 `.m-seg` 的 gap 只有 4px，底部 `.m-tab` 的 gap 也是 4px，分頁之間貼得很近。缺什麼：沒有照設計規則給分頁足夠的間距。不補會怎樣：手機上分頁容易點錯，看起來擠。
state: done
done:
  at: 2026-11-19
  sha: ae37ad22e
  disposition: done
  session: a69eaf73-e105-4d18-b35d-dae83c1b519c
---

來源：audit 階段, task-20261118T051205 (TODO 全表盤點 / station 重做), `station-ui/src/components/Mobile.css:110`（`.m-seg` gap: 4px；另 `:16` `.m-tab` gap: 4px）
要做成：把分頁間距放大到設計規則的間距階（例如 8px），確認點擊區仍不小於 44px。
完成條件：`Mobile.test.tsx` 或樣式檢查證明 `.m-seg` 的 gap 不再是 4px，手機寬度渲染檢視分頁不擠。

## 完成紀錄

手機頁分頁間距從 4px 改成 8px，分頁高度 44px；從 CSS 讀過，沒量像素。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-19-a69eaf73)

- commit ae37ad22e
