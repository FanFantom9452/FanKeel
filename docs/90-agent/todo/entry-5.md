---
label: 設計檢查近似值
title: 設計檢查三個已知近似
description: 負字距、<p-card>、內容與字級分規則三處近似
state: ready
---

出處 .fankeel/build/task-20261104T042157/verify.md 的次要項。負字距規則漏掉 calc(-0.02em) 與 var() 寫法；選擇器 <p-card style> 會被當成 <p> 而誤判；站 CSS 字級下限在 content 與字級分在兩條規則時仍然豁免。完成的標準：三處各有一個會先紅的負例並修正，或在規則註解與設計指南中明載為已知限制，並且快速套件全綠。
