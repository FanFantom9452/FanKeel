---
status: current
last_verified: 2026-11-04
source_of_truth: distilled on 2026-11-04 from interface-design, build-dashboard, better-layout, refactoring-ui, taste-skill references/app-screens.md and impeccable reference/operate.md; see docs/90-agent/judgements/2026-11-04-design-skills-survey.md and docs/90-agent/plans/2026-11-04-design-rule-modules-design.md
---

# operate — rules for dense app screens

Loaded by a mockup when `scripts/design-traits.js` returns `operate`, after the guide. The guide's Type rules for CJK text win over every line here; this module sets no line-height, letter-spacing or font size.

## Draw

- Before any pixel, write down who opens this screen, the verb they came to finish and how it should feel; then list at least five words from the product's own territory, five colours that occur in that world, one element only this product could have, and the three obvious defaults you mean to avoid. [interface-design]
- For each component you add, be able to say why its hierarchy, palette, depth, surface step and spacing unit fit that intent; a choice you cannot justify is a default. [interface-design]
- Spacing sits on a 4px base: dense screens step by 4, roomier pages by 8. [interface-design]
- Take every gap from one scale (4, 8, 16, 24, 32, 48, 64) and never an in-between value. [refactoring-ui]
- Separate groups by at least twice the gap used inside a group, so 8 inside means 16 or more between; reach for space before a background, and for a background before a rule. [better-layout]
- Spend colour roughly 60/30/10: a neutral ground, one secondary tone, about a tenth for the accent; colour marks status, action and data, never decoration. [interface-design]
- On a dark surface draw borders as white at low opacity, around rgba(255,255,255,0.06) to 0.12 with 0.08 as the default, rather than a solid hex, and build depth from about three ground steps; hover changes the ground and never adds a shadow. A light surface takes a little more. [interface-design] [designmotionhq]
- Elevation uses a handful of fixed shadow steps, lowest for raised controls, middle for dropdowns, highest for modals; each step stacks a tight contact shadow and a wide soft one (e.g. 0 1px 2px with 0 8px 24px), the wide layer's blur growing step by step, about 2, 12 and 32px; each layer takes one step and no shadow is invented ad hoc. [refactoring-ui] [designmotionhq]
- Fill the screen with plausible figures in their units, real labels and the product's name, and stage one state worth seeing, such as a raised alert, a degraded service or a filter that matched nothing; no placeholder tiles. [impeccable]
- Draw every interactive control in seven states: default, hover, focus, active, disabled, loading and error. [impeccable]
- Loading keeps the final layout and swaps each value for a grey block of its real size; no spinner sits over the data and nothing jumps when data lands. [impeccable]
- An empty section keeps its frame and header and says in one sentence what will appear there and how to put it there. [impeccable]
- A menu or dropdown whose ancestor clips overflow is drawn as a dialog, a popover or a fixed-position layer so it is never cut off. [impeccable]
- Controls in title and filter rows stand 28 to 40px tall. [taste]
- Put 2 to 4 headline figures in the KPI row, laid out with repeat(auto-fit, minmax(200px, 1fr)), then 1 to 3 charts, then an optional detail table. [build-dashboard]
- When one figure answers the screen's question, make it at least 1.3 times its sibling figures and let nothing else on the screen be larger. [taste]
- Colour a delta by whether the change is good or bad for that metric, not by whether it rose or fell; a zero or incomparable change is grey. [taste]
- Give each chart one hue and 3 to 5 faint gridlines or none; a single series needs no legend. [taste]
- Use a doughnut only for fewer than 6 slices, and turn a bar chart horizontal once it has more than 8 categories. [build-dashboard]
- Single-line table rows are 36 to 53px tall, with numbers right-aligned and no zebra stripes. [taste]
- A real zero prints as a zero, a missing value as a small grey dash, and a failed block shows its own error in one sentence with when the data was last good and a Retry. [taste]
- Offer at most 4 options at any one decision point, one primary button per view, and no more than 5 top-level navigation items. [impeccable]
- Once a view has more than 3 secondary actions, fold the rest into a menu. [better-layout]
- Size data to the page: under 1,000 rows may sit inline; up to 100,000 is aggregated before it arrives; over 100,000 never reaches the front end. [build-dashboard]
- Keep a line chart under 500 points per series, a bar chart under 50 categories and a scatter at 1,000 points or fewer; a table shows 100 to 200 rows and then pages. [build-dashboard]

## Review

- Does every margin, padding and gap on the page measure a multiple of 4px, with dense regions on 4 and roomy ones on 8? [interface-design]
- Is every spacing value one of 4, 8, 16, 24, 32, 48 or 64? [refactoring-ui]
- Is the gap between neighbouring groups at least twice the gap between items inside each group? [better-layout]
- Does accent colour cover about a tenth of the screen or less, used only on status, action or data? [interface-design]
- In dark mode, are borders low-opacity white rather than a solid grey hex? [interface-design]
- Do the page's shadows come from a few fixed levels, with modals higher than dropdowns and dropdowns higher than cards? [refactoring-ui]
- Does every figure carry a unit and a believable value, and does the screen show at least one state other than all-is-well? [impeccable]
- For each button, input and select, are the hover, focus, active, disabled, loading and error states styled? [impeccable]
- Is loading shown as grey blocks in the final layout rather than a centred spinner? [impeccable]
- Does every empty section keep its header and tell the user what goes there and how to add it? [impeccable]
- Does every opened menu or dropdown show in full, uncut by a scrolling or clipped parent? [impeccable]
- Are the controls in title and filter rows between 28 and 40px tall? [taste]
- Does the KPI row hold 2 to 4 figures? [build-dashboard]
- Is the answer figure at least 1.3 times its siblings and the largest number on the screen? [taste]
- Does a rise in errors, cost or latency show in the bad colour, and a zero change in grey? [taste]
- Does each chart use one hue and at most 5 gridlines? [taste]
- Does every doughnut have fewer than 6 slices, and every bar chart with more than 8 categories run horizontal? [build-dashboard]
- Are single-line table rows between 36 and 53px tall, with numbers right-aligned? [taste]
- Are zero, missing, loading and error each shown distinctly, with errors inside the block that failed? [taste]
- Does each view have exactly one primary button, at most 4 choices per decision and at most 5 top-level nav items? [impeccable]
- Are secondary actions beyond the third tucked into a menu? [better-layout]
- Does every table show 100 to 200 rows at most before paging, and is nothing over 100,000 rows loaded into the page? [build-dashboard]
- Does each line series stay under 500 points, each bar chart under 50 categories and each scatter at 1,000 points or fewer? [build-dashboard]
