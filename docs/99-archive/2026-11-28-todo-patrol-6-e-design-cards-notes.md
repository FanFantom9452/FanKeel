# E design-cards — notes for the plan session

The plan holds design-22 (Task 1, now including the `tests/design-traits-nature.test.js:50-54` replacement) and design-24 (Tasks 2–3). design-36 moved to group K, so nothing here covers components or the brief.

## 1. Follow-up TODO: one reviewer for all loaded scene cards (design-24, second half)

This round leaves this out. At land, open a TODO with this body:

- `agents/fankeel-mockup.md:220` reads "one `fankeel:fankeel-reviewer` per rule module the prompt named". Add a sentence: every scene card (`scenes/<word>.md`) the prompt named goes to one reviewer together, briefed with all their `## Review` lists.
- `tests/design-rules.test.js:60` asserts the design skill text says "one `fankeel:fankeel-reviewer` per module". Keep that phrase.
- If the design skill text has to change too, `skills/fankeel-design/direction.md` belongs to the neighbour session. Wait until it lands.
- Done when: mockup dispatches exactly one extra reviewer for a design.md that has four scenes. A test pins it.
- `after:` design-24.

## 2. Optional: one-line error from scripts/design-traits.js

`scripts/design-traits.js` could catch `e.code === 'FANKEEL_NATURE'`, print only `e.message`, and exit 1. Without that, stderr carries a Node stack. That still meets 「以 1 結束並印出 sass」. No row owns the file.

## 3. For C's 來源去向表 (design-sources.md): what the four cards left out

The ids come from section 5 of the designmotionhq judgement.

- **search-filter**
  - 參考：超出上限: V-09#2, V-09#3, V-12#2, V-12#4, V-12#6.
  - 擇一未定: V-09#1 contradicts p-58#5 within the same source.
- **edit-save**
  - 參考：超出上限: p-09#5 (saas.md already has it), p-48#5, V-08#3.
  - 待決, the optimistic-update cluster (census :372): p-52#1, p-18#2, p-28#5, V-31#1, V-21#5. Held with them: p-52#3, p-52#4, p-10#4, V-31#2, V-31#4, V-31#6 and p-54#4.
  - V-04#2 contradicts p-19#2 within the same source.
- **destructive**
  - 參考：超出上限: V-08#2.
- **wait-feedback**
  - 待決 (census :367): p-28#3, p-54#6, p-54#5.
  - 待決: p-18#1 and p-52#2 (the 400ms claim, against universal.md:23).
  - 待決 (census :373): p-14#4.
  - 參考：超出上限: V-21#2 and V-21#4 (universal.md:23 and operate.md:23 already have them), p-31#2, V-08#1, V-09#4.
