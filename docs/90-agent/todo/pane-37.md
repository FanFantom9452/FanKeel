---
label: pane
title: Pane 總覽｜改版沒先給人看
description: 現在：Station v3 任務（task-20261127T011637，11-27 的 c308268a3、70a4ba669、2f9698864、d48fac483）把 Pane overview 改成照 `mockup-F6.html` 的文字列（`hooks/pane-svg.ts`、`hooks/pane-status.ts`），原本的關卡倒數環、ctx／5h／7d、花費、TODO 環等圖形改掉了；設計表 `design-2.md` 原本寫的是「保留順序」。缺什麼：使用者 11-28 說「PANE 怎麼就自己重新設計了，我還沒跟上，上個版本不是好好的，我不是說盡量視覺化嗎」；改版前沒有單獨讓使用者看 Pane 的圖，「盡量視覺化」這句也沒記在任何判決、TODO 或 memory。不補會怎樣：Pane 一直是使用者不認可的樣子，下次改畫面又在沒看圖的情況下動手。
state: ready
---

來源：使用者 2026-11-28 在 TODO 全表盤點（task-20261127T172551）的 survey gate 前打斷，原話：「PANE 怎麼就 自己重新設計了 我還沒跟上的感覺诶 上個版本不是好好的 我不是說盡量視覺化嗎 怎麼改成這樣 這個任務作」。
改動出處：docs/99-archive/2026-11-27-station-v3-design.md:95-99（§7 Pane overview，照 mockup-F6.html 的文字列）；.fankeel/build/task-20261127T011637/design-2.md:85-90（Pane 區塊表寫「保留順序；每塊都有 › 點進對應分頁」）；mockup-F6 只有 render reviewer 的 ship（.fankeel/build/2026-11-27-station-redesign/mockup-review-F6.md），design-2.md 沒有使用者針對 Pane 圖的原話。上一版：c308268a3^ 的 hooks/pane-svg.ts。
要做成：先把上一版與現在的 Pane overview 並排畫給使用者看，問要還原、合併還是重畫，再照答案改；「盡量視覺化」寫進設計規則或 memory，下次改畫面前先給圖再問。
完成條件：Pane 回到使用者認可的視覺化方向；改設計前先給使用者看圖再問。
