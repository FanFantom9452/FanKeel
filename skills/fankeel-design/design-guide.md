---
status: current
last_verified: 2026-11-03
source_of_truth: distilled on 2026-09-26 from taste-skill 1.0.0 (taste-skill, soft-skill, minimalist-skill), frontend-design 1.1.0, ui-ux-pro-max 2.13.0 and impeccable 4.4.0; revised on 2026-10-27 from taste-skill 2.1.5, impeccable 4.7.1 and designer-skills with the user's picks on the rows where they disagree (docs/90-agent/plans/2026-10-27-design-catalog-design.md); Operate added on 2026-11-03 from taste-skill 2.1.5 references/app-screens.md and the SaaS skill survey (docs/90-agent/judgements/2026-11-03-saas-design-workflow.md); no file in this repository is its upstream
---

# fankeel design guide

Read by every full mockup `fankeel-mockup` draws (a direction sketch reads only what direction.md `## Sketch reading` lists), before the rule modules in rules/ and any skill the prompt names; those are more specific and win where they disagree, said in one line —
except that this guide's Type rules for CJK text win over every rule module and every named skill.
Each rule ends with where it came from:
[taste], [frontend-design], [ui-ux-pro-max], [impeccable], [designer] for
designer-skills, [ops] for the 2026-11-03 survey of SaaS design skills, [open-design] for the Open Design craft/typography.md, [designmotionhq] for the @designmotionhq pattern pages and videos, or
[all] where every one of them says it.

The values to draw with — palettes, type pairings, app styles, directions —
are in `catalog/include.json`, and every excluded style is in
`catalog/exclude.json`; `scripts/design-lint.js` fails a page on the ones a
stylesheet shows.

A mockup is one HTML page on the project's own stylesheets. Where a skill
prescribes a stack (React, Tailwind, a component package, an image
generator), that advice stays with the skill; the rules below are the ones
that survive into plain HTML and CSS.

## Direction

- The brief wins: a font, palette, era or look the prompt or the project pins is followed, even where a rule below warns against it. [all]
- Pick the mode from the surface, not the product: operate (app, dashboard, tool), persuade (landing), read (docs), experience (gallery); a station is operate, where scanning outranks expression. [impeccable]
- Refinement keeps the incumbent: its tokens, type, radii, copy and behaviour stay, and only the blocks the approach changes move; redesign is a decision the design states, never a drift. [impeccable] [taste]
- State the read in one line before drawing: the surface, who looks at it, the situation they open it in and the verb they came to finish, and the language it leans toward. [taste] [frontend-design]
- Check the plan against the generic default: if a similar prompt would produce the same page, revise that part and say what changed. [frontend-design] [taste]
- Spend boldness in one place: one signature element, everything around it quiet and disciplined. [frontend-design]
- Structure encodes something true: numbering, eyebrows, dividers and labels appear only where the content is a sequence or a category. [frontend-design] [taste]
- Match execution to the direction: a minimal page needs precision in spacing, type and detail, not fewer decisions. [frontend-design] [taste]
- Verify in bounded passes: render wide and narrow once, fix everything it shows in one batch, confirm once more, stop. [impeccable]

## Operate

For operate screens of a project whose survey wrote a user map, `users.md`; the prompt carries its roles.

- List the roles first, and the three things each one looks at first. [ops]
- The largest block on a screen holds the answer to the question the screen is for; a block that answers no question is cut. [taste]
- One task per screen and one primary action; a role's most frequent task is one click from its entry screen. [taste] [ops]
- Progressive disclosure goes two levels deep at most. [ops]
- An action a role may not take on its main flow shows disabled, with the reason; only a secondary feature is hidden. [ops]
- Seven top-level blocks a screen at most, and data points within the band for the screen's kind: 6 to 25, 25 to 50, or about 120. [taste] [ops]
- Tables: bulk actions appear once rows are selected, five global actions at most, fewer than three row actions as icons and more in a menu. [ops]
- An identity column, a name or an id, is never truncated; other cells take one line and an ellipsis, the full text reachable; numbers use tabular figures and fit the largest value. [taste]
- Draw every data block with its longest and shortest value and with 0, 1 and many rows. [ops]
- A new block uses the project's own components inside its app shell; the mockup draws its own navigation or shell only where the design states a redesign of them, as [Direction](#direction) asks of every redesign. [ops]
- The three-click rule is not a rule: what is judged is whether the next step is visible at a glance. [ops]
- A screen with a `kind:` takes its jobs from `rules/screen-jobs.md`, and each job block is measured against the first screen. [ops]

