---
label: render
title: render｜其餘三種使用者狀態
description: 現在：render.js 能拍高對比狀態。缺什麼：其餘三種使用者狀態還不能拍。不補會怎樣：那三種狀態下的畫面問題，截圖審查看不到。
state: decision
---

來源：render-15（67f71fb5b、05e6a9ea1）四種使用者狀態只做了 contrast 一種，見 docs/90-agent/todo/render-15.md。位置：scripts/render.js、.fankeel/render.json。
要做成：其餘三種狀態各有 render.json 的鍵和 CLI 旗標，跟 contrast 同一套寫法。
完成條件：每種狀態各有一條測試拍出那種狀態的截圖並檢查它生效。
