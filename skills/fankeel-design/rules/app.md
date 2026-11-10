---
status: current
last_verified: 2026-11-10
source_of_truth: distilled on 2026-11-10 from @ux_snacks and @ux_dose, impeccable reference/onboard.md, ios.md, android.md and adapt.native.md; see docs/90-agent/judgements/2026-11-10-tiktok-ux-by-project-type.md
---

# app — rules for a phone-first product

Loaded by a mockup when `scripts/design-traits.js` returns `app`, after the guide and `operate` — or without `operate` when `--nature landing --saas` is given: the surface is then persuade, `operate` is not loaded, and this module is not loaded either, so read `saas.md` alone. The guide's Type rules for CJK text win over every line here; this module sets no line-height, letter-spacing or font size.
Touch mechanics, the bottom bar's item count and safe areas belong to `rules/mobile-web.md` when it is loaded; without it, take the guide's touch-target floor. Where a line here disagrees with another loaded module, the older module wins.
The native conventions are drawing rules: the render reviewer shoots only web mockups, so a person checks them.

## Draw

- The bottom bar carries top-level destinations only; actions live inside screens, and one app keeps one navigation pattern throughout. [ux-snacks]
- A screen's main action sits within the thumb's reach in the lower third; a destructive action sits away from it. [ux-dose]
- A bottom sheet holds a short task or a choice tied to the current screen and can be swiped away; a modal dialog is kept for a decision that blocks the task. [ux-dose]
- Onboarding asks one question per screen, shows progress, and every step but the essential one can be skipped. [ux-snacks]
- Onboarding ends with the product doing something for the user in the first minute, not with a tour of features. [impeccable]
- A permission prompt comes when the feature needs it, after one screen saying what the user gains, with a Not now that leaves the app usable. [ux-snacks]
- The user picks notification categories in settings, and each notification opens the screen it is about. [ux-snacks]
- Settings are grouped under short headings, most used first; a long settings list has a search field. [ux-snacks]
- Streaks, badges and leaderboards reward a behaviour the user already wants; a missed streak is forgiven once rather than reset silently. [ux-snacks]
- A list keeps its scroll position when the user comes back from a detail screen. [ux-dose]

### Native conventions

- On iOS the tab bar sits at the bottom, a large title collapses on scroll, and back is an edge swipe plus a top-left chevron naming the previous screen; touch targets are 44pt. [ios-hig]
- On Android the navigation bar sits at the bottom, or a navigation rail on wide screens, under a top app bar; the system back gesture and button always go one step back; touch targets are 48dp. [material]
- The primary action on Android may be a floating action button; on iOS it sits in the navigation bar or in the content, never floating. [material]
- Use the platform's own controls, iOS switches, action sheets and pickers, Android switches, menus and snackbars, rather than one custom look drawn twice. [ios-hig]
- Layouts survive the largest system text size without clipping; text wraps rather than truncates. [ios-hig]
- Sharing, date picking and file choosing go through the system's own sheets. [material]

## Review

- Does the bottom bar hold destinations only, with one navigation pattern throughout? [ux-snacks]
- Is each screen's main action within thumb reach in the lower third? [ux-dose]
- Is each sheet a short task tied to its screen, and each modal a blocking decision? [ux-dose]
- Does onboarding ask one question per screen, show progress, and let the non-essential steps be skipped? [ux-snacks]
- Does each permission prompt follow a screen stating the gain, with a Not now? [ux-snacks]
- Are settings grouped with the most used first? [ux-snacks]
- Does it read as native or like a ported web page: tab bar, back gesture, platform controls, 44pt or 48dp targets? [impeccable]
- Does the layout survive the largest system text size without clipping? [ios-hig]
