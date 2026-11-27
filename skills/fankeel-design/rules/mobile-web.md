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
- Fixed headers, bottom bars, sheets and toasts pad themselves with `env(safe-area-inset-*)`, and that padding only works once `viewport-fit=cover` is in the meta; content that scrolls under a fixed bottom bar is padded by the bar's height plus the inset, so its last row is never hidden. [mobile-native] [designmotionhq]
- Where a bar needs its own breathing room as well as the inset, take the larger of the two with `max()`, e.g. `padding-bottom: max(1rem, env(safe-area-inset-bottom))`. [impeccable]
- `html` sets `-webkit-text-size-adjust: 100%` so turning the phone sideways does not inflate the text. [mobile-native]
- Hover styles live inside `@media (hover: hover) and (pointer: fine)`; a tap would otherwise leave them stuck on. Nothing a user needs is reachable by hover alone. [mobile-native]
- Controls get more padding under `@media (pointer: coarse)` than under a fine pointer, and the 44 by 44px touch target applies there; a fine pointer keeps the desktop density. The input method is read from the media query, never guessed from the screen width. [impeccable] [designmotionhq]
- Buttons, links and `[role="button"]` carry `touch-action: manipulation` so a tap fires without the double-tap wait. [mobile-native]
- A surface that owns one swipe direction says which axis the browser keeps: `touch-action: pan-y` on a sideways carousel, `none` only on a drag surface the user never has to scroll past. [mobile-native]
- Pressing a control shows feedback on `:active` the moment the finger lands: a 100–160ms ease-out, e.g. `scale(0.97)`, not a change that waits for `click`. [mobile-native]
- The default grey tap flash is removed with `-webkit-tap-highlight-color: transparent`, and only because every tappable thing now has its own `:active` look. [mobile-native]
- An app-like page sets `overscroll-behavior: none` on `html, body` and `contain` on inner scrollers such as a sheet or chat list; a plain reading page keeps pull-to-refresh. [mobile-native]
- Two `theme-color` meta tags, one per `prefers-color-scheme`, each matching the colour at the very top of the page rather than the brand colour. [mobile-native]
- Labels on buttons, tabs and chips are not selectable (`user-select: none`), while body text, addresses and order numbers stay copyable. [mobile-native]
- Primary destinations sit in a bottom bar of two to five labelled items, never only behind a hamburger menu; a navigation of more than five items shows its four most-used destinations plus a fifth labelled More item that opens a sheet listing the rest, so the bar never exceeds five. [ios-hig]
- The actions used most sit in the lower half of the screen where a thumb reaches; nothing tappable sits under the notch or the home indicator. [ios-hig]
- A desktop sidebar folds into either a 48px top bar carrying the screen name and at most one action, or a bottom bar of four or five short-labelled items. [taste]
- Below 600px a table turns into cards or two-line rows: the name and the key number on the first line, the remaining fields in grey on the second, and no field dropped. [taste]
- The page itself never scrolls sideways; a table that must stay a table scrolls inside its own frame with its first column pinned. [taste]
- KPI tiles go two across on a phone (or a label-left, value-right list), never four squeezed into one row. [taste]
- A chart spans the full width at 160–200px tall, with three or four x-axis labels. [taste]

### Installable web app

