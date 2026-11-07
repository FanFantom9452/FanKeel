---
label: guard-exe
title: 常見 exe 工具被預答擋下
description: guard 的 .exe 規則可能把 where.exe、taskkill.exe 等一般工具誤判為啟動 GUI
state: done
done:
  at: 2026-11-07
  sha: 83914d608
  disposition: done
---

來源:11-06 patrol 整條分支審查。guard-7 讓預答期間直接執行 *.exe 被擋，lib/guard.js 的 launch 規則放行名單只有 node、git、gh、npm、npx、python、py、pwsh、powershell、cmd、claude、curl、ssh、bash、sh，所以 where.exe、taskkill.exe、findstr.exe、robocopy.exe 這類一般工具也會被當成啟動 GUI 而問或擋。要做:確認這些是否真的會誤擋，是的話把純命令列工具加進放行名單或改成只擋非 console 的程式，補測試。另外 handoffWriteReason 用 mine.stage 判斷，換站後仍在跑的 subagent 寫新站交接檔會被擋，一併評估。完成標準:常見 Windows 命令列工具在預答期間照常執行。

## 完成紀錄

守門程式的放行名單加入常見 Windows 主控台工具，預答期間不再誤擋。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-07-5d0f1b0f)

- commit 83914d608
