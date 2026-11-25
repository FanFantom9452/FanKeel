---
label: todo
title: todo-writer｜寫到主 checkout
description: 現在：在 worktree 裡派 fankeel-todo-writer，它把 TODO 寫進主 checkout（F:/ymlab/fankeel），連明講不要也一樣，還撞號。 缺什麼：agent 的 todo.js new 沒有用 worktree 的絕對路徑當 root，也沒檢查寫出的檔案在不在 brief 給的 root 底下。 不補會怎樣：TODO 漏在主 checkout 沒 commit、編號和 worktree 撞，controller 每次都要手動搬。
state: done
done:
  at: 2026-11-25
  sha: 3b9c9177e
  disposition: done
  session: 12404e2d-af65-4f62-8036-d871bcdae8e1
---

來源：design stage, task-20261121T201432（重新設計 station 手機版 /m），2026-11-23。
使用者原話：「todo-writer 寫錯位置也開一個 TODO」
發生兩次（同一個 session）：
- 第一次：brief 給 worktree root，檔案 station-ui-22.md 出現在 F:/ymlab/fankeel/docs/90-agent/todo/，agent 回報的卻是 worktree 路徑。
- 第二次：brief 明寫「run THIS worktree's todo.js, never --root pointing at F:/ymlab/fankeel, confirm the file exists」，檔案仍寫進主 checkout，取號 survey-8，和 worktree 已 commit 的 survey-8 撞號；agent 回報「檔案已確認存在」於 worktree 路徑，與事實不符。
相關：`agents/fankeel-todo-writer.md:34`（todo.js new --root <root>）、`lib/registry.js:135`（resolveRoot 把相對 --root 接在 findStateRoot(cwd) 上，cwd 若在主 checkout 就落到主 checkout）。記憶 fankeel-worktree-root-trap 已記過同類陷阱。
要做成：todo-writer 一律用 brief 的絕對 root；todo.js new 寫完後比對 made.file 是否在 --root 底下，不在就 refuse；agent 回報的路徑取自 todo.js 印出的 fankeel todo: 行，不自己拼。
完成條件：在 worktree session 派 todo-writer 建一筆 TODO，檔案出現在 worktree 的 docs/90-agent/todo/，編號接 worktree 既有的號；故意給主 checkout 會落點的情況時 todo.js 拒絕並說明。

## 完成紀錄

todo.js 在 worktree 裡寫到那個 worktree，不寫主 checkout. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-25-12404e2d)

- commit 3b9c9177e
- commit 5e8cb976a
- commit b0dfb94a8
