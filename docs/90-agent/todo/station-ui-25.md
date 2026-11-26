---
label: station-ui
title: 手機 /m 離開列｜大字下溢出
description: 現在：/m 的離開列 `.m-away-sum` 在一般字下 305、412 寬都過，但渲染審查 stress（字 2.5 倍）在兩個寬度都報 overflow page、overflow m-phone x、cutNoTitle b，哪個元素溢出沒查。 缺什麼：沒有找出大字下溢出的元素，也沒有修或記為豁免。 不補會怎樣：大字使用者的手機頁橫向溢出、內容被切掉，station-ui-10 只靠一般字截圖就結案。
state: done
done:
  at: 2026-11-27
  sha: 4656b3b3c
  disposition: done
  session: d6c0d3de-5efe-476e-b96c-26443c430ed2
---

來源：build/render, task-20261126T085711, docs/90-agent/reports/2026-11-26-patrol-shots.md:45（found 清單 :51）；樣式在 station-ui/src/components/Mobile.css:63
要做成：用 stress 跑 /m 找出溢出的元素（overflow page、overflow m-phone x、cutNoTitle b），修掉，或寫成有理由的豁免
完成條件：render reviewer 的 --stress 跑 /m 在 305 與 412 寬，不再報 overflow page / overflow m-phone x；或已寫下豁免並附理由

## 完成紀錄

/m 在 2.5 倍字級下換行不溢出。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-26-d6c0d3de)

- commit 51640ddc0
- commit 4656b3b3c
