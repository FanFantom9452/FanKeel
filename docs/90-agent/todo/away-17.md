---
label: away
title: build⇄verify 來回｜待盤點
description: 現在：plan-gate 交接後 task-20261126T160536 被 verify 退回 build 兩次，gate 擋下第二次自動回答。缺什麼：沒有跨任務盤點哪些任務來回超過路線設計、build 自審漏了什麼。不補會怎樣：同樣漏檢反覆發生，away 時卡在 gate 等人。
state: done
done:
  at: 2026-11-28
  sha: eb39a6a31
  disposition: done
  session: 35d7b50a-c1fe-43a6-89aa-d06dd6699b12
---

來源：task-20261126T160536（gate 圖真實測試四問題，2026-11-27）。plan-gate 交接後 verify 退回 build 兩次。第 1 輪：source.test.js 因 design.md:5 的 upstream 行而紅，且 gate.board 沒有 render fixture。第 2 輪：render reviewer 發現 412 寬的 gate board 被裁；build 第 2 輪沒有派 render reviewer。hooks/gate.js 拒絕在同一階段自動回答第二次 Back to Build，任務暫停到使用者回來。紀錄：docs/90-agent/records/task-20261126T160536/（verify.md、verify-2.md、build-2.md）。相關已完成條目：docs/90-agent/todo/review-2.md、build-22.md、away-8.md。
應變成：跨任務（records + registry）盤點 away／handover 後 build→verify→build 超過路線設計次數的任務，查 build 自審為何漏掉 verify 抓到的問題，並提具體改法，例如畫面有變時 build review 必須派 render reviewer、verify 新增的檢查併入 build review。
完成條件：列出這類任務清單，附次數與每次退回漏掉的檢查；且至少有一項 build review 規則的修改已落地或已另開 TODO。

## 完成紀錄

build 與 verify 來回的任務列成紀錄，並開了一條 build review 規則的 TODO。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-27-35d7b50a)

- commit eb39a6a31
