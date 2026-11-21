---
label: render
title: 渲染審查｜量尺沒先給實作
description: 現在：render 探針的 44px、8px、412 與 1280 寬度規則只在驗收時才量，implementer 動工前不知道。缺什麼：頁面 task 的 brief 先寫進量尺，交回前自跑探針。不補會怎樣：同一類發現反覆退件，這次修正鏈吃掉 5 到 6.5 小時。
state: done
done:
  at: 2026-11-21
  sha: 294b1093a
  disposition: done
  session: feff56b7-4bed-4cdb-9176-2857e1ecd490
---

來源：判決 docs/90-agent/judgements/2026-11-20-neighbour-build-slow.md（task-20261119T031644，station 重新設計的 build）。

build 的 20.2 小時裡約 8.4 小時是修正輪，第一遍實作只約 6.8 小時。頁面類的組在 review 之外又被 render 退了 5 次（b4-1、b6-1 到 b6-3、h-fix1），J 的手機頁另外再修兩輪。24 條 render 發現裡有 18 條是同一類版面規則：
- 點擊目標不到 44px；
- 相鄰目標間距不到 8px；
- 412 與 1280 寬度下表格被裁或橫向捲動。
`.fankeel/build/task-20261119T031644/render-h-fix1-findings.md:5` 寫得最清楚：implementer 用了只對觸控裝置生效的寫法，探針卻在非行動模式下、412 與 1280 兩個寬度都量 44px。驗收的量尺沒有在動工前交到 implementer 手上。每退一次都要走一輪：確認 → 修 → commit → 重建渲染站 → 重拍。render 修正鏈合計約 5 到 6.5 小時。

應變成：頁面 task 的 implementer brief 寫進 render 探針的數字（44px、間距 8px、412 與 1280 兩個寬度，以及探針用什麼模式量），並要 implementer 交回前自己跑一次同一支探針。規則位置：`skills/fankeel-build/SKILL.md:457-470`。估計發現少一半，約省 2.5 到 3 小時。

相關條目（不重複）：渲染審查｜UI-TARS 還沒試成（render-2）、手機 /m 列｜列間距只有 4px（station-ui-11，是這類發現中的一條）。

完成條件：fankeel-build 給頁面 task 的 brief 帶上探針的量尺與自跑指令，有測試或 lint 驗證 brief 含這段；implementer 回傳附上探針結果。
