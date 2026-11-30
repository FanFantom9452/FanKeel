---
label: design
title: 場景卡試跑｜沒量
description: 現在：場景卡還沒有人用過。缺什麼：拿 5 份 design.md 試跑，量 scenes 填對率和任務卡上的重畫次數。不補會怎樣：不知道該繼續寫其餘 10 張、停在 4 張，還是退回只擴充現有模組。
state: blocked
group: 設計提煉總整（design-21）
timing: after: design-24
stamp: 2026-11-27
accept: d244231d3b54ff50dbf9200c813387469a38f80ab3a2739f06368e27dc33a0a2
---

來源：判決 docs/90-agent/judgements/2026-11-26-design-extract-census.md:391（第六節第 6 條），2026-11-27 使用者說「好 把 13 條開成 TODO」。上層條目 design-21。使用者四題都選判決假設的答案（docs/90-agent/judgements/2026-11-26-design-extract-census.md:411 起的「人類的回答」）。

要做：前 4 張場景卡落地後試跑 5 份 design.md。先確認 2026-11-25-design-skill-next-and-task-cards 那件「重畫次數上任務卡」已經落地，沒有就先補。

翻盤條件（docs/90-agent/judgements/2026-11-26-design-extract-census.md:128 起的 would flip if）：5 份有 2 份以上 scenes 空著或填錯，就退回只擴充現有模組；重畫次數沒降，就停在 4 張，其餘留參考。


判決裡的禁止與限制，動手前逐行讀過：docs/90-agent/judgements/2026-11-26-design-extract-census.md:26 docs/90-agent/judgements/2026-11-26-design-extract-census.md:30 docs/90-agent/judgements/2026-11-26-design-extract-census.md:47 docs/90-agent/judgements/2026-11-26-design-extract-census.md:48 docs/90-agent/judgements/2026-11-26-design-extract-census.md:66 docs/90-agent/judgements/2026-11-26-design-extract-census.md:142 docs/90-agent/judgements/2026-11-26-design-extract-census.md:150 docs/90-agent/judgements/2026-11-26-design-extract-census.md:152 docs/90-agent/judgements/2026-11-26-design-extract-census.md:172 docs/90-agent/judgements/2026-11-26-design-extract-census.md:175 docs/90-agent/judgements/2026-11-26-design-extract-census.md:179 docs/90-agent/judgements/2026-11-26-design-extract-census.md:236 docs/90-agent/judgements/2026-11-26-design-extract-census.md:300 docs/90-agent/judgements/2026-11-26-design-extract-census.md:341 docs/90-agent/judgements/2026-11-26-design-extract-census.md:345 docs/90-agent/judgements/2026-11-26-design-extract-census.md:348 docs/90-agent/judgements/2026-11-26-design-extract-census.md:354 docs/90-agent/judgements/2026-11-26-design-extract-census.md:365 docs/90-agent/judgements/2026-11-26-design-extract-census.md:370 docs/90-agent/judgements/2026-11-26-design-extract-census.md:381 docs/90-agent/judgements/2026-11-26-design-extract-census.md:417 docs/90-agent/judgements/2026-11-26-design-extract-census.md:420。

2026-11-27 先後：等 design-24（前 4 張場景卡）落地。

2026-11-27 判決：[2026-11-26-design-extract-census](../judgements/2026-11-26-design-extract-census.md)（docs/90-agent/judgements/2026-11-26-design-extract-census.md）