## Type

- Use the project's own font stack; fetch no font from a CDN, and a new face is self-hosted or not used. Check the page with the face actually loaded by the page, not a copy installed on the machine, which hides a broken fallback. [taste] [designmotionhq]
- Set a clear scale with deliberate weights; carry hierarchy with weight and colour before raw size. [frontend-design] [taste]
- Body text 16px on ordinary pages and 13px on dense operate screens, line-height near 1.5; no text under 12px; the monitor station's floor is 11px, see the station line in Type. [impeccable] [taste] [designer]
- CJK headings take line-height 1.3 to 1.4; tighter than that reads cramped in Han glyphs. [open-design]
- CJK body takes line-height 1.7 to 1.8, because dense glyphs need more air than Latin text. [open-design]
- CJK text takes no negative letter-spacing; tracking is for Latin display type only. [open-design]
- The monitor station (assets/station/) is a dense operate screen: its floor is 11px, not 12px, for its dense labels, session names and cost figures; pseudo-element glyphs (::after), carets and unit suffixes are exempt. Every other page keeps the 12px floor above. [ops]
- At most two families, a text face and an optional display face, plus one mono. [taste] [designer]
- Mono is for code, ids, paths and numbers that line up in columns; never a costume for "technical". [taste] [designer]
- Prose runs 45 to 75ch, 65ch by default; interface help text 45 to 65ch. [taste] [impeccable] [designer]
- No small all-caps letter-spaced labels; labels and table heads are sentence case. [taste]
- Emphasis inside a heading is the same family's weight or italic, never a second family dropped in. [taste]
- Inter, Roboto and Arial are not a reflex default; they are fine when the project already uses them or asks for neutral. [taste]
- Words are design material: name things by what the user controls, in plain active verbs and sentence case. [frontend-design]
- A control says what it does ("Save changes", not "Submit"), and an action keeps its name through the whole flow. [frontend-design]
- An error says what happened and how to fix it, without apology; an empty state says how to fill it. [frontend-design] [taste]
- Every visible string is re-read before the page is returned; a cute line that does not parse becomes a plain one. [taste]

## Colour

