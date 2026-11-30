---
label: title
title: 標題版本測試補陷阱
description: 派工標題新增的同 build 與跨 build 兩個測試案例，把版本來源整段還原成舊做法後可能仍然通過，抓不到退化
state: done
link: tests/title.test.js
done:
  at: 2026-11-10
  sha: 5b6aad10b
  disposition: done
  session: d5f2863c-5018-46fd-97cc-986b32035bff
---

來源：task-20261109T210324（模型顯示真版本）的 verify。adversary reviewer 讀碼指出，tests/title.test.js 為「同 build 顯示真版本」與「跨 build 不顯示舊版本」新增的兩個案例，在 subagent() 只寫 prefix.json、不寫同名 .jsonl 的情況下，把 lib/title.js 的 versionFor 整段還原成舊的 transcript 掃描法後，可能仍是綠的，因為舊做法找不到 transcript 就不寫版本，跨 build 的案例照樣通過。這是讀碼推論，還沒實跑。要做成：在 subagent() 旁另寫一份同名、帶舊 build 真 id 的 .jsonl 當陷阱，讓舊做法會讀到它而顯示錯的版本；完成的判準是把 versionFor 還原成 commit 1933959 之前的版本時，至少一個案例轉紅，恢復後轉綠。

## 驗收證據

2026-11-30 實跑輸出（title-5.txt，143 行，末 40 行）：

```text
  ...
# Subtest: a fankeel agent file that cannot be read is null
ok 18 - a fankeel agent file that cannot be read is null
  ---
  duration_ms: 1.7506
  type: 'test'
  ...
# Subtest: a readable agent file with no frontmatter block still inherits
ok 19 - a readable agent file with no frontmatter block still inherits
  ---
  duration_ms: 3.5512
  type: 'test'
  ...
# Subtest: built-ins, an unfound bare name and an empty type keep the inherit title
ok 20 - built-ins, an unfound bare name and an empty type keep the inherit title
  ---
  duration_ms: 6.1462
  type: 'test'
  ...
# Subtest: a dispatch carrying effort titles with it, over the agent file's
ok 21 - a dispatch carrying effort titles with it, over the agent file's
  ---
  duration_ms: 4.5955
  type: 'test'
  ...
# Subtest: CLAUDE_CODE_SUBAGENT_EFFORT fills in when neither the call nor the agent file names an effort
ok 22 - CLAUDE_CODE_SUBAGENT_EFFORT fills in when neither the call nor the agent file names an effort
  ---
  duration_ms: 7.0623
  type: 'test'
  ...
1..22
# tests 22
# suites 0
# pass 22
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 186.2813
```

## 完成紀錄

標題版本測試放了一份過期的對話紀錄當誘餌，讀錯檔的退化會讓測試變紅。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-10-d5f2863c)

- commit 5b6aad10b
