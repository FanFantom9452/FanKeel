---
label: archive
title: 計畫歸檔｜有延後步驟沒例外
description: 現在：land.archivePlan 設 true 時規則要求直接歸檔計畫，Trovara 那次 land 卻因 Task 3 延後，自行判斷不歸檔。 缺什麼：計畫還有延後的親手做步驟時怎麼辦的明文規則，以及之後由誰歸檔。 不補會怎樣：每次各自判斷，計畫可能被當成已完成歸檔，或永遠沒人歸檔。
state: done
link: lib/stages.js
done:
  at: 2026-11-18
  sha: da28062f9
  disposition: done
  session: 5642cb2d-0ae2-409e-9d8b-726fa50e98c5
---

來源：2026-11-16 判官（fable）審 Trovara session（CLI 91d16f63，任務 task-20261116T002743「role-workbench 併回 main 並清殘留」，plugin 0.229.0）的收尾，判 B「部分偏離」；brief 與判官原文在 docs/90-agent/reports/2026-11-16-trovara-land-judgement.md。那次 plan gate 使用者選了交棒（之後全部走 Recommended），build 起每一題都由交棒代答，land 交給站 agent（stage.agents 含 land），profile 為 land.integration: merge、land.push: false、land.archivePlan: true。
現況：lib/stages.js 的 land 規則在 land.archivePlan=true 時寫「archived; the profile said so, no question」；skills/fankeel-land/SKILL.md 寫 true 或 cited 時不問就歸檔，沒有延後步驟的例外。Trovara 的 land 站 agent 寫「這是我的判斷，不是規則」，理由是計畫與 design 的 status 仍是 design-intent、Task 3 要照它走，歸檔會讓它被當成過去式；它在 gate 選項一寫了「計畫不歸檔」，交棒代答接受了。但追蹤 Task 3 的 TODO 完成條件沒寫「做完後歸檔計畫」，判官指出這樣手動做完後沒人會記得歸檔。
要決定：是否給 land.archivePlan 加例外——計畫中有因交棒延後、記進收工清單的親手做步驟時不歸檔，並強制把「計畫與 design 歸檔」寫進追蹤那步的 TODO 完成條件；或維持照 profile 歸檔，延後步驟改從 TODO 連到封存位置。
完成條件：規則文字（lib/stages.js 的 land when 條目與 fankeel-land skill）寫明所選做法；若選例外，有測試或 eval 顯示有延後步驟時 land 不歸檔，且新開或更新的 TODO 含歸檔條件。

## 完成紀錄

有延後親手步驟的計畫，land 時不歸檔，那一步的 TODO 帶 archive.js 的完成條件。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-18-5642cb2d)

- commit da28062f9