- The manifest holds `name`, `short_name`, `start_url` inside its scope, a `display` of standalone, minimal-ui, fullscreen or window-controls-overlay, and PNG icons at 192 and 512 square, is linked with `<link rel="manifest">` and served as `application/manifest+json`. [webdev]
- A maskable icon is its own `icons` entry with `purpose: "maskable"`, never combined with `any`; its artwork keeps inside a centred circle of radius 40% of the width on an opaque, full-bleed background. [webdev]
- An SVG icon always has a raster fallback in the same manifest. [webdev]
- `background_color` equals the colour the first paint shows, since the splash screen is built from `name`, `background_color` and the icon. [webdev]
- A non-standard display mode is requested through `display_override` in preference order, with a plain `display` value as the last fallback. [webdev]
- Inside `@media (display-mode: standalone)` the header shows an in-app back control, since an installed window has no browser back. [webdev]
- A multi-page app that draws no in-app navigation declares `minimal-ui`, not `standalone`, so the browser supplies back and forward. [mdn]
- `document.title` updates on every route change, because it is the window title and the alt-tab label in an installed app. [webdev]
- With `window-controls-overlay` in `display_override`, the header takes its box from `env(titlebar-area-x)`, `-y`, `-width` and `-height` with fallbacks, so nothing sits under the window buttons on desktop. [mdn]
- The page treats display mode as a style hook, not as proof of installation; install state comes from the `appinstalled` event. [mdn]
- The page catches `beforeinstallprompt`, calls preventDefault, stores the event, and calls `prompt()` only from a click handler on its own install control, once; the stored event is dropped after `userChoice`. [webdev]
- The install control appears only after an interest signal (a return visit, a sign-in or a completed task), never on first paint. [webdev]
- The install control sits in the navigation menu, settings or header, and never in a core task flow such as below a login submit. [webdev]
- Every install promotion can be dismissed and the dismissal is remembered; it re-offers only after a change in the relationship such as a sign-in or purchase; a snackbar-style offer appears after a few interactions and, because it carries the Install action, stays until dismissed (a11y.md: a toast with an action does not time out). [webdev]
- The install control hides on `appinstalled` and the stored event is cleared, since installing can also happen from browser UI. [webdev]
- A dedicated offline page exists, is precached during service worker `install`, and is served as the last catch when both cache and network fail for a navigation. [webdev]
- A write that fails offline goes to an IndexedDB outbox and the page says the send failed but the data was kept, rather than losing it or pretending success. [webdev]
- Old caches are deleted in `activate`, using version-named caches filtered by prefix so another app's caches are untouched. [webdev]
- When a new worker is `waiting`, a non-blocking toast or banner says an update is ready with a Reload action; `skipWaiting` runs only after the user taps it, and the page reloads on `controlling`. [workbox]
- Transient state such as unsaved form text is saved before the update reload, and restored after. [workbox]
- A tab left open for long calls `registration.update()` on a timer, for example hourly, so the update prompt can appear without navigation (browsers otherwise check on navigation and throttle to 24 hours). [webdev]

## Review

- Is every input at least 16px, so iOS does not zoom on focus? [mobile-native]
- Does any full-height or bottom-pinned block still use `100vh` instead of 100dvh or 100svh? [mobile-native]
- Does the viewport meta include `viewport-fit=cover` and `interactive-widget=resizes-content`, and leave out `user-scalable=no` and `maximum-scale=1`? [mobile-native]
- Do the fixed header, bottom bar and any sheet pad by `env(safe-area-inset-*)`, so nothing sits under the notch or the home indicator? [mobile-native]
- Is every `:hover` rule inside a `(hover: hover) and (pointer: fine)` query, and does each tappable element have an `:active` state? [mobile-native]
- Do buttons and links carry `touch-action: manipulation`, and does every swipe surface name the axis the browser keeps? [mobile-native]
- Does each numeric, email or phone field set an `inputmode` or `type` that brings up the matching keyboard? [mobile-native]
- Are there two `theme-color` tags, one for light and one for dark, matching the page's top colour? [mobile-native]
- Are the primary destinations in a bottom bar of two to five items rather than hidden in a hamburger (six or more: four plus a labelled More that opens a sheet)? [ios-hig]
- Do controls grow their padding under `(pointer: coarse)`, and does the bottom bar use `max()` with the safe-area inset? [impeccable]
- At 390px wide, does any table, row or chart push the page into sideways scrolling? [taste]
- At 390px wide, have tables become cards or two-line rows, KPIs two across, and the sidebar a top bar or bottom bar? [taste]

### Installable web app

- Does the manifest have all six members and the right content type? [webdev]
- Is the maskable icon separate, opaque, with the logo inside the 40%-radius circle? [webdev]
- Does every SVG icon have a PNG sibling? [webdev]
- Does the splash colour match the page's initial background? [webdev]
- If display_override is used, does a valid display value also exist? [webdev]
- Is there a back control that appears only in standalone? [webdev]
- If no back control exists, is the display value minimal-ui? [mdn]
- Does the title change with each route? [webdev]
- Does the header read the titlebar-area variables and clear the window buttons? [mdn]
- Is any logic assuming standalone means installed? [mdn]
- Is prompt() called only from a click, and only once per stored event? [webdev]
- Is the install offer tied to a signal rather than page load? [webdev]
- Is the offer outside every core flow? [webdev]
- Is dismissal remembered, and does a snackbar offer carrying an action stay until dismissed rather than timing out? [webdev]
- Does the control disappear after install by any route? [webdev]
- Is /offline.html precached and returned when a navigation fails offline? [webdev]
- After a failed submit offline, does the UI say the data is saved to send later? [webdev]
- Are cache names versioned and pruned on activate? [webdev]
- Is a waiting worker surfaced with a Reload button, activated only on tap? [workbox]
- Is a draft in progress kept across the update reload? [workbox]
- Does a long-lived tab poll for updates? [webdev]
