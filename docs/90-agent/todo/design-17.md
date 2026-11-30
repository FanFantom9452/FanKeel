---
label: design
title: 設計階段與Mockup｜待討論
description: 現在：live session 繪製 MOCKUP 耗時很久，做出來也不一定完整。缺什麼：使用者看到其他人分享的想法，尚未與我們討論，design 階段沒有更完整的設計。不補會怎樣：mockup 持續又慢又不全，design 階段品質無法驗證。
state: done
done:
  at: 2026-11-14
  sha: 4694b7297
  disposition: done
  session: bcd92c3e-febb-44b6-9ab7-10719ceb032c
---

來源：使用者 2026-11-13 於 task-20261113T073612 期間提出。使用者之後要設計 DESIGN 階段更完整的設計；看到其他人分享一些想法，要先和我們討論再動工。目標：把那些想法納入討論，定下 design 階段（含 mockup 繪製的速度與完整度）的改法。相鄰項目：design-16（主題不同）。
完成條件：使用者與我們討論過那些想法，並定下 design 階段（含 mockup 繪製的速度與完整度）的改法，且寫成可驗證的設計。

## 2026-11-13 討論結論（task-20261113T135505）

判決：`docs/90-agent/judgements/2026-11-13-factory-v2-design-review.md`（1）、`docs/90-agent/judgements/2026-11-13-frontend-completeness-chain.md`（2）。使用者在兩份判決的 ask human 都選 Recommended，並在 design gate 選收工。

定下的改法（待另開任務實作）：

1. design.md 的流程表每列加編號與「看到什麼算完成」欄，列需求點名的每條流程（`skills/fankeel-design/SKILL.md:82-91`）。
2. render-reviewer 輸入加 design.md 流程表，在 design gate 前、build、verify 三處逐列走每條流程，卡住列入 `fix`（`agents/fankeel-render-reviewer.md:26-31,96-116`）；build 交審查帶 design.md（`skills/fankeel-build/SKILL.md:427-431`），verify 證據表每條流程一列（`skills/fankeel-verify/SKILL.md:265-270`）。
3. 借 UI／UX 審查三點併進 render-reviewer：品味寫 Notes 不擋、走查加「能返回或取消」欄、檢查文案一致與鍵盤操作。不另設 UI、UX 兩位審查；單次超過約 60 次 request 或漏抓種下的斷流程再拆。
4. 第二步：plan 的頁面 task 認領流程編號，lint 擋沒人認領的流程（`skills/fankeel-plan/SKILL.md:228-243`、`lib/plantasks.js:693-752`）。
5. 之後：首件先驗、其餘平行畫寫成規則（`skills/fankeel-design/SKILL.md:98,176-177`）；微調成本先量 17 個單塊微調再決定。
6. 不做：畫前手寫區塊清單（53 次整頁繪製 0 次因不完整重畫；94 則留言事先列得出的缺漏約 9 則）。

先調上限：`tests/skill-size.test.js` 四頁剩 plan 2、build 16、verify 103、design 127 bytes。
驗收：種一條斷流程的測試頁，審查回 `stuck:` 且 `ledger.js --render` 拒絕完成；plan 三條流程只認領兩條時 lint 印出第三條；三個有畫面的任務後，事先列得出的缺漏留言從 9／94 降到一半以下。

## 驗收證據

2026-11-30 實跑輸出（design-17.txt，29 行）：

```text
$ node --test tests/skill-size.test.js
TAP version 13
# Subtest: input-check --skills lists every stage skill with its size
ok 1 - input-check --skills lists every stage skill with its size
  ---
  duration_ms: 29.6521
  type: 'test'
  ...
# Subtest: every SKILL.md has its own byte cap, and none grows past it
ok 2 - every SKILL.md has its own byte cap, and none grows past it
  ---
  duration_ms: 7.6832
  type: 'test'
  ...
# Subtest: design step 3 lives in mockup.md, and SKILL.md points at it once
ok 3 - design step 3 lives in mockup.md, and SKILL.md points at it once
  ---
  duration_ms: 0.6477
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
# duration_ms 147.0531
```

## 完成紀錄

四步驟做完：流程表編號、render-reviewer 逐條走查、Flows 認領、skill 上限調整；效果另開觀察條目。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-13-bcd92c3e)

- commit ee5b0260b
- commit 0e3d6ac8b
- commit 4694b7297
- commit 26d863095
- commit 479223b2d
