---
label: skills
title: 主 skill 壓到 30000 詳細設計
description: 主 skill 現為 44043 位元組，30000 目標做不到；詳細設計待討論
state: done
link: skills/fankeel/SKILL.md
done:
  at: 2026-11-07
  sha: 24ccd964e
  disposition: abandoned
---

來源：使用者說「先這樣 我們之後做詳細設計」。skill-slim 計畫在 tests/skill-size.test.js 把 skills/fankeel/SKILL.md 的上限釘在量到的 44100，而不是原定的 30000。保留清單約 31.4k、Subagents 段約 9.3k，要再往下壓就得刪掉保留下來的規則，所以需要先討論詳細設計：哪些規則可改由程式碼承載、哪些段落能拆出去。

證據：
- docs/90-agent/plans/2026-11-04-skill-slim.md Task 11 與 commit `5d889a58`（"fankeel skill keeps the procedure and the gates; its narrative lives in reference"）：Task 11 量到 44043 位元組，30000 目標未達成
- docs/90-agent/judgements/2026-11-04-slim-core-concepts.md（逐條列出每條規則的程式碼載體）

## 完成紀錄

使用者在 2026-11-07 的 survey gate 裁定另開詳細設計任務，這條決定條目因此由新的 Ready 條目 skills-8 取代，不再單獨留著。

- commit 24ccd964e
