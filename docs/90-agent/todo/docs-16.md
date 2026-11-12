---
label: docs
title: 三頁補上本批新增的欄位
description: 本批新增 handoverAt、flows 缺口與 registry 檔案計數，三頁沒跟上
state: done
link: docs/90-agent/reference/drive.md
done:
  at: 2026-11-13
  sha: 6a2380f
  disposition: done
  session: dc55dfdb-fa31-4c10-971d-632ddfeb99de
---

來源：A 組（build-g1）、J 組（build-g38）與 E 組（build-g4）報告。drive.md 第 23 行附近沒提 drive 答交棒會寫 handoverAt；scripts/docs-health.js 沒有 flows 欄，docs-audit 已把 flows 計入 defects；registry.md 的「五個檔、第六個 EMITTED 名」計數在本批之前就過時。

要做成：三處各補上實際行為。

完成條件：drive.md 寫到 handoverAt，docs-health 輸出有 flows 欄，registry.md 的檔案計數與程式一致，docs-check 沒新發現。
