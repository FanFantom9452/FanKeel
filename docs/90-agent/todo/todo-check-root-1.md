---
label: todo-check
title: todo-check｜多repo找不到也過
description: 現在：在多 repo 工作區的根目錄跑 todo-check，找不到 TODO.md 就當成沒有待辦，安靜地什麼都不查就算通過。 缺什麼：找不到時改看 session 的專案根目錄，或算成沒通過。 不補會怎樣：land 的完成條件之一形同虛設，待辦檔裡的錯誤數字與歸屬都不會被抓到。
state: done
link: scripts/todo-check.js
done:
  at: 2026-11-18
  sha: 39896b4cb
  disposition: done
  session: 1f5af144-0c0f-4025-9cec-3eaa2275ed4f
---

來源：2026-11-16 判官（fable）審 Trovara session（CLI 91d16f63，任務 task-20261116T002743「role-workbench 併回 main 並清殘留」，plugin 0.229.0）的收尾，判 B「部分偏離」；brief 與判官原文在 docs/90-agent/reports/2026-11-16-trovara-land-judgement.md。那次 plan gate 使用者選了交棒（之後全部走 Recommended），build 起每一題都由交棒代答，land 交給站 agent（stage.agents 含 land），profile 為 land.integration: merge、land.push: false、land.archivePlan: true。
現況：Trovara 的工作區根 F:/ymlab/SBIR/ProjectWorkspace 不是 git repo，真正的 repo 與 TODO（folder mode 的 docs/agent/todo/）在 Trovara 子目錄。land 報告寫「todo-check 在工作區根目錄找不到 TODO.md，所以沒檢查到任何東西」。lib/todo.js 的 load 把沒有 TODO.md 當成「no TODO」。skills/fankeel-land/SKILL.md 的 Done when 要求 todo-check passes。判官另外發現那條 git-1.md 的數字已過時（寫 667／85 支／15 個，實際 684／66 支 agent 分支／13 個 worktree），若 todo-check 有跑在正確根目錄，count: 行就會抓到這類漂移。
要做成：lib/stages.js 的 land 規則與 todo-check 依 session 的 project（docs.projectRootsFor）找專案根；在給定根找不到任何 TODO 來源、而其下有含 .fankeel/docs.json 或 TODO.md 的子 repo 時，印出那些路徑並 exit 非 0，而不是安靜通過。
完成條件：測試：暫存工作區根無 TODO、子目錄 repo 有 todo 資料夾，對根跑 todo-check 時 exit 非 0 並印出子 repo 路徑；以 --root 指向子 repo 時照常檢查。

## 完成紀錄

workspace 根的 TODO 在子 repo 時 todo-check 會紅. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-17-1f5af144)

- commit 39896b4cb
