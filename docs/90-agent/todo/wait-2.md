---
label: wait
title: wait.js｜自己提交也醒
description: 現在：wait.js --for 只看分支 HEAD 有沒有變，等待者自己提交一筆，也會被當成鄰座推進了 main 而結束。 缺什麼：只把被等的那個 session 的 commit 算成前進，自己的 commit 不算。 不補會怎樣：等待者每提交一次就被叫醒、白跑一次套件，還以為鄰座修好了。
state: done
link: scripts/wait.js
done:
  at: 2026-11-16
  sha: 28e66b1a7
  disposition: done
  session: 930c6db1-aaba-4641-ba88-02d4b5eaa784
---

來源：2026-11-16 分支管理任務（task-20261115T170642）land 時跑 wait.js --for 27982090 等鄰座修紅燈；這邊提交待辦 station-102（94519c151）後，wait.js 印出 wait: main moved c1ed2621..94519c15 — rerun the suite 並 exit 0，鄰座其實還沒修完。
現況：scripts/wait.js:159-161 只比較 headOf(root, branch) 與開始時的 head，不看新 commit 是誰提交的。
要做成：head 變了時，看 head..新 HEAD 之間每筆 commit 的 Fankeel-Session trailer；只有出現被等的 session（--for）的 commit 才算 moved；全是等待者自己的（--session）就把 head 更新成新值、繼續等。沒有 trailer 的 commit 照舊算前進。
完成條件：一個測試在暫存 repo 讓 wait.js --for A --session B 等待，提交一筆帶 Fankeel-Session: B 的 commit，wait.js 不結束；再提交一筆帶 Fankeel-Session: A 的，wait.js 印 moved 並 exit 0。

## 完成紀錄

docs/90-agent/records/2026-11.md#r-2026-11-16-930c6db1

- commit 28e66b1a7
- commit f9022b9d8
