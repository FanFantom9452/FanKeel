---
label: design
title: 場景卡前 4 張｜沒寫
description: 現在：`skills/fankeel-design/` 下沒有場景卡，mockup 每個 rules 模組派一位 reviewer。缺什麼：search-filter、edit-save、wait-feedback、destructive 四張卡，以及所有場景卡合派一位 reviewer。不補會怎樣：搜尋、就地編輯、等待、刪除這四個時刻畫設計稿時沒有成塊的規則。
state: done
group: 設計提煉總整（design-21）
timing: after: design-31
stamp: 2026-11-27
done:
  at: 2026-11-28
  sha: b3ef33254
  disposition: done
  session: 35d7b50a-c1fe-43a6-89aa-d06dd6699b12
---

來源：判決 docs/90-agent/judgements/2026-11-26-design-extract-census.md:390（第六節第 5 條），2026-11-27 使用者說「好 把 13 條開成 TODO」。上層條目 design-21。使用者四題都選判決假設的答案（docs/90-agent/judgements/2026-11-26-design-extract-census.md:411 起的「人類的回答」）。

要做：等流程表 scenes 欄落地後寫四張卡（使用者第 3 題選這四張）。每張 Draw 最多 12 行、Review 最多 8 行；超出的在索引標「參考：超出上限」；挑選順序是兩個以上來源都講的、可驗證的、現有模組沒有的；禁止句保留否定；Review 只收可驗證的。

`agents/fankeel-mockup.md` 的每模組一位 reviewer 改成所有場景卡合派一位，不是一張一位。只講單一零件的規則不寫進卡片（使用者第 2 題）。

相反的 9 條在逐條定案前照現有規則寫（使用者第 4 題）。

完成條件：四張卡存在、每行有來源標籤、行數在上限內，由流程表 scenes 欄的測試釘住；mockup 對一份帶四個場景的 design.md 只多派一位 reviewer。

判決裡的禁止與限制，動手前逐行讀過：docs/90-agent/judgements/2026-11-26-design-extract-census.md:26、docs/90-agent/judgements/2026-11-26-design-extract-census.md:30、docs/90-agent/judgements/2026-11-26-design-extract-census.md:47、docs/90-agent/judgements/2026-11-26-design-extract-census.md:66、docs/90-agent/judgements/2026-11-26-design-extract-census.md:142、docs/90-agent/judgements/2026-11-26-design-extract-census.md:150、docs/90-agent/judgements/2026-11-26-design-extract-census.md:152、docs/90-agent/judgements/2026-11-26-design-extract-census.md:172、docs/90-agent/judgements/2026-11-26-design-extract-census.md:175、docs/90-agent/judgements/2026-11-26-design-extract-census.md:179、docs/90-agent/judgements/2026-11-26-design-extract-census.md:236、docs/90-agent/judgements/2026-11-26-design-extract-census.md:300、docs/90-agent/judgements/2026-11-26-design-extract-census.md:341、docs/90-agent/judgements/2026-11-26-design-extract-census.md:345、docs/90-agent/judgements/2026-11-26-design-extract-census.md:348、docs/90-agent/judgements/2026-11-26-design-extract-census.md:354、docs/90-agent/judgements/2026-11-26-design-extract-census.md:365、docs/90-agent/judgements/2026-11-26-design-extract-census.md:370、docs/90-agent/judgements/2026-11-26-design-extract-census.md:381、docs/90-agent/judgements/2026-11-26-design-extract-census.md:417、docs/90-agent/judgements/2026-11-26-design-extract-census.md:420。

2026-11-27 先後：等 design-31（流程表 scenes 欄）落地。

2026-11-27 判決：[2026-11-26-design-extract-census](../judgements/2026-11-26-design-extract-census.md)

2026-11-27 使用者四題的答案（2026-11-26T16:41:46.945Z 回答，四題都是 decision: 照 pick:；判決的原始讀取在 `.fankeel/build/task-20261126T155600/workflow-ask-1.result.json`，19 位 reader 的回報）： - 第 1 題（最大一疊 368 條等沒人讀的規則怎麼留）：依「什麼時候用得到」分四類。只在某個使用時刻才用得到的（例如刪除、等待、搜尋）寫成場景卡，也就是一張只講那個時刻的短規則單，流程走到那一步才帶上；每張畫面都適用的，只把確實缺的補進現有 10 份規則檔（畫設計稿時會自動讀到）；只講單一零件（按鈕、彈窗、表格）的，留在參考檔（放在資料夾裡、不會自動讀到）；不是設計規則的和已決定不收的，標成排除。 - 第 2 題（規則主要幫畫設計稿時提醒該做的決定，還是讓做出來的零件行為正確）：主要幫畫設計稿；只講單一零件的規則留在參考檔，等寫程式做到那個零件時再查。 - 第 3 題（場景卡總共規劃 14 張，11 月 26 日那次評估建議先寫 4 張試）：先寫搜尋與篩選、就地編輯與儲存、等待與結果回饋、刪除這類收不回的動作。 - 第 4 題（和現有規則相反、還沒定案的 9 條）：先照現有規則，新說法列在來源去向表上標「待決」，之後逐條定。

