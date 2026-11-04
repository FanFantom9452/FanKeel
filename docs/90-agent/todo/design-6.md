---
label: design
title: 中文排版規則進 guide
description: design-guide Type 段補 CJK 三條（標題 line-height 1.3–1.4、內文 1.7–1.8、中文不加負字距），catalog notice.sources 補 open-design 授權；可加一條 lint
state: done
link: skills/fankeel-design/design-guide.md
done:
  at: 2026-11-04
  sha: fd35099b0f7f0c1bd512d5c8eedf3fc12e7cecf7
  disposition: done
---

來源：2026-11-04 使用者提供的 Open Design Agent Kit 比對（docs/90-agent/reports/2026-11-04-open-design-compare.md 建議 3）。本機核對 skills/fankeel-design/design-guide.md:58 只寫 line-height near 1.5，全檔沒有 CJK 規則，而 FanKeel 主要畫繁中畫面。

要做成：Type 段加三條，出處標 [open-design]，取自 craft/typography.md 的 CJK overrides；catalog/include.json 收三條、notice.sources 記 Apache-2.0 與版本。是否在 scripts/design-lint.js 加「含中文標題 line-height < 1.3 報錯」待裁決。

完成條件：guide 三條在、catalog 有對應三筆且帶授權；若做 lint，一個 fixture 標題 line-height 1.1 的中文 mockup 讓 design-lint 從 0 筆變 1 筆。
