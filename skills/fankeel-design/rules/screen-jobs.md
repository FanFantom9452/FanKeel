---
status: current
last_verified: 2026-11-09
source_of_truth: distilled on 2026-11-09 from the @uxerflow caption corpus; see docs/90-agent/judgements/2026-11-09-uxerflow-frontend.md and docs/90-agent/plans/2026-11-09-screen-jobs.md
---

# screen-jobs — what each screen must let a person do first

Loaded by a mockup when `scripts/design-traits.js` returns `screen-jobs`, after the guide.
The guide's Type rules for CJK text win over every line here; this module sets no line-height, letter-spacing or font size.
This module owns the job of a screen's first view and the order of what is compared. What a page type must contain, such as a full sign-in flow, billing or the app shell, belongs to `saas.md`.
The evidence is a design studio's own captions: it says what was shown, not that it worked for users.

| kind | jobs | note |
|---|---|---|
| `dashboard` | `first`, `spot` | |
| `pricing` | `compare`, `decide` | |
| `sign-in` | `act` | |
| `sign-up` | `act` | |
| `onboarding` | `act` | one step per screen |
| `integrations` | `find` | |
| `phone-home` | `first`, `act` | the primary action sits where a thumb reaches; borrowed from rules/mobile-web.md (which loads when design-traits.js runs with `--phone`, that is when the `mockup:` line says `phone <width>`; read it for this kind), not from the corpus |

Mark each job's block with `data-job` and `data-block` on the same element, and each screen's frame with `data-kind`. A `data-job` inside another `data-job` is not supported: the lint reads a job from its element's opening tag to its closing tag, so a nested job's marks count in both.

## Draw

- `first`: one figure or one status answers why the screen exists, is its largest block and sits inside the first screen, so everything below it could be cut without losing the answer. [uxerflow]
- `spot`: each row of a list shows its status before its text, so where something stopped is visible without opening it. [uxerflow]
- `compare`: the items sit side by side on one axis, and a control that changes the basis of comparison, such as monthly or yearly, comes before them and carries `data-switch` while each item carries `data-compared`. [uxerflow]
- `decide`: exactly one option carries `data-recommended`, and one sentence says why. [menu-engineering]
- `act`: the form asks only what the action needs, has one solid primary button, puts other routes such as social sign-in beside it above the fold, and frames a brand statement around the form rather than above it. [uxerflow]
- `find`: the whole set is visible on the first screen as a grid or a connection map, grouped, with search above it. [uxerflow]
- A `first` block answers before it explains, the way a news story's first paragraph does. [newspaper]

## Review

- `first`: does the block carrying it answer the question the screen exists for, and is it the largest block? [uxerflow]
- `spot`: can you tell which row stopped, and at what, without opening any row? [uxerflow]
- `compare`: does the switch come before the items it changes, and do the items share one axis? [uxerflow]
- `decide`: is exactly one option recommended, with a stated reason? [menu-engineering]
- `act`: does the form hold only the fields its action needs, with exactly one solid primary button? [uxerflow]
- `find`: is the whole set, or its grouped overview, visible without scrolling? [uxerflow]
- `first`: if everything below this block were deleted, would the screen still answer its question? [newspaper]