2026-11-27 使用者四題的答案（2026-11-26T16:41:46.945Z 回答，四題都是 decision: 照 pick:；判決（docs/90-agent/judgements/2026-11-26-design-extract-census.md）的原始讀取在 `.fankeel/build/task-20261126T155600/workflow-ask-1.result.json`，19 位 reader 的回報）： - 第 1 題（最大一疊 368 條等沒人讀的規則怎麼留）：依「什麼時候用得到」分四類。只在某個使用時刻才用得到的（例如刪除、等待、搜尋）寫成場景卡，也就是一張只講那個時刻的短規則單，流程走到那一步才帶上；每張畫面都適用的，只把確實缺的補進現有 10 份規則檔（畫設計稿時會自動讀到）；只講單一零件（按鈕、彈窗、表格）的，留在參考檔（放在資料夾裡、不會自動讀到）；不是設計規則的和已決定不收的，標成排除。 - 第 2 題（規則主要幫畫設計稿時提醒該做的決定，還是讓做出來的零件行為正確）：主要幫畫設計稿；只講單一零件的規則留在參考檔，等寫程式做到那個零件時再查。 - 第 3 題（場景卡總共規劃 14 張，11 月 26 日那次評估建議先寫 4 張試）：先寫搜尋與篩選、就地編輯與儲存、等待與結果回饋、刪除這類收不回的動作。 - 第 4 題（和現有規則相反、還沒定案的 9 條）：先照現有規則，新說法列在來源去向表上標「待決」，之後逐條定。

2026-11-27 判決的其他翻盤條件與落差（docs/90-agent/judgements/2026-11-26-design-extract-census.md:130-137）：使用者若答「這批規則主要是讓做出來的零件行為正確」就改三層、元件層放 build 站（使用者沒選，所以不適用）；下一次大型提煉仍要十位以上 reader 才比得完，就改做「由總清單產生規則檔」。2026-11-26 說「約八成綁時刻」這輪沒證實：14 張卡 192 條除以新加更精確 381 條約五成；4 張卡已超過 12 行上限；待決是表上 7 列加表外 2 處，合計 9。試跑時一併記下這兩個數字有沒有變。

2026-11-27 判決 pick 本身（docs/90-agent/judgements/2026-11-26-design-extract-census.md:130-133）：沿用兩層，產品層 10 模組不動加場景層，14 個場景詞加 none 一次定進流程表，卡片先寫 4 張；來源去向表留成常設索引、不拿來產生規則檔；純元件規格留參考。理由：綁時刻的占 ui-guide 110/368、uxerflow 23/40、ux_dose 15/62，現有路由沒有流程步驟訊號（`lib/designtraits.js:56-70`）；不併總清單因為 485 條手寫規則有測試釘住；不採三層因為元件每張畫面都有、每多一個模組多派一位 reviewer（`agents/fankeel-mockup.md:220`）；不採縮減因為可驗證比例本來就高（ui-guide 249/368）。ui-guide 只有 107 條落場景卡。抽查 19 位 reader 18 處相符，一處行號錯已更正（docs/90-agent/judgements/2026-11-26-design-extract-census.md:135）。 補記：第 3 題的 4 張是先寫來試的（11 月 26 日那次評估的建議）；第 4 題的例子是「送出後按鈕要不要變成不能按」。

## 要做的
- docs/90-agent/reports/design-scene-trial.md（新檔） — 5 份 design.md 的 scenes 填對數、任務卡上重畫次數的前後比較，以及照翻盤條件（docs/90-agent/judgements/2026-11-26-design-extract-census.md:128 起）選了哪條路：繼續寫其餘 10 張、停在 4 張，或退回只擴充現有模組。
- skills/fankeel-design/scenes — 試跑用現有 4 張卡（search-filter、edit-save、wait-feedback、destructive），試跑期間不改卡片內容。

## 驗收
- user: docs/90-agent/todo/design-32.md 「場景卡試跑｜沒量」

## 不算完成
- touch: skills/fankeel-design/scenes/search-filter.md
- touch: skills/fankeel-design/scenes/edit-save.md
- touch: skills/fankeel-design/scenes/wait-feedback.md
- touch: skills/fankeel-design/scenes/destructive.md
- touch: lib/designtraits.js

驗收改過：2026-11-29 改成三段驗收

2026-11-30 試跑做完：5 份 design.md 的 scenes 填對數與設計重來次數見 docs/90-agent/reports/design-scene-trial.md；照翻盤條件走「退回只擴充現有模組」，等使用者確認（task-20261129T142248）。
