---
label: sessions
title: sessions｜Stop 提醒誤算錯誤
description: 現在：--breakdowns 把 system 行 hookErrors 陣列的每一項都算 hook 錯誤，Trovara 試跑一週數到 20 筆，全是 fankeel 自己 Stop hook 的提醒（開頭「fankeel: <stage> is open and nothing in the background will wake this session」），真正的 hook 錯誤是 0。缺什麼：沒有把 fankeel 自己的 Stop 提醒分開計或排除。不補會怎樣：報告欄位寫 20，會讓人以為別的 repo 上 hook 崩了 20 次，量具失真。
state: done
done:
  at: 2026-11-27
  sha: 656c026ae
  disposition: done
  session: d6c0d3de-5efe-476e-b96c-26443c430ed2
---

來源：task-20261126T085711 land，group I notes 第 3 項（docs/90-agent/plans/2026-11-26-todo-patrol-i-reports-notes.md），`scripts/sessions.js:25`（四種類別的定義與 hookErrors 計數處）
要做成：hookErrors 計數時，內容以「fankeel: 」開頭且含「nothing in the background will wake this session」的項目，另計成獨立一欄（或排除），不進 hookErrors；真正的 hook 錯誤照舊計入。
完成條件：測試用一份 fixture，內含一行 fankeel Stop 提醒的 system 行和一行真正的 hook 錯誤，--breakdowns 的 hookErrors 為 1，Stop 提醒另計為 1 或不計。

## 完成紀錄

sessions.js 把 Stop 提醒和 hook 錯誤分開算。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-26-d6c0d3de)

- commit 656c026ae
