---
label: down
title: 收工｜沒整合紀錄也放行
description: 現在：task.js down 收工時只檢查有沒有人在等這個 session，不看 land 站有沒有記下整合決定。 缺什麼：在 land 站、session 檔沒有 land 紀錄時的提醒或拒絕。 不補會怎樣：漏跑 task.js land 的收尾也能順利收工，事後才發現分支既沒併回也沒推。
state: done
link: scripts/task.js
done:
  at: 2026-11-18
  sha: 5efacc7e9
  disposition: done
  session: 5642cb2d-0ae2-409e-9d8b-726fa50e98c5
---

來源：2026-11-16 判官（fable）審 Trovara session（CLI 91d16f63，任務 task-20261116T002743「role-workbench 併回 main 並清殘留」，plugin 0.229.0）的收尾，判 B「部分偏離」；brief 與判官原文在 docs/90-agent/reports/2026-11-16-trovara-land-judgement.md。那次 plan gate 使用者選了交棒（之後全部走 Recommended），build 起每一題都由交棒代答，land 交給站 agent（stage.agents 含 land），profile 為 land.integration: merge、land.push: false、land.archivePlan: true。
現況：scripts/task.js 的 cmdDown 只在 active 且有 waiters 時要求 --force，其餘直接把 active 設成 false；它不檢查 stage 是否為 land、session 檔有沒有 land 欄位。Trovara 那次就是在沒有 land 紀錄的情況下跑了 task.js down 收工。收工後 task.js land 也補不了：cmdLand 要求 session 仍 active，會印 No active entry for this session。
要決定：在 stage 為 land 且路線含 land、session 檔沒有 land 欄位時，cmdDown 是只印一行提醒（照常收工），還是拒絕並要求 --force。與 land-stay-1 一起決定：那條補上記錄的人，這條補上最後一道檢查。
完成條件：測試：建一個 stage=land、無 land 欄位的 active session，跑 task.js down，得到約定的提醒行或拒絕（含 --force 的說明）；有 land 欄位時行為不變。

## 完成紀錄

task.js down 在沒有整合紀錄時印一行提醒，照樣放行。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-18-5642cb2d)

- commit 5efacc7e9
