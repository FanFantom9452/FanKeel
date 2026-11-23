---
label: render
title: a11y 探針｜modal 後也算
description: 現在：`lib/probes/a11y.js:72` 把 Radix modal 開著時 aria-hidden 的背景元素和 disabled 按鈕也算成可聚焦目標，另一處在第 99 行，m-ask、m-scope、m-drawer 永遠有 focus-visible 與 1–2px 間距誤報。缺什麼：探針略過 aria-hidden / inert 子樹與 disabled 控制項。不補會怎樣：每次 render 審查都要人工判斷誤報，真問題可能被當誤報放過。
state: ready
---

來源：mobile-station-redesign stage, task-20261121T201432, lib/probes/a11y.js:72
要做成：a11y 探針略過 aria-hidden / inert 子樹內的元素，以及 :disabled 控制項（含第 99 行同類計數）
完成條件：m-ask、m-scope、m-drawer 三格的 a11y 只剩 modal 內部的 finding，且有一個 probe 測試涵蓋 aria-hidden 與 disabled
