---
label: design
title: 相反的 9 條規則｜待決
description: 現在：designmotionhq 有 9 條和現有規則相反（例如送出後按鈕要不要停用、等待回饋的秒數），畫面先照現有規則。缺什麼：使用者逐條定案。不補會怎樣：來源去向表一直留著 9 條待決，新做法也進不來。
state: done
group: 設計提煉總整（design-21）
done:
  at: 2026-11-28
  sha: b4ee587d5
  disposition: done
  session: 35d7b50a-c1fe-43a6-89aa-d06dd6699b12
---

來源：判決 docs/90-agent/judgements/2026-11-26-design-extract-census.md:393（第六節第 8 條），2026-11-27 使用者說「好 把 13 條開成 TODO」。上層條目 design-21。使用者四題都選判決假設的答案（docs/90-agent/judgements/2026-11-26-design-extract-census.md:411 起的「人類的回答」）。

要做：照 census 判決第五節的表（docs/90-agent/judgements/2026-11-26-design-extract-census.md:359 起）逐條問使用者；定案後改寫現有行，或在索引標排除。9 條裡有 3 條對上的只是參考檔 ui-guide.md，不用改 rules。

完成條件：9 條每條都有使用者的決定，寫進索引檔；選新說法的那幾條，rules 對應行已改並附來源標籤。

判決裡的禁止與限制，動手前逐行讀過：docs/90-agent/judgements/2026-11-26-design-extract-census.md:26、docs/90-agent/judgements/2026-11-26-design-extract-census.md:30、docs/90-agent/judgements/2026-11-26-design-extract-census.md:47、docs/90-agent/judgements/2026-11-26-design-extract-census.md:66、docs/90-agent/judgements/2026-11-26-design-extract-census.md:142、docs/90-agent/judgements/2026-11-26-design-extract-census.md:150、docs/90-agent/judgements/2026-11-26-design-extract-census.md:152、docs/90-agent/judgements/2026-11-26-design-extract-census.md:172、docs/90-agent/judgements/2026-11-26-design-extract-census.md:175、docs/90-agent/judgements/2026-11-26-design-extract-census.md:179、docs/90-agent/judgements/2026-11-26-design-extract-census.md:236、docs/90-agent/judgements/2026-11-26-design-extract-census.md:300、docs/90-agent/judgements/2026-11-26-design-extract-census.md:341、docs/90-agent/judgements/2026-11-26-design-extract-census.md:345、docs/90-agent/judgements/2026-11-26-design-extract-census.md:348、docs/90-agent/judgements/2026-11-26-design-extract-census.md:354、docs/90-agent/judgements/2026-11-26-design-extract-census.md:365、docs/90-agent/judgements/2026-11-26-design-extract-census.md:370、docs/90-agent/judgements/2026-11-26-design-extract-census.md:381、docs/90-agent/judgements/2026-11-26-design-extract-census.md:417、docs/90-agent/judgements/2026-11-26-design-extract-census.md:420。

2026-11-27 相關：design-24、design-27 寫規則時這 9 條先照現有規則。

2026-11-27 判決：[2026-11-26-design-extract-census](../judgements/2026-11-26-design-extract-census.md)

2026-11-27 使用者四題的答案（2026-11-26T16:41:46.945Z 回答，四題都是 decision: 照 pick:；判決的原始讀取在 `.fankeel/build/task-20261126T155600/workflow-ask-1.result.json`，19 位 reader 的回報）： - 第 1 題（最大一疊 368 條等沒人讀的規則怎麼留）：依「什麼時候用得到」分四類。只在某個使用時刻才用得到的（例如刪除、等待、搜尋）寫成場景卡，也就是一張只講那個時刻的短規則單，流程走到那一步才帶上；每張畫面都適用的，只把確實缺的補進現有 10 份規則檔（畫設計稿時會自動讀到）；只講單一零件（按鈕、彈窗、表格）的，留在參考檔（放在資料夾裡、不會自動讀到）；不是設計規則的和已決定不收的，標成排除。 - 第 2 題（規則主要幫畫設計稿時提醒該做的決定，還是讓做出來的零件行為正確）：主要幫畫設計稿；只講單一零件的規則留在參考檔，等寫程式做到那個零件時再查。 - 第 3 題（場景卡總共規劃 14 張，11 月 26 日那次評估建議先寫 4 張試）：先寫搜尋與篩選、就地編輯與儲存、等待與結果回饋、刪除這類收不回的動作。 - 第 4 題（和現有規則相反、還沒定案的 9 條）：先照現有規則，新說法列在來源去向表上標「待決」，之後逐條定。

2026-11-27 9 條的內容（docs/90-agent/judgements/2026-11-26-design-extract-census.md:363-373）： - :521 p-05#4：新來源說請求中用忙碌態、不停用；現有 `skills/fankeel-design/rules/data-extremes.md:31` 請求中停用。問：送出後按鈕要變成不能按，還是保持可按但顯示忙碌、重複按不重送？ - :522 p-04#4：選取跨頁保留；現有 `skills/fankeel-design/rules/saas.md:20` 換頁清除。問：表格勾選後換頁，勾選要留著還是清掉？ - :523 p-28#2：骨架超過 300ms、轉圈 3 秒內、進度條 3 秒以上；現有 `skills/fankeel-design/rules/universal.md:23` 以 1 秒與 10 秒分界。問：等待回饋用哪一組秒數？ - :524 p-03#5、p-14#3：滑過約 80ms、按下 100ms 內；現有 design-guide 第 112 行 150–250ms、`skills/fankeel-design/rules/mobile-web.md:28` 100–160ms。問：滑過與按下的反應要不要比現在短？ - :528 p-43#1：主元素約為內文兩倍；現有 `skills/fankeel-design/rules/operate.md:28` 1.3 倍。問：最大的數字或標題要內文的 2 倍還是 1.3 倍？ - :532 p-03#3：狀態用灰圖示不用彩色膠囊；`docs/90-agent/reference/ui-guide.md:133` 方向相反（參考檔）。問：狀態標示用彩色膠囊還是灰圖示？ - :533 p-62#3：FAQ 可多開；`docs/90-agent/reference/ui-guide.md:276` 單開（參考檔）。問：FAQ 一次只開一題，還是可以同時開多題？ - :313 p-52#1 等 5 條：動作當下先改畫面、背景同步；`docs/90-agent/reference/ui-guide.md:303` 方向相反（參考檔）。問：可逆的小動作要不要先改畫面再等伺服器？ - :353 p-14#4：通知動效可到 500–800ms 並帶彈跳；現有 design-guide 第 112 行的短轉場。問：通知類動效可以例外拉長嗎？ （行號 :521 等指 2026-11-26-designmotionhq-extract 判決；判官讀過原表與原行，現有規則那一欄 reader 抽查 9 處都相符，docs/90-agent/judgements/2026-11-26-design-extract-census.md:375。）

2026-11-27 補記：第 3 題的 4 張是先寫來試的（11 月 26 日那次評估的建議）；第 4 題的例子是「送出後按鈕要不要變成不能按」。

2026-11-27 2026-11-27 判決：[2026-11-26-nine-contrary-rules.md](../judgements/2026-11-26-nine-contrary-rules.md) 9 條都判了（1 改新、1 分場景、1 只改參考檔、6 照舊），落地開成 design-35。

## 完成紀錄

相反的 9 條照判決定案，實作已落地，見「design｜相反 9 條照判決落地」。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-27-35d7b50a)

- commit b4ee587d5
- commit 7777b0c77
