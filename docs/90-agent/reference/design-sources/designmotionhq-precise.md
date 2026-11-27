---
status: current
last_verified: 2026-11-28
source_of_truth: docs/90-agent/judgements/2026-11-26-designmotionhq-extract.md
---

# designmotionhq「更精確」逐條去處

[2026-11-26 designmotionhq 抽取判決](../../judgements/2026-11-26-designmotionhq-extract.md) 第 417–498 行「放回現有模組」裡標「精」的 41 條，每條一列：「已收進」寫規則現在所在的 `path:line`，「排除」與「未收」寫原因。場景段（:197–415）的「精」歸場景卡（design-24），只有編號的 15 條（:508）等補讀（design-29），都不在這張表。

這張表和 `tests/design-rules-contrary.test.js` 的 `PRECISE`、`EXCLUDED`、`DEFERRED` 逐列相同，測試會比對；改一邊就改另一邊。

| id | 去處 | 原因 |
|---|---|---|
| p-03#2 | 已收進 skills/fankeel-design/rules/operate.md:19 | 0.08 白邊為預設值 |
| p-36#1 | 已收進 skills/fankeel-design/rules/operate.md:20 | 陰影模糊約 2、12、32px |
| V-28#1 | 已收進 skills/fankeel-design/rules/operate.md:20 | 雙層陰影 0 1px 2px 加 0 8px 24px |
| V-28#5 | 已收進 skills/fankeel-design/rules/saas.md:107 | 暗模式凸起層可加 1px 較亮上邊 |
| p-53#1 | 排除 | its only counterpart is reference ui-guide.md, and gradients sit on few screens; stays reference |
| p-53#5 | 已收進 skills/fankeel-design/design-guide.md:95 | 漸層上的文字在最亮處量對比 |
| p-66#1 | 排除 | icon drawing (circle size, 24px grid, 2px stroke) is one component set; stays reference |
| p-69#1 | 已收進 skills/fankeel-design/design-guide.md:79 | token 以角色命名 |
| p-70#3 | 已收進 skills/fankeel-design/design-guide.md:80 | 灰色次要文字先查對比 |
| p-71#2 | 排除 | duplicate of operate.md grouping by space and design-guide.md "group with space and tone first" |
| p-72#2 | 已收進 skills/fankeel-design/design-guide.md:90 | 圓角尺 4、8、12、16、24px |
| p-74#4 | 排除 | its glow contradicts design-guide.md "no neon and no outer glow"; design-guide.md already says colour is never the only carrier |
| p-75#2 | 排除 | its 55% opacity description contradicts the same source p-70#3 on solid greys; one source contradicting itself |
| V-16#1 | 已收進 skills/fankeel-design/design-guide.md:57 | 用頁面真正載入的字型檢查 |
| V-16#3 | 排除 | the 40/700, 24/700, 18/400, 14/400 scale is read off one video frame with no source; design-guide.md caps families already |
| V-30#5 | 已收進 skills/fankeel-design/design-guide.md:84 | 灰階可偏主色約 4% |
| V-17#2 | 排除 | duplicate of design-guide.md "accent on one element per screen" |
| V-26#2 | 排除 | operate.md already folds secondary actions past the third into a menu |
| p-14#2 | 已收進 skills/fankeel-design/design-guide.md:112 | 250ms 進、約 150ms 出 |
| p-21#1 | 已收進 skills/fankeel-design/design-guide.md:112 | linear 只給轉圈與跑馬燈 |
| p-62#1 | 未收 | not written yet: group D had no Modify slot left under FILE_CAP, so motion.md:26 waits for a later round; the value is extract :459 |
| p-64#1 | 排除 | a card hover spec, one component (user answer 2); its 200ms already sits in the 150 to 250ms band |
| p-64#4 | 排除 | an image zoom inside one card, one component (user answer 2) |
| p-68#1 | 已收進 skills/fankeel-design/design-guide.md:116 | 滾動連動用 animation-timeline |
| V-05#3 | 排除 | a theme-toggle reveal, one component and decorative (user answer 2) |
| p-46#2 | 未收 | not written yet: group D had no Modify slot left under FILE_CAP, so a11y.md:13 waits for a later round; the value is extract :473 |
| V-13#5 | 已收進 skills/fankeel-design/rules/mobile-web.md:25 | 44px 觸控目標只在 pointer: coarse |
| V-13#6 | 已收進 skills/fankeel-design/rules/mobile-web.md:21 | 底部列下的內容留列高加 inset |
| p-29#2 | 排除 | the 40% / 56% figures are unverified, and mobile-web.md already forbids hiding primary destinations behind a hamburger |
| p-29#5 | 已收進 skills/fankeel-design/rules/saas.md:83 | 麵包屑只在層級超過兩層 |
| p-39#6 | 排除 | a segmented control under five tabs is one component; stays reference |
| p-73#3 | 已收進 skills/fankeel-design/rules/saas.md:108 | 暗模式強調色降飽和約 20% |
| p-73#5 | 排除 | duplicate of saas.md "one text colour used at different opacities for hierarchy" |
| V-01#3 | 已收進 skills/fankeel-design/rules/data-extremes.md:30 | RTL 下返回箭頭翻轉 |
| V-01#4 | 已收進 skills/fankeel-design/rules/data-extremes.md:21 | 數字日期貨幣交給 Intl |
| p-02#3 | 排除 | universal.md already ranks primary, secondary and text link; 90/10 is an unmeasured weight estimate |
| p-02#4 | 已收進 skills/fankeel-design/rules/landing.md:17 | 引言帶單位的成果 |
| p-02#5 | 已收進 skills/fankeel-design/rules/landing.md:19 | 一張產品圖加至多三個標註 |
| p-67#1 | 排除 | a fixed Hero, proof, pain, solution, CTA order differs from landing.md's order by visitor question; not more precise, another order |
| p-67#2 | 排除 | a 3-second read cannot be checked on a mockup |
| p-67#5 | 已收進 skills/fankeel-design/rules/landing.md:18 | 好處最多三項 |
