---
status: current
last_verified: 2026-11-28
source_of_truth: docs/90-agent/judgements/2026-11-26-designmotionhq-extract.md, docs/90-agent/reference/ui-guide.md
---

# edit-save — changing a value in place and keeping it

Loaded when a flow's `scenes` cell names `edit-save` (skills/fankeel-design/scenes/README.md). Where a line here meets a loaded rule module, the module wins. Changing the screen before the server answers is still pending (census :372), so this card does not ask for it.

## Draw

- Autosave writes once after about 800ms without typing, never on every keystroke. [designmotionhq]
- Save status is shown in words as one of editing, saving, saved, offline and error; "saved" appears only after the write succeeded. [designmotionhq]
- Edits made offline wait in a local queue, a badge shows how many are waiting, and they send oldest first once the connection is back. [designmotionhq]
- Turning a value into an input keeps its font, size and padding; only the border changes, from transparent to the accent. [designmotionhq]
- Enter saves and Esc cancels; what leaving the field does is the same on every editable field in the product. [designmotionhq]
- How an edit starts matches the cost of a mistake: a cheap field edits on click, an expensive one needs an explicit Edit button. [designmotionhq]
- A dragged item lifts: scale 1.03, 8px more shadow and a 3° tilt. [designmotionhq]
- Before the item is released, the drop position shows: an insertion line means between, a filled zone means into. [designmotionhq]
- A panel being placed snaps to the nearest grid cell, with the valid cells outlined dashed while dragging. [designmotionhq]
- A drop or a move offers Undo in a toast for about 5s, and Ctrl/Cmd+Z walks back through every change in order. [designmotionhq]
- A success screen says who, how much and when, not only "Success", and offers one next step such as share or invite. [ux-snacks]
- Celebration matches rarity: confetti is for a first, such as the first invoice paid, never for every save. [designmotionhq]

## Review

- Does the save indicator show each of editing, saving, saved, offline and error, with "saved" only after a write? [designmotionhq]
- Does each in-place input keep the text's font, size and padding? [designmotionhq]
- Do Enter and Esc save and cancel on every editable field drawn? [designmotionhq]
- Does each expensive field need an explicit Edit action? [designmotionhq]
- Is the drop position visible before release? [designmotionhq]
- Does each drop or move offer Undo? [designmotionhq]
- Does the success state name who, how much and when? [ux-snacks]
