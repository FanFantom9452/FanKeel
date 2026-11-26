---
label: pane
title: Pane 本輪 TODO｜點不開
description: 現在：survey 開著時本輪 TODO 30 列有 25 列點不開。 缺什麼：用 id 對上條目。 不補會怎樣：看不到每筆在做什麼。
state: ready
---

來源：survey, task-20261125T124742, hooks/pane-survey.ts:70（:76-77 以標題精確比對 ## Ready 列，line 1 是短改寫、列裡是長標題，對不上就回 {id:null}；hooks/pane-status.ts:583 沒 id 就不給 open-todo；tests/pane-survey.test.js:129-136 的 fixture 兩邊標題相同所以沒抓到；.fankeel/build/2026-11-25-pane-survey/mockup.html 同）
要做成：survey line 1 每項以條目 id 開頭（survey skill 與 lib/handoff.js:638 的 lint）；hooks/pane-survey.ts:58-87 的 todosOf 先用開頭 id 查，標題當後備；加一個照真實形狀的 survey.md（line 1 短標題帶 id）的測試，每筆都有 id 與 press。
完成條件：用 task-20261125T124742 的 survey.md 跑 parseSurvey，30 筆都有 id；Pane 上每一列都能點開看全文。

2026-11-26 2026-11-26 TODO 全表盤點：已送到安裝的外掛（0.256.3）。等使用者重開後在 Pane TODO 分頁點本輪的條目、確認打得開才關。
