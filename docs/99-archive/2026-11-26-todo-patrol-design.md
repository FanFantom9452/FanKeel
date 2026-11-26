---
status: current
task: task-20261126T085711
date: 2026-11-26
---

# TODO 全表盤點 11-26 — design

survey: .fankeel/build/task-20261126T085711/survey.md
answers: .fankeel/build/task-20261126T085711/survey-answer.md

## Situation

The patrol route has no design stage; this page is the spec the plan argues from, written at plan entry from the survey and the user's survey-gate answers (2026-11-26):

- 全樹搜尋時限：擋下加回收 — guard refuses an untimed whole-tree search, and a watchdog reaps an orphaned search after a Bash timeout.
- 任務卡：先修 bug 與格式表 — the card schema and the `task.js down` card bug now; the diagram and evidence sections wait for the board-diagram task.
- 手機推播：Web Push 只送題目 — a PWA on /m, Web Push carrying the question text only. This knowingly reverses the 2026-10-26 ntfy removal for the lock-screen ping: Apple's push service relays it.
- 遠端 chip (k-ready 第三項, Pane 遠端 chip) and 手機三步實測 go to Watch.
- The user's Pane showed no picks because the fix is only in 0.256.0 source; dist and the installed plugin are 0.255.0.

Three corrections to the survey list, found at plan entry and said at the plan gate:

- ask-5 「ask｜一次只收一題」 already landed in source (84d6e0a04, `skills/fankeel-ask/SKILL.md:48` `## Several questions at once`, `tests/judge-batch.test.js`); the survey reader read the 0.255.0 dist copy. Close only.
- ask-6 「ask｜一批判決沒有對照頁」 waited on ask-5 landing (`docs/90-agent/todo/ask-6.md:7`), so it is buildable this round: §10.
- land-21 joins land-23's group, because both change `scripts/land.js` and the `task.js down` path.

## Use

| # | role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block | done when |
|---|---|---|---|---|---|---|---|
| F1 | user | turn on lock-screen gate pings on the phone | 3 | `m-home` | none new; one subscribe control on /m | the subscribe control | after one press and the OS permission prompt, /m shows the subscription as on, and the next gate that opens sends one push whose body is its first question |
| F2 | user | compare a batch of judgements from one /fankeel-ask run | 2 | `new:judge-batch` | new: batch comparison page | the comparison table | one page lists every judgement of the batch side by side — question, conclusion, ask-human — each linking its own page |

## Approach

One patrol, ten independent groups, one per section below. Each entry gets the change its TODO file already spells out, narrowed by the user's answers above. The release (§1) goes first so the user can see the Pane fix on the installed plugin during the rest of this round.

## 1. Release 0.256.0 and the Pane picks

- pane-34 「Pane TODO｜survey 開著卻空白」 and pane-35 「Pane 本輪 TODO｜點不開」: the fixes are in source (182118e20, e3a35ec6f; `hooks/pane-survey.ts:70`). Ship them: `git -C F:/ymlab/fankeel-dist pull --ff-only`, `claude plugin marketplace update fankeel`, `claude plugin update fankeel@fankeel`, then check `~/.claude/plugins/cache/fankeel/fankeel/0.256.0/hooks/pane.ts` carries `GATED`. No version bump: 0.256.0 is already committed (fba396367).
- Then the user restarts Claude Code and, at the next gate of this round, opens the Pane TODO tab: the picks show, and each opens its entry. Done when the user says both hold; either failing reopens its entry with what they saw.

## 2. Screens to shoot, then close

- pane-33 「Pane TODO｜其餘畫面沒畫」: shoot the `pane-todo` states `.fankeel/render.json:30` declares (empty included) through the render reviewer, to a `ship` disposition.
- station-117 「`Shell.tsx`｜大字溢出」: the header wraps since 701cdea87 (`station-ui/src/components/Shell.tsx:131`); shoot it at the large-text setting, to `ship`.
- station-ui-10 「手機 /m 離開列｜305 寬破版」: `.m-away-sum` has `overflow-wrap: anywhere` (`station-ui/src/components/Mobile.css:63`); shoot /m at 305 and 412 wide, to `ship`.
- No source change unless a shot fails. A failing `Shell.tsx` shot gets the one-line fix in the same task; a failing pane-todo or /m shot goes under `found:` for land to file, because `Mobile.css` and `hooks/pane-*.ts` belong to no group this round.

## 3. Search time limit

- guard-21 「全樹搜尋指令｜沒有時限」, the user's pick 擋下加回收:
  - `lib/guard.js` PreToolUse refuses a whole-tree walk — `find`, `grep -r`/`-R`, `rg` with no path narrower than the repo root, `du`, `dir /s`, `Get-ChildItem -Recurse` — over the repo root, a drive root, a home directory or `.claude/worktrees`, unless it is wrapped in `timeout <n>` (Bash) or carries a PowerShell equivalent (`Start-Job … | Wait-Job -Timeout <n>`). The refusal names `timeout`.
  - A watchdog reaps an orphaned search: a `find.exe`/`grep.exe`/`rg.exe`/`du.exe` process whose parent is gone and that has run past the limit is killed, with one log line. It runs from the existing stall watchdog (`lib/stall.js`), using `lib/reap.js` `processes('*')`.
  - Done when (`docs/90-agent/todo/guard-21.md` 完成條件): tests prove `find . -maxdepth 8` at the repo root and `grep -r x .claude/worktrees` are refused with `timeout` in the message, the same commands wrapped in `timeout` pass, and an over-limit orphan search is reaped with exactly one log line.
- guard-20 「guard｜find -name 放行全碟」: the drive-root refusal landed (2ba06157b, `lib/guard.js:1443`); confirm the agent-file sentence and the main-session coverage the entry names, and close.

