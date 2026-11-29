---
label: explain
title: 講解影片｜等發版需要時再做
description: 現在：Karpathy 四層做法的第四層，是為題目做 3Blue1Brown 風格的講解影片，旁白用本機免費的 TTS（文字轉語音）；2026-10-05 決定先放 Watch，因為每個任務都做一條成本太高。 缺什麼：還沒真的做過一條；原本的錄影腳本 tour-record.js 已在 11-02 移除，要用時先看 tour-2 那一條。 不補會怎樣：不知道做一條影片要花多少時間與錢，就沒辦法決定要不要把它變成發版的固定流程。
state: watch
link: docs/90-agent/reference/station.md
group: 需要講解影片
timing: if: 發版或對外展示需要一條講解影片
stamp: 2026-11-07
accept: 2a1a835946a58f5887270d7769c7b64ad8f3683838b59c074246b05ec5ce90fd
---

來源：2026-10-05 使用者在 TODO 全表盤點的 plan 階段，討論「任務做完看得懂它做了什麼」時選定：Karpathy 四層做法中的第四層（為題目做 3Blue1Brown 風格的講解影片，旁白用跑在本機的免費 TTS）先放 Watch，不跟著前三層一起做，因為每個任務都做一條影片成本太高。要做成：發版或對外展示時，用本機 TTS 做一條講解影片（原有的 tour-record.js 錄影腳本已於 2026-11-02 隨 station 導覽移除，要用時先看 tour-2），內容取自該版本各任務的完成紀錄。

## 要做的
- docs/90-agent/reports/evidence/explain-video.md（新檔） — 真的有一次發版或展示需要影片時做出的那一條講解影片（3Blue1Brown 風格、本機免費 TTS 旁白、內容取自該版本各任務的完成紀錄）放在哪，記下做這一條花了多少時間與錢，以及要不要變成發版固定流程的決定。

## 驗收
- measure: count-matches TTS docs/90-agent/reports/evidence/explain-video.md >= 1
- user: docs/90-agent/reports/evidence/explain-video.md 「這條講解影片我看過了，花的時間與錢記下了，要不要變成固定流程我決定了」

## 不算完成
- limit: tests/skill-size.test.js

驗收改過：2026-11-29 改成三段驗收
