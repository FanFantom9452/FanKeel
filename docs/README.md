---
status: current
last_verified: 2026-11-09
source_of_truth: this file is the index; each page below is its own source
---

# FanKeel documentation

Forty-one pages, one question each. The front page has install, update and
uninstall and a short introduction; the detailed design is design.md;
everything that needs more than a paragraph is here. For a person who is not
running a session, the station's 文件 page (`#/docs`) turns each project's own
`.fankeel/map.md` into a card; see [station.md](90-agent/reference/station.md).

| I want to know | Page |
|---|---|
| 第一次用：安裝、第一次 `/fankeel`、選 task、走完一條 route、看監控站 | [getting-started.md](01-guide/getting-started.md) |
| 七站各產出什麼、三種類別、gate 怎麼答、registry 是什麼（給人讀的短版） | [concepts.md](01-guide/concepts.md) |
| 一件真實任務逐段怎麼走：每段做什麼、平行派工、Agent 與 Workflow 差在哪（詳細設計） | [design.md](01-guide/design.md) |
| 同一件任務畫成一頁：八段時間軸、等待與做事、派工泳道 | [seven-stages.html](01-guide/seven-stages.html) |
| 每個 profile key 的意思與建議值，以及在站頁精靈怎麼套 | [profile.md](01-guide/profile.md) |
| 換電腦時，專案的程式碼、對話與設計過程各靠什麼搬、哪些不能搬、搬完要手動做什麼 | [migrate.md](01-guide/migrate.md) |
| 監控站每個 view 看什麼、數字怎麼讀 | [station.md](01-guide/station.md) |
| 用自己的 Tailscale 開手機遠端：準備、打開、配對、從手機答 gate | [tailscale-setup.md](01-guide/tailscale-setup.md) |
| fankeel 在背景做什麼：每個 hook 何時觸發、每個 agent 做什麼 | [what-runs.md](01-guide/what-runs.md) |
| 五支掃描器怎麼跑、各自回報什麼 | [scanners.md](01-guide/scanners.md) |
| `/fankeel` 沒反應、badge 不見、編輯被擋時怎麼辦 | [troubleshooting.md](01-guide/troubleshooting.md) |
| 電腦卡頓時怎麼查：三個平台怎麼裝看門狗、從手機叫 `/fankeel-stall`、報告怎麼讀 | [stall.md](01-guide/stall.md) |
| What `/fankeel` asks me, and what each answer does | [pipeline.md](02-architecture/pipeline.md) |
| What the seven stages are and what each produces | [pipeline.md](02-architecture/pipeline.md) |
| What the steps inside one stage are, and where it branches | [pipeline.md](02-architecture/pipeline.md) — *inside each stage* |
| Why my task is only three stages and not seven | [pipeline.md](02-architecture/pipeline.md) — *a route per task* |
| What spike, bounded and architectural mean | [pipeline.md](02-architecture/pipeline.md) — *three classes, three routes* |
| What `.fankeel/map.md` holds and why it is generated | [pipeline.md](02-architecture/pipeline.md) — *the project map* |
| Who uses fankeel's front end, and the frame its design follows | [users.md](02-architecture/users.md) |
| Where each file of the plugin lives, and what each hook, lib and script file is for | [layout.md](02-architecture/layout.md) |
| What gets written to disk, and what is committed | [registry.md](90-agent/reference/registry.md) |
| What `notes` and `next` are for, and why they are capped | [registry.md](90-agent/reference/registry.md) |
| What a stage cost, in tokens and in minutes, and how the gate wait is told apart | [registry.md](90-agent/reference/registry.md) — *what a stage cost* |
| How to read the whole registry without a session open, and where a corrupt entry surfaces | [registry.md](90-agent/reference/registry.md) — *reading it from outside* |
| Why the mode never switches itself off | [registry.md](90-agent/reference/registry.md) |
| What the task card at land holds — each field, where it is read from, and when `down` writes it | [task-card.md](90-agent/reference/task-card.md) |
| What the `context:` line in the injected block means | [registry.md](90-agent/reference/registry.md) |
| Which injected rule a hook or a script enforces, and which are prose only | [enforcement.md](90-agent/reference/enforcement.md) |
| 每個 profile 鍵由哪個檔讀、改變哪條規則或 hook，hook 沒照 profile 走的地方怎麼判，以及 2026-11-18 `stage.agents` 為什麼退回 | [profile-keys.md](90-agent/reference/profile-keys.md) |
| What stops a run after the plan-gate handover or `task.js away`, how often each stop fired, and what happens to it now | [away-stops.md](90-agent/reference/away-stops.md) |
| How to run a task one headless `claude -p` per stage, and where it stops | [drive.md](90-agent/reference/drive.md) |
| What `[FANKEEL:CLASH]` means | [collisions.md](90-agent/reference/collisions.md) |
| Why an edit to a file another session holds asks first, and how to turn that off | [collisions.md](90-agent/reference/collisions.md) — *the scope guard* |
| Why an abandoned terminal does not hold a file shut | [collisions.md](90-agent/reference/collisions.md) — *stale entries* |
| What `.fankeel/docs.json` declares | [documents.md](90-agent/reference/documents.md) |
| What a TODO entry file holds, what each heading is waiting for, and how an entry is opened and closed | [todo.md](90-agent/reference/todo.md) |
| Which UI rules the station's phone page is checked against, and where the 368 come from | [ui-guide.md](90-agent/reference/ui-guide.md) |
| Which design sources were read, how many rules each gave, and where each rule was written back | [design-sources.md](90-agent/reference/design-sources.md) |
| Which outside sources — GitHub repos, videos, TikTok and YouTube accounts, articles — have been analysed, when, up to which version, and in which judgement; run `scripts/seen.js find` before fetching one again | [seen.md](90-agent/reference/seen.md) — *generated by `scripts/seen.js`, 繁體中文* |
| Which Claude Cookbook articles fankeel adopted, which it watches, and why each of the rest was turned down | [claude-cookbook.md](90-agent/reference/claude-cookbook.md) — *繁體中文* |
| How the station gate page and an AskUserQuestion share one stem, option and description hierarchy, with the sizes the page is held to | [gate-layout.md](90-agent/reference/gate-layout.md) |
| Why an archive naming deleted code is not a bug | [documents.md](90-agent/reference/documents.md) — *roles* |
| Why `docs-check` prints the list rather than a count, and where the cap bites | [documents.md](90-agent/reference/documents.md) — *the list is the output, not the count* |
| What `lib/hook.js` and `lib/report.js` do, and why neither has a single caller-specific page | [shared-libs.md](90-agent/reference/shared-libs.md) |
| What a subagent is told when it starts | [subagents.md](90-agent/reference/subagents.md) |
| Why delegating a wide search saves and delegating a long report does not | [subagents.md](90-agent/reference/subagents.md) |
| When to dispatch one, what the dispatcher has to say out loud, and when a pipe already removes what you are avoiding | [subagents.md](90-agent/reference/subagents.md) — *when to dispatch one* |
| When a scripted fan-out beats parallel dispatches, and why you may offer one but not start it | [subagents.md](90-agent/reference/subagents.md) — *the one thing four dispatches cannot do* |
| When `/fankeel-ask` is worth the money, and why no rule anywhere ever suggests it | [subagents.md](90-agent/reference/subagents.md) — *asking a stronger model, when you decide it is worth it* |
| What a plan is checked for before its gate, and what an implementer's brief file holds | [pipeline.md](02-architecture/pipeline.md) — *plan* and *build* |
| What the badge word means, and how to colour each stage | [statusline.md](90-agent/reference/statusline.md) |
| Every session on this machine, where the page finds the registries, and what `stale` means | [station.md](90-agent/reference/station.md) |
| 每個任務 land 時留下的六欄完成紀錄放哪、怎麼寫、監控站在哪裡畫它 | [plain-language.md](90-agent/reference/plain-language.md) — *完成紀錄* |
| Which model each role runs on, and the effort that goes with it — an open decision | [model-choice.md](90-agent/reference/model-choice.md) |
| How Chinese written for a person is checked: one thing per sentence, 160 columns at most, names instead of codes | [plain-language.md](90-agent/reference/plain-language.md) |
| Why `buildDirs` stops following junctions, and why `ensureServe` probes at least 250ms | [decisions/2026-10-05-station-write-timeout.md](03-decisions/2026-10-05-station-write-timeout.md) |
| Why the five review checks live in the build skill | [decisions/2026-10-07-review-checks-in-build.md](03-decisions/2026-10-07-review-checks-in-build.md) |
| Why four roles moved to Haiku 5.5 (reader back on sonnet since 10-09), and what the per-role bench measured | [decisions/2026-10-08-haiku-bench-roles.md](03-decisions/2026-10-08-haiku-bench-roles.md) |
| Why fankeel ships no output style, and where its voice lives instead | [decisions/2026-09-13-no-output-styles.md](03-decisions/2026-09-13-no-output-styles.md) |
| What caveman and SEPIA do that this plugin does not — gates, evals, an evidence ledger, thin wrappers — plus the user's own directions, three from 09-08 and five from 09-11 — the ones still open are `TODO.md` entries | [improvement-brief.md](90-agent/reference/improvement-brief.md) — *a backlog, 繁體中文* |
| Every dated report's headline figure with a stable ID, what its scope does not cover, and which pages cite it | [sources.md](90-agent/reference/sources.md) — *the evidence ledger* |
| Why each audit rule is what it is, under the audit skill's own headings | [rationale-audit.md](90-agent/reference/rationale-audit.md) |
| Why each build rule is what it is, under the build skill's own headings | [rationale-build.md](90-agent/reference/rationale-build.md) |
| Why each plan rule is what it is, under the plan skill's own headings | [rationale-plan.md](90-agent/reference/rationale-plan.md) |
| How two implementers running at once was built, task by task — its design is in `docs/99-archive/` | `docs/99-archive/2026-08-30-parallel-build.md` — *built* |
| Every fankeel session on this machine on one page, what each cost, and how an abandoned one is put down | [decisions/2026-09-04-session-station-design.md](03-decisions/2026-09-04-session-station-design.md) |
| The ten tasks that build the station, with every test and every file written out | `docs/99-archive/2026-09-04-session-station.md` — *built* |
| Why the station forgot registries — the lead dies with the badge — and where the page is written now: at `/fankeel`, at every verb, beside the user | `docs/99-archive/2026-09-05-station-at-hand-design.md` — *built* |
| The six tasks that made the station remember, scan, write twice and say so | `docs/99-archive/2026-09-05-station-at-hand.md` — *built* |
| Why a station row gains a curve of what it spent against how long it ran, and why depth alone never bounded the scan | `docs/99-archive/2026-09-06-station-reads-back-design.md` — *built* |
| The eight tasks that add the curve, the controls, per-stage spend and a discovery that stops forgetting | `docs/99-archive/2026-09-06-station-reads-back.md` — *built* |
| Why the behaviour eval is one case in the official layout with a `claude -p` runner beside it, and what was cut — CI, an llm fallback, a second case | `docs/99-archive/2026-09-08-behaviour-eval-design.md` — *built* |
| The four tasks that added `lib/eval.js`, `evals/route-typo`, `scripts/eval.js` and the documents, with the rulings the build made on the way | `docs/99-archive/2026-09-08-behaviour-eval.md` — *built* |
| Why the six `## Ready` entries each came down to their smallest change — a client-side rule, a print-only flag, an off-by-one at end of file, four plans archived, two Scope columns and one pair re-run | `docs/99-archive/2026-09-09-ready-six-design.md` — *built, 繁體中文* |
| The seven tasks that closed them, four of which were one file and one test each | `docs/99-archive/2026-09-09-ready-six.md` — *built, 繁體中文* |
| Why a skills gate, two eval contamination channels and the profile evidence ride one route, and the three places where the brief did not match this tree | `docs/99-archive/2026-09-09-gate-and-controls-design.md` — *built, 繁體中文* |
| Why a per-project `profile.json` answers the land menu instead of the gate asking it, why in-stage questions go once to a `fankeel-judge` agent whose answer is filed under `docs/judgements/`, and why readers become a `fankeel-reader` agent that cannot call Edit | `docs/99-archive/2026-09-09-profile-judge-reader-design.md` — *design-intent, 繁體中文* |
| The ten tasks that build it — `lib/profile.js` first, then `task.js profile`, `judge.js record`, the `when` rules, the render line, two agents, the station route and page, then the pages and skills | `docs/99-archive/2026-09-09-profile-judge-reader.md` — *design-intent, 繁體中文* |
| The five tasks that added `lib/skills.js` and `scripts/skills-check.js`, made `eval.js` refuse an unpinned model and report what a run cost, and dated the profile evidence | `docs/99-archive/2026-09-09-gate-and-controls.md` — *built, 繁體中文* |
| Why a rule that says an in-stage question **goes to** `fankeel-judge` reads as an advertisement no matter how short the sentence, and why the fix is a skill the user calls by hand, `/fankeel-ask`, rather than anything a stage carries on its own | `docs/99-archive/2026-09-09-fankeel-ask-design.md` — *design-intent, 繁體中文* |
| The seven tasks that deleted `JUDGE_RULE` and `judge.enabled`, added `/fankeel-ask` as the judge's only entry point, rewrote three reference pages and the main skill's pointer, and set the criteria for calling it in `README.md` | `docs/99-archive/2026-09-09-fankeel-ask.md` — *design-intent, 繁體中文* |
| Why the station stopped being one 454 KB file rebuilt every prompt, and why its frame ships as real files rather than as template literals | `docs/99-archive/2026-09-08-station-shell-design.md` — *built* |
| The six tasks that made the page a static shell over a scan, with the facets, the two views and the deletions each one carried | `docs/99-archive/2026-09-08-station-shell.md` — *built* |
| Why the station is a server you start once rather than one that times out, and why `.fankeel/` should read as four names instead of a spill of station files | `docs/99-archive/2026-09-08-ready-and-station-serve-design.md` — *built* |
| A prompt for a later session: a `design` class with its route, an axis lock file, a mode-first routing table and the stage-skill edits — read in from caveman.zip, never run | `docs/99-archive/2026-09-09-design-class-prompt.md` — *archived, 繁體中文* |
| The three tasks behind the 09-23 `## Ready` pair: the lock-wait test timed from the child's own `started`, `readBody` into `lib/body.js`, `parseArgsOrExit` into `lib/cli.js` | `docs/99-archive/2026-09-23-ready-two.md` — *built, 繁體中文* |
| Why the six entries the 09-18 menu offered are routed by the stage each belongs to rather than flattened into six build tasks, and why storing every gate option's wording closes a statistic that was already losing its denominator | `docs/99-archive/2026-09-18-todo-six-design.md` — *built, 繁體中文* |
| The five tasks: two correction lines on a decision page, one restatement turned into a link, the `labels` field on the `gates` record, `gateSummary()`'s fallback onto it, and the two reference pages that follow | `docs/99-archive/2026-09-18-todo-six.md` — *built, 繁體中文* |
| Why only one of the three `## Ready` entries of 09-17 was ready — the other two each still carried a decision: a page written once, and a card a plan moved on purpose | `docs/99-archive/2026-09-17-ready-three-design.md` — *built, 繁體中文* |
| The two tasks: `tests/memory-check.test.js` onto `tests/tmp.js` with a guard against a direct `mkdtemp`, and the other two entries refiled | `docs/99-archive/2026-09-17-ready-three.md` — *built, 繁體中文* |
| Why fankeel's three output styles were retired for an on-demand `fankeel-explain` skill and one survey line, and which two parts of the pasted prompt were not taken as written | `docs/99-archive/2026-09-13-explain-skill-design.md` — *built, 繁體中文* |
| The five tasks that deleted `caveman.zip`, gave survey an `unknown:` line, added `fankeel-explain`, recorded why no style ships and deleted the styles | `docs/99-archive/2026-09-13-explain-skill.md` — *built* |
| Why the seven `fail()` replies no test reached each get one, what makes `station.css` unreadable from a test, and why `docs/90-agent/reference/station.md`'s `/profile` sentence changes with them | `docs/99-archive/2026-09-14-station-fail-tests-design.md` — *built, 繁體中文* |
| The three tasks: seven station tests with the 491–497 mutation that reddens them, two orient alignment assertions with two mutations, and the page sentence and the `TODO.md` entry | `docs/99-archive/2026-09-14-station-fail-tests.md` — *built* |
| Why the station's overview becomes three levels — a 30-day histogram, a project page, a session timeline — and why each one reads its time, tokens and money out of one daily split rather than its own scan | `docs/99-archive/2026-09-14-station-three-levels-design.md` — *built, 繁體中文* |
| The nine tasks that build them: four in `lib/` cutting every request by day, stage, model and who ran it, four on the page rebuilding the shell, the styles, the hash router and the three levels, and one rewriting the documents | `docs/99-archive/2026-09-14-station-three-levels.md` — *built, 繁體中文* |
| Why the four `## Needs a decision` entries — station's not-shown projects, the gate's option labels and summary, how the station opens, and guard's `agent_type` — each came down to one change, and the one structural fact the first three lean on: `flatten()` is the one place every session enters the page | `docs/99-archive/2026-09-14-todo-four-design.md` — *built, 繁體中文* |
| The seven tasks that close them: `station.hide` filtered at `flatten()` before the page is built, the gate's kept option labels and its home-page cell, `agent_id` alongside `agent_type` in the guard, the `/fankeel-station` skill and the page's own dead-server poll, and this reference page caught up | `docs/99-archive/2026-09-14-todo-four.md` — *built, 繁體中文* |
| Why three of ponytail's six skills became fankeel's own — the reviewer's `## Cuts`, audit's code half as three lenses, the ladder in design — and the rest was unhooked | `docs/99-archive/2026-09-12-ponytail-absorb-design.md` — *built, 繁體中文* |
| The seven tasks that did it, from the audit rule's fixed sentence to the test that no shipped file names the plugin | `docs/99-archive/2026-09-12-ponytail-absorb.md` — *built, 繁體中文* |
| Why the ten `## Ready` entries came down to eight changes — an archive page is retired wherever it sits, a deleted file no longer holds a plan open, the order of stages is kept beside the clock, and a blank judgement is refused | `docs/99-archive/2026-09-11-ready-ten-design.md` — *built, 繁體中文* |
| The nine tasks that close them, eight of them one change and its test, the last taking the ten entries out of `TODO.md` | `docs/99-archive/2026-09-11-ready-ten.md` — *built, 繁體中文* |
| Why the whole 09-11 backlog rode one architectural route — caveman's four pieces rebuilt as fankeel's own, a fifth agent that edits without running anything, a memory checker, a guard over shell writes, a land record the profile counts, and a station row that opens into its tasks, dispatches and replay | `docs/99-archive/2026-09-11-backlog-all-design.md` — *built, 繁體中文* |
| The thirty tasks that built it, from the size hook and the fixer agent to `lib/replay.js`, `lib/detail.js` and the station's panel, dispatch view, TODO box and compare page | `docs/99-archive/2026-09-11-backlog-all.md` — *built, 繁體中文* |
| Why one `design.mockup` key is both the switch and the model, why a `when` rule can only be keyed on a profile value, and why the mockup path names a stem rather than a ledger that does not exist yet | `docs/99-archive/2026-09-10-design-mockup-design.md` — *built, 繁體中文* |
| The three tasks that added the key, hung design's `when` rule on it inside a measured 2357-character budget, and wrote the step into the skill | `docs/99-archive/2026-09-10-design-mockup.md` — *built, 繁體中文* |
| Why the `## Ready` entry and the nine `## Needs a decision` entries each already had a chosen answer, and what each becomes as a change | `docs/99-archive/2026-09-10-todo-ten-design.md` — *built, 繁體中文* |
| The eight tasks that close them: a third review-only agent, an inventory test, a generated stage registry, a calibrated build-stop rule with a reachability test, seven provenance channels, four eval cases, a `fixture` role for eval documents, and TODO.md itself down from twenty-seven entries to seventeen | `docs/99-archive/2026-09-10-todo-ten.md` — *built, 繁體中文* |
| The fifteen tasks that pinned the port, moved the shell under `station/`, closed fourteen `## Ready` entries and added the evidence ledger and CONTRIBUTING.md | `docs/99-archive/2026-09-08-ready-and-station-serve.md` — *built* |
| Why a plan now declares what it reads, names the file above every fence, and is linted against its design before the gate — and why an implementer gets one brief file and a reviewer gets a template | `docs/99-archive/2026-09-07-plan-quality-design.md` — *built* |
| The four tasks that added `Read:`, the fence rule, `ledger.js lint`, `brief` and `fix`, and reworded three stages' anchors to say so | `docs/99-archive/2026-09-07-plan-quality.md` — *built* |
| Why the station skill goes — the `/fankeel` prompt already writes and names the page — and what moves where when it does | `docs/99-archive/2026-09-07-station-skill-retired-design.md` — *built* |
| The three tasks that retire the skill, catch the station page up with the code, and add `--json` | `docs/99-archive/2026-09-07-station-skill-retired.md` — *built* |
| Why six deferred decisions were settled in one pass, and what each one decided | `docs/99-archive/2026-09-01-six-decisions-design.md` — *built* |
| Which three of the four `## Ready` entries were documentation defects, and why the fourth could not be run here | `docs/99-archive/2026-09-01-ready-backlog.md` — *built* |
| What a 174-agent review of the process-state design found on 2026-09-02, what was refuted, and what to fix first | [reports/2026-09-02-process-state-review.md](90-agent/reports/2026-09-02-process-state-review.md) — *a dated snapshot, 繁體中文* |
| What dispatching four readers cost against doing the same reading in-session, measured as a pair on 2026-09-03 | [reports/2026-09-03-dispatch-vs-inline.md](90-agent/reports/2026-09-03-dispatch-vs-inline.md) — *a dated snapshot, 繁體中文* |
| Why that pair's 9.2× was the searching rather than the reading, measured again with the files named | [reports/2026-09-03-dispatch-vs-inline-named.md](90-agent/reports/2026-09-03-dispatch-vs-inline-named.md) — *a dated snapshot, 繁體中文* |
| Why the middle between those two is 2.55× — eight files named individually but the cross-file join kept — and the rule is a gradient rather than a step, with a pre-registered prediction that failed | [reports/2026-09-03-dispatch-vs-inline-join.md](90-agent/reports/2026-09-03-dispatch-vs-inline-join.md) — *a dated snapshot, 繁體中文* |
| How a build chain and a verify chain each ran as one Workflow on 2026-09-04, and what the runs cost | [reports/2026-09-04-chains-as-workflows.md](90-agent/reports/2026-09-04-chains-as-workflows.md) — *a dated snapshot, 繁體中文* |
| What a subagent actually received in its brief on 2026-09-04, measured with a probe agent | [reports/2026-09-04-subagent-brief-probe.md](90-agent/reports/2026-09-04-subagent-brief-probe.md) — *a dated snapshot, 繁體中文* |
| What that probe answered when it finally ran, and the one line of it that contradicts the harness | [reports/2026-09-07-brief-probe.md](90-agent/reports/2026-09-07-brief-probe.md) — *a dated snapshot, 繁體中文* |
| Why a fan-out of four wakes the parent four times and a workflow of eight wakes it once, measured on 2026-09-04 | [reports/2026-09-04-agent-wakeups.md](90-agent/reports/2026-09-04-agent-wakeups.md) — *a dated snapshot, 繁體中文* |
| Why nothing new could enter the 2400-character injection, and what each of six stages gave up to gain an anchor | [decisions/2026-09-04-stage-division-design.md](03-decisions/2026-09-04-stage-division-design.md) |
| The six tasks that put the Workflow threshold in what `groups` prints and anchored five stages' skill-only procedures | `docs/99-archive/2026-09-05-stage-division.md` — *built* |
| Why three stage skills are mostly rationale, and how the procedure stays in `SKILL.md` while the why moves beside it | [decisions/2026-09-05-skill-split-design.md](03-decisions/2026-09-05-skill-split-design.md) |
| The four tasks that split those three skills: one test, then one implementer per skill with the rows and the pins | `docs/99-archive/2026-09-05-skill-split.md` — *built* |
| Where a rule lives — script, anchor or skill — and the ten deferred decisions settled by applying it | [decisions/2026-09-05-anchor-tiers-design.md](03-decisions/2026-09-05-anchor-tiers-design.md) |
| The five tasks that anchored four stages, mandated `**Interfaces:**`, and closed ten TODO entries | `docs/99-archive/2026-09-05-anchor-tiers.md` — *built* |
| Anchors for the last three stages, and why `build`'s commit step is two words on a pointer rather than a rule | [decisions/2026-09-05-anchor-remaining-design.md](03-decisions/2026-09-05-anchor-remaining-design.md) |
| Why a project answers the land menu once in `profile.json`, why in-stage questions go to a one-shot `fankeel-judge` whose answer is filed verbatim, why readers are structurally read-only, and the two placements the plan changed on the way | [decisions/2026-09-09-profile-judge-reader.md](03-decisions/2026-09-09-profile-judge-reader.md) — *繁體中文* |
| Why a rule that names a stronger model invites the session's own model to defer, and why the judge is now reached only by a command the user types | [decisions/2026-09-10-judge-to-ask.md](03-decisions/2026-09-10-judge-to-ask.md) — *繁體中文* |
| Why the frontend axis splits into a per-project profile key and a per-task judgement, why one key carries both the switch and the model, and why the mockup path could not name the ledger | [decisions/2026-09-10-design-mockup.md](03-decisions/2026-09-10-design-mockup.md) — *繁體中文* |
| Why the nine TODO answers were each the recommended one, which two design sentences the audit overturned against the code, and what the build learned — that the subagent tool is `Task` in a transcript, which was wrong and was reversed on 2026-09-11 against the transcripts themselves, that agent files load at process start, that a `when` key must be a profile key | [reports/patrols/2026-09-10-todo-ten.md](90-agent/reports/patrols/2026-09-10-todo-ten.md) — *繁體中文* |
| Why the seven judgements said "do not build" four times, which commit's reasoning was wrong twice on one question, and the check the whole build never ran | [reports/patrols/2026-09-11-todo-eight.md](90-agent/reports/patrols/2026-09-11-todo-eight.md) — *繁體中文* |
| Why the last eight TODO entries needed seven judgements before any of them could be built, and the three places those judgements corrected the design's own claims | `docs/99-archive/2026-09-10-todo-eight-design.md` — *built, 繁體中文* |
| The ten tasks that close them, one of them ruled a deferral because nobody had verified the premise it rested on | `docs/99-archive/2026-09-10-todo-eight.md` — *built, 繁體中文* |
| Why one ruling was overturned by its own adversary — an md5 bridge on a clean tree has no path to a negative — plus the three green mutations verify sent back and the two findings the audit made on its own commit | [reports/patrols/2026-09-18-needs-decision-all.md](90-agent/reports/patrols/2026-09-18-needs-decision-all.md) — *繁體中文* |
| Why all twenty-seven entries were one task rather than a queue, and the three that went to the user: where a gate's question is kept, whether a new check enters CI, and who wins when another plugin's process skill meets a fankeel stage | `docs/99-archive/2026-09-17-needs-decision-all-design.md` — *built, 繁體中文* |
| The eleven tasks that close them, with thirteen fix rounds — five of them sent back by verify for mutations that stayed green | `docs/99-archive/2026-09-17-needs-decision-all.md` — *built, 繁體中文* |
| Why the six-entry menu was split by stage rather than flattened, how `null` and `''` came to mean different things in a gate record, and the four times this branch wrote a reasoned number where a measured one belonged | [reports/patrols/2026-09-18-todo-six.md](90-agent/reports/patrols/2026-09-18-todo-six.md) — *繁體中文* |
| Why only five of the user's fifteen spoken improvements were gaps — three already shipped, six already ruled on, one already measured — plus the four things audit's own adversary defeated, including a claim that the fortnightly pair sweep had run | [reports/patrols/2026-09-18-skill-improvements.md](90-agent/reports/patrols/2026-09-18-skill-improvements.md) — *繁體中文* |
| Why the fifteen become ten entries and one rewrite rather than fifteen changes, and why the release that unblocks two of them is an entry rather than a push | `docs/99-archive/2026-09-18-skill-improvements-design.md` — *built, 繁體中文* |
| The one task: ten entries and one rewrite into `TODO.md`, with the red-green control run on `todo-check.js` itself because a document carries no test | `docs/99-archive/2026-09-18-skill-improvements.md` — *built, 繁體中文* |
| Why none of caveman's three absorbable groups — `caveman-stats`, Native Core's six process skills, `cavecrew`'s delegation guide — gained a fankeel rule, and what already covers each one instead | [decisions/2026-09-18-caveman-absorb-none.md](03-decisions/2026-09-18-caveman-absorb-none.md) — *繁體中文* |
| Why the five Ready entries went through a plan, why two plan-stage commits ended up outside every ledger row, and the three rows verify's adversaries defeated — all three written in this session | [reports/patrols/2026-09-18-ready-five.md](90-agent/reports/patrols/2026-09-18-ready-five.md) — *繁體中文* |
| Why all five `## Ready` entries of 09-18 were ready as written, and the three things survey found that they did not say: a test pinning `v: 2`, one VERSION bump covering `wakes` too, and a `sources.md` sentence the new row makes false | `docs/99-archive/2026-09-18-ready-five-design.md` — *built, 繁體中文* |
| The five tasks: the detail cache's VERSION to 3, `wakes` on the session header, memory-check counting entries rather than citations, one paragraph for the reader, and the missing `sources.md` row with a guard against the next one | `docs/99-archive/2026-09-18-ready-five.md` — *built, 繁體中文* |
| Where each of the nineteen `## Needs a decision` entries of 09-18 landed, the four pages verify and audit sent back — a missed citation, `Glob` not reading `.ignore`, a test the plan called impossible, a guard list left short — and the four commits the branch sat red | [reports/patrols/2026-09-18-todo-nineteen.md](90-agent/reports/patrols/2026-09-18-todo-nineteen.md) — *繁體中文* |
| Why all nineteen entries were settled in one design, entry by entry, and what each one became: code, a test, a page, or a closed line | `docs/99-archive/2026-09-18-todo-nineteen-design.md` — *built, 繁體中文* |
| The nineteen tasks that land them, with thirteen fix rows — three sent back by verify, one by audit | `docs/99-archive/2026-09-18-todo-nineteen.md` — *built, 繁體中文* |
| Where the four 09-18 entries landed — caveman uninstalled and the three `〔cuts〕` — the implementer whose `git stash drop` took two neighbours' files, and the two rows verify sent back: a first-match nobody could fail, and a reviewer's return nobody had logged | [reports/patrols/2026-09-18-todo-four.md](90-agent/reports/patrols/2026-09-18-todo-four.md) — *繁體中文* |
| Where the 09-24 entries landed — dispatch titles with version and effort, gate `preview`, `gate.station` answered by a hook (measured interactively after `-p` could not), and block tuning moved onto the real page through `tune --proxy` | [reports/patrols/2026-09-24-todo-four.md](90-agent/reports/patrols/2026-09-24-todo-four.md) — *繁體中文* |
| Why caveman came out of the user's settings rather than the repo, what each `〔cuts〕` entry became, and the one struck: a `task.js` helper for two call sites that would have added a line | `docs/99-archive/2026-09-18-todo-four-design.md` — *built, 繁體中文* |
| The six tasks that land them, with one fix row — the `planRange` first-match test verify found missing | `docs/99-archive/2026-09-18-todo-four.md` — *built, 繁體中文* |
| Where the Waiting timings landed — a `###` timing with one `lifts when:` line, dates judged by the script, the rest due after seven days — and what the stages caught: a CJK range transcribed to a look-alike code point, and three pages the plan never named | [decisions/2026-09-19-waiting-triggers.md](03-decisions/2026-09-19-waiting-triggers.md) — *繁體中文* |
| Why `## Waiting` groups entries under a timing rather than tagging each one, why a title is capped in columns rather than characters, and how it compared against this repository's history and eight other projects | `docs/99-archive/2026-09-19-waiting-triggers-design.md` — *built, 繁體中文* |
| The four tasks that land it — todo-check, orient, the INIT clause and the pages — with four fix rows | `docs/99-archive/2026-09-19-waiting-triggers.md` — *built, 繁體中文* |
| Why `## Waiting` split into `## Blocked` (a condition a session can check: `on:`, `after:`, `upstream:`) and `## Watch` (`if:` an event only whoever meets it knows), and which rows of the 09-19 decision that replaces | [decisions/2026-09-27-todo-blocked-watch.md](03-decisions/2026-09-27-todo-blocked-watch.md) — *繁體中文* |
| Blocked／Watch 怎麼設計：四個標題、`on:`／`after:`／`upstream:`／`if:` 條件行、Watch 60 天 `stale` 併進巡查、25 個時機的搬家表 | `docs/99-archive/2026-09-27-todo-blocked-watch-design.md` — *built, 繁體中文* |
| 落地它的六個 task：todo-check、orient、INIT 句、教這套寫法的頁面、決策紀錄、TODO.md 搬移 | `docs/99-archive/2026-09-27-todo-blocked-watch.md` — *built* |
| Where the station live view and map's directory tree landed — the split of the original ask into this task and the next (stage agents), the design choices behind auto-start and the 3 s re-read, and what build and verify caught: `serve()`'s idle timer ending test processes silently, parallel unanswered tool calls all marked `p`, a served-page test reading another session's row, the map test reddened by untracked directories, and a docs reader that needed a blind control | [decisions/2026-09-19-station-live.md](03-decisions/2026-09-19-station-live.md) — *繁體中文* |
| Why `/fankeel` starts a detached `serve --open` inside the hook's budget instead of leaving the station a file nobody reopens, why the served page re-reads its list and the open session's detail every 3 s rather than only polling health, why an agent's `running`/`done`/`lost` state and the tool it is on come from its own transcript with no new hook, and why the phone-width layout was cut | `docs/99-archive/2026-09-19-station-live-design.md` — *built, 繁體中文* |
| The seven tasks that build it — `lib/serve.js`'s probe and detached start, the `README.md` tree `node scripts/map.js` reads, the `/fankeel` hook that detects and opens the station, agent state read off `stepsOf`/`statesOf`, a detail memo, the served page's 3 s re-read loop, then the dispatch panel showing each agent's state and the tool it is on — with twelve fix rows | `docs/99-archive/2026-09-19-station-live.md` — *built, 繁體中文* |
| A prompt for a later session: each stage starts from a clean context — a Sonnet controller that only dispatches, hands off through a file's path rather than its content, and leaves every gate in the main session — read from platform facts checked 2026-09-19, not yet run | `docs/99-archive/2026-09-19-stage-agents-design.md` — *built, 繁體中文* |
| todo-check 驗行號與主控倍數第一次實測落在哪：`past end` 借 `lineCount`、k 2.29–2.74 夾住 2.5052、verify 站因 harness 的 `git stash` 清掉 override 而不可比，修法另開 task；真正的總花費（verify 站自己的累計值）是 opus $6.36、sonnet $8.95，k = 1.71 | [reports/patrols/2026-09-25-todo-line-and-multiplier.md](90-agent/reports/patrols/2026-09-25-todo-line-and-multiplier.md) — *繁體中文* |
| todo-check 為什麼借 docs-check 的 `lineCount` 驗行號，以及主控倍數那一對實測怎麼跑、預算多少 | `docs/99-archive/2026-09-25-todo-line-and-multiplier-design.md` — *built, 繁體中文* |
| Needs-a-decision 清完之後留下什麼：只拆出 fankeel-mockup、effort 分角色、docs tree 兩軸、binding 上限七條、station 答題、模型依版本分，以及 Task 13 真頁面調整時走回頭的地方 | [decisions/2026-09-26-station-redesign.md](03-decisions/2026-09-26-station-redesign.md) — *繁體中文* |
| TODO Ready 五條定了什麼、量到什麼、在哪裡回頭：audience preset、audit 只報天數、context.md 經腳本、自帶設計指南、context.md A/B 什麼都沒量到，以及 verify 與 audit 補上的三處 | [reports/patrols/2026-09-26-ready-five.md](90-agent/reports/patrols/2026-09-26-ready-five.md) — *繁體中文* |
| TODO Ready 五條怎麼做：audit 分批與兩週提醒、docs-move 先出搬移表再搬、context.md 交換區、design.mockup auto 與多選 design.skill、浮動圖示與局部重繪、網頁答題 60 秒交回終端、每次 spawn 一個 `--user-data-dir` | `docs/99-archive/2026-09-26-ready-five-design.md` — *built, 繁體中文* |
| 落地它的十四個 task，Task 14（Trovara 的搬移）留給使用者在那個 repository 做 | `docs/99-archive/2026-09-26-ready-five.md` — *built, 繁體中文* |
| TODO 全清（09-27）定了什麼、量到什麼、在哪裡回頭：`{{PLAN_DIR}}` 讀 plan 桶、wizard 的外開圖示、第一次深度巡檢，以及 build 裡一個沒有 brief 的 agent 自己 commit | [reports/patrols/2026-09-27-todo-clear.md](90-agent/reports/patrols/2026-09-27-todo-clear.md) — *繁體中文* |
| TODO 全清（09-27）怎麼做：plan 桶 token、auto 選項的外開圖示、深度巡檢放 audit 站、Waiting 戳記 | `docs/99-archive/2026-09-27-todo-clear-design.md` — *built* |
| 那份設計的兩個 task：`planDir()` 與 `{{PLAN_DIR}}`、`seg()` 補 `fopen` | `docs/99-archive/2026-09-27-todo-clear.md` — *built* |
| 五件（09-27）定了什麼、量到什麼、在哪裡回頭：`#/live` 四塊、抓不到的 flake 記 Watch、mockup 以 serve 網址驗收，以及 whole-branch review 把兩個對的行號引用改錯 | [reports/patrols/2026-09-27-five-items.md](90-agent/reports/patrols/2026-09-27-five-items.md) — *繁體中文* |
| 五件怎麼做：`#/live` 四塊、wizard-motion 先重現、01-guide 四頁、ab.sh 路徑、mockup 自我驗收 | `docs/99-archive/2026-09-27-five-items-design.md` — *built, 繁體中文* |
| 那份設計的五個 task | `docs/99-archive/2026-09-27-five-items.md` — *built* |
| TODO 大批次（11-12）定了什麼、量到什麼、在哪裡回頭：交棒與排隊、守門分類、plan 分組 lint、任務卡、schema 紅線與 ERD、流程圖生成與防漂移 | [reports/patrols/2026-11-12-todo-batch.md](90-agent/reports/patrols/2026-11-12-todo-batch.md) — *繁體中文* |
| TODO 大批次（11-12）怎麼做：spec 九節與 13 組 plan 的索引 | `docs/99-archive/2026-11-12-todo-batch-design.md`、`docs/99-archive/2026-11-12-todo-batch-index.md` — *built, 繁體中文* |
| TODO 大批次（09-27）定了什麼、量到什麼、在哪裡回頭：一份 spec 分五節、中英介面、require 圖單一來源、reviewer 的 `## Verify`，以及 guard 把鄰居看到的檔當成認領 | [reports/patrols/2026-09-28-todo-batch.md](90-agent/reports/patrols/2026-09-28-todo-batch.md) — *繁體中文* |
| TODO 大批次怎麼做：工具修補、docs 工具、review 強化、require 圖、station 更新五節 | `docs/99-archive/2026-09-27-todo-batch-design.md` — *built, 繁體中文* |
| 落地它的 20 個 task | `docs/99-archive/2026-09-27-todo-batch.md` — *built* |
| guard 的 `seen` 與 ab.sh 重跑（09-28）定了什麼、量到什麼、在哪裡回頭：`seen` 只警告不攔、verify 站第一次量到 `k` | [decisions/2026-09-28-guard-seen-ab-rerun.md](03-decisions/2026-09-28-guard-seen-ab-rerun.md) — *繁體中文* |
| guard 不因 `seen` 攔編輯、ab.sh 重跑的 design | `docs/99-archive/2026-09-28-guard-seen-ab-rerun-design.md` — *built, 繁體中文* |
| 落地它的 3 個 task | `docs/99-archive/2026-09-28-guard-seen-ab-rerun.md` — *built* |
| Agent 壽命（09-28）定了什麼、量到什麼、在哪裡回頭：SOFT/HARD 改 300k/450k、不另限每個 brain 的 task 數、09-28 A/B 更正為 k = 1.69 | [decisions/2026-09-28-agent-lifetime.md](03-decisions/2026-09-28-agent-lifetime.md) — *繁體中文* |
| Agent 壽命怎麼做：group 並排 brain、task 讀取量上限、subagent context 上限 hook、逐字相同的共用前綴、station 峰值與請求數兩欄、累計花費加總更正 | `docs/99-archive/2026-09-28-agent-lifetime-design.md` — *built, 繁體中文* |
| 落地它的 26 個 task | `docs/99-archive/2026-09-28-agent-lifetime.md` — *built* |
| TODO 一筆一檔（09-29）定了什麼、量到什麼、在哪裡回頭：條目檔 + 產生的索引、兩種模式並存、sha 為持久連結、verify 退回兩次抓到的吞錯 | [decisions/2026-09-29-todo-files.md](03-decisions/2026-09-29-todo-files.md) — *繁體中文* |
| TODO 一筆一檔的 design：條目檔、索引與寫入者、兩種模式的讀者、session 連結、station 面板、遷移 | `docs/99-archive/2026-09-29-todo-files-design.md` — *built* |
| 落地它的 10 個 task | `docs/99-archive/2026-09-29-todo-files.md` — *built* |
| promo30 解說片（09-29）定了什麼、量到什麼、在哪裡回頭：龍骨造船概念、`tour-keel.js` 改名、v1/v2 存檔、v3 重做左側 | [decisions/2026-09-29-promo30.md](03-decisions/2026-09-29-promo30.md) — *繁體中文* |
| promo30 的 design：10 個鏡頭、每個 stage 用真元件、配樂長度跟著 timeline、hash 指名播放 | `docs/99-archive/2026-09-29-promo30-design.md` — *built* |
| 落地它的 4 個 task | `docs/99-archive/2026-09-29-promo30.md` — *built* |
| 派工標題前綴由 hook 算（09-29）定了什麼、沒做什麼：寫進去不擋下、模型順序、版本從真 id 解析、別的插件的 agent 不補、effort 覆寫另開 | [decisions/2026-09-29-agent-title.md](03-decisions/2026-09-29-agent-title.md) — *繁體中文* |
| 派工標題的前綴由 hook 算：模型依序取呼叫的 `model`、agent 檔、環境變數、主 session，完整 id 直接解析版本，別名從 transcript 最新一筆同家族的 `message.model` 解析、找不到就只寫別名，effort 取 agent 檔；station 顯示每個 agent 實際跑的模型與 effort | `docs/99-archive/2026-09-29-agent-title-design.md` — *built* |
| 上面那份 design 拆成的八個 task：`lib/title.js`、`hooks/title.js`、規則縮成只寫標題、station chip、probe report、TODO，以及使用者手動的實際派工核對 | `docs/99-archive/2026-09-29-agent-title.md` — *built* |
| TODO 全表盤點第二輪（09-29）定了什麼、沒做什麼：`/fankeel` 就寫 init entry、同台可見、advisor 不設、effort 自訂併入 station-6 | [reports/patrols/2026-09-29-todo-patrol-2.md](90-agent/reports/patrols/2026-09-29-todo-patrol-2.md) — *繁體中文* |
| 盤點第二輪的 design：三個測試缺口、init entry、TODO 條目了結 | `docs/99-archive/2026-09-29-todo-patrol-2-design.md` — *built* |
| 落地它的 6 個 task | `docs/99-archive/2026-09-29-todo-patrol-2.md` — *built* |
| TODO 全表盤點第三輪（09-29）定了什麼、沒做什麼：await 的 group 標記、同名 plan 的舊 ledger、gate 答案帶進 brief、`/fankeel` 注入量 4000 tok 提醒與 fankeel-slimmer、design 不再問方向／逐塊、同名 agent 覆寫實測 | [reports/patrols/2026-09-29-todo-patrol-3.md](90-agent/reports/patrols/2026-09-29-todo-patrol-3.md) — *繁體中文* |
| 落地它的 9 個 task | `docs/99-archive/2026-09-29-todo-patrol-3.md` — *built* |
| TODO 全表盤點（09-30）定了什麼、沒做什麼：Ready 十一條關九條，`commit.format`、`access` 保留鍵、await 的 `pendingTool`，await-1 與 station-8 留下 | [reports/patrols/2026-09-30-ready-eleven.md](90-agent/reports/patrols/2026-09-30-ready-eleven.md) — *繁體中文* |
| 它的 design 與 14 個 task | `docs/99-archive/2026-09-30-ready-eleven-design.md`、`docs/99-archive/2026-09-30-ready-eleven.md` — *built* |
| await-1、stage-1、station-8（10-01）定了什麼、沒做什麼：`language` profile 鍵、station-8 門檻改 40% 判 pass、await-1 留在 Ready | [reports/patrols/2026-10-01-await-stage-station.md](90-agent/reports/patrols/2026-10-01-await-stage-station.md) — *繁體中文* |
| 它的 4 個 task | `docs/99-archive/2026-10-01-await-stage-station.md` — *built* |
| gate-3、handoff-1（10-01）定了什麼、沒做什麼：repeat 過濾排除當前站、交接標記 `next --handoff` | [reports/patrols/2026-10-01-gate-3-handoff-1.md](90-agent/reports/patrols/2026-10-01-gate-3-handoff-1.md) — *繁體中文* |
| 它的 7 個 task | `docs/99-archive/2026-10-01-gate-3-handoff-1.md` — *built* |
| TODO 全表盤點（10-01）的 design：退回 build 的 brain 自己寫 gate、主控用標題轉述且 await 不疊、`suggest` 推 `class.default`、STATION 改成宣傳片風格並保留經典樣式 | `docs/99-archive/2026-10-01-todo-sweep-design.md` — *built, 繁體中文* |
| 那份設計的十個 task | `docs/99-archive/2026-10-01-todo-sweep.md` — *built, 繁體中文* |
| 10-01 盤點四件 do-now（commit-3 改 warn、關 data、試 knip 6.39.0、重量 station-8）的 plan，以及盤點列出 `TODO.md` 全表、主控在 gate 前印出全表 | `docs/99-archive/2026-10-01-patrol-four.md` — *built, 繁體中文* |
| 按角色拆專屬 agent（writer、implementer、mutator、mover），survey 與 design 把讀過的事實記進 `context.md` 的 design | `docs/99-archive/2026-10-02-docs-writer-design.md` — *built, 繁體中文* |
| 那份設計的十四個 task，含 brain、implementer、reviewer 按次決定的 effort | `docs/99-archive/2026-10-02-docs-writer.md` — *built* |
| 極小實驗 mod 的 design：四項實測（子代理吃不吃得到 `prompt.compose`、`agent.spawn` 改寫後 SendMessage 再送達、`turn.step` 改 effort、mod 與 command hooks 並存）各自的判定、記錄與回退 | `docs/99-archive/2026-10-03-mod-probe-design.md` — *built, 繁體中文* |
| 那份設計的三個 task：寫 mod、加索引、主 session 實測；報告留給下一輪 | `docs/99-archive/2026-10-03-mod-probe.md` — *built, 繁體中文* |
| mod 探測第四輪的 design：兩臂對照（一臂載入 mod、一臂不載入）補測 (d)，只從請求本文判斷 fankeel 的注入與 brief 有沒有送到 | `docs/99-archive/2026-10-04-mod-probe-4-design.md` — *built, 繁體中文* |
| 那份設計的四個 task：儀器、使用者跑兩臂、報告與索引、證據帳與決策頁 | `docs/99-archive/2026-10-04-mod-probe-4.md` — *built, 繁體中文* |
| TODO 機制改版的 design：TODO.md 去除、只留 docs/90-agent/todo/ 資料夾條目、條目內容加厚、與 station 的關係 | `docs/99-archive/2026-10-02-todo-folder-only-design.md` — *built, 繁體中文* |
| 那份設計的十六個 task | `docs/99-archive/2026-10-02-todo-folder-only.md` — *built, 繁體中文* |
| worktree 開發習慣（10-02）定了什麼、沒做什麼：cherry-pick 與 `--no-ff` 分兩層並存、`land.js` 合併加 trailer、`worktree` 鍵依 class、residue 列 spent 分支 | [decisions/2026-10-02-worktree-habit.md](03-decisions/2026-10-02-worktree-habit.md) — *繁體中文* |
| worktree 開發習慣（10-02）的 design：任務依 class 開 worktree、commit 檔 `into <path>` 指名落點、`scripts/land.js` 以 `--no-ff` 合併並帶 `Fankeel-Task`／`Fankeel-Class` trailer、`commit.format` 在 init 推預設、殘留 `worktree-agent-*` 分支納入 residue | `docs/99-archive/2026-10-02-worktree-habit-design.md` — *built, 繁體中文* |
| 那份設計的六個 task | `docs/99-archive/2026-10-02-worktree-habit.md` — *built, 繁體中文* |
| TODO 全表盤點（10-02）定了什麼、沒做什麼：`lib/json.js` 加 `readObject` 收掉重複的 JSON 讀檔、刪掉沒人用的 `WIZ_FE_*`、四條 TODO 了結、文件行號引用重指 | [reports/patrols/2026-10-02-todo-patrol.md](90-agent/reports/patrols/2026-10-02-todo-patrol.md) — *繁體中文* |
| 落地它的 task | `docs/99-archive/2026-10-02-todo-patrol.md` — *built, 繁體中文* |
| TODO 全表盤點（10-04）定了什麼、沒做什麼：程式碼可刪項做掉大半、scripts/quota.js（已刪）自動校準週額度、子 session 兩臂探測原因不成立、stage-agents 九條量測或轉交使用者 | [reports/patrols/2026-10-04-todo-patrol-five.md](90-agent/reports/patrols/2026-10-04-todo-patrol-five.md) — *繁體中文* |
| 落地它的 task | `docs/99-archive/2026-10-04-todo-patrol-five.md` — *built, 繁體中文* |
| TODO 全表盤點（10-07）定了什麼、沒做什麼：全套測試並行的固定暫存路徑收掉、前後兩段用量比對、受控階段當場寫 TODO、Pane 與 station 頁共用 gate 的草稿；brief-3 沒動 | [reports/patrols/2026-10-07-todo-patrol-seven.md](90-agent/reports/patrols/2026-10-07-todo-patrol-seven.md) — *繁體中文* |
| TODO 全表盤點（10-07）的 plan：全套測試並行的固定暫存路徑、受控階段當場寫 TODO、前後兩段用量比對腳本、Pane gate design 草稿、compact 文件改判準、監控站白板的方向、拆 shots-v3 junction | `docs/99-archive/2026-10-07-todo-patrol-seven.md` — *built, 繁體中文* |
| cleanup-2 前兩項（10-05）定了什麼、沒做什麼：`fetchHealth` 改用全域 `fetch`、`lib/profile.js` 的 `git` 改用 `lib/blame.js` 匯出的；第三、四項沒做，留在 Ready | [reports/patrols/2026-10-05-cleanup-two.md](90-agent/reports/patrols/2026-10-05-cleanup-two.md) — *繁體中文* |
| TODO 全表盤點第五輪（10-05）定了什麼：十七個 task 做完、死 build agent 的標記改成交接檔落地就清、write 門檻定為 2800ms、中文受控規則由 `lib/plain.js` 擋在 gate 與 docs-check | [reports/patrols/2026-10-05-todo-sweep-five.md](90-agent/reports/patrols/2026-10-05-todo-sweep-five.md) — *繁體中文* |
| 函式 hook、注入節流與 gate 報告面板（10-05）定了什麼：都不做；函式 hook 就是擱置中的 mod 路線，面板已由 `gate.station` 的 station 頁提供，節流併進 inject-3（10-07 起由 mod 重開決策取代） | [decisions/2026-10-05-inject-gate-mod.md](03-decisions/2026-10-05-inject-gate-mod.md) — *繁體中文* |
| 站線補測試（10-06）定了什麼：65 字元截斷與 stationLine 五處分支都有會紅的測試，inject-6、render-1 關閉；inject-3 的過長句子沒做 | [reports/patrols/2026-10-06-station-line-tests.md](90-agent/reports/patrols/2026-10-06-station-line-tests.md) — *繁體中文* |
| 那份決定的 design：hooks module 仍受旗標控制、`station.write` 中位數 1.76 秒、`gate.station` 已能在頁面答 gate | `docs/99-archive/2026-10-05-inject-gate-mod-design.md` — *built, 繁體中文* |
| 那份設計的一個 task：決策頁、inject-3 補節流、索引 | `docs/99-archive/2026-10-05-inject-gate-mod.md` — *built, 繁體中文* |
| 啟動檔改由外掛在每個專案的 .fankeel/ 產生（10-02）定了什麼、沒做什麼：lib/launchers.js 產生 station.bat／station.sh、ensureLayout 每次建立時寫入並 gitignore、port 去重沿用 serve --detach 的 probe | [decisions/2026-10-02-station-launchers.md](03-decisions/2026-10-02-station-launchers.md) — *繁體中文* |
| 落地它的三個 task | `docs/99-archive/2026-10-02-station-launchers.md` — *built, 繁體中文* |
| TODO 九條一次建完（10-03）定了什麼、沒做什麼：await、commit、gate、build、relay 重派、docs-check 對開放條目的檢查與 docs-moved 引文改寫；四個小缺口記在 todo-check-1 | [reports/patrols/2026-10-03-todo-nine.md](90-agent/reports/patrols/2026-10-03-todo-nine.md) — *繁體中文* |
| 落地它的 14 個 task | `docs/99-archive/2026-10-03-todo-nine.md` — *built, 繁體中文* |
| mod 路線（10-03）定了什麼：擱置，不把 brief、effort 等功能做成 mod、繼續用 command hooks；量到可用的 agent.spawn 與 turn.step 記下備查（10-07 起由 mod 重開決策取代） | [decisions/2026-10-03-mod-route.md](03-decisions/2026-10-03-mod-route.md) — *繁體中文* |
| 重開 mod 路線（10-07）定了什麼：前提是每個 session 按一次 Enable；五項 mod 能力的先後（拆 await-title、compact、子代理 brief、每個子代理的 effort、Pane gate 介面）；mod 沒載入時照 command hook 跑；取代 10-03 與 10-05 兩份決策 | [decisions/2026-10-07-mod-reopen.md](03-decisions/2026-10-07-mod-reopen.md) — *繁體中文* |
| 那份決定的 design：逐條回應 10-03 的三個理由、五項排序、拆 await-title 的範圍 | `docs/99-archive/2026-10-07-mod-reopen-design.md` — *built, 繁體中文* |
| 那份設計的四個 task：拆 await-title、新決策與條目、取代舊決策與索引、使用者關閉 title-3 | `docs/99-archive/2026-10-07-mod-reopen.md` — *built, 繁體中文* |
| 監控站掛 Chartroom 白板（10-07）定了什麼：白板在 AI 要給人看時才出現、目標取代 Mermaid；整個併進 fankeel 直接可用；寫入照監控站的 nonce，不開例外；怎麼做另開 design | [decisions/2026-10-07-station-chartroom.md](03-decisions/2026-10-07-station-chartroom.md) — *繁體中文* |
| TODO 全表盤點（10-03）的 plan：子 session 由環境變數證明在跑、todo-check 讀不到就回報且前綴補斜線、commit.js 兩個子句補測試、balanced 註明無來源、mod 路線擱置 | `docs/99-archive/2026-10-03-todo-patrol-three.md` — *built, 繁體中文* |
| TODO 全表盤點（10-05）的 plan：壓縮重試最多三次的測試、`/fankeel` 頁面寫不出來時 station 行說出來、兩處 timeout 與行號小錯、brain 選模型改放 Watch | `docs/99-archive/2026-10-05-todo-patrol-ready-three.md` — *built, 繁體中文* |
| TODO 全表盤點（10-14）的 plan：knip 與 fast mode 兩條上游戳記重蓋、逐塊調整浮層在 land 結案、六條真機條目留在 Ready、pane-band 併回 main | `docs/99-archive/2026-10-14-todo-patrol-restamp.md` — *built, 繁體中文* |
| TODO 全表盤點（10-14）做了什麼、沒做什麼：逐塊調整浮層不夠直覺關閉、knip 與 fast mode 兩筆重新蓋章、pane-band 併回 main；六筆真機條目留在 Ready，留下五個缺口 | [reports/patrols/2026-10-14-todo-patrol-restamp.md](90-agent/reports/patrols/2026-10-14-todo-patrol-restamp.md) — *繁體中文* |
| TODO 全表盤點（10-15）的 plan：站上 gate 按鈕送出中與逾時、接縫「在哪提交」記為已知限制、drive.js 首跑移到 Ready、十一筆 Blocked 重蓋戳記 | `docs/99-archive/2026-10-15-todo-patrol-gate-send.md` — *built* |
| TODO 全表盤點（10-15）做了什麼、沒做什麼：站上 gate 按下去沒反應那筆結案、在哪提交結案、drive.js 首跑到 Ready；五筆真機條目留在 Ready，真頁面還沒人看過 | [reports/patrols/2026-10-15-todo-patrol-gate-send.md](90-agent/reports/patrols/2026-10-15-todo-patrol-gate-send.md) — *繁體中文* |
| TODO 全表盤點（10-15 第二次）的 plan：整套偶爾紅的兩條改盯 station-cli、升級技能記成待決、drive.js 第一次實跑 | `docs/99-archive/2026-10-15-todo-patrol-drive-run.md` — *built* |
| TODO 全表盤點（10-15 第二次）做了什麼、沒做什麼：drive.js 首跑結案（acceptEdits 下寫不進交棒資料夾）、test-4 併入 test-1、四條新 TODO；五筆真機條目留在 Ready | [reports/patrols/2026-10-15-todo-patrol-drive-run.md](90-agent/reports/patrols/2026-10-15-todo-patrol-drive-run.md) — *繁體中文* |
| TODO 全表盤點（10-15 第三次）做了什麼、沒做什麼：gate 面板拖曳縮放、drive.js 交棒與換站、station-data 冷請求 0.5 秒、hook 計時，四筆結案；六筆真機條目留在 Ready | [reports/patrols/2026-10-15-todo-patrol-gate-drive.md](90-agent/reports/patrols/2026-10-15-todo-patrol-gate-drive.md) — *繁體中文* |
| TODO 全表盤點（10-15 第三輪）的 design：gate 框拖曳縮放、drive.js 交棒、0.80.0 格式盤點、兩個量測 | `docs/99-archive/2026-10-15-todo-patrol-gate-drive-design.md` — *built* |
| 那份設計的八個 task（含 station-data 冷請求）：兩個前端、drive.js 先 probe 再改、盤點報告加一條測試、三個量測、一個條目改 ready、一次使用者在 Desktop 起的重跑 | `docs/99-archive/2026-10-15-todo-patrol-gate-drive.md` — *built* |
| TODO 全表盤點（10-15 第四次）做了什麼、沒做什麼：--project 打錯被拒、architectural 不省額度、driven 站跑得了 node、升級不必補步驟，四筆結案 | [reports/patrols/2026-10-15-todo-patrol-four.md](90-agent/reports/patrols/2026-10-15-todo-patrol-four.md) — *繁體中文* |
| TODO 全表盤點（10-15 第四次）的 design：--project 拒絕、architectural 不省額度、driven 站放行 node、升級清單 | `docs/99-archive/2026-10-15-todo-patrol-four-design.md` — *built, 繁體中文* |
| 那份設計的五個 task | `docs/99-archive/2026-10-15-todo-patrol-four.md` — *built, 繁體中文* |
| TODO 全表盤點（10-16）做了什麼、沒做什麼：兩條探測清單、兩條改 Ready、兩條 Blocked 重查，無結案 | [reports/patrols/2026-10-16-todo-patrol-probes.md](90-agent/reports/patrols/2026-10-16-todo-patrol-probes.md) — *繁體中文* |
| 那份盤點的四個 task | `docs/99-archive/2026-10-16-todo-patrol-probes.md` — *built, 繁體中文* |
| TODO 全表盤點（10-16 下午）做了什麼、沒做什麼：路線圓點不呼吸、Pane 的子代理樹與 station 按鈕、station-cli 首掃扣掉 node 啟動、三條偶發測試轉 watch | [reports/patrols/2026-10-16-todo-patrol-dots-agents.md](90-agent/reports/patrols/2026-10-16-todo-patrol-dots-agents.md) — *繁體中文* |
| TODO 全表盤點（10-16 晚）做了什麼、沒做什麼：拿掉 `turn.running`、子代理樹跑著的排前面並顯示 token、tasks 過十個畫長條、Pane 拿掉 context 區塊 | [reports/patrols/2026-10-16-todo-patrol-agent-tokens.md](90-agent/reports/patrols/2026-10-16-todo-patrol-agent-tokens.md) — *繁體中文* |
| 那份盤點的 design 與五個 task | `docs/99-archive/2026-10-16-todo-patrol-agent-tokens-design.md`、`docs/99-archive/2026-10-16-todo-patrol-agent-tokens.md` — *built, 繁體中文* |
| 那份盤點的 design 與八個 task | `docs/99-archive/2026-10-16-todo-patrol-dots-agents-design.md`、`docs/99-archive/2026-10-16-todo-patrol-dots-agents.md` — *built, 繁體中文* |
| TODO 全表盤點（10-17）做了什麼、沒做什麼：Pane 的 route、tasks、TODO 可收合，TODO 標題跳到 station 那一條，brief-3 探測檔備好 | [reports/patrols/2026-10-17-todo-patrol-pane-fold-todo.md](90-agent/reports/patrols/2026-10-17-todo-patrol-pane-fold-todo.md) — *繁體中文* |
| 那份盤點的 design 與六個 task | `docs/99-archive/2026-10-17-pane-fold-todo-design.md`、`docs/99-archive/2026-10-17-pane-fold-todo.md` — *built, 繁體中文* |
| TODO 全表盤點（10-17 第二輪）做了什麼、沒做什麼：盤點報告每條都要有一行，少一條關卡就退回；station.md 三處引用、README 認可量特徵 | [reports/patrols/2026-10-17-todo-patrol-every-entry.md](90-agent/reports/patrols/2026-10-17-todo-patrol-every-entry.md) — *繁體中文* |
| 盤點檢查補上在本 session 跑的盤點與手寫 TODO.md：做了什麼、沒做什麼 | [reports/patrols/2026-10-17-patrol-check-in-session.md](90-agent/reports/patrols/2026-10-17-patrol-check-in-session.md) — *繁體中文* |
| 那份盤點的 design 與四個 task | `docs/99-archive/2026-10-17-patrol-every-entry-design.md`、`docs/99-archive/2026-10-17-patrol-every-entry.md` — *built, 繁體中文* |
| TODO 全表盤點（10-17 第三輪）：五條要親手做的 Ready 使用者在場實測，四條結案，壓縮視窗還差 hook 讀不讀得到變數 | [reports/patrols/2026-10-17-todo-patrol-hands-five.md](90-agent/reports/patrols/2026-10-17-todo-patrol-hands-five.md) — *繁體中文* |
| 那份盤點的五個 task | `docs/99-archive/2026-10-17-todo-patrol-hands-five.md` — *built, 繁體中文* |
| 三條續做（10-17）的 design 與四個 task：Desktop 窄 band 的 ⚑、mod 替 brief.js 記 spawn、壓縮視窗探針 | `docs/99-archive/2026-10-17-three-followups-design.md`、`docs/99-archive/2026-10-17-three-followups.md` — *built, 繁體中文* |
| plan gate 附 station 計畫頁（10-18）的 design 與四個 task：tasksOf 讀 plan bucket 並給 waits、await 印 page: 行、計畫 tab | `docs/99-archive/2026-10-18-plan-gate-page-design.md`、`docs/99-archive/2026-10-18-plan-gate-page.md` — *built, 繁體中文* |
| 其他四道 gate 附 station 關卡頁（10-18）的 design 與六個 task：gatereport 讀 handoff、await 印 /gate 的 page: 行、land 白話行、關卡 tab | `docs/99-archive/2026-10-18-gate-tab-design.md`、`docs/99-archive/2026-10-18-gate-tab.md` — *built, 繁體中文* |
| 判官超過 300 行派讀者（10-18）的計畫，已被下一列取代 | `docs/99-archive/2026-10-18-judge-readers.md` — *superseded, 繁體中文* |
| 判官先列清單、讀者一次派出（10-18）的三個 task：判官檔與測試、量測三版、索引與來源 | `docs/99-archive/2026-10-18-judge-checklist.md` — *built, 繁體中文* |
| 換站時印出新一站規則（10-16）的 design：cmdStage 印 rulesLines、受控站維持 controller 區塊、最後一行同回合開工 | `docs/99-archive/2026-10-16-stage-prints-rules-design.md` — *built, 繁體中文* |
| 那份設計的一個 task | `docs/99-archive/2026-10-16-stage-prints-rules.md` — *built* |
| Station 儀表板改版（10-16）的 design：頂列、花費 hover、可以開工彈窗、編輯模式、新增卡片、通知面板捲動 | `docs/99-archive/2026-10-16-station-dashboard-design.md` — *built, 繁體中文* |
| 那份設計的八個 task | `docs/99-archive/2026-10-16-station-dashboard.md` — *built* |
| 一台機器一次一組 suite、快組（10-16）的 design：lib/suitelock.js 的鎖、@slow 標記、suite.js --fast | `docs/99-archive/2026-10-16-suite-lock-fast-design.md` — *built* |
| 那份設計的 task：鎖、suite.js 等鎖與 --fast、標 @slow、stage 規則與 skill、文件 | `docs/99-archive/2026-10-16-suite-lock-fast.md` — *built* |
| build 的 workflow 由 script 產（10-16）的 design：workflowScript、ledger.js workflow、brain 以 `workflow:` 行交主控開 | `docs/99-archive/2026-10-16-build-workflow-script-design.md` — *built, 繁體中文* |
| 那份設計的六個 task | `docs/99-archive/2026-10-16-build-workflow-script.md` — *built* |
| 開站印出第一站規則、git 逾時可調（10-16）的 design：start/task/stage 共用 openingLines、FIRST_STEP 刪除、FANKEEL_GIT_TIMEOUT | `docs/99-archive/2026-10-16-opening-prints-rules-design.md` — *built, 繁體中文* |
| 那份設計的兩個 task | `docs/99-archive/2026-10-16-opening-prints-rules.md` — *built* |
| Desktop 用 Svg 畫 band 與 Pane（10-14）的 design：Desktop 依 surface 畫 Svg、終端維持文字，Svg 的 alt 就是文字列 | `docs/99-archive/2026-10-14-pane-svg-design.md` — *built, 繁體中文* |
| 那份設計的十個 task：五個程式、五個使用者在真機上做；後來加了 ctx 照 TokenBar 與 band 尾巴的遠端 ✓／✗ | `docs/99-archive/2026-10-14-pane-svg.md` — *built, 繁體中文* |
| TODO 全表盤點（10-13 第二輪）的 plan：commit.js 提交搬過家的檔、逐塊調整托盤載入就展開 | `docs/99-archive/2026-10-13-todo-patrol-two.md` — *built, 繁體中文* |
| TODO 全表盤點（10-13 第二輪）做了什麼、沒做什麼：commit.js 能提交列了舊路徑的搬家、托盤載入就展開，兩筆關閉；verify 退回三件事，留下三個缺口 | [reports/patrols/2026-10-13-todo-patrol-two.md](90-agent/reports/patrols/2026-10-13-todo-patrol-two.md) — *繁體中文* |
| TODO 全表盤點（10-13）的 plan：面板門檻改讀 `compact.at`、Pane 四處重複、逐塊調整兩條、指南補 init 第 7 步 | `docs/99-archive/2026-10-13-todo-patrol-five.md` — *built, 繁體中文* |
| TODO 全表盤點（10-13）做了什麼、沒做什麼：面板門檻改讀 `compact.at`、Pane 四處重複收掉、逐塊調整點錯不再整批被退，八筆關閉；逐塊調整真機只試一半，tune-4 留在 Ready | [reports/patrols/2026-10-13-todo-patrol-five.md](90-agent/reports/patrols/2026-10-13-todo-patrol-five.md) — *繁體中文* |
| Pane 上的 gate 介面（10-07）的 design 草稿：pending 與 answer 檔只有一份，station 頁面板與 Pane 都是它的畫面，mod 沒載入照舊 | `docs/99-archive/2026-10-07-gate-pane-design.md` — *built, then removed (06921b20), 繁體中文* |
| TODO 全表盤點（10-12）的 design：Pane 右欄只留會改變下一步的區塊、最上面是任務全貌與每站耗時，站頁多一個對話分頁，14 條 Blocked 重蓋日期 | `docs/99-archive/2026-10-12-pane-talk-design.md` — *built, 繁體中文* |
| 那份設計的七個 task，含 Remote Control 的探測行與使用者在真機開關一次 | `docs/99-archive/2026-10-12-pane-talk.md` — *built, 繁體中文* |
| TODO 全表盤點（10-12）做了什麼、沒做什麼：站頁的對話分頁與 Pane 改版做完，14 條 Blocked 重蓋日期，真機看 Remote Control 那一步留成新的 Ready，verify 來回三輪抓到什麼 | [reports/patrols/2026-10-12-todo-patrol-pane-talk.md](90-agent/reports/patrols/2026-10-12-todo-patrol-pane-talk.md) — *繁體中文* |
| 自動壓縮改靠主機的壓縮視窗（10-12）的 design：量到 629k 的 session 過 450k 後 16 次 turn 結束都沒壓；設 `CLAUDE_CODE_AUTO_COMPACT_WINDOW` 後主機在 turn 進行中自己壓，context 行在沒設時說出來 | `docs/99-archive/2026-10-12-compact-window-design.md` — *built, 繁體中文* |
| 那份設計的兩個 task：context 行的一句、指南與一筆真機 TODO | `docs/99-archive/2026-10-12-compact-window.md` — *built, 繁體中文* |
| fankeel-init 幫忙設自動壓縮視窗（10-12）的 design：`compact-window.js` 寫使用者層 `settings.json` 的 `env`，答否記在機器層的標記檔，第 7 步多問一題 | `docs/99-archive/2026-10-12-init-compact-window-design.md` — *built, 繁體中文* |
| 那份設計的兩個 task：腳本與它的測試、skill 第 7 步的那一題 | `docs/99-archive/2026-10-12-init-compact-window.md` — *built, 繁體中文* |
| 壓縮視窗由 init 幫忙設（10-12）定了什麼：問一題、答是才寫使用者的設定檔、先留備份、答否記住；放棄了什麼 | [decisions/2026-10-12-init-compact-window.md](03-decisions/2026-10-12-init-compact-window.md) — *繁體中文* |
| 壓縮門檻改成 `compact.at`（10-12）定了什麼：init 問四檔、只在 fankeel 任務生效、不再寫使用者的設定檔；放棄了什麼 | [decisions/2026-10-12-compact-at.md](03-decisions/2026-10-12-compact-at.md) — *繁體中文* |
| Desktop 用 Svg 畫 band 與 Pane（10-15）定了什麼：Desktop 畫圖、終端維持文字，band 尾巴的遠端 ✓／✗，ctx 照 TokenBar；放棄了什麼 | [decisions/2026-10-15-pane-svg.md](03-decisions/2026-10-15-pane-svg.md) — *繁體中文* |
| 換站時就印出新一站規則（10-16）定了什麼：task.js stage 印出與注入同一份的規則與 output shape，最後一行要 session 同回合開工；放棄了什麼 | [decisions/2026-10-16-stage-prints-rules.md](03-decisions/2026-10-16-stage-prints-rules.md) — *繁體中文* |
| Station 儀表板（10-16）定了什麼：頁標題取代麵包屑、卡片區編輯模式與八種新卡片；放棄了什麼 | [decisions/2026-10-16-station-dashboard.md](03-decisions/2026-10-16-station-dashboard.md) — *繁體中文* |
| build 的 workflow 由 script 產（10-16）定了什麼：ledger.js workflow 產 script，brain 寫 `workflow:` 行由主控開；放棄了什麼 | [decisions/2026-10-16-build-workflow-script.md](03-decisions/2026-10-16-build-workflow-script.md) — *繁體中文* |
| 一台機器一次一組 suite（10-16）定了什麼：suite.js 等機器鎖，build/verify 跑 --fast，land 跑全部；放棄了什麼 | [decisions/2026-10-16-suite-lock-fast.md](03-decisions/2026-10-16-suite-lock-fast.md) — *繁體中文* |
| 開站也印規則、git 逾時讓測試調高（10-16）定了什麼：start/task 印第一站規則；FANKEEL_GIT_TIMEOUT 只給測試調高；放棄了什麼 | [decisions/2026-10-16-git-timeout-env.md](03-decisions/2026-10-16-git-timeout-env.md) — *繁體中文* |
| mod 替 brief.js 記 spawn（10-17）定了什麼：agent.spawn 寫 prompt 第一行與 parentAgentId，brief.js 先讀它，brief 本身不搬；放棄了什麼 | [decisions/2026-10-17-spawn-record.md](03-decisions/2026-10-17-spawn-record.md) — *繁體中文* |
| plan gate 附 station 計畫頁（10-18）定了什麼：視覺化交給 station、依賴只取 plantasks.conflict、邊不畫線、回答仍在 Desktop；放棄了什麼 | [decisions/2026-10-18-plan-gate-page.md](03-decisions/2026-10-18-plan-gate-page.md) — *繁體中文* |
| 其他四道 gate 附 station 關卡頁（10-18）定了什麼：四道共用一個關卡 tab、報告照範本拆欄、land 加白話、只認 gateAt 或 pending 為在等；放棄了什麼 | [decisions/2026-10-18-gate-tab.md](03-decisions/2026-10-18-gate-tab.md) — *繁體中文* |
| 判官先列清單、讀者一次派出（10-19）定了什麼：三輪為目標、每則最多四位讀者、略過兩條回傳規則、Summary 放長文；放棄了什麼 | [decisions/2026-10-19-judge-checklist.md](03-decisions/2026-10-19-judge-checklist.md) — *繁體中文* |
| 不讓常備答案代答 gate（10-19）定了什麼：不加代答的 profile 鍵（仍成立）；離開時 gate 仍問人那半句已由 11-03、11-05、11-11 修訂；放棄了什麼 | [decisions/2026-10-19-no-unattended-gate.md](03-decisions/2026-10-19-no-unattended-gate.md) — *繁體中文* |
| 前端設計先畫使用者地圖（11-03）定了什麼：survey 寫地圖並在 gate 確認，design 依角色排流程並聲明重構規模，mockup 標 data-roles 畫極端資料，render.js --layout 量溢出；放棄了什麼 | [decisions/2026-11-03-saas-user-map.md](03-decisions/2026-11-03-saas-user-map.md) — *繁體中文* |
| 先問完、剩下自己跑（11-03）定了什麼：plan 結束時一次預答後面幾站，只存在這個 task；預答的 gate 帶答案過、標 preanswered，push、刪除、merge、啟動外部程式照停；放棄了什麼 | [decisions/2026-11-03-preanswered-gate.md](03-decisions/2026-11-03-preanswered-gate.md) — *繁體中文* |
| 人離開的流程：一個入口（11-05）定了什麼：task.js away 一次寫 leavingAt 與現站起每站的預答，硬停的 ask 只有人能答並記 stopped，band、Pane 與手機各畫一行回來摘要；放棄了什麼 | [decisions/2026-11-05-away-entrance.md](03-decisions/2026-11-05-away-entrance.md) — *繁體中文* |
| 人不在時硬停改排隊（11-06）定了什麼：leavingAt 有值時硬停 deny 並記進 stopped 清單附 description，回來寫 queued.sh 讓使用者多選；agent 自己 worktree 內與刪暫存不再硬停；放棄了什麼 | [decisions/2026-11-06-away-queue.md](03-decisions/2026-11-06-away-queue.md) — *繁體中文* |
| bounded 以上開 worktree、合併後才升版（11-07）定了什麼：profile worktree bounded，fk/ 分支 unbumped 不擋，land 順序 merge → 2a → task.js land → npm test → clean；不走 GitHub PR；放棄了什麼 | [decisions/2026-11-07-worktree-bounded.md](03-decisions/2026-11-07-worktree-bounded.md) — *繁體中文* |
| Station 顯示 token 組成與每輪成本（11-04）定了什麼：花費頁 token-vs-usd 兩條 100% 堆疊條取自 days[]，session 頁 turn-cost 畫 context、每輪 USD 與壓縮標記，五種成分改色；放棄了什麼 | [decisions/2026-11-04-token-composition.md](03-decisions/2026-11-04-token-composition.md) — *繁體中文* |
| Skill 文字瘦身（11-05）定了什麼：主 skill 只留程序、gate、invariant 與安全邊界，敘事搬 reference，PLUGIN_PATH 與 context.js add 單一來源；放棄了什麼 | [decisions/2026-11-05-skill-slim.md](03-decisions/2026-11-05-skill-slim.md) — *繁體中文* |
- [gate 版面與 .board 可用性（11-08）：題幹寫決定句、說明 100 字內、多題全畫、單欄；board 下鑽、to、lane、fork](03-decisions/2026-11-08-gate-board.md)
| 手機頁緊湊化（11-04）定了什麼：緊湊列、gate 只能點進作答面板答、送出前保留 5 秒可復原且離線或連答不丟、機器面板新增電腦、掃 QR 可取消與點擊對焦；放棄了什麼 | [decisions/2026-11-04-mobile-compact.md](03-decisions/2026-11-04-mobile-compact.md) — *繁體中文* |
| 設計規則模組（11-04）定了什麼：71 個設計 skill 提煉成五個模組，依專案特徵載入 mockup prompt，每個模組派一個 reviewer 審查，中文字型規則優先；放棄了什麼 | [decisions/2026-11-04-design-rule-modules.md](03-decisions/2026-11-04-design-rule-modules.md) — *繁體中文* |
| SaaS 與網頁版 App 的設計規則（11-09）定了什麼：桌面 SaaS 規則獨立成 saas 模組由 --saas 載入，可安裝網頁版 App 併進 mobile-web；放棄了什麼 | [decisions/2026-11-09-saas-webapp-design-rules.md](03-decisions/2026-11-09-saas-webapp-design-rules.md) — *繁體中文* |
| 畫面任務配方 screen-jobs（11-09）定了什麼：畫面宣告 kind、mockup 用 data-job 標第一眼的任務，由 render --layout 與 design-lint 機器檢查 | [03-decisions/2026-11-09-screen-jobs.md](03-decisions/2026-11-09-screen-jobs.md) — *decision* |
| 設計規則依專案性質（11-10）定了什麼：users.md 宣告 nature:，一律載 universal，persuade 載 landing，app 性質載 app（含原生慣例）；放棄了什麼 | [03-decisions/2026-11-10-design-rules-by-nature.md](03-decisions/2026-11-10-design-rules-by-nature.md) — *decision* |
| 截圖瀏覽器依 profile 收尾（11-10）定了什麼：render.js 依 --user-data-dir 關瀏覽器、Edge 不重開、--max 時限，reap.js 與 SessionEnd 清超過 15 分鐘的殘留，tune serve 沿用與閒置結束；放棄了什麼 | [03-decisions/2026-11-10-agent-shell-residue.md](03-decisions/2026-11-10-agent-shell-residue.md) — *decision* |
| 「當初為什麼」改由 why.js 查（11-10）定了什麼：why.js 掃現行與歷史文件、ask 的 brief 與 git log，最新在前；判官回答在分支外時用兩題追問決定是否重問；放棄了什麼 | [03-decisions/2026-11-10-why-and-followup.md](03-decisions/2026-11-10-why-and-followup.md) — *decision* |
| ask 回覆格式強制與 agent 花費顯示（11-11）定了什麼：record 印 reply 區塊由 Stop hook 查，判官不准整份讀檔，reader 回傳上限 3000 字，pane 印 ctx 峰值與金額，plan 寫手改 fankeel-planner；放棄了什麼 | [03-decisions/2026-11-11-ask-reply-agent-spend.md](03-decisions/2026-11-11-ask-reply-agent-spend.md) — *decision* |
| plan 關卡交棒（11-11）定了什麼：plan 關卡的選項就是交棒，之後各站關卡與單題站內題走 (Recommended)，硬停不分在場排進收工清單，task.js stage 擋錯序換站；修訂 10-19、11-03、11-06；放棄了什麼 | [decisions/2026-11-11-plan-handover.md](03-decisions/2026-11-11-plan-handover.md) — *decision* |
| TODO 條目讓人看懂缺口（11-13）定了什麼：標題「對象｜狀態」，description 三段式「現在／缺什麼／不補會怎樣」存在原本一行，gapOf 拆三段，todo.js new 與 todo-check 擋，station 面板畫三行；放棄了什麼 | [decisions/2026-11-13-todo-gap.md](03-decisions/2026-11-13-todo-gap.md) — *decision* |
| 背景瀏覽器紀錄器（11-14）定了什麼：station serve 每 60 秒讀本機程序表，依 `--user-data-dir` 分工具，寫到 `localDir('browsers')`，預設 Claude 設定目錄、`local.dir` 可覆寫；放棄了什麼 | [decisions/2026-11-14-browser-recorder.md](03-decisions/2026-11-14-browser-recorder.md) — *decision* |
| Pane 改成 tab 選單（11-15）定了什麼：Desktop 的 Pane 頂端六個 tab，`Svg` 畫膠囊、疊在上面的空白 `Client` 接點擊；放棄了什麼 | [decisions/2026-11-15-pane-tab-menu.md](03-decisions/2026-11-15-pane-tab-menu.md) — *decision* |
| 收尾量分支離 main 多遠（11-16）定了什麼：lib/branchgap.js 量領先、落後、天數、沒推；不在 main 又沒 worktree 時拒絕假記合併，改成真的併回或記 land stay；起跑問切回；agent 分支併完就刪；放棄了什麼 | [decisions/2026-11-16-branch-gap.md](03-decisions/2026-11-16-branch-gap.md) — *decision* |
| 從基底分支打快照 tag（11-16）定了什麼：land.js tag 在專案 repo 基底分支的 HEAD 打 annotated tag，預設 snap-YYYY-MM-DD、同名加 -2，不在基底就拒絕；放寬 10-02「不打 tag」；放棄了什麼 | [decisions/2026-11-16-snapshot-tag.md](03-decisions/2026-11-16-snapshot-tag.md) — *decision* |
| 任務交件聯鎖（11-16）定了什麼：suite.json 加 task 層，build 開頭記基準、每任務提交後跑 suite.js --task，紅、起點就紅卻變多或擋級跳過註解就不派 reviewer，ledger.js complete 沒通過就拒絕；verify 改讀這一層；放棄了什麼 | [decisions/2026-11-16-task-check.md](03-decisions/2026-11-16-task-check.md) — *decision* |
| 記下 session 真正在用的帳號（11-16）定了什麼：當前帳號先讀 CLAUDE_CODE_ACCOUNT_UUID 再讀 .claude.json，讀數與 registry 記帳號與 login，花費頁顯示 uuid，暱稱寫重置鍵與只屬一個重置的 uuid 鍵；放棄了什麼 | [decisions/2026-11-16-account-record.md](03-decisions/2026-11-16-account-record.md) — *decision* |
| 交棒中誰的話先算（11-16）定了什麼：人當下的話 > profile > 交棒預答 > hook 預設，交棒硬停的例外只有 land.integration: merge 下的合併與任務自證過的 worktree 清理，land 鎖到 land.js release 才放；修訂 11-11；放棄了什麼 | [decisions/2026-11-16-handover-profile-order.md](03-decisions/2026-11-16-handover-profile-order.md) — *decision* |
| 讀取扇出可以改走 Workflow（11-16）定了什麼：profile 鍵 dispatch.workflow 打開時，survey、verify、audit 與判官的讀取扇出交給 scripts/fanout.js 寫成依 dispatch.inflight 分批的 Workflow script，主對話跑完以 Workflow returned: 交回；放棄了什麼 | [decisions/2026-11-16-dispatch-workflow.md](03-decisions/2026-11-16-dispatch-workflow.md) — *decision* |
| design 畫面入口關卡（11-19）定了什麼：每件會動到畫面的工作，design 在情境確認後、寫做法前固定問關卡 A 三題（畫面草圖、手機版、草圖粗細）；選了發散就先畫四張只排版的草圖，再問關卡 B 挑方向；答案寫成 `mockup:` 與 `direction:` 兩行，由 guard 把關 | [decisions/2026-11-19-design-entry-gate.md](03-decisions/2026-11-19-design-entry-gate.md) — *decision* |
| station 換成 React（11-17）定了什麼：`/` 與 `/m` 改服務 station v2，`/m` 內嵌 app.js 與 app.css，`/clear`、`/clear-stale` 回 JSON，週報路由回原檔、不插導覽也不注入回覆編輯器，舊 vanilla 頁與 MODULES、focus shell 刪除，Band 不再畫；取代 11-12 的「舊頁留在 /」與 10-12、10-15 的 band 條；放棄了什麼 | [decisions/2026-11-17-station-react-cutover.md](03-decisions/2026-11-17-station-react-cutover.md) — *decision* |
| 外部審查的處理（11-04）定了什麼：不改成 pstack 式自由組合入口，只借薄文字；git timeout、最後一站核准句、inject 走鎖、brain git 封鎖、budget 只在手機接上時寫、dist 排除 archive 與 reports；放棄了什麼 | [decisions/2026-11-04-review-findings.md](03-decisions/2026-11-04-review-findings.md) — *繁體中文* |
| ilsbench 探針設每週成本上限（10-19）定了什麼：探針可再跑、改用 sonnet、每週 100 美元；放棄了什麼 | [decisions/2026-10-19-ilsbench-probe-cap.md](03-decisions/2026-10-19-ilsbench-probe-cap.md) — *繁體中文* |
| 任務的圖由 station 畫成 SVG（10-20）定了什麼：任務 build 目錄裡的 .board 由 station 畫成 SVG 掛在卡片上，只複製 Chartroom 的繪圖部分；放棄了什麼 | [decisions/2026-10-20-task-boards-as-svg.md](03-decisions/2026-10-20-task-boards-as-svg.md) — *繁體中文* |
| 板的幾何由 lib/diagram 把關（11-06）定了什麼：.board 畫圖前先把標籤換行到 240px 內、用偏寬字表量字，畫完逐條檢查六條不重疊不變式，違反就在 checkBoard 回報警告；vendored 的 Chartroom 檔不改 | [decisions/2026-11-06-diagram-guarantees.md](03-decisions/2026-11-06-diagram-guarantees.md) — *繁體中文* |
| await 等交回才交接（11-06）定了什麼：guard 擋同一 agent 的第二個 await、await 等 SubagentHandback 成功才報 handoff、gate 用 stageGate 同一套規則讀；放棄了什麼 | [decisions/2026-11-06-await-handback.md](03-decisions/2026-11-06-await-handback.md) — *繁體中文* |
| 受控段的機器輪只送短版（11-06）定了什麼：inject.js 依 transcript 的 origin 與 prompt 前綴認出交回與 task notification，送 renderMachine 短版、其餘全文；放棄了什麼 | [decisions/2026-11-06-controller-machine-turns.md](03-decisions/2026-11-06-controller-machine-turns.md) — *繁體中文* |
| gate 頁長內容（11-06）定了什麼：保留 pele 只改外框——報告其餘預設展開、標題三行可展開、流程圖摺疊與全螢幕、觸控不卡 hover、壓縮視窗缺少時才補寫 350000；放棄了什麼 | [decisions/2026-11-06-gate-longtext.md](03-decisions/2026-11-06-gate-longtext.md) — *繁體中文* |
| retro 讀整份遮蔽過的 session 包（10-20）定了什麼：land 每次問匯出、遮蔽敏感字、retro 在 opus 讀包、retro-all 只改重複出現的問題；放棄了什麼 | [decisions/2026-10-20-retro-bundle.md](03-decisions/2026-10-20-retro-bundle.md) — *繁體中文* |
| README 改成 quick start（10-21）定了什麼：雙語 README 只留入門、目錄樹搬到 layout.md、補 what-runs／scanners／troubleshooting、audit 修正指南與 pipeline；放棄了什麼 | [decisions/2026-10-21-readme-quickstart.md](03-decisions/2026-10-21-readme-quickstart.md) — *繁體中文* |
| 監控站首頁改成「進行中」（10-22）定了什麼：#/ 與 #/live 開三組的進行中頁，取代 10-21 四塊首頁；放棄了什麼 | [decisions/2026-10-22-station-live-home.md](03-decisions/2026-10-22-station-live-home.md) — *繁體中文* |
| 主控結束回合前先問 Stop hook（10-22）定了什麼：stage 沒走完、背景沒東西會叫醒時擋一次；放棄了什麼 | [decisions/2026-10-22-stop-hook.md](03-decisions/2026-10-22-stop-hook.md) — *繁體中文* |
| Tailscale 遠端開啟前先擋一次（10-22）定了什麼：station 開關跳 modal、CLI 要 --confirm、station: 行印手機網址或原因；放棄了什麼 | [decisions/2026-10-22-tailscale-remote-gate.md](03-decisions/2026-10-22-tailscale-remote-gate.md) — *繁體中文* |
| 手機頁直接接上 session（10-22）定了什麼：Stop hook 等手機訊息當下一個指示、首頁分等你答／在跑／停下來、只走 Tailscale；放棄了什麼 | [decisions/2026-10-22-phone-session.md](03-decisions/2026-10-22-phone-session.md) — *繁體中文* |
| 沒派過的 agent 怎麼處理（10-15）定了什麼：effort 改在派工時傳、六個複本刪掉，mover、mutator、writer 只給 stage agent 派，init-scout 與 slimmer 不動；放棄了什麼 | [decisions/2026-10-15-unused-agents.md](03-decisions/2026-10-15-unused-agents.md) — *繁體中文* |
| 開任務時同步壓縮視窗（10-14）定了什麼：start 把主機視窗對齊 `compact.at`、值變了請使用者重開 Desktop；放棄了什麼 | [decisions/2026-10-14-start-syncs-window.md](03-decisions/2026-10-14-start-syncs-window.md) — *繁體中文* |
| Pane 配色改成安靜版（10-13）定了什麼：標題共用灰、多一行 route、拿掉「這個 session」與「用量額度」兩塊；放棄了什麼 | [decisions/2026-10-13-pane-colour.md](03-decisions/2026-10-13-pane-colour.md) — *繁體中文* |
| 新專案的設定從聊天裡的 init 開始（10-15）定了什麼：先問開發習慣、一鍵套用建議值，再問一次要不要整理 docs；放棄了什麼 | [decisions/2026-10-15-init-quick-setup.md](03-decisions/2026-10-15-init-quick-setup.md) — *繁體中文* |
| 路線進度只在那一站有在做事時呼吸（10-15）定了什麼：監控站六角圖示看 busy 才呼吸，Desktop 圓點 10-16 起改用形狀表示；放棄了什麼 | [decisions/2026-10-15-route-dots-breathe.md](03-decisions/2026-10-15-route-dots-breathe.md) — *繁體中文* |
| TODO 全表盤點（10-12 第二輪）與自動壓縮做了什麼、沒做什麼：壓縮交給主機的視窗，fankeel 只在沒設時提醒；放棄了 mod 心跳與進 build 先壓；盤點沒有可直接做的，新開六筆 | [reports/patrols/2026-10-12-todo-patrol-compact-window.md](90-agent/reports/patrols/2026-10-12-todo-patrol-compact-window.md) — *繁體中文* |
| fankeel 面板（10-12）定了什麼：輸入框上方兩行常駐、細節與 gate 的完整說明放 Pane、Pane 自己打開、終端與 Claude Desktop 都畫；放棄了什麼 | [decisions/2026-10-12-fankeel-panel.md](03-decisions/2026-10-12-fankeel-panel.md) — *繁體中文* |
| fankeel 面板（10-11）的 design：一個 id 為 fankeel 的 Pane，/fankeel-panel 開關，gate 在上、狀態在下，改掉 10-07 那頁的 Pane id | `docs/99-archive/2026-10-11-fankeel-pane-design.md` — *built, 繁體中文* |
| fankeel 面板（10-11）的 plan：五個 task——狀態列、gate 列與 answer 檔、接線、文件、真機 | `docs/99-archive/2026-10-11-fankeel-pane.md` — *built, 繁體中文* |
| fankeel 面板（10-12）改版的 plan：六個 task——輸入框上方兩行、Pane 重排、gate 完整說明、接線、文件、真機 | `docs/99-archive/2026-10-12-fankeel-pane-band.md` — *built, 繁體中文* |
| workflow-gaps（10-10）的 design：judge 的十筆核對後全做——suite 紀錄累加與 `--check`、`direct` 整合、design.md 一律寫出、`facts:` 行、pipeline 頁引文、One path 比對、未受控 gate 的選項數、受控站擋 shell 寫檔 | `docs/99-archive/2026-10-10-workflow-gaps-design.md` — *built, 繁體中文* |
| 那份設計的十二個 task | `docs/99-archive/2026-10-10-workflow-gaps.md` — *built, 繁體中文* |
| workflow-gaps（10-10）定了什麼、沒做什麼：十筆全做、十條 TODO 結案；design 進 build 的規則塊沒有改成一律注入、One path 比對留三個洞 | [reports/2026-10-10-workflow-gaps-landed.md](90-agent/reports/2026-10-10-workflow-gaps-landed.md) — *繁體中文* |
| TODO 全表盤點（10-07 第二輪）的 plan：一個 session 的對話全文匯出成 markdown 或 jsonl、標出每個壓縮點，Blocked 十條重蓋章 | `docs/99-archive/2026-10-07-conversation-export.md` — *built* |
| TODO 全表盤點（10-07）的 plan：把 verify 五次退回時手加在 prompt 的五項 review 檢查寫進 build skill | `docs/99-archive/2026-10-07-review-checks-in-build.md` — *built, 繁體中文* |
| TODO 全表盤點（10-05 第二輪）的 plan：站線的寫入錯誤切在 65 字元補測試、`stationLine` 各分支逐一變異並補帶 url 的 `starting` 斷言 | `docs/99-archive/2026-10-05-station-line-tests.md` — *built, 繁體中文* |
| balanced 三站明說是經驗選擇（10-04）的 plan：`PRESETS.balanced` 行尾註解、profile.md 補一句，profile-2 由 land 關 | `docs/99-archive/2026-10-04-balanced-empirical.md` — *built, 繁體中文* |
| TODO 盤點四筆 Ready（10-01）的 plan：await-5 舊 waiter 擋新 brain、brief-2 brain 沒讀存成檔的 brief、gate-4 第一題兩選項也放行、tune-2 overlay 三個存活變異 | `docs/99-archive/2026-10-01-ready-four.md` — *built, 繁體中文* |
| TODO 全表盤點（10-01）的 plan：Blocked 群組與九個 stage-agents 條目重新蓋章、改 stage-agents-1 過時前提、〔await〕實跑觀察 | `docs/99-archive/2026-10-01-todo-stamps.md` — *built, 繁體中文* |
| tune 小助手（10-01）的 plan：右下 fankeel logo 可拖曳、展開後多則修改項一起送出、`items` 酬載與 `done` 以聯集判越界，取代 Alt 圈選 | `docs/99-archive/2026-10-01-tune-assistant.md` — *built, 繁體中文* |
| tune 小助手（10-01）：overlay 由 Alt 點選改成右下角可拖曳 logo，展開後多則修改項一次 POST `items`，伺服器收成一筆 request，`done` 以區塊聯集判越界；真實瀏覽器渲染未看過 | [decisions/2026-10-01-tune-assistant.md](03-decisions/2026-10-01-tune-assistant.md) — *繁體中文* |
| STATION 版面重排（10-01）的 design：總覽兩欄與狀態頁首、sessions／session／現在換片中頁首、專案頁 TODO 收成摘要列加最新 3 筆、主題鈕進 mast、只留 keel | `docs/99-archive/2026-10-01-station-layout-design.md` — *built, 繁體中文* |
| 那份設計的 task | `docs/99-archive/2026-10-01-station-layout.md` — *built, 繁體中文* |
| 盤點併入 Ready（09-30）：開場不再單列 `## Ready`，「TODO 全表盤點」固定走 `survey,plan,build,verify,land`、盤完直接做；todo-3 以 station 已有的已完成區塊結案 | [decisions/2026-09-30-patrol-takes-ready.md](03-decisions/2026-09-30-patrol-takes-ready.md) — *繁體中文* |
| 那份設計 | `docs/99-archive/2026-09-30-patrol-takes-ready-design.md` — *built* |
| 落地它的 5 個 task | `docs/99-archive/2026-09-30-patrol-takes-ready.md` — *built* |
| fankeel-upgrade 看現況、版本記在升級報告（09-30）：`upgrade.js` 判斷遷移不讀版本號，`--apply` 寫 `YYYY-MM-DD-fankeel-upgrade.md` 帶 `fankeel:`，`version.js --changes --since`；readTodo 缺陷與 serve.test 失敗另登 TODO | [decisions/2026-09-30-upgrade-reads-shape.md](03-decisions/2026-09-30-upgrade-reads-shape.md) — *繁體中文* |
| 那份設計 | `docs/99-archive/2026-09-30-patrol-upgrade-design.md` — *built* |
| 落地它的 8 個 task | `docs/99-archive/2026-09-30-patrol-upgrade.md` — *built* |
| 首次使用的 init（09-30）定了什麼、在哪裡回頭：第一次接上自動叫、`data` 角色、敏感詞 warn/block 與 `sensitive.review`、gate-2 的拒絕規則、verify 退回五次 | [decisions/2026-09-30-init.md](03-decisions/2026-09-30-init.md) — *繁體中文* |
| 首次使用的 init 的 design：便宜檢查、跳過、原始資料、工作區 CLAUDE.md、可見度與敏感詞、init 步驟、scout、gate-2 | `docs/99-archive/2026-09-30-init-design.md` — *built, 繁體中文* |
| 落地它的 16 個 task | `docs/99-archive/2026-09-30-init.md` — *built* |
| Needs-a-decision 六條怎麼定：拆出 fankeel-mockup、各角色 effort、docs tree 加「給誰看」軸、ADR 為 ≤7 條 binding 子集、station 看／答問題、tune 改完通知與自動刷新、設定精靈改卡片 | `docs/99-archive/2026-09-26-station-redesign-design.md` — *built, 繁體中文* |
| 做它的 13 個 task——從 fankeel-mockup agent、effort、docs 軸與 binding 上限，到 station 答題、toast、模型版本、effort chip、設定精靈卡片，最後在真頁面上逐塊調整 | `docs/99-archive/2026-09-26-station-redesign.md` — *built, 繁體中文* |
| 把上面那份設計拆成三個 task 的計畫 | `docs/99-archive/2026-09-25-todo-line-and-multiplier.md` — *built, 繁體中文* |
| design 核准後怎麼交給 build 站 agent、security lens 的本地模型先篩、ab.sh 的 profile 釘選：各自選了什麼、為什麼 | [reports/patrols/2026-09-26-three-ready.md](90-agent/reports/patrols/2026-09-26-three-ready.md) — *繁體中文* |
| 三項各自的做法：寫到 handoff 路徑、ollama 先篩後由 reviewer 確認、在 worktree 裡 commit profile | `docs/99-archive/2026-09-26-three-ready-design.md` — *built, 繁體中文* |
| 把上面那份設計拆成四個 task 的計畫 | `docs/99-archive/2026-09-26-three-ready.md` — *built, 繁體中文* |
| The next step of that: stage agents for `build` and `verify` too, a release first so the running hooks match the code, a script that measures the controller's context turn by turn, three habit presets on the station's home profile card, and the controller committing for a controlled build | `docs/99-archive/2026-09-21-controlled-stations-design.md` — *built, 繁體中文* |
| The seven tasks that build it: the release, the brain's per-stage agent table, the context-measuring script, the profile descriptions and presets, the route that takes a stage list, the home page cards, and a controlled build's commits through its controller — with the plan reviewer's eight findings fixed | `docs/99-archive/2026-09-21-controlled-stations.md` — *built, 繁體中文* |
| A build stage agent's commits go through its controller once per batch rather than once per task — `scripts/commit.js` reads `---`-separated blocks and prints one `<paths>: <base>..<sha>` line each — and `scripts/survey.js` leaves `archive`-role files out unless `--archive` | `docs/99-archive/2026-09-23-brain-commit-batch-survey-scope-design.md` — *built, English* |
| The two tasks that build it, with the plan reviewer's two findings fixed: the keyed output line the design asked for, and two test files missing from Task 1's `Read:` | `docs/99-archive/2026-09-23-brain-commit-batch-survey-scope.md` — *built, English* |
| Six seams between a stage agent and its controller, four from TODO and two hit by the survey that found them: build finding a plan with no handoff, a brain reporting only when it has something to hand over, `readGate` validating the whole gate shape and refusing an invalid one, verify's adversary given the `subagents/` path, and a class said at `start` as a floor `task.js route` enforces | `docs/99-archive/2026-09-23-stage-agent-seams-design.md` — *built, 繁體中文* |
| The five tasks that build it: `readGate`'s shape check and the gate hook's deny, the brain brief's plan fallback, `subagents:` line and gate-shape line, the brain's and the controller's return rules, `floor` in `task.js`, then the pages and the four TODO entries closed | `docs/99-archive/2026-09-23-stage-agent-seams.md` — *built, 繁體中文* |
| What that settled — a release first so the hooks match the code, one table of the agents each stage agent may send, `scripts/ctx.js` to measure the controller's context, presets and descriptions on the home card, the controller committing for a controlled build and why the user picked that over the stage agent committing — and what was not run: the install, the round trip, the A/B | [decisions/2026-09-21-controlled-stations.md](03-decisions/2026-09-21-controlled-stations.md) — *繁體中文* |
| The next step after that: every stage handed to a stage agent — a read-first list the previous stage's report writes and the brief copies, lap-numbered handoff files, an `artifact:` and a commit relay for design and plan, an implementer route for audit and land — with the measuring script (`scripts/ctx.js --by-stage`) built first and, from 2026-09-22, the rest built without waiting for the measurement: the brain on Sonnet with design and plan on Opus, the permission for handoff writes, and the release before the switch | `docs/99-archive/2026-09-21-all-stages-brain-design.md` — *built, 繁體中文* |
| The one task built from that: `scripts/ctx.js --by-stage`, which cuts the main thread's turns, wake-ups, gates and context by stage, with the guards for route commands, empty stages, usage-less command lines and the wake order each pinned by a test | `docs/99-archive/2026-09-21-all-stages-brain.md` — *built* |
| Tasks 2 to 9 of that design, promoted 2026-09-22: lap-numbered handoff files that a rename cannot confuse, `read first:`, `artifact:` and the design and plan commit relay, the implementer route for audit and land, the brain on Sonnet, the permission for handoff writes, the documents that say so, and the release | `docs/99-archive/2026-09-21-all-stages-brain-held.md` — *built* |
| What that settled — measure first: only `scripts/ctx.js --by-stage` was built, and it was made to read a subagent's own transcript; the other five tasks stay held for now; and what verify caught that build's review did not | [decisions/2026-09-22-ctx-by-stage.md](03-decisions/2026-09-22-ctx-by-stage.md) — *繁體中文* |
| What superseded that, same day — the user opened the run instead of waiting: Tasks 2 to 9 all built, the brain on Sonnet, the two documents archived once landed, and what is still unmeasured | [decisions/2026-09-22-all-stages-brain-promoted.md](03-decisions/2026-09-22-all-stages-brain-promoted.md) — *繁體中文* |
| The first cut of that: `survey` handed to an Opus stage agent behind `stage.agents`, its brief carrying the stage's rules, its report and gate a file under `.fankeel/build/`, the gate filled from that file by `hooks/gate.js` | `docs/99-archive/2026-09-19-survey-brain-design.md` — *built, 繁體中文* |
| The seven tasks that build it: the `updatedInput` probe first, a handoff module, the controller's block and the stage agent's brief, the gate hook, the agent file, the documents, and a measurement against the old mode last | `docs/99-archive/2026-09-19-survey-brain.md` — *built, 繁體中文* |
| What that settled — the handoff carries a path rather than content, the gate stays in the main session through `updatedInput`, `fankeel-brain` is the third agent holding `Write` and why that does not make it a second claimant — and what seven rounds of A/B measured: cost level within a pair, time still 1.4–1.6×, and why a second context is what stops it going lower | [decisions/2026-09-20-survey-brain.md](03-decisions/2026-09-20-survey-brain.md) — *繁體中文* |
| What that settled — the stage agent runs on Sonnet, design and plan on Opus through the controller's dispatch line, the choice supersedes only the model in the 2026-09-20 decision and not its division of labour, and no Sonnet stage agent has been measured yet | [decisions/2026-09-22-brain-on-sonnet.md](03-decisions/2026-09-22-brain-on-sonnet.md) — *繁體中文* |
| 為何 design.mockup 在受控 design 站直接濾掉規則而非補 implementer、build/verify 十來個接縫先記錄不修（決定搬進 Waiting 而非刪除）、lock 測試改用並行負載下的時序證據而非 pid 重用理論 | `docs/99-archive/2026-09-22-todo-cleanup-design.md` — *built, 繁體中文* |
| 13 個 task 落地 TODO.md 的 Ready 11 項與三個決定：含 quota 定錨方法查證（原方法從未真的實作過）、conflict() 四個 predicate 補齊、docs-check／todo-check 全綠，以及全套測試才抓到的一次跨 task 回歸 | `docs/99-archive/2026-09-22-todo-cleanup.md` — *built, 繁體中文* |
| 三個定案摘要、13 個 task 的落地範圍、verify／audit 兩階段抓到的缺口，以及沒做的三件事 | [reports/patrols/2026-09-22-todo-cleanup.md](90-agent/reports/patrols/2026-09-22-todo-cleanup.md) — *繁體中文* |
| 2026-09-23 TODO.md 十條各自的處置：小項照建議做、站首頁改成左側功能列＋七步設定精靈（只交 mockup）、render 腳本加 reviewer 的 lens、TokenBar 記 5h／7d 序列、compiler 掛 Waiting，以及計畫階段加進來的 `design.skill` | `docs/99-archive/2026-09-23-todo-ten-design.md` — *built, 繁體中文* |
| 那份設計的十一個 task | `docs/99-archive/2026-09-23-todo-ten.md` — *built, 繁體中文* |
| 那十條各自怎麼定、落地範圍、build／verify／audit 各抓到什麼（inject 模擬站被 kill、render 相對路徑、六條行號位移、stale 用詞），以及沒做的三件 | [reports/patrols/2026-09-23-todo-ten.md](90-agent/reports/patrols/2026-09-23-todo-ten.md) — *繁體中文* |
| 站首頁照核可的 mockup 改成左側功能列、五個「看」的 view 與七步設定精靈，拿掉 profile 卡與 `<select>`，`POST /profile` 加 `back`，最後逐塊即時調 | `docs/99-archive/2026-09-23-station-home-design.md` — *built, 繁體中文* |
| 那份設計的六個 task | `docs/99-archive/2026-09-23-station-home.md` — *built, 繁體中文* |
| 站首頁改版怎麼定、build 中途加進來的即時互動圖表，以及 verify 在瀏覽器裡量到、單元測試量不到的那個 hover 缺陷 | [decisions/2026-09-23-station-home.md](03-decisions/2026-09-23-station-home.md) — *繁體中文* |
| 渲染審查為何獨立成 `fankeel-render-reviewer`、角色用 `render.json` 與每角色一個瀏覽器 profile、逐塊即時調為何做成注入式，以及 Jev 與本地判斷模型為何不做 | [decisions/2026-09-23-render-review.md](03-decisions/2026-09-23-render-review.md) — *繁體中文* |
| 渲染審查與逐塊即時調：render.js 依 `render.json` 截每個角色 × 頁面、新 agent `fankeel-render-reviewer` 逐 `data-block` 對照核可的 mockup、`tune.js` 注入 overlay 一次只改一塊 | `docs/99-archive/2026-09-23-render-review-design.md` — *built, 繁體中文* |
| 那份設計的五個 task | `docs/99-archive/2026-09-23-render-review.md` — *built, 繁體中文* |
| 主控改成看檔案等站 agent：`scripts/await.js` 在背景等 handoff 檔、commit 檔，或等 transcript 停擺；`commit.js` 提交後把 commit 檔改名為 `.done.md`；brain 的 `waiting` 規則附上實驗 | `docs/99-archive/2026-09-23-controller-await-design.md` — *built, 繁體中文* |
| 那份設計的三個 task | `docs/99-archive/2026-09-23-controller-await.md` — *built, 繁體中文* |
| 為何主控改看檔案、實跑抓到的三個缺口（commit 檔寫錯目錄、兩個 120 秒撞在一起、gate 不能退回），以及還沒量的 | [decisions/2026-09-23-controller-await.md](03-decisions/2026-09-23-controller-await.md) — *繁體中文* |
| TODO 的 Needs a decision 全部 15 條一次定案：每條只做最小的修改；CLAUDE.md 那條擴成所有每次都載入的輸入（`scripts/input-check.js`）；〔method〕、〔security〕排最後 | `docs/99-archive/2026-09-23-needs-a-decision-batch-design.md` — *built, English* |
| 那份設計的十四個 task | `docs/99-archive/2026-09-24-needs-a-decision-batch.md` — *built, 繁體中文* |
| 這一批定了什麼：CLAUDE.md 那條擴成所有每次都載入的輸入、候選改從 fankeel 自己的問題出發，以及跑的時候抓到的六個主控與站 agent 接縫 | [reports/patrols/2026-09-24-needs-a-decision-batch.md](90-agent/reports/patrols/2026-09-24-needs-a-decision-batch.md) — *繁體中文* |
| 對照 addyosmani/agent-skills 與 mattpocock/skills 三軸（skill 怎麼切與寫、版本怎麼管、agent 怎麼派），列出六個 fankeel 沒有的做法，使用者挑選尚未進行 | [decisions/2026-09-24-skill-repos.md](03-decisions/2026-09-24-skill-repos.md) — *繁體中文* |
| 六個 skill 候選收了哪兩個、為何另外四個不收：Rationalizations 只給 `fankeel-build`、user-invoked 不呼叫另一個 user-invoked；Verification 清單、Changesets、`CONTEXT.md`、兩種安裝路徑都已有對應機制 | [decisions/2026-09-29-skill-candidates.md](03-decisions/2026-09-29-skill-candidates.md) — *繁體中文* |
| TODO 全清：Ready 五條 shrink 各收成一個共用函式，Needs a decision 六條照 design 關卡的答案落地——gate 題數上限、只換佔位題、brain 派工擋下、commit 一組交一次，共用詞彙與 method 兩條以決策紀錄關掉 | `docs/99-archive/2026-09-24-todo-sweep-design.md` — *built, 繁體中文* |
| 那份設計的九個 task | `docs/99-archive/2026-09-24-todo-sweep.md` — *built, 繁體中文* |
| TODO 全清（第二輪）：build 改 ready-queue、plan 多 `Dispatch: user`、await 改讀 inflight 的 lap、profile 的 `prompt.<stage|all>`、兩個慢測試檔拆開；ADR 只記 TODO | `docs/99-archive/2026-09-24-todo-clear-design.md` — *built, 繁體中文* |
| 那份設計的九個 task：`plantasks.ready` 與 `ledger.js ready`、`Dispatch: user` 與 `ledger.js hands`、build 與 brain 的規則、`inflight.lap`、`prompt.*`、測試拆檔、文件與量測，加上兩個使用者親手的 task | `docs/99-archive/2026-09-24-todo-clear.md` — *built, 繁體中文* |
| TODO 四條＋tune live：description 帶版本與 effort、gate 問法分情境（`preview` 驗證）、station 答 gate 先探測再做成 profile 設定、station 回放照 mockup 方向重畫、`tune.js` 能在真實頁面上逐塊調 | `docs/99-archive/2026-09-24-todo-four-design.md` — *built, 繁體中文* |
| 那份設計的十一個 task（Task 8 跳過，記成 TODO） | `docs/99-archive/2026-09-24-todo-four.md` — *built, 繁體中文* |
| Why fankeel explains itself with three silent, frame-driven canvas videos — quick start, the stages, the setup wizard — on a standalone page first and the station's `#/tour` later, recorded to MP4 from the same page | `docs/99-archive/2026-09-27-tour-design.md` — *built* |
| The six tasks: the engine, three timelines, the player page and the recorder over DevTools and ffmpeg | `docs/99-archive/2026-09-27-tour.md` — *built* |
| Ready 四條＋兩個 lens：hook 的 git 掃描加 2.5s 上限、掃到的路徑記成弱證據 `seen`、profile `worktree` 開 per-session worktree、`task.js intends` 比對鄰居、reviewer 依 diff 加派 silent-failure／comment lens、audit 的 prompt lens | `docs/99-archive/2026-09-27-registry-lenses-design.md` — *built, 繁體中文* |
| 那份設計的十三個 task，加上 verify 退回的 citation 修正 | `docs/99-archive/2026-09-27-registry-lenses.md` — *built, 繁體中文* |
| nestedBrain 等檔再讀（spawnDepth 讀法）與 implementer 進 worktree：`ready --worktree`、`commit.js` cherry-pick、衝突重派一次、reset-first 到派工時的 HEAD | `docs/99-archive/2026-09-28-spawndepth-worktree-design.md` — *built, 繁體中文* |
| 那份設計的九個 task，加上 build close 的四項追加 | `docs/99-archive/2026-09-28-spawndepth-worktree.md` — *built, 繁體中文* |
| 導覽影片改成十一格文件區塊動畫：拿掉終端機分鏡、純 JS 合成 60 秒配樂（瀏覽器與 Node 共用）、依 station 語言出中英兩版 | `docs/99-archive/2026-09-28-tour-blocks-design.md` — *built, 繁體中文* |
| 那份設計的八個 task：字體與量字、配樂、字串表、開場與收尾各五格、時間軸、播放器、`tour-record.js --lang` | `docs/99-archive/2026-09-28-tour-blocks.md` — *built, 繁體中文* |
| TODO 全表盤點：patrol 常駐 `/fankeel` 最後一格、逐條分成現在做／要你決定／在等別的，並做掉 survey 找到的 〔await〕〔guard〕〔tune〕 | `docs/99-archive/2026-09-28-todo-patrol-design.md` — *built, 繁體中文* |
| 那份設計的七個 task：`todoBlock` 的 slot、三份 skill、TODO 與 guide 措辭、`await.js` 的 group、參考頁、tune 的伺服器與 overlay | `docs/99-archive/2026-09-28-todo-patrol.md` — *built, 繁體中文* |
| 對照外部 repo 從 fankeel 自己的問題出發、對方只作參考；skill-repos 與 ponytail 的十二條候選逐條對照、全部不問，以及共用詞彙那條為什麼關掉 | [decisions/2026-09-24-optimise-own-first.md](03-decisions/2026-09-24-optimise-own-first.md) — *繁體中文* |
| Why the scratch area could not be declared however legal the path looks, how one root cause survived nine rounds of review and then reappeared inside its own fix, and the six findings filed rather than built | [reports/patrols/2026-09-11-todo-three.md](90-agent/reports/patrols/2026-09-11-todo-three.md) — *繁體中文* |
| Why the five 09-11 directions were filed as TODO entries rather than built, the four places the approved draft departed from judgement 8, and the empty answer the first record filed | [reports/patrols/2026-09-11-todo-split.md](90-agent/reports/patrols/2026-09-11-todo-split.md) — *繁體中文* |
| Why the scratch area cannot be a `docs.json` bucket however legal the path looks, who owns each of three twice-described mechanisms, and why `source_of_truth` gets no single-owner rule | `docs/99-archive/2026-09-11-todo-three-design.md` — *built, 繁體中文* |
| The five tasks that close those three, and the mutation each of the two new guard tests needs to be seen red — both pass the day they are written | `docs/99-archive/2026-09-11-todo-three.md` — *built, 繁體中文* |
| The two tasks that anchored `survey`, `plan` and `audit`, and brought the survey skill's step 6 to what `task.js` does | `docs/99-archive/2026-09-05-anchor-remaining.md` — *built* |
| Why the fourteen entries under `## Ready` came down to nine changes, and why the temp-directory leak goes first | `docs/99-archive/2026-09-07-ready-fourteen-design.md` — *built* |
| The nine tasks that close them, with the code for each written out | `docs/99-archive/2026-09-07-ready-fourteen.md` — *built* |
| Design for the four Ready TODO entries — await-3, brief-1, station-1, station-6 | `docs/99-archive/2026-09-29-ready-four-design.md` — *built* |
| The eight-task plan that builds the four Ready TODO entries | `docs/99-archive/2026-09-29-ready-four.md` — *built* |
| What a full run on 0.44.0 found from outside this repository: eleven sessions never stood down, six registries station cannot see, 297,088 test directories, six tool defects | [reports/2026-09-05-field-report-0.44.0.md](90-agent/reports/2026-09-05-field-report-0.44.0.md) — *a dated snapshot from another session* |
| Where the four figures quoted during that build came from, and which three can only be checked on the machine that ran them | [reports/2026-09-05-stage-division-measurements.md](90-agent/reports/2026-09-05-stage-division-measurements.md) — *a dated snapshot* |
| 三版判官同一份架構級 brief（10-18）：自己讀、超過 300 行派讀者、先列清單一次派出，比 token 與請求輪數 | [reports/2026-10-18-judge-checklist.md](90-agent/reports/2026-10-18-judge-checklist.md) — *a dated snapshot, 繁體中文* |
| 判官派讀者前後量一次（10-18）：同一份 brief，改版後判官本身 token 反升 55%，讀者另花 opus；門檻 300 行在 379 行的檔上不划算 | [reports/2026-10-18-judge-readers.md](90-agent/reports/2026-10-18-judge-readers.md) — *a dated snapshot, 繁體中文* |
| 文件與程式碼審查（10-18）改了什麼、沒做什麼：九處過期句子與路徑、程式碼刪減開成 cuts-2、`--since` 拉大反而抓得少、一個 fixer 讓 render.js 無法載入 | [reports/2026-10-18-docs-code-audit.md](90-agent/reports/2026-10-18-docs-code-audit.md) — *a dated snapshot, 繁體中文* |
| Why `LANDED_QUIET` still measures to 3, and what raising `LANDMARK` past its threshold found: 102 pairs, 31 shipped, and 3 that only restated a neighbour | [reports/2026-09-07-audit-constants.md](90-agent/reports/2026-09-07-audit-constants.md) — *a dated snapshot, 繁體中文* |
| Why five of thirteen deferred entries were wrong as filed, and what the survey found instead of what they claimed | `docs/99-archive/2026-09-07-todo-thirteen-design.md` — *built* |
| The eleven tasks that close them, one of which deliberately did not run | `docs/99-archive/2026-09-07-todo-thirteen.md` — *built* |
| What one reader per page plus a shared diff cost against the same reading in-session — the first pair where dispatch is cheaper and faster, and why that cannot be attributed to one variable | [reports/2026-09-07-join-pair.md](90-agent/reports/2026-09-07-join-pair.md) — *a dated snapshot, 繁體中文* |
| Why, on 2026-09-07, whether an output style reaches a subagent went unanswered, and how the control inside each run is what proved the probe had not measured it | [reports/2026-09-07-style-to-subagent.md](90-agent/reports/2026-09-07-style-to-subagent.md) — *a dated snapshot, 繁體中文* |
| What ten reviewers and one mutation caught across one build, and the three things the test suite caught that they did not | [reports/2026-09-07-reviewer-cost.md](90-agent/reports/2026-09-07-reviewer-cost.md) — *a dated snapshot, 繁體中文* |
| What sixteen design axes six installed design skills each set, where they conflict, and the four gaps between them — read in from caveman.zip | [reports/2026-09-09-design-axis-inventory.md](90-agent/reports/2026-09-09-design-axis-inventory.md) — *a dated snapshot, 繁體中文* |
| What the first dispatch pair costs with `haiku` as the parent on both arms: why the residue advantage halves because the inline arm got cheaper, and why the money penalty more than doubles | [reports/2026-09-09-haiku-pair.md](90-agent/reports/2026-09-09-haiku-pair.md) — *a dated snapshot, 繁體中文* |
| Which development-preference answers are actually recoverable today: `project` and `guard` in none of 106 session records, and land's answer only in `git log` | [reports/2026-09-09-profile-evidence.md](90-agent/reports/2026-09-09-profile-evidence.md) — *a dated snapshot, 繁體中文* |
| That the hook payload does carry `tool_response` and, inside a subagent, `agent_type` — as `fankeel:fankeel-reader`, with the plugin prefix — observed once with a probe hook | [reports/2026-09-11-hook-payload-probe.md](90-agent/reports/2026-09-11-hook-payload-probe.md) — *a dated snapshot, 繁體中文* |
| Why neither candidate signal for a landed-but-unflipped `design-intent` plan holds up — named-files-exist and named-files-changed-after-filing both score identical to a landed control — so neither `docs-audit`'s landed check nor `lib/map.js`'s planned-not-built list gains one | [reports/2026-09-12-intent-plan-signal.md](90-agent/reports/2026-09-12-intent-plan-signal.md) — *a dated snapshot, 繁體中文* |
| 五條 `## Waiting` 各跑一次探測的結果：`permissions.deny` 在 `auto` 與 `bypassPermissions` 下都擋得住，`--allowedTools` 不限制 `Agent` 而 `--disallowedTools` 兩種拼法都認，`SKILL.md` 的相對連結兩個模型四次都沒跟，兩支 eval 各連跑五次 | [reports/2026-09-15-waiting-probes.md](90-agent/reports/2026-09-15-waiting-probes.md) — *a dated snapshot, 繁體中文* |
| 使用者 09-18 下午十七項意見的逐條現況：十三項早上處理過、三項是新的，以及為什麼不建議讓 Sonnet 當主控 | [reports/2026-09-18-seventeen-items.md](90-agent/reports/2026-09-18-seventeen-items.md) — *a dated snapshot, 繁體中文* |
| survey 交給 Opus 大腦的實跑與量測：關卡題目逐字相同，但新模式慢 9–10 倍、貴 4.0–5.6 倍，主控的 context 也沒變小——差在大腦派了 reader | [reports/2026-09-20-survey-brain-ab.md](90-agent/reports/2026-09-20-survey-brain-ab.md) — *a dated snapshot, 繁體中文* |
| 94 筆可定價 session 按 request 數分四桶：cache write 從 44.5% 掉到 20.2%、cache read 從 31% 升到 61.4%、主 session 從 72.9% 掉到 59.4%，所以短任務的 A/B 不能外推到長任務 | [reports/2026-09-20-long-task-cost-composition.md](90-agent/reports/2026-09-20-long-task-cost-composition.md) — *a dated snapshot, 繁體中文* |
| 43 筆長任務 session 換 Sonnet 主控的投影：$3,848.10 → $1,695.88–1,716.66，破平衡點 2.5 倍 token，而 survey 的中位數佔比只有 7.96%——所以再調大腦對長任務幾乎無效，沒量過的是另外六站 | [reports/2026-09-21-long-task-projection.md](90-agent/reports/2026-09-21-long-task-projection.md) — *a dated snapshot, 繁體中文* |
| 投影空著的 k 第一次實測：一對 opus／sonnet 主控跑同一個小 task，可比的三站 k 落在 2.29–2.74，夾住破平衡點 2.5052；sonnet 的 verify 自己派了站 agent 沒跑完；真正的總花費（verify 站自己的累計值）是 opus $6.36、sonnet $8.95，k = 1.71 | [reports/2026-09-25-controller-multiplier.md](90-agent/reports/2026-09-25-controller-multiplier.md) — *a dated snapshot, 繁體中文* |
| 同一個視窗裡的兩次額度讀數：5h 不是在數未加權的 token（$7.64–$8.50 一點，而 transcript 基準對 Claude Code 自己的數字一次高 1.48%、一次低 10.69%，且「按錢走」與「按價格加權的 token 走」分不開），7d 的絕對水位差 4.7 倍對不上；順帶量到逐站的花費帳中位數有 13.9% 坐在錯的站 | [reports/2026-09-21-quota-calibration.md](90-agent/reports/2026-09-21-quota-calibration.md) — *a dated snapshot, 繁體中文* |
| 44 筆長任務的錢有 57.4% 坐在主 session 自己身上而不是它派出去的 agent，cacheRead 佔 56.5%；逐站 build 加 verify 是 63.9%，而 `stage.agents` 當時只作用在佔 7.0% 的 survey。一個 7d 額度視窗值 $3,056.00，裝得下 22 個長任務，三個專案各 7.3 個 | [reports/2026-09-21-controller-budget.md](90-agent/reports/2026-09-21-controller-budget.md) — *a dated snapshot, 繁體中文* |
| 一個用 `waiting` 結束 turn 的 subagent 在子 agent 回來 3 秒內被叫醒，中間 52 秒沒有 tool call，父層沒看到 `waiting`：brain 等待時不輪詢的根據 | [reports/2026-09-23-brain-wakeup.md](90-agent/reports/2026-09-23-brain-wakeup.md) — *a dated snapshot, 繁體中文* |
| ponytail 4.9.0 沒收的六個候選（`ponytail-debt`、`ponytail-gain`、`ponytail-help`、三個 hook）逐條列出做什麼、為什麼沒收、fankeel 有沒有等價機制；`AskUserQuestion` 在這個 subagent 不可用，六題還沒問 | [reports/2026-09-24-ponytail-remainder.md](90-agent/reports/2026-09-24-ponytail-remainder.md) — *a dated snapshot, 繁體中文* |
| `context.md` 的 with/without A/B（$2.54 對 $10.28，4.049×）沒量到 `context.md` 的效果：兩個 arm 都沒派出任何 subagent，而 `context.md` 存在的唯一理由就是縮短派給 subagent 的 brief——雙方在 design 站都各自發現任務描述的 bug 已修好，`with` 產出 0 檔案改動 | [reports/2026-09-26-context-md.md](90-agent/reports/2026-09-26-context-md.md) — *a dated snapshot, 繁體中文* |
| `pin.sh` 改成 commit 進 worktree 後重跑 opus 對 sonnet controller 的 A/B：`stage.agents` 這次全程守住 `false`（`opus-diff.txt`／`sonnet-diff.txt` 都沒列出 `.fankeel/profile.json`），design/plan/build 的 `k` 落在 09-25 測到的 2.29–2.74 範圍內，但 verify 這次測到 `k=1.69`；真正的總花費（verify 站自己的累計值）是 opus $6.24、sonnet $8.63，k = 1.69，一樣低於破平衡點 2.5052 | [reports/2026-09-28-ab-profile-pin.md](90-agent/reports/2026-09-28-ab-profile-pin.md) — *a dated snapshot, 繁體中文* |
| 一次性 hook 加真的 `claude -p` 量出來：PostToolUse 的 `additionalContext` 送得進 subagent 自己的模型（確認），但 SubagentStart 注入的內容排在 subagent 自己的任務文字**之後**，不是之前——共用前綴無法靠 SubagentStart 排到快取最前段，`probe-log.jsonl`／`summary.json` 逐字附上 nonce | [reports/2026-09-28-subagent-hook-probe.md](90-agent/reports/2026-09-28-subagent-hook-probe.md) — *a dated snapshot, 繁體中文* |
| 一次性 mod 加三次重跑：hook 鏈的結果含 `prompt.compose` 標記，但主 session 的正控制組三次都答沒有，(a)「子代理吃不吃得到 compose」判無效；下一輪先測 compose 結果是否進送出的請求 | [reports/2026-10-03-mod-probe.md](90-agent/reports/2026-10-03-mod-probe.md) — *a dated snapshot, 繁體中文* |
| 拋棄式 mod 探針加 proxy 存請求本文：mod 啟動時啟用的話，`prompt.compose` 的標記進了送出請求的 `system[2]`、模型引用正確且控制組成立（n=1）；沒有 mod 的對照本文裡沒有標記，上一輪失敗不是引擎忽略 compose，熱重載差異只是未測的假設 | [reports/2026-10-03-mod-probe-2.md](90-agent/reports/2026-10-03-mod-probe-2.md) — *a dated snapshot, 繁體中文* |
| mod 探測第三輪：hooks module 載入後，子代理吃不到 `prompt.compose`（headless、互動式與熱重載都否）、SendMessage 再送達照設計結論、`turn.step` 改的 effort 有送進請求（n=1）；fankeel hook 干擾未測 | [reports/2026-10-03-mod-probe-3.md](90-agent/reports/2026-10-03-mod-probe-3.md) — *a dated snapshot, 繁體中文* |
| mod 探測第四輪：兩臂對照補測 (d)，mod 載入時 fankeel 的 `inject.js` 與 `brief.js` 內文沒有被干擾（n=1） | [reports/2026-10-04-mod-probe-4.md](90-agent/reports/2026-10-04-mod-probe-4.md) — *a dated snapshot, 繁體中文* |
| mod 自動壓縮的 headless 探針：`hooks/compact.ts` 載入並從 `turn.complete` 決定壓縮，但 headless 下 `$.session.compact` 被拒（not available in a headless session），沒有壓縮發生；對照組如預期（n=1） | [reports/2026-10-05-compact-probe.md](90-agent/reports/2026-10-05-compact-probe.md) — *a dated snapshot, 繁體中文* |
| 主機的壓縮視窗探針：設了 `CLAUDE_CODE_AUTO_COMPACT_WINDOW` 之後主機在 turn 進行中自己壓，視窗 100000 在 71k 到 75k、200000 在 165k 到 170k；Desktop 與 450000 沒量（headless，n=2） | [reports/2026-10-12-compact-window-probe.md](90-agent/reports/2026-10-12-compact-window-probe.md) — *繁體中文* |
| 受控站實跑量測：stage.agents 設全部站時，主控與 brain 各站的 context、站 agent 做不到的事、記帳、提交落點與 mutator（五個已收尾 task，n=5）；第二個 agent、profile 中途翻轉與 claims 由使用者親手補 | [reports/2026-10-04-controlled-stages.md](90-agent/reports/2026-10-04-controlled-stages.md) — *a dated snapshot, 繁體中文* |
| 注入計時：UserPromptSubmit hook 一般 prompt、/fankeel prompt 與進行中任務各段的耗時，五秒逾時沒有在本機重現，最慢一段是 station 的 write，中位數約 1.76 秒 | [reports/2026-10-05-inject-timing.md](90-agent/reports/2026-10-05-inject-timing.md) — *a dated snapshot, 繁體中文* |
| 注入冷啟動：/fankeel 在 station 沒在跑、在跑、同步 fs 放慢 2 與 5 毫秒四種情形下，先問 station 再寫頁前後的耗時，以及節流與 SessionStart 起 server 的結論 | [reports/2026-10-05-inject-cold-start.md](90-agent/reports/2026-10-05-inject-cold-start.md) — *a dated snapshot, 繁體中文* |
| guard、冷啟動與 station-data 的耗時（10-15）：hook 逾時與首次繪圖兩條 Watch 的量測 | [reports/2026-10-15-hook-and-station-timing.md](90-agent/reports/2026-10-15-hook-and-station-timing.md) — *繁體中文* |
| `dispatch.inflight` 4／6／8（10-16）：24 個 reader 從 167 秒降到 118 秒、花費不變；整套 suite 同時跑 4 份就偶發紅、8 份卡死，每份 `--test-concurrency=8` 時 8 份全綠 | [reports/2026-10-16-inflight-4-6-8.md](90-agent/reports/2026-10-16-inflight-4-6-8.md) — *a dated snapshot, 繁體中文* |
| 同一題 Express middleware 用 `writer`、`plain`、`sepia` 三種風格寫成中英文六版，並用 `lib/plain.js` 量每版的句數、最長句與句長標準差：`prose.style` 選風格時的對照 | [reports/2026-10-05-prose-styles.md](90-agent/reports/2026-10-05-prose-styles.md) — *a dated snapshot, 繁體中文* |
| 外部實測（另一個 repo，228 次 `claude -p`）：haiku 5.5 在寫腳本、審查、多來源驗證、agentic 修復上 n/n 全過，effort high 比 medium 多花 15% 修掉四分之三的失誤，接不住約 45k 的 inline 計數；證據不在本 repo，數字無法重算 | [reports/2026-10-08-external-model-bench.md](90-agent/reports/2026-10-08-external-model-bench.md) — *a dated snapshot, 繁體中文* |
| Haiku 5.5 按角色量的結果：reader、mutator、mover、照抄計畫的 implementer 各 5 次 haiku 對 5 次 sonnet，只算那個子 agent 自己的花費，以及 fix-bug 那批整次 run 的表 | [reports/2026-10-08-haiku-bench.md](90-agent/reports/2026-10-08-haiku-bench.md) — *a dated snapshot, 繁體中文* |
| 外部評審原文與使用者指示（10-09）：六條建議各自怎麼變成腳本或測試 | [reports/2026-10-09-workflow-review.md](90-agent/reports/2026-10-09-workflow-review.md) — *a dated snapshot, 繁體中文* |
| verify 十一次退回的記錄，從 build skill 的 reviewer 模板搬出 | [reports/2026-10-01-verify-eleven-returns.md](90-agent/reports/2026-10-01-verify-eleven-returns.md) — *a dated snapshot, 繁體中文* |
| Haiku 角色題庫與長任務飄移：四個角色各 36 次 haiku 對 36 次 sonnet 分三層，以及 haiku／sonnet × PostToolUse 重注入的 2×2 各 10 次；haiku 撐得住長任務、重注入對 haiku 值得，sonnet 多數 run 用腳本做完、不足 30 步而無效 | [reports/2026-10-09-haiku-bank-drift.md](90-agent/reports/2026-10-09-haiku-bank-drift.md) — *a dated snapshot, 繁體中文* |
| 0.80.0 到 0.108.1 專案檔案格式的盤點：沒有一項舊格式會壞，upgrade.js 不加步驟 | [reports/2026-10-15-upgrade-080-inventory.md](90-agent/reports/2026-10-15-upgrade-080-inventory.md) — *繁體中文* |
| 給人看的文字可選風格（10-05）的 design：profile key `prose.style`（`writer`、`plain`、`sepia`、`custom`，預設 `writer`），把所選風格的規則注入站 agent 與 writer 的 brief，build 站不注入 | `docs/99-archive/2026-10-05-prose-style-design.md` — *built, 繁體中文* |
| 那份設計的四個 task | `docs/99-archive/2026-10-05-prose-style.md` — *built, 繁體中文* |
| mod 自動壓縮的四個 task：`hooks/compact.ts` 在主 session 超過 450k 且有 fankeel 任務進行中時壓縮 | `docs/99-archive/2026-10-05-compact-mod.md` — *built, 繁體中文* |
| TODO 全表盤點（10-10）的 design：逐站開 headless `claude -p` 的 driver、三個上限與 `status` 欄位、重複 helper 合併 | `docs/99-archive/2026-10-10-todo-patrol-drive-design.md` — *built, 繁體中文* |
| 那份設計的五個 task | `docs/99-archive/2026-10-10-todo-patrol-drive.md` — *built, 繁體中文* |
| TODO 全表盤點（10-10）定了什麼、沒做什麼：逐站 driver 做出來但沒實跑、三處 helper 合併、knip 重蓋日期、allow 規則實測沒重現 no verdict | [reports/patrols/2026-10-10-todo-patrol-drive.md](90-agent/reports/patrols/2026-10-10-todo-patrol-drive.md) — *繁體中文* |
| TODO 全表盤點（10-10 第二輪）的 design：lint 遇到目錄回 finding、`suite.js --tree` | `docs/99-archive/2026-10-10-todo-patrol-lint-suite-design.md` — *built, 繁體中文* |
| 那份設計的兩個 task | `docs/99-archive/2026-10-10-todo-patrol-lint-suite.md` — *built, 繁體中文* |
| TODO 全表盤點（10-10 第二輪）定了什麼、沒做什麼：lint 目錄與 `suite.js --tree` 做掉，站頁對話全文拆出去先畫 mockup，brief-3 留給使用者 | [reports/patrols/2026-10-10-todo-patrol-lint-suite.md](90-agent/reports/patrols/2026-10-10-todo-patrol-lint-suite.md) — *繁體中文* |
| TODO 全表盤點（10-10 第三輪）的 plan：11 條 Blocked 條目的日期重蓋成 10-10，一個 task | `docs/99-archive/2026-10-10-todo-patrol-restamp.md` — *built* |
| TODO 全表盤點（10-10 第三輪）定了什麼、沒做什麼：27 條都核過、沒有可直接動手的，只重蓋 11 條 Blocked 的日期，brief-3 與站頁對話全文留著 ready | [reports/patrols/2026-10-10-todo-patrol-restamp.md](90-agent/reports/patrols/2026-10-10-todo-patrol-restamp.md) — *繁體中文* |
| TODO 全表盤點（10-16）的 design：預載模組給測試的同步子行程預設逾時，`package.json` 兩個 test script 帶 `--require` | `docs/99-archive/2026-10-16-test-subprocess-timeout-design.md` — *built, 繁體中文* |
| 那份設計的一個 task | `docs/99-archive/2026-10-16-test-subprocess-timeout.md` — *built, 繁體中文* |
| TODO 全表盤點（10-16，子行程逾時）定了什麼、沒做什麼：測試的同步子行程有了預設逾時，其餘八條 Ready 留給使用者，serve 測試的偶發失敗登記成 Watch | [reports/patrols/2026-10-16-todo-patrol-subprocess-timeout.md](90-agent/reports/patrols/2026-10-16-todo-patrol-subprocess-timeout.md) — *繁體中文* |
| TODO 全表盤點（10-18 第二輪）定了什麼、沒做什麼：band tasks 條超過十個改畫定寬長條並結案，其餘 22 條條件都沒到、照舊 | [reports/patrols/2026-10-18-todo-patrol-band-tasks-bar.md](90-agent/reports/patrols/2026-10-18-todo-patrol-band-tasks-bar.md) — *繁體中文* |
| TODO 全表盤點（10-18）定了什麼、沒做什麼：兩條 Ready 拆成 20 個 task 做完並結案、兩條 Blocked 改成 Watch，程式碼刪減與文件整併 | [reports/patrols/2026-10-18-todo-patrol-cuts-merges.md](90-agent/reports/patrols/2026-10-18-todo-patrol-cuts-merges.md) — *繁體中文* |
| TODO 全表盤點（10-18 第三輪）定了什麼、沒做什麼：合併 deny 回應與斜線 helper 拆成 11 個 task 做完並結案，程式碼淨減 49 行未達估的 80 行 | [reports/patrols/2026-10-18-todo-patrol-deny-posix.md](90-agent/reports/patrols/2026-10-18-todo-patrol-deny-posix.md) — *繁體中文* |
| TODO 全表盤點（10-19）定了什麼、沒做什麼：九條拆成 23 個任務做完並結案，驗證找出的七項殘留回建置修掉；新面板沒在瀏覽器裡截圖檢查 | [reports/patrols/2026-10-19-todo-patrol.md](90-agent/reports/patrols/2026-10-19-todo-patrol.md) — *繁體中文* |
| TODO 全表盤點（10-19 第二輪）的 plan：五條 do now 加受控站 ask 例外、skill 量測與無人值守不做，八個 task | `docs/99-archive/2026-10-19-todo-patrol-eight.md` — *built, 繁體中文* |
| TODO 全表盤點（10-19 第二輪）定了什麼、沒做什麼：八個任務做完、七條結案，await group 編號回建置修掉；多候選設計與等鎖回報留著 | [reports/patrols/2026-10-19-todo-patrol-eight.md](90-agent/reports/patrols/2026-10-19-todo-patrol-eight.md) — *繁體中文* |
| 舊引用、--since 接時間、盤點不誤標已落地條目的 plan：三個任務一組 | `docs/99-archive/2026-10-20-stale-refs-since-patrol.md` — *built, 繁體中文* |
| 舊引用、--since 接時間、盤點不誤標已落地條目：做了什麼、沒做什麼 | [reports/2026-10-20-stale-refs-since-patrol.md](90-agent/reports/2026-10-20-stale-refs-since-patrol.md) — *繁體中文* |
| 盤點三件（10-21）的 plan：await 不略過問題、gate 選項數、land 白話選項 | `docs/99-archive/2026-10-21-patrol-three.md` — *built, 繁體中文* |
| 主執行緒 Stop hook（10-22）的設計：stage 沒走完、背景沒東西會叫醒時擋一次 | `docs/99-archive/2026-10-22-stop-hook-design.md` — *built, English* |
| 做它的 2 個 task——lib/stop.js 的判斷、hooks/stop.js 註冊與 hook 計數 | `docs/99-archive/2026-10-22-stop-hook.md` — *built, English* |
| Tailscale 遠端 gate（10-22）的 4 個 task——station: 行尾巴、serve.json 帶 remote、開關 modal、--confirm | `docs/99-archive/2026-10-22-tailscale-remote-gate.md` — *built, 繁體中文* |
| 介面語言 ui.lang（10-22）的設計：model.lang 改名、ui.lang 存機器 profile、Pane 與 band 每次重畫讀 | `docs/99-archive/2026-10-22-ui-lang-design.md` — *built, English* |
| 做它的 9 個 task——profile 兩個鍵、station 寫入、pane-lang 詞表、band／Pane／Desktop 詞、row one 寬度、每 tick 讀 | `docs/99-archive/2026-10-22-ui-lang.md` — *built, 繁體中文* |
| 手機頁接上 session（10-22）的設計：Stop hook 等手機、五種狀態、方向 A、麥克風、工具步驟 | `docs/99-archive/2026-10-22-mobile-session-design.md` — *built, English* |
| 做它的 11 個 task——phone.js 頻道、Stop hook、inject、budget 步驟、/fankeel-phone、路由、手機頁、Tailscale Windows | `docs/99-archive/2026-10-22-mobile-session.md` — *built, English* |
| 全表盤點（10-22）的 plan：land 先寫報告、mockup 逾時、整套單檔重跑、Pane 計數鈕、遠端收尾、serve 訊號測試、Workflow 門檻改回三個 | `docs/99-archive/2026-10-22-patrol.md` — *built, 繁體中文* |
| TODO 全表盤點（10-23）：做了什麼、沒做什麼 | [reports/2026-10-24-todo-patrol.md](90-agent/reports/2026-10-24-todo-patrol.md) — *繁體中文* |
| TODO 全表盤點（10-24）：做了什麼、沒做什麼 | [reports/2026-10-24-todo-patrol-2.md](90-agent/reports/2026-10-24-todo-patrol-2.md) — *繁體中文* |
| TODO 全表盤點第三輪（10-24）：做了什麼、沒做什麼 | [reports/2026-10-24-todo-patrol-3.md](90-agent/reports/2026-10-24-todo-patrol-3.md) — *繁體中文* |
| TODO 全表盤點第四輪（10-24）：做了什麼、沒做什麼 | [reports/2026-10-24-todo-patrol-4.md](90-agent/reports/2026-10-24-todo-patrol-4.md) — *繁體中文* |
| 第四輪的計畫：FK_FOCUS 焦點頁模組、刪 station.css 死樣式、VPN 比較 | `docs/99-archive/2026-10-24-todo-patrol-4.md` — *built* |
| TODO 全表盤點（10-25）：做了什麼、沒做什麼 | [reports/2026-10-25-todo-patrol.md](90-agent/reports/2026-10-25-todo-patrol.md) — *繁體中文* |
| 10-25 盤點的計畫：CSS 死碼掃描器、station 過期交棒、uninstall、Q7 措辭 | `docs/99-archive/2026-10-25-todo-patrol.md` — *built* |
| TODO 全表盤點第二輪（10-25）：做了什麼、沒做什麼 | [reports/2026-10-25-todo-patrol-2.md](90-agent/reports/2026-10-25-todo-patrol-2.md) — *繁體中文* |
| TODO 全表盤點（10-26）：做了什麼、沒做什麼 | [reports/2026-10-26-todo-patrol.md](90-agent/reports/2026-10-26-todo-patrol.md) — *繁體中文* |
| 10-26 盤點的計畫：拔掉 ntfy、白板 vendored、掃描器、409、設定頁切換、未登記 session | `docs/99-archive/2026-10-26-todo-patrol.md` — *built* |
| TODO 全表盤點（10-27）：做了什麼、沒做什麼 | [reports/2026-10-27-todo-patrol.md](90-agent/reports/2026-10-27-todo-patrol.md) — *繁體中文* |
| 10-27 盤點的計畫：額度記錄、峰值與 1h write 量測、eyebrow、板子編輯說明 | `docs/99-archive/2026-10-27-todo-patrol.md` — *built* |
| TODO 全表盤點第二輪（10-27）：做了什麼、沒做什麼 | [reports/2026-10-27-todo-patrol-2.md](90-agent/reports/2026-10-27-todo-patrol-2.md) — *繁體中文* |
| 10-27 第二輪的計畫：額度改讀記錄、手機附圖、計畫 markdown、days 頁拆模組 | `docs/99-archive/2026-10-27-todo-patrol-2.md` — *built* |
| TODO 全表盤點第三輪（10-27）：做了什麼、沒做什麼 | [reports/2026-10-27-todo-patrol-3.md](90-agent/reports/2026-10-27-todo-patrol-3.md) — *繁體中文* |
| 10-27 第三輪的計畫：await 卡住偵測、gate 板子 icon 工具列、station 拆模組行數 | `docs/99-archive/2026-10-27-todo-patrol-3.md` — *built* |
| TODO 全表盤點第四輪（10-27）：做了什麼、沒做什麼 | [reports/2026-10-27-todo-patrol-4.md](90-agent/reports/2026-10-27-todo-patrol-4.md) — *繁體中文* |
| 10-27 第四輪的計畫：手機版 /m 外殼與照片、tune 浮層工具列、FK_LIST 模組 | `docs/99-archive/2026-10-27-todo-patrol-4.md` — *built* |
| TODO 全表盤點第五輪（10-28）：做了什麼、沒做什麼 | [reports/2026-10-28-todo-patrol-5.md](90-agent/reports/2026-10-28-todo-patrol-5.md) — *繁體中文* |
| 10-28 第五輪的計畫：overlay 備註上限、判決白話摘要與 HTML 頁 | `docs/99-archive/2026-10-28-todo-patrol-5.md` — *built* |
| TODO 全表盤點第二輪（10-29）：做了什麼、沒做什麼 | [reports/2026-10-29-todo-patrol-2.md](90-agent/reports/2026-10-29-todo-patrol-2.md) — *繁體中文* |
| 10-29 第二輪的計畫：gate 頁按鈕、設定頁窄螢幕、gate 標題格式由程式擋、float.js 與 list-page.js | `docs/99-archive/2026-10-29-todo-patrol-2.md` — *built* |
| 額度在真實 limits 記錄上（10-29）：7d 讀數差距的成因、quota.js 成功路徑 | [reports/2026-10-29-quota-real-data.md](90-agent/reports/2026-10-29-quota-real-data.md) — *繁體中文* |
| TODO 全表盤點（10-30）：做了什麼、沒做什麼 | [reports/2026-10-30-todo-patrol.md](90-agent/reports/2026-10-30-todo-patrol.md) — *繁體中文* |
| 10-30 的計畫：gate 首字大寫、手機 gate 畫圖標記、對話縮圖、focus 殼補模組、design 手機寬度 | `docs/99-archive/2026-10-30-todo-patrol.md` — *built* |
| 10-30 第二輪的計畫：search.js 與 float.js 搬完、pane 的 TODO 列與 station 列重排 | `docs/99-archive/2026-10-30-todo-patrol-2.md` — *built* |
| TODO 全表盤點第三輪（10-30）：做了什麼、沒做什麼 | [reports/2026-10-30-todo-patrol-3.md](90-agent/reports/2026-10-30-todo-patrol-3.md) — *繁體中文* |
| 10-30 第三輪的計畫：#/live 畫回 subagent 列、刪 nav.js 舊 live 死碼、外殼行數上限、knip 6.44.0 重測 | `docs/99-archive/2026-10-30-todo-patrol-3.md` — *built* |
| 七段流程頁與整體架構圖重畫（11-01）：做了什麼、沒做什麼 | [reports/2026-11-01-project-diagrams.md](90-agent/reports/2026-11-01-project-diagrams.md) — *繁體中文* |
| 11-01 圖重畫的計畫：seven-stages.html 步驟卡、layout.md 架構 mermaid | `docs/99-archive/2026-11-01-project-diagrams.md` — *built* |
| 11-02 TODO 全表盤點的計畫：commit.js 清 scratch、sweep 刪孤兒目錄、hand-off 記 HEAD 轉正、test-audit 跳過 bench/ | `docs/99-archive/2026-11-02-todo-patrol.md` — *built, 繁體中文* |
| 11-02 第二次 TODO 全表盤點的計畫：Pane 與 station 的 shell 標示、逾時轉背景不算 lost、dispatch gate 經 mod 交給人、blast-radius lens | `docs/99-archive/2026-11-02-todo-patrol-2.md` — *built, 繁體中文* |
| 11-06 TODO 全表盤點的計畫：索引與九組（guard、渲染審查、brief、eval、監控站、TODO 工具、腳本、gate、雜項） | `docs/99-archive/2026-11-06-patrol-index.md` — *built, 繁體中文* |
| 11-07 第二次 TODO 全表盤點的計畫：索引與九組（guard、await、brain、手機 UI 守則、eval、整套、station、離站、TODO 整理） | `docs/99-archive/2026-11-07-patrol-2-index.md` — *built, 繁體中文* |
| TODO 全表盤點（11-08）：九組 34 個任務，桌面骨架屏、手機頁、gate 版面、board 回圈與四方向、CLI 花費落地 | [reports/patrols/2026-11-08-todo-patrol.md](90-agent/reports/patrols/2026-11-08-todo-patrol.md) — *繁體中文* |
| 11-08 TODO 全表盤點的計畫：索引與九組（桌面骨架屏、手機頁、gate 版面、board、CLI 花費、拆測試檔、station 測試、skill 瘦身設計、實測） | `docs/99-archive/2026-11-08-patrol-index.md` — *built, 繁體中文* |
| TODO 全表盤點（11-09）：Ready 五條做完，verify 退回一次，三條後續 | [reports/2026-11-09-todo-patrol.md](90-agent/reports/2026-11-09-todo-patrol.md) — *繁體中文* |
| TODO 全表盤點（11-09 第二輪）：判決頁上 station、commit trailer、變異者 worktree、搬移手冊，手機 gate 沒量到 | [reports/2026-11-09-todo-patrol-2.md](90-agent/reports/2026-11-09-todo-patrol-2.md) — *繁體中文* |
| 那份盤點的十個 task | `docs/99-archive/2026-11-09-todo-patrol-2.md` — *built, 繁體中文* |
| TODO 全表盤點（11-10 第三輪）：station 文案版面與 a11y、TODO 上限拿掉、migrate 打包，測試抽樣殺率 20% | [reports/2026-11-10-todo-patrol-3.md](90-agent/reports/2026-11-10-todo-patrol-3.md) — *繁體中文* |
| 那份盤點的索引與兩組 plan | `docs/99-archive/2026-11-10-todo-patrol-3-index.md`、`docs/99-archive/2026-11-10-todo-patrol-3-a-station.md`、`docs/99-archive/2026-11-10-todo-patrol-3-b-rules.md` — *built, 繁體中文* |
| TODO 全表盤點（11-11 第四輪）：預答整條路線與退回一次、session 記錄受 guard 保護、週報標題 305px | [reports/2026-11-11-todo-patrol-4.md](90-agent/reports/2026-11-11-todo-patrol-4.md) — *繁體中文* |
| 那份盤點的 plan | `docs/99-archive/2026-11-11-todo-patrol-4.md` — *built, 繁體中文* |
| TODO 全表盤點（11-11 第五輪）：sessions --waits 等待報表、build 平行度實測、英文封存頁實拍、onboard 全過 | [reports/2026-11-11-todo-patrol-5.md](90-agent/reports/2026-11-11-todo-patrol-5.md) — *繁體中文* |
| 那份盤點的 plan | `docs/99-archive/2026-11-11-todo-patrol-5.md` — *built, 繁體中文* |
| TODO 全表盤點（11-13）：七組 19 個任務，離開後答不了的問題改拒絕、開場分組列出 TODO、retro 列 cache 重寫、station 顯示 Pane；畫面判定未取得 | [reports/patrols/2026-11-13-todo-patrol.md](90-agent/reports/patrols/2026-11-13-todo-patrol.md) — *繁體中文* |
| 那份盤點的 plan：索引與七組（開場、station、retro、渲染格、離開、小補丁、ERD） | `docs/99-archive/2026-11-13-patrol-index.md` — *built, 繁體中文* |
| TODO 全表盤點（11-13 第二輪）：bench 停止訊息補測試、worktree land 順序補兩句、render.js 的 key 步驟與鑽入格 | [reports/2026-11-13-todo-patrol-three.md](90-agent/reports/2026-11-13-todo-patrol-three.md) — *繁體中文* |
| 那份盤點的 plan | `docs/99-archive/2026-11-13-todo-patrol-three.md` — *built, 繁體中文* |
| TODO 全表盤點（11-14）：九組 23 個任務，專案清單、來源索引、判決修正記號、主控花費、計畫版本章、設計走查、引用核對；station 四格拍成兩格 | [reports/patrols/2026-11-14-todo-sweep.md](90-agent/reports/patrols/2026-11-14-todo-sweep.md) — *繁體中文* |
| 那份盤點的 plan：索引與九組（上限、專案清單、來源索引、判決、花費、計畫 lint、走查、引用核對、小修） | `docs/99-archive/2026-11-14-todo-sweep-index.md` — *built, 繁體中文* |
| TODO 全表盤點（11-18）：Pane 改成六個分頁，外加十二組共 25 條小修；Desktop 實機沒點過 | [reports/patrols/2026-11-18-todo-sweep.md](90-agent/reports/patrols/2026-11-18-todo-sweep.md) — *繁體中文* |
| 那份盤點的 plan：索引與十二組（await、hooks、profile、render、ask、suite、樣板倉庫、行程內、負載、station 頁、Pane 資料、Pane 畫面） | `docs/99-archive/2026-11-18-todo-sweep-index.md` — *built, 繁體中文* |
| TODO 全表盤點（11-18 第二輪）：Pane 的 TODO 與花費畫成圓環、foot 加標籤、帳號名寫星期，外加十組 26 個任務；白話版待你挑 | [reports/patrols/2026-11-18-todo-patrol.md](90-agent/reports/patrols/2026-11-18-todo-patrol.md) — *繁體中文* |
| 那份盤點的 plan：索引與十組（task、inject、guard、stages、suite、ledger、docs、白話版、Pane、花費） | `docs/99-archive/2026-11-18-todo-patrol-index.md` — *built, 繁體中文* |
| TODO 全表盤點（11-19）：等子喚醒改由主控派出並等齊，外加八組 23 個任務做完 19 個；手機重判、兩個刪除與寫法設定留給你 | [reports/patrols/2026-11-19-todo-patrol.md](90-agent/reports/patrols/2026-11-19-todo-patrol.md) — *繁體中文* |
| 那份盤點的 plan：索引與八組（等子喚醒、共用 helper、三個頁面、死程式碼、UI 小修、專案頁、手機重判、文件） | `docs/99-archive/2026-11-19-todo-patrol-index.md` — *built, 繁體中文* |
| TODO 全表盤點（11-19 第二輪）：Pane 拿掉 main 列、遠端 chip 跳原因，station 點擊區與標題 Fankeel，design 手機版面只問一次；畫面重拍留給你 | [reports/patrols/2026-11-19-todo-patrol-2.md](90-agent/reports/patrols/2026-11-19-todo-patrol-2.md) — *繁體中文* |
| 那份盤點的 plan：索引與七組（Pane、station CSS、station 邏輯、TODO、等待改期、標題、design） | `docs/99-archive/2026-11-19-todo-patrol-2-index.md` — *built, 繁體中文* |
| gate 首次通過率（11-14）：頭 30 個 stage gate 一次過 22 個，8 筆退件逐筆分類，扣掉兩筆非格式退件剛好 24/30 | [reports/2026-11-14-gate-first-try-check.md](90-agent/reports/2026-11-14-gate-first-try-check.md) — *繁體中文* |
| TODO 全表盤點（11-14 第二輪）：land 紀錄與續跑、land 鎖、audit 被拒紀錄、監控站專案鍵、跨專案 why、重開後重問 gate、等你計入開著的 gate | [reports/2026-11-14-todo-patrol-land-log.md](90-agent/reports/2026-11-14-todo-patrol-land-log.md) — *繁體中文* |
| TODO 全表盤點（11-15）：Pane 圓盤畫回來、四種狀態、開啟中、suite 標出機器卡住、retro 與 slimmer 被拒不重提、Trovara 分支讀完 | [reports/2026-11-15-todo-sweep.md](90-agent/reports/2026-11-15-todo-sweep.md) — *繁體中文* |
| 那份盤點的四組 plan 與索引 | `docs/99-archive/2026-11-15-todo-sweep-index.md` — *built, 繁體中文* |
| TODO 全表盤點（11-24 第五輪）：使用者規模與 plan lint、交棒與 Adopt、land 清 claude/*、a11y 探針、手機 gate 面板與 JUSSAY、判官截圖、Pane 本輪 TODO、survey gate 網址 | [reports/2026-11-25-todo-patrol-5.md](90-agent/reports/2026-11-25-todo-patrol-5.md) — *繁體中文* |
| TODO 全表盤點（11-25）：判決頁收合、ask 一次多題、外部模型開關與傳輸、land 收子孫程序、guard 擋全碟 find、audit 記 findings、render --clip、mockup-match | [reports/2026-11-26-todo-patrol.md](90-agent/reports/2026-11-26-todo-patrol.md) — *繁體中文* |
| TODO 全表盤點（11-26）：整棵樹搜尋要 timeout、任務卡格式表、down 寫卡與收程序、鎖屏 Web Push、濃縮留糾正、bench 外部 runner、tune 部分回滾、ask 對照頁 | [reports/2026-11-26-todo-patrol-2.md](90-agent/reports/2026-11-26-todo-patrol-2.md) — *繁體中文* |
| TODO 全表盤點第三輪（11-26）：why.js 詞組與 --files、判決 related:/missed:、ask 先查舊判決、guard 當掉擋下、a11y 名稱與 200% 字級、對比截圖、閘門頁 44px、Pane picks 只在一個分頁 | [reports/2026-11-26-todo-patrol-3.md](90-agent/reports/2026-11-26-todo-patrol-3.md) — *繁體中文* |
| 那份盤點的 plan：索引與十組（why、ask、guard、render、station、pane、雜項、strict、suite、TODO 搬移） | `docs/99-archive/2026-11-26-todo-patrol-3-index.md` — *built, 繁體中文* |
| 快取重寫重量（11-26）：b0efa8a07 之後等子 agent、等背景指令的整份重寫都是 0，cache-2、cache-3 關閉 | [reports/2026-11-26-cache-rewrites.md](90-agent/reports/2026-11-26-cache-rewrites.md) — *a dated snapshot, 繁體中文* |
| 別專案 Trovara 一週（11-19 到 11-26）：hook 拒絕 84 次最多，20 筆 hook 錯誤全是 fankeel 自己的 Stop 提醒 | [reports/2026-11-26-trovara-trial.md](90-agent/reports/2026-11-26-trovara-trial.md) — *a dated snapshot, 繁體中文* |
| 發版 0.256.0 檢查（11-26）：實際送到已安裝外掛的是 0.256.3，pane.ts 帶 GATED | [reports/2026-11-26-release-check.md](90-agent/reports/2026-11-26-release-check.md) — *a dated snapshot, 繁體中文* |
| TODO 盤點 11-26 補拍：pane-33、station-117、station-ui-10 各拍一輪，reviewer 回 fix 只因沒有基準截圖 | [reports/2026-11-26-patrol-shots.md](90-agent/reports/2026-11-26-patrol-shots.md) — *a dated snapshot, 繁體中文* |
| 那份盤點的 plan：索引、設計檔與五組（land、audit、station、why、land 文件） | `docs/99-archive/2026-11-14-todo-sweep-2-index.md` — *built, 繁體中文* |
| TODO 全表盤點（11-10 第四輪）：自訂預答規則、三站 gate 顯示 AI 決策、hook 計時、suite 減半、TODO 要求完成條件、URL 獨立一行，突變抽樣合計 30% | [reports/2026-11-10-todo-patrol-4.md](90-agent/reports/2026-11-10-todo-patrol-4.md) — *繁體中文* |
| 那份盤點的索引與七組 plan | `docs/99-archive/2026-11-10-patrol-index.md`、`docs/99-archive/2026-11-10-patrol-a-guard.md`、`docs/99-archive/2026-11-10-patrol-b-station.md`、`docs/99-archive/2026-11-10-patrol-c-timing.md`、`docs/99-archive/2026-11-10-patrol-d-suite.md`、`docs/99-archive/2026-11-10-patrol-e-title.md`、`docs/99-archive/2026-11-10-patrol-g-todo.md`、`docs/99-archive/2026-11-10-patrol-h-mutation.md` — *built, 繁體中文* |
| TODO 全表盤點（11-10 第五輪）：launch 放行名單縮小、預答擋 Edit/Write 改 profile、render 收 --session、intends 收多份計畫，兩個 station 畫面任務證據不全 | [reports/2026-11-10-todo-patrol-5.md](90-agent/reports/2026-11-10-todo-patrol-5.md) — *繁體中文* |
| 那份盤點的索引與五組 plan | `docs/99-archive/2026-11-10-patrol-5-index.md`、`docs/99-archive/2026-11-10-patrol-5-a-guard.md`、`docs/99-archive/2026-11-10-patrol-5-b-render.md`、`docs/99-archive/2026-11-10-patrol-5-c-station.md`、`docs/99-archive/2026-11-10-patrol-5-d-scripts.md`、`docs/99-archive/2026-11-10-patrol-5-e-docs.md` — *built, 繁體中文* |
| 主 skill 瘦身的詳細設計（11-08）：18 條規則逐條判搬或留，可搬的敘事與量測約 7.8 KB | `docs/99-archive/2026-11-08-skill-slim-detail-design.md` — *built, 繁體中文* |
| Skill 瘦身前的 eval 基準（11-04）：14 個案例各跑一次的通過與花費 | [reports/2026-11-04-skill-slim-eval-before.md](90-agent/reports/2026-11-04-skill-slim-eval-before.md) — *繁體中文* |
| Skill 瘦身後的 eval 基準（11-04）：14 個案例各跑一次，與 before 逐案比對 | [reports/2026-11-04-skill-slim-eval-after.md](90-agent/reports/2026-11-04-skill-slim-eval-after.md) — *繁體中文* |
| eval 回歸閘門的基準（11-07）：可無頭執行的案例各跑三次，compare 的比較對象 | [reports/2026-11-07-eval-baseline.md](90-agent/reports/2026-11-07-eval-baseline.md) — *繁體中文* |
| 2.1.319 hook payload 的 usage 形狀（11-08）：Stop／SessionEnd 帶哪些鍵，`context_window.current_usage` 是快照還是累計 | [reports/2026-11-08-hook-usage-payload.md](90-agent/reports/2026-11-08-hook-usage-payload.md) — *繁體中文* |
| 第三輪的 gate／talk 計畫：摺疊、自由輸入、跳回 talk、工具與子 agent 列、頁尾版本 | `docs/99-archive/2026-10-24-station-gate-talk.md` — *built, English* |
| 第三輪的文件頁與設定頁計畫：FK_DOCS、FK_SETTINGS、FK_SETDETAIL，刪舊精靈 | `docs/99-archive/2026-10-24-station-docs-settings.md` — *built* |
| 盤點三件（10-21）：做了什麼、沒做什麼 | [reports/2026-10-21-patrol-three.md](90-agent/reports/2026-10-21-patrol-three.md) — *繁體中文* |
| station 改版（10-21）的設計：進行中當首頁、全部 sessions、專案總覽與分析、session 頁三分頁、關卡頁框架、資料修正、遠端關掉撤 serve | `docs/99-archive/2026-10-21-station-redesign-design.md` — *built, English* |
| 做它的 16 個 task——資料修正、tip、五個頁面模組、派工與對話分頁、關卡頁框架、接線與路由 | `docs/99-archive/2026-10-21-station-redesign.md` — *built, English* |
| TODO 全表盤點（10-20）定了什麼、沒做什麼：沒有要寫的程式，「工具參數中文寫成轉義」記下第二次掃描、改成 10-27 重量 | [reports/patrols/2026-10-20-todo-patrol-ten.md](90-agent/reports/patrols/2026-10-20-todo-patrol-ten.md) — *繁體中文* |
| TODO 全表盤點（10-19 第三輪）的 plan：十六條拆成 34 個 task，要離開不停工、回報與轉送上限、站 agent 等子 agent、中文直接寫字、監控站花費頁 | `docs/99-archive/2026-10-20-todo-patrol-nine.md` — *built, 繁體中文* |
| TODO 全表盤點（10-19 第三輪）定了什麼、沒做什麼：34 個任務做完、14 條結案，兩條 10-27 重量、轉義再量一週 | [reports/patrols/2026-10-20-todo-patrol-nine.md](90-agent/reports/patrols/2026-10-20-todo-patrol-nine.md) — *繁體中文* |
| 注入先開 server、gate 漏抓代號要出聲、brain 模型對照的三條 TODO：注入先量冷啟動與慢磁碟再讓 `/fankeel` 先問 station 再寫頁，`todoIds` 讀失敗浮出警告並把 2800 毫秒門檻寫成常數，brain 用 opus 或 sonnet 的對照腳本由使用者親手跑 | `docs/99-archive/2026-10-05-inject-plain-brain.md` — *built, 繁體中文* |
| TODO 全表盤點（10-09）定了什麼、沒做什麼：九條 Ready 做掉、四條待決定定案、brief-3 留給使用者、stage-agents-10 仍封鎖、rules-1 新開 | [reports/patrols/2026-10-09-todo-patrol-nine.md](90-agent/reports/patrols/2026-10-09-todo-patrol-nine.md) — *繁體中文* |
| TODO 全表盤點（10-09）的 plan：brief 散文搬進 brain 檔、ledger 走 registry 根、suite 記紅測名、壓縮 fixture、三頁更新、title hook 看 mtime、第五個 Agent 的 ask gate、四條結案、Pane 草稿核准 | `docs/99-archive/2026-10-09-todo-patrol.md` — *built, 繁體中文* |
| 六處頁面仍把 4 說成上限（10-09）定了什麼：七句與三個圖節點改成預設四個，哪些句子讀來像上限但沒改、為什麼 | [reports/patrols/2026-10-09-rules-ceiling.md](90-agent/reports/patrols/2026-10-09-rules-ceiling.md) — *繁體中文* |
| 六處頁面仍把 4 說成上限（10-09）的兩個 task：survey、audit、verify、init 四頁與 pipeline.md 三個圖節點把四個派工改成預設，各加一個會紅的測試 | `docs/99-archive/2026-10-09-rules-ceiling.md` — *built, 繁體中文* |
| 工作流評審（10-09）定了什麼、沒做什麼：六條建議全做——可查的出口條件改成會拒絕的腳本、站 agent 層縮回 survey、brief 上限、land 綠燈由 `task.js land` 守、決策頁不追加、todo-check 報 no reason；Task 18 對照沒跑、七個 commit 訊息留給 land | [decisions/2026-10-09-workflow-review.md](03-decisions/2026-10-09-workflow-review.md) — *繁體中文* |
| 工作流評審（10-09）的 design：能由腳本查的出口條件各變成一支會拒絕的腳本或一條會紅的測試 | `docs/99-archive/2026-10-09-workflow-review-design.md` — *built, 繁體中文* |
| 那份設計的 18 個 task | `docs/99-archive/2026-10-09-workflow-review.md` — *built, 繁體中文* |
| 03-decisions 只收決策（10-10）：land 只在做過取捨時寫決策頁，給人看的決策頁由 docs-check 守白話與骨架，34 頁盤點日誌搬到 reports/patrols | [decisions/2026-10-10-decisions-human.md](03-decisions/2026-10-10-decisions-human.md) — *繁體中文* |
| 那份設計：land 的紀錄分流、`decision-shape` 檢查、日誌搬家 | `docs/99-archive/2026-10-10-decisions-human-design.md` — *built, 繁體中文* |
| 那份設計的 3 個 task | `docs/99-archive/2026-10-10-decisions-human.md` — *built, 繁體中文* |
| 10-10 計畫草稿清掉（10-17）：plans/ 下四份沒進版控的 decisions-human 與 todo-patrol-lint-suite 草稿刪了，定稿在 99-archive | [reports/2026-10-17-drop-10-10-drafts.md](90-agent/reports/2026-10-17-drop-10-10-drafts.md) — *繁體中文* |
| 那次的 design 與兩個 task | `docs/99-archive/2026-10-17-drop-10-10-drafts-design.md`、`docs/99-archive/2026-10-17-drop-10-10-drafts.md` — *built* |
| render reviewer 強制、effort 改在派工時傳、未派 agent 的去留（10-15）的 design：render.json 的頁面帶 `src`，ledger 與 `task.js stage` 拒絕沒有 render 判定的頁面變更；六個 effort 複本刪掉 | `docs/99-archive/2026-10-15-render-gate-design.md` — *built* |
| 那份設計的十二個 task，加上 verify 送回的修正：最近的 render.json、沒有 plan 時讀 git | `docs/99-archive/2026-10-15-render-gate.md` — *built* |
| Chartroom 第一步（10-20）的 design：繪圖部分複製進 `lib/chartroom/`，station 把任務的 .board 畫成 SVG 掛在 session 卡片上 | `docs/99-archive/2026-10-20-chartroom-board-design.md` — *built* |
| 那份設計的 4 個 task | `docs/99-archive/2026-10-20-chartroom-board.md` — *built* |
| retro 包（10-20）的 design：land 匯出遮蔽過的 session 包，retro 在 opus 讀包，`/fankeel-retro-all` 讀全部 | `docs/99-archive/2026-10-20-retro-bundle-design.md` — *built* |
| 那份設計的 8 個 task | `docs/99-archive/2026-10-20-retro-bundle.md` — *built* |
| TODO 全表盤點（10-21）的 plan：四條 do-now（舊 await 安靜退出、紅燈留 TAP、residue --sweep、mover 不 commit）加 knip 重跑與文件對照 `docs/99-archive/2026-10-21-todo-patrol.md` — *built* |
| TODO 全表盤點（10-21）定了什麼、沒做什麼：四條結案（舊 await 安靜、紅燈留 TAP、agent 殘留清理、mover 不 commit），README 與指南對回程式；三個測試缺口記成新條目 | [reports/patrols/2026-10-21-todo-patrol.md](90-agent/reports/patrols/2026-10-21-todo-patrol.md) — *繁體中文* |
| TODO 全表盤點（10-21 第二次）定了什麼、沒做什麼：land 先紀錄後結案、brain gate 只寫標題、gate-write 抓裸 id、await 印 questions，五條結案，兩個缺口記成新條目 | [reports/patrols/2026-10-21-todo-patrol-two.md](90-agent/reports/patrols/2026-10-21-todo-patrol-two.md) — *繁體中文* |
| TODO 全表盤點（10-22）定了什麼、沒做什麼：五條 Ready 做完，Workflow 門檻改回三個、整套單檔重跑、改文字查測試三題當場裁定，八條結案、一條解封、一條新開 | [reports/patrols/2026-10-22-todo-patrol.md](90-agent/reports/patrols/2026-10-22-todo-patrol.md) — *繁體中文* |
| TODO 全表盤點（10-22 第二次）定了什麼、沒做什麼：station 兩個小尾巴收掉，export 檢查進快速測試並認 vm 載入，mockup 五頁看了兩頁定稿，四條結案、七條新開 | [reports/patrols/2026-10-22-todo-patrol-two.md](90-agent/reports/patrols/2026-10-22-todo-patrol-two.md) — *繁體中文* |
| TODO 全表盤點（10-22 第三次）的 plan：Stop 背景待回、手機重複氣泡、chat.jsonl 鎖、vm 斷言、Tailscale 警告、gate 摺疊、訂閱按鈕、停住的待答、離站沒事實就警告、explain 派 writer，十二個 task | `docs/99-archive/2026-10-22-todo-patrol.md` — *built* |
| TODO 全表盤點（10-22 第三次）定了什麼、沒做什麼：十個修補落地、九條結案，gate 摺疊等瀏覽器確認，文件頁與設定頁 mockup 定稿只剩移植 | [reports/patrols/2026-10-23-todo-patrol.md](90-agent/reports/patrols/2026-10-23-todo-patrol.md) — *繁體中文* |
| TODO 全表盤點（11-02）：worktree 殘留修好、hand-off 記 HEAD 轉正、test-audit 跳過 bench/，station 圖移 Watch，集中歸檔另開 | [reports/patrols/2026-11-02-todo-patrol.md](90-agent/reports/patrols/2026-11-02-todo-patrol.md) — *繁體中文* |
| TODO 全表盤點（11-02 第二次）：shell 列顯示 Bash 說明、背景 Bash 會喚醒故不換 Monitor、派工 gate 在 auto mode 會問人，十一條結案 | [reports/patrols/2026-11-02-todo-patrol-2.md](90-agent/reports/patrols/2026-11-02-todo-patrol-2.md) — *繁體中文* |
| TODO 全表盤點（11-06）：九組 55 個任務做完 54 個、39 條結案，verify 退回一次修任務卡同步跑 git，iPhone 實測另開 | [reports/patrols/2026-11-07-todo-patrol.md](90-agent/reports/patrols/2026-11-07-todo-patrol.md) — *繁體中文* |
| TODO 全表盤點（11-07 第二次）：九組 41 個任務做完 39 個、11 條結案，eval 基準釘住、整套認得 base 紅燈，拆檔量並行數沒收穫 | [reports/patrols/2026-11-07-todo-patrol-3.md](90-agent/reports/patrols/2026-11-07-todo-patrol-3.md) — *繁體中文* |
| TODO 全表盤點（10-21 第二次）的 plan：land 結案順序、brain gate 自查、gate-write 帶 id 清單、await 印 questions | `docs/99-archive/2026-10-21-patrol-four.md` — *built, 繁體中文* |
| Haiku 角色題庫、平行執行器與長任務飄移 2×2 的 design：每角色十二題分三層、`check.sh` 標出失敗類別、`bench.js role` 用 `--jobs` 平行跑、`drift` 量 haiku／sonnet × PostToolUse 重注入 | `docs/99-archive/2026-10-09-haiku-bank-drift-design.md` — *built, 繁體中文* |
| 那份設計的十二個 task：失敗類別與共用判分、四組題庫、平行執行器、逐步檢查與重注入、報告產生器，以及使用者親手跑的付費批次 | `docs/99-archive/2026-10-09-haiku-bank-drift.md` — *built, 繁體中文* |
| 監控站在 `/chartroom/<專案>/` 開架構白板（10-08）的 design：handler 在 nonce 檢查之前剝前綴，轉交該專案懶建的 Chartroom `createHandler`，Chartroom 路徑取自 profile `station.chartroom`，板子固定在 `<專案>/.fankeel/architecture.board` | `docs/99-archive/2026-10-08-station-chartroom-design.md` — *built, 繁體中文* |
| 那份設計的三個 task：profile 鍵 `station.chartroom`、station 路由與 `close()`、專案卡片的「架構白板：開啟」連結 | `docs/99-archive/2026-10-08-station-chartroom.md` — *built, 繁體中文* |
| Haiku 5.5 的派工與可重置的模型實驗台（10-08）的 design，第二版：按角色量，reader、mutator、mover、照抄計畫的 implementer 各自 haiku 對 sonnet，並先修好 profile 指定的模型被派工時明寫的模型蓋過 | `docs/99-archive/2026-10-08-haiku-bench-design.md` — *built, 繁體中文* |
| 第一版設計的七個 task：兩列價目、超過 100K 的記帳、`scripts/bench.js`、三個 bench 專案、外部報告歸檔；使用者親手跑的 Task 7 由按角色量的計畫取代 | `docs/99-archive/2026-10-08-haiku-bench.md` — *built, 繁體中文* |
| 按角色量的四個 task：`hooks/title.js` 讓 override 的模型蓋過明寫的模型、`bench.js role`、四組角色輸入與兩側控制組，以及使用者親手跑的 40 次 | `docs/99-archive/2026-10-08-haiku-bench-roles.md` — *built, 繁體中文* |
| 監控站單一 session 焦點頁（10-21）的 design：焦點頁、速度、首頁與導覽、chat 印出連結、背景 shell，以及巡查找到的五個修正 | `docs/99-archive/2026-10-21-station-focus-design.md` — *built, English* |
| 那份設計的 20 個 task 的實作計畫 | `docs/99-archive/2026-10-21-station-focus.md` — *built, English* |
| README quick start 的九個 task：layout.md 與 docs.json、concepts 範本、三張新指南頁、development 併入、測試改讀 layout、README 雙語重寫、索引四列 | `docs/99-archive/2026-10-21-readme-quickstart.md` — *built, English* |
| 為什麼 station.js 只留外殼，其餘拆成 vanilla 的 `window.FK_*` 模組，用 `make(K)`、lazy getter 和一行轉發讓 `module.exports` 不變 | `docs/99-archive/2026-10-28-station-shell-design.md` — *built, 繁體中文* |
| 第一份計畫：fmt.js 和 chart.js 搬出 station.js，後來連帶刪掉七個死函式 | `docs/99-archive/2026-10-28-station-shell-1.md` — *built, 繁體中文* |
| 第二份計畫：session-body.js 和 detail-html.js 搬出 station.js，station.js 降到 4021 行 | `docs/99-archive/2026-10-28-station-shell-2.md` — *built, 繁體中文* |
| 第三份計畫：gate-tab.js 和 dispatch-table.js 搬出 station.js，station.js 降到 3229 行 | `docs/99-archive/2026-10-28-station-shell-3.md` — *built, 繁體中文* |
| 第四到第七份計畫：dash、nav、float、list-page、search，刪掉舊 live 函式，最後是量測行數上限的外殼測試 | `docs/99-archive/2026-10-28-station-shell-4.md`、`docs/99-archive/2026-10-28-station-shell-5.md`、`docs/99-archive/2026-10-28-station-shell-6.md`、`docs/99-archive/2026-10-28-station-shell-7.md` — *built, 繁體中文* |
| 手機 /m 所有電腦的 session 放進一張列表（10-29）的設計：連著的那台用 device token 向其他已配對 station 取資料，合併未登記的 Desktop／CLI session 與 RC 對話 | `docs/99-archive/2026-10-29-mobile-sources-design.md` — *built, 繁體中文* |
| 那份設計的實作計畫 | `docs/99-archive/2026-10-29-mobile-sources.md` — *built, 繁體中文* |
| 週報每日量開關、面向與受眾篩選、提問與回覆、製作成本（10-30）的設計 | `docs/99-archive/2026-10-30-weekly-facets-design.md` — *built, 繁體中文* |
| 那份設計的實作計畫 | `docs/99-archive/2026-10-30-weekly-facets.md` — *built, 繁體中文* |
| 花費頁四個分頁與依帳號的額度折線（10-30）的設計 | `docs/99-archive/2026-10-30-spend-quota-design.md` — *built, 繁體中文* |
| 那份設計的實作計畫 | `docs/99-archive/2026-10-30-spend-quota.md` — *built, 繁體中文* |
| 每帳號額度改用實測 perPoint、單一 session 金額旁標週用量與 5H 估算（10-31）的設計 | `docs/99-archive/2026-10-31-quota-share-design.md` — *built, 繁體中文* |
| 那份設計的實作計畫 | `docs/99-archive/2026-10-31-quota-share.md` — *built, 繁體中文* |
| 關卡 header 改寫成這一站→下一站（10-31）的實作計畫 | `docs/99-archive/2026-10-31-gate-header-move.md` — *built, 繁體中文* |
| 七段詳細設計頁、去識別化實例單頁與 README 精簡（11-01）的實作計畫；設計在對話裡逐段確認 | `docs/99-archive/2026-11-01-seven-stage-design.md` — *built, 繁體中文* |
| 教授 11-01 三項（11-01）的設計：suite.json 分 daily／nightly 兩層、推送後讀 CI、test-audit 盤點、plan 太大拆組 | `docs/99-archive/2026-11-01-professor-ci-tiers-design.md` — *built, 繁體中文* |
| 那份設計的 plan 索引：五組的介面與相依，build 順序 A、C、E、B、D | `docs/99-archive/2026-11-02-professor-index.md` — *built, 繁體中文* |
| 五組各自的 plan：suite 分層、CI 與 ci-status、test-audit、plan 拆組、關卡報告 | `docs/99-archive/2026-11-02-professor-a-suite.md`、`docs/99-archive/2026-11-02-professor-b-ci.md`、`docs/99-archive/2026-11-02-professor-c-test-audit.md`、`docs/99-archive/2026-11-02-professor-d-plan-split.md`、`docs/99-archive/2026-11-02-professor-e-gate.md` — *built, 繁體中文* |
| retro-all 匯出 ZIP（11-02）的設計：報告、session 包、環境清單打成 ZIP 回傳，家目錄換 [HOME] | `docs/99-archive/2026-11-02-retro-zip-design.md` — *built, 繁體中文* |
| 那份設計的 3 個 task | `docs/99-archive/2026-11-02-retro-zip.md` — *built, 繁體中文* |
| 移除 station 導覽、畫七階段總覽（11-02）的 12 個 task：刪 tour、pipeline.md 加兩張 mermaid、gate 圖框放寬 | `docs/99-archive/2026-11-02-remove-tour-pipeline-overview.md` — *built, 繁體中文* |
| station token 組成與每輪成本（11-04）的設計：token-vs-usd、turn-cost、改色、派工條、日柱 tooltip、帳號改名 | `docs/99-archive/2026-11-04-token-composition-design.md` — *built, 繁體中文* |
| 那份設計的 6 個 task | `docs/99-archive/2026-11-04-token-composition.md` — *built, 繁體中文* |
| Skill 文字瘦身（11-04）的設計：主 skill 只留程序與 gate、PLUGIN_PATH 單一來源、context.js add 單一來源 | `docs/99-archive/2026-11-04-skill-slim-design.md` — *built, 繁體中文* |
| 那份設計的 16 個 task | `docs/99-archive/2026-11-04-skill-slim.md` — *built, 繁體中文* |
| gate 版面與 .board 可用性（11-08）的設計：題幹決定句、100 字說明、多題、單欄、下鑽、to、lane、fork、圖例 | `docs/99-archive/2026-11-08-gate-board-design.md` — *built, 繁體中文* |
| 那份設計的 plan 索引與五組 plan：gate、board、skill、docs、suite | `docs/99-archive/2026-11-08-patrol2-index.md`、`docs/99-archive/2026-11-08-patrol2-a-gate.md`、`docs/99-archive/2026-11-08-patrol2-b-board.md`、`docs/99-archive/2026-11-08-patrol2-c-skill.md`、`docs/99-archive/2026-11-08-patrol2-d-docs.md`、`docs/99-archive/2026-11-08-patrol2-e-suite.md` — *built, 繁體中文* |
| 手機頁緊湊化（11-04）的 2 個 task：緊湊列、gate 點進去作答、5 秒復原、詳情頁、機器面板與配對對焦 | `docs/99-archive/2026-11-04-mobile-compact.md` — *built, 繁體中文* |
| 設計規則模組（11-04）的設計：五個模組、design-traits 選模組、mockup 先讀 guide 再讀模組、每個模組一個 reviewer | `docs/99-archive/2026-11-04-design-rule-modules-design.md` — *built* |
| 那份設計的 7 個 task | `docs/99-archive/2026-11-04-design-rule-modules.md` — *built* |
| SaaS 與網頁版 App 規則（11-09）的設計：saas 模組、--saas 載入、mobile-web 加 installable 小節 | `docs/99-archive/2026-11-09-saas-webapp-design-rules-design.md` — *built* |
| 那份設計的 3 個 task | `docs/99-archive/2026-11-09-saas-webapp-design-rules.md` — *built* |
| 畫面任務配方（11-09）的 5 個 task：screen-jobs 模組、kind 載入、survey 與 design 文件、jobBelow、job lint | `docs/99-archive/2026-11-09-screen-jobs.md` — *built* |
| 設計規則依專案性質（11-10）的設計：universal、landing、app 三模組，users.md 的 nature: 決定載入 | `docs/99-archive/2026-11-10-design-rules-by-nature-design.md` — *built* |
| 那份設計的 4 個 task | `docs/99-archive/2026-11-10-design-rules-by-nature.md` — *built* |
| 截圖瀏覽器殘留（11-10）的 4 個 task：reap、render 收尾、SessionEnd 清理、tune serve | `docs/99-archive/2026-11-10-agent-shell-residue.md` — *built* |
| why.js 與分支外追問（11-10）的 3 個 task：why.js、judge.js followup 與追問、兩個 skill 用上 why.js | `docs/99-archive/2026-11-10-why-and-followup.md` — *built* |
| ask 回覆與 agent 花費（11-11）的 7 個 task：record 的 reply 區塊、Stop hook 查回覆、budget 擋判官讀檔與長回傳、title.js auto 模式、pane ctx 與金額、fankeel-planner、plan 站派它 | `docs/99-archive/2026-11-11-ask-reply-agent-spend.md` — *built* |
| 外部審查處理（11-04）的 7 個 task：sensitive timeout、endOfRoute、inject 走鎖、brain git 封鎖、budget 看手機、文字修正、dist sparse-checkout | `docs/99-archive/2026-11-04-review-findings.md` — *built* |
| 人離開的流程（11-05）的 10 個 task：registry leave／stopped、guard 硬停記 stopped、mod 標人答、resume 第三答案、band／Pane／手機回來摘要、task.js away、profile 與決定頁 | `docs/99-archive/2026-11-05-away-entrance.md` — *built, 繁體中文* |
| 真的 `claude -p` 巢狀派兩個 agent 量出來：`SubagentStart` 觸發當下 `agent-<id>.meta.json` 兩個 agent 都還沒帶 `spawnDepth`（`atHook`／`depthAtHook` 一致為 `false`／`null`），`nestedBrain()` 退回 fallback 分支，事後檔案才補齊且巢狀關係正確 | [reports/2026-09-28-spawndepth-timing.md](90-agent/reports/2026-09-28-spawndepth-timing.md) — *a dated snapshot, 繁體中文* |
| 真的 `claude -p` 派 `isolation: "worktree"` 的 subagent 量出來：回傳文字裡沒有路徑也沒有分支（`pathInResult`／`branchInResult` 皆 `false`），readable: no——brain 拿不到路徑可以直接寫進 commit file，`task.js` 的 `openWorktree` 退路還要 design 定義；留下的 worktree 開在 repo 根目錄之內，`lib/guard.js` 的 `relPath` 對不回主樹路徑 | [reports/2026-09-28-worktree-probe.md](90-agent/reports/2026-09-28-worktree-probe.md) — *a dated snapshot, 繁體中文* |
| 本地 `moondream` 判斷十張 fankeel 測站截圖（五正常五破壞）：正常圖 5/5 判對、壞圖只抓到 1/5（全透明文字那張），平均 0.24 秒；`UI-TARS-1.5-7B-GGUF` 卡在下載時被擋跨主機 redirect，座標題沒問成 | [reports/2026-09-28-local-judge-trial.md](90-agent/reports/2026-09-28-local-judge-trial.md) — *a dated snapshot, 繁體中文* |
| `.claude/settings.local.json` 唯一那條 `Edit(/.fankeel/build/**)` allow 規則的 headless A/B：帶上 `local`（A 組）跟不帶（B 組）各跑五次 `claude -p --permission-mode auto`，十次全部寫入成功、`permission_denials` 全空、沒有一次 no verdict——本機現在重現不出 no verdict，規則效果仍無法證明 | [reports/2026-09-28-allow-rule-probe.md](90-agent/reports/2026-09-28-allow-rule-probe.md) — *a dated snapshot, 繁體中文* |
| 讀官方文件查 Claude 的 advisor tool：executor 自己決定何時叫、input 是空的、整段 transcript 交給 advisor、不能指定問題、新模型的建議 client 讀不到——取代不了 `/fankeel-ask`，兩者並存；要不要替角色設 `advisorModel` 還沒定 | [reports/2026-09-29-advisor-tool.md](90-agent/reports/2026-09-29-advisor-tool.md) — *a dated snapshot, 繁體中文* |
| 一次性 PreToolUse hook 加真的 `claude -p` 量出來：`updatedInput.description` 不帶 `permissionDecision` 也生效，背景列表、tool result 和 `meta.json` 拿到改寫後的標題、模型自己的 tool_use 留原文；`CLAUDE_CODE_SUBAGENT_MODEL` 排在 agent 檔 `model:` 之後；實際派一個 reader 和一個 general-purpose，前綴與 transcript 相符 | [reports/2026-09-29-title-probe.md](90-agent/reports/2026-09-29-title-probe.md) — *a dated snapshot, 繁體中文* |
| 只設 `CLAUDE_CODE_SUBAGENT_MODEL`、agent 檔沒有 `model:` 的對照 `claude -p` 量測，和 title-probe 的順序結論互為對照 | [reports/2026-09-29-subagent-model-env.md](90-agent/reports/2026-09-29-subagent-model-env.md) — *a dated snapshot, 繁體中文* |
| 2026-10 的任務完成紀錄：每個任務 land 時留下的六欄紀錄，一個月一個檔，寫完不再改 | [records/2026-10.md](90-agent/records/2026-10.md) — *a dated snapshot, 繁體中文* |
| 看得懂 AI 做了什麼嗎（10-19）：四個任務的實際畫面檢查，沒有一個地方能一次回答要做什麼、改了什麼、為什麼、驗了什麼、花多少、還剩什麼 | [reports/2026-10-19-legibility.md](90-agent/reports/2026-10-19-legibility.md) — *a dated snapshot, 繁體中文* |
| 記憶規則與 pstack 並比（10-19）：TencentDB 判決的四條記憶規則與 pstack 判決沒有衝突，只在兩處重疊 | [reports/2026-10-19-memory-vs-pstack.md](90-agent/reports/2026-10-19-memory-vs-pstack.md) — *a dated snapshot, 繁體中文* |
| 兩個候選草圖再由判官選一，試跑一次（10-19）：約 159k subagent token，判官選 A，不足以把它變成 `architectural` 的固定步驟 | [reports/2026-10-19-two-candidate-trial.md](90-agent/reports/2026-10-19-two-candidate-trial.md) — *a dated snapshot, 繁體中文* |
| 監控站手機遠端的實機檢查（10-22）：S24 經自己的 Tailscale 能配對、能從手機答 gate；PATH 讓第一次開遠端失敗、桌面卡片不刷新、通知沒響，通知與離線、關閉延後或沒測 | [reports/2026-10-21-station-remote-live.md](90-agent/reports/2026-10-21-station-remote-live.md) — *a dated snapshot, 繁體中文* |
| Code Mode 能不能取代 reader 分層（11-26）：5 個真實 reader 題目各跑 3 次，Code Mode 合計省 6.6%、準確度打平，省的全在讀整份檔案的一題且那題準確度下降；Desktop 開不了，不做 | [reports/2026-11-26-code-mode-reader-bench.md](90-agent/reports/2026-11-26-code-mode-reader-bench.md) — *a dated snapshot, 繁體中文* |
| 哪一類任務適合 Code Mode（11-26）：掃 440 個 session、8,755 個 agent，像迴圈的工作只占 $26，最長的串是寫 plan／畫 mockup 前邊讀邊決定的讀碼；沒有值得帶進工作流的一類 | [reports/2026-11-26-code-mode-session-scan.md](90-agent/reports/2026-11-26-code-mode-session-scan.md) — *a dated snapshot, 繁體中文* |
| planner 的 brief 附 map.js 輸出有沒有用（11-26）：3 個真實 planner 題目 × 3 種 brief × 2 次，附 map.md 省 4%、附大綱省 8% 但正確度掉，都在雜訊內；plan skill 不改 | [reports/2026-11-26-planner-brief-map.md](90-agent/reports/2026-11-26-planner-brief-map.md) — *a dated snapshot, 繁體中文* |
| planner 少寫字與各站腳本串（11-26）：叫 planner 寫短 plan 省 17% 但品質掉（16.8 對 21.5），各站可收掉的連續腳本呼叫約 2%；兩件都不做 | [reports/2026-11-26-planner-length-and-stage-scripts.md](90-agent/reports/2026-11-26-planner-length-and-stage-scripts.md) — *a dated snapshot, 繁體中文* |
| 09-30 Ready 十一條的四次量測：serve detached 測試在 fed438fc 乾淨 worktree 全套三次、station-wizard-motion 在 HEAD 全套三次、`hooks/inject.js` 閒置與全套負載下的耗時、8806240d 之後每個 subagent 的 context 峰值與最貴 agent 佔比 | [reports/2026-09-30-ready-eleven-measurements.md](90-agent/reports/2026-09-30-ready-eleven-measurements.md) — *a dated snapshot, 繁體中文* |
| What every earlier version was for, design and task list both | `docs/99-archive/`, one pair per release from 0.24.0 — including the directory tree, measured against 43 real README files |
| Why any of it was built this way | [decisions/fankeel-shell.md](03-decisions/fankeel-shell.md) |
| Why three lib modules with one caller each were not folded into their callers | [decisions/fankeel-shell.md](03-decisions/fankeel-shell.md) — *one caller is not evidence on its own* |
| Why a hook says nothing when it is handed a session id it cannot find | [decisions/fankeel-shell.md](03-decisions/fankeel-shell.md) — *a hook that cannot tell a wrong id from no plugin* |
| Why `docs-check` leaves a drifted citation alone when it is unquoted, or the page's role is not `reference` | [decisions/fankeel-shell.md](03-decisions/fankeel-shell.md) — *the document checker stops where the machine stops* |
| Why a `## Waiting` timing names an event and not only a date | [decisions/fankeel-shell.md](03-decisions/fankeel-shell.md) — *`## Waiting` asks for an event* |
| Why `todo-check` refuses a timing with no event but never judges whether the event is real | [decisions/fankeel-shell.md](03-decisions/fankeel-shell.md) — *the check does not grade the event* |
| Where to look for every place a rule is taught, before changing the rule | [decisions/fankeel-shell.md](03-decisions/fankeel-shell.md) — *a rule is taught in more places than a search finds* |
| How to run the behaviour eval, and what to do when `claude plugin eval` says early access | [evals.md](90-agent/reference/evals.md) |
| How the plugin is built and checked, and the four scripts that stop a written claim drifting | [development.md](01-guide/development.md) |

## Decisions by topic

### 站 agent 與派工

- [Stage division of labour](03-decisions/2026-09-04-stage-division-design.md)
- [survey 交給 Opus 大腦 — 決策紀錄](03-decisions/2026-09-20-survey-brain.md)
- [受控站推到 build 與 verify — 決策紀錄](03-decisions/2026-09-21-controlled-stations.md)
- [全部 stage 交給站 agent：不等量測，直接補齊 held 的五個 task — 決策紀錄](03-decisions/2026-09-22-all-stages-brain-promoted.md)
- [站 agent 改用 Sonnet，design 與 plan 留給 Opus — 決策紀錄](03-decisions/2026-09-22-brain-on-sonnet.md)
- [主控改看檔案等站 agent — 決策紀錄](03-decisions/2026-09-23-controller-await.md)
- [Agent 壽命（09-28）：決策紀錄](03-decisions/2026-09-28-agent-lifetime.md)
- [派工標題的前綴由 hook 算（09-29）：決策紀錄](03-decisions/2026-09-29-agent-title.md)
- [worktree 開發習慣（10-02）：決策紀錄](03-decisions/2026-10-02-worktree-habit.md)
- [四個角色為什麼改跑 Haiku 5.5（10-09 起 reader 改回 sonnet），按角色的實驗台量到什麼](03-decisions/2026-10-08-haiku-bench-roles.md)

### 監控站

- [The session station: every fankeel session on this machine, on one page](03-decisions/2026-09-04-session-station-design.md)
- [station 即時監看＋map 目錄職責 — 決策紀錄](03-decisions/2026-09-19-station-live.md)
- [站首頁：左側功能列、設定精靈與即時互動圖表](03-decisions/2026-09-23-station-home.md)
- [Needs-a-decision 全清與 station 改版：決策紀錄](03-decisions/2026-09-26-station-redesign.md)
- [station 啟動檔移入 .fankeel/（10-02）：決策紀錄](03-decisions/2026-10-02-station-launchers.md)
- [/fankeel hook 逾時：為什麼 buildDirs 不穿 junction、ensureServe 留 250ms](03-decisions/2026-10-05-station-write-timeout.md)
- [監控站掛 Chartroom 白板（10-07）：方向與寫入規則](03-decisions/2026-10-07-station-chartroom.md)

### 注入與 gate

- [Anchors for the last three stages, and build's commit step](03-decisions/2026-09-05-anchor-remaining-design.md)
- [Anchor tiers: where a rule lives, and ten rulings from it](03-decisions/2026-09-05-anchor-tiers-design.md)
- [Skill split: the procedure stays, the rationale moves](03-decisions/2026-09-05-skill-split-design.md)
- [Waiting 判斷機制 — 決策紀錄](03-decisions/2026-09-19-waiting-triggers.md)
- [渲染審查獨立成 agent、逐塊即時調做成注入式 — 決策紀錄](03-decisions/2026-09-23-render-review.md)
- [guard 的 `seen` 與 ab.sh 重跑（09-28）：決策紀錄](03-decisions/2026-09-28-guard-seen-ab-rerun.md)
- [函式 hook、注入節流與 gate 報告面板（10-05）：決策紀錄](03-decisions/2026-10-05-inject-gate-mod.md)
- [五項 review 檢查為什麼寫進 build skill](03-decisions/2026-10-07-review-checks-in-build.md)
- [gate 只印 station 連結＋共用報告渲染器；Pane SVG build 進度條（11-28）：決策紀錄](03-decisions/2026-11-28-gate-report.md)
- [PM 視角的 station：左側分頁外框，一條需求線（11-29）：決策紀錄](03-decisions/2026-11-29-pm-station.md)
- [TODO 寫成三段：要做的、驗收、不算完成，驗收由程式跑或由對話紀錄核對（11-29）：決策紀錄](03-decisions/2026-11-29-todo-acceptance.md)

### 文件與 TODO

- [TODO 分類重設：Blocked 與 Watch — 決策紀錄](03-decisions/2026-09-27-todo-blocked-watch.md)
- [TODO 一筆一檔（09-29）：決策紀錄](03-decisions/2026-09-29-todo-files.md)
- [首次使用的 init（09-30）：決策紀錄](03-decisions/2026-09-30-init.md)
- [盤點併入 Ready（09-30）：決策紀錄](03-decisions/2026-09-30-patrol-takes-ready.md)
- [fankeel-upgrade 看現況、版本記在報告（09-30）：決策紀錄](03-decisions/2026-09-30-upgrade-reads-shape.md)
- [03-decisions 只收決策，並由腳本守成給人看的頁](03-decisions/2026-10-10-decisions-human.md)

### 模型選擇

- [ctx.js --by-stage 先做、其餘五個 task 等量測 — 決策紀錄](03-decisions/2026-09-22-ctx-by-stage.md)
- [tune 小助手（10-01）：決策紀錄](03-decisions/2026-10-01-tune-assistant.md)
- [mod 路線擱置（10-03）：決策紀錄](03-decisions/2026-10-03-mod-route.md)
- [重開 mod 路線（10-07）：決策紀錄](03-decisions/2026-10-07-mod-reopen.md)
- [fankeel 面板（10-12）：兩行常駐，細節放 Pane](03-decisions/2026-10-12-fankeel-panel.md)
- [壓縮視窗由 init 幫忙設（10-12）：問一題，答是才寫使用者的設定檔](03-decisions/2026-10-12-init-compact-window.md)
- [壓縮門檻改成 profile 的 compact.at（10-12）：init 問四檔，不再寫使用者的設定檔](03-decisions/2026-10-12-compact-at.md)
- [Desktop 用 Svg 畫 band 與 Pane，終端維持文字（10-15）](03-decisions/2026-10-15-pane-svg.md)
- [換站時就印出新一站規則（10-16）：task.js stage 印規則與骨架，同回合開工](03-decisions/2026-10-16-stage-prints-rules.md)
- [Station 儀表板（10-16）：頁標題取代麵包屑，編輯模式取代勾選面板](03-decisions/2026-10-16-station-dashboard.md)
- [build 的 workflow 由 script 產（10-16）：ledger.js workflow 產 script，brain 交主控開](03-decisions/2026-10-16-build-workflow-script.md)
- [一台機器一次一組 suite（10-16）：suite.js 等機器鎖，build 與 verify 跑 @slow 以外的快組](03-decisions/2026-10-16-suite-lock-fast.md)
- [開站也印規則、git 逾時讓測試調高（10-16）：openingLines 三處共用，FANKEEL_GIT_TIMEOUT](03-decisions/2026-10-16-git-timeout-env.md)
- [mod 替 brief.js 記 spawn，brief 本身不搬（10-17）](03-decisions/2026-10-17-spawn-record.md)
- [plan gate 附 station 計畫頁（10-18）](03-decisions/2026-10-18-plan-gate-page.md)
- [其他四道 gate 附 station 關卡頁（10-18）](03-decisions/2026-10-18-gate-tab.md)
- [判官先列清單、讀者一次派出（10-19）](03-decisions/2026-10-19-judge-checklist.md)
- [不讓常備答案代答 gate（10-19）](03-decisions/2026-10-19-no-unattended-gate.md)
- [ilsbench 探針設每週成本上限（10-19）](03-decisions/2026-10-19-ilsbench-probe-cap.md)
- [README 改成給使用者的 quick start，細節連到 docs（10-21）](03-decisions/2026-10-21-readme-quickstart.md)
- [監控站的連結直接開在要看的東西上（10-21）；首頁四塊 10-22 起由 station-live-home 取代](03-decisions/2026-10-21-station-focus.md)
- [進行中是 station 首頁（10-22）：取代 station-focus 的四塊首頁](03-decisions/2026-10-22-station-live-home.md)
- [主控結束回合前先問一次 Stop hook（10-22）](03-decisions/2026-10-22-stop-hook.md)
- [Tailscale 遠端開啟前先擋一次，開著時印出手機網址（10-22）](03-decisions/2026-10-22-tailscale-remote-gate.md)
- [手機頁直接接上 Claude Code session，取代 Claude mobile（10-22）](03-decisions/2026-10-22-phone-session.md)
- [station、Pane、band 用同一個介面語言 ui.lang（10-22）](03-decisions/2026-10-22-ui-lang.md)
- [station 留 vanilla，拆成 classic script 的 FK_* 模組，index.html 是唯一的模組清單（10-24）：被 11-12 的 React v2 取代](03-decisions/2026-10-24-station-vanilla-modules.md)
- [station 改用 React + Vite，v2 先在 /v2（11-12）：「舊頁留在 /」被 11-17 的 cutover 取代](03-decisions/2026-11-12-station-react-v2.md)
- [station 用 pele 畫 Mermaid，Chartroom 留給任務的板（10-26）：反轉 10-07 白板取代 Mermaid 的方向](03-decisions/2026-10-26-station-mermaid-pele.md)
- [gate 頁上的任務板內嵌、可編輯（10-27）：10-20「卡片用 img」的例外，卡片仍用 img](03-decisions/2026-10-27-gate-board-inline.md)
- [轉交的站由 controller 填宿主清單，焦點頁每列可展開 plan 文字（10-27）](03-decisions/2026-10-27-controller-host-list.md)
- [mockup 照使用者留下的設計目錄畫，design-lint 擋排除的樣式（10-27）](03-decisions/2026-10-27-design-catalog.md)
- [週報 skill：選區間與 repo，收紀錄，畫成一頁給教授的 HTML（10-27）](03-decisions/2026-10-27-weekly-skill.md)
- [週報：每日量開關、面向與受眾篩選、提問與回覆、製作成本（10-30）](03-decisions/2026-10-30-weekly-facets.md)
- [手機只配對一台，由那台去拿其他電腦的 session（10-29）：/m 合併其他已配對電腦與未登記的 Desktop／CLI／RC session，取代 10-27 one-phone-three-pcs「不合併」那一半](03-decisions/2026-10-29-mobile-sources.md)
- [花費頁分成總覽、7d 額度、5h 額度、明細四個分頁（10-31）：依帳號畫 5h／7d 額度折線與 task 條，金額不接 (x%)](03-decisions/2026-10-31-spend-quota-tabs.md)
- [每帳號額度改用實測 perPoint（10-31）：刪 quota.week，單一 session 金額旁標週用量與 5H 估算](03-decisions/2026-10-31-quota-share.md)
- [關卡問題的 header 改寫成這一站→下一站（10-31）：超過 12 欄只留目的地](03-decisions/2026-10-31-gate-header-move.md)
- [retro-all 改成匯出 ZIP 回傳，不 push（11-02）：報告、session 包與環境清單打成一個 ZIP，家目錄預設換成 [HOME]](03-decisions/2026-11-02-retro-zip.md)
- [測試分兩層、推送後讀 CI、plan 太大就拆組（11-02）：suite.json 宣告 daily／nightly，ci-status 只讀一次不擋 land，關卡前先寫報告](03-decisions/2026-11-02-ci-tiers.md)
- [已結束的 session 搬到架子，不刪（11-02）：shelf.js run 把結束 14 天以上的條目和 build 目錄搬到 config 目錄，node:sqlite 索引，讀者帶 { shelf: true }](03-decisions/2026-11-02-session-shelf.md)
- [station 導覽整組拿掉、pipeline.md 加七階段總覽、gate 圖框放寬（11-02）：tour 之後重做，總覽圖列每站呼叫的腳本，圖框高度依圖比例](03-decisions/2026-11-02-remove-tour-pipeline-overview.md)
- [前端設計先畫使用者地圖（11-03）：survey 寫地圖、design 依角色排流程並由使用者選重構規模、render.js 量溢出](03-decisions/2026-11-03-saas-user-map.md)
- [先問完、剩下自己跑（11-03）：plan 結束時一次預答後面幾站，只存在這個 task，四類動作仍停下等人](03-decisions/2026-11-03-preanswered-gate.md)
- [人離開的流程：一個入口（11-05）：task.js away 一次預答現站起每站，硬停交給人，回來摘要三行](03-decisions/2026-11-05-away-entrance.md)
- [人不在時硬停改排隊（11-06）：硬停 deny 並排隊附 description，回來 queued.sh 多選，worktree 內與暫存刪除不再硬停](03-decisions/2026-11-06-away-queue.md)
- [plan 關卡交棒（11-11）：選交棒之後各站走 (Recommended)，硬停一律排隊，換站順序由 task.js stage 擋](03-decisions/2026-11-11-plan-handover.md)
- [TODO 條目讓人看懂缺口（11-13）：標題「對象｜狀態」，description 三段式，todo-check 擋缺標記，station 面板畫三行](03-decisions/2026-11-13-todo-gap.md)
- [背景瀏覽器紀錄器（11-14）：每 60 秒讀本機程序表，依 profile 目錄分工具，寫到統一的機器層位置 localDir](03-decisions/2026-11-14-browser-recorder.md)
- [Pane 改成 tab 選單（11-15）：Svg 畫 tab，空白 Client 疊在上面接點擊，預設 Overview](03-decisions/2026-11-15-pane-tab-menu.md)
- [任務交件聯鎖（11-16）：suite.json 的 task 層每任務跑，起點就紅不准變多，跳過註解分擋與列，complete 沒通過就拒絕](03-decisions/2026-11-16-task-check.md)
- [交棒中誰的話先算（11-16）：人當下的話 > profile > 交棒預答 > hook 預設，硬停只放行 land.integration: merge 的合併與自證過的清理](03-decisions/2026-11-16-handover-profile-order.md)
- [station 換成 React（11-17）：`/` 與 `/m` 改服務 v2，舊頁與 Band 退場，取代 11-12 的「舊頁留在 /」](03-decisions/2026-11-17-station-react-cutover.md)
- [station 重排（11-18）：五項導覽與 PM 首頁「現在」、Pane foot 一列、情境先行擋點](03-decisions/2026-11-18-station-rework.md)
- [design 畫面入口關卡（11-19）：關卡 A 三題、四張只排版的草圖、關卡 B 挑方向，答案寫成 `mockup:` 與 `direction:` 兩行由 guard 把關](03-decisions/2026-11-19-design-entry-gate.md)
- [bounded 以上開 worktree、合併後才升版（11-07）：profile worktree bounded，fk/ 分支不先升版，不走 GitHub PR](03-decisions/2026-11-07-worktree-bounded.md)
- [Station 顯示 token 組成與每輪成本（11-04）：token 數 vs USD 並排、每輪成本與壓縮標記](03-decisions/2026-11-04-token-composition.md)
- [Skill 文字瘦身（11-05）：主 skill 只留程序與 gate，敘事搬 reference，樣板單一來源](03-decisions/2026-11-05-skill-slim.md)
- [手機頁緊湊化（11-04）：gate 點進去作答、送出前保留 5 秒可復原、新增電腦與點擊對焦](03-decisions/2026-11-04-mobile-compact.md)
- [設計規則模組（11-04）：71 個設計 skill 提煉成五個模組、依專案特徵載入、每個模組一個 reviewer](03-decisions/2026-11-04-design-rule-modules.md)
- [外部審查的處理與 pstack 式入口（11-04）：入口不改，只借薄文字；六項小修，瘦身另開任務](03-decisions/2026-11-04-review-findings.md)
- [任務的圖由 station 畫成 SVG（10-20）](03-decisions/2026-10-20-task-boards-as-svg.md)
- [板的幾何由 lib/diagram 把關（11-06）](03-decisions/2026-11-06-diagram-guarantees.md)
- [await 等 brain 交回才交接，不開第二個 await（11-06）](03-decisions/2026-11-06-await-handback.md)
- [受控段的機器輪只送短版 controller 區塊（11-06）](03-decisions/2026-11-06-controller-machine-turns.md)
- [gate 頁長內容：保留 pele，只改外框（11-06）](03-decisions/2026-11-06-gate-longtext.md)
- [retro 讀整份遮蔽過的 session 包（10-20）](03-decisions/2026-10-20-retro-bundle.md)
- [沒派過的 agent 怎麼處理（10-15）：effort 改在派工時傳，六個複本刪掉](03-decisions/2026-10-15-unused-agents.md)
- [開任務時同步壓縮視窗（10-14）：task.js start 把主機視窗寫成 compact.at](03-decisions/2026-10-14-start-syncs-window.md)
- [Pane 的配色改成安靜版，多一行 route，拿掉兩塊（10-13）](03-decisions/2026-10-13-pane-colour.md)
- [新專案的設定從聊天裡的 init 開始（10-15）：先問開發習慣，再問要不要整理 docs](03-decisions/2026-10-15-init-quick-setup.md)
- [路線進度只在那一站有在做事時呼吸（10-15）：監控站六角圖示看 busy，Desktop 圓點 10-16 起不再呼吸](03-decisions/2026-10-15-route-dots-breathe.md)

### 其他

- [少問已知的答案：profile、一次性判斷、結構唯讀的讀者](03-decisions/2026-09-09-profile-judge-reader.md)
- [一個鍵同時是開關與模型 — 決策](03-decisions/2026-09-10-design-mockup.md)
- [廣告與工具的差別：判官改成使用者自己叫](03-decisions/2026-09-10-judge-to-ask.md)
- [fankeel 不再出貨 output style — 決策](03-decisions/2026-09-13-no-output-styles.md)
- [caveman：一樣都不吸收 — 決策紀錄](03-decisions/2026-09-18-caveman-absorb-none.md)
- [對照外部 repo：從 fankeel 自己的問題出發 — 決策紀錄](03-decisions/2026-09-24-optimise-own-first.md)
- [對照 addyosmani/agent-skills 與 mattpocock/skills — 決策紀錄](03-decisions/2026-09-24-skill-repos.md)
- [promo30 30 秒解說片（09-29）：決策紀錄](03-decisions/2026-09-29-promo30.md)
- [六個 skill 候選：收了兩個，四個不收](03-decisions/2026-09-29-skill-candidates.md)
- [工作流評審（10-09）：定了什麼、沒做什麼](03-decisions/2026-10-09-workflow-review.md)
- [fankeel — the decisions and why](03-decisions/fankeel-shell.md)

盤點與批次的收尾紀錄在 [90-agent/reports/patrols/](90-agent/reports/patrols/)。

## Judgements

What a one-shot `fankeel-judge` dispatch answered, filed verbatim with its
brief by `node scripts/judge.js record`. Never edited after; a wrong judgement
is corrected by the next one, not by rewriting this.

| question | record |
|---|---|
| 判斷 1：`renderResume` 要不要長度斷言，cap 定多少 | [judgements/2026-09-10-resume-assertion.md](90-agent/judgements/2026-09-10-resume-assertion.md) — *judged 2026-09-10, fable* |
| 判斷 2：四個例外 eval case 首跑正向 grader 全掉，歸因在哪 | [judgements/2026-09-10-exception-cases.md](90-agent/judgements/2026-09-10-exception-cases.md) — *judged 2026-09-10, fable* |
| 判斷 3：整個外掛的總 prompt 預算，要不要一個欄位 | [judgements/2026-09-10-total-budget.md](90-agent/judgements/2026-09-10-total-budget.md) — *judged 2026-09-10, fable* |
| 判斷 4：條件載入要不要做到「節」的粒度 | [judgements/2026-09-10-section-loading.md](90-agent/judgements/2026-09-10-section-loading.md) — *judged 2026-09-10, fable* |
| 判斷 5：16 行 pattern skill 的極簡形式，要不要採用 | [judgements/2026-09-10-pattern-skill.md](90-agent/judgements/2026-09-10-pattern-skill.md) — *judged 2026-09-10, fable* |
| 判斷 6：subagent 的 Bash 與 PowerShell，白名單該擋到哪 | [judgements/2026-09-10-shell-whitelist.md](90-agent/judgements/2026-09-10-shell-whitelist.md) — *judged 2026-09-10, fable* |
| 判斷 7：verify 的 verifier 要釘哪個 agent，Workflow 的寫檔要求要不要留 | [judgements/2026-09-10-verifier-agent.md](90-agent/judgements/2026-09-10-verifier-agent.md) — *judged 2026-09-10, fable* |
| 判斷 8：09-11 的五個方向加上現有 8 條，怎麼拆成分群的 TODO | [judgements/2026-09-11-todo-split.md](90-agent/judgements/2026-09-11-todo-split.md) — *judged 2026-09-11, fable* |
| fankeel 這套工作流現在哪些設計還能精進、哪些環節漏掉了？ | [90-agent/judgements/2026-10-10-workflow-gaps.md](90-agent/judgements/2026-10-10-workflow-gaps.md) — *judged 2026-10-10, fable* |
| Brief: what the fankeel side Pane should show | [90-agent/judgements/2026-10-11-pane-content.md](90-agent/judgements/2026-10-11-pane-content.md) — *judged 2026-10-11, fable* |
| Brief: fankeel 面板右邊的 Pane 到底該顯示什麼 | [90-agent/judgements/2026-10-11-pane-right.md](90-agent/judgements/2026-10-11-pane-right.md) — *judged 2026-10-11, fable* |
| Brief: 該不該在 build 之前問使用者要不要先 compact，以及 build 途中 context 堆高怎麼辦 | [90-agent/judgements/2026-10-12-compact-before-build.md](90-agent/judgements/2026-10-12-compact-before-build.md) — *judged 2026-10-12, fable* |
| Brief: 逐塊調整工具（tune）怎麼變直覺 | [90-agent/judgements/2026-10-12-tune-intuitive.md](90-agent/judgements/2026-10-12-tune-intuitive.md) — *judged 2026-10-12, fable* |
| Brief: band 與 Pane 該怎麼重新設計 | [90-agent/judgements/2026-10-12-pane-band-redesign.md](90-agent/judgements/2026-10-12-pane-band-redesign.md) — *judged 2026-10-12, fable* |
| Brief 10 — the Pane's rail on every row, and the same readings drawn twice | [90-agent/judgements/2026-10-12-pane-rail-dup.md](90-agent/judgements/2026-10-12-pane-rail-dup.md) — *judged 2026-10-12, fable* |
| Brief: a deleted Claude Desktop session, seen from the station | [90-agent/judgements/2026-10-12-deleted-desktop-session.md](90-agent/judgements/2026-10-12-deleted-desktop-session.md) — *judged 2026-10-12, fable* |
| Can the route dots breathe while the stage is live? | [90-agent/judgements/2026-10-15-route-dots-breathe.md](90-agent/judgements/2026-10-15-route-dots-breathe.md) — *judged 2026-10-15, fable* |
| Judge brief 1 — agent effort, agent coverage, mandatory render review | [90-agent/judgements/2026-10-15-agent-effort-usage-render.md](90-agent/judgements/2026-10-15-agent-effort-usage-render.md) — *judged 2026-10-15, fable* |
| Brief: Pane 上能不能放常駐、可點、打開 station 網頁的元件，並顯示完整網址 | [90-agent/judgements/2026-10-16-pane-station-link.md](90-agent/judgements/2026-10-16-pane-station-link.md) — *judged 2026-10-16, fable* |
| 判官題：對話裡那張勾選清單是誰畫的？ | [90-agent/judgements/2026-10-16-desktop-task-list.md](90-agent/judgements/2026-10-16-desktop-task-list.md) — *judged 2026-10-16, fable* |
| Brief: Pane 要不要顯示所有 background task，網頁服務能不能自動出現打開的 Button | [90-agent/judgements/2026-10-16-pane-background-tasks.md](90-agent/judgements/2026-10-16-pane-background-tasks.md) — *judged 2026-10-16, fable* |
| Brief: tasks bar size, the band's head gap, progress for verify/audit | [90-agent/judgements/2026-10-17-pane-tasks-size.md](90-agent/judgements/2026-10-17-pane-tasks-size.md) — *judged 2026-10-17, fable* |
| Brief 1 — 為什麼主 session 花費佔比仍最高，cache read/write 為何仍大，compact.at 450K 該不該降 | [90-agent/judgements/2026-10-18-main-session-cost.md](90-agent/judgements/2026-10-18-main-session-cost.md) — *judged 2026-10-18, fable* |
| Brief — are recent plans' build stages parallelised as far as they could be? | [90-agent/judgements/2026-10-18-plan-parallelism.md](90-agent/judgements/2026-10-18-plan-parallelism.md) — *judged 2026-10-18, fable* |
| Brief — gate-11: put the missing gate-tab fields into the report templates? | [90-agent/judgements/2026-10-18-gate-report-fields.md](90-agent/judgements/2026-10-18-gate-report-fields.md) — *judged 2026-10-18, fable* |
| Brief: what cursor/plugins (above all pstack) does differently from fankeel, and what fankeel should take | [90-agent/judgements/2026-10-18-cursor-plugins-pstack.md](90-agent/judgements/2026-10-18-cursor-plugins-pstack.md) — *judged 2026-10-18, fable* |
| Brief 15 — TencentDB-Agent-Memory: what it means for our MEMORY.md management and workflow | [90-agent/judgements/2026-10-18-tencentdb-agent-memory.md](90-agent/judgements/2026-10-18-tencentdb-agent-memory.md) — *judged 2026-10-18, fable* |
| Brief: does Karpathy's "output-format ladder" change anything in fankeel's skill outputs, and in fankeel-explain? | [90-agent/judgements/2026-10-19-explain-output-formats.md](90-agent/judgements/2026-10-19-explain-output-formats.md) — *judged 2026-10-19, fable* |
| Brief 16 — 這週的 token 花費成分：什麼在吃額度，由多到少 | [90-agent/judgements/2026-10-19-weekly-token-composition.md](90-agent/judgements/2026-10-19-weekly-token-composition.md) — *judged 2026-10-19, fable* |
| 問題 | [90-agent/judgements/2026-10-19-obsolete-tests.md](90-agent/judgements/2026-10-19-obsolete-tests.md) — *judged 2026-10-19, fable* |
| Brief: Chartroom as fankeel's Mermaid replacement, a more capable station, and what every cursor/plugins plugin offers | [90-agent/judgements/2026-10-19-chartroom-mermaid-station.md](90-agent/judgements/2026-10-19-chartroom-mermaid-station.md) — *judged 2026-10-19, fable* |
| 右側面板的 agents 和 TODO 有時候展不開 | [90-agent/judgements/2026-10-19-pane-sections-blank.md](90-agent/judgements/2026-10-19-pane-sections-blank.md) — *judged 2026-10-19, fable* |
| 巢狀 repo 的路徑、commit.js 的 cwd、spike 的 build 關卡：規則該放在哪裡、怎麼改 | [90-agent/judgements/2026-10-19-nested-repo-paths.md](90-agent/judgements/2026-10-19-nested-repo-paths.md) — *judged 2026-10-19, fable* |
| Brief: how should land's retro keep a complete, portable record? | [90-agent/judgements/2026-10-20-retro-full-record.md](90-agent/judgements/2026-10-20-retro-full-record.md) — *judged 2026-10-20, fable* |
| Brief: split the retro — land reviews this session, a skill reviews all of them? | [90-agent/judgements/2026-10-20-retro-land-vs-skill.md](90-agent/judgements/2026-10-20-retro-land-vs-skill.md) — *judged 2026-10-20, fable* |
| Brief: Pane 能不能像 Claude Code 官方 UI 一樣列出 background task | [90-agent/judgements/2026-10-20-pane-bg-list.md](90-agent/judgements/2026-10-20-pane-bg-list.md) — *judged 2026-10-20, fable* |
| 判官題目：land 的結案順序要不要改成「紀錄寫完才結案」 | [90-agent/judgements/2026-10-21-land-close-order.md](90-agent/judgements/2026-10-21-land-close-order.md) — *judged 2026-10-21, fable* |
| 判官題目：await.js 要不要直接印出去掉 CRLF 的 gate 區塊 | [90-agent/judgements/2026-10-21-await-gate-crlf.md](90-agent/judgements/2026-10-21-await-gate-crlf.md) — *judged 2026-10-21, fable* |
| Brief — why does the plan stage take 40+ minutes, and would one brain + parallel plan writers be faster? | [90-agent/judgements/2026-10-21-plan-stage-duration.md](90-agent/judgements/2026-10-21-plan-stage-duration.md) — *judged 2026-10-21, fable* |
| Brief — should every stage run as a brain with a curated context carried from the stages before it, so agents stop re… | [90-agent/judgements/2026-10-21-stage-context-carry.md](90-agent/judgements/2026-10-21-stage-context-carry.md) — *judged 2026-10-21, fable* |
| Brief: why did this land take so long, and what does the main session miss? | [90-agent/judgements/2026-10-21-land-slow.md](90-agent/judgements/2026-10-21-land-slow.md) — *judged 2026-10-21, fable* |
| Brief: why do plan- and build-stage agents sometimes stop unexpectedly? | [90-agent/judgements/2026-10-22-stage-agent-pause.md](90-agent/judgements/2026-10-22-stage-agent-pause.md) — *judged 2026-10-22, fable* |
| 判官題：station 遠端的推播通知，該不該繼續用第三方 ntfy.sh？ | [90-agent/judgements/2026-10-22-notify-channel.md](90-agent/judgements/2026-10-22-notify-channel.md) — *judged 2026-10-22, fable* |
| 判官題：station 手機頁 /m 接上語音輸入，照 VoiceLedger 的概念該怎麼做？通知可以延後 | [90-agent/judgements/2026-10-22-phone-voice-input.md](90-agent/judgements/2026-10-22-phone-voice-input.md) — *judged 2026-10-22, fable* |
| 判官題：另一個 session 在產口語化簡報，為什麼沒有主動派 fankeel-writer？是定義切得不夠清楚嗎 | [90-agent/judgements/2026-10-22-writer-dispatch.md](90-agent/judgements/2026-10-22-writer-dispatch.md) — *judged 2026-10-22, fable* |
| 判官題：除了 Tailscale，手機連 station 還該支援哪些方式？要不要做快速設定 | [90-agent/judgements/2026-10-22-phone-reach.md](90-agent/judgements/2026-10-22-phone-reach.md) — *judged 2026-10-22, fable* |
| Brief: tune requests the session never receives | [90-agent/judgements/2026-10-22-tune-queue-unreceived.md](90-agent/judgements/2026-10-22-tune-queue-unreceived.md) — *judged 2026-10-22, fable* |
| Brief 24 — graphify (knowledge graph for coding agents): is it useful to FanKeel? | [90-agent/judgements/2026-10-22-graphify-knowledge-graph.md](90-agent/judgements/2026-10-22-graphify-knowledge-graph.md) — *judged 2026-10-22, fable* |
| Brief 25 — graphify: actually run it on real FanKeel questions and say if it is useful | [90-agent/judgements/2026-10-22-graphify-run-it.md](90-agent/judgements/2026-10-22-graphify-run-it.md) — *judged 2026-10-22, fable* |
| Brief 26 — Understand-Anything: is it useful to FanKeel? (analyse, then plan a real run) | [90-agent/judgements/2026-10-22-understand-anything.md](90-agent/judgements/2026-10-22-understand-anything.md) — *judged 2026-10-22, fable* |
| Brief 27 — Ponytail 4.9.0 → 5.3.2: what changed, how it compares to FanKeel's workflow, and what to borrow | [90-agent/judgements/2026-10-22-ponytail-5-diff.md](90-agent/judgements/2026-10-22-ponytail-5-diff.md) — *judged 2026-10-22, fable* |
| Brief 28 — i-have-adhd: is it useful to fankeel-explain's output? | [90-agent/judgements/2026-10-22-i-have-adhd-explain.md](90-agent/judgements/2026-10-22-i-have-adhd-explain.md) — *judged 2026-10-22, fable* |
| Brief: station loading skeletons, and the station's stack going forward | [90-agent/judgements/2026-10-23-station-skeleton-stack.md](90-agent/judgements/2026-10-23-station-skeleton-stack.md) — *judged 2026-10-23, fable* |
| 31 — Desktop 的勾選清單：原理、CLI 為何沒有、stage 能不能借它拆得更細 | [90-agent/judgements/2026-10-25-host-task-list-stages.md](90-agent/judgements/2026-10-25-host-task-list-stages.md) — *judged 2026-10-25, fable* |
| 30 — 前端修改為何沒有自動跑渲染 reviewer | [90-agent/judgements/2026-10-25-render-review-auto.md](90-agent/judgements/2026-10-25-render-review-auto.md) — *judged 2026-10-25, fable* |
| Brief 32 — Ply / Beautiful Mermaid / official Mermaid vs our Chartroom: what should fankeel draw diagrams with? | [90-agent/judgements/2026-10-25-mermaid-renderers-vs-chartroom.md](90-agent/judgements/2026-10-25-mermaid-renderers-vs-chartroom.md) — *judged 2026-10-25, fable* |
| Brief 33 — 主訊息下那張勾選清單是 plan 嗎？stage 自己拆 plan 的事，我們控制得了嗎？ | [90-agent/judgements/2026-10-25-desktop-list-vs-build-plan.md](90-agent/judgements/2026-10-25-desktop-list-vs-build-plan.md) — *judged 2026-10-25, fable* |
| 判官題：先把第三方通知（ntfy.sh）從 fankeel 拔掉，改記成 watch 狀態的 TODO，之後再做回來？ | [90-agent/judgements/2026-10-26-remove-ntfy.md](90-agent/judgements/2026-10-26-remove-ntfy.md) — *judged 2026-10-26, fable* |
| 判官題：station 抓得到 Claude Desktop／Remote Control 的「所有」session 嗎？ | [90-agent/judgements/2026-10-26-station-desktop-rc-sessions.md](90-agent/judgements/2026-10-26-station-desktop-rc-sessions.md) — *judged 2026-10-26, fable* |
| Brief 36 — archify vs our Chartroom: adopt, borrow, or ignore? | [90-agent/judgements/2026-10-26-archify-vs-chartroom.md](90-agent/judgements/2026-10-26-archify-vs-chartroom.md) — *judged 2026-10-26, fable* |
| Brief 37 — multica-ai/andrej-karpathy-skills vs fankeel's skills: have we compared deeply, and what should we take? | [90-agent/judgements/2026-10-26-karpathy-skills.md](90-agent/judgements/2026-10-26-karpathy-skills.md) — *judged 2026-10-26, fable* |
| Brief 38 — Which plugins and skills do recent sessions actually use, and which can go? | [90-agent/judgements/2026-10-26-skill-usage-trim.md](90-agent/judgements/2026-10-26-skill-usage-trim.md) — *judged 2026-10-26, fable* |
| Ask 1 — 週報 skill：形狀與落點分析 | [90-agent/judgements/2026-10-27-weekly-report-skill.md](90-agent/judgements/2026-10-27-weekly-report-skill.md) — *judged 2026-10-27, fable* |
| Brief 39 — gitdiagram's picture of fankeel vs our own design: where is the gap, and what do we do about it? | [90-agent/judgements/2026-10-27-gitdiagram-vs-design.md](90-agent/judgements/2026-10-27-gitdiagram-vs-design.md) — *judged 2026-10-27, fable* |
| Brief 40 — Alibaba's OCR (open code review) vs fankeel-reviewer: is anything worth taking? | [90-agent/judgements/2026-10-27-ocr-reviewer.md](90-agent/judgements/2026-10-27-ocr-reviewer.md) — *judged 2026-10-27, fable* |
| Brief — one phone, three PCs, one tailnet | [90-agent/judgements/2026-10-27-one-phone-three-pcs.md](90-agent/judgements/2026-10-27-one-phone-three-pcs.md) — *judged 2026-10-27, fable* |
| Brief 42 — Uncle Bob's "don't read, measure hard": what should fankeel take? | [90-agent/judgements/2026-10-28-uncle-bob-measure-not-read.md](90-agent/judgements/2026-10-28-uncle-bob-measure-not-read.md) — *judged 2026-10-28, fable* |
| 43 — writer 有沒有照「語意斷句」寫？要不要把這套規則放進 fankeel？ | [90-agent/judgements/2026-10-28-writer-segmentation-rules.md](90-agent/judgements/2026-10-28-writer-segmentation-rules.md) — *judged 2026-10-28, fable* |
| 問題 | [90-agent/judgements/2026-10-29-gate-question-custom.md](90-agent/judgements/2026-10-29-gate-question-custom.md) — *judged 2026-10-29, fable* |
| Brief: can the button style shown in the Claude desktop pane be changed? | [90-agent/judgements/2026-10-29-desktop-pane-button-style.md](90-agent/judgements/2026-10-29-desktop-pane-button-style.md) — *judged 2026-10-29, fable* |
| Brief 44 — Anthropic's internal AI code-review practice: what should fankeel take? | [90-agent/judgements/2026-10-29-anthropic-review-practice.md](90-agent/judgements/2026-10-29-anthropic-review-practice.md) — *judged 2026-10-29, fable* |
| Brief 45 — should fankeel support CI/CD or a Gitea nightly build? | [90-agent/judgements/2026-10-29-ci-cd-nightly.md](90-agent/judgements/2026-10-29-ci-cd-nightly.md) — *judged 2026-10-29, fable* |
| 判官要和人類確認時，/fankeel-ask 該怎麼設計 | [90-agent/judgements/2026-10-30-judge-asks-human.md](90-agent/judgements/2026-10-30-judge-asks-human.md) — *judged 2026-10-30, fable* |
| Brief 46 — verify 回跳 build：小修正為什麼不就地修完 | [90-agent/judgements/2026-10-31-verify-bounce-small-fix.md](90-agent/judgements/2026-10-31-verify-bounce-small-fix.md) — *judged 2026-10-31, fable* |
| 判官題：多人協作時，進行中的 session 狀態要不要進共用層 | [90-agent/judgements/2026-11-01-shared-session-state.md](90-agent/judgements/2026-11-01-shared-session-state.md) — *judged 2026-11-01, fable* |
| Brief 1 — kg-into-fankeel | [90-agent/judgements/2026-11-01-kg-into-fankeel.md](90-agent/judgements/2026-11-01-kg-into-fankeel.md) — *judged 2026-11-01, fable* |
| Brief 47 — vercel-labs/agent-desktop: is it any use to fankeel? | [90-agent/judgements/2026-11-01-agent-desktop.md](90-agent/judgements/2026-11-01-agent-desktop.md) — *judged 2026-11-01, fable* |
| 48 — Claude Code 2.1.316：哪些對 fankeel 有用；ultrathink 能不能帶進 ask skill | [90-agent/judgements/2026-11-02-cc-2-1-316.md](90-agent/judgements/2026-11-02-cc-2-1-316.md) — *judged 2026-11-02, fable* |
| Brief 48 — googleapis/mcp-toolbox: useful to fankeel's workflow when a project has a database? | [90-agent/judgements/2026-11-02-mcp-toolbox-db.md](90-agent/judgements/2026-11-02-mcp-toolbox-db.md) — *judged 2026-11-02, fable* |
| 49 — Claude Code 2.1.300～2.1.316 更新日誌：fankeel 還能參考哪些 | [90-agent/judgements/2026-11-02-cc-2-1-300-316.md](90-agent/judgements/2026-11-02-cc-2-1-300-316.md) — *judged 2026-11-02, fable* |
| Brief: a video's account of pstack — what it adds beyond the 10-18 judgement, and what fankeel should take now | [90-agent/judgements/2026-11-02-pstack-video-summary.md](90-agent/judgements/2026-11-02-pstack-video-summary.md) — *judged 2026-11-02, fable* |
| 問題 | [90-agent/judgements/2026-11-02-closed-task-zip.md](90-agent/judgements/2026-11-02-closed-task-zip.md) — *judged 2026-11-02, fable* |
| Brief 51 — 「PACE 原創工作流 v1」（軟式生活 AI 工作流專案包）vs fankeel：她的工作流怎麼運作、和我們差在哪、該不該借什麼 | [90-agent/judgements/2026-11-03-pace-workflow-vs-fankeel.md](90-agent/judgements/2026-11-03-pace-workflow-vs-fankeel.md) — *judged 2026-11-03, fable* |
| Brief 52 — 把 fankeel 的前端設計做成「SaaS 平台用」的工作流，從 survey 就理解使用者 | [90-agent/judgements/2026-11-03-saas-design-workflow.md](90-agent/judgements/2026-11-03-saas-design-workflow.md) — *judged 2026-11-03, fable* |
| Brief 53 — 審查「使用者地圖」設計：這樣設計好不好，哪裡會壞、哪裡多做、哪裡漏了 | [90-agent/judgements/2026-11-03-saas-design-review.md](90-agent/judgements/2026-11-03-saas-design-review.md) — *judged 2026-11-03, fable* |
| 判官 brief 54：mockup 規則會不會被「框架」綁住，擋住大規模流程重構 | [90-agent/judgements/2026-11-03-mockup-framework-lockin.md](90-agent/judgements/2026-11-03-mockup-framework-lockin.md) — *judged 2026-11-03, fable* |
| Does the station's price table match Claude's current published prices? | [90-agent/judgements/2026-11-03-station-prices.md](90-agent/judgements/2026-11-03-station-prices.md) — *judged 2026-11-03, fable* |
| Brief 1 — cache read 是否吃 Claude 訂閱額度？兩邊 token 比例為何差 15–30 倍？ | [90-agent/judgements/2026-11-03-cache-read-quota.md](90-agent/judgements/2026-11-03-cache-read-quota.md) — *judged 2026-11-03, fable* |
| Can the suite run faster by parallelising to the user's CPU count — and what TODO entry should record it? | [90-agent/judgements/2026-11-03-suite-parallel.md](90-agent/judgements/2026-11-03-suite-parallel.md) — *judged 2026-11-03, fable* |
| 判官 brief：Open Design 比對的六條，怎麼設計進 FanKeel | [90-agent/judgements/2026-11-04-od-design-checks.md](90-agent/judgements/2026-11-04-od-design-checks.md) — *judged 2026-11-04, fable* |
| 判官 brief 1：大量技術文件掃描／比對時，FanKeel 怎麼省額度又不掉品質 | [90-agent/judgements/2026-11-04-tech-doc-compare.md](90-agent/judgements/2026-11-04-tech-doc-compare.md) — *judged 2026-11-04, fable* |
| 判官 brief 1：unverified／unextractable 門檻與 VLM 補頁條件放哪裡 | [90-agent/judgements/2026-11-04-ocr-threshold-home.md](90-agent/judgements/2026-11-04-ocr-threshold-home.md) — *judged 2026-11-04, fable* |
| Brief 55 — 71 個前端設計 skill 大統整：每個實際在做什麼、相似的放一起比差異 | [90-agent/judgements/2026-11-04-design-skills-survey.md](90-agent/judgements/2026-11-04-design-skills-survey.md) — *judged 2026-11-04, fable* |
| Brief: verify an outside review of fankeel, draw its injection path, and judge a pstack-style "mode + free compositio… | [90-agent/judgements/2026-11-04-review-findings-pstack-compose.md](90-agent/judgements/2026-11-04-review-findings-pstack-compose.md) — *judged 2026-11-04, fable* |
| Brief: 三個任務的 skill 瘦身，有沒有刪到 fankeel 的核心概念？刪了什麼、會不會出問題？ | [90-agent/judgements/2026-11-04-slim-core-concepts.md](90-agent/judgements/2026-11-04-slim-core-concepts.md) — *judged 2026-11-04, fable* |
| 判官 brief：評價最近幾個 FanKeel 優化 session（半成品） | [90-agent/judgements/2026-11-05-recent-optimizations-review.md](90-agent/judgements/2026-11-05-recent-optimizations-review.md) — *judged 2026-11-05, fable* |
| 判官 brief：六個 FanKeel 優化 session 重判（帶使用者對上一份判決的回答） | [90-agent/judgements/2026-11-05-recent-optimizations-rejudge.md](90-agent/judgements/2026-11-05-recent-optimizations-rejudge.md) — *judged 2026-11-05, fable* |
| Brief 57 — Recent changes, then: is the "graphify vs FanKeel input" analysis right? | [90-agent/judgements/2026-11-05-recent-changes-and-input-shape.md](90-agent/judgements/2026-11-05-recent-changes-and-input-shape.md) — *judged 2026-11-05, fable* |
| Brief 58 — Should a script write the `json gate` block instead of the stage agent? | [90-agent/judgements/2026-11-05-gate-json-by-script.md](90-agent/judgements/2026-11-05-gate-json-by-script.md) — *judged 2026-11-05, fable* |
| 59 — 自己做一個「人與 AI 溝通用」的圖渲染引擎，可行嗎、怎麼避免重疊 | [90-agent/judgements/2026-11-05-own-diagram-engine.md](90-agent/judgements/2026-11-05-own-diagram-engine.md) — *judged 2026-11-05, fable* |
| 60 — fankeel 自有圖語法＋Mermaid 轉換器＋自家渲染／編輯：怎麼設計 | [90-agent/judgements/2026-11-05-own-diagram-syntax.md](90-agent/judgements/2026-11-05-own-diagram-syntax.md) — *judged 2026-11-05, fable* |
| Brief 61 — How do we know the skill slim kept quality; what stops an unattended run; how to review a task that ended … | [90-agent/judgements/2026-11-05-slim-quality-away-stops-review.md](90-agent/judgements/2026-11-05-slim-quality-away-stops-review.md) — *judged 2026-11-05, fable* |
| 判官 brief：retro-all 產生的 15 則 decision TODO | [90-agent/judgements/2026-11-06-retro-all-decision-todos.md](90-agent/judgements/2026-11-06-retro-all-decision-todos.md) — *judged 2026-11-06, fable* |
| Brief — 主控 session 的 hook 注入量與 skill 內容，哪些該砍 | [90-agent/judgements/2026-11-06-hook-volume.md](90-agent/judgements/2026-11-06-hook-volume.md) — *judged 2026-11-06, fable* |
| Brief — 規則該注入給誰：主 session（controller）還是 brain | [90-agent/judgements/2026-11-06-controller-vs-brain.md](90-agent/judgements/2026-11-06-controller-vs-brain.md) — *judged 2026-11-06, fable* |
| Ask 1 — 這個 repo 的 git workflow 該怎麼設計得更好（含讓 Claude agent 自己開分支／PR） | [90-agent/judgements/2026-11-06-git-workflow.md](90-agent/judgements/2026-11-06-git-workflow.md) — *judged 2026-11-06, fable* |
| 近期任務開這麼多 agent，划算嗎？要不要限制數量？ | [90-agent/judgements/2026-11-08-agent-fanout-worth.md](90-agent/judgements/2026-11-08-agent-fanout-worth.md) — *judged 2026-11-08, fable* |
| Brief 62 — Zed 的 Delta（取代 PR 的多人＋agent 協作平台）vs fankeel：差在哪、Zed 家產品有什麼值得 fankeel 借鏡 | [90-agent/judgements/2026-11-08-zed-delta-vs-fankeel.md](90-agent/judgements/2026-11-08-zed-delta-vs-fankeel.md) — *judged 2026-11-08, fable* |
| 62 — 兩篇「野心」文章裡，fankeel 有什麼值得借 | [90-agent/judgements/2026-11-08-ambition-articles-borrow.md](90-agent/judgements/2026-11-08-ambition-articles-borrow.md) — *judged 2026-11-08, fable* |
| Brief 63 — 整個專案連 session、設計過程一起跨機遷移，怎麼做最好？ | [90-agent/judgements/2026-11-08-whole-project-migrate.md](90-agent/judgements/2026-11-08-whole-project-migrate.md) — *judged 2026-11-08, fable* |
| 判官提問：主 skill 與 brain brief 的壓縮是否維持品質 | [90-agent/judgements/2026-11-08-skill-brief-compress.md](90-agent/judgements/2026-11-08-skill-brief-compress.md) — *judged 2026-11-08, fable* |
| Brief 64 — 「全部遷移」＋ SynologyDriveClientBlacklist：它能不能當搬運層、要怎麼改，產出一份給那個專案的修改 prompt | [90-agent/judgements/2026-11-08-synology-blacklist-migrate.md](90-agent/judgements/2026-11-08-synology-blacklist-migrate.md) — *judged 2026-11-08, fable* |
| Brief 65 — Claude Code 的 Agent Teams，對 fankeel 的 skill 有沒有用 | [90-agent/judgements/2026-11-08-agent-teams-for-fankeel.md](90-agent/judgements/2026-11-08-agent-teams-for-fankeel.md) — *judged 2026-11-08, fable* |
| Brief 66 — DeepSeek `dsh-superagent-prototype` vs fankeel：差別在哪、深度分析、該不該借什麼 | [90-agent/judgements/2026-11-08-dsh-superagent-vs-fankeel.md](90-agent/judgements/2026-11-08-dsh-superagent-vs-fankeel.md) — *judged 2026-11-08, fable* |
| 68 — academic-humanizer 可否供 WRITER 或輸出參考 | [90-agent/judgements/2026-11-08-academic-humanizer-writer.md](90-agent/judgements/2026-11-08-academic-humanizer-writer.md) — *judged 2026-11-08, fable* |
| Brief 67 — 資料庫設計的視覺化與 DIFF：fankeel 該不該做、做成什麼樣 | [90-agent/judgements/2026-11-08-db-design-visual-diff.md](90-agent/judgements/2026-11-08-db-design-visual-diff.md) — *judged 2026-11-08, fable* |
| 判斷：@janm_ux 影片的三個 Claude 設計 skill，對 fankeel 有沒有用 | [90-agent/judgements/2026-11-08-janm-ux-design-skills.md](90-agent/judgements/2026-11-08-janm-ux-design-skills.md) — *judged 2026-11-08, fable* |
| Brief 1 — tester-army/e2e: is it better, is it faster, what is its advantage? | [90-agent/judgements/2026-11-08-tester-army-e2e.md](90-agent/judgements/2026-11-08-tester-army-e2e.md) — *judged 2026-11-08, fable* |
| 1 — @uxerflow 的影片，哪些能提升 fankeel 的使用者體驗 | [90-agent/judgements/2026-11-08-uxerflow-ux.md](90-agent/judgements/2026-11-08-uxerflow-ux.md) — *judged 2026-11-08, fable* |
| 1 — @ux_snacks 深度提取，到底還能多拿多少 | [90-agent/judgements/2026-11-08-ux-snacks-deep-extract.md](90-agent/judgements/2026-11-08-ux-snacks-deep-extract.md) — *judged 2026-11-08, fable* |
| 2 — @uxerflow 的作品，能怎麼強化 fankeel 的前端設計能力 | [90-agent/judgements/2026-11-09-uxerflow-frontend.md](90-agent/judgements/2026-11-09-uxerflow-frontend.md) — *judged 2026-11-09, fable* |
| 2 — @ux_snacks 守則怎麼變成 fankeel 的前端設計能力 | [90-agent/judgements/2026-11-09-ux-snacks-design-capability.md](90-agent/judgements/2026-11-09-ux-snacks-design-capability.md) — *judged 2026-11-09, fable* |
| Brief 2 — Windows native, fewer development tools: the final pick on e2e, and which browser tools to keep | [90-agent/judgements/2026-11-09-fewer-dev-tools.md](90-agent/judgements/2026-11-09-fewer-dev-tools.md) — *judged 2026-11-09, fable* |
| 1 — @ux_dose 的 100 篇圖文，fankeel 的介面最該先採用什麼 | [90-agent/judgements/2026-11-09-ux-dose-extract.md](90-agent/judgements/2026-11-09-ux-dose-extract.md) — *judged 2026-11-09, fable* |
| Brief 69 — FANKEEL 能不能全部由 AI 管理、評估 | [90-agent/judgements/2026-11-09-ai-manage-all-fankeel.md](90-agent/judgements/2026-11-09-ai-manage-all-fankeel.md) — *judged 2026-11-09, fable* |
| 70 — fankeel 能不能叫 Fable 5.2，以及 Opus 5.5 是否該換回 Opus 4.6 | [90-agent/judgements/2026-11-09-fable-52-opus-nerf.md](90-agent/judgements/2026-11-09-fable-52-opus-nerf.md) — *judged 2026-11-09, fable 5.1* |
| 1 — 近期並行 session 為什麼互撞、變卡，fankeel 該先補什麼（含自動通知） | [90-agent/judgements/2026-11-09-parallel-session-contention.md](90-agent/judgements/2026-11-09-parallel-session-contention.md) — *judged 2026-11-09, fable* |
| 2 — 等鄰居的 session 為什麼沒人叫醒，fankeel 該怎麼讓它自己接著跑 | [90-agent/judgements/2026-11-09-neighbour-wait-no-wake.md](90-agent/judgements/2026-11-09-neighbour-wait-no-wake.md) — *judged 2026-11-09, fable* |
| 1 — 三個 TikTok UX 帳號的萃取怎麼統整、依專案性質分門別類，impeccable 有什麼可借 | [90-agent/judgements/2026-11-10-tiktok-ux-by-project-type.md](90-agent/judgements/2026-11-10-tiktok-ux-by-project-type.md) — *judged 2026-11-10, fable 5.2* |
| 71 — agent-shell-residue | [90-agent/judgements/2026-11-10-agent-shell-residue.md](90-agent/judgements/2026-11-10-agent-shell-residue.md) — *judged 2026-11-10, fable 5.2* |
| 72 — 兩場「AI 輔助軟體工程／SDLC」講座：重點全整理，與 fankeel 比較，該借什麼、不要什麼 | [90-agent/judgements/2026-11-10-sdlc-lectures-vs-fankeel.md](90-agent/judgements/2026-11-10-sdlc-lectures-vs-fankeel.md) — *judged 2026-11-10, fable 5.2* |
| 73 — 第二輪：使用者說「自己翻不到，都靠 fankeel-ask 去找當初為什麼」，pick 要不要改 | [90-agent/judgements/2026-11-10-sdlc-lectures-rejudge.md](90-agent/judgements/2026-11-10-sdlc-lectures-rejudge.md) — *judged 2026-11-10, fable 5.2* |
| 74 — 兩段外部 prompt（隱性狀態機、session 工具呼叫計時）對 fankeel 值不值得收 | [90-agent/judgements/2026-11-10-state-machines-time-waste.md](90-agent/judgements/2026-11-10-state-machines-time-waste.md) — *judged 2026-11-10, fable 5.2* |
| 75 — 第二輪：verify 退回 build 時已預答仍被問，與 --waits 要不要常駐 | [90-agent/judgements/2026-11-10-state-machines-time-waste-rejudge.md](90-agent/judgements/2026-11-10-state-machines-time-waste-rejudge.md) — *judged 2026-11-10, fable 5.2* |
| 76 — anthropics/skills 官方 skill 庫裡有什麼值得 fankeel 借 | [90-agent/judgements/2026-11-10-anthropics-skills-borrow.md](90-agent/judgements/2026-11-10-anthropics-skills-borrow.md) — *judged 2026-11-10, fable 5.2* |
| 76 — agent 寫檔不管路徑：要不要、怎麼定規則 | [90-agent/judgements/2026-11-10-agent-write-path-rules.md](90-agent/judgements/2026-11-10-agent-write-path-rules.md) — *judged 2026-11-10, fable 5.2* |
| 77 — homelab-diagram 那種精緻度，我們的架構圖做得到嗎 | [90-agent/judgements/2026-11-10-homelab-diagram-polish.md](90-agent/judgements/2026-11-10-homelab-diagram-polish.md) — *judged 2026-11-10, fable 5.2* |
| 78 — 第二輪：三種精緻都要、圖示找可引用的、暗色也要 | [90-agent/judgements/2026-11-10-homelab-diagram-polish-rejudge.md](90-agent/judgements/2026-11-10-homelab-diagram-polish-rejudge.md) — *judged 2026-11-10, fable 5.2* |
| 79 — 第三輪：品牌圖示能不能自己用 SVG 畫 | [90-agent/judgements/2026-11-10-self-drawn-brand-icons.md](90-agent/judgements/2026-11-10-self-drawn-brand-icons.md) — *judged 2026-11-10, fable 5.2* |
| 81 — land 收工時要不要自動強制關閉 agent 殘留的東西 | [90-agent/judgements/2026-11-10-land-close-agent-residue.md](90-agent/judgements/2026-11-10-land-close-agent-residue.md) — *judged 2026-11-10, fable 5.2* |
| 80 — agent 為何超過 350k、fable 判官為何到 500k，該不該拆更細或多輪 ask | [90-agent/judgements/2026-11-11-agent-token-cost.md](90-agent/judgements/2026-11-11-agent-token-cost.md) — *judged 2026-11-11, fable 5.2* |
| 80 — 近期 session 為什麼額度燒得特別快 | [90-agent/judgements/2026-11-11-recent-quota-burn.md](90-agent/judgements/2026-11-11-recent-quota-burn.md) — *judged 2026-11-11, fable 5.2* |
| 81 — stage.agents 要不要把其餘各站也交給站 agent | [90-agent/judgements/2026-11-11-stage-agents-all.md](90-agent/judgements/2026-11-11-stage-agents-all.md) — *judged 2026-11-11, fable 5.2* |
| record: docs/90-agent/judgements/2026-11-11-stage-agents-all.md | [90-agent/judgements/2026-11-11-design-stage-agent-redesign.md](90-agent/judgements/2026-11-11-design-stage-agent-redesign.md) — *judged 2026-11-11, fable 5.2* |
| 1 — Pane 為何對執行中的 survey stage agent 顯示 `? · ?`，結束後才顯示 model 與 effort | [90-agent/judgements/2026-11-11-pane-agent-model-unknown.md](90-agent/judgements/2026-11-11-pane-agent-model-unknown.md) — *judged 2026-11-11, fable 5.2* |
| 判官 brief：攔截盤點與「plan 後全部預答」的工作流 | [90-agent/judgements/2026-11-11-intercept-ledger-flow.md](90-agent/judgements/2026-11-11-intercept-ledger-flow.md) — *judged 2026-11-11, fable 5.2* |
| 判官 brief：可追溯的任務歷程與收工的「完結任務卡」 | [90-agent/judgements/2026-11-11-task-closing-card.md](90-agent/judgements/2026-11-11-task-closing-card.md) — *judged 2026-11-11, fable 5.2* |
| 83 — 主控要不要從 Opus 5.5 改成 Fable 5.2（effort medium），花費會高多少 | [90-agent/judgements/2026-11-12-controller-fable-medium-cost.md](90-agent/judgements/2026-11-12-controller-fable-medium-cost.md) — *judged 2026-11-12, fable 5.2* |
| 84 — 調查漏模組、設計不想使用者：問題出在哪個模型或哪條規則，該改什麼 | [90-agent/judgements/2026-11-12-design-ux-thinking-weak.md](90-agent/judgements/2026-11-12-design-ux-thinking-weak.md) — *judged 2026-11-12, fable 5.2* |
| 85 — survey 漏模組：量漏、鄰居對帳、分站裁切、survey 改 opus 怎麼選 | [90-agent/judgements/2026-11-12-survey-module-miss.md](90-agent/judgements/2026-11-12-survey-module-miss.md) — *judged 2026-11-12, fable 5.2* |
| 判官 brief 1：為什麼 gate 的 AskUserQuestion 還是被退，怎樣讓 model 一次寫對 | [90-agent/judgements/2026-11-13-gate-first-try.md](90-agent/judgements/2026-11-13-gate-first-try.md) — *judged 2026-11-13, fable 5.2* |
| 87 — 多個 session 同時開在同一個專案、各問不同事，還會撞檔嗎？能自動化嗎？ | [90-agent/judgements/2026-11-13-parallel-sessions-collide.md](90-agent/judgements/2026-11-13-parallel-sessions-collide.md) — *judged 2026-11-13, fable 5.2* |
| 86 — trovara-session-stall | [90-agent/judgements/2026-11-13-trovara-session-stall.md](90-agent/judgements/2026-11-13-trovara-session-stall.md) — *judged 2026-11-13, fable 5.2* |
| record: docs/90-agent/judgements/2026-11-13-parallel-sessions-collide.md | [90-agent/judgements/2026-11-13-parallel-sessions-overlap.md](90-agent/judgements/2026-11-13-parallel-sessions-overlap.md) — *judged 2026-11-13, fable 5.2* |
| 1 — 對標 zazencodes 軟體工廠 V2：fankeel 的前端 design（mockup）與 review 該學什麼 | [90-agent/judgements/2026-11-13-factory-v2-design-review.md](90-agent/judgements/2026-11-13-factory-v2-design-review.md) — *judged 2026-11-13, fable 5.2* |
| Brief 89 — 影片裡的五個 GitHub repo：哪些對 fankeel 有用？ | [90-agent/judgements/2026-11-13-video-five-repos.md](90-agent/judgements/2026-11-13-video-five-repos.md) — *judged 2026-11-13, fable 5.2* |
| 1 — AI Engineer Code Summit 2026：哪些做法 fankeel 該借、哪些已經有、哪些不該碰 | [90-agent/judgements/2026-11-13-ai-engineer-summit-2026.md](90-agent/judgements/2026-11-13-ai-engineer-summit-2026.md) — *judged 2026-11-13, fable 5.2* |
| 2 — 前端完整性從 design 帶到 build：四個方向深挖與 plan 寫不寫 user flow | [90-agent/judgements/2026-11-13-frontend-completeness-chain.md](90-agent/judgements/2026-11-13-frontend-completeness-chain.md) — *judged 2026-11-13, fable 5.2* |
| Brief 91 — 分析過的外部 repo，要不要一張「哪個、何時、結論」的索引？ | [90-agent/judgements/2026-11-13-analysed-repos-index.md](90-agent/judgements/2026-11-13-analysed-repos-index.md) — *judged 2026-11-13, fable 5.2* |
| Ask 1 — Home Repo 模式對 fankeel：哪些已經有、哪些值得借、哪些不要 | [90-agent/judgements/2026-11-13-home-repo-pattern.md](90-agent/judgements/2026-11-13-home-repo-pattern.md) — *judged 2026-11-13, fable 5.2* |
| record: docs/90-agent/judgements/2026-11-13-home-repo-pattern.md | [90-agent/judgements/2026-11-13-home-repo-followup.md](90-agent/judgements/2026-11-13-home-repo-followup.md) — *judged 2026-11-13, fable 5.2* |
| record: docs/90-agent/judgements/2026-11-13-analysed-repos-index.md | [90-agent/judgements/2026-11-13-analysed-sources-index.md](90-agent/judgements/2026-11-13-analysed-sources-index.md) — *judged 2026-11-13, fable 5.2* |
| 90 — playwright-alternatives | [90-agent/judgements/2026-11-13-playwright-alternatives.md](90-agent/judgements/2026-11-13-playwright-alternatives.md) — *judged 2026-11-13, fable 5.2* |
| 93 — Plan→Build gate 看起來卡住，為什麼 | [90-agent/judgements/2026-11-14-plan-gate-stuck.md](90-agent/judgements/2026-11-14-plan-gate-stuck.md) — *judged 2026-11-14, fable 5.2* |
| 判官 brief 1：網路上「讓 AI 說人話」的輸出規則，找 10–20 種並排比較 | [90-agent/judgements/2026-11-15-plain-output-rules-compare.md](90-agent/judgements/2026-11-15-plain-output-rules-compare.md) — *judged 2026-11-15, fable 5.2* |
| 判官 brief 2：使用者決定先保留現在的寫法，之後再比——TODO 該怎麼寫 | [90-agent/judgements/2026-11-15-plain-output-rules-defer.md](90-agent/judgements/2026-11-15-plain-output-rules-defer.md) — *judged 2026-11-15, fable 5.2* |
| 95 — 設了 away／交棒之後，session 為什麼還是自己停下？怎樣讓它跑完又不掉品質 | [90-agent/judgements/2026-11-15-away-handover-self-stop.md](90-agent/judgements/2026-11-15-away-handover-self-stop.md) — *judged 2026-11-15, fable 5.2* |
| 平行化之後，拆解得好不好、品質有沒有掉、成本是升還是降 | [90-agent/judgements/2026-11-15-parallel-split-quality-cost.md](90-agent/judgements/2026-11-15-parallel-split-quality-cost.md) — *judged 2026-11-15, fable 5.2* |
| 96 — Trovara 的分支管理暴露了 fankeel skill 哪些缺陷 | [90-agent/judgements/2026-11-15-trovara-branch-skill-gaps.md](90-agent/judgements/2026-11-15-trovara-branch-skill-gaps.md) — *judged 2026-11-15, fable 5.2* |
| 97 — Lauren Tan〈All Code Is Slop (Except Mine)〉：深度分析他的做法，並設計 fankeel 該取的那一件 | [90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md](90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md) — *judged 2026-11-15, fable 5.2* |
| 98 — 重問：Lauren Tan〈All Code Is Slop〉每任務檢查聯鎖，帶使用者的回答與影片原檔 | [90-agent/judgements/2026-11-15-all-code-is-slop-rejudge.md](90-agent/judgements/2026-11-15-all-code-is-slop-rejudge.md) — *judged 2026-11-15, fable 5.2* |
| 兩個交棒的 session 為什麼都停在 land | [90-agent/judgements/2026-11-16-handover-land-stall.md](90-agent/judgements/2026-11-16-handover-land-stall.md) — *judged 2026-11-16, fable 5.2* |
| 交棒後 land 的 merge：照「人 > profile > 交棒預答 > hook 預設」怎麼改 | [90-agent/judgements/2026-11-16-handover-profile-priority.md](90-agent/judgements/2026-11-16-handover-profile-priority.md) — *judged 2026-11-16, fable 5.2* |
| 交棒任務併完、測過就清掉 worktree 與分支：清掉後怎麼保證還查得到 | [90-agent/judgements/2026-11-16-handover-cleanup-lookback.md](90-agent/judgements/2026-11-16-handover-cleanup-lookback.md) — *judged 2026-11-16, fable 5.2* |
| Brief: plan 站的 planner → reviewer 為甚麼不串成 Workflow pipeline（深度評估） | [90-agent/judgements/2026-11-16-plan-planner-reviewer-workflow.md](90-agent/judgements/2026-11-16-plan-planner-reviewer-workflow.md) — *judged 2026-11-16, fable 5.2* |
| 99 — 兩個 live session 的異狀，是 fankeel 機制造成的嗎？ | [90-agent/judgements/2026-11-17-two-live-sessions-cause.md](90-agent/judgements/2026-11-17-two-live-sessions-cause.md) — *judged 2026-11-17, fable 5.2* |
| 100 — 六項修法的方向，各自對不對、先做哪些？ | [90-agent/judgements/2026-11-17-six-fixes-design.md](90-agent/judgements/2026-11-17-six-fixes-design.md) — *judged 2026-11-17, fable 5.2* |
| What do the suite's ~9000 tests actually check, and what is the next lever to make `suite.js` markedly faster — drawi… | [90-agent/judgements/2026-11-17-suite-speed.md](90-agent/judgements/2026-11-17-suite-speed.md) — *judged 2026-11-17, fable 5.2* |
| Would swapping the test runtime or framework — Bun, Vitest, Deno, or a Rust-based runner — speed up fankeel's suite m… | [90-agent/judgements/2026-11-17-suite-speed-runtime.md](90-agent/judgements/2026-11-17-suite-speed-runtime.md) — *judged 2026-11-17, fable 5.2* |
| Brief 103 — Most recent session trouble is AskUserQuestion refusals; if it is only casing, why not a script that capi… | [90-agent/judgements/2026-11-18-ask-refusal-casing-normalize.md](90-agent/judgements/2026-11-18-ask-refusal-casing-normalize.md) — *judged 2026-11-18, fable 5.2* |
| 104 — 前後對照：用什麼統計告訴使用者「裝 fankeel 之前 vs 之後」花多少 | [90-agent/judgements/2026-11-18-before-after-cost-stat.md](90-agent/judgements/2026-11-18-before-after-cost-stat.md) — *judged 2026-11-18, fable 5.2* |
| 105 — 搜尋範圍：fankeel 要不要、用哪條規則限制 agent 一次開太多檔 | [90-agent/judgements/2026-11-18-search-scope.md](90-agent/judgements/2026-11-18-search-scope.md) — *judged 2026-11-18, fable 5.2* |
| Brief — 盤點中途收到的四條使用者回饋，各該怎麼改、放進哪裡 | [90-agent/judgements/2026-11-19-patrol-user-feedback.md](90-agent/judgements/2026-11-19-patrol-user-feedback.md) — *judged 2026-11-19, fable 5.2* |
| 判官 brief — 桌面 station 的資訊架構怎麼整個重排 | [90-agent/judgements/2026-11-19-station-desktop-ia.md](90-agent/judgements/2026-11-19-station-desktop-ia.md) — *judged 2026-11-19, fable 5.2* |
| 判官 brief — station 的 profile 是「偏好設定」：它管什麼、怎麼存、怎麼改變四頁 | [90-agent/judgements/2026-11-19-station-profile-prefs.md](90-agent/judgements/2026-11-19-station-profile-prefs.md) — *judged 2026-11-19, fable* |
| 1 — design 階段該不該先問「要不要發散」，再收斂 | [90-agent/judgements/2026-11-19-design-diverge-first.md](90-agent/judgements/2026-11-19-design-diverge-first.md) — *judged 2026-11-19, fable 5.2* |
| 近 200 個 session 的平行化 × 多模型派工：成效值不值這個價 | [90-agent/judgements/2026-11-19-session-dispatch-efficacy.md](90-agent/judgements/2026-11-19-session-dispatch-efficacy.md) — *judged 2026-11-19, fable 5.2* |
| 2 — design 的「畫面入口關卡」：使用者要求每次前端工作都強制問 | [90-agent/judgements/2026-11-19-design-entry-gate.md](90-agent/judgements/2026-11-19-design-entry-gate.md) — *judged 2026-11-19, fable 5.2* |
| 3 — design 畫面關卡的定稿：題目、選項、草圖粗細 | [90-agent/judgements/2026-11-19-design-gate-wording.md](90-agent/judgements/2026-11-19-design-gate-wording.md) — *judged 2026-11-19, fable 5.2* |
| 106 — 隔壁 station 重設計 task 為什麼跑這麼久 | [90-agent/judgements/2026-11-20-neighbour-build-slow.md](90-agent/judgements/2026-11-20-neighbour-build-slow.md) — *judged 2026-11-20, fable 5.2* |
| 107 — /fankeel-ask 帶截圖提問時，圖片怎麼留存 | [90-agent/judgements/2026-11-23-ask-image-retention.md](90-agent/judgements/2026-11-23-ask-image-retention.md) — *judged 2026-11-23, fable 5.2* |
| 108 — 截圖留存重問：使用者要「每次問，或可以設定」 | [90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md](90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md) — *judged 2026-11-23, fable 5.2* |
| 109 — 為什麼 CLI session 在 plan gate 常常沒有「交棒（離開）」選項，Desktop 卻有 | [90-agent/judgements/2026-11-23-cli-plan-gate-no-handover.md](90-agent/judgements/2026-11-23-cli-plan-gate-no-handover.md) — *judged 2026-11-23, fable 5.2* |
| 110 — worktree gc 的四個開放點 | [90-agent/judgements/2026-11-24-worktree-gc-open-points.md](90-agent/judgements/2026-11-24-worktree-gc-open-points.md) — *judged 2026-11-24, fable 5.2* |
| 判官 brief：fankeel 的工作流做出來的東西沒人想用——要從哪裡改 | [90-agent/judgements/2026-11-24-workflow-users-first.md](90-agent/judgements/2026-11-24-workflow-users-first.md) — *judged 2026-11-24, fable 5.2* |
| 語意向量去重／找矛盾，對 fankeel 的工作流有沒有幫助？ | [90-agent/judgements/2026-11-25-semantic-dedup-rules.md](90-agent/judgements/2026-11-25-semantic-dedup-rules.md) — *judged 2026-11-25, fable 5.2* |
| Brief 113 — cablate/model-relay: can we use it, and what are the risks? | [90-agent/judgements/2026-11-25-model-relay-adopt-risk.md](90-agent/judgements/2026-11-25-model-relay-adopt-risk.md) — *judged 2026-11-25, fable 5.2* |
| Brief 111 — Claude Cookbook: which articles should fankeel take into its workflow? | [90-agent/judgements/2026-11-25-claude-cookbook-borrow.md](90-agent/judgements/2026-11-25-claude-cookbook-borrow.md) — *judged 2026-11-25, fable 5.2* |
| Question | [90-agent/judgements/2026-11-25-astryx-mwg-dts-architecture-diagrams.md](90-agent/judgements/2026-11-25-astryx-mwg-dts-architecture-diagrams.md) — *judged 2026-11-25, fable 5.2* |
| Brief 114 — re-judge: an opt-in, default-off way to run a few tasks on non-Claude or other-account models | [90-agent/judgements/2026-11-25-other-model-experiment.md](90-agent/judgements/2026-11-25-other-model-experiment.md) — *judged 2026-11-25, fable 5.2* |
| 115 — Lauren Tan 演講的四句口號，對照 fankeel 現在：哪幾句還沒做、該不該做 | [90-agent/judgements/2026-11-25-slop-four-slogans.md](90-agent/judgements/2026-11-25-slop-four-slogans.md) — *judged 2026-11-25, fable 5.2* |
| Brief 115 — re-judge: "other account" means other vendors' subscription CLIs (Gemini / Antigravity / Codex), not API … | [90-agent/judgements/2026-11-25-other-cli-subscription.md](90-agent/judgements/2026-11-25-other-cli-subscription.md) — *judged 2026-11-25, fable 5.2* |
| Brief 116 — re-judge: how many Antigravity/Gemini account-suspension cases are there, how easily is scripted use caug… | [90-agent/judgements/2026-11-25-agy-ban-evidence.md](90-agent/judgements/2026-11-25-agy-ban-evidence.md) — *judged 2026-11-25, fable 5.2* |
| 判官 brief：任務收工的任務卡有沒有每次產生？design skill 下一步怎麼變好？ | [90-agent/judgements/2026-11-25-design-skill-next-and-task-cards.md](90-agent/judgements/2026-11-25-design-skill-next-and-task-cards.md) — *judged 2026-11-25, fable 5.2* |
| 流程表的入口畫面怎麼接到 render.json 的頁面，以及 Pane 怎麼顯示 survey 讀了什麼、結論、下一站 | [90-agent/judgements/2026-11-25-flow-entry-route-pane-survey.md](90-agent/judgements/2026-11-25-flow-entry-route-pane-survey.md) — *judged 2026-11-25, fable 5.2* |
| MCP 2.0 四項功能我們有沒有，以及 flashwright 值不值得拿 | [90-agent/judgements/2026-11-25-mcp2-flashwright.md](90-agent/judgements/2026-11-25-mcp2-flashwright.md) — *judged 2026-11-25, fable 5.2* |
| Orca（平行 coding agent 桌面 app）對使用者「一次開好幾個對話研究很多東西」值不值得用、fankeel 該借什麼 | [90-agent/judgements/2026-11-25-orca-parallel-agents.md](90-agent/judgements/2026-11-25-orca-parallel-agents.md) — *judged 2026-11-25, fable 5.2* |
| fankeel 的架構圖要怎麼參考 diagram-design 的畫法 | [90-agent/judgements/2026-11-25-diagram-design-reference.md](90-agent/judgements/2026-11-25-diagram-design-reference.md) — *judged 2026-11-25, fable 5.2* |
| 全部 TODO 與工作流 skill 分段注入：先優化什麼，以及 station 桌面版沒好用前要不要 push | [90-agent/judgements/2026-11-26-todo-skill-injection.md](90-agent/judgements/2026-11-26-todo-skill-injection.md) — *judged 2026-11-26, fable 5.2* |
| Is pierridotite/mobile-agent-testers useful for fankeel's verification workflow, or hype — and what, if anything, is … | [90-agent/judgements/2026-11-26-mobile-agent-testers.md](90-agent/judgements/2026-11-26-mobile-agent-testers.md) — *judged 2026-11-26, fable 5.2* |
| Brief: 一篇 Threads 貼文的「5 輪重開 + spec + ADR 斷路器」，對照 fankeel 與 pstack，差距在哪、誰比較完整 | [90-agent/judgements/2026-11-26-threads-adr-restart.md](90-agent/judgements/2026-11-26-threads-adr-restart.md) — *judged 2026-11-26, fable 5.2* |
| OpenHands（自主 AI 軟體工程師）和 fankeel 工作流比一比：哪裡像、哪裡不同、fankeel 該借什麼 | [90-agent/judgements/2026-11-26-openhands-vs-fankeel.md](90-agent/judgements/2026-11-26-openhands-vs-fankeel.md) — *judged 2026-11-26, fable 5.2* |
| QMD（tobi/qmd，本機 BM25＋向量＋LLM 重排序的 markdown 搜尋 CLI/MCP）對 fankeel 有沒有用、該怎麼處理 | [90-agent/judgements/2026-11-26-qmd-local-search.md](90-agent/judgements/2026-11-26-qmd-local-search.md) — *judged 2026-11-26, fable 5.2* |
| Claude Code 2.1.317–2.1.332 裡，fankeel 該跟著更新什麼？ | [90-agent/judgements/2026-11-26-cc-2-1-317-332.md](90-agent/judgements/2026-11-26-cc-2-1-317-332.md) — *judged 2026-11-26, fable 5.2* |
| gate 要怎麼真的用圖跟使用者解釋「我們現在在做什麼」——AFFiNE 的圖表渲染器放進比較後，fankeel 採哪條路 | [90-agent/judgements/2026-11-26-gate-diagram-explain.md](90-agent/judgements/2026-11-26-gate-diagram-explain.md) — *judged 2026-11-26, fable 5.2* |
| JUSSAY 語音整合了嗎？sherpa-onnx 跟我們現在的路線差在哪、要不要換或並用 | [90-agent/judgements/2026-11-26-jussay-sherpa-onnx.md](90-agent/judgements/2026-11-26-jussay-sherpa-onnx.md) — *judged 2026-11-26, fable 5.2* |
| 帶使用者回答重判：station 桌面版任務怎麼開、TODO 收斂與注入排在哪 | [90-agent/judgements/2026-11-26-station-desktop-replan.md](90-agent/judgements/2026-11-26-station-desktop-replan.md) — *judged 2026-11-26, fable 5.2* |
| spec-kit 全面深度分析：它實際怎麼運作，fankeel 該從中拿走什麼 | [90-agent/judgements/2026-11-26-spec-kit.md](90-agent/judgements/2026-11-26-spec-kit.md) — *judged 2026-11-26, fable 5.2* |
| 1 — @designmotionhq 深度提取：提煉哪些、和以前提煉的比、怎麼按產品與場景分類注入 | [90-agent/judgements/2026-11-26-designmotionhq-extract.md](90-agent/judgements/2026-11-26-designmotionhq-extract.md) — *judged 2026-11-26, fable 5.2* |
| 只想比較：sherpa-onnx 上的模型跟 Jussay 現在用的，差在哪 | [90-agent/judgements/2026-11-26-jussay-sherpa-compare.md](90-agent/judgements/2026-11-26-jussay-sherpa-compare.md) — *judged 2026-11-26, fable 5.2* |
| 重問：三種 AFFiNE 式的圖（白板、心智圖、Mermaid 流程圖）各在哪種 gate 幫使用者看懂——拿真實 session 套進去 | [90-agent/judgements/2026-11-26-gate-diagram-explain-rejudge.md](90-agent/judgements/2026-11-26-gate-diagram-explain-rejudge.md) — *judged 2026-11-26, fable 5.2* |
| Threads @pan93412：AI 濫用 useEffect、寫不需要寫的程式 — fankeel 用不用得到？ | [90-agent/judgements/2026-11-26-threads-useeffect-taste.md](90-agent/judgements/2026-11-26-threads-useeffect-taste.md) — *judged 2026-11-26, fable 5.2* |
| 1 — 全部前端設計提煉總整：每份來源去了哪裡、design 站怎麼依場景挑規則、規則怎麼分門別類 | [90-agent/judgements/2026-11-26-design-extract-census.md](90-agent/judgements/2026-11-26-design-extract-census.md) — *judged 2026-11-26, fable 5.2* |
| 離開時，會跳權限詢問的工具呼叫要不要改成「直接拒絕、這一輪繼續」 | [90-agent/judgements/2026-11-26-away-deny-instead-of-prompting.md](90-agent/judgements/2026-11-26-away-deny-instead-of-prompting.md) — *judged 2026-11-26, fable 5.2* |
| 設計提煉裡和現有規則相反的 9 條，每條怎麼定案 | [90-agent/judgements/2026-11-26-nine-contrary-rules.md](90-agent/judgements/2026-11-26-nine-contrary-rules.md) — *judged 2026-11-26, fable 5.2* |
| 只講單一元件的設計規格，參考檔放哪、寫程式時怎麼查到 | [90-agent/judgements/2026-11-26-component-spec-home.md](90-agent/judgements/2026-11-26-component-spec-home.md) — *judged 2026-11-26, fable 5.2* |
| 「約束下沉」影片：fankeel 還有什麼沒拿、值得拿？ | [90-agent/judgements/2026-11-27-constraint-sink-video.md](90-agent/judgements/2026-11-27-constraint-sink-video.md) — *judged 2026-11-27, fable 5.2* |
| mobbin/skills 的行動設計 skill：fankeel 的 design 站該拿什麼、怎麼拿 | [90-agent/judgements/2026-11-27-mobbin-mobile-design.md](90-agent/judgements/2026-11-27-mobbin-mobile-design.md) — *judged 2026-11-27, fable 5.2* |
| 每一關 gate 不再印 md 報告路徑，只給 station gate 頁、整份報告在網頁讀，要怎麼做、gate 渲染器要補什麼？ | [90-agent/judgements/2026-11-27-gate-station-only.md](90-agent/judgements/2026-11-27-gate-station-only.md) — *judged 2026-11-27, fable 5.2* |
| Pane 右邊 tasks 分頁：survey 之後有時不顯示資料、build 進度條不見了，是哪裡壞、能不能做回來？ | [90-agent/judgements/2026-11-27-pane-build-progress.md](90-agent/judgements/2026-11-27-pane-build-progress.md) — *judged 2026-11-27, fable 5.2* |
| Pane build 進度三種擺法，實際畫出來各長怎樣、放不放得進 512px，使用者看圖再選 | [90-agent/judgements/2026-11-27-pane-build-progress-2.md](90-agent/judgements/2026-11-27-pane-build-progress-2.md) — *judged 2026-11-27, fable 5.2* |
| 前端設計該不該改成「先收集通用版型模板，再從模板調整」？ | [90-agent/judgements/2026-11-28-template-first-design.md](90-agent/judgements/2026-11-28-template-first-design.md) — *judged 2026-11-28, fable 5.2* |
| 隔壁任務 task-20261128T145612（session f04f976c）從開始到併回 main 跑了約 10 小時，時間花去哪、主因是什麼？ | [90-agent/judgements/2026-11-29-neighbour-task-slow.md](90-agent/judgements/2026-11-29-neighbour-task-slow.md) — *judged 2026-11-29, fable 5.2* |
| 注入縮減之後，怎麼確認流程沒退化？ | [90-agent/judgements/2026-11-29-inject-regression-eval.md](90-agent/judgements/2026-11-29-inject-regression-eval.md) — *judged 2026-11-29, fable 5.2* |
| 注入要先縮減，還是先做分段注入，或兩個都做？ | [90-agent/judgements/2026-11-29-inject-cut-or-segment.md](90-agent/judgements/2026-11-29-inject-cut-or-segment.md) — *judged 2026-11-29, fable 5.2* |
| 每輪注入的上限要怎麼定？ | [90-agent/judgements/2026-11-29-inject-cap.md](90-agent/judgements/2026-11-29-inject-cap.md) — *judged 2026-11-29, fable 5.2* |
| 每站每輪注入的規則，reader 的逐條判定站不站得住？ | [90-agent/judgements/2026-11-29-inject-verdicts.md](90-agent/judgements/2026-11-29-inject-verdicts.md) — *judged 2026-11-29, fable 5.2* |
| survey 站「Get the one-line ask confirmed.」刪、改寫或留？ | [90-agent/judgements/2026-11-29-inject-vague-survey-ask-confirmed.md](90-agent/judgements/2026-11-29-inject-vague-survey-ask-confirmed.md) — *judged 2026-11-29, fable 5.2* |
| verify 站「Check that what you claimed to change did change.」刪、改寫或留？ | [90-agent/judgements/2026-11-29-inject-vague-verify-claimed.md](90-agent/judgements/2026-11-29-inject-vague-verify-claimed.md) — *judged 2026-11-29, fable 5.2* |
| land 站「做了什麼: one line per thing someone can now do.」刪、改寫或留？ | [90-agent/judgements/2026-11-29-inject-vague-land-done-lines.md](90-agent/judgements/2026-11-29-inject-vague-land-done-lines.md) — *judged 2026-11-29, fable 5.2* |
| build 站「Every changed line traces to the ask. Follow local patterns; do not improve adjacent code. Remove what your o… | [90-agent/judgements/2026-11-29-inject-vague-build-traces.md](90-agent/judgements/2026-11-29-inject-vague-build-traces.md) — *judged 2026-11-29, fable 5.2* |
| survey 站「Read whatever documents this area; say if code differs.」刪、改寫或留？ | [90-agent/judgements/2026-11-29-inject-vague-survey-read-docs.md](90-agent/judgements/2026-11-29-inject-vague-survey-read-docs.md) — *judged 2026-11-29, fable 5.2* |
| design 站「Cut whatever the stated ask does not require. Reach for what is here before adding anything.」刪、改寫或留？ | [90-agent/judgements/2026-11-29-inject-vague-design-cut.md](90-agent/judgements/2026-11-29-inject-vague-design-cut.md) — *judged 2026-11-29, fable 5.2* |
| ALWAYS[2] 後半句「If rule and shape clash, the constraint wins and the shape stays.」刪、改寫或留？ | [90-agent/judgements/2026-11-29-inject-vague-always2-clash.md](90-agent/judgements/2026-11-29-inject-vague-always2-clash.md) — *judged 2026-11-29, fable 5.2* |
| 任務卡怎麼改，才能讓使用者看懂一個任務發生了什麼 | [90-agent/judgements/2026-11-29-task-card-redesign.md](90-agent/judgements/2026-11-29-task-card-redesign.md) — *judged 2026-11-29, fable 5.2* |
| Why did the other session pause again, and why do recent fankeel workflows feel so unstable? | [90-agent/judgements/2026-11-30-why-paused-unstable.md](90-agent/judgements/2026-11-30-why-paused-unstable.md) — *judged 2026-11-30, fable 5.2* |
| 另一台電腦上 /autocompact 350k 沒生效：環境變數 CLAUDE_CODE_AUTO_COMPACT_WINDOW 該不該拿掉、怎麼設才對？ | [90-agent/judgements/2026-11-30-compact-window-env.md](90-agent/judgements/2026-11-30-compact-window-env.md) — *judged 2026-11-30, fable 5.2* |
| 為什麼最近工作流很容易自己不小心停掉？ | [90-agent/judgements/2026-11-30-workflow-stops-itself.md](90-agent/judgements/2026-11-30-workflow-stops-itself.md) — *judged 2026-11-30, fable 5.2* |
| 工作流自己停掉：多數在交棒中、少數是沒接著做、極少是久等——各是哪個機制，先改哪一個？ | [90-agent/judgements/2026-11-30-handover-stops.md](90-agent/judgements/2026-11-30-handover-stops.md) — *judged 2026-11-30, fable 5.2* |
| Does modern-web-guidance's retrieval-based loading help fankeel's design stage? | [90-agent/judgements/2026-11-30-mwg-retrieval-loading.md](90-agent/judgements/2026-11-30-mwg-retrieval-loading.md) — *judged 2026-11-30, fable 5.2* |

## The five scanners

| | |
|---|---|
| `node scripts/docs-check.js` | every reference still resolves. A second to run, and the `verify` and `audit` rules call for it. |
| `node scripts/residue.js` | What is in this tree that nobody decided about: untracked and unignored, a worktree whose branch is merged and has nothing uncommitted, an environment nothing can rebuild or run, the weight of what is ignored, directories holding no files. Seven of its nine sections need git and two do not, so it answers outside a repository too. It never deletes. |
| `node scripts/docs-audit.js` | the fortnightly deep pass: what has stopped being true, and which two pages disagree. `/fankeel-audit` is the whole sweep — it runs all five of these, reads the shortlist, offers the cleanup. |
| `node scripts/memory-check.js` | reads Claude Code's own memory for this project — `<configDir>/projects/<slug>/memory/` — and fails on an index and directory that disagree, a cited path that is gone, or a `path:line` past its file's end. A `stale` entry is listed, never failed. |
| `node scripts/input-check.js` | every file loaded into every session's input — global and project `CLAUDE.md`, each project's `MEMORY.md` — largest first with bytes and estimated tokens, then what could be trimmed. Lists, never fails, never edits. |

## Roles

`.fankeel/docs.json` declares this tree. A page carries the role of the bucket it
sits in, and the table below is the whole list. Most of what this index points at
is `reference`, which means it is expected to be true right now — but the decision
record, the plans and the reports linked above are not, and reading them that way
is the mistake the roles exist to stop. [documents.md](90-agent/reference/documents.md) is where that
is explained, and it is the one thing to know before adding a page here.

| Directory | Role | May be out of date |
|---|---|---|
| `docs/` | reference | no |
| `docs/01-guide/` | reference | no |
| `docs/02-architecture/` | reference | no |
| `docs/90-agent/reference/` | reference | no |
| `docs/03-decisions/` | decision | it records what was decided then, so yes |
| `docs/90-agent/plans/` | plan | until the work lands, then it is archived |
| `docs/90-agent/reports/` | report | it is a dated snapshot |
| `docs/90-agent/reports/evidence/` | fixture | n/a — the raw output a report cites rather than a page about the system, so it is not expected in this index either |
| `docs/99-archive/` | archive | that is the point of it |
| `docs/90-agent/judgements/` | report | it is what `fankeel-judge` answered on that day, filed verbatim by `scripts/judge.js` |
| `docs/90-agent/records/` | report | the completion record every task leaves at land, one month file each, written by `scripts/record.js` and never edited after; also each stage's handoff report, masked, copied to `<task-slug>/<stage>.md` by `fileStageReport` and committed together with the stage's gate answer (`<stage>[-<lap>]-answer.md`) when `task.js stage` changes stage, nothing committed when both already match |
| `docs/90-agent/todo/` | todo | n/a — one TODO entry per file, current, checked for links and line numbers only; its date is its own `stamp` |
| `lib/chartroom/` | reference | no — the drawing code copied for the monitor station's whiteboard |
| `skills/` | reference | no |
| `bench/` | fixture | n/a — the fixed inputs and two-sided controls `scripts/bench.js` runs: `add-feature/`, `fix-bug/` and `review-planted/`, the whole tasks `run` compares arms on; `roles/`, one directory per role; and `drift/`, the long task the drift 2×2 checks step by step; a test's own input, checked for links and line numbers only, never for symbols |
| `evals/` | fixture | n/a — a test's own input; a prompt names paths only its scaffold has, so it is checked for links and line numbers only, never for symbols |
| `tests/fixtures/` | data | n/a — the fixed input files a test reads; they are data, not pages, so they are checked for nothing |
| `.fankeel/verify/` | reference | no — one file per feature, read by `scripts/verify-map.js`; its `src` globs are checked there against the tracked files |
| `.claude/agents/` | reference | no |
| `agents/` | reference | no — the agents the plugin ships, one file each, read by Claude Code at process start |

[Back to the front page](../README.md)
