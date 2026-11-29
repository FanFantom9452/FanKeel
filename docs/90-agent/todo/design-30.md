---
label: design
title: designmotionhq 畫面｜未看
description: 現在：designmotionhq 的 482 張影片畫面只開過 125 張。缺什麼：另外 357 張要嘛補看，要嘛在來源去向表上標「未看」。不補會怎樣：總表會讓人以為那 31 支影片都讀完了。
state: watch
group: 設計提煉總整（design-21）
timing: if: design-32 試跑完
stamp: 2026-11-27
accept: 416a0ed2cf9491967d137ecb7f6b9ef7a5c966d90f6feba12e76fb4d5d0495fb
---

來源：判決 docs/90-agent/judgements/2026-11-26-design-extract-census.md:388（第六節第 3 條），2026-11-27 使用者說「好 把 13 條開成 TODO」。上層條目 design-21。使用者四題都選判決假設的答案（docs/90-agent/judgements/2026-11-26-design-extract-census.md:411 起的「人類的回答」）。

要做：先在來源去向表上把 357 張標成「未看」；網站文章已有同一批做法的文字版，所以補看排在後面，等場景卡試跑完再決定要不要看。畫面在 `.fankeel/tmp/designmotionhq/frames/`。


判決裡的禁止與限制，動手前逐行讀過：docs/90-agent/judgements/2026-11-26-design-extract-census.md:26、 docs/90-agent/judgements/2026-11-26-design-extract-census.md:30、 docs/90-agent/judgements/2026-11-26-design-extract-census.md:47、 docs/90-agent/judgements/2026-11-26-design-extract-census.md:48、 docs/90-agent/judgements/2026-11-26-design-extract-census.md:66、 docs/90-agent/judgements/2026-11-26-design-extract-census.md:142、 docs/90-agent/judgements/2026-11-26-design-extract-census.md:150、 docs/90-agent/judgements/2026-11-26-design-extract-census.md:152、 docs/90-agent/judgements/2026-11-26-design-extract-census.md:172、 docs/90-agent/judgements/2026-11-26-design-extract-census.md:175、 docs/90-agent/judgements/2026-11-26-design-extract-census.md:179、 docs/90-agent/judgements/2026-11-26-design-extract-census.md:236、 docs/90-agent/judgements/2026-11-26-design-extract-census.md:300、 docs/90-agent/judgements/2026-11-26-design-extract-census.md:341、 docs/90-agent/judgements/2026-11-26-design-extract-census.md:345、 docs/90-agent/judgements/2026-11-26-design-extract-census.md:348、 docs/90-agent/judgements/2026-11-26-design-extract-census.md:354、 docs/90-agent/judgements/2026-11-26-design-extract-census.md:365、 docs/90-agent/judgements/2026-11-26-design-extract-census.md:370、 docs/90-agent/judgements/2026-11-26-design-extract-census.md:381、 docs/90-agent/judgements/2026-11-26-design-extract-census.md:417、 docs/90-agent/judgements/2026-11-26-design-extract-census.md:420。

2026-11-27 判決：[2026-11-26-design-extract-census](../judgements/2026-11-26-design-extract-census.md) [docs/90-agent/judgements/2026-11-26-design-extract-census.md]

2026-11-27 使用者四題的答案（2026-11-26T16:41:46.945Z 回答，四題都是 decision: 照 pick:；判決的原始讀取在 `.fankeel/build/task-20261126T155600/workflow-ask-1.result.json`，19 位 reader 的回報）： - 第 1 題（最大一疊 368 條等沒人讀的規則怎麼留）：依「什麼時候用得到」分四類。只在某個使用時刻才用得到的（例如刪除、等待、搜尋）寫成場景卡，也就是一張只講那個時刻的短規則單，流程走到那一步才帶上；每張畫面都適用的，只把確實缺的補進現有 10 份規則檔（畫設計稿時會自動讀到）；只講單一零件（按鈕、彈窗、表格）的，留在參考檔（放在資料夾裡、不會自動讀到）；不是設計規則的和已決定不收的，標成排除。 - 第 2 題（規則主要幫畫設計稿時提醒該做的決定，還是讓做出來的零件行為正確）：主要幫畫設計稿；只講單一零件的規則留在參考檔，等寫程式做到那個零件時再查。 - 第 3 題（場景卡總共規劃 14 張，11 月 26 日那次評估建議先寫 4 張試）：先寫搜尋與篩選、就地編輯與儲存、等待與結果回饋、刪除這類收不回的動作。 - 第 4 題（和現有規則相反、還沒定案的 9 條）：先照現有規則，新說法列在來源去向表上標「待決」，之後逐條定。 [docs/90-agent/judgements/2026-11-26-design-extract-census.md]

2026-11-27 補記：第 3 題的 4 張是先寫來試的（11 月 26 日那次評估的建議）；第 4 題的例子是「送出後按鈕要不要變成不能按」。

## 要做的
- docs/90-agent/reference/design-sources/build.js — S-dmhq-frames 那列把 357 張沒開的畫面標成「未看」；補看排在場景卡試跑之後，補看了就把新做法分類寫進索引檔

## 驗收
- measure: count-matches 未看 docs/90-agent/reference/design-sources/build.js >= 1

## 不算完成
- skip: tests/design-sources.test.js
- touch: docs/90-agent/judgements/2026-11-26-design-extract-census.md

驗收改過：2026-11-29 改成三段驗收
