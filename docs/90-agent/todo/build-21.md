---
label: build
title: plan 階段｜沒列會被擋的指令
description: 現在：plan 不列出 build 會被 hook 擋的指令。缺什麼：plan 逐項列出，並各自寫腳本、改派有權限的角色或排進收尾腳本。不補會怎樣：build 中途撞牆，重跑好幾輪。
state: done
done:
  at: 2026-11-21
  sha: d91425f5b
  disposition: done
  session: feff56b7-4bed-4cdb-9176-2857e1ecd490
---

來源：task-20261119T031644（station 重新設計）。build 在三處被 hook 擋下，多花了好幾輪：
1. controller 不能跑 git commit / git stash。一次 cherry-pick 因髒檔失敗，多花一輪修正。
2. reviewer 唯讀，不能寫 scratch 檔，所以 mutation 沒跑成；其中一次 mutation 留在 .fankeel/build/task-20261119T031644/queued.sh。
3. render reviewer 不能從 HEAD 啟動 station，拍到舊的 station、全是 404，render 判定又回 fix（.fankeel/build/task-20261119T031644/render-b4-1.txt）。

應變成：plan 階段（或 plan lint）逐項檢查每個需要被擋指令的任務步驟，並給出三種答案之一：hook 允許的腳本、有權限執行的角色、或排進 land 時跑的腳本。

相關條目（讀過，都沒涵蓋這件事）：權限｜auto 模式偶爾擋下寫檔（stage-agents-10）、auto mode 硬停｜沒實測紀錄（away-5）、build 報告檔名｜平行組互蓋（build-20）。

完成條件：plan lint 對一個需要 hook 擋下指令（如 reviewer 啟動 station、寫 scratch）卻沒有對應腳本/角色/收尾項的任務報錯，且 fankeel-plan skill 寫明這一步；有測試覆蓋。
