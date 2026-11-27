---
status: current
last_verified: 2026-11-28
source_of_truth: docs/90-agent/judgements/2026-11-26-designmotionhq-extract.md, docs/90-agent/reference/ui-guide.md
---

# wait-feedback — waiting on the server and saying how it ended

Loaded when a flow's `scenes` cell names `wait-feedback` (skills/fankeel-design/scenes/README.md). How long a wait gets before a skeleton or a bar stays as universal.md says (under 1s nothing, 1 to 10s a skeleton, over 10s progress); the newer thresholds are still pending (census :367).

## Draw

- A button waiting on its request keeps its width, shows a spinner in place of its label and blocks a second press. [designmotionhq]
- A spinner and a skeleton never share one view. [designmotionhq]
- The carrier follows the severity: a field's error inline, the result of an action a toast, a page-wide condition a banner, a decision that cannot wait a modal, a waiting count a badge. [designmotionhq]
- When everything goes through the loudest carrier, people ignore all of it; most results are quiet. [designmotionhq]
- Modals never stack; toasts may. [designmotionhq]
- Toasts sit bottom-right on a desktop and at the top edge on a phone, never in the centre. [designmotionhq]
- At most three toasts show at once; the rest wait their turn. [designmotionhq]
- A tooltip appears after about 300ms of hovering, not at once. [designmotionhq]
- A long wait says what it is doing and counts what is done, "12 of 18", and says "keep this window open" when closing would lose work; never only "Please wait". [ux-snacks]
- A progress bar is shown only when the length is known; an unknown length gets a spinner, never a fake bar. [ux-snacks]

## Review

- Does each pending button keep its width and refuse a second press? [designmotionhq]
- Does any view show a spinner and a skeleton at the same time? [designmotionhq]
- Does each message use the carrier its severity calls for? [designmotionhq]
- Is any modal opened over another modal? [designmotionhq]
- Are toasts bottom-right on a desktop or at the top on a phone, never more than three at once? [designmotionhq]
- Does each long wait say what it is doing and count progress? [ux-snacks]
- Is a progress bar shown only where the length is known? [ux-snacks]
