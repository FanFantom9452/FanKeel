---
label: render
title: render｜其餘三種使用者狀態
description: 現在：render.js 能拍高對比狀態。缺什麼：其餘三種使用者狀態還不能拍。不補會怎樣：那三種狀態下的畫面問題，截圖審查看不到。
state: decision
accept: b4a5173c11aaed2db78ead433691f93f6aeb9f4bbbc14ecafc7e9740742efc51
---

來源：render-15（67f71fb5b、05e6a9ea1）四種使用者狀態只做了 contrast 一種，見 docs/90-agent/todo/render-15.md。位置：scripts/render.js、.fankeel/render.json。
要談的：其餘三種狀態各有 render.json 的鍵和 CLI 旗標，跟 contrast 同一套寫法；每種狀態各有一條測試拍出那種狀態的截圖並檢查它生效。要不要現在做、先做哪一種，由使用者決定。

## 要做的
- scripts/render.js — 其餘三種使用者狀態各加一個 CLI 旗標與 render.json 鍵的讀法，跟 contrast（contrastOf）同一套寫法
- .fankeel/render.json — 頁面可宣告那三種狀態的鍵
- tests/render-contrast.test.js — 每種狀態各一條測試，拍出那種狀態的截圖並檢查它生效

## 驗收
- user: docs/90-agent/todo/render-16.md 「render｜其餘三種使用者狀態」

## 不算完成
- skip: tests/render-contrast.test.js

驗收改過：2026-11-29 改成三段驗收
