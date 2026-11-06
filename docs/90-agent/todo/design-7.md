---
label: design
title: mockup 過 gate 前品質審查
description: 任務「渲染審查升級」的規格之一：fankeel-render-reviewer 看截圖做品質審查，每個前端任務強制跑，mockup gate 前再審一次
state: done
link: skills/fankeel-design/SKILL.md
done:
  at: 2026-11-07
  sha: 361829cea
  disposition: done
  session: 00d40354-f7b3-434a-bc0c-f9983af9ce01
---

任務「渲染審查升級」（architectural，route design,plan,build,verify,land，另起）的規格之一。來源：2026-11-04 Open Design 比對（docs/90-agent/reports/2026-11-04-open-design-compare.md 建議 4），參考 OD 的 design-critic。

使用者 11-04 已定：品質審查由 `fankeel-render-reviewer` 看截圖，不新增 agent；每個前端任務強制跑，mockup gate 前也審一次。審查結論 ship / polish / rework；polish 最多 5 個修正、套一次再查一次；rework 先問使用者；需求指定的外觀不能被反對。依據是 guide 與 exclude.json 57 條 review 規則。是否需要 `Ruling: render skipped` 逃生口已定：拿掉（見 render-gate）。

完成條件：下一個前端任務的 design.md gate 區塊有審查結論一行，且一個故意違反兩條 review 規則的 fixture mockup 被判成 polish 並點名那兩條。

相關：[判決](../judgements/2026-11-04-od-design-checks.md)、[瀏覽器研究](../../../.fankeel/build/task-20261104T042157/research-browser.md)、[動態內容研究](../../../.fankeel/build/task-20261104T042157/research-dynamic.md)、規格總條目 [render-gate](render-gate.md)。

## 完成紀錄

design 站在 gate 前先審 mockup. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-00d40354)

- commit 361829cea
- commit e0d053e57
