---
label: design
title: saas.md 四節｜鎖在 SaaS
description: 現在：表單、資料表格、登入、設定與帳單的規則只在 `skills/fankeel-design/rules/saas.md`，非 SaaS 專案讀不到。缺什麼：試跑通過後把這四節搬進 form-entry、browse-data、auth、settings 等卡片，nature saas 自動帶上。不補會怎樣：工具類和 app 畫表單、表格時只有一行提醒。
state: blocked
group: 設計提煉總整（design-21）
timing: after: design-32
stamp: 2026-11-27
accept: a172ea0d9e1b637f2a249bc2e96012b9752919570aa23ad29b41fd81c5557c72
---

來源：判決 docs/90-agent/judgements/2026-11-26-design-extract-census.md:392（第六節第 7 條），2026-11-27 使用者說「好 把 13 條開成 TODO」。上層條目 design-21。使用者四題都選判決假設的答案（docs/90-agent/judgements/2026-11-26-design-extract-census.md:411 起的「人類的回答」）。

要做：場景卡試跑通過才動。搬完後 nature saas 自動帶上這幾張，讓 SaaS 專案讀到的內容不變；`tests/design-rules-saas.test.js` 釘住的條數要一起改。


判決裡的禁止與限制，動手前逐行讀過：docs/90-agent/judgements/2026-11-26-design-extract-census.md:26 docs/90-agent/judgements/2026-11-26-design-extract-census.md:30 docs/90-agent/judgements/2026-11-26-design-extract-census.md:47 docs/90-agent/judgements/2026-11-26-design-extract-census.md:66 docs/90-agent/judgements/2026-11-26-design-extract-census.md:142 docs/90-agent/judgements/2026-11-26-design-extract-census.md:150 docs/90-agent/judgements/2026-11-26-design-extract-census.md:152 docs/90-agent/judgements/2026-11-26-design-extract-census.md:172 docs/90-agent/judgements/2026-11-26-design-extract-census.md:175 docs/90-agent/judgements/2026-11-26-design-extract-census.md:179 docs/90-agent/judgements/2026-11-26-design-extract-census.md:236 docs/90-agent/judgements/2026-11-26-design-extract-census.md:300 docs/90-agent/judgements/2026-11-26-design-extract-census.md:341 docs/90-agent/judgements/2026-11-26-design-extract-census.md:345 docs/90-agent/judgements/2026-11-26-design-extract-census.md:348 docs/90-agent/judgements/2026-11-26-design-extract-census.md:354 docs/90-agent/judgements/2026-11-26-design-extract-census.md:365 docs/90-agent/judgements/2026-11-26-design-extract-census.md:370 docs/90-agent/judgements/2026-11-26-design-extract-census.md:381 docs/90-agent/judgements/2026-11-26-design-extract-census.md:417 docs/90-agent/judgements/2026-11-26-design-extract-census.md:420。

2026-11-27 先後：等 design-32（試跑）通過。

2026-11-27 判決：[2026-11-26-design-extract-census](../judgements/2026-11-26-design-extract-census.md)（docs/90-agent/judgements/2026-11-26-design-extract-census.md）

2026-11-27 使用者四題的答案（2026-11-26T16:41:46.945Z 回答，四題都是 decision: 照 pick:；判決（docs/90-agent/judgements/2026-11-26-design-extract-census.md）的原始讀取在 `.fankeel/build/task-20261126T155600/workflow-ask-1.result.json`，19 位 reader 的回報）： - 第 1 題（最大一疊 368 條等沒人讀的規則怎麼留）：依「什麼時候用得到」分四類。只在某個使用時刻才用得到的（例如刪除、等待、搜尋）寫成場景卡，也就是一張只講那個時刻的短規則單，流程走到那一步才帶上；每張畫面都適用的，只把確實缺的補進現有 10 份規則檔（畫設計稿時會自動讀到）；只講單一零件（按鈕、彈窗、表格）的，留在參考檔（放在資料夾裡、不會自動讀到）；不是設計規則的和已決定不收的，標成排除。 - 第 2 題（規則主要幫畫設計稿時提醒該做的決定，還是讓做出來的零件行為正確）：主要幫畫設計稿；只講單一零件的規則留在參考檔，等寫程式做到那個零件時再查。 - 第 3 題（場景卡總共規劃 14 張，11 月 26 日那次評估建議先寫 4 張試）：先寫搜尋與篩選、就地編輯與儲存、等待與結果回饋、刪除這類收不回的動作。 - 第 4 題（和現有規則相反、還沒定案的 9 條）：先照現有規則，新說法列在來源去向表上標「待決」，之後逐條定。

2026-11-27 需求數字（docs/90-agent/judgements/2026-11-26-design-extract-census.md:265-288）：需求最大的 5 張 form-entry 67、browse-data 45、checkout-billing 38、auth 19、settings 12，共 181 條，占 342 的 53%，在 saas.md 已經有家：Forms 從 `skills/fankeel-design/rules/saas.md:28` 起、Data tables 從 :14 起、Sign-in 從 :43 起、Settings and billing 從 :62 起（checkout 另有 `skills/fankeel-design/rules/landing.md:21`）。直接寫卡會出現兩個家，所以第一批改挑沒有家的 4 張，搬 saas.md 留到試跑通過後。ui-guide 最大的一類是每張畫面都適用的 142 條，只補確實缺的，不把 universal.md 養大。4 張卡光 designmotionhq 就超過 12 行上限（31、23、22、22）。

2026-11-27 補記：第 3 題的 4 張是先寫來試的（11 月 26 日那次評估的建議）；第 4 題的例子是「送出後按鈕要不要變成不能按」。

## 要做的
- skills/fankeel-design/rules/saas.md — Data tables（:14、:124）、Forms（:28、:138）、Sign-in and accounts（:43、:153）、Settings and billing（:62、:172）四節的 Draw 與 Review 規則搬出，只留指向卡片的一行。
- skills/fankeel-design/scenes/form-entry.md（新檔） — saas.md Forms 兩段的規則。
- skills/fankeel-design/scenes/browse-data.md（新檔） — saas.md Data tables 兩段的規則。
- skills/fankeel-design/scenes/auth.md（新檔） — saas.md Sign-in and accounts 兩段的規則。
- skills/fankeel-design/scenes/settings.md（新檔） — saas.md Settings and billing 兩段的規則。
- lib/designtraits.js — nature saas 自動帶上這四張卡，非 SaaS 專案流程表填了 form-entry 等場景詞時也帶上。
- tests/design-rules-saas.test.js — 釘住的條數（:16 的 168）改成搬後的數，加一條比對 SaaS 專案的 design-traits 輸出搬前搬後讀到的規則行相同。
- tests/designtraits.test.js — 加一條：非 SaaS 專案流程表填了 form-entry 時，輸出帶 form-entry 卡、讀得到表單規則。

## 驗收
- measure: count-lines skills/fankeel-design/rules/saas.md < 150
- user: docs/90-agent/todo/design-25.md 「saas.md 四節｜鎖在 SaaS」

## 不算完成
- skip: tests/design-rules-saas.test.js
- skip: tests/designtraits.test.js
- touch: skills/fankeel-design/rules/universal.md

驗收改過：2026-11-29 改成三段驗收
