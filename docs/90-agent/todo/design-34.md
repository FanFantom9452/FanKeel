---
label: design
title: 總表漏列的來源｜沒讀
description: 現在：census 判決的 brief 沒列 6 個來源和 13 份判決，只在 `docs/90-agent/reference/seen.md` 與 judgements 目錄看到檔名。缺什麼：在來源去向表上至少先列為「沒讀到」，再決定要不要讀。不補會怎樣：總表看起來完整，其實漏了一批。
state: done
group: 設計提煉總整（design-21）
done:
  at: 2026-11-28
  sha: 3954a9daa
  disposition: done
  session: 35d7b50a-c1fe-43a6-89aa-d06dd6699b12
---

來源：判決 docs/90-agent/judgements/2026-11-26-design-extract-census.md:398（第六節第 13 條），2026-11-27 使用者說「好 把 13 條開成 TODO」。上層條目 design-21。使用者四題都選判決假設的答案（docs/90-agent/judgements/2026-11-26-design-extract-census.md:411 起的「人類的回答」）。

要做：把 modern-web-guidance、astryx、diagram-design、designed-to-scale、shadcn/improve、homelab-diagram，以及 factory-v2-design-review、design-diverge-first、design-entry-gate、mockup-framework-lockin、self-drawn-brand-icons 等判決列進來源去向表，標「沒讀到」。全部先標「沒讀到」，要不要讀之後再決定；其中 astryx、modern-web-guidance 在 2026-11-25 已決定不裝，備註欄寫上那份判決。

完成條件：這 19 個來源都在索引檔有一列，狀態不是空的。

判決裡的禁止與限制，動手前逐行讀過：docs/90-agent/judgements/2026-11-26-design-extract-census.md:26、docs/90-agent/judgements/2026-11-26-design-extract-census.md:30、docs/90-agent/judgements/2026-11-26-design-extract-census.md:47、docs/90-agent/judgements/2026-11-26-design-extract-census.md:48、docs/90-agent/judgements/2026-11-26-design-extract-census.md:66、docs/90-agent/judgements/2026-11-26-design-extract-census.md:142、docs/90-agent/judgements/2026-11-26-design-extract-census.md:150、docs/90-agent/judgements/2026-11-26-design-extract-census.md:152、docs/90-agent/judgements/2026-11-26-design-extract-census.md:172、docs/90-agent/judgements/2026-11-26-design-extract-census.md:175、docs/90-agent/judgements/2026-11-26-design-extract-census.md:179、docs/90-agent/judgements/2026-11-26-design-extract-census.md:236、docs/90-agent/judgements/2026-11-26-design-extract-census.md:300、docs/90-agent/judgements/2026-11-26-design-extract-census.md:341、docs/90-agent/judgements/2026-11-26-design-extract-census.md:345、docs/90-agent/judgements/2026-11-26-design-extract-census.md:348、docs/90-agent/judgements/2026-11-26-design-extract-census.md:354、docs/90-agent/judgements/2026-11-26-design-extract-census.md:365、docs/90-agent/judgements/2026-11-26-design-extract-census.md:370、docs/90-agent/judgements/2026-11-26-design-extract-census.md:381、docs/90-agent/judgements/2026-11-26-design-extract-census.md:417、docs/90-agent/judgements/2026-11-26-design-extract-census.md:420。

2026-11-27 判決：[2026-11-26-design-extract-census](../judgements/2026-11-26-design-extract-census.md)

2026-11-27 使用者四題的答案（2026-11-26T16:41:46.945Z 回答，四題都是 decision: 照 pick:；判決的原始讀取在 `.fankeel/build/task-20261126T155600/workflow-ask-1.result.json`，19 位 reader 的回報）： - 第 1 題（最大一疊 368 條等沒人讀的規則怎麼留）：依「什麼時候用得到」分四類。只在某個使用時刻才用得到的（例如刪除、等待、搜尋）寫成場景卡，也就是一張只講那個時刻的短規則單，流程走到那一步才帶上；每張畫面都適用的，只把確實缺的補進現有 10 份規則檔（畫設計稿時會自動讀到）；只講單一零件（按鈕、彈窗、表格）的，留在參考檔（放在資料夾裡、不會自動讀到）；不是設計規則的和已決定不收的，標成排除。 - 第 2 題（規則主要幫畫設計稿時提醒該做的決定，還是讓做出來的零件行為正確）：主要幫畫設計稿；只講單一零件的規則留在參考檔，等寫程式做到那個零件時再查。 - 第 3 題（場景卡總共規劃 14 張，11 月 26 日那次評估建議先寫 4 張試）：先寫搜尋與篩選、就地編輯與儲存、等待與結果回饋、刪除這類收不回的動作。 - 第 4 題（和現有規則相反、還沒定案的 9 條）：先照現有規則，新說法列在來源去向表上標「待決」，之後逐條定。

2026-11-27 這 19 個來源是 6 個來源加 13 份判決；census 判決只點名 5 份判決（docs/90-agent/judgements/2026-11-26-design-extract-census.md:237），其餘 8 份從 `docs/90-agent/reference/seen.md` 與 judgements 目錄補齊（census 的出處是 seen.md 的 22-24、30、33、86 行）。判官的初步判斷是多數是圖表或流程，不是畫面規則；列進來之後要不要讀，另外決定。

2026-11-27 UX Engine 也標「沒讀到」：9 個 skill、4 個指令，本機沒有原始檔；不採它的九分法；它和 fankeel 立場不同的一條是 fankeel 可逆動作用復原、不用確認框（docs/90-agent/judgements/2026-11-26-design-extract-census.md:236）。2026-11-25 另定了不再加提問關卡（docs/90-agent/judgements/2026-11-26-design-extract-census.md:233），列這批來源時不新增提問。 補記：第 3 題的 4 張是先寫來試的（11 月 26 日那次評估的建議）；第 4 題的例子是「送出後按鈕要不要變成不能按」。

## 完成紀錄

總表漏列的來源補進設計來源表，每列標出讀了沒。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-27-35d7b50a)

- commit 3954a9daa
