---
label: plan
title: plan 拆分檔｜沒人引用
description: 現在：plan 拆分已撤回，拆分用的 split.md 仍被追蹤但沒有任何 skill 或測試引用。缺什麼：刪掉這個檔。不補會怎樣：讀 skill 目錄的人以為 plan 仍有拆分版，打包也多帶一個死檔。
state: decision
accept: 328490ddb3fe767a05957ef4af19c3005c63fd27772629c5156c7986130f0b20
---

來源：task-20261129T142248（2026-11-30）。plan 拆分 eval 10 過 2 敗、低於拆前 12，已撤回 SKILL.md，但 split.md 留著；交棒期間刪除被擋，收工時使用者決定另開 TODO，跟下一次有程式改動的版本一起刪，免得只為刪檔重跑整套 suite。

## 要做的
- skills/fankeel-plan/split.md 整檔刪除，跟下一個有程式改動、本來就要跑整套 suite 的任務一起提交。

## 驗收
- user: skills/fankeel-plan/split.md「已經不在 repo 裡」

## 不算完成
- skip: 只為這一個刪檔單獨升版號、單獨跑整套 suite
