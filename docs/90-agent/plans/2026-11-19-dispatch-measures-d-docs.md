---
status: design-intent
task: task-20261119T071043
---

# 派工量測 D docs Implementation Plan

**Goal:** `docs/90-agent/reference/registry.md` names the new `measure` field and the `outcome` and `reason` keys on `gates[]`, in the shapes groups A and B wrote.
**Architecture:** One reference page, four edits: the `.fankeel/sessions/{session_id}.json` row of **Files it writes** gains the `measure` writers, the `gates` bullet under **What ending records** gains `outcome` and `reason`, a new `# What a task measured` section sits between **What ending records** and **Reading it from outside**, and the field counts and example record under **Task memory** take in `measure`. No code changes; the shapes are copied from the index's `## 共用介面` table.
**Tech Stack:** Markdown; Node >=22.13 (`package.json` `engines`) for the doc tests that read this page.
**Spec:** [2026-11-19-dispatch-measures-design.md](2026-11-19-dispatch-measures-design.md)
**Planned at:** c6588d8

## Global Constraints

- There is no `CLAUDE.md`; `CONTRIBUTING.md` holds the conventions (`CONTRIBUTING.md:8`).
- `docs/90-agent/reference` is the agent-facing reference bucket (`CONTRIBUTING.md:25`, `.fankeel/map.md` filing: `docs/90-agent/reference — reference`). A page edited, not renamed: no `docs/README.md` row changes.
- Reference pages carry `status`, `last_verified` and `source_of_truth` frontmatter; `last_verified` moves to the day the page was checked against code (`2026-11-19`), and `source_of_truth` names every file the page describes — `lib/gates.js` is not on it today (`docs/90-agent/reference/registry.md:4`).
- Tests that read this page and must stay green, unchanged by this task: `tests/away-reference.test.js:20`, `tests/docs-health-flows.test.js:57`, `tests/handoff-sha.test.js:73`, `tests/idle-compaction-doc.test.js:28`, `tests/shelf-docs.test.js:10`, `tests/skills.test.js:831` (the tree note precedes the scanner section), `tests/skills.test.js:1099` (`profile.json its profile`, `judgements/ what fankeel-judge answered, verbatim, dated`), `tests/task-release.test.js:88`, `tests/todo-reference-wording.test.js:22`. None of them reads the gates bullet or the Files row text this task edits beyond the strings named.
- `DESCRIPTION_LEN` is 200 (`lib/gates.js:24`), `QUESTION_LEN` 200 (`lib/gates.js:23`), `MAX_GATES` 60 (`lib/gates.js:21`); `claims` is capped at 60 (`lib/registry.js:63`).
- The page is in English apart from the 架子 section; the new text is English.
- Version numbers move only through `scripts/version.js` (`CONTRIBUTING.md:29`); this group does not bump one — that happens on main after merge.
- A dispatched implementer runs only its own test command, never the full suite; the parent runs `suite.js --fast` before committing the group.

## Risks

- Group A or B landed a shape different from `## 共用介面` (a renamed key, a different `tierFrom` value, `reason` written for `other`) — Task 1 — step 1 greps `scripts/task.js` for `tierFrom`, `planTasks`, `filesFrom` and `lib/gates.js` for `outcome` and `reason`, and stops with the difference named rather than documenting the index's shape over the code's.
- The `Edit` old strings sit inside one 3000-character table row and a wrapped bullet — Task 1 — each old string below is quoted from the file at c6588d8 and occurs once; step 1 confirms the count with `grep -c`.
- `docs/90-agent/reference/subagents.md:92-103` says the `Agent|Task` guard entry "denies one kind: a `fankeel-brain`"; after group C it also denies a `general-purpose` dispatch with no model. No group owns that page — for the verify stage, not this task (also in the notes file).

## Task 1: registry.md names `measure` and `gates[].outcome` / `reason`

