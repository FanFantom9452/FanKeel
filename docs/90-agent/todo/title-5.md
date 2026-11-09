---
label: title
title: 標題版本測試補陷阱
description: tests/title.test.js 新增的同 build 與跨 build 兩個案例，把 lib/title.js 整段還原後可能仍然通過，抓不到退化
state: ready
link: tests/title.test.js
---

來源：task-20261109T210324（模型顯示真版本）的 verify。adversary reviewer 讀碼指出，tests/title.test.js 為「同 build 顯示真版本」與「跨 build 不顯示舊版本」新增的兩個案例，在 subagent() 只寫 prefix.json、不寫同名 .jsonl 的情況下，把 lib/title.js 的 versionFor 整段還原成舊的 transcript 掃描法後，可能仍是綠的，因為舊做法找不到 transcript 就不寫版本，跨 build 的案例照樣通過。這是讀碼推論，還沒實跑。要做成：在 subagent() 旁另寫一份同名、帶舊 build 真 id 的 .jsonl 當陷阱，讓舊做法會讀到它而顯示錯的版本；完成的判準是把 versionFor 還原成 commit 1933959 之前的版本時，至少一個案例轉紅，恢復後轉綠。
