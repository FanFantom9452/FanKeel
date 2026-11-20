---
label: station-ui
title: 手機 /m 列｜列間距只有 4px
description: 現在：/m 的 m-away 與 m-away-long 兩列，`button.m-row` 之間的間距是 4px（`.m-rows` 的 gap）。 缺什麼：渲染審查的 a11y 探針要 8px，沒有照做。 不補會怎樣：審查會一直報 tap-spacing，手機上列與列容易點錯。
state: done
done:
  at: 2026-11-20
  sha: 555a483d0
  disposition: done
  session: 4496f155-b21c-4312-8c6e-6a26ca75ebf4
---

來源：build 階段, plan 2026-11-19-todo-patrol-2-c-ui-logic, task-20261119T011018, `station-ui/src/components/Mobile.css:28`（`.m-rows { gap: 4px; }`；`.m-row` 在 :72）
要做成：把 `button.m-row` 列之間的間距放到 8px，min-block-size 56px 不變。
完成條件：render 審查 m-away 與 m-away-long 兩列沒有 button.m-row 的 tap-spacing 發現。

## 完成紀錄

手機 /m 重做後列間距是 16px（Mobile.css .m-rows），render 審查對新手機頁回 ship. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-20-4496f155)

- commit 05a384550
- commit 555a483d0