**Files:**
- Modify: `docs/90-agent/reference/registry.md` — frontmatter, the session-file row of **Files it writes**, the `gates` bullet, a new `# What a task measured` section, the field counts at 702-706 and 756, the example record at 762-780
- Read: `scripts/task.js` — where group A writes `measure` (`start`, `route`, `adopt`, `intends`, `land`), to confirm the shape before documenting it
- Read: `lib/gates.js` — where group B writes `outcome` and `reason` in `gatesFrom`, and `DESCRIPTION_LEN`
- Read: `docs/90-agent/plans/2026-11-19-dispatch-measures-index.md` — the `## 共用介面` shapes

**Interfaces:**
- Consumes: `measure` (registry entry) from group A — `d.measure = { tier: 'spike'|'bounded'|'architectural'|'patrol', tierFrom: 'class'|'todo'|'route', planTasks?: { [planPath: string]: number }, files?: number, filesFrom?: 'merge'|'claims' }`
- Consumes: `gates[].outcome` / `gates[].reason` from group B — `outcome: 'go'|'back'|'stay'|'other'|'typed'|null`; `reason?: string` (typed: `picked` verbatim; back / stay: the picked option's description, clipped at `DESCRIPTION_LEN`)
- Produces: none

**Dispatch:** implementer, opus, high — architectural floor (dispatchFor)

1. Confirm the shapes A and B landed, and that each old string occurs once:

   ```sh
   grep -n "tierFrom\|planTasks\|filesFrom" scripts/task.js
   grep -n "outcome\|reason" lib/gates.js
   grep -c "\`task.js land\` for \`land\`, once per invocation" docs/90-agent/reference/registry.md
   grep -c "with nothing on the page to show it." docs/90-agent/reference/registry.md
   grep -c "^# Reading it from outside" docs/90-agent/reference/registry.md
   grep -c "^Fifteen more are written without anyone typing them. Five of those" docs/90-agent/reference/registry.md
   grep -c "^are the ones every session carries. \`route\` and \`class\` come from" docs/90-agent/reference/registry.md
   grep -c "^A sixteenth and seventeenth, \`gateAt\` and \`inflight\`, are transient and" docs/90-agent/reference/registry.md
   grep -c "\"clock\": { \"survey\": \[1756659679797, 1756660399797\] }," docs/90-agent/reference/registry.md
   ```

   Expected: the first two print lines naming the keys of the Interfaces block; the last seven print `1`. If a key in the code differs from the Interfaces block, stop and report the difference.

2. Write the frontmatter. In `docs/90-agent/reference/registry.md`, replace lines 3-4:

   ```text
   last_verified: 2026-11-13
   source_of_truth: lib/registry.js, lib/station.js, lib/render.js, lib/context.js, lib/dirty.js, lib/live.js, lib/usage.js, lib/profile.js, lib/spend.js, scripts/task.js, scripts/spend.js, hooks/touch.js, hooks/inject.js, hooks/carry.js, hooks/gate.js, hooks/resume.js, hooks/leave.js, hooks/stop.js, lib/hookusage.js
   ```

   with, in `docs/90-agent/reference/registry.md`:

   ```md
   last_verified: 2026-11-19
   source_of_truth: lib/registry.js, lib/station.js, lib/render.js, lib/context.js, lib/dirty.js, lib/live.js, lib/usage.js, lib/profile.js, lib/spend.js, lib/gates.js, scripts/task.js, scripts/spend.js, hooks/touch.js, hooks/inject.js, hooks/carry.js, hooks/gate.js, hooks/resume.js, hooks/leave.js, hooks/stop.js, lib/hookusage.js
   ```

3. Write the writers into the session-file row. In `docs/90-agent/reference/registry.md`, in the first row of the **Files it writes** table, replace the one occurrence of

   ```text
   `task.js land` for `land`, once per invocation
   ```

   with, in `docs/90-agent/reference/registry.md`:

   ```md
   `task.js start`, `task.js route` and `task.js adopt` for `measure.tier` and `measure.tierFrom`, `task.js intends` for `measure.planTasks`, and `task.js land` for `measure.files` and `measure.filesFrom` — **What a task measured** below has the shape; `task.js land` for `land`, once per invocation
   ```

4. Write the two keys into the `gates` bullet. In `docs/90-agent/reference/registry.md`, under **What ending records**, replace

   ```text
   - `gates` — an array of `{ at, stage, header, question, labels, descriptions,
     picked }`, one entry per `AskUserQuestion` `lib/gates.js` finds in the
   ```

   with, in `docs/90-agent/reference/registry.md`:

   ```md
   - `gates` — an array of `{ at, stage, header, question, labels, descriptions,
     picked, outcome, reason? }`, one entry per `AskUserQuestion` `lib/gates.js` finds in the
   ```

   Then replace the bullet's last line

   ```text
     shrink as transcripts age, with nothing on the page to show it.
   ```

   with, in `docs/90-agent/reference/registry.md`:

   ```md
     shrink as transcripts age, with nothing on the page to show it.

     `outcome` and `reason` were added on 2026-11-19 by `gatesFrom`
     (`lib/gates.js`); entries written before then are not migrated, and
     `lib/station.js` and `lib/taskcard.js` read only the keys above, so the
     extra keys change nothing for them. `outcome` is what the answer did:
     `go` for a `Go to …` or `Wrap up …` label, `back` for `Back to …`, `stay`
     for `Stay in …`, `other` for any other listed option — pause, hand off,
     export and review — `typed` when `picked` matches no label, which is the
     user typing their own answer, and `null` when the question was never
     answered. A trailing ` (Recommended)` is taken off before `picked` is
     compared with the labels, so `Go to Design (Recommended)` is `go`.
     `reason` is `picked` verbatim on a `typed` entry and the picked option's
     description, clipped at `DESCRIPTION_LEN` (200), on a `back` or `stay`
     one; `go`, `other` and `null` entries carry none. Over one record, the
     `back` entries number exactly the entries whose `picked` begins `Back to`.
   ```

5. Write the new section. In `docs/90-agent/reference/registry.md`, immediately above the line `# Reading it from outside`, insert:

   ```md
   # What a task measured

   One field, `measure`, written by `scripts/task.js` and read by nothing in
   the plugin yet. It is there so that a later judgement can say whether an
   opus implementer, or an opus mockup, paid for itself — the question
   `docs/90-agent/judgements/2026-11-19-session-dispatch-efficacy.md` could
   not answer without it. It adds keys and changes the meaning of none.
   ```

   Below that, still in `docs/90-agent/reference/registry.md`, insert a `json` fence holding:

   ```json
   "measure": { "tier": "architectural", "tierFrom": "route",
                "planTasks": { "docs/90-agent/plans/2026-11-19-dispatch-measures-a-measure.md": 3 },
                "files": 7, "filesFrom": "merge" }
   ```

   Below that fence, still in `docs/90-agent/reference/registry.md`, insert:

   ```md
   - `tier` — `spike`, `bounded`, `architectural` or `patrol`, written by
     `task.js start`, `task.js route` and `task.js adopt` on every task,
     however it began. `tierFrom` says where it came from:
     - `class` — a class was said, by `--class` or the profile's
       `class.default`, and `tier` is that class.
     - `todo` — no class was said but the task began with `--todo`, as a
       patrol does; `tier` is `patrol`, a bucket of its own.
     - `route` — neither; the heaviest stage on the route decides. A `plan`
       or `audit` stage makes it `architectural`, a `design` stage
       `bounded`, anything else `spike`.
   - `class` itself is not written from `tier`. `dispatchFor`
     (`lib/render.js:694`) reads `class` for the implementer's model floor,
     and `architectural` raises it to opus; a derived tier written there would
     move every patrol to opus, which is a change of dispatch rather than a
     measurement. `task.js route` recomputes `tier` when the route changes; a
     new route that is a class's default route sets `class` as before, and
     `tierFrom` becomes `class`.
   - `planTasks` — `{ <plan path>: <task count> }`, one key per plan file
     `task.js intends` reads. Keyed by path, so a plan read twice is counted
     once; a design file is not counted.
   - `files` — written by `task.js land`. When the land log's merge entry
     carries both `base` and `sha`, it is the number of lines
     `git diff --name-only <base> <sha>` prints, and `filesFrom` is `merge`.
     With no merge entry — work done on the base branch, a `stay` — it is the
     length of `claims`, and `filesFrom` is `claims`. That one is a lower
     bound: `claims` stops at sixty (`lib/registry.js:63`) and holds no write
     made through Bash.

   ```

   The three pieces go in that order, a blank line between each, the `json` one inside its own three-backtick fence as `registry.md` writes its other examples; leave one blank line between the last bullet and `# Reading it from outside`.

6. Bring the field counts and the example record up to `measure`. In `docs/90-agent/reference/registry.md`, under **Task memory**, replace the line

   ```text
   Fifteen more are written without anyone typing them. Five of those —
   ```

   with, in `docs/90-agent/reference/registry.md`:

   ```md
   Sixteen more are written without anyone typing them. Five of those —
   ```

   Then replace the line

   ```text
   are the ones every session carries. `route` and `class` come from
   ```

   with, in `docs/90-agent/reference/registry.md`:

   ```md
   are the ones every session carries, and `measure`, which every task
   carries too, has its shape under **What a task measured** above. `route` and `class` come from
   ```

   Then replace the line

   ```text
   A sixteenth and seventeenth, `gateAt` and `inflight`, are transient and
   ```

   with, in `docs/90-agent/reference/registry.md`:

   ```md
   A seventeenth and eighteenth, `gateAt` and `inflight`, are transient and
   ```

   Then, in the example record's `json` fence, replace the line

   ```text
     "clock": { "survey": [1756659679797, 1756660399797] },
   ```

   with, in `docs/90-agent/reference/registry.md`:

   ```json
     "clock": { "survey": [1756659679797, 1756660399797] },
     "measure": { "tier": "bounded", "tierFrom": "class",
                  "planTasks": { "docs/90-agent/plans/2026-08-21-deviation-ramp.md": 2 } },
   ```

   The example is in `build`, before `land`, so it carries no `files` or `filesFrom`; `tier` matches its `class`, `bounded`.

7. Run the doc tests that read this page and the docs checker:

   ```sh
   node --test tests/away-reference.test.js tests/docs-health-flows.test.js tests/handoff-sha.test.js tests/idle-compaction-doc.test.js tests/shelf-docs.test.js tests/skills.test.js tests/task-release.test.js tests/todo-reference-wording.test.js tests/docs.test.js
   node scripts/docs-check.js
   grep -c "tierFrom\|filesFrom\|planTasks" docs/90-agent/reference/registry.md
   grep -n "outcome, reason?" docs/90-agent/reference/registry.md
   grep -c "^Sixteen more are written\|^A seventeenth and eighteenth" docs/90-agent/reference/registry.md
   ```

   Expected: every test passes, `docs-check.js` reports no finding on `registry.md`, the first count is at least 3, the `outcome, reason?` grep prints one line, and the last count is `2`.

8. Commit:

   ```sh
   git add docs/90-agent/reference/registry.md
   git commit -m "docs: registry.md names measure and gates outcome/reason"
   ```

## Coverage

| promise | task |
|---|---|
| `docs/90-agent/reference/registry.md` 加 `measure` 的四個鍵，以及 `gates[]` 的 `outcome`、`reason`。 | Task 1 |
| registry.md 的欄位計數（Fifteen → Sixteen，sixteenth/seventeenth → seventeenth/eighteenth）與範例紀錄跟上 `measure` | Task 1 |
