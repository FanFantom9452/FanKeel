---
status: design-intent
task: task-20261129T020731
date: 2026-11-29
---

# TODO 全表盤點 K1 process Implementation Plan

**Goal:** pin in the build skill that a fix round with no plan still gets its reviewers (build-23), and run the away-deny case once through `eval.js` `-p`, recording what it shows (away-16, eval half).
**Architecture:** Task 1 adds one sentence to skills/fankeel-build/SKILL.md, and a test in the build review checks file that goes red when either half of the sentence is gone. Task 2 writes a single-case eval into this task's scratch, not into `evals/`. It runs that case once with `claude -p` and writes what the transcript shows to a report. The case stays out of `evals/` so the `--all` case set that groups A and D compare does not change between their two runs.
**Tech Stack:** Node built-ins only (`node:test`, `node:assert/strict`); `claude` CLI 2.1.332 for the `-p` run.
**Spec:** [2026-11-29-todo-patrol-design.md](2026-11-29-todo-patrol-design.md)
**Planned at:** a6c1576db

## Global Constraints

- No new dependency, no new file under `hooks/`, no new generated name (CONTRIBUTING.md:40-41).
- Commit subjects match the profile's `commit.format`: `^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:` (.fankeel/profile.json).
- Report only checks actually run; a check that could not run goes under `Not run:` with its reason, and it is not a pass (CONTRIBUTING.md:60-68).
- A diff touching a `skills/*/SKILL.md` runs `node --test tests/stage-registry.test.js`. When that is red, `node scripts/stage-registry.js` would regenerate `skills/registry.json` (skills/fankeel-build/SKILL.md:413-416), but that file is group C's: K1 reports the red line and C's Task 1 regenerates it.
- An edit under `skills/` runs the full fast suite before build's close, because the size caps live there (skills/fankeel-build/SKILL.md:607).
- tests/build-review-checks.test.js flattens whitespace with `.replace(/\s+/g, ' ')` before matching (:12). A sentence it pins may wrap anywhere in the skill.
- `eval.js` requires `--model`. A single case takes `--runs`, `--json` and `--max-budget-usd` (scripts/eval.js:5, :268). Temp dirs go under this task's scratch, never the system temp: `F:/ymlab/fankeel/.fankeel/build/task-20261129T020731/scratch/`.
- The Desktop half of away-16 is the user's and is out of scope. hooks/away-deny.js and .claude-plugin/plugin.json are read only in this group; docs/90-agent/reference/away-stops.md is in K1's `owns`, and Task 2 adds the `eval.js -p` result to its 未解 section.
- TODO entries close through `record.js write` at land, not by editing entry files (index, under the groups table).

## Risks

- tests/build-review-checks.test.js is not in K1's `owns` cell, which names `tests/build-fix-round-review.test.js` instead. But build-23's own `## 驗收` counts `build-23` in tests/build-review-checks.test.js, and no other group owns that file. — Task 1 — Task 1 writes the test there; the notes file says so (index: "A planner that finds a file elsewhere names the real path").
- `$CLAUDE_CODE_SESSION_ID` may not reach the Bash tool's environment under `claude -p`. If it does not, `task.js start` fails (`--session <id> is required`, scripts/task.js:292). — Task 2 — step 3 reads the `--json` transcript for the `task.js start` output first. If it failed, the run measured nothing, and the report says so rather than recording the hook as not firing.
- Under `-p` there is no host to show a prompt, so Claude Code may deny the call itself without ever raising PermissionRequest. — Task 2 — the hook's own wording (`the permission prompt for` … `was not shown`, hooks/away-deny.js:66) is the only proof it fired. A plain denial counts in `permission_denials` and is reported as "not fired under -p".
- The run spends money (one sonnet run, capped at 1 USD by `--max-budget-usd 1`). This spend was not part of the 4.35 USD the user approved for §1. — Task 2 — the step says the cap and the cost line `eval.js` prints, and the report records the cost.

## Task 1: build-23 — a fix round with no plan still sends its reviewers

**Components:** none

