---
status: current
last_verified: 2026-11-10
source_of_truth: distilled on 2026-11-10 from the TikTok accounts @ux_snacks, @ux_dose and @uxerflow; see docs/90-agent/judgements/2026-11-10-tiktok-ux-by-project-type.md and docs/90-agent/plans/2026-11-10-design-rules-by-nature-design.md
---

# universal — rules every screen keeps

Loaded by a mockup when `scripts/design-traits.js` returns `universal`, which it always does (a direction sketch skips it; see skills/fankeel-design/direction.md `## Sketch reading`), after the guide. The guide's Type rules for CJK text win over every line here; this module sets no line-height, letter-spacing or font size.
These rules come from short-form posts; where one disagrees with another loaded module, the older module wins.

## Draw

- Take every gap from one scale of 4 and 8 (8, 12, 16, 24, 32, 48); a value off the scale is a mistake, not a nudge. [ux-snacks]
- Space inside a group is smaller than space between groups: a label 12px from its field, field groups 24px apart, the submit button 32px below the last field. [ux-snacks]
- A nested corner takes the outer radius minus the padding between them, so a 16px card with 8px padding holds 8px-radius children. [ux-dose]
- Use a fixed handful of type sizes and one or two typefaces per product; a new size needs a role the existing ones cannot carry. [ux-snacks]
- Colour is one or two brand colours plus a grey ramp; each colour does one job, the error colour appears only on errors, and no large surface is pure #000 or pure #fff. [ux-dose]
- A screen has one solid primary button; a second action is outlined or tinted, a third is a text link. [ux-snacks]
- A button label is a verb and its object that says what happens, "Save changes", never "OK" or "Submit". [ux-snacks]
- Every control is drawn in five states: default, hover, pressed, disabled and loading; a disabled button says nearby why. [ux-dose]
- Labels sit above their fields, a placeholder holds only an example, a form runs in one column, and an error sits under its field saying what is wrong and how to fix it. [ux-snacks]
- Feedback follows the wait: under 1s nothing extra, 1 to 10s a skeleton in the shape of the coming content, over 10s a progress bar with the time remaining. [ux-dose]
- An error message says what happened, why, and what to do next, with one button that does it; an action that can be reversed offers Undo instead of a confirm dialog. [ux-dose]
- A modal is only for a decision that must be made now, cannot be reversed, or is one of two; a delete confirmation names the thing being deleted. [ux-snacks]
- Copy is short, puts the key word first, uses the active voice and the user's words rather than the system's. [ux-snacks]
- One icon set at one stroke weight; an icon that is not universal (home, search, close) carries a text label. [ux-dose]
- A dark theme uses a ground near #121212 rather than black, lowers the accent's saturation, and shows depth with lighter surfaces instead of shadows. [ux-dose]
- A search field's placeholder names what it searches, "Search orders", never just "Search". [ux-snacks]
- A choice of two is a switch, fewer than five options are all shown as radios or chips, a long list is a dropdown with search. [ux-dose]
- The screen's key figure, a price or a total, is the largest text in its block and sits on its first line; its label is smaller and lighter. [ux-snacks]
- One button style per role across the product: the same primary on every screen, never a new colour for a new page. [uxerflow]

## Review

- Is every gap on the 4 and 8 scale, with gaps inside groups smaller than gaps between them? [ux-snacks]
- Does every nested corner equal the outer radius minus the padding? [ux-dose]
- Is there exactly one solid primary button on the screen? [ux-snacks]
- Does every button label say what happens, as a verb and its object? [ux-snacks]
- Does the error colour appear anywhere other than an error? [ux-dose]
- Is every label above its field, every placeholder only an example, and every error under its field with a fix? [ux-snacks]
- Does each wait over 1s show a skeleton, and past 10s progress with the time remaining? [ux-dose]
- Does each error message say what happened, why and what next, with a button for it? [ux-dose]
- Is each modal a decision that must be made now, and does each delete confirmation name its object? [ux-snacks]
- Does every non-universal icon carry a text label, all from one icon set? [ux-dose]
- In the dark theme, is the ground off-black and the accent desaturated? [ux-dose]
- Is the screen's key figure the largest text in its block? [ux-snacks]
- Is the primary button the same style on every screen drawn? [uxerflow]
