---
label: verify
title: 專案 lint｜verify 前先跑
description: 現在：fankeel 不檢查使用者專案自己的程式碼規則，只有 commit.format 與敏感字表。缺什麼：profile 宣告一條專案 lint 指令，verify 在 reviewer 之前跑。不補會怎樣：專案禁用的寫法只能靠 reviewer 的模型判斷擋。
state: watch
link: skills/fankeel-verify/SKILL.md
group: 專案 lint 的開放條件
timing: if: 第一次有專案自訂的程式碼規則（禁用寫法、目錄分離）漏過 reviewer、到 land 後才被發現而重做
stamp: 2026-11-13
---

來源：docs/90-agent/judgements/2026-11-13-ai-engineer-summit-2026.md:204,267。研討會 SpaceX SI「逆信任金字塔」第一層：用確定性的硬規則（例：禁用某寫法、目錄強制分離）先擋，模型後判。判官原判「交給各專案自己的 linter」，但這是「交給外部工具」型的判定；依使用者 2026-11-09 定的長期方向（fankeel 長成整套工具），2026-11-13 使用者要求記成待辦。

做法（判官給的形狀）：profile 新增一個鍵（例 verify.lint），值是一條專案自己的 lint 指令；verify 站在派對手審查員之前跑它，非零結束就把輸出列進 brief，不讓 reviewer 重判同一件事。fankeel 不內建規則、不加依賴，只負責「在對的時機跑、把結果交給對的人」。

為何是 watch：目前沒有痛點紀錄（沒有一次因專案規則漏網而重做的事故）。出現第一次就轉 ready。2026-10-29 nightly 判決同型的 fankeel stays out 寫在整套方向之前，重開時一併重看。

完成條件：在一個設了 verify.lint 的測試專案裡，植入一個違規檔，verify 的 brief 必須在 reviewer 被派出之前就列出該 lint 的失敗輸出並指出檔名；未設 verify.lint 的專案，verify 的行為與現在逐字相同（既有 verify 測試全綠）。
