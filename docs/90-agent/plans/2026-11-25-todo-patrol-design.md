---
status: design-intent
task: task-20261125T124742
date: 2026-11-25
---

# TODO 全表盤點 — design

survey: .fankeel/build/task-20261125T124742/survey.md

## Situation

你在 survey 或任何 gate 開著時，打開 Pane 的 TODO 分頁。

Q1. 本輪 TODO 每一筆都能點開，看它在做什麼（描述、完成條件）。
Q2. 每筆旁邊看得到它這輪的處置（現在做、等、要你決定）。

這一輪先修「點不開」，再做其餘 29 筆。

confirmed: 對，照這樣 — 每一筆都要能點開看任務在做什麼；先修點不開，再做其餘 29 筆。

## Use

- When a gate is open, the user wants to open one 本輪 TODO row, so that they see what that entry is for before approving.

| # | role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block | done when |
|---|---|---|---|---|---|---|---|
| F1 | user | open one pick at a survey gate | 2 | `pane-todo` Pane TODO 分頁 | none new | 本輪 TODO list | the pick's detail (description, 完成條件) shows after one press on its row (`data-action="open-todo"`) |

The approved design-2 mockup (`.fankeel/build/2026-11-25-pane-survey/mockup.html`) already draws F1; this design reuses it rather than drawing it again. What failed was the data, not the screen.

## Approach

One patrol, seven independent groups. Each entry gets the change its TODO already spells out, plus the two approaches decided here (§2 ask, §4 land). The Pane fix comes first, because the user is looking at that tab during every later gate.

## 1. Pane and station screens

- pane-35 「Pane 本輪 TODO｜點不開」: survey line 1 lists each pick as `<id> <title>`; `todosOf` (hooks/pane-survey.ts:58-87) looks a pick up by its leading id first, by title second; the survey skill and the lint at lib/handoff.js:638 require the id. Root cause: hooks/pane-survey.ts:76-77 matches by exact title because the mockup and tests/pane-survey.test.js:129-136 used equal titles.
- survey-8 「盤點 gate 只給 md 無頁」: a patrol survey gate always prints the station gate page url (desktop and phone), and that page lists this round's TODO, each opening its entry. It is the user's own ask at this gate, so it lands with pane-35. Done when one patrol's survey gate prints the url and every listed TODO opens on press (survey-8.md:10).
- pane-34 「Pane TODO survey 開著卻空白」: hooks/pane.ts `surveyOf` draws the newest survey report that carries a `json gate` block when no survey-pending.json exists; hooks/gate.js is unchanged, because a pending file written with `gate.station` off would show the station a gate nothing polls.
- pane-33 「Pane TODO 其餘畫面沒畫」: .fankeel/render.json declares the pane-todo states, so the render reviewer shoots them.
- pane-30 「Pane 遠端 chip 沒反應」: a refused press draws 「session 在跑，等它停下或打 /remote-control」 on the chip for a few seconds (hooks/pane.ts:1044, hooks/pane-svg.ts).
- station-117 「Shell.tsx 大字溢出」: the shell header wraps instead of overflowing at large text (station-ui/src/components/Shell.tsx:130).
- notify-3 「gate 開出時手機收不到」: the /m page polls for a new gate and plays a sound and vibrates; Tailscale only, no push server. The user picked this at the survey gate on 2026-11-25 over Web Push, so a locked phone does not ring; that trade-off is written into notify-3's record and the lock-screen case stays open there.
- judge-9 「判決 HTML 頁打開看不懂」: the record goes inside a closed `<details>`; the top shows plain, conclusion and ask-human only (lib/judgepage.js:294-306).
- station-ui-12 + station-ui-24: one rebuild and one reshoot of the five inventory pages, to ship, recorded.

## 2. ask

- ask-5 「ask 一次只收一題」: skills/fankeel-ask/SKILL.md takes N questions — `judge.js open` once, N briefs, N judges dispatched in one response, `record` once per brief with its own `--slug`, then one docs commit and one version bump. judge.js needs no change (scripts/judge.js:290, :310, :341, :378). Same-topic URLs stay one brief.
- docs-23 「一次研究很多題沒有說明」: docs/01-guide/getting-started.md gets the §7 three steps — same-topic questions become one, the user only reads 等你決定, nothing commits until the last one is in (orca-parallel-agents.md:199-205).
- Done when three unrelated urls give three judgements and one commit, and `node --test` passes (orca-parallel-agents.md:209).

## 3. Foreign model and quota

Not installing model-relay, Orca or any Gemini route; Codex is not wired this round (the user moved it to watch, other-cli-subscription.md:77).

- foreign-model-1: post() moves from scripts/security-local.js:60 into a new lib/foreign.js. A timeout, a non-200 or a malformed reply each exits non-zero; a maskText hit sends nothing at all; the first output line names the model and host; foreign.jsonl counts calls only. The first edit is the failing timeout test (other-model-experiment.md:163-168, :195).
- foreign-model-2: lib/profile.js gets machine-only `foreign.mode` (`off|shadow|on`, default `off`), `foreign.url`, `foreign.model`, `foreign.tasks` and `foreign.via` (`http` only this round). A non-local url needs `--confirm`; a task enters `foreign.tasks` only after it passes bench; `shadow` moves to `on` only after ten shadow runs with no miss — this round writes that rule into `foreign.mode`'s description, and the counting that enforces it lands with foreign-model-3 (other-model-experiment.md:145-172).
- foreign-model-6: count StopFailure `rate_limit` rows first (model-relay-adopt-risk.md:164); then hooks/dispatch-gate.js reads the 7-day quota before the `n <= limit` return (:166) and reminds once over the threshold.
- foreign-model-7: scripts/task.js beside awayPreflight (:2339) reports ANTHROPIC_BASE_URL, HTTPS_PROXY and NODE_EXTRA_CA_CERTS when set and `foreign.mode` is not `off` (other-model-experiment.md:163).