2026-11-27 場景詞表（docs/90-agent/judgements/2026-11-26-design-extract-census.md:313-331，14 個詞加 none，一次定下；沒有卡片的詞照樣可以填，只是不載入任何東西，填的次數拿來決定下一張寫哪張）： - first-run：第一次進來、清單是空的、要系統權限；kind: onboarding 推得。 - auth：登入、註冊、驗證碼、重設密碼；kind: sign-in、sign-up 推得。 - form-entry：填 3 個以上欄位、選日期或範圍、分步精靈。 - search-filter：在很多項目裡找一個；kind: integrations 推得。 - browse-data：掃描或比較多列資料、看圖表；kind: dashboard 推得。 - edit-save：就地改值、拖放、靠自動儲存。 - destructive：刪除、取消方案、批次處理、送出後收不回。 - wait-feedback：動作要等伺服器、流程以成功或失敗收尾。 - checkout-billing：收錢、顯示將扣多少、帳單。 - settings：改偏好、開關、主題、密度。 - upload：選檔或拖檔上傳。 - ai-stream：畫面有模型即時生成的文字。 - collab：兩人以上同時看或改同一份東西。 - overlay：要開第二層容器。它是唯一長得像元件的詞；第二題若選零件規則它才搬走（使用者沒選，所以留著）。 - none：這條流程沒有以上任何時刻。 觸發條件照抄 2026-11-26-designmotionhq-extract 判決 :173-186。pricing 與 phone-home 不推任何場景，screen-jobs 已經管它們（docs/90-agent/judgements/2026-11-26-design-extract-census.md:333）。 卡片規則（docs/90-agent/judgements/2026-11-26-design-extract-census.md:351-357）：每張 Draw 最多 12 行、Review 最多 8 行，沿用 2026-11-26-designmotionhq-extract 判決 :163；一條流程碰 4 個場景最多多 80 行，SaaS 專案現在載 433 行。超過上限的留在索引標「參考：超出上限」；挑選順序是兩個以上來源都講的、可驗證的、現有模組沒有的；禁止句保留否定；Review 行只收可驗證的；畫完後所有載入的場景卡合派一位 reviewer，不是一張一位；卡片內容由使用者在來源去向表上逐類選定，再由 lint 第 5 條的測試釘住。 這四張的詞與觸發見上表的 search-filter、edit-save、wait-feedback、destructive 四列。scenes 與 nature:、kind:、## Use 並存，詞表不合併（docs/90-agent/judgements/2026-11-26-design-extract-census.md:335-341）。mockup 那一行是 `agents/fankeel-mockup.md:220`。lint 第 5 條的測試要釘住卡片清單、每張的行數上限，以及每行結尾的來源標籤（docs/90-agent/judgements/2026-11-26-design-extract-census.md:349）。

2026-11-27 scenes 欄本身與 5 條 lint 由 design-31 做，這條不重做；那 5 條是：每列 scenes 不能空、只能是詞表詞（逗號分隔）或 none，放 `lib/plantasks.js:946-958`；步驟字眼提醒；kind: 推導提醒；`design-traits.js --scene` 未知詞報錯以 1 結束，放 `scripts/design-traits.js:15-19` 旁、不學 nature: 靜默丟掉（`lib/designtraits.js:15`）；卡片清單測試。每條都要能寫成會失敗的測試（docs/90-agent/judgements/2026-11-26-design-extract-census.md:343-349）。nature: 寫在 users.md、講整個產品、survey 時寫一次，不動；kind: 不動、只多單向推導；## Use 維持自由文字，不新增區塊、不多問使用者；欄位說明放步驟檔不放 SKILL.md（docs/90-agent/judgements/2026-11-26-design-extract-census.md:335-341）。 補記：第 3 題的 4 張是先寫來試的（11 月 26 日那次評估的建議）；第 4 題的例子是「送出後按鈕要不要變成不能按」。

## 完成紀錄

搜尋篩選、編輯儲存、等待回饋、刪除四張場景卡寫好，每行帶來源標籤，有測試釘住。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-27-35d7b50a)

- commit b3ef33254
