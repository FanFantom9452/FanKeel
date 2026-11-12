---
label: audit
title: record show 卡片路徑缺測試
description: record show 輸出 card 路徑的行沒有測試
state: done
link: scripts/record.js
done:
  at: 2026-11-13
  sha: 2be556a
  disposition: done
  session: dc55dfdb-fa31-4c10-971d-632ddfeb99de
---

來源：2026-11-12 TODO 大批次的 audit（session 605f7e5a）。record.js 的 show 輸出卡片路徑那一行（約第 752 行）沒有任何測試覆蓋，改壞不會紅。要做：補測試。
完成條件：測試斷言 show 的輸出含 card.md 路徑，把該行刪掉時測試轉紅。
