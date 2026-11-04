---
status: current
last_verified: 2026-11-04
source_of_truth: distilled on 2026-11-04 from mobile-native, ios-hig-design, impeccable reference/adapt.md and taste-skill references/app-screens.md; see docs/90-agent/judgements/2026-11-04-design-skills-survey.md and docs/90-agent/plans/2026-11-04-design-rule-modules-design.md
---

# mobile-web — rules for a page a phone opens

Loaded by a mockup when `scripts/design-traits.js` returns `mobile-web`, after the guide.
The guide's Type rules for CJK text win over every line here.
This module sets no line-height or letter-spacing, and its one size, 16px on inputs, is there to stop iOS zooming.

## Draw

- A full-height block uses 100dvh, with 100svh where it must not jump as the toolbar hides. [mobile-native]
- Plain `100vh` is never used for an app shell or anything pinned to the bottom: on a phone it measures the viewport with the browser bar folded away, so the bottom edge lands under the bar. [mobile-native]
- Every `input`, `textarea` and `select` renders at 16px or more; a smaller desktop size may be raised to 16px only under `(pointer: coarse)`. [mobile-native]
- Each field asks for the keyboard it needs: `inputmode="numeric"` for codes, `inputmode="decimal"` for money, `type="email"` or `type="tel"` where they fit, and an `enterkeyhint` that names what Return will do. [mobile-native]
- The viewport meta reads `width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content`, so the page may reach under the notch and the Android keyboard shrinks the layout the way iOS does. [mobile-native]
- Zoom stays on: the viewport meta never carries `user-scalable=no` or `maximum-scale=1`; the input zoom they hide is fixed by the 16px rule instead. [mobile-native]
- Fixed headers, bottom bars, sheets and toasts pad themselves with `env(safe-area-inset-*)`, and that padding only works once `viewport-fit=cover` is in the meta. [mobile-native]
- Where a bar needs its own breathing room as well as the inset, take the larger of the two with `max()`, e.g. `padding-bottom: max(1rem, env(safe-area-inset-bottom))`. [impeccable]
- `html` sets `-webkit-text-size-adjust: 100%` so turning the phone sideways does not inflate the text. [mobile-native]
- Hover styles live inside `@media (hover: hover) and (pointer: fine)`; a tap would otherwise leave them stuck on. Nothing a user needs is reachable by hover alone. [mobile-native]
- Controls get more padding under `@media (pointer: coarse)` than under a fine pointer; the input method is read from the media query, never guessed from the screen width. [impeccable]
- Buttons, links and `[role="button"]` carry `touch-action: manipulation` so a tap fires without the double-tap wait. [mobile-native]
- A surface that owns one swipe direction says which axis the browser keeps: `touch-action: pan-y` on a sideways carousel, `none` only on a drag surface the user never has to scroll past. [mobile-native]
- Pressing a control shows feedback on `:active` the moment the finger lands: a 100–160ms ease-out, e.g. `scale(0.97)`, not a change that waits for `click`. [mobile-native]
- The default grey tap flash is removed with `-webkit-tap-highlight-color: transparent`, and only because every tappable thing now has its own `:active` look. [mobile-native]
- An app-like page sets `overscroll-behavior: none` on `html, body` and `contain` on inner scrollers such as a sheet or chat list; a plain reading page keeps pull-to-refresh. [mobile-native]
- Two `theme-color` meta tags, one per `prefers-color-scheme`, each matching the colour at the very top of the page rather than the brand colour. [mobile-native]
- Labels on buttons, tabs and chips are not selectable (`user-select: none`), while body text, addresses and order numbers stay copyable. [mobile-native]
- Primary destinations sit in a bottom bar of two to five labelled items, never only behind a hamburger menu. [ios-hig]
- The actions used most sit in the lower half of the screen where a thumb reaches; nothing tappable sits under the notch or the home indicator. [ios-hig]
- A desktop sidebar folds into either a 48px top bar carrying the screen name and at most one action, or a bottom bar of four or five short-labelled items. [taste]
- Below about 640px a table turns into cards or two-line rows: the name and the key number on the first line, the remaining fields in grey on the second, and no field dropped. [taste]
- The page itself never scrolls sideways; a table that must stay a table scrolls inside its own frame with its first column pinned. [taste]
- KPI tiles go two across on a phone (or a label-left, value-right list), never four squeezed into one row. [taste]
- A chart spans the full width at 160–200px tall, with three or four x-axis labels. [taste]

## Review

- Is every input at least 16px, so iOS does not zoom on focus? [mobile-native]
- Does any full-height or bottom-pinned block still use `100vh` instead of 100dvh or 100svh? [mobile-native]
- Does the viewport meta include `viewport-fit=cover` and `interactive-widget=resizes-content`, and leave out `user-scalable=no` and `maximum-scale=1`? [mobile-native]
- Do the fixed header, bottom bar and any sheet pad by `env(safe-area-inset-*)`, so nothing sits under the notch or the home indicator? [mobile-native]
- Is every `:hover` rule inside a `(hover: hover) and (pointer: fine)` query, and does each tappable element have an `:active` state? [mobile-native]
- Do buttons and links carry `touch-action: manipulation`, and does every swipe surface name the axis the browser keeps? [mobile-native]
- Does each numeric, email or phone field set an `inputmode` or `type` that brings up the matching keyboard? [mobile-native]
- Are there two `theme-color` tags, one for light and one for dark, matching the page's top colour? [mobile-native]
- Are the primary destinations in a bottom bar of two to five items rather than hidden in a hamburger? [ios-hig]
- Do controls grow their padding under `(pointer: coarse)`, and does the bottom bar use `max()` with the safe-area inset? [impeccable]
- At 390px wide, does any table, row or chart push the page into sideways scrolling? [taste]
- At 390px wide, have tables become cards or two-line rows, KPIs two across, and the sidebar a top bar or bottom bar? [taste]
