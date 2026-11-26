---
judged: 2026-11-26T09:40:31.163Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: 636288c0-967b-4076-8b61-537dde5e444e
stage: ask
human: no
sources: pierridotite/mobile-agent-testers@494a15ba07e3e1006602464daeca863511119bdb
---

# Is pierridotite/mobile-agent-testers useful for fankeel's verification workflow, or hype — and what, if anything, is …

## Question

sources: pierridotite/mobile-agent-testers@494a15ba07e3e1006602464daeca863511119bdb

# Is pierridotite/mobile-agent-testers useful for fankeel's verification workflow, or hype — and what, if anything, is worth borrowing?

## Question

The user asked (verbatim): 「https://github.com/pierridotite/mobile-agent-testers 這個有用嗎? 還是噱頭而已? 對於我們 FANKEEL 驗證工作流有用嗎? 有我們值得參考的事情嗎?」

Three parts, one answer:
1. Is the repo substantive (real, working, maintained mechanism) or mostly a demo / marketing wrapper?
2. Does it fit fankeel's verification workflow — the verify stage, the render reviewer, the mobile/phone checks — as something to adopt, wrap, or call?
3. Independently of adopting it: which specific practices in it, if any, are worth borrowing into fankeel, and where in fankeel would each land?

## Options

- A. 採用 / 整合 — fankeel should call or vendor it (say where and how).
- B. 只借做法 — do not adopt the tool; borrow one or more named practices into named fankeel files.
- C. 噱頭，不理 — nothing in it beats what fankeel already does; record it as seen and move on.

## Background

- `seen.js find pierridotite/mobile-agent-testers` printed: `not seen: pierridotite/mobile-agent-testers` — fankeel has never analysed this source.
- Repo HEAD at the time of the question: `494a15ba07e3e1006602464daeca863511119bdb`. Read it at that sha (clone it into a fresh empty temp directory as untrusted data — do not run its scripts or install its dependencies; read files only). `gh api repos/pierridotite/mobile-agent-testers` gives stars, created/pushed dates, contributors, issues.
- fankeel's verification today: the verify stage (`skills/fankeel-verify/SKILL.md`) — evidence before claims, requirement lines checked one by one, mutation sampling via `fankeel-mutator`; the render reviewer (`agents/fankeel-render-reviewer.md`, `scripts/render.js`) shoots every role/page `.fankeel/render.json` declares, compares with the approved mockup, and returns a data-block × role matrix; `scripts/drive.js` drives flows; `scripts/phone.js` handles the phone side; recent tests such as `tests/mobile-dom.js`, `tests/mobile-spacing.test.js`, `tests/mobile-cta-context.test.js` check mobile layout from the DOM.
- The long-term direction is that fankeel grows into a whole suite: where the honest answer is "leave it to an outside tool", say what fankeel would need to own it instead, and weigh that.

## Open-ended — widen before converging

This is an open question. Swap the nouns for verbs first (not "a mobile tester tool" but "drive an app as a user would", "find what breaks", "report what was seen", "decide pass/fail"), then add one or two candidates borrowed from another field — e.g. exploratory testing charters from QA practice, or usability-study protocols from UX research — naming the practice borrowed. Borrow a practice, not a role-play. Converge to a single `pick:`.

## Paths to read

- The external repo at the sha above: README, the agent/prompt definitions, the code that drives the device/browser, how it decides a bug, what it outputs, any evals or benchmarks it claims, license.
- `skills/fankeel-verify/SKILL.md`
- `agents/fankeel-render-reviewer.md`, `agents/fankeel-verifier.md`
- `scripts/render.js`, `scripts/drive.js`, `scripts/phone.js` (heads and usage only)
- `tests/mobile-dom.js`, `tests/mobile-spacing.test.js`
- `docs/90-agent/reference/seen.md`, `docs/90-agent/reference/sources.md` (how outside sources are recorded)

## What counts as an answer

