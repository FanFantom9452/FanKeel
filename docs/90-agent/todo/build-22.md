---
label: build
title: build review｜漏兩項檢查
description: 現在：build 的 review 只看 diff，兩次漏掉 registry 過期與省略號沒 title。缺什麼：把這兩項寫進 review。不補會怎樣：verify 一再把同類問題退回 build。
state: done
done:
  at: 2026-11-26
  sha: c53f8cb42
  disposition: done
  session: efc6564f-8d50-4ed5-9c9a-24662f271bd2
---

來源：TODO 全表盤點第五輪（task-20261124T130719）verify 第二次退回 build 時，`task.js stage build` 要求寫出 verify 抓到、build 的 review 卻漏掉的事，並把那項檢查加進 review。build 第三輪（`docs/90-agent/records/task-20261124T130719/build-3.md`）寫出了兩項，但沒改 skill，因為改 skills 要跑整套快測，留給使用者決定。

漏掉的兩項：
1. 技能頁的行號被 `docs-moved.js` 刷新後，`skills/registry.json` 存的還是舊字，`tests/stage-registry.test.js` 會紅。build 的 review 只看 diff，沒有人在 docs-moved 之後重跑這支測試，也沒重跑 `node scripts/stage-registry.js`。
2. 有 `truncate` 的 span 沒加 `title`：stress 大字時文字被省略號切掉，觸控裝置上沒地方看全文。review 範本 Part 3 只查 412 寬的 crumbs，沒查「被省略號切掉的文字是否留有完整內容」。這次是 `station-ui/src/components/MobileSession.tsx` 的專案名稱 span 與 m-gate-peek 問題 span；同一類的舊問題還有 `Mobile.tsx` 的 `ScopeChip`。

要做的：
- `skills/fankeel-build/SKILL.md` 的 per-task review（或 reviewer brief）加兩條：碰過 `skills/*/SKILL.md` 或跑過 `docs-moved.js` 的 task，重跑 `stage-registry.js` 和 `tests/stage-registry.test.js`；新增或改動的 `truncate`／`text-ellipsis`／`line-clamp` 元素要有 `title`，或改成可換行。
- 第二條能寫成 probe 的話更好：`lib/probes/a11y.js` 已經有 `cutNoTitle`，讓 build 的 render 在 stress 下也跑它。

完成條件：`skills/fankeel-build/SKILL.md` 寫有這兩項檢查，而且有一支測試釘住它們（一支新的 tests 檔讀到這兩句）；或者 build 的 render 在 stress 下會跑 `cutNoTitle`，並且讓 review 結果轉成 fix。

## 驗收證據

2026-11-30 實跑輸出（build-22.txt，29 行）：

```text
$ node --test tests/stage-registry.test.js
TAP version 13
# Subtest: skills/registry.json is exactly what regenerating it produces
ok 1 - skills/registry.json is exactly what regenerating it produces
  ---
  duration_ms: 10.4356
  type: 'test'
  ...
# Subtest: every stage fits its own budget, and the set is the canonical seven
ok 2 - every stage fits its own budget, and the set is the canonical seven
  ---
  duration_ms: 5.3849
  type: 'test'
  ...
# Subtest: a part over its cap actually fails the check it exists for
ok 3 - a part over its cap actually fails the check it exists for
  ---
  duration_ms: 3.934
  type: 'test'
  ...
1..3
# tests 3
# suites 0
# pass 3
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 121.5215
```

## 完成紀錄

build skill 寫進了重跑 stage-registry 與檢查切字有沒有留 title 這兩項，並有測試讀到這兩句。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-25-efc6564f)

- commit c53f8cb42
