---
status: current
last_verified: 2026-11-28
source_of_truth: docs/90-agent/judgements/2026-11-26-designmotionhq-extract.md, docs/90-agent/reference/ui-guide.md
---

# destructive — deleting and other actions that cannot be taken back

Loaded when a flow's `scenes` cell names `destructive` (skills/fankeel-design/scenes/README.md). universal.md already says a reversible action offers Undo instead of a confirm dialog and a delete confirmation names its object; saas.md's danger zone and type-the-name rules are not repeated here.

## Draw

- A destructive batch action does not ask for confirmation: it says how many items it touched, runs at once, and offers Undo with a 10-second countdown ring. [designmotionhq]
- An Undo toast shows the time it has left as a ring or a bar. [designmotionhq]
- Deleted items go to a trash that keeps them for 30 days. [designmotionhq]
- A deletion that cannot be reversed, such as closing an account, gets a cooling-off period the user can cancel, such as 14 days. [designmotionhq]
- A press-and-hold confirm fills a ring over about 300ms; letting go early cancels it. [designmotionhq]
- The destructive button never sits where the confirm button usually sits. [designmotionhq]
- Red is only for destructive actions; sign-out and cancel are never red. [designmotionhq]
- A confirm for an irreversible action shows a warning icon, a title that names the object and says it cannot be undone, a red button named for its outcome such as "Delete project", and an outlined Cancel; never "Are you sure?" over two buttons of one colour. [ux-snacks]
- Swiping a row halfway reveals the delete button; a full swipe deletes and offers Undo. [designmotionhq]
- In a menu, delete sits last, alone below a divider, in red. [designmotionhq]

## Review

- Does each destructive batch run at once with Undo rather than a confirm? [designmotionhq]
- Does each Undo toast show the time it has left? [designmotionhq]
- Is the destructive button away from where the confirm button usually sits? [designmotionhq]
- Is red used on anything that is neither destructive nor an error, such as sign-out? [designmotionhq]
- Does each irreversible confirm name its object in the title and name its buttons by outcome? [ux-snacks]
- Is delete last in its menu, below a divider? [designmotionhq]
