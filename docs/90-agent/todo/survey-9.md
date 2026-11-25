---
label: survey
title: survey｜漏看多台機器
description: 現在：task-20261121T201432 重新設計手機版 /m，survey 只當單機，沒提 `lib/peers.js` 已有多機配對，設計先畫成兩專案單機版，被使用者抓到。缺什麼：survey 沒有規模檢查（專案數、機器數、session 數），map.md 與 users.md 也沒寫多機事實；原因與改法未定。不補會怎樣：下一個 UI 任務照樣漏看規模，設計畫完才被推翻。
state: done
done:
  at: 2026-11-25
  sha: 6d9008736
  disposition: done
  session: 12404e2d-af65-4f62-8036-d871bcdae8e1
---

來源：survey, task-20261121T201432, .fankeel/build/task-20261121T201432/survey.md:7（scan 行全是功能詞，沒有 machine、peer；.fankeel/map.md:9 寫「a page on this machine」且沒列 lib/peers.js；docs/02-architecture/users.md:49 沒提其他機器；survey 標 lib/mobile.js 有動卻只報檔頭，沒報 lib/mobile.js:131 merge()）。使用者：「這個要開 TODO 為甚麼會這樣? 以及 我們之後該如何改進?」
要做成：決定採用哪幾項：(a) UI 任務 survey 加規模檢查並 grep；(b) map.md、users.md 補多機事實（lib/peers.js、/station/peer 代理）；(c) survey 讀被標為動到的模組時列出 export 函式；(d) design 的 Situation 步驟畫圖前先問規模。
完成條件：決定採用哪幾項改法並落進 survey skill／map.md／users.md，下一次 UI 任務的 survey 報告有規模一行。

## 完成紀錄

survey skill 加規模一行與被動到模組的 export 清單，測試釘住. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-25-12404e2d)

- commit 6d9008736
- commit 97fcedb51
- commit 80488fe81
- commit f7d0c191f
- commit 6b496b745
