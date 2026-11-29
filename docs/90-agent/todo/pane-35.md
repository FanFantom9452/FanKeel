---
label: pane
title: Pane 本輪 TODO｜點不開
description: 現在：survey 開著時本輪 TODO 30 列有 25 列點不開。 缺什麼：用 id 對上條目。 不補會怎樣：看不到每筆在做什麼。
state: watch
group: Pane 實機驗收
timing: if: 使用者重開 Claude Code 後，在下一個 gate 打開 Pane 的 TODO 分頁
stamp: 2026-11-26
accept: 593793843c1d34e53c3834199e48eefcca59c396f67c428a1ea06f1cb21da12c
---

來源：survey, task-20261125T124742, hooks/pane-survey.ts:70（:76-77 以標題精確比對 ## Ready 列，line 1 是短改寫、列裡是長標題，對不上就回 {id:null}；hooks/pane-status.ts:583 沒 id 就不給 open-todo；tests/pane-survey.test.js:129-136 的 fixture 兩邊標題相同所以沒抓到；.fankeel/build/2026-11-25-pane-survey/mockup.html 同）

2026-11-26 2026-11-26 TODO 全表盤點：已送到安裝的外掛（0.256.3）。等使用者重開後在 Pane TODO 分頁點本輪的條目、確認打得開才關。

2026-11-26 TODO 全表盤點（task-20261126T144538）：先用 id 查的修正已在、已送到安裝的外掛，只剩使用者實機點一次，從 Ready 移到 Watch。本輪每一列都點得開就關。

## 要做的
- skills/fankeel-survey/SKILL.md — survey line 1 每項以條目 id 開頭（修正已在）。
- lib/handoff.js — :638 的 lint 檢查 survey line 1 每項帶條目 id（修正已在）。
- hooks/pane-survey.ts — :58-87 的 todosOf 先用開頭 id 查，標題當後備（修正已在）。
- tests/pane-survey.test.js — 照真實形狀的 survey.md（line 1 短標題帶 id）的測試，每筆都有 id 與 press；用 task-20261125T124742 的 survey.md 跑 parseSurvey，30 筆都有 id。

## 驗收
- user: hooks/pane-survey.ts 「重開 Claude Code 後，Pane TODO 分頁本輪的每一列都點得開、看得到全文」

## 不算完成
- skip: tests/pane-survey.test.js
- touch: hooks/pane-status.ts

驗收改過：2026-11-29 改成三段驗收
