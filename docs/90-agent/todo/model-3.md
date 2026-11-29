---
label: model
title: 主控 agent｜模型沒對照過
description: 現在：`fankeel-brain`（替各階段做主控的 agent）固定用 sonnet，只有 survey、design、plan 改送 opus；同一題用 opus 或 sonnet 當主控，來回次數、花費和缺陷數從沒對照過。 缺什麼：同一份計畫、兩邊只差主控模型、各跑至少三次的對照報告；使用者 2026-10-05 判定對照要花兩份錢、不急，先放著觀察。 不補會怎樣：主控該留 sonnet、改 opus 還是按階段分，只能憑零星印象決定。
state: watch
link: lib/stages.js
group: brain 換模型的訊號
timing: if: 一次受控 task 的 brain 來回次數或 reviewer 抓到的缺陷明顯偏高
stamp: 2026-11-07
accept: dd65647041d1612452f24425a1135575262c88c601032f5e94237cda4a525d37
---

來源：2026-10-04 使用者在 TODO 全表盤點的 build 中提出（session 106c6f2b），問 brain 用 sonnet 是否真的好，opus 當 brain 會不會比較不用跑那麼多次。現況：`agents/fankeel-brain.md` 釘 `model: sonnet`、`effort: medium`，只有 survey、design 與 plan 的主控規則改送 `model: opus`（`lib/stages.js:914`，原寫第 873 行，2026-11-29 改寫時行號已移）；2026-09-20 的 survey-brain-ab 量的是大腦新舊模式，當時大腦是 opus，不是同題 opus 對 sonnet。本 session 已見三件事，但 stage 不同、各只一次，不能拿來比：plan brain（opus）的 commit 請求把計畫標題寫在路徑位置，commit.js 失敗一次；survey brain（sonnet）沒派 reader 全部自己讀；build 第 2 組（sonnet）被 reviewer 抓到一行註解，多一次 fixer 與 commit。要做：同一份計畫的同一組 task、同一個 base sha，兩臂只差 brain 的 model（Agent 呼叫帶 `model` 蓋掉檔案的釘），每臂至少三次、兩臂交替跑。量：主控來回次數（commit 請求、SendMessage、relay、gate.js 退回的關卡、交接檔格式錯誤）、brain 連子 agent 的 token 與 `modelUsage` 換成的錢、wall-clock、reviewer 找到的缺陷與 fixer 次數、verify 退回 build 的列。完成條件：一份報告進 `docs/90-agent/reports/`，附原始輸出與 HEAD，並據此在 `docs/90-agent/reference/model-choice.md` 寫下 brain 維持 sonnet、改 opus 或按 stage 分。

2026-10-05 使用者裁定（TODO 全表盤點的 survey）：同題對照要花兩份 brain 的錢，現在沒有急迫性，改放 Watch。事件發生時，照上面的做法量，再決定 brain 維持 sonnet、改 opus 或按 stage 分。

## 要做的
- docs/90-agent/reports/brain-opus-vs-sonnet.md（新檔） — 同一份計畫的同一組 task、同一個 base sha，兩臂只差 brain 的 model，每臂至少三次、交替跑；記主控來回次數、brain 連子 agent 的 token 與 modelUsage 換成的錢、wall-clock、reviewer 找到的缺陷與 fixer 次數、verify 退回 build 的列，附原始輸出與 HEAD
- docs/90-agent/reference/model-choice.md — 依報告寫下 brain 維持 sonnet、改 opus 或按 stage 分
- agents/fankeel-brain.md — 結論是改 opus 時才改 `model: sonnet` 的釘
- lib/stages.js — 結論是按 stage 分時，改 survey、design、plan 送 opus 的那條規則

## 驗收
- measure: count-matches brain docs/90-agent/reference/model-choice.md >= 4
- user: docs/90-agent/todo/model-3.md 「看過 opus 對 sonnet 的對照報告，brain 的模型照報告定了」

## 不算完成
- skip: tests/stages.test.js
- skip: tests/ab-brain-tally.test.js

驗收改過：2026-11-29 改成三段驗收；lib/stages.js 的引用行號移到 914
