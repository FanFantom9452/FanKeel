---
status: current
last_verified: 2026-11-09
source_of_truth: lib/badge.js, hooks/inject.js, scripts/task.js
---

# The statusline badge

The one word fankeel writes, how TokenBar renders it, and how to give each stage its own colour.

# Statusline

fankeel writes two files per session. One word to
`~/.claude/modes/<session_id>/fankeel`, which
[TokenBar](https://github.com/FanFantom9452/ClaudeCodeCLI-TokenBar) renders as a
badge among the others on line 1:

```
[FANKEEL:INIT]  [FANKEEL:SURVEY]  [FANKEEL:DESIGN]  [FANKEEL:PLAN]  [FANKEEL:BUILD]  [FANKEEL:VERIFY]  [FANKEEL:AUDIT]  [FANKEEL:LAND]  [FANKEEL:CLASH]
```

And the whole line's worth to `<session_id>/fankeel.lead`, which TokenBar can
promote to **a line of its own above everything**, with the route position, the
files claimed, the guard and the collision count each in a field:

```
▌FANKEEL BUILD   ●●●○○  ⚿ ask  ⚑2  lib/registry.js  rework the colour ramp
▌ Opus 5 | my-project | main ↑2
▌ ctx ███▊░░░░░░  38%  │  5h ██████▌░░░  66%
```

The lead line also carries `root` — the absolute registry root the session
runs under — written for [the station](station.md)'s benefit and ignored by
TokenBar.

**From TokenBar v1.4.1 that happens by itself.** Before it, `$leadPlugin` had to
be set by hand in `tokenbar-config`, and a machine where nobody had set it showed
the badge above and no sign that the other file was being written at all. If the
badge is all you see, that install is older than v1.4.1 — either update it, or
set `$leadPlugin = 'fankeel'` yourself.

The word is the stage, not an intensity. An intensity is a constant you set once
and then stop noticing; a statusline earns its space by showing what changes.
`clash` takes the slot when another live session is in your files, because at that
moment the collision matters more than the stage — and the stage is still in the
injected text.

`init` is the exception that proves it. It is not a stage — it is the moment
between `/fankeel` being submitted and a task existing, which on a large project
is minutes of orienting, mapping and scanning. `hooks/inject.js` raises it from
`payload.prompt` and writes the task-less `init` entry itself, and `task.js start`
overwrites it with the first stage on the route, which `--route` can make
something other than `survey`. It has no colour in TokenBar's palette on purpose:
neutral is the correct colour for "not yet a stage", and giving it a stage colour
would claim it is one.

That trade is forced by the badge having room for one word, and it is not forced
anywhere else. The lead line states the collision in a field of its own — `others`,
rendered `⚑2` — so it keeps the stage in `word`: saying the collision twice there
would cost the one fact on that line with nowhere else to live. `hooks/inject.js`
and `scripts/task.js`'s `showBadge` each write the two files from one collision
check, and neither sends the same word to both.

TokenBar renders a flag it has no palette for on a neutral gray-to-white ramp,
which would make every stage the same colour. From **v1.4.0** it carries one for
these seven, so nothing has to be set up:

| | | | | | | |
|---|---|---|---|---|---|---|
| `survey` | `design` | `plan` | `build` | `verify` | `audit` | `land` |
| 60 | 62 | 67 | 68 | 75 | 78 | 81 |

Dark slate through to sky blue as the stage advances, and `clash` in 196 — the one
badge on that line that is a warning rather than a state. Both TokenBar ports ship
the same seven numbers and were checked against each other rendering them.

The desktop and terminal band and the Pane show the fankeel version, read from the `package.json` under `$.plugin.root` (the plugin the engine actually loaded), and `v?` when it cannot be read.

Before v1.4.0 this was a block you wrote yourself, which is exactly why it now
ships: `tokenbar-config` is never touched by the updater, so a palette written
there is frozen the day it is written. The seventh stage arrived and every
hand-written copy was one short — and a stage with no colour does not read as a
stage without a colour. It reads as a broken badge.

To use your own, name the words in your config: an exact mode word is matched
before the four intensity tiers, and naming any of them replaces all seven, so
carry the whole set.

```powershell
# ~/.claude/tokenbar-config.ps1
$badgeColors.fankeel = @{ off = 240; lite = 245; full  = 250; ultra = 255
                          survey =  39; design = 141; plan  = 170
                          build  = 214; verify =  80; audit = 180
                          land   =  78; clash  = 196 }
```

```sh
# ~/.claude/tokenbar-config.sh
WORD_COLORS="fankeel:survey=39 fankeel:design=141 fankeel:plan=170 fankeel:build=214 fankeel:verify=80 fankeel:audit=180 fankeel:land=78 fankeel:clash=196"
```

# From the fankeel skill

A fixed route made the progress indicator lie in both directions — a two-stage
task sat at 2 of 5 looking permanently unfinished, and a long one got no credit
for the stages it invented. The route is what `●●●○○` on the statusline counts.

When they advance, run `task.js stage <name>`; the statusline reads it, so
`[FANKEEL:DESIGN]` becoming `[FANKEEL:BUILD]` is how they see the move — and on
a TokenBar from v1.4.1 (observed 2026-09-01), the `▌FANKEEL BUILD` lead line above it as well.

[Back to the index](../../README.md) · [Back to the front page](../../../README.md)
