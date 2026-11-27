---
status: current
last_verified: 2026-11-04
source_of_truth: distilled on 2026-11-04 from emilkowalski break-ui and its CATALOG.md, and impeccable reference/harden.md and onboard.md; see docs/90-agent/judgements/2026-11-04-design-skills-survey.md and docs/90-agent/plans/2026-11-04-design-rule-modules-design.md
---

# data-extremes — the worst data a page must survive, loaded for every full mockup

Loaded by every full mockup (a direction sketch skips it; see skills/fankeel-design/direction.md `## Sketch reading`), after the guide. It extends the guide's Operate line on longest and shortest values; the guide's Type rules for CJK text win over every line here.

## Draw

- A flex or grid child that holds text sets min-width: 0, so a long value wraps instead of pushing the layout wide. [break-ui]
- An email, URL, ID or long compound word has no spaces to break at: give that element overflow-wrap: anywhere, and never word-break: break-all, which also splits ordinary words. [break-ui]
- Avatars, icons, badges and the trailing menu or button hold their size with flex-shrink: 0; the text column is the part that gives way. [break-ui]
- Once a row's text can run to two or three lines, its avatar or icon aligns to the top of the row, not the middle. [break-ui]
- Decide per field: names and titles a person identifies by wrap; secondary metadata whose meaning sits at the start is cut at the end; numbers, amounts and dates are never cut. [break-ui]
- File names, version strings, paths and hashes that differ only near their end are shortened in the middle, never at the tail, and every shortened value can be read in full through a title or a detail view. [break-ui]
- A text box holding Vietnamese, Thai or other scripts with stacked marks is never clipped by overflow: hidden on a tight line box; let the box grow with its text. [break-ui]
- The sample data mixes in a CJK name with no spaces, a right-to-left name, a name that starts with an emoji and one with a ZWJ emoji sequence; initials and short forms are cut by grapheme (Intl.Segmenter), never by string index, which splits the ZWJ sequence apart. [break-ui]
- Numbers show 0 and 1 with the right plural, thousands separators in the reader's locale, compact form like 1.2M only where precision does not matter, negatives with their sign, and percentages past 100 or below 0 kept inside their bar; numbers, dates and currency are formatted through `Intl` with the reader's locale, never by hand. [break-ui] [designmotionhq]
- A missing value (null, undefined or NaN) renders as a dash or a short "no data", never as the raw word, and a float never shows its rounding tail. [break-ui]
- Figures that update live or sit in a column use font-variant-numeric: tabular-nums, so they do not jitter or misalign. [break-ui]
- A collection is drawn with one item that still looks intentional, with exactly a page and a page plus one, with an item far taller than its neighbours, and with two items sharing a name. [break-ui]
- Times cover the present moment ("just now", not "0 seconds ago"), a future date, a zero timestamp never shown as 1970, and a moment that falls on another day across time zones; past about a week, relative time gives way to a date. [break-ui]
- An avatar that is missing or fails to load falls back to initials at the same size; a very wide or very tall image fills its slot with object-fit: cover inside a fixed aspect-ratio, so loading moves nothing. [break-ui]
- One list shows every status value side by side, and a row with some optional fields empty; an empty optional field leaves no stray dash or blank line behind. [break-ui]
- Text that looks like markup or entities (a script tag, an ampersand entity, Markdown stars) is shown as literal characters. [break-ui]
- Labels and buttons size from their content and leave room for a translation 30–40% longer; no text container gets a fixed width. [impeccable]
- Spacing on the inline axis uses logical properties (margin-inline-start, padding-inline), and user-supplied names carry dir="auto"; under RTL a direction icon such as a back arrow flips, while a logo, a clock and a play button do not. [impeccable] [designmotionhq]
- A submit control goes busy while its request is pending: it keeps its width and focus, shows a spinner, and ignores a second press, so one press cannot send twice; it is not greyed out as disabled. [impeccable] [designmotionhq]
- A view the user may only read, or may not open, keeps its layout and states why and how to get access. [impeccable]
- Each empty state is drawn as its kind: first use shows what the feature is for and a way to start; cleared by the user is quiet and easy to refill; no results suggests another query or clearing filters; no permission explains how to get access; a failed load says what went wrong and offers retry. [impeccable]

## Review

- At 320px wide and at 200% zoom, does any block scroll sideways or clip its text? [break-ui]
- Placed in a narrow column near 280px, and stretched to 2560px, does any block break its layout or leave lines too long to read? [break-ui]
- With the longest value in place, is any trailing menu or button pushed off its row or cut off? [break-ui]
- Is any avatar or icon squeezed out of its shape into an oval or pill? [break-ui]
- Does any number, amount, date or version string end in an ellipsis? [break-ui]
- Does any cell show null, undefined, NaN, a float rounding tail, or a wrong plural such as "1 items"? [break-ui]
- Is any shortened text left with no way to read the whole value? [break-ui]
- Are accents or stacked marks cut off at the top or bottom of their box? [break-ui]
- Does a fixed-height box cut its last line through the glyphs with no scrollbar or fade to show more? [break-ui]
- Do initials from an emoji-led or ZWJ name show a broken character? [break-ui]
- With dir="rtl" on the wrapper, do chevrons and padding flip sides, and do a row's end actions swap their sequence? [break-ui]
- Does each empty state say which kind it is and offer that kind's next step? [impeccable]