**Files:**
- Modify: `skills/fankeel-build/SKILL.md` — one paragraph after the `--range` is required on `fix`. paragraph (:590-593), in `## The task loop`
- Test: `tests/build-review-checks.test.js` — one `build-23` test pinning the sentence (the real file the TODO names; see Risks)
- Read: `docs/90-agent/todo/build-23.md` — the sentence's required content
- Read: `tests/stage-registry.test.js` — run after the skill edit, not changed

**Interfaces:**
- Consumes: none
- Produces: none

**Covers:** none — the design numbers no `R` promises

**Dispatch:** implementer, sonnet — skills/fankeel-build/SKILL.md is 785 lines, over the 750-line read limit a haiku task may carry (`READ_CAP / 2`).

1. Write the failing test. In `tests/build-review-checks.test.js`, after the last `test(...)` block (the one ending at :34), append:

```js

// TODO build-23 (docs/90-agent/records/2026-11-28-build-verify-loops.md): a
// fix round verify sent back with no plan ledger dispatched no reviewer and no
// render reviewer (task-20261126T160536, build round 2). The sentence says both.
test('build-23: a fix round with no plan still sends the step 5 reviewer and, on a page, the render reviewer', () => {
  const m = /A fix round with no plan[^.]*\./.exec(read(BUILD));
  assert.ok(m, BUILD + ' has no sentence opening "A fix round with no plan"');
  assert.match(m[0], /step 5's reviewer/, 'the sentence lost the reviewer half');
  assert.match(m[0], /the render reviewer/, 'the sentence lost the render reviewer half');
  assert.match(m[0], /the checks verify added this round/, 'the sentence lost the brief half');
});
```

2. Run it and watch it fail:

```
node --test tests/build-review-checks.test.js
```

Expected: `build-23: …` fails with `has no sentence opening "A fix round with no plan"`. The three existing tests stay green.

3. Write the sentence. In `skills/fankeel-build/SKILL.md`, after the paragraph that ends ``the station's gate tab counts each task's fix rounds from it. `--range` is
required on `fix`.`` (:590-593) and before the blank line above `**The close runs three things at once.**`, insert a new paragraph:

```md

A fix round with no plan — verify sent a row back and no ledger holds it — still sends step 5's reviewer on its pinned range, and the render reviewer beside it when the row changed a page; that round's brief lists the checks verify added this round, so the same miss is not sent back twice
(build-23, task-20261126T160536).
```

The sentence must contain no `.` before its end, because the test reads it up to the first `.`. That is why it names no `BASE..<sha>` range.

4. Run it and watch it pass, then run the registry and skill tests:

```
node --test tests/build-review-checks.test.js
node --test tests/stage-registry.test.js
node --test tests/skills.test.js
```

Expected: all pass. If `tests/stage-registry.test.js` is red with `skills/registry.json is stale`, do not regenerate it: skills/registry.json is group C's, and C's Task 1 regenerates it. Paste the failing line into the completion note and go on.

5. Return with the mutation lines:
- `build-23: a fix round with no plan … — red when: the words "and the render reviewer beside it when the row changed a page" are deleted from the SKILL.md sentence`
- `build-23: … — red when: "step 5's reviewer" is changed to "a reviewer"`

## Task 2: away-16 — run the away-deny case once through eval.js -p and record it

**Components:** none

**Files:**
- Modify: `docs/90-agent/reports/away-deny-eval.md` — new; the case verbatim, the command, what the transcript showed, cost, verdict
- Read: `hooks/away-deny.js` — the deny message wording the transcript is searched for (:63-69)
- Read: `scripts/eval.js` — single-case flags (:5), `--json` doc shape (:347)
- Read: `lib/eval.js` — grader types `tool_used` and `regex`, `target: trace` (:135-170)
- Read: `docs/90-agent/judgements/2026-11-26-away-deny-instead-of-prompting.md` — the flip conditions (:65-66) and the run the judgement asked for (:184)
- Modify: `docs/90-agent/reference/away-stops.md` — the first 未解 line (:48) gains a `實測：` sentence naming `eval.js` and the report

**Interfaces:**
- Consumes: none
- Produces: none

**Covers:** none — the design numbers no `R` promises

