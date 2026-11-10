---
label: station
title: 週報 305px 標題被蓋住
description: 305px 寬時 h1 只剩一個字，語言按鈕右側多一條邊線
state: ready
---

來源：2026-11-10 TODO 全表盤點 build 的 render 審查（.fankeel/build/task-20261110T075621/render-3.txt），使用者裁定記成 TODO、週報按鈕 task 以 quality: polish 結案。週報頁在 305px 寬時，標題「週報」只顯示「週」，其餘被工具列蓋住；語言按鈕右側有一條多餘的邊線。這是否早於本次修改沒有用基準版截圖確認，但本次 .appear 左右多出約 10px，可能讓它更糟。應成為：305px 下標題完整可讀、語言按鈕沒有多餘邊線。
完成條件：週報頁在 305px 與 412px 的真頁截圖裡標題完整顯示、render.js 的 layout 與 a11y 探針都通過，且 render 審查給 quality: ship。
