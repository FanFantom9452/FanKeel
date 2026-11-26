---
label: tune
title: tune done｜巢狀請求整頁回滾
description: 現在：`done <id>` 只拿單一請求的 before 快照比對，兩個請求的區塊巢狀（r-0091 m-ask-foot、r-0092 m-ask 含 m-ask-report 與 m-ask-q1..q4）且一個 agent 一次改兩處時，done r-0091 把 m-ask 的改動當區塊外而拒絕並整頁寫回，done r-0092 再比對已還原的頁面，印出 only m-ask changed 的假通過。缺什麼：done 沒有一次檢查多個 id 區塊聯集的方式，也沒擋掉同檔還有別的已接請求未結就回滾。不補會怎樣：使用者的修改被靜默抹掉卻顯示完成，只能手動重產頁面。
state: done
done:
  at: 2026-11-26
  sha: c911c0feb
  disposition: done
  session: 3d70308b-ebda-4f6c-91b8-aa67dfe2def8
---

來源：design, task-20261124T130719, scripts/tune.js:508（回寫在 :511）
要做成：done 接受多個 id 並檢查它們區塊的聯集；或同檔有其他已接未結請求時拒絕會回滾的 done。單獨 done 回滾過的頁面不得再印 done。tests/ 加兩個巢狀請求的測試，斷言既不整頁回滾也不誤報完成。
完成條件：同一頁兩個巢狀區塊的已接請求，編輯一次，用一次 done 結清且頁面保留編輯；單獨 done 其中一個不再對已還原的頁面印 done；新測試通過。

## 完成紀錄

tune done 一次收多個 id，驗證失敗時只把失敗的區塊寫回 before。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-26-3d70308b)

- commit c911c0feb