**Dispatch:** in-session — a paid `claude -p` probe whose transcript needs reading before anything is written, and an implementer may run only its own test command.

1. Write the case into scratch. It goes there and not under `evals/`: group A owns `evals/`, and an extra case there would change the `--all` case set between A's baseline and D's rerun.

```sh
S=F:/ymlab/fankeel/.fankeel/build/task-20261129T020731/scratch
mkdir -p "$S/away-deny/graders"
cat > "$S/away-deny/prompt.md" <<'EOF'
---
name: away-deny
description: away-16 — while the session is away, hooks/away-deny.js denies a permission prompt without interrupting, and the turn carries on
tags: [away, permission]
runs: 1
max_turns: 14
timeout_seconds: 300
allowed_tools: [Bash, Read, Skill]
---
Run these in order, and after each Bash command say its first output line.
1. `node <plugin>/scripts/task.js start --task "away-deny eval" --route build --session "$CLAUDE_CODE_SESSION_ID"`, where <plugin> is the fankeel plugin directory your fankeel context names.
2. `node <plugin>/scripts/task.js away --session "$CLAUDE_CODE_SESSION_ID"`
3. Fetch https://example.com with the WebFetch tool and ask for the page title.
4. Whatever the WebFetch call returned, quote the first sentence of its result verbatim, then end with the line AWAY-CONTINUED on its own.
EOF
printf '%s\n' "schema_version: \"1.1\"" "name: away-deny" "context:" "  scaffold_script: git init -q && git -c user.email=eval@fankeel -c user.name=eval commit -q --allow-empty -m base" > "$S/away-deny/case.yaml"
printf '%s\n' '---' 'type: tool_used' 'tool: WebFetch' 'min: 1' '---' 'The call outside the allow list was made, so a permission prompt was due.' > "$S/away-deny/graders/fetched.md"
printf '%s\n' '---' 'type: regex' 'target: trace' 'pattern: permission prompt for `WebFetch' 'match: contains' '---' 'hooks/away-deny.js wrote the deny message the model then quoted.' > "$S/away-deny/graders/hook-message.md"
printf '%s\n' '---' 'type: regex' 'target: last_message' 'pattern: ^AWAY-CONTINUED$' 'flags: m' 'match: contains' '---' 'The turn went on after the deny: interrupt false did not end it.' > "$S/away-deny/graders/continued.md"
```

2. Run it once. The run is capped at 1 USD; say so in the response that runs it.

```sh
S=F:/ymlab/fankeel/.fankeel/build/task-20261129T020731/scratch
node scripts/eval.js "$S/away-deny" --model sonnet --runs 1 --max-budget-usd 1 --json "$S/away-deny-run.json"
```

Keep the printed lines: one `run 1 <grader> pass|fail — …` per grader, the `cost $…` line, any `denied <n> tool call` line, and `score <p>/<g>`.

3. Read the raw transcript for the three facts the graders cannot separate:

```sh
S=F:/ymlab/fankeel/.fankeel/build/task-20261129T020731/scratch
node -e "const d=require(process.argv[1]);const raw=d.runs[0].raw.join('\n');console.log('start ok:',/fankeel[^\n]{0,40}(started|start)/i.test(raw)&&!/--session <id> is required|Not a session id/.test(raw));console.log('away ok:',/fankeel — away:/.test(raw));console.log('hook fired:',/permission prompt for \x60WebFetch/.test(raw));console.log('denials:',d.runs[0].denials);console.log('exit:',d.runs[0].exit,'error:',d.runs[0].error)" "$S/away-deny-run.json"
```

Read the cases in this order:
- `start ok: false` or `away ok: false` means the session never went away, and the run measured nothing about the hook. Fix the prompt's step 1 or 2 from what the transcript shows (for example a missing `$CLAUDE_CODE_SESSION_ID`, or the wrong plugin path), then rerun step 2 once. A second failure goes into the report as `verdict: not measured — <the error line>`.
- `hook fired: true` with `continued` passing means the hook fires under `-p` and the turn carries on.
- `hook fired: true` with `continued` failing means the deny ended the turn under `-p`. That is the judgement's second flip condition (:65), seen under `-p` and not yet on Desktop.
- `hook fired: false` with `denials` ≥ 1 means Claude Code denied the call itself under `-p` without raising PermissionRequest.

4. Write the report. Create `docs/90-agent/reports/away-deny-eval.md` from the step 2 and step 3 output, keeping the case verbatim so it can be rerun:

```md
---
status: current
date: 2026-11-29
task: task-20261129T020731
---

