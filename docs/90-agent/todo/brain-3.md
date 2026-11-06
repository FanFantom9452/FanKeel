---
label: brain
title: build brief 帶第二位審查
description: 把 fankeel-build SKILL.md「第一個 finding 後再派一位 reviewer 確認」抬進 build 的派出 brief
state: done
link: lib/render.js
done:
  at: 2026-11-07
  sha: 8dd95f89e
  disposition: done
  session: 00d40354-f7b3-434a-bc0c-f9983af9ce01
---

## 來源

判決 docs/90-agent/judgements/2026-11-06-controller-vs-brain.md 的跟進：6 個 build run 的 brain transcript 都沒有照 skills/fankeel-build/SKILL.md 那條「第一個 finding 之後再派一位 reviewer 確認」去做。規則只在 skill 裡，brain 讀過仍漏掉。design 站（task-20261106T085350）選擇不併進本任務，記成 TODO。

## 要變成什麼

lib/render.js 的 renderBrainBrief 在 build 站的 brief 加這條規則，或由 scripts/ledger.js 的 brief footer 帶上；先量 build brief 離 BRIEF_MAX 的餘裕。

## 完成條件

一個測試斷言 build 站的 brain brief 含這句；下一次受控 build 的 brain transcript 看得到第二位 reviewer 被派出。

## 完成紀錄

build brief 帶第二位審查. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-00d40354)

- commit 8dd95f89e
