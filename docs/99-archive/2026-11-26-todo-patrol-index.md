---
status: current
task: task-20261126T085711
date: 2026-11-26
---

# TODO 全表盤點 11-26 Implementation Plan — index

**Goal:** land the 2026-11-26 patrol — ship 0.256.0 so the Pane picks show, a time limit on whole-tree searches, the task-card schema and `down` card fix, lock-screen Web Push, and the rest of the survey's do-now entries.
**Spec:** [2026-11-26-todo-patrol-design.md](2026-11-26-todo-patrol-design.md)
**Planned at:** eb7009bb5

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `lib/profile.js` | E1 | G | E adds machine-only `notify.push` (`off`, `on`, builtin `off`); every other key, `foreign.mode` included, unchanged; G reads `foreign.mode` through `profileFor(root)` as it is today |
| `assets/station-v2/app.js` | E2 | B | E2 rebuilds the bundle once with its /m changes; B shoots the station from that bundle and changes nothing under `assets/station-v2/` |
| `lib/webpush.js` | E1 | E2 | the exports E1's Task 1 `Produces:` names (VAPID keys, subscriptions, encrypt and send, `tick`, `SW_PUSH`), read unchanged by E2 |
| `station-ui/src/components/Mobile.css` | none (unchanged) | B | no group changes it; the /m control uses existing class names, so `.m-away-sum` (`:63`) is as B's 305/412 shots expect |
| `.fankeel/render.json` | J | B | J adds pages `judge-batch` and `judge-batch-412` (url `build/judge-batch/index.html`) below `pane-todo-412`; every other page unchanged, which B's shots read |
| `agents/fankeel-render-reviewer.md` | C | B | C adds one sentence (the whole-tree search rule guard-20 names) and changes no shooting step; B dispatches the render reviewer as it is after that |
| `wanted` | E1 | E2 | `lib/webpush.js` `wanted(configDir) → boolean` — `notify.push` is `on` and at least one subscription is stored |
| `pushOn` | E1 | E2 | `lib/webpush.js` `pushOn(configDir) → boolean` — `notify.push` is `on` |
| `publicKey` | E1 | E2 | `lib/webpush.js` `publicKey(configDir) → string`, base64url of the 65-byte VAPID public key |
| `addSubscription` | E1 | E2 | `lib/webpush.js` `addSubscription(configDir, { endpoint, p256dh, auth }, { device?, anyHost? }) → { ok: true, count } \| { ok: false, reason }` |
| `removeSubscription` | E1 | E2 | `lib/webpush.js` `removeSubscription(configDir, endpoint) → boolean` |
| `SW_PUSH: string` | E1 | E2 | `lib/webpush.js` `SW_PUSH`, the service-worker push handler source E2 appends to the `/sw.js` route |
| `OFF_TEXT: string` | E1 | E2 | `lib/webpush.js` `OFF_TEXT`, the text /m shows while `notify.push` is off |
| `lib/mobile.js` | none (exists) | E1, E2 | `mobileModel(model, now, host, hidden, look, me, others, more).gates` (`:191-233`), each `{ id, stage, questions, since, until, ... }`, read as it is; no group changes the file |
| `docs/01-guide/profile.md` | E1 | E2 | E1 adds one `notify.push` paragraph (how to turn it on); E2 reads it unchanged for the iPhone task |
| `lib/reap.js` | none (exists) | C, D | `processes(list, fail)` with `list` `'*'` → `{ pid, ppid, name, cmd, started }[]`, and `descendants(procs, rootPid, exceptPids = []) → number[]`, read as they are; no group changes the file |

