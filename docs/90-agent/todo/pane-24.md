---
label: pane
title: Pane 按鈕｜四種狀態沒畫
description: 現在：Pane 上的 tab、計數卡、摺疊標頭和兩顆按鈕只有一種樣子，滑過沒反應，按下看不出壓下，選中的 tab 和 Open station 都是實心灰底，外框和灰字在深淺底對比不夠。 缺什麼：照使用者挑定的 mockup A 畫出平常、滑過、按下、按完四種樣子，只留 Open station 一個實心按鈕，外框至少 3:1、灰字至少 4.5:1。 不補會怎樣：使用者按了不確定有沒有按到，分不清哪顆是主要按鈕，視力較弱的人看不清外框和灰字。
state: done
link: hooks/pane-svg.ts
done:
  at: 2026-11-15
  sha: c4a37e886
  disposition: done
---

來源：task-20261115T061851 的 design，使用者在盲測裡挑了 mockup A；三張共同的審查問題寫在 .fankeel/build/task-20261115T061851/mockup-review.md。開啟中的文字與空 tab 的文字在同一輪的 pane-23 那個 commit 已進字串表與文字列。
要變成：Pane 的 Svg 依呼叫端傳來的游標與按下位置畫出狀態；選中的 tab 用外框加底線；外框改用 #7a7a7a；淺色主題時灰字轉深；花費標頭的總額等於卡片金額相加。
完成條件：tests/pane-svg.test.js 新增的四種狀態、對比與花費總額測試通過，整個 pane-svg 測試檔通過；Desktop 實機滑過與按下由 verify 親手看。
