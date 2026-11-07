---
label: skills
title: 主 skill 瘦身詳細設計
description: 依 2026-11-04 slim-core-concepts judgement 逐條決定哪些規則改由程式碼承載，作為 architectural 任務；目標是把主 skill 從 44100 上限再往 30000 壓
state: ready
link: skills/fankeel/SKILL.md
---

來源：skills-6（skill-slim 計畫在 tests/skill-size.test.js 把 skills/fankeel/SKILL.md 的上限釘在量到的 44100，原定的 30000 沒達成，保留清單約 31.4k、Subagents 段約 9.3k，再壓就得刪保留下來的規則）。2026-11-07 第二輪 TODO 盤點的 survey gate 上，使用者裁定「另開詳細設計任務」，舊條目因此關閉。要變成：一個 architectural 任務，從 docs/90-agent/judgements/2026-11-04-slim-core-concepts.md 逐條讀過每條規則與它現有的程式碼載體，決定哪些規則可以改由程式碼（lib/stages.js 的注入、script 的檢查或拒絕、測試）承載而從主 skill 拿掉，哪些段落可以拆到 reference；每一條都要在設計裡有「搬／留」的結論與理由。做法是先走 survey、design，產出設計文件，再依設計 plan 與 build，不在這一條裡直接刪字。完成標準：設計文件對 judgement 的每條規則都有處置；採納的搬移落地後 tests/skill-size.test.js 的上限降到新量到的位元組數，且被搬走的規則在程式碼或測試裡仍有載體。