## Groups

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A release | [2026-11-26-todo-patrol-a-release.md](2026-11-26-todo-patrol-a-release.md) | §1 | `docs/90-agent/reports/2026-11-26-release-check.md` | 40 | none | none |
| B shots | [2026-11-26-todo-patrol-b-shots.md](2026-11-26-todo-patrol-b-shots.md) | §2 | `docs/90-agent/reports/2026-11-26-patrol-shots.md`, `station-ui/src/components/Shell.tsx` | 150 | none | C (`agents/fankeel-render-reviewer.md`), E2 (the bundle it shoots), J (`.fankeel/render.json`) |
| C guard | [2026-11-26-todo-patrol-c-guard.md](2026-11-26-todo-patrol-c-guard.md) | §3 | `lib/guard.js`, `tests/guard-search-time.test.js`, `lib/stall.js`, `tests/stall-orphan-search.test.js`, `tests/guard-search-scope.test.js`, `agents/fankeel-reader.md`, `agents/fankeel-implementer.md`, `agents/fankeel-verifier.md`, `agents/fankeel-render-reviewer.md` | 500 | none | none |
| D card | [2026-11-26-todo-patrol-d-card.md](2026-11-26-todo-patrol-d-card.md) | §4 | `docs/90-agent/reference/task-card.md`, `tests/task-card-schema.test.js`, `lib/taskcard.js`, `scripts/task.js`, `scripts/land.js`, `tests/down-card.test.js`, `tests/land-reap-down.test.js`, `docs/README.md`, `skills/fankeel-land/SKILL.md` | 500 | none | none |
| E1 push-lib | [2026-11-26-todo-patrol-e1-push-lib.md](2026-11-26-todo-patrol-e1-push-lib.md) | §5 (keys, encryption, `notify.push`) | `lib/webpush.js`, `tests/webpush.test.js`, `lib/profile.js`, `docs/01-guide/profile.md`, `docs/90-agent/reference/profile-keys.md`, `tests/notify-gone-profile.test.js`, `tests/notify-gone-guide.test.js`, `tests/notify-gone-lib.test.js`, `tests/notify-gone-reference.test.js` | 500 | `notify.push`, `lib/webpush.js` | none |
| E2 push-station | [2026-11-26-todo-patrol-e2-push-station.md](2026-11-26-todo-patrol-e2-push-station.md) | §5 (station loop, /m control, bundle), F1 | `scripts/station.js`, `station-ui/src/components/Mobile.tsx`, `assets/station-v2/app.js`, `tests/push-gate.test.js`, `tests/notify-gone-station.test.js` | 450 | the rebuilt bundle | E1 |
| F memory | [2026-11-26-todo-patrol-f-memory.md](2026-11-26-todo-patrol-f-memory.md) | §6 | `hooks/compact.ts`, `tests/compact.test.js`, `scripts/memory-check.js`, `tests/memory-check.test.js`, `agents/fankeel-slimmer.md`, `skills/fankeel/SKILL.md`, `skills/fankeel-survey/SKILL.md`, `.fankeel/audit.json` | 300 | none | none |
| G bench | [2026-11-26-todo-patrol-g-bench.md](2026-11-26-todo-patrol-g-bench.md) | §7 | `scripts/bench.js`, `lib/bench.js`, `tests/bench-foreign-runner.test.js` | 350 | none | E1 (reads `lib/profile.js`) |
| H tune | [2026-11-26-todo-patrol-h-tune.md](2026-11-26-todo-patrol-h-tune.md) | §8 | `scripts/tune.js`, `tests/tune-done-block.test.js`, `.fankeel/suite.json`, `lib/suite.js`, `lib/lenses.js`, `scripts/suite.js`, `agents/fankeel-retro.md`, `tests/ban-task-layer.test.js` | 500 | none | none |
| I reports | [2026-11-26-todo-patrol-i-reports.md](2026-11-26-todo-patrol-i-reports.md) | §9 | `docs/90-agent/reports/2026-11-26-cache-rewrites.md`, `docs/90-agent/reports/2026-11-26-trovara-trial.md`, `docs/90-agent/todo/foreign-1.md` | 120 | none | none |
| J askpage | [2026-11-26-todo-patrol-j-askpage.md](2026-11-26-todo-patrol-j-askpage.md) | §10 | `lib/judgepage.js`, `scripts/judge.js`, `tests/judge-batch-page.test.js`, `.fankeel/render.json`, `skills/fankeel-ask/SKILL.md` | 350 | none | none |

build order: A, C, D, E1, F, H, I and J at once; then E2 (after E1) and G (after E1); then B (after C, E2, J). H Task 3 (the suite task tier) goes out last of all, after every other task is complete, because once it lands every `ledger.js complete` needs a `suite.js --task` record.

`tests/notify-gone-settings.test.js` and `hooks/pane-band.ts` are a neighbour session's untracked files: no group owns or edits them.

Each group closes its TODO entries through `record.js write` at land, not by editing the entry files — D's two included: land-21 closes, and land-23 stays open with its body cut to the board diagram, the risk-graded evidence, the design-redo count and the user approving a real card; §11's closes, Watch moves and restamps run the same way at land, with no group.

## Coverage

| spec | group |
|---|---|
| §1 pane-34, pane-35, release | A |
| §2 pane-33, station-117, station-ui-10 | B |
| §3 guard-21, guard-20 | C |
| §4 land-23 (schema, down card), land-21 | D |
| §5 notify-3 | E1, E2 |
| §6 compact-9, dedup-1 | F |
| §7 foreign-model-3 | G |
| §8 tune-11, verify-11 | H |
| §9 cache-2, cache-3, foreign-1 | I |
| §10 ask-6 | J |
| §11 ask-5, eval-4, mockup-2 close; station-ui-21, pane-30, pane-21, station-103 to Watch; restamps | land, no group |