## 4. Land, release and processes

- land-21 「land 自己開的程序沒收」: `land.js clean` closes every process descending from the session's claude pid, found by walking the `ppid` lib/reap.js already returns (new `descendants()`), skipping land's own ancestors and leaving the station serve and foreign tune serves listed; `taskkill /T /F` on win32 as scripts/station.js:225 does. The pid is checked alive and its start time matched first (scripts/station.js:1447-1449). No PID ledger.
- land-22: scripts/version.js:103 and lib/release.js:28 accept `chore: release x.y.z`.
- stall-3: lib/stall.js ranks parentless and root-scanning `find /` processes first, on the same all-image listing.

## 5. Guard and ban table

- guard-20: lib/guard.js:1223 blocks `find` from `/`, a drive root or `~` without `-maxdepth`; `find . -name x` stays allowed.
- verify-11: .fankeel/suite.json gets a `task` tier running a line-match scan that bans `writeSession(` and `renameSync(` outside their owners.

## 6. Cookbook borrowings

- compact-9: measure first with conversation.js; if the summary drops them, hooks/compact.ts:48-57 adds three preserve lines in the order corrections > errors > in progress > done, with a test (claude-cookbook-borrow.md:106).
- retro-3: scripts/cite-check.js checks retro `evidence: turn <n> — "…"` quotes against the transcript, and land runs it before showing the retro diff (claude-cookbook-borrow.md:107).
- render-12: scripts/render.js shoot() takes a clip region; the render reviewer crops small text first.
- eval-4: lib/eval.js asks each case for `<feedback>` and stores it unscored.
- audit-15: audit.json keeps findings; the audit report opens with known / resolved / new, and the reviewer's brief carries the last run's ids (claude-cookbook-borrow.md:110).
- dedup-1: all five steps. Step 1 settles the pairs already found, the design/implementer pair asked of the user at build as a `user` dispatch; then scripts/memory-check.js compares paragraphs across skills, agents and hook text, at most 12 pairs, skipping a baseline list of pairs already judged; audit sends one reader per pair with the four labels and the slimmer sorts into three; the threshold is measured at build, not guessed (semantic-dedup-rules.md:75, :126, :180, :229-237).
- build-22: skills/fankeel-build/SKILL.md and agents/fankeel-reviewer.md carry the stage-registry rerun and the cutNoTitle check, pinned by a test.

## 7. Docs and closing

- design-20: docs/90-agent/records/task-20261125T080438/design-2.md:29-30 says TODO 分頁, not tasks 分頁.
- stall-2 and station-ui-17 close with a dated record naming what handled them.

## 8. Mockup against the real screen, by script

Added at the plan stage: the user asked how to prove the built screen matches the mockup, and chose this round, Pane and station both.

- scripts/mockup-match.js reads every `data-block` in a mockup html (a block the map does not name is a gap, exit 1) and, inside each, the pressable elements (`data-action`, `data-open`) in order.
- It draws the real screen from real data: for the Pane, a survey.md through `parseSurvey` (hooks/pane-survey.ts) and the Pane's row builder (hooks/pane-status.ts), each row's `press` taken as pressable; for a station page, the live DOM through scripts/render.js.
- A map in `.fankeel/mockup-match.json` (its own file, so render.js's config schema stays unchanged) names which real block each mockup `data-block` is (e.g. `picks` → the Pane's `survey` rows), so nothing is guessed.
- It compares block by block and exits 1 with one line per gap — `<block> row <n>: mockup pressable, real not`, `<block>: mockup <a> rows, real <b>` — and 0 when every mockup pressable has a real one.
- skills/fankeel-verify/SKILL.md and the render reviewer's brief run it beside the shots; a non-zero exit is a fix, never `ship`.
- Proves it done: tests/mockup-match.test.js — the design-2 mockup against this task's real survey.md exits 1 naming the 25 rows before pane-35's fix and 0 after; a station gate page fixture with one row missing its link exits 1.

## Upstream binds

Each plan task's brief names its TODO file and every judgement line this spec cites for it, and the implementer reads them first: where an entry's 完成條件 or a judgement's pick says more than its bullet here, the entry and the judgement win. The ask-human options and would-flip conditions of each judgement stay in the judgement.

## Proves it done

- pane-35: tests/pane-survey.test.js parses the real task-20261125T124742 survey.md (short line-1 titles with ids) and every one of the 30 picks has an id and an `open-todo` press — fails now with 5 of 30.
- Verify shoots the live Pane against this task's real survey.md, not a generated page — the check design-2 skipped.
- Every other row: the test its line names in the plan, failing before its change.

## Not in this round

ask-4 (judge.images `ask|local|git`, default `ask`, one single-choice question per image, `later:` on away, are all built; one real-screenshot run of the three modes is left), ask-6 (after ask-5), foreign-model-3 (after 1, 2 and ollama), station-ui-10 (after the reshoot), pane-21 and station-ui-21 (your hands on Desktop), land-23 (after the board task), and every Blocked and Watch entry.
