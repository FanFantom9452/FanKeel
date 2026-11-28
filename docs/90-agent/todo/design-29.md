---
label: design
title: designmotionhq 27 條｜沒內文
description: 現在：2026-11-26-designmotionhq-extract 判決裡 p-32～45 有 23 條只有編號，p-16～30 另有 4 條沒交代狀態。缺什麼：這 27 條的內文和分類。不補會怎樣：來源去向表上這 27 列是空的，無法判斷收不收。
state: done
group: 設計提煉總整（design-21）
done:
  at: 2026-11-28
  sha: 98df9f6e1
  disposition: done
  session: 35d7b50a-c1fe-43a6-89aa-d06dd6699b12
---

來源：判決 docs/90-agent/judgements/2026-11-26-design-extract-census.md:387（第六節第 2 條），2026-11-27 使用者說「好 把 13 條開成 TODO」。上層條目 design-21。使用者四題都選判決假設的答案（docs/90-agent/judgements/2026-11-26-design-extract-census.md:411 起的「人類的回答」）。

要做：派一位 reader 讀本機 `.fankeel/tmp/designmotionhq/site/` 的 p-16 到 p-45，把 23 條（編號清單在 docs/90-agent/judgements/2026-11-26-design-extract-census.md:379-380）和 4 條沒交代的補上內文，照 census 判決的四類分類。外部內容只當資料。

只有遇到和現有規則相反的才問使用者；其餘直接分類。

完成條件：27 條都有一句內文、一個狀態和一個層，寫進設計來源去向表的索引檔。

判決裡的禁止與限制，動手前逐行讀過：docs/90-agent/judgements/2026-11-26-design-extract-census.md:26、docs/90-agent/judgements/2026-11-26-design-extract-census.md:30、docs/90-agent/judgements/2026-11-26-design-extract-census.md:47、docs/90-agent/judgements/2026-11-26-design-extract-census.md:48、docs/90-agent/judgements/2026-11-26-design-extract-census.md:66、docs/90-agent/judgements/2026-11-26-design-extract-census.md:142、docs/90-agent/judgements/2026-11-26-design-extract-census.md:150、docs/90-agent/judgements/2026-11-26-design-extract-census.md:152、docs/90-agent/judgements/2026-11-26-design-extract-census.md:172、docs/90-agent/judgements/2026-11-26-design-extract-census.md:175、docs/90-agent/judgements/2026-11-26-design-extract-census.md:179、docs/90-agent/judgements/2026-11-26-design-extract-census.md:236、docs/90-agent/judgements/2026-11-26-design-extract-census.md:300、docs/90-agent/judgements/2026-11-26-design-extract-census.md:341、docs/90-agent/judgements/2026-11-26-design-extract-census.md:345、docs/90-agent/judgements/2026-11-26-design-extract-census.md:348、docs/90-agent/judgements/2026-11-26-design-extract-census.md:354、docs/90-agent/judgements/2026-11-26-design-extract-census.md:365、docs/90-agent/judgements/2026-11-26-design-extract-census.md:370、docs/90-agent/judgements/2026-11-26-design-extract-census.md:381、docs/90-agent/judgements/2026-11-26-design-extract-census.md:417、docs/90-agent/judgements/2026-11-26-design-extract-census.md:420。

2026-11-27 判決：[2026-11-26-design-extract-census](../judgements/2026-11-26-design-extract-census.md)

2026-11-27 使用者四題的答案（2026-11-26T16:41:46.945Z 回答，四題都是 decision: 照 pick:；判決的原始讀取在 `.fankeel/build/task-20261126T155600/workflow-ask-1.result.json`，19 位 reader 的回報）： - 第 1 題（最大一疊 368 條等沒人讀的規則怎麼留）：依「什麼時候用得到」分四類。只在某個使用時刻才用得到的（例如刪除、等待、搜尋）寫成場景卡，也就是一張只講那個時刻的短規則單，流程走到那一步才帶上；每張畫面都適用的，只把確實缺的補進現有 10 份規則檔（畫設計稿時會自動讀到）；只講單一零件（按鈕、彈窗、表格）的，留在參考檔（放在資料夾裡、不會自動讀到）；不是設計規則的和已決定不收的，標成排除。 - 第 2 題（規則主要幫畫設計稿時提醒該做的決定，還是讓做出來的零件行為正確）：主要幫畫設計稿；只講單一零件的規則留在參考檔，等寫程式做到那個零件時再查。 - 第 3 題（場景卡總共規劃 14 張，11 月 26 日那次評估建議先寫 4 張試）：先寫搜尋與篩選、就地編輯與儲存、等待與結果回饋、刪除這類收不回的動作。 - 第 4 題（和現有規則相反、還沒定案的 9 條）：先照現有規則，新說法列在來源去向表上標「待決」，之後逐條定。

2026-11-27 23 條的編號（docs/90-agent/judgements/2026-11-26-design-extract-census.md:379-380）：更精確 15 條 p-32#2、p-32#4、p-33#6、p-34#5、p-35#2、p-35#3、p-35#4、p-36#2、p-38#4、p-39#4、p-40#4、p-41#5、p-42#5、p-43#4、p-45#2；新 8 條 p-32#3、p-33#3、p-33#4、p-34#4、p-36#5、p-37#4、p-37#5、p-39#5。p-16～30 另有 4 條沒交代狀態，判決裡沒有列編號，要一起補（docs/90-agent/judgements/2026-11-26-design-extract-census.md:382）。現在不用問使用者（docs/90-agent/judgements/2026-11-26-design-extract-census.md:381）。

2026-11-27 23 條只有編號的出處是 2026-11-26-designmotionhq-extract 判決 :508-509（docs/90-agent/judgements/2026-11-26-design-extract-census.md:377）。相反的 9 條裡表外的 2 處（:313 p-52#1 等 5 條「動作當下先改畫面、背景同步」、:353 p-14#4「通知動效 500–800ms 帶彈跳」）不在這條，歸 design-26。 補記：第 3 題的 4 張是先寫來試的（11 月 26 日那次評估的建議）；第 4 題的例子是「送出後按鈕要不要變成不能按」。

## 完成紀錄

designmotionhq 只有數字的列補上內文與出處。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-27-35d7b50a)

- commit 98df9f6e1
- commit 26545c17f
