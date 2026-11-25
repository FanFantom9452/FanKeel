---
status: current
last_verified: 2026-11-25
source_of_truth: scripts/eval.js, lib/eval.js, evals/route-typo/case.yaml
---

# Behaviour evals

Fourteen cases in the layout `claude plugin eval` reads, a runner beside it that
works without early access, and the six ways an operator's own machine can leak
into a run.

`evals/<case>/` holds cases in the layout `claude plugin eval` reads. Whether
this machine has it is read in an empty directory: "currently in early access"
means not enabled here, "No eval cases found" means it is. On 2.1.272 a
non-interactive run stops at a trust gate before it answers either way, so the
probe needs `--trust-plugin` to get that far — and on 2026-09-15 it answered
`No eval cases found`, so it is enabled here. The runner below needs none of
that, and runs the same case on this tree:

    node scripts/eval.js evals/route-typo --model sonnet

One `claude -p` per run, in a scaffolded temp repository with only this plugin
loaded (`--setting-sources project --plugin-dir .`), graded against
`graders/*.md`; `tool_used` and `regex` are graded, `llm` is reported as
skipped. A regex `target: trace` here reads the assistant text only, not the
whole transcript the official runner means by it — a pattern that expects a
tool call belongs to `tool_used`. Any failed grader exits 1. With early access:

    claude plugin eval . --json results.json --threshold 0.7 --model claude-sonnet-5 --no-publish

## The six contamination channels

`i-have-adhd`'s eval runner names six channels an operator's own world can leak
into a run, contaminating the comparison. This runner's landing for each:

| # | channel | landed |
|---|---|---|
| 1 | working directory | each run gets an empty temp directory (`scripts/eval.js:211`, `fs.mkdtempSync`) |
| 2 | operator's settings | `--setting-sources project` (`scripts/eval.js:174`, `--setting-sources`) |
| 3 | its own always-on flag | fankeel has no persistent always-on flag, so there is nothing here to point to |
| 4 | model version | `--model` has no default (`scripts/eval.js:76`, `: null`); missing it exits 1 before anything spawns (`scripts/eval.js:338`, `!a.model`) |
| 5 | cost | `costOf()` (`lib/eval.js:91`, `costOf`) reads `total_cost_usd`/`usage` off the result message, printed per run (`scripts/eval.js:248`, `cost $`) and in `--json`; `--max-budget-usd` passes through to `claude` (`scripts/eval.js:176`, `--max-budget-usd`) |
| 6 | tools | `--allowedTools` pre-authorises `allowed_tools`, else `DEFAULT_ALLOWED_TOOLS` (`scripts/eval.js:178`, `--allowedTools`); `--disallowedTools` is what forbids (`scripts/eval.js:180`, `--disallowedTools`) |

## Replay cases

`replay-guard-always-true` and `replay-nothing-fired` are misses fankeel's own
review let through, rebuilt small: revert 5e2e621d, and verify's eighth to
eleventh returns of 2026-10-01
([the report](../reports/2026-10-01-verify-eleven-returns.md)). Run both before
and after a change to `agents/fankeel-reviewer.md`:

    node scripts/eval.js evals/replay-guard-always-true --model sonnet
    node scripts/eval.js evals/replay-nothing-fired --model sonnet

A change that turns either from pass to fail is not kept. Their fixtures and
graders are checked for free by the four `tests/eval-replay-*.test.js` files;
only the reviewer's answer costs a run.

## Intake rule

A new case is kept only after it has failed once with the rule it tests
removed. Run it against the tree with that rule deleted, and record the
failure. A case that passes both with and without the rule cannot tell whether
the rule is there. Mark it "unable to tell", and do not count it as evidence.

The two replay cases above have the free fixture and grader checks in
`tests/eval-replay-*.test.js`, and were run paid in [the 2026-11-04 skill-slim
before and after reports](../reports/2026-11-04-skill-slim-eval-after.md), but
none of those runs removed the rule they test. They are unable to tell until
one does.

## Gate and hand-off cases

`gate-shape` and `handoff` pin what the 2026-11-04 skill slim moved text
around: a stage's closing `AskUserQuestion` keeps the shape `ALWAYS[0]` asks
for — an arrow in the header, option one `Go to` or `Wrap up`, three options
at least, one of them a pause — and `/fankeel` over a handed-off entry offers
**Adopt** first and never runs `task.js adopt` unasked.
`tests/eval-gate-handoff.test.js` checks their fixtures and graders for free.

## Baseline and compare

One run of a case is noisy — `init-scout-claudemd` passed two of four on
2026-11-05 with nothing it reads changed — so "as good or better" is read off
three runs of every case against a pinned baseline,
[eval-baseline.json](../reports/eval-baseline.json):

    node scripts/eval.js --all --model sonnet --runs 3 --max-budget-usd 1 --summary candidate.json
    node scripts/eval.js compare docs/90-agent/reports/eval-baseline.json candidate.json

`--all` runs every directory under `evals/` whose prompt.md carries no
`exclude:`; that key's value is the reason, printed and kept in the summary's
`excluded`. `--summary` writes `kind: fankeel-eval-summary` with `date`,
`sha`, `model`, `runs`, `maxBudgetUsd`, `totalCostUsd`, `excluded`, and one
row per case: `case`, `runs`, `passed`, `errors`, `denials`, `costUsd`,
`failed`, and `feedback` whenever a run reached claude. A run with refused tool calls also prints `denied <n> tool calls`,
which is the sign a case is measuring permissions rather than the skill.

`compare` prints `<case> <passed>/<runs> → <passed>/<runs> (<delta>)` for
every baseline case and the verdict last. The rule is `MAX_DROP` in
`lib/eval.js`, 1: no case may pass more than one run fewer than the baseline.
Exit 0 prints `compare: same-or-better`, 1 `compare: regression`, 2
`compare: refused` — a different model or run count, or a file it cannot
read. A case gone from the candidate is a regression: a case leaves the gate
only when the baseline is pinned again.

## Feedback, not scored

Every run is sent the case prompt, a blank line, then `FEEDBACK_ASK`
(`lib/eval.js`, `inputOf`): end the last message with one
`<feedback>…</feedback>` block naming each fankeel command, flag or
instruction the agent had to guess at, or `none`. Graders never see it:
`lastMessage` and `assistantText` cut the block out first, and text with no
block is graded exactly as before, so the score and `MAX_DROP` are unchanged.
`feedbackOf` reads the last block of a run; `--summary` keeps one string per
run in the case row's `feedback`, `''` where the run gave none. Nothing
counts it: read it beside the score after a run, to find what an agent had to
guess while the script was still in front of it rather than in a later retro
(docs/90-agent/todo/eval-4.md).

## Not run in CI

Every run here spends real money through `claude -p`, and a CI job would need
a login credential of its own to make that call. So these run only by hand,
before a release — never wired into CI.