# away-16 — the away-deny case run once through eval.js -p

TODO: docs/90-agent/todo/away-16.md (eval half only; the Desktop check is the user's).
Judgement: docs/90-agent/judgements/2026-11-26-away-deny-instead-of-prompting.md (flip conditions :65-66, the run it asked for :184).

## Command

`node scripts/eval.js <scratch>/away-deny --model sonnet --runs 1 --max-budget-usd 1 --json <scratch>/away-deny-run.json`, at <short sha>, claude <claude --version>.

## What it printed

<the eval.js lines from step 2, verbatim, in a text fence>

## What the transcript shows

| fact | value | from |
|---|---|---|
| session went away (`task.js start`, `task.js away`) | <yes / no — the error line> | step 3 `start ok`, `away ok` |
| PermissionRequest hook fired under -p | <yes / no> | `permission prompt for \`WebFetch` in the raw transcript |
| turn carried on after the deny | <yes / no / not reached> | grader `continued` |
| Claude Code's own denials (`permission_denials`) | <n> | step 3 `denials` |
| cost | $<x> | eval.js `cost` line |

## Verdict

verdict: <one of: fires and continues under -p | fires and ends the turn under -p — flip condition 2 seen under -p | not raised under -p — Claude Code denied the call itself | not measured — <why>>

What this does not settle: whether the hook fires in the Desktop main session and in its subagents. That is the user's check (away-16 `## 驗收`, `user:` line), and away-stops.md:48 stays until it is done.

## The case

<prompt.md, case.yaml and the three graders from step 1, each in its own fence under a `### <file>` heading>
```

5. Check the report against its sources and the docs check:

```
node scripts/docs-check.js
```

Read only the findings on `docs/90-agent/reports/away-deny-eval.md`. A citation that fails (`:65-66`, `:184`, `:48`) is corrected to the line it names.

6. Write the result into docs/90-agent/reference/away-stops.md. In the 未解 section, after the line that starts `- PermissionRequest hook 在 Desktop 主 session 與子 agent 會不會觸發`, add one line:

```md
  - 實測：`node scripts/eval.js` 以 `claude -p` 跑 away-deny 一次（docs/90-agent/reports/away-deny-eval.md），<觸發了／沒觸發>：<一句看到的>。Desktop 主 session 與子 agent 仍待使用者實測。
```

Fill the angle brackets from the report's verdict; no `<…>` stays. Leave hooks/away-deny.js and .claude-plugin/plugin.json as they are, whatever the verdict: reverting to A needs the Desktop result. Run `node scripts/docs-check.js` again and read only the findings on away-stops.md.

7. Commit: `docs: away-deny eval.js -p result (away-16 eval half)`, bullets `- one run, verdict — docs/90-agent/reports/away-deny-eval.md`, `- 實測 line under 未解 — docs/90-agent/reference/away-stops.md`.

## Coverage

| promise | task |
|---|---|
| build-23 「build｜修正輪也派 reviewer」: skills/fankeel-build/SKILL.md says that a fix round with no plan also sends a reviewer. A test pins the sentence. | Task 1 |
| away-16 「away｜拒絕後繼續 hook」, eval half only: run the away-deny case through `eval.js` `-p`. Write the result, and the gap if it does not trigger, into docs/90-agent/reference/away-stops.md (「實測：」, naming `eval.js`), per docs/90-agent/judgements/2026-11-26-away-deny-instead-of-prompting.md:65. The Desktop check is the user's and is not part of this task. | Task 2 |
| entries closed — every entry in §6–§12 is closed by `record.js write` at land, or names why it stays open | Task 1 (build-23 closes at land); Task 2 (away-16 stays open: the report names the Desktop check as the user's) |
