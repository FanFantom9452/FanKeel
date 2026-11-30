---
label: station-ui
title: station bundle｜沒有新舊檢查
description: 現在：station 打包檔只有大小檢查，原始碼改了沒重新打包也全綠。缺什麼：打包檔比原始碼舊時會紅的測試。不補會怎樣：修正沒進打包檔，verify 才發現，任務被多退一輪。
state: ready
accept: c4cc27006bc99ccadc68bf2487fa2cb167918aa12803c34b63ed3b8e122017c7
---

來源：判決 docs/90-agent/judgements/2026-11-30-why-paused-unstable.md（task-20261129T142248：bundle 打包於 02:25，原始碼修正在 03:21，verify 第 2 輪才發現）。
範圍：判決第 197-207 行的修法分成四處，本條只做其中一項。修正輪沒有 render 判決不能離開 build（docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:198）已在 14705e9c2 落地（0.272.2）；人在不在不一致（docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:205）是 away-18；bundle 新舊檢查（docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:204）是 station-ui-34；commit 檔格式（docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:206）是 stage-agents-20；叫醒整個 stage agent 要不要鬆（docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:207）判決說是另一題，這次不開。暫停本身照設計（docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:68），不改 hooks/gate.js:221。
判決裡的否定句已讀，本條不違反：docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:48 docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:68 docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:78 docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:87 docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:116 docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:156 docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:198 docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:199 docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:207 docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:226 

## 要做的

- tests/station-bundle-size.test.js：17-30 行只管 assets/station-v2/app.js 的大小，沒有任何檢查確認 bundle 比 station-ui/src 新；11-20 以來 29 個碰到 bundle 的 commit 有 7 個是純補打包，開這條時沒有任何 TODO 要求這件事（docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:204）。
- tests/station-bundle-fresh.test.js（新檔）：station-ui/src 下任一檔最後一次 commit 晚於 assets/station-v2/app.js 最後一次 commit 時紅，訊息說要在 station-ui 重新打包並 commit；docs/90-agent/judgements/2026-11-30-why-paused-unstable.md:204 沒指定做法，這是本條選的做法，漏打包在 build 就紅，不等 verify 的 render 審查。

## 驗收

- run: node --test tests/station-bundle-fresh.test.js

## 不算完成

- skip: tests/station-bundle-fresh.test.js

驗收改過：2026-11-30 cold read 第 1 輪：補範圍行與漏寫處
