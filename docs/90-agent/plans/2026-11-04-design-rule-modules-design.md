---
status: design-intent
task: task-20261104T110354
source_of_truth: docs/90-agent/judgements/2026-11-04-design-skills-survey.md
---

# Design rule modules — the 71 skills distilled into fankeel-design, loaded by project trait, reviewed by module

The user does not want third-party design skills installed. They want what is
useful in them distilled into fankeel's own design skill, put into the mockup
prompt only where the project needs it, and checked by reviewers split by
subject. The judgement above read all 71 SKILL.md files and names, per skill,
the rules worth keeping with their line refs; the clones are under
`.fankeel/tmp/design-skills/repos/` (untracked, read only).

Today `design-guide.md` is one page loaded for every mockup, capped at 150
lines by `tests/design-guide-operate.test.js:20`, and any skill named in
`design.skill` wins over it (`design-guide.md:9-11`,
`agents/fankeel-mockup.md:20-25`). One page cannot hold a dashboard's rules, a
phone's CSS and a motion system without being read in full by pages that need
none of them.

## 1. Rule modules

- New directory `skills/fankeel-design/rules/`, one file per subject: `operate.md`, `mobile-web.md`, `motion.md`, `a11y.md`, `data-extremes.md`.
- Each module has two sections: `## Draw` (rules the mockup follows) and `## Review` (checks a reviewer answers yes or no against a rendered page, each naming what to look at).
- Every rule ends with a source tag naming the skill it came from, as the guide's rules do today: `[interface-design]`, `[mobile-native]`, `[emil]`, `[addy-a11y]`, `[break-ui]`, `[build-dashboard]`, `[better-layout]`, `[ios-hig]`, `[refactoring-ui]`, plus the guide's existing tags.
- Rules are restated, never copied; a source whose LICENSE forbids redistribution (`jakubantalik/transitions.dev`) contributes nothing.
- No module states a line-height, letter-spacing or font size for CJK text; those stay in the guide's Type section.

Sources per module, from the judgement's section 5 and the table's line refs:

| module | draws from |
|---|---|
| operate | interface-design (domain exploration, per-component check, 4/8 spacing, dark-border rgba, 60/30/10), build-dashboard (KPI row 2–4, doughnut <6, >8 categories horizontal, minmax(200px,1fr)), better-layout (group gap ≥2× inner, >3 secondary actions to a menu), refactoring-ui (spacing scale, shadow levels) |
| mobile-web | mobile-native (100dvh/svh, input 16px, hover gate, press 100–160ms scale(0.97), touch-action, overscroll, viewport-fit + safe-area, theme-color, never user-scalable=no), ios-hig-design (bottom nav 2–5, no hamburger, thumb zone) |
| motion | emil animate / emil-design-eng (four questions before animating, the three curves, duration table capped to the guide's 150–250ms for UI, interruptible, reduced-motion), animation-performance (compositor-only properties, will-change only after a dropped frame) |
| a11y | addyosmani accessibility (WCAG 2.2: focus-visible, 2.4.11 scroll-margin, 2.5.8 target ≥24 with 44 preferred, reduced-motion), better-accessibility (dialog with showModal, >5s motion pausable) |
| data-extremes | break-ui (longest value, 0/1/many rows, 320px, 200% zoom, RTL, min-width:0, overflow-wrap:anywhere, CJK names in its catalogue) |

The survey that read the attachments (`.fankeel/build/task-20261104T110354/survey.md`, every ref below relative to `.fankeel/tmp/design-skills/repos/`) settles three numbers and adds rules per module:

- Motion duration: UI feedback stays 150–250ms as the guide says; a modal, drawer or sheet may take 200–500ms (emil STANDARDS.md:41-49, impeccable motion.md:100); a reviewer flags only outside those bands.
- Tap targets: 24px is the hard floor (WCAG 2.5.8, impeccable audit.md:50, Addy); 44px is recommended and a miss is a note, not a failure (better-accessibility SKILL.md:16).
- Spacing: a 4px base, dense operate screens on 4 and roomy pages on 8 (impeccable layout.md:49, interface-design system-precision.md); ceorkm's 24–96px section padding is not taken.
- operate adds: seven control states (impeccable operate.md:32); skeletons, teachable empty states, a menu clipped by overflow becomes a dialog or popover (:34-37); real data with units and one state worth looking at (mode-operate.md:7,15,17); control heights 28–40, an answer figure at least 1.3× its peers, deltas coloured good/bad rather than up/down, 3–5 gridlines and one hue per chart, table rows 36–53 (taste app-screens.md:17-31,498-555,602-700); zero, missing, loading and error states (:1033-1065); at most 4 options per decision point, one primary button, top-level nav ≤5 (critique.md:374-394); data volume — under 1,000 rows inline, over 100,000 not in the front end, lines under 500 points per series, bars under 50 categories, scatter at most 1,000, tables 100–200 visible rows then paging (build-dashboard SKILL.md:848-851,882-890).
- mobile-web adds: inputmode, interactive-widget, text-size-adjust (mobile-native SKILL.md:112,124,156,228,251,259); larger padding under pointer:coarse and safe-area through max() (impeccable adapt.md:221-264); a table becomes cards or two-line rows with no sideways scroll, a sidebar becomes a 48px top bar or a 4–5 item bottom bar, KPIs go two across, charts 160–200px tall (adapt.md:302, taste app-screens.md:1071-1116).
- motion adds: frequency decides whether to animate and a keyboard-triggered change is not animated (STANDARDS.md:7-14); never scale from 0 (:53); press and release are asymmetric (:106-107); reduced motion means gentler, and a global 0.01ms override is a defect (:176, impeccable animate.md:77, audit.md:15); never animate height to auto (animate RECIPES.md:161-166).
- a11y adds: focus ring 3:1 against its neighbours (better-accessibility SKILL.md:30); large text is 24px or 18.67px bold, not Addy's 18/14 (:77); 400% zoom scrolls only vertically and a timed toast lasts ≥5s and pauses on hover (motion-and-zoom.md:262-280); labelled landmarks and the visible label inside the accessible name (semantics-and-aria.md:279-322); forms.md:300-326.
- data-extremes adds: stacked diacritics clipped by tight line-height, emoji and ZWJ split by slice (CATALOG.md:19-28); version strings never tail-truncated (:41-42); 0, 1, thousands separators, compact notation, negatives, null (:52-75); collections, times, extreme image ratios, every state at once (:81-111); impeccable harden.md:68-70,222,233; five empty-state kinds (onboard.md:187-192).
- Not taken: ceorkm (no LICENSE file); taste-skill `library/*.json` (data and blueprints, not rules; app.json shares app-screens.md's source); every Latin letter-spacing, line-height and type size (taste type.md:73,98, app-screens.md:902-903, apple-design, build-dashboard's tracked caps, ui-cheatsheet.md:7-8); impeccable's ios.md and android.md only with credit to ehmo/platform-design-skills (NOTICE.md:3-9).

## 2. Traits pick the modules

- `lib/designtraits.js` exports `traits(projectDir, { surface, motion })` returning the module names; `scripts/design-traits.js` prints them one per line with the reason for each.
- `mobile-web` when `.fankeel/render.json` declares a phone, by the existing `lib/shots.js` `mobileDeclared`.
- `operate` when `surface` is `operate`, or when it is not given and the survey wrote a user map.
- `motion` when the design session passes `--motion` because the approach changes motion.
- `a11y` and `data-extremes` are always returned: they cost the mockup nothing to read and are what the review checks.
- No framework detection: the guide already says stack advice stays out of a plain HTML mockup.

## 3. The mockup reads the guide, then its modules

- `skills/fankeel-design/SKILL.md` step 3: before writing the mockup prompt, run `design-traits.js` and write each returned module's path into the prompt, after the guide.
- `agents/fankeel-mockup.md`: read the guide, then each module the prompt names, then any `design.skill`; a module's `## Draw` is followed, its `## Review` is not the mockup's to answer.
- Precedence, written in both the guide's opening and the agent: the guide's Type rules for CJK text win over every module and every named skill; elsewhere a module or named skill is more specific and wins, said in one line of the return.

## 4. One reviewer per module

- After the mockup returns, the design session dispatches one `fankeel:fankeel-reviewer` per module it loaded, all in one response, each given the mockup path, the served url and that module's `## Review` list. No new agent file.
- Each reviewer returns the checks that fail, each with the `data-block` it fails on.
- The design session lists the failures in design.md above the gate; the user decides whether they go to the tune loop as one request.

## 5. Out of scope

- Installing any third-party skill, or changing `design.skill`'s meaning.
- Running module reviews in verify on the built page (`fankeel-render-reviewer`); a later task if the design-stage reviews prove worth it.
- Moving catalogue entries; `catalog/include.json` and `exclude.json` stay as they are.

## Proves it done

- `tests/design-traits.test.js`: a fixture project with a 390px viewport in `render.json` and a `surface: operate` call returns `operate, mobile-web, a11y, data-extremes`, and one with neither returns `a11y, data-extremes`. It fails now: `lib/designtraits.js` does not exist.
- `tests/design-rules.test.js`: every file under `rules/` has `## Draw` and `## Review`; every rule line ends in a source tag that is a skill named in the judgement's table or an existing guide tag; no module line sets `line-height` or `letter-spacing` together with CJK; `transitions.dev` appears nowhere.
- The artefact check: the guide's CJK body line-height (1.7–1.8) is the only CJK line-height that `design-guide.md` plus all of `rules/` state, read across the files together.
