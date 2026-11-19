---
status: current
last_verified: 2026-11-04
source_of_truth: distilled on 2026-11-04 from emilkowalski animate, emil-design-eng, review-animations STANDARDS.md and animation-performance, and impeccable reference/animate.md and audit.md; see docs/90-agent/judgements/2026-11-04-design-skills-survey.md and docs/90-agent/plans/2026-11-04-design-rule-modules-design.md
---

# motion — rules for a page whose approach changes motion

Loaded by a full mockup when `scripts/design-traits.js` returns `motion` (a direction sketch skips it; see skills/fankeel-design/direction.md `## Sketch reading`), after the guide. The guide's Motion section stands: UI feedback 150 to 250ms; this module adds the one exception, a modal, drawer or sheet at 200 to 500ms.

## Draw

- Ask how often a person will see the motion before adding it; something seen many times a day is not animated. [emil]
- A change started from the keyboard — a shortcut, a palette opening, arrow-key movement through a list — happens with no animation at all; this is the one exception to the guide's no-0ms line. [emil]
- Delight motion belongs only to rare or first-run moments such as onboarding or a finished task; an occasional surface such as a modal or toast gets plain, standard motion. [emil]
- Name the job before drawing the motion: feedback, where something came from or went, a state change, or bridging a jump that would otherwise teleport. With no job to name, leave it still; figures a person is reading never move for style. [emil]
- Durations: a tooltip, dropdown, hover or toggle stays inside the guide's 150 to 250ms; only a modal, drawer or sheet may run longer, from 200 to 500ms. [emil]
- Three curves: arriving or leaving decelerates (ease-out, ideally a strong custom one such as `cubic-bezier(0.23, 1, 0.32, 1)`); moving across the screen eases both ends (ease-in-out); a hover or colour shift uses plain `ease`. Never ease-in on interface elements, since it holds back the very moment being watched. [emil]
- An entrance starts from about `scale(0.95)` with opacity 0 — nothing grows out of `scale(0)`. [emil]
- A popover, menu or tooltip grows from its trigger by setting `transform-origin` on that side; a modal is not anchored to anything, so it grows from the centre. [emil]
- Something a person can fire again before it settles, such as a toggle or a stacking toast, uses a CSS transition, which retargets mid-flight; a keyframe animation restarts from zero and stutters. [emil]
- Press and release are not mirror images: slow where the person is still deciding, as in a hold-to-confirm, and quick where the system is answering. [emil]
- Leave the way you came: a sheet that rose from the bottom drops back down, which makes swipe-to-dismiss obvious. [emil]
- Pick the cheap property: grow with `scale` rather than width or padding, move with `translate` rather than top, left or margin, hide with opacity rather than a display swap, and animate `filter: drop-shadow()` rather than `box-shadow`. [animation-performance]
- List the properties a transition covers; `transition: all` will someday animate a layout property no one meant to move. [animation-performance]
- Never animate height to `auto`: an accordion measures its content first, and keeps the height change short because it costs layout every frame. [emil]
- A value that changes each frame, such as a drag offset, is written straight onto the moving element's `transform`, not through a CSS variable its children inherit and not through framework state that re-renders every frame. [animation-performance]
- Motion that plays while the page is busy loading or navigating runs as CSS or the Web Animations API, off the main thread, not in a `requestAnimationFrame` loop. [animation-performance]
- Animated blur stays under 20px; a few pixels is enough to blend a crossfade. [animation-performance]
- `will-change` is added only after a one-pixel jump or a recorded dropped frame, and only to the element that animates — never to `*` or a large container. [animation-performance]
- Under `prefers-reduced-motion: reduce` this module narrows the guide's instant-transition rule: loops stop and movement and position change go; a state change that must still read may keep a brief opacity or colour change, so feedback is gentler rather than erased. [impeccable]
- Hover motion sits inside `@media (hover: hover) and (pointer: fine)`, because a tap on a touch screen fires a stray hover. [emil]
- Content is visible in its resting state, so a script that fails to run never leaves the page blank, and a decorative loop stops once it is off screen or the tab is hidden. [impeccable]

## Review

- Does any element scale in from scale(0)? It should start near 0.95 instead. [emil]
- Does anything seen dozens of times a day, or opened from a keyboard shortcut, animate? It should change instantly, the one exception to the guide's no-0ms line. [emil]
- Does a UI transition fall outside 150 to 250ms, other than a modal, drawer or sheet within 200 to 500ms? Flag only what sits outside those bands. [emil]
- Is ease-in used on any interface element, or does one built-in curve serve every kind of change? [emil]
- Does a popover, menu or tooltip grow from its centre rather than its trigger? A modal growing from the centre is correct. [emil]
- Does a rapidly retriggered element use keyframes, so it jumps back to the start when fired twice? [emil]
- Does any animation change width, height, top, left, margin or padding, animate `box-shadow`, or rely on `transition: all`? [animation-performance]
- Does anything animate height to `auto`, or run an accordion's height change longer than the UI band? [emil]
- Is `will-change` spread across many elements, set on a container, or left on at rest? [impeccable]
- Is there no `prefers-reduced-motion` path, or does that path still move or slide things? [impeccable]
- Does the reduced-motion path zero every duration across the whole page with one blanket near-zero override? That erases feedback and state changes, so flag it as a defect rather than accept it as compliance. [impeccable]
- Is hover motion left ungated, so a tap on a phone triggers it? [emil]
- Does any content start hidden until a script reveals it, or does a decorative loop keep running off screen? [impeccable]