## 4. Task card and land close-out

- land-23 「任務卡｜格式、架構圖、分層」, the user's pick 先修 bug 與格式表:
  - A card schema, `docs/90-agent/reference/task-card.md`: one row per section — who produces it, when, required or not, shown by default or folded. A test checks each row against `lib/taskcard.js`'s sections.
  - `task.js down` on a task whose route holds `land` and that has no land record writes the card too, marked `land: not recorded` (`scripts/task.js:1761`), and `scripts/land.js:296`'s early return on a missing land record is loosened so the card still gets written. Still said, never blocking.
  - Old cards stay readable (`lib/gatepage.js:233`).
  - Out of scope this round, left in the entry: the board diagram, the risk-graded evidence section, the design-redo count, the user approving a real card. The entry stays open with its body cut to those, timing unchanged (after the board-diagram task).
- land-21 「land｜自己開的程序沒收」: the process-tree reap landed (be8d689d5, `scripts/land.js:130`); add the two paths it does not cover — `task.js down` and a task with no worktree — each with a test, then close.

## 5. Lock-screen push

- notify-3 「通知｜gate 開出時手機收不到」, the user's pick Web Push 只送題目:
  - Web Push with VAPID, using Node's own `crypto` (no new dependency): a key pair kept machine-level in the config directory, not in the repo; payloads encrypted per RFC 8291 (`aes128gcm`).
  - /m becomes an installable PWA: a manifest and a service worker served by the station; a subscribe control on /m (F1). Subscriptions are stored machine-level beside the keys.
  - When a gate opens, the station sends one push per subscription whose body is that gate's first question text and nothing else; a gate already pushed is not pushed twice.
  - Off by default behind one machine-level profile key, `notify.push` (`off|on`).
  - `tests/notify-gone-*.test.js` are updated to the new design, not deleted (entry 完成條件). `tests/notify-gone-settings.test.js` is a neighbour session's untracked file: read, not modified.
  - Done when tests prove the encryption round-trips against a local fake push endpoint and a new gate sends exactly one push with only the question text; the real locked iPhone is a hands-on check for the user, queued for the 收工清單 if it cannot be done in the round.

## 6. Memory and rule text

- compact-9 「濃縮｜不保留使用者糾正」: measure one compacted session with `scripts/conversation.js`. If a user correction was dropped from the summary, add it to the retain list in `hooks/compact.ts:48-57` with a `tests/compact.test.js` assertion; if it was kept, close as measured, no change.
- dedup-1 「規則文字去重｜只比整份記憶檔」: only the two open items — resolve or mark judged the pairs `memory-check.js --rules` lists (19 pairs, 0 judged, e.g. `skills/fankeel/SKILL.md:141` × `skills/fankeel-survey/SKILL.md:295` at 1.00), and add the memory-vs-plugin step (absorbed, overridden, wrong) to `agents/fankeel-slimmer.md`.

## 7. Foreign model bench

- foreign-model-3 「外部模型量測｜只認 Claude」: a runner branch in `scripts/bench.js` for a non-Claude model, `ROLE_ARMS` (`lib/bench.js:537`) and `:743` accepting it, `--arms` (`scripts/bench.js:416`) checking it, all tested with a fake runner. Off unless `foreign.mode` is not `off`. Installing ollama or a model is out of scope: the entry stays open on the live run, timing waiting on a local model.

## 8. tune and the banned-writing table

- tune-11 「tune done｜巢狀請求整頁回滾」: when `done` fails validation, `scripts/tune.js:508-511` writes only the failing block back to `before`, not the whole page, and `done` takes several ids.
- verify-11 「禁用寫法表｜自己先開 task 層」: only the three open items — a task layer in `.fankeel/suite.json` (`{dir, run}`), the retro agent taking the bans table as a diff target (`agents/fankeel-retro.md`), and `lib/lenses.js`/`scripts/suite.js` refusing an edit to the table that removes a row without a reason. The entry stays open on its two event conditions (the next 10 build tasks, the 30-day review).

## 9. Measurements and reports

- cache-2 「閒置 agent｜等改版後重量」 and cache-3 「stage 等子｜逐個喚醒等重量」: the survey measured session 69d3790a (36 transcripts, none at ×1.5 or more; `lib/children.js:58`). Write that measurement as a report and close both.
- foreign-1 「別專案試跑｜Trovara 試跑中」: write the trial report from `scripts/sessions.js --breakdowns --since 2026-11-19` over `projects/F--ymlab-SBIR-ProjectWorkspace` (14 files), and correct the project name in the entry.

## 10. ask batch comparison page

- ask-6 「ask｜一批判決沒有對照頁」: one HTML page per /fankeel-ask batch listing its judgements side by side — question, conclusion, ask-human — each linking its own judgement page (F2), built by `lib/judgepage.js` and written by `scripts/judge.js` once the last judgement of the batch is recorded. Judgement `docs/90-agent/judgements/2026-11-25-orca-parallel-agents.md:159`, `:210`.

## 11. Close only, Watch and restamps — at land, no group

- Close as done with their commit: ask-5 (84d6e0a04), eval-4 (7008ed0ac), mockup-2 (1078e57c3).
- To Watch, per the user: station-ui-21 「k-ready 計畫｜第三項沒做」 and pane-30 「Pane｜遠端 chip 沒反應」 (watch until Claude can enable Remote Control for the current session from outside), pane-21 「Pane｜Desktop 實機沒點過」 (same click), station-103 「station｜等版面重新設計任務」 (the user tests the phone over time).
- Restamp today the entries still waiting: ask-4, station-ui-12, station-ui-24, survey-8, audit-1, build-17, chartroom-1, test-19.
