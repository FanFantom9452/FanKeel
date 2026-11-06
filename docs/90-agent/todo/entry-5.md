---
label: 設計檢查近似值
title: 設計檢查已知近似
description: 負字距、<p-card>、跨規則覆蓋與 content 多 token 等近似
state: done
done:
  at: 2026-11-07
  sha: 1fcbafd81
  disposition: done
  session: 00d40354-f7b3-434a-bc0c-f9983af9ce01
---

出處 .fankeel/build/task-20261104T042157/verify.md 的次要項。負字距規則漏掉 calc(-0.02em) 與 var() 寫法；選擇器 <p-card style> 會被當成 <p> 而誤判；站 CSS 字級下限在 content 與字級分在兩條規則時仍然豁免。verify-2 另找到兩處：`ratio()` 的後者覆蓋只在同一條規則內，`h1{line-height:1.1}` 之後另一條 `h1{line-height:1.6}` 或 `@media` 覆蓋時仍會誤報；`pseudoText` 只看第一個 token，`"(" attr(x) ")"`、`"" counter(x)`、`var(--t)` 仍被豁免，`"101"` 圖示字型跳脫碼反被當成文字。完成的標準：每處各有一個會先紅的負例並修正，或在規則註解與設計指南中明載為已知限制，並且快速套件全綠。

## 完成紀錄

負字距認得 calc() 與 var(). 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-00d40354)

- commit 1fcbafd81
