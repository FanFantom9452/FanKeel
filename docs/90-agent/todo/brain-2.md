---
label: brain
title: brain build 段改依站渲染
description: 把 brain agent 檔只屬於 build 的 commit 檔與 worktree 規則移到 renderBrainBrief，依 stage 只渲染給 build
state: done
link: lib/render.js
done:
  at: 2026-11-07
  sha: 8c1927d255ddbd9e5094723bcfeac7795ac07321
  disposition: done
---

## 來源

判決 docs/90-agent/judgements/2026-11-04-review-findings-pstack-compose.md 的 Summary「D 具體會改哪些檔」列出：`agents/fankeel-brain.md` 的 build 專段（:29、:36、:128-130、:138-140，commit 檔與 worktree 規則）只有 build 站用得到，卻每站都讀。skill 瘦身任務 task-20261104T121931 的 design 決定這次不納入，使用者選擇記成 TODO，見 `docs/99-archive/2026-11-04-skill-slim-design.md` 第 5 節「排序與外部依賴」。不納入的理由：build brief 離 `BRIEF_MAX` 最近，把段落搬進 brief 會吃掉餘裕，要先量過。

## 要變成什麼

只剩 `agents/fankeel-brain.md` 的 `## On a build stage` 那一條 commit 檔 bullet（約 1488 字元，commit 檔怎麼寫）還要改由 `lib/render.js` 的 `renderBrainBrief` 依 stage 渲染，只在 build 站的 brief 出現；搬完後 agent 檔只留各站通用的規則。

## 前提

動手前先量 build brief 現在離 9500 還有多少字元（`BRIEF_MAX`，`lib/render.js:841`）。餘裕不夠放那幾段時，先決定 brief 裡哪些可以縮，不要靠 `BRIEF_MAX` 的裁切把舊 context 擠掉。

## 怎樣算完成

- `agents/fankeel-brain.md` 不再含 build 專段（commit 檔那一條 bullet；worktree 規則已搬走）。
- `tests/brief.test.js` 的 build brief 仍 ≤ `BRIEF_MAX` 9500。
- 新測試證明 build 站的 brief 含那幾條規則，其他站（survey、design、plan、land 等）的 brief 不含。

2026-11-06：worktree 那一半已在 task 搬進 renderBrainBrief（tests/brief-build-rules.test.js）。commit 檔那一半沒搬：裸 build brief 實測 8151（含已搬三行），再加 1488 就超過 BRIEF_MAX 9500；要先縮短 brief 其他固定文字再搬。
