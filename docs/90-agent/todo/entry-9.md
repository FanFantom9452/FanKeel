---
label: 判官
title: ask｜不開右側面板
description: 現在：新 session 沒有 fankeel 任務時跑 /fankeel-ask，右側面板不展開 缺什麼：只要用 fankeel skill 跑事就顯示面板，已在任務中則不重開 不補會怎樣：判決只能看文字回覆，要自己找 html 檔
state: done
done:
  at: 2026-11-18
  sha: fe4ea0a91
  disposition: done
  session: 857d9661-8e92-4a05-a400-e6303b65d18e
---

使用者 2026-11-17 的原則：**只要用 fankeel 的 skill 在跑事，右側 panel 就要顯示。**

- **新 session、沒有 fankeel 任務時跑 /fankeel-ask**：要依情況展開面板。
- **已經在 fankeel 任務中又跑 /fankeel-ask**：不再自動開面板。

修法（判決 docs/90-agent/judgements/2026-11-17-six-fixes-design.md，第 6 項 b）：開一個輕量的 ask entry，不開完整任務。
- 現況：
  - hooks/pane.ts:742 沒有 active entry 就回空白面板。
  - scripts/judge.js:210 沒有 active entry 就拒絕存檔，但它只需要 task、stage、project 三個欄位，前兩個可以是空的。
  - lib/stages.js:507 的 CLASSES 只有 spike、bounded、architectural。這個 repo 把 survey 等五站設成受控，所以開任何現成類別，都會在某一站被 hooks/guard.js:220 擋 commit。2026-11-17 的 controller 就是這樣，只好 task.js down 收掉任務才能 commit。
- 改法：
  - /fankeel-ask 第一步，在沒有 active entry 時開一個只有 `ask` 一站的 entry。fanout.js 和 brief 目錄已經在用這個站名。
  - 派出判官時，面板就要展開，不要等到 record。
  - 已有任務時不動作。
  - 之後這個 session 開正式任務，就由任務接手這個 entry。
- 檔案：scripts/judge.js（或 scripts/task.js，B 改過，要等 B）、lib/stages.js、hooks/pane.ts、hooks/pane-status.ts、skills/fankeel-ask/SKILL.md（:37 那一列要改）、tests/judge.test.js、tests/pane-status.test.js。
- station 清單要不要顯示這種 entry，會碰到 station-ui，那部分等 A 收尾。

完成條件：在沒有任務的新 session 跑一次 /fankeel-ask，派出判官時右側面板就展開；record 存檔成功，之後 commit 不會被 controlled-stage guard 擋下。在已有任務的 session 跑一次，面板不會重開。兩種情況都有測試鎖住。

## 驗收證據

2026-11-30 實跑輸出（entry-9.txt，621 行，末 40 行）：

```text
  ...
# Subtest: route.count draws 第 k/n 站 in zh and route stage k/n in en
ok 69 - route.count draws 第 k/n 站 in zh and route stage k/n in en
  ---
  duration_ms: 0.4116
  type: 'test'
  ...
# Subtest: steps reach the tasks tab: the 本站步驟 head, where they come from, then ● ◉ ○ rows unnumbered
ok 70 - steps reach the tasks tab: the 本站步驟 head, where they come from, then ● ◉ ○ rows unnumbered
  ---
  duration_ms: 0.5887
  type: 'test'
  ...
# Subtest: more than six steps fold like the plan's: ✓ done count, the next three open, the rest as one row
ok 71 - more than six steps fold like the plan's: ✓ done count, the next three open, the rest as one row
  ---
  duration_ms: 0.3799
  type: 'test'
  ...
# Subtest: a plan with tasks wins over steps
ok 72 - a plan with tasks wins over steps
  ---
  duration_ms: 0.2601
  type: 'test'
  ...
# Subtest: steps null keeps the 還沒列步驟 sentence; unread adds the 讀不到 line, and only unread does
ok 73 - steps null keeps the 還沒列步驟 sentence; unread adds the 讀不到 line, and only unread does
  ---
  duration_ms: 0.5507
  type: 'test'
  ...
1..73
# tests 73
# suites 0
# pass 73
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 240.0396
```

## 完成紀錄

judge.js open 在沒有任務的 session 開 ask entry，Pane 因此展開；正式任務接手它另開一條。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-17-857d9661)

- commit cc060756a
- commit fe4ea0a91
- commit ee67f5714