- Three ramps, 50 to 950: primary carries the interface (buttons, links, selection), secondary only a chart's second series and states, accent on one element per screen; the station's primary is its ink; a complementary colour pair is also defined beside the ramps; it is not a fourth ramp, and the usage split above still holds. [designer] [taste]
- Colour carries meaning (state, a chart's series, an error), not decoration. [taste] [ui-ux-pro-max]
- Colours are semantic tokens in CSS variables named by role (surface, text, accent), never by hue; components use the tokens, never raw hex, so swapping the role values gives the other theme. [ui-ux-pro-max] [taste] [designmotionhq]
- Contrast meets WCAG AA: 4.5:1 for body text, 3:1 for large text, checked on buttons, placeholders, labels and focus rings; grey secondary text is where it most often fails, often near 1.5 to 2:1, so check it first. [ui-ux-pro-max] [taste] [designmotionhq]
- Colour is never the only carrier of meaning; a label, a shape or a position says it too. [ui-ux-pro-max]
- Both themes from the start: follow `prefers-color-scheme`, allow a forced override, and keep the hierarchy in both. [taste]
- No pure `#000` or `#fff`; off-black and off-white keep depth. [taste]
- One temperature of grey per page; warm and cool neutrals are not mixed, and a grey may lean toward the primary hue by about 4%. [taste] [designmotionhq]
- Accents stay below full saturation; no neon and no outer glow. [taste]
- Panels are flat; only floating layers (menus, dialogs, a dragged item) cast a shadow, offset, soft and tinted to the ground. [taste] [impeccable]

## Space and layout

- One corner-radius scale for the page, such as 4, 8, 12, 16 and 24px, applied everywhere; a mixed scale is a written rule or a bug; the station keeps 10px/6px, and the only thing excluded is giving every element the same 12–16px radius. [taste] [designmotionhq]
- Group with space and tone first; a card only where elevation is real hierarchy, at most two levels deep: a card may sit in a panel, never a card in a card, and the inner level has no shadow or full border. [taste] [designer] [impeccable]
- Dense operate screens separate rows with 1px single-side rules; other pages draw no rules and no full boxes. [taste]
- Layout is CSS Grid or plain flex, never percentage arithmetic on widths. [taste]
- Large blocks (images, tables, dense screens) run full width; only prose is capped, by its measure. Nothing scrolls sideways at any width the page declares. [taste] [ui-ux-pro-max]
- Text over a photo sits on a solid or gradient scrim, never a blur; text over a gradient sits where the stops beneath it are close in lightness, with its contrast measured at the lightest point under it. [designer] [designmotionhq]
- A sparkline appears only where real trend data feeds it. [designer] [impeccable]
- Every multi-column block declares its narrow fallback in the same place it declares the wide one. [taste] [ui-ux-pro-max]
- Space is reserved for anything that loads late, so nothing shifts when it arrives. [ui-ux-pro-max] [taste]
- Every interactive element has a visible keyboard focus. [frontend-design] [ui-ux-pro-max]
- Touch targets are at least 44 by 44px with 8px between them wherever the page can be touched. [ui-ux-pro-max]
- Each state is drawn: loading, empty and error, not only the successful one. [taste] [ui-ux-pro-max]
- Labels sit above inputs, errors sit next to the field, and a placeholder is never the label. [taste] [ui-ux-pro-max]
- z-index is reserved for system layers (popovers, overlays, toasts), not stacked by guesswork. [taste]
- Selector specificity is planned so a section rule and an element rule do not cancel each other. [frontend-design]

## Motion

- Every animation rests under `prefers-reduced-motion: reduce`: a loop stops, a transition becomes instant, and nothing essential depends on the motion. [taste] [frontend-design] [ui-ux-pro-max]
- Motion is motivated: it gives feedback, shows a state change, draws the eye in order, or it is cut. [taste] [ui-ux-pro-max] [frontend-design]
- Animate `transform` and `opacity`, and — where it runs smoothly — `filter: blur`, `clip-path`, `mask` and shadow; never width, height, top or left. [impeccable] [taste]
- Content that arrives may fade in; a list never staggers in, and blocks do not each fade and rise. [designer] [taste] [impeccable]
- UI transitions are short and eased (around 150 to 250ms, ease-out or a custom curve), and an exit is quicker than its entrance, e.g. 250ms in and about 150ms out; linear timing is kept for spinners and marquees, never for motion that starts and stops. [ui-ux-pro-max] [designmotionhq]
- Feedback is never an instant 0ms jump, and never the same duration for every kind of change. [ui-ux-pro-max]
- One orchestrated moment beats scattered effects; extra motion is what makes a page read as generated. [frontend-design]
- A perpetual loop is reserved for real live state, such as a pulse on a live indicator. [taste]
- Scroll-linked motion uses CSS scroll-driven animation (`animation-timeline: scroll()` or `view()`) or IntersectionObserver, never a window scroll listener. [taste] [designmotionhq]

## Never

- The three generated looks as a default: cream ground with a serif display and a terracotta accent; near-black with one acid accent; broadsheet hairlines with zero radius. [frontend-design]
- Purple-to-blue gradients, glows and mesh blobs as a default accent. [taste]
- Three equal feature cards in a row, or a centred hero over a gradient. [taste]
- An eyebrow over every section, or 01 / 02 / 03 markers on content that is not a sequence. [taste] [frontend-design]
- A coloured dot before every row, link or badge; a dot is for real state only. [taste]
- Emoji as icons, or icon paths drawn by hand. [ui-ux-pro-max] [taste]
- A product preview built from styled divs pretending to be a screenshot. [taste]
- Placeholder names and filler (Acme, John Doe, lorem ipsum) or filler verbs (elevate, seamless, unleash). [taste]
- Precise-looking numbers that no data supplied. [taste]
- Grey text on grey ground, or any text under 12px; the monitor station's floor is 11px, see the station line in Type. [ui-ux-pro-max]
- A removed focus ring, or an affordance that only hover reveals. [ui-ux-pro-max]
- Flat and skeuomorphic styles mixed at random, or two design systems on one page. [ui-ux-pro-max] [taste]
- Gradient text on large headings, or a custom cursor. [taste]
- `backdrop-filter` blur on scrolling content. [taste]
- Em dashes as a flourish in headings, labels and buttons. [taste]
