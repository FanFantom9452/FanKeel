---
label: gate
title: gate 首次通過率｜等上線量
description: 現在：0.218.0 起 gate hook 把四行白話放進卡片、代送修好的題目，並在 intercepts 記每次放行。 缺什麼：還沒有真實的數字證明 gate 真的一次就過。 不補會怎樣：不知道這次改動有沒有把退件率壓下來，也就不知道要不要再修。
state: done
link: hooks/gate.js
group: gate 首次通過率
timing: if: 0.218.0 上線後累積 30 個 stage gate
stamp: 2026-11-13
done:
  at: 2026-11-14
  sha: 09fe9f8df
  disposition: done
  session: bcd92c3e-febb-44b6-9ab7-10719ceb032c
---

來源：2026-11-13 gate 一次寫對的設計（docs/99-archive/2026-11-13-gate-first-try-design.md 的成功標準）。上線後要量的是 0.218.0 上線後的頭 30 個連續 stage gate：跑 node scripts/sessions.js --intercepts --since <0.218.0 上線日>，等 stage gates 那一行到 30 時讀 first try 的數字；指令加總整段日期，所以超過 30 時加 --until <第 30 個 stage gate 那天> 切在那天，那天仍超過 30 就以 first try 的百分比換算 30 個裡的數量。
完成條件：上線後連續 30 個 stage gate 至少 24 個一次過（first try ≥ 24/30），用上面的指令量；未達就開一條修正條目。
量法的偏差：gate-pass 在題目問出去時就寫，不是答完才寫，所以同一題重問一次會記成兩筆 pass；同一 session 同一 stage 裡 hooks/gate.js 的任何 deny（away-hold、already-answered 這類跟格式無關的退件也算）都會被當成一次失敗；--since 會把更早的 deny 切掉，讓一筆其實不是第一次的 pass 看起來像一次過。重問與 --since 讓數字偏高，非格式的 deny 讓它偏低，所以 first try 的數字要當成偏高的估計來讀，未達或接近門檻時先用手對過那幾筆 intercepts，再決定要不要開修正條目。

## 完成紀錄

逐筆手對 8 筆退件，扣掉兩筆非格式退件是 24/30，達標。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-13-bcd92c3e)

- commit 09fe9f8df
- commit fdaa58022
