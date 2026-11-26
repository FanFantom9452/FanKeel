---
status: design-intent
task: task-20261126T144538
date: 2026-11-26
---

# group E station — notes for the plan session

## Names read from group D that 共用介面 does not list

Group E's Task 3 (and Task 2 for render.json) list two D-owned paths under `Read:`; the index lint prints them as `group E: … from group D is not in 共用介面`. Suggested rows:

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `lib/probes/a11y.js` | D | E | E reads only the `tap-target <sel>: <w>x<h>, needs 44x44` and `tap-spacing <a>\|<b>: <n>px apart, needs 8` finding lines and that a target's size is its own `getBoundingClientRect()` (:31, :39, :125); D's render-13 adds the accessible-name check without changing those lines |
| `.fankeel/render.json` | D | E | E reads the `f-gate-survey` and `work-gate` page rows (url, ready) and the 28890 / 28891 `origins[].start`; D's render-15 adds a key without renaming or removing these |

## The splitter differs from the user's literal answer

The answer 讓 input 蓋滿選項 also said the 4px handle's hit area is widened by a pseudo-element. `lib/probes/a11y.js:125` measures each control's own `getBoundingClientRect()`, so a `::before` hit area leaves `tap-target div.wk-split: 4x935` in the findings and the entry's 完成條件 unmet (`Work.css:79` notes the same for shadcn's `::before`). Task 1 therefore makes `.wk-split` itself 44px with `margin-inline: -20px` (still 4px of the row) and draws the visible 4px line with `::before`. Worth one line in the plan gate so the user sees it.

## Outside group E's files

- `cutNoTitle b` on /m under stress is the scope chip's `<b>` (`station-ui/src/components/Mobile.tsx:433`, ellipsis from `Mobile.css:124`) with no `title`. The fix is `title={scopeLabel(scope)}` on that `<b>` or its button in Mobile.tsx, which group E does not own; station-ui-25's 完成條件 names only `overflow page` and `overflow m-phone x`, so the plan leaves it. A new entry at land, or add `Mobile.tsx` to E's owns.
- The candidate cause of station-ui-25 (three nowrap rules) is read from Mobile.css, not confirmed; Task 2 Step 1 stops if the stressed shot shows another row.
