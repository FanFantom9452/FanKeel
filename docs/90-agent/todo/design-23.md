---
label: design
title: 設計來源去向表｜沒畫
description: 現在：前端設計提煉的去向只寫在兩份判決的文字裡，2026-11-26-designmotionhq-extract 第五節的 513 條沒有機器可讀的清單。缺什麼：一份索引檔（每條有 id、來源、狀態、層、觸發條件）和一頁可依來源、層、狀態篩選的 HTML。不補會怎樣：下一次提煉又要派十幾位 reader 重比一次。
state: done
group: 設計提煉總整（design-21）
done:
  at: 2026-11-28
  sha: 3954a9daa
  disposition: done
  session: 35d7b50a-c1fe-43a6-89aa-d06dd6699b12
---

來源：判決 docs/90-agent/judgements/2026-11-26-design-extract-census.md:386（第六節第 1 條），2026-11-27 使用者說「好 把 13 條開成 TODO」。上層條目 design-21。使用者四題都選判決假設的答案（docs/90-agent/judgements/2026-11-26-design-extract-census.md:411 起的「人類的回答」）。

要做：把判決第五節的 513 條和 census 判決第一節的來源總表（docs/90-agent/judgements/2026-11-26-design-extract-census.md:213 起）轉成一份索引檔，再畫一頁 HTML。狀態分已收進（寫 path:line）、當參考、排除（附原因）、待決、沒讀到。

索引檔只當常設索引，不拿來產生 rules/*.md（判決 pick，docs/90-agent/judgements/2026-11-26-design-extract-census.md:128 起）。

相反的 9 條標「待決」，畫面先照現有規則（使用者第 4 題）。

完成條件：索引檔列出 513 條加 ui-guide 368 條、uxerflow、ux_dose 的每一條；HTML 能依來源、層、狀態篩選；一條測試確認索引檔每列都有狀態欄。

判決裡的禁止與限制，動手前逐行讀過：docs/90-agent/judgements/2026-11-26-design-extract-census.md:26、docs/90-agent/judgements/2026-11-26-design-extract-census.md:30、docs/90-agent/judgements/2026-11-26-design-extract-census.md:47、docs/90-agent/judgements/2026-11-26-design-extract-census.md:66、docs/90-agent/judgements/2026-11-26-design-extract-census.md:142、docs/90-agent/judgements/2026-11-26-design-extract-census.md:150、docs/90-agent/judgements/2026-11-26-design-extract-census.md:152、docs/90-agent/judgements/2026-11-26-design-extract-census.md:172、docs/90-agent/judgements/2026-11-26-design-extract-census.md:175、docs/90-agent/judgements/2026-11-26-design-extract-census.md:179、docs/90-agent/judgements/2026-11-26-design-extract-census.md:236、docs/90-agent/judgements/2026-11-26-design-extract-census.md:300、docs/90-agent/judgements/2026-11-26-design-extract-census.md:341、docs/90-agent/judgements/2026-11-26-design-extract-census.md:345、docs/90-agent/judgements/2026-11-26-design-extract-census.md:348、docs/90-agent/judgements/2026-11-26-design-extract-census.md:354、docs/90-agent/judgements/2026-11-26-design-extract-census.md:365、docs/90-agent/judgements/2026-11-26-design-extract-census.md:370、docs/90-agent/judgements/2026-11-26-design-extract-census.md:381、docs/90-agent/judgements/2026-11-26-design-extract-census.md:417、docs/90-agent/judgements/2026-11-26-design-extract-census.md:420。

2026-11-27 判決：[2026-11-26-design-extract-census](../judgements/2026-11-26-design-extract-census.md)

2026-11-27 使用者四題的答案（2026-11-26T16:41:46.945Z 回答，四題都是 decision: 照 pick:；判決的原始讀取在 `.fankeel/build/task-20261126T155600/workflow-ask-1.result.json`，19 位 reader 的回報）： - 第 1 題（最大一疊 368 條等沒人讀的規則怎麼留）：依「什麼時候用得到」分四類。只在某個使用時刻才用得到的（例如刪除、等待、搜尋）寫成場景卡，也就是一張只講那個時刻的短規則單，流程走到那一步才帶上；每張畫面都適用的，只把確實缺的補進現有 10 份規則檔（畫設計稿時會自動讀到）；只講單一零件（按鈕、彈窗、表格）的，留在參考檔（放在資料夾裡、不會自動讀到）；不是設計規則的和已決定不收的，標成排除。 - 第 2 題（規則主要幫畫設計稿時提醒該做的決定，還是讓做出來的零件行為正確）：主要幫畫設計稿；只講單一零件的規則留在參考檔，等寫程式做到那個零件時再查。 - 第 3 題（場景卡總共規劃 14 張，11 月 26 日那次評估建議先寫 4 張試）：先寫搜尋與篩選、就地編輯與儲存、等待與結果回饋、刪除這類收不回的動作。 - 第 4 題（和現有規則相反、還沒定案的 9 條）：先照現有規則，新說法列在來源去向表上標「待決」，之後逐條定。

2026-11-27 索引的每一列照 docs/90-agent/judgements/2026-11-26-design-extract-census.md:213-238 原表抄進來，不重新數：rules 10 檔 712 行 485 條（Draw 271、Review 214）；@ux_snacks 368 條（184 則讀 183、線上 7 則沒抓、沒有載入點）；2026-11-09 選的四個主題模組被改案排除；@uxerflow 40 則可用、AI 對話類待決、37 則先痛點與風格庫排除；@ux_dose 62 則、缺 4 則（行高 1.4–1.6、全寬按鈕、短訊息、60-30-10）；@janm_ux 0 條排除；designmotionhq 513 條（新 214、更精確 167、重複 128、4 條沒交代）全部未落地、不收 12 列；影片畫面 482 張只開 125 張；71 個設計 skill 5 個已收進、66 個排除；Open Design 3 條；catalog include 96、exclude 72；2026-11-03 SaaS 判決 4 條進 operate；2026-11-09 SaaS 規則 Draw 84、Review 84；2026-11-10 依專案性質 3 檔；anthropics/skills 4 件做法待決；2026-11-12、11-24、11-25 流程判決部分已收進；impeccable 4.11.1 與 taste-skill 2.5.1 當參考；UX Engine 沒讀到（不採九分法，可逆動作用復原不用確認框）；brief 沒列的 6 個來源與 13 份判決沒讀到（歸 design-34）。舊來源分到新分類的條數照 docs/90-agent/judgements/2026-11-26-design-extract-census.md:239-289。

2026-11-27 補記：第 3 題的 4 張是先寫來試的（11 月 26 日那次評估的建議）；第 4 題的例子是「送出後按鈕要不要變成不能按」。

## 完成紀錄

design-sources.md 一張表列出每個設計來源讀了沒、幾條、寫進哪裡，另有一頁可篩選。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-27-35d7b50a)

- commit 3954a9daa
- commit e31554509
- commit 71030306a
