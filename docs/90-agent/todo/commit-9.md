---
label: commit
title: commit.js｜成功仍回 2
description: 現在：commit.js 印出提交範圍、commit 也落下了，回傳碼卻是 2 缺什麼：找出哪一步回 2 並在成功時回 0 不補會怎樣：主控看到非零會以為提交失敗，可能重複提交或停下來
state: done
link: scripts/commit.js
done:
  at: 2026-11-18
  sha: ad991627c
  disposition: done
  session: 857d9661-8e92-4a05-a400-e6303b65d18e
---

來源：2026-11-17 task-20261116T202620 build，build-g7-commit.md 交給 commit.js 後印出 576fac653..bd169f37b 並 exit 2，HEAD 確實是 bd169f37b、工作樹乾淨；第二次跑印 cannot read（commit 檔已改名 .done）。
完成條件：一個測試讓 commit.js 成功提交一份 commit 檔，斷言 exit 0，現在會失敗、改完會通過（若重現不了，先寫出重現步驟）。

## 完成紀錄

commit.js 成功時 exit 0；這個 bug 在當時的程式上沒有重現，只加了鎖住出口碼的測試。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-17-857d9661)

- commit ad991627c
