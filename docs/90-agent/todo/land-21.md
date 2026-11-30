---
label: land
title: land｜自己開的程序沒收
description: 現在：收工只關命令列含 worktree 或 scratch 的 node。缺什麼：照啟動帳收整棵程序樹，含瀏覽器與背景 shell。不補會怎樣：測試與無頭 Chrome 卡好幾小時。
state: done
done:
  at: 2026-11-26
  sha: 33e62e270
  disposition: done
  session: 3d70308b-ebda-4f6c-91b8-aa67dfe2def8
---

來源：2026-11-25 Trovara 的 session（projectworkspace-68，任務 session 1552c7fd）收工後，范董請它轉問：「收工時自動把 agent 自己啟動過的程序關掉」這件事做到哪。fankeel session 12404e2d 查了 `scripts/land.js` 之後回覆，並把缺口記在這裡。

現在做到的：
- `scripts/land.js` 的 `procLines`（約 :48-70），在 `land.js clean --session <id>` 時跑，依據判決 2026-11-10-land-close-agent-residue 與 `docs/03-decisions/2026-11-11-land-close-residue.md`。
- 只看 node.exe。命令列含這個 task 的 worktree 或 scratch 目錄的會被關（`closed <pid>`），build 目錄下的 `tune.js serve` 也會被關；只提到 repo 或 plugin 根目錄的只列出（`left <pid> <age> <cmd>`），不關，因為那可能是別的 session 的，共用的 station 也從那裡跑。
- land skill 寫明背景 shell 與還在跑的 subagent 要由主控自己停，「no script sees those」。

留下來的例子：
- `node --test tests/station-bundle-size.test.js`（PID 54096），11-25 03:53 起跑，卡了 7 小時以上，底下帶一組無頭 Chrome（PID 34176，user-data-dir 在 `Temp\fankeel-budget-chrome…`），父程序是 claude（PID 45172）。看起來是 TODO 全表盤點第五輪 verify 第三輪跑 @slow 時留下的。11-25 再查時兩支都已經不在。
- Trovara session 01:31 起的一支背景 bash（PID 56116→30828），推測是 await 或監看迴圈沒收。
- 同一天另有一支孤兒 `find / …` 跑了 2 小時 40 分（見「guard｜find -name 放行全碟」），也不在 land 的清理範圍內。

缺口：
1. 在主 checkout 跑的 `node --test …`，命令列沒有 worktree 或 scratch 的路徑，只會被列成 left，不會被關。
2. 只掃 node.exe：無頭 Chrome 或 Edge、`find.exe`、`grep.exe`、背景 bash 都看不到。
3. 背景 shell 與 await 迴圈沒有任何腳本追蹤，只靠主控記得停。
4. 只在 `land.js clean` 時跑；直接在 main 上落地、沒有 worktree 的 task 不一定會走到這一步；中途暫停或 stage agent 結束時也不收。
5. 不認 Bash 超時後留下的孤兒（parent 已不在）。

方向：
- 啟動時記帳，收工時照帳收：fixture、render、suite 啟動的程序把 PID 和 user-data-dir 寫進 task 的 build 目錄；`land.js clean` 與 `task.js down` 照帳把程序樹整棵關掉（Windows 用 `taskkill /T`）。
- 無頭瀏覽器的 user-data-dir 帶 session id，靠它認出是誰的。
- 祖先是這個 session 的 claude 程序、或 parent 已不在而命令列是 fankeel 自己的腳本或測試的，也算這個 task 的。
- 收工報告列出關了什麼、留了什麼、為什麼留。

完成條件：一個 task 在主 checkout 跑過 @slow 測試（會起無頭 Chrome）並留一支背景 await，`land.js clean --session <id>`（或 `task.js down`）之後，`tasklist` 裡已經沒有那支 node、它的 chrome，也沒有那支 bash；別的 session 起的程序與共用 station 都還在；`tests/` 有測試釘住這三種。

2026-11-25 更正 2026-11-25：上面「11-25 再查時兩支都已經不在」是錯的。tasklist 一次下兩個 /FI 是 AND，所以查不到；用 Get-CimInstance 重查，54096 → 50576 → chrome 34176（另有 7 支 chrome 子程序）都還在跑，54096 的父程序是 1964。

2026-11-25 2026-11-25 結束：54096 → 50576 → chrome 34176 與 7 支子程序，由 projectworkspace-68 依范董同意用 taskkill /T 全部結束，fankeel-budget-chrome 的 chrome 剩 0 支。同一時間，build 第二輪的 stage agent（a8652a493af8216fa）才回報結束，前後跑了約 9.6 小時，那個測試很可能就是它派出去的 subagent 開的。

## 驗收證據

2026-11-30 實跑輸出（land-21.txt，47 行，末 40 行）：

```text
  ...
# Subtest: app.js, which every page but 檔案 and 回顧 loads, is at most 841,854 bytes
ok 2 - app.js, which every page but 檔案 and 回顧 loads, is at most 841,854 bytes
  ---
  duration_ms: 0.1893
  type: 'test'
  ...
# Subtest: no CodeMirror class name is built into app.js; editor.js carries them
ok 3 - no CodeMirror class name is built into app.js; editor.js carries them
  ---
  duration_ms: 2.9738
  type: 'test'
  ...
# Subtest: the 回顧 bundle ships beside app.js
ok 4 - the 回顧 bundle ships beside app.js
  ---
  duration_ms: 0.1637
  type: 'test'
  ...
# Subtest: opening a 5000-line file shows its content in under 300 ms, median of five @slow
ok 5 - opening a 5000-line file shows its content in under 300 ms, median of five @slow
  ---
  duration_ms: 4269.6481
  type: 'test'
  ...
# Subtest: scrolling that file end to end has no long task of 50 ms or more, median of five @slow
ok 6 - scrolling that file end to end has no long task of 50 ms or more, median of five @slow
  ---
  duration_ms: 9176.7037
  type: 'test'
  ...
1..6
# tests 6
# suites 0
# pass 6
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 13770.589
```

## 完成紀錄

task.js down 與沒有 worktree 的 land 也會收掉自己開的程序樹，各有測試。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-26-3d70308b)

- commit 33e62e270