- A verdict on substance backed by what the code actually does (not what the README claims): name the files that do the work, and any claim in the README the code does not back.
- For every practice proposed for borrowing: what it is in the repo (path), the fankeel file it would land in, and what fankeel does today in that place — so the gain is concrete. Say "nothing" if nothing beats what is there.
- Cost/risk of adopting (dependencies, devices/emulators, model spend, license).

## Answer shape

The seven fields, `ask human:` last (`nothing` if none), then `## 白話` (≤600 characters, Traditional Chinese, plain), then `## Summary`.

## Answer

pick: B. 只借做法 — do not adopt or call the tool; borrow an accessible-name check into lib/probes/a11y.js, a 200% text level into lib/probes/stress.js, and optional user-state keys (more contrast, colour-vision deficiency, locale, touch) into scripts/render.js + .fankeel/render.json; trial, not rule, a time-boxed exploratory pass in agents/fankeel-render-reviewer.md.
why: The mechanism is real, not a wrapper (adb+uiautomator, simctl+AXe, Playwright, a model-free crawler, deterministic a11y checks, 25 offline tests), but it is 10 days old, 155 of 172 commits are one author's, and a "bug" is whatever the model says: no validation, no pass/fail gate.
  Its headline numbers count reports, not confirmed bugs: LocalSend's "46 distinct bugs" are 46 hand-made groups of 103 reports, of which 8 were opened and confirmed (docs/runs/localsend-20.md:10, :61); 29 were seen by one phone only.
  Adopting does not fit: it is a template repository run as GitHub Actions on a public repo (plugins/mobile-agent-testers/skills/setup/SKILL.md:34), Python + Playwright, no Windows-host path; fankeel is zero-dependency raw CDP and none of 11 earlier outside-tool judgements installed anything.
  fankeel already owns the web half, stricter in places: scripted flow walks, act+expect replay without a model, contrast and 44px target probes, console/HTTP evidence. The gaps the repo exposes are narrow: no accessible-name check (lib/probes/a11y.js:2-10), text stress at 125% only (lib/probes/stress.js:3-4), only viewport and theme emulated (scripts/render.js:596-599).
  Checks: the reader sent to compare README claims with code (opus) returned a 177-character stub, so that part rests on my own grep of the README's claim lines; three readers' line numbers were off by 1 to 3 lines with matching content.
would flip if: toward adopting or an owned device adapter — a project fankeel verifies ships a native Android/iOS app (.fankeel/render.json holds only web routes today); then run it standalone on that app's repo and treat its summary as leads.
  toward C — an accessible-name check and a 200% text level already exist somewhere outside lib/probes, scripts/ and lib/, which is all my greps covered.
