---
status: design-intent
---

# Design rules by project nature

**Judgement:** [2026-11-10-tiktok-ux-by-project-type.md](../judgements/2026-11-10-tiktok-ux-by-project-type.md) — pick D, with the user's answer: `app.md` carries native iOS／Android conventions as drawing rules only.

## 1. Rule modules

- `universal.md` loads for every mockup and holds the rules three TikTok accounts share (@ux_snacks, @ux_dose, @uxerflow), each tagged with its account.
- `landing.md` loads when the surface is persuade: first screen, proof, pricing, navigation, one motion moment.
- `app.md` loads when the nature includes app: bottom-bar destinations, sheets, onboarding, permissions, settings, and a `### Native conventions` section for iOS and Android.
- Where a new module and an older module disagree, the older module wins; the header of each new module says so.

## 2. Loading by nature

- `users.md` may carry one `nature:` line naming any of `tool`, `saas`, `app`, `landing`, comma-separated.
- With no `--surface`, a nature of only `landing` means persuade; any other nature means operate.
- `saas` loads when the surface is operate and the nature includes saas, or on `--saas` as today.
- `app` loads when the nature includes app and the surface is not persuade.
- `--nature <list>` on `scripts/design-traits.js` overrides the map's line.
- A project with no `nature:` line loads what it loads today, plus `universal`.

## 3. Where it is written down

- The survey skill's user map lists the `nature:` line, proposed from the repository and confirmed by the user.
- The design skill's design-traits sentence says `--saas` is for a map with no `nature:`.
- A decision page records the change and amends the 2026-11-09 decision's "native not done" line.

## Files

| file | change |
|---|---|
| `skills/fankeel-design/rules/universal.md` | new |
| `skills/fankeel-design/rules/landing.md` | new |
| `skills/fankeel-design/rules/app.md` | new |
| `lib/designtraits.js` | reads `nature:` |
| `scripts/design-traits.js` | `--nature` |
| `skills/fankeel-survey/SKILL.md` | `nature:` line in the user map |
| `skills/fankeel-design/SKILL.md` | the `--saas` clause |
| `docs/03-decisions/2026-11-10-design-rules-by-nature.md` | new decision |

## What proves it done

| check | fails today because |
|---|---|
| a `nature: landing` fixture loads `landing`, `universal`, `a11y`, `data-extremes` and not `operate`, `saas`, `app` | there is no landing module, and a user map loads operate |
| a `nature: app` fixture with a phone in render.json loads `app` and `mobile-web` | there is no app module |
