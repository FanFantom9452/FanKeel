---
label: guard
title: profile 讀取失敗時硬停失效
description: 守門鉤子讀 profile 丟例外時，預答硬停全部略過
state: done
done:
  at: 2026-11-10
  sha: 2e1ca391a
  disposition: done
  session: d5f2863c-5018-46fd-97cc-986b32035bff
---

來源：2026-11-10 TODO 全表盤點的 build 收尾。 hooks/guard.js 第 164 至 168 行把讀 profile 與 preanswerHit 放在同一個 try，例外時 hit 為 null，等於預答硬停失效。需要把讀規則失敗與判斷分開，讀不到規則時仍套內建四類硬停。完成條件：模擬 profileFor 丟例外時，push 指令仍被硬停，測試在移除此處理後轉紅。
