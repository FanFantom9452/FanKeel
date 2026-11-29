---
label: station
title: 任務表專案欄｜單 repo 空白
description: 現在：PM 任務表專案欄對單一 repo 任務全空，篩選只顯示 全部 1 個，因 project 只取 task.js 選填欄位。 缺什麼：`lib/station-v3-tasks.js` 的 taskRow、篩選、中位數都沒退回 root 資料夾名。 不補會怎樣：專案欄、篩選與中位數對多數任務沒有分組意義。
state: done
accept: 5951df416989beff7e99f90072f99643df413debbd2c1ec479ea6e323c34ec9d
done:
  at: 2026-11-29
  sha: 5ab08e4d6
  disposition: done
  session: bcdd05f8-6660-4e15-9002-a6b3fb8e316d
---

來源：build, task-20261127T225042 render review, lib/station-v3-tasks.js:136（篩選 :302、中位數 :220）

沒有 project 欄位的任務，專案欄改用 root 資料夾名稱；篩選與中位數依此分組。會改變篩選與中位數行為，所以獨立成任務。

## 要做的
- lib/station-v3-tasks.js — taskRow 的 project 在任務沒有 project 欄位時退回 root 資料夾名稱；篩選（:302 一帶）與中位數（spendFor，:220 一帶）用同一個退回值分組。
- tests/station-v3-task-project.test.js（新檔） — 兩個沒有 project 欄位、root 不同的任務：列的 project 是各自的資料夾名稱，用它篩選只留下一個，中位數只算同組。

## 驗收
- run: node --test tests/station-v3-task-project.test.js

## 不算完成
- skip: tests/station-v3-tasks.test.js
- touch: tests/station-v3-tasks.test.js

驗收改過：2026-11-29 main 合進來的舊寫法，改成三段

## 完成紀錄

單 repo 任務的專案欄改用資料夾名稱. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-29-bcdd05f8)

- commit 5ab08e4d6