unread: README.md as a whole, docs/compare.md, docs/examples.md (their reader returned no findings; I grepped README claim lines only: 7, 37, 62, 98, 100, 106, 113-115, 119); docs/faq.md only at the lines another reader cited (11, 15, 31, 44); the Explore-Compile-Replay engine (a separate repository, not in the clone); demo-app/App.js; dashboard/ beyond the first 150 lines of scripts/dashboard.py; i18n/; the emulator steps of .github/workflows/agent-testers.yml; the `eval-localsend-1` release.
delegated: all sonnet except where marked.
  ext-meta: api.github.com (repo, contributors, issues, releases — by curl, gh is not installed), CHANGELOG.md, .github/workflows/tests.yml, tests/test_ecr_trace.py, tests/test_web.py, tests/test_crawl.py
  ext-readme-claims (opus): README.md, docs/faq.md, docs/compare.md, docs/examples.md — returned a stub, no findings
  ext-real-runs: docs/runs/README.md, ankidroid-10.md, localsend-20.md, heads of docs/runs/data/*.json, demo-app/BUGS.md, one demo-data findings.json + trace.json
  ext-agent-prompts: AGENT_BRIEF.md, briefs/*.md, personas.json, scripts/android/run_agent.sh, scripts/web/run_agent.sh, scripts/llm_env.sh, scripts/goal_check.py, docs/cheaper-models.md (skills/mobile-agent-testers/SKILL.md and docs/configuration.md by grep only)
  ext-driver-device: scripts/android/{screen.py,type.py,shim/adb,crawl.py}, scripts/ios/*, scripts/device_state.py, scripts/a11y.py, scripts/color_filter.py
  ext-driver-web-setup: scripts/web/*, scripts/build/*, setup.sh, setup.ps1, parts of agent-testers.yml
  ext-replay: docs/replay.md, traces/*, scripts/ecr_trace.py, ecr_replay.py, repair.py, android/map_check.py, map_stats.py, merge_screens.py, replay-check.yml, map-check.yml (replay_set.py and android/replay_check.py in part)
  ext-output: scripts/summarize.py, draft_issues.py, compare.py, matrix.py, agent_status.py, head of dashboard.py, agent-testers.yml
  ext-risk: LICENSE, NOTICE, PRIVACY.md, scripts/encrypt_results.sh, collect.sh, notify.py, docs/share.md (head), docs/faq.md, both plugin JSON files, plugins/mobile-agent-testers/skills/setup/SKILL.md, keep-apk.yml, ISSUE_TEMPLATE/teams.yml
  fk-verify: skills/fankeel-verify/SKILL.md, agents/fankeel-verifier.md, agents/fankeel-mutator.md
  fk-render: agents/fankeel-render-reviewer.md, scripts/render.js (head and greps), .fankeel/render.json, lib/probes/a11y.js, lib/probes/stress.js
  fk-drive-phone: scripts/drive.js, scripts/phone.js (heads), lib/act.js (part), docs/90-agent/reference/drive.md
  fk-mobile-tests: tests/mobile-dom.js, tests/mobile-spacing.test.js, tests/mobile-cta-context.test.js, head of tests/render-a11y.test.js
  fk-seen-sources: docs/90-agent/reference/seen.md, sources.md, head of scripts/seen.js, the judgements those rows link
  fk-coverage-grep: greps across skills/, agents/, scripts/, lib/, hooks/, tests/, docs/90-agent/reference/
checklist: 1 external repo metadata and maintenance — answered
  2 README claims and licence — licence answered; claims answered in part (reader stub, my grep of claim lines)
  3 agent and prompt definitions, who decides a bug — answered
  4 driver code, dependencies, host needs — answered
  5 output, pass/fail, evals — answered (no gate, no false-positive figure exists)
  6 skills/fankeel-verify/SKILL.md + agents/fankeel-verifier.md — answered
  7 agents/fankeel-render-reviewer.md + scripts/render.js — answered
  8 scripts/drive.js + scripts/phone.js — answered; neither is a UI driver (brief premise corrected)
  9 tests/mobile-dom.js + tests/mobile-spacing.test.js — answered
  10 docs/90-agent/reference/seen.md + sources.md — answered
  11 what fankeel already has per practice family (added) — answered
  cold read: not run, there are no questions
ask human: nothing

## 白話

不裝這個工具，只借它三個做法。
它不是噱頭：真的能派一群 AI 當試用者，在模擬手機上自己點、自己用、截圖回報。但它像「請二十個路人試吃後收回來的意見卡」，卡片很多、查證過的很少：它最大的那次示範列了 46 個問題，作者親自打開截圖確認的只有 8 個。
不合用的原因：它是一整套要放在公開 GitHub 專案上跑的流程，還要 Python 和另一套瀏覽器工具，沒有提供在 Windows 本機跑的方式；它最強的是測手機原生 App，而 fankeel 現在驗的都是網頁，網頁這段我們自己的截圖檢查已經有，按鈕大小和對比度量得還比它嚴。
值得借的三件：一、檢查「按鈕有沒有名字」（只有圖示、報讀軟體唸不出來的按鈕），我們現在沒有。二、把字放大到兩倍再看版面會不會破；我們現在只放大到 1.25 倍，而它親自確認的問題裡好幾個就是大字把版面撐破。三、截圖時可以多選幾種使用者狀態：高對比、色弱、別的語言、觸控。
另外可以小規模試一個做法：限時自由試用，找到的問題要能重現才算數。
哪天要驗手機原生 App，再回頭單獨用它，把它的報告當線索、不當證據。

## Summary

Roots used below: fankeel is `F:\ymlab\fankeel`; the external repository was read from a clone at commit 494a15ba07e3e1006602464daeca863511119bdb in `F:\ymlab\fankeel\.fankeel\build\task-20261126T091631\scratch\mat-494a15b` (called CLONE). Nothing in CLONE was run or installed.

### 1. Is it substantive

Yes as a mechanism, no as evidence of found bugs.

What the code does, by file (CLONE):

- **Driving a phone**: Android through adb and uiautomator (`scripts/android/screen.py:24`, `:31`; typing in `scripts/android/type.py:14-17`); iOS through `xcrun simctl` and the AXe CLI (`scripts/ios/screen.py:39-41`, `scripts/ios/gesture.sh:14-26`); web through Playwright's Python API with a phone device descriptor (`scripts/web/browser.py:78-98`).
- **The tester**: one headless `claude -p` per persona, default model sonnet, `--max-turns 400`, an allow-list of tools (`scripts/android/run_agent.sh`, `scripts/web/run_agent.sh`). It is told to play a persona with a goal, screenshot after every action, and stop at "about 30 actions ... or after 4 different attempts on the same blocked step" (`AGENT_BRIEF.md:40-41`).
- **Deterministic parts**: a check for controls with no name and for touch targets under 48 dp / 44 pt / 24 px (`scripts/a11y.py:71-77`); a colour-blindness filter applied to the screenshot (`scripts/color_filter.py:14-47`); a model-free Android crawler with a list of names it never taps (`scripts/android/crawl.py`); 25 offline unit tests with real assertions (`tests/test_crawl.py:83` fails the test if the crawler taps "Delete all", "x" or "Log out").
- **Reporting**: findings grouped by exact lower-cased title (`scripts/summarize.py:194-199`), an optional single model call to group them, issue drafts that are a dry run unless `--create` is passed (`scripts/draft_issues.py`), a two-run comparison by exact title (`scripts/compare.py`).

What it lacks:

- **Nothing but the model decides a finding is a bug.** There is no schema validation of the report, and `scripts/goal_check.py` only checks that a goal screen was reached. The one second pass is another agent run (`briefs/reproduce.md`).
- **No pass/fail gate.** Nothing in `.github/workflows/agent-testers.yml` reads `findings.json`; the run only reports. `scripts/summarize.py:56-60` skips an unreadable findings file, so a failed tester and a clean one both show 0 reports.
- **No eval with a false-positive figure.** The repository admits a weaker model "reports more false positives" (`docs/cheaper-models.md:6`) and that personas "come from the same model, so their opinions move together" (`docs/compare-versions.md:24`).

Maintenance, from the GitHub API on 2026-11-26: 2,403 stars, 250 forks, created 2026-11-16, MIT. 172 commits in 10 days, 155 by the owner, 87 of them on 2026-11-25. All 11 items opened by outsiders are feature or docs contributions; none reports using it on an app. Whether the stars are organic was not checked.

### 2. README claims the code or data does not back

The reader assigned to this returned a stub, so this table rests on my grep of the README's claim lines plus what the other readers found. Treat it as partial.

| README claim | What backs it | Verdict |
|---|---|---|
| `README.md:7` "20 AI testers on 20 different phones, in parallel" | The workflow caps Android at 10 at a time and iOS at 5 (`agent-testers.yml:231-236`, `:361-367`, reader-cited); `docs/runs/localsend-20.md:11` says "the Free plan runs 5 macOS jobs at a time" | partly |
| `README.md:106`, `:113` "found 46 distinct bugs" on LocalSend | `docs/runs/localsend-20.md:9-10`: 103 reports, "46, grouped by hand"; `:61`: only rows marked "checked" had their screenshots opened, and 8 rows are (`:66`, `:67`, `:69`, `:70`, `:82`, `:83`, `:85`, `:91`); `:18`: 29 of 46 seen by one phone. No upstream issue links found | overstated |
| `README.md:62` the demo testers "found 9 of" 11 planted bugs | Only prose in `docs/runs/README.md:9`; `demo-app/BUGS.md` records no result and no file says which nine | prose only |
| `README.md:98` the path "replays ... with no model" | The wrapper strips model keys from the environment (`scripts/ecr_replay.py:16`, `:33`), but the replay engine is a separate repository; `README.md:100` itself says "Android only for now; ECR is an early draft" | not verifiable here |
| `README.md:37` "$0.15 to $0.55 per phone" | `docs/runs/data/*.json` carry `model_usage_usd`; LocalSend $4.62 for 20 (`docs/runs/localsend-20.md:12`) | backed |

### 3. Does it fit fankeel's verification workflow

Not as a tool to adopt, wrap or call.

- **Shape.** It is a template repository, not a library. Its own setup skill starts with `gh repo create <name> --public --template pierridotite/mobile-agent-testers --clone` (`plugins/mobile-agent-testers/skills/setup/SKILL.md:34`), then a key pair and GitHub secrets. Runs are manual GitHub Actions jobs.
- **Host.** The scripts are bash and Python using `/tmp` and `/etc/hosts`; the web path launches Playwright's own WebKit or Chromium, not the installed Chrome. A reader found no local Windows path (inferred from the code, not stated by the repository).
- **Precedent.** `package.json` has zero dependencies; of 11 earlier outside-versus-own judgements none installed a tool, and the closest one, tester-army/e2e, ended "B — 推薦、不依賴" (`docs/90-agent/reference/seen.md:29`).
- **Overlap.** Its web path duplicates what fankeel has. Its unique capability, native apps on emulators, has no target here: `.fankeel/render.json` declares only Station UI web routes and a pane page.

Two corrections to the brief's background, so later stages do not repeat them:

- `scripts/drive.js` does not drive UI flows. It runs "one fresh `claude -p` per stage of a fankeel task" (`scripts/drive.js:3`). The UI driver is `scripts/render.js --act`.
- `scripts/phone.js` hands a session to the user's phone (`scripts/phone.js:14`); it tests nothing. The `tests/mobile-*.js` files run the page script in a hand-written stand-in with no layout engine (`tests/mobile-dom.js:59-63`), so they cannot see truncation, overlap or real tap size. A reader also reported that `assets/station/mobile.js` and `mobile.css`, which those tests load, are absent from the tree; I did not verify that.

What fankeel does today in the same places:

| Verb | fankeel today | Evidence |
|---|---|---|
| Drive it as a user would | Click, drag, type, key, wait, shot and `expect` steps from a JSON file, raw CDP, no model needed to rerun | `agents/fankeel-render-reviewer.md:59-69`, `scripts/render.js:612-640` (reader-cited) |
| Find what breaks | Reviewer walks every flow design.md declares and answers `walk F<n>: ok` or `stuck:`; probes for reflow at 320, focus indicator, contrast, 44px targets with 8px gaps, reduced motion; a text-stress probe; overflow, clipping and overlap per block | `skills/fankeel-verify/SKILL.md:279-286`, `lib/probes/a11y.js:2-13`, `lib/probes/stress.js:2-4` |
| Report what was seen | Data-block by role matrix; console errors, page errors, HTTP 400 and above, and a crash kept per shot | `lib/pageload.js:26-36` |
| Decide pass or fail | `expect` throws on a miss; a `stuck:` row is a defeated row; dispositions recapture, fix, ship | `skills/fankeel-verify/SKILL.md:283-286` |

On the last row fankeel is ahead: the external tool has no gate at all.

### 4. Widening, then what to borrow

Candidates considered: adopt the tool; a device-state matrix; deterministic accessibility checks; record-then-replay; reporting practices; and two from other fields — exploratory testing charters from QA (a time-boxed mission to explore one area and debrief) and usability-study protocol from UX research (a task scenario with a success criterion and a note of where the participant got stuck).

The usability-study protocol is already fankeel's flow table with its `done when` column and the `ok` / `stuck:` answer, so it adds nothing. The charter is the one practice from outside that fankeel has no form of.

| # | Practice | Where it is in CLONE | Lands in fankeel | What is there today | Standing |
|---|---|---|---|---|---|
| 1 | A control with no accessible name is a finding (icon-only buttons) | `scripts/a11y.py:71-74`, skipped when the box covers over 40% of the screen | `lib/probes/a11y.js` as a seventh check, with a case in `tests/render-a11y.test.js` | Six checks, none on names (`lib/probes/a11y.js:2-10`); a grep of `lib/probes` for aria-label, labelledby and "no name" matched nothing | firm |
| 2 | Text at 200% | `personas.json` (the "grace" persona, font scale 2.0); its checked findings at large text: `docs/runs/localsend-20.md:66`, `:69`, `:82` | `lib/probes/stress.js`, a second level beside the present one | One level: root font 20px, which is 125% (`lib/probes/stress.js:3-4`) | firm |
| 3 | User state as a declared part of a shot: more contrast, colour-vision deficiency, locale, touch | `personas.json` with `scripts/matrix.py:7`, `:40-48`; `scripts/web/browser.py:84-92` | `scripts/render.js:596-599` and new optional page keys in `.fankeel/render.json` | Viewport and colour scheme only; `mobile: false`, `deviceScaleFactor: 1`, reduced motion always forced (`scripts/render.js:596-599`) | gap is firm; worth depends on the project being verified |
| 4 | A time-boxed exploratory pass whose findings count only once reproduced | `AGENT_BRIEF.md:40-41` (budget and stop rule), `:58-59` (evidence each issue must carry), `briefs/reproduce.md` (yes / no / unclear) | `agents/fankeel-render-reviewer.md`, after the flow walks; findings go to `fankeel-todo-writer` | Only declared flows are walked; a reader reports that a path no feature file covers produces no row and that verify has no route for a defect nobody asked about (`skills/fankeel-verify/SKILL.md:210`, `:321`, not spot-checked) | trial only |

Notes on the rows:

- **Row 2 carries the best evidence in the whole repository.** Of the eight findings its author confirmed by hand, several are large text breaking a layout, including the only blocker (`docs/runs/localsend-20.md:82`).
- **Row 3 needs no dependency.** I believe CDP offers these directly (`Emulation.setEmulatedVisionDeficiency`, `prefers-contrast` and `forced-colors` as emulated media features, `Emulation.setTouchEmulationEnabled`, `Emulation.setLocaleOverride`), which would replace the repository's image-matrix approach. Those names are from memory and were not verified in this run.
- **Row 4 is a trial because the repository's own data shows how noisy free exploration is** (8 of 46 confirmed), and fankeel's rule is to start from its own problem; I could not measure how many UI defects escape verify today. In fankeel the reproduction step can be deterministic: a finding is kept only when an `--act` file with a failing `expect` shows it.

Not borrowed, and why:

- **Record then replay.** fankeel's act files with `expect` already rerun without a model; the 2026-11-08 tester-army/e2e judgement weighed the same idea; the engine here is external and an early draft.
- **Deduplication, severity scale, version comparison.** `fankeel-todo-writer` already checks open entries by file and failure; fankeel's dispositions already decide the action; the comparison matches by exact title and so misses any rephrased bug.
- **Events since the last screenshot.** fankeel keeps them per shot already (`lib/pageload.js:26-36`).
- **Personas as characters.** The useful part of a persona is its device state, which is row 3; the biography is role-play.
- **The model-free crawler.** Android only. Worth remembering if a native target appears.

### 5. Cost and risk of adopting

- **Dependencies**: Python 3 with Pillow, Playwright 1.58 for web, the claude CLI, gh and openssl; Ubuntu runners with an Android emulator; macOS 15 runners with the AXe CLI for iOS; a second repository plus Maestro for replay.
- **Model spend**: $0.15 to $0.55 per tester on Sonnet, about $5 for 20 (`docs/faq.md:11`); 20 testers used a five-hour subscription window in about 15 minutes (`docs/faq.md:44`).
- **Runners**: free only for public repositories; macOS minutes count tenfold on private ones (`docs/faq.md:31`). The setup skill itself flags a grey zone in GitHub's terms.
- **Security**: model credentials are passed to the agent step while the agent reads the app's content, on a public repository; the Android and iOS testers get unscoped Read, Write and Edit plus any adb command (`scripts/android/run_agent.sh:77`, reader-cited). No telemetry was found, and `PRIVACY.md:3` says none exists.
- **Licence**: MIT, copyright Pierre Raffalli (`LICENSE:1-3`). Porting ideas or code is allowed with the notice kept.
- **Maturity**: ten days of history, one main author, two tagged versions six days apart.

### 6. The whole-suite direction

This pick leaves native-app testing to an outside tool, so here is what owning it would take: a device adapter that speaks the same step vocabulary as fankeel's act files (tap, type, key, shot, expect) over the uiautomator screen tree, a setter for device state, and an Android emulator on the host. The repository's equivalent is small — `scripts/android/screen.py`, `type.py` and the adb shim are about 7 KB together. iOS would need a Mac. Weighed against today's targets, which are all web routes, it is not worth building now. When a project with a native app arrives, the cheap route is the earlier precedent: recommend, do not depend — run this tool on that app's own repository and read its summary as leads.

### 7. Spot-checks

One cited line per reader was opened; all 14 said what the reader reported. Line-number drift, content unaffected:

- The web-driver reader cited `scripts/web/browser.py:81`, `:86`, `:87-95`, `:100`; the lines are `:78`, `:84`, `:86-92`, `:97`.
- The real-runs reader cited `docs/runs/localsend-20.md:8-11` for figures that sit at `:9-12`.
- The drive reader cited `scripts/drive.js:2` for the comment at `:3`.
- Two readers placed the tap constants in `lib/probes/a11y.js` at `:9-10` and `:11-12`; they are at `:12-13`.

The reader for README claims (opus) returned 177 characters and its transcript holds no written answer. The workflow still reported "0 errors, 0 empty". That is the same blind spot the external tool has, where a failed tester looks like a clean one; I did not check `scripts/fanout.js` to see how it decides a result is empty, so this is an observation from this run, not a finding about the code.

### 8. What I changed

Beyond reading: one read-only clone of the external repository and seven small input files for the fan-out script under `F:\ymlab\fankeel\.fankeel\build\task-20261126T091631\scratch\` (the command line on this machine cut off a single long command, so the reader jobs had to be staged in pieces), and three facts added to `F:\ymlab\fankeel\.fankeel\build\task-20261126T091631\context.md` (what `scripts/render.js:596` emulates, what `lib/probes/a11y.js:2` checks, what `scripts/drive.js:3` is).

### Files

- `F:\ymlab\fankeel\lib\probes\a11y.js` — landing for the accessible-name check
- `F:\ymlab\fankeel\lib\probes\stress.js` — landing for the 200% text level
- `F:\ymlab\fankeel\scripts\render.js` — landing for user-state emulation (lines 596-599)
- `F:\ymlab\fankeel\.fankeel\render.json` — landing for the optional page keys
- `F:\ymlab\fankeel\agents\fankeel-render-reviewer.md` — landing for the exploratory-pass trial
- `F:\ymlab\fankeel\skills\fankeel-verify\SKILL.md` — where the reviewer is dispatched (lines 279-286)
- `F:\ymlab\fankeel\.fankeel\build\task-20261126T091631\workflow-ask-1-result.json` — the readers' full results
