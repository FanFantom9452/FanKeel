---
label: audit
title: render.json 補四類格
description: verify 的真瀏覽器渲染缺任務卡分頁、流程圖、ERD 412 寬與淺色
state: done
link: .fankeel/render.json
done:
  at: 2026-11-13
  sha: 7099f356c
  disposition: done
---

來源：2026-11-12 TODO 大批次的 audit（session 605f7e5a）。.fankeel/render.json 沒有任務卡分頁、流程圖、412 px 寬的 ERD 與淺色主題的格，verify 因此只能用別的方式看，無法重拍這些畫面。要做：把這四類格補進 render.json。
完成條件：render.json 含這四類格，fankeel-render-reviewer 重拍後的處置是 ship。

2026-11-13 patrol D：四格已補進 `.fankeel/render.json`——`s-card`（任務卡分頁）、`docs-flow`（文件閱讀器裡 pipeline.md 的路線圖）、`f-gate-verify-schema-only-light`、`f-gate-verify-schema-only-412`（ERD 只看改到的表，含外鍵相連的表），`tests/render-json-cells.test.js` 守格的形狀。verify 的 fankeel-render-reviewer 重拍拿到 ship 後，verify 跑 `node scripts/todo.js done audit-6` 結案。

2026-11-13 重拍：`docs-flow`、`f-gate-verify-schema-only-light`、`f-gate-verify-schema-only-412` 三格判定 ship，四格的 `ready` 與 `act` 選擇器都對上活頁面。`s-card` 判定 recapture：fixture 有 11 個等待中的 gate，桌面寬度下「通知與 gate」面板自動展開，蓋住任務卡右半；面板的關閉鈕 `.fkx` 在桌面是 `display:none`，鈴鐺只切換 `fkOpen` 不設 `fk:shut`，所以有 gate 等待時桌面關不掉，格子的 `act` 也關不掉。要先決定桌面要不要能關，或讓這格換一個沒有等待 gate 的 fixture session。

## 驗收證據

2026-11-30 實跑輸出（audit-6.txt，47 行，末 40 行）：

```text
  ...
# Subtest: the cells of the pages the redesign took away are gone
ok 2 - the cells of the pages the redesign took away are gone
  ---
  duration_ms: 0.3806
  type: 'test'
  ...
# Subtest: the schema cells are gone with the ERD the gate page no longer draws
ok 3 - the schema cells are gone with the ERD the gate page no longer draws
  ---
  duration_ms: 1.1873
  type: 'test'
  ...
# Subtest: the settings-archive cells are gone with the archive step the 偏好 page does not have
ok 4 - the settings-archive cells are gone with the archive step the 偏好 page does not have
  ---
  duration_ms: 0.3002
  type: 'test'
  ...
# Subtest: render.json parses with the three 工作 tab cells
ok 5 - render.json parses with the three 工作 tab cells
  ---
  duration_ms: 0.9881
  type: 'test'
  ...
# Subtest: audit-9: the J plan tallies the drawn and generated diagrams the three pages hold
ok 6 - audit-9: the J plan tallies the drawn and generated diagrams the three pages hold
  ---
  duration_ms: 11.4563
  type: 'test'
  ...
1..6
# tests 6
# suites 0
# pass 6
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 94.8872
```

## 完成紀錄

四類格都補進 render.json，畫面審查重拍後四格都判定可以出。任務卡那格原本被通知面板蓋住，改成鈴鐺可以關面板後才拍得到。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-12-dc55dfdb)

- commit 4f8a14691
- commit 7099f356c
