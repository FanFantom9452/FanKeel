---
label: skills
title: SKILL 的 reference 頁要存在
description: SKILL.md 內寫到的 docs/90-agent/reference/*.md 路徑要逐一檢查存在，壞連結讓 skills-check 紅
state: ready
link: scripts/skills-check.js
stamp: 2026-11-06
---

來源：docs/90-agent/judgements/2026-11-05-slim-quality-away-stops-review.md。skill 瘦身把細節搬到 reference 頁，SKILL.md 只留指標；scripts/skills-check.js 與 lib/skills.js:81-115 目前不檢查指標指到的頁是否存在，搬錯或改名會靜默壞掉。

要做：skills-check 掃每個 SKILL.md 中出現的 docs/90-agent/reference/*.md 路徑，檔不存在就報錯。

涉及檔案：scripts/skills-check.js、lib/skills.js（81-115）、對應測試。

完成條件：所有被指到的 reference 路徑都能解析；有一條測試放入不存在的路徑時 skills-check 失敗。
