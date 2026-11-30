---
status: design-intent
last_verified: 2026-11-29
task: task-20261129T142248
---

# 其餘釘版本的句子重量 Implementation Plan

**Goal:** every sentence R21 names — three hook comments and seven reference-page sentences that pin a Claude Code version — is re-measured on the CLI `claude --version` prints today, and each one carries that version and date, rewritten where the measurement overturns it.
**Architecture:** Tasks 1 and 2, one per kind of file, carry R21: each builds a throwaway probe under the task scratch directory (a logging hook and a settings file that switches the fankeel plugin off), runs `claude -p` on haiku with `CLAUDE_CODE_CHILD_SESSION` cleared, reads the transcripts Claude Code wrote, and edits only the sentence it measured. A sentence `claude -p` cannot reach (Desktop, an interactive person, a 200K idle conversation) gets a dated `not re-measured` clause with the reason, never a guessed version. No code line changes; comments and prose only. Task 3 writes down the two registry entry keys group F1 adds (`downAt`, `downReason`) where `registry.md` lists entry fields.
**Tech Stack:** Claude Code CLI (`claude -p`, `--settings`, `--output-format json|stream-json`), Node ≥22.13 for the probe hook, `node:test` for the suites that must stay green.
**Spec:** [2026-11-29-handoff-sweep-design.md](2026-11-29-handoff-sweep-design.md)
**Planned at:** 8c5cc0390

## Global Constraints

- There is no `CLAUDE.md` or `AGENTS.md`; `CONTRIBUTING.md:8` is where conventions live.
- `CONTRIBUTING.md:22`: every hook exits `0` on every path. This group edits comments in `hooks/agent-end.js`, `hooks/title.js` and `hooks/pane-agents.ts` only — no statement, no export, no import changes (`tests/source.test.js` and the hook tests read the code, not the comments).
- `package.json:8`: `"node": ">=22.13"`. `package.json:11`: the suite is `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js "tests/*.test.js"`. An implementer runs only the test command its task names; the parent runs `suite.js --fast` before committing the group.
- `CONTRIBUTING.md:29`: version numbers move only through `scripts/version.js`; this group does not bump — the release bump happens at land.
- A CLI probe clears `CLAUDE_CODE_CHILD_SESSION` first (`env -u CLAUDE_CODE_CHILD_SESSION claude …`): a terminal inheriting it writes no transcript, and every check below reads transcripts.
- Temp files go under `F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/scratch/` (Task 1 in `l-versions/hooks/`, Task 2 in `l-versions/docs/`), never the system temp; nothing there is committed.
- Index line 12: the TODO entry `hooks-4` is not closed in this group; `todo.js done` waits for land.
- `tests/idle-compaction-doc.test.js:29-31` pins `registry.md`: `/Claude Code 2\.1\.314 \(observed \d{4}-\d{2}-\d{2}\) compacts a 200K\+ conversation by itself/`, `` /`\/config` → Idle compaction/ `` and `/never reaches it before the host does/`. Those words stay verbatim; anything new is appended after the sentence.
- The design's line numbers were read at an older sha; at `8c5cc0390` they are: `registry.md:945` (design :942), `subagents.md:380` (:379), `:693-696` (:691), `:712-713` (:710), `:721-726` (:719), `:731-735` (:729), `:1016-1020` (:1009). `hooks/agent-end.js:45` is the `stop_hook_active` check whose behaviour the comment at `:27-33` states.
- Date and version format, as `c18343a5e` (hooks-3) wrote them: `re-measured on CLI <ver> (<YYYY-MM-DD>)`, `<ver>` the bare number `claude --version` prints (e.g. `2.1.340`).

## Risks

- The fankeel plugin stays enabled in the probe and its own `hooks/title.js` rewrites the description too, so the probe cannot tell whose rewrite landed — Task 1 — step 2 checks `log.jsonl` and the meta file: exactly one `PROBE · ` prefix and no `· medium:`-style fankeel prefix; otherwise fix the `enabledPlugins` key and rerun.
- `claude -p` exits when the main turn ends, before a background shell's notification, so "does a background Bash exit start a turn" has no answer there — Task 2 — step 3 records "not reachable under `claude -p`" in that case instead of calling the sentence overturned.
- The timeout wording changed and no longer matches `BACKGROUNDED` (`lib/handoff.js:1119`, not this group's file), which would make `backgroundedShell` silently false — Task 2 — step 3 tests the observed text against that regex and puts the result in the handoff report.
- A SubagentStop block no longer yields a second stop with `stop_hook_active: true`, so `hooks/agent-end.js`'s once-only refusal would refuse forever — Task 1 — step 3 reads both stops from `log.jsonl`; an overturn is written into the comment and named in the handoff report, the code is not changed here.
- Tasks 2 and 3 both write `docs/90-agent/reference/registry.md`, so they run one after the other and line numbers move — Task 3 — step 2 inserts by anchor text (end of the `gates` bullet, before `# What a task measured`), not by line number.
- A probe run spends money — both tasks — every run is `--model haiku --max-budget-usd 0.5`; a run that hits the budget is rerun once, not raised.

## Task 1: re-measure the three hook comments

**Files:**
- Modify: `hooks/agent-end.js:27-33` — the comment above `ownTranscript`, the sentence on `stop_hook_active` letting the next stop through
- Modify: `hooks/title.js:4-11` — the header comment's `updatedInput` measurement
- Modify: `hooks/pane-agents.ts:1-9` — the header comment's `agent-<id>.prefix.json` sentence
- Read: `lib/title.js` — `prefixFor` shape, to recognise a fankeel prefix if one leaks into the probe
- Read: `tests/agent-end.test.js`, `tests/title-hook.test.js`, `tests/pane-agents.test.js` — the suites this task keeps green

**Interfaces:**
- Consumes: none
- Produces: none

**Covers:** R21
**Components:** none
**Dispatch:** implementer, sonnet — the plan carries the probe and both outcomes of every sentence; reading transcripts plus three comment edits.

1. Write the probe. One hook script answers all three questions in one run: on `PreToolUse` for `Agent|Task` it rewrites the description with no `permissionDecision`; on `SubagentStop` it blocks once while `stop_hook_active` is not `true`; every payload goes to `log.jsonl`.

```sh
P=F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/scratch/l-versions/hooks
mkdir -p "$P"
cat > "$P/probe.js" <<'EOF'
'use strict';
const fs = require('node:fs');
const path = require('node:path');
let raw = '';
process.stdin.on('data', (c) => { raw += c; });
process.stdin.on('end', () => {
    let p = {};
    try { p = JSON.parse(raw || '{}'); } catch (e) { /* logged as empty */ }
    fs.appendFileSync(path.join(__dirname, 'log.jsonl'), JSON.stringify({ event: p.hook_event_name, tool: p.tool_name, stop_hook_active: p.stop_hook_active, agent_id: p.agent_id, agent_type: p.agent_type, description: p.tool_input && p.tool_input.description, last: p.last_assistant_message }) + '\n');
    if (p.hook_event_name === 'PreToolUse' && p.tool_input && typeof p.tool_input.description === 'string') {
        process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', updatedInput: { ...p.tool_input, description: 'PROBE · ' + p.tool_input.description } } }));
    } else if (p.hook_event_name === 'SubagentStop' && p.stop_hook_active !== true) {
        process.stdout.write(JSON.stringify({ decision: 'block', reason: 'Reply with the word hi once more.' }));
    }
    process.exit(0);
});
EOF
KEY=$(node -e "const s=require(require('os').homedir()+'/.claude/settings.json');console.log(Object.keys(s.enabledPlugins||{}).find(k=>/^fankeel/.test(k))||'')")
echo "plugin key: $KEY"
cat > "$P/settings.json" <<EOF
{ "enabledPlugins": { "$KEY": false },
  "hooks": {
    "PreToolUse": [{ "matcher": "Agent|Task", "hooks": [{ "type": "command", "command": "node $P/probe.js" }] }],
    "SubagentStop": [{ "hooks": [{ "type": "command", "command": "node $P/probe.js" }] }]
  } }
EOF
env -u CLAUDE_CODE_CHILD_SESSION claude --version | tee "$P/version.txt"
```

2. Run it once and find the session's files.

```sh
P=F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/scratch/l-versions/hooks
cd "$P" && env -u CLAUDE_CODE_CHILD_SESSION claude -p --model haiku --max-budget-usd 0.5 --settings "$P/settings.json" --allowedTools "Agent Task" --output-format json "Use the Agent tool exactly once: subagent_type general-purpose, description 'say hi', prompt 'Reply with the single word hi.'. After it returns, reply with the word done." > "$P/out.json"
SID=$(node -e "console.log(require('$P/out.json').session_id)")
D=$(ls -d ~/.claude/projects/*/"$SID" | head -1)
echo "$D"; ls "$D/subagents"
cat "$P/log.jsonl"
cat "$D"/subagents/agent-*.meta.json
grep -c "PROBE · " "$D/../$SID.jsonl"; grep -o '"type":"[a-z_]*"[^}]\{0,80\}PROBE · ' "$D/../$SID.jsonl" | head
```

   Check the leak first: `log.jsonl` has one `PreToolUse` line, and the meta file's `description` is `PROBE · say hi` with nothing else in front (no `sonnet 5.5 · medium: `-style prefix from `lib/title.js`). If a fankeel prefix shows, `$KEY` was wrong: fix it in `settings.json`, delete `log.jsonl`, rerun this step.

3. Read the three answers off that run and write them down in the scratch file `$P/answers.txt`, one line each:
   - **title.js:** does `agent-*.meta.json` carry `PROBE · say hi`? Does the main transcript's assistant `tool_use` keep `say hi`? Does the `tool_result` / `toolUseResult` line carry `PROBE · `? (the old claim: meta and result carry the rewrite, the model's own tool_use keeps the original).
   - **pane-agents.ts:** does `agent-<id>.prefix.json` exist in `$D/subagents/` after the run? (old claim: written only when the agent stops, and on 2.1.322 not at all).
   - **agent-end.js:** `log.jsonl` has two `SubagentStop` lines for the same `agent_id`, the first `stop_hook_active` not `true`, the second `true`? (old claim: one block, then the next stop passes).

4. Edit the comments. `<ver>` is the number in `version.txt`, `<date>` today's date. Where the answer held, write the held form; where it did not, write the overturned form with what was seen.

In `hooks/title.js`, replace lines 4-11 (held form):

```js
// PreToolUse on `Agent|Task`: opens the description with the model, its
// version and its effort, computed by lib/title.js. Measured 2026-09-29 on
// Claude Code 2.1.284 and re-measured on CLI <ver> (<date>): `updatedInput`
// with no `permissionDecision` is applied — the task list, the tool result and
// `agent-*.meta.json` carry the rewrite, the model's own tool_use keeps its
// original — so this never allows or denies; hooks/guard.js on the same
// matcher still can. Where a generated agent override file exists, it also
// swaps `subagent_type` from `fankeel:<name>` to `<name>` (station-6).
```

   Overturned form, when the meta file does not carry `PROBE · `: keep the first two lines and the station-6 sentence, and replace the measurement with `Re-measured on CLI <ver> (<date>): `updatedInput` with no `permissionDecision` was not applied — agent-*.meta.json kept the original description — so the title does not reach the task list on this version.` When only the tool_result part changed, name which of the three places carried the rewrite.

In `hooks/pane-agents.ts`, replace lines 6-8 (held form):

```ts
// and agent-<id>.prefix.json (state.model, state.effortValue), which Claude
// Code writes only when the agent stops, and 2.1.322 and CLI <ver> (<date>)
// not at all; when one stopped is in .fankeel/build/agents-<session>.json
// (lib/agentends.js). No
```

   Overturned form for `hooks/pane-agents.ts`, when the prefix file exists after the run:

```ts
// and agent-<id>.prefix.json (state.model, state.effortValue), which 2.1.322
// did not write and CLI <ver> (<date>) writes when the agent stops; when one
// stopped is in .fankeel/build/agents-<session>.json (lib/agentends.js). No
```

In `hooks/agent-end.js`, replace lines 31-33 (held form):

```js
// a commit file since its dispatch mark, and has a background shell of its own
// still running, is refused the stop once (stop_hook_active lets the next one
// through: re-measured on CLI <ver> (<date>), the SubagentStop after a block
// arrived with stop_hook_active true) and told which shell to block on.
```

   Overturned form, when the second stop did not come or did not carry `true`: write `(re-measured on CLI <ver> (<date>): after a block the next SubagentStop <did not arrive | arrived with stop_hook_active <value>>, so stop_hook_active no longer bounds the refusal to one)` in the parenthesis, and put the same line in the handoff report as a finding for the session — the code at `:45` is left as it is.

5. Run the suites this file sits under and watch them pass.

```sh
cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5 && node --test tests/agent-end.test.js tests/title-hook.test.js tests/title.test.js tests/pane-agents.test.js
```

6. Commit `hooks/agent-end.js`, `hooks/title.js` and `hooks/pane-agents.ts` as `docs: re-measure pinned hook comments on CLI <ver>`, the body one line per file saying held or overturned, and `Fankeel-Req: R21`.

## Task 2: re-measure the reference-page sentences

**Files:**
- Modify: `docs/90-agent/reference/subagents.md` — the sentences at `:380`, `:693-696`, `:712-713`, `:721-726`, `:731-735`, `:1016-1020`
- Modify: `docs/90-agent/reference/registry.md:945` — the idle-compaction sentence
- Read: `lib/handoff.js` — `BACKGROUNDED` at `:1119`, the regex the timeout wording has to keep matching
- Read: `tests/idle-compaction-doc.test.js` — `:29-31`, the words of `registry.md:945` that stay verbatim

**Interfaces:**
- Consumes: none
- Produces: none

**Covers:** R21
**Components:** none
**Dispatch:** implementer, sonnet — the plan carries the four probes and the edit for each outcome; reading transcripts plus prose edits.

1. Write the logging hook and settings. The hook only logs; `PreToolUse` matches `Bash` so a Monitor call that reaches it shows up.

```sh
P=F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/scratch/l-versions/docs
mkdir -p "$P"
cat > "$P/log.js" <<'EOF'
'use strict';
const fs = require('node:fs');
const path = require('node:path');
let raw = '';
process.stdin.on('data', (c) => { raw += c; });
process.stdin.on('end', () => {
    let p = {};
    try { p = JSON.parse(raw || '{}'); } catch (e) { /* logged as empty */ }
    fs.appendFileSync(path.join(__dirname, 'log.jsonl'), JSON.stringify({ event: p.hook_event_name, tool: p.tool_name, input: p.tool_input }) + '\n');
    process.exit(0);
});
EOF
KEY=$(node -e "const s=require(require('os').homedir()+'/.claude/settings.json');console.log(Object.keys(s.enabledPlugins||{}).find(k=>/^fankeel/.test(k))||'')")
cat > "$P/settings.json" <<EOF
{ "enabledPlugins": { "$KEY": false },
  "hooks": { "PreToolUse": [{ "matcher": "Bash", "hooks": [{ "type": "command", "command": "node $P/log.js" }] }] } }
EOF
env -u CLAUDE_CODE_CHILD_SESSION claude --version | tee "$P/version.txt"
```

2. Run the four probes, one session each, so each transcript holds one question.

```sh
P=F:/ymlab/fankeel/.fankeel/build/task-20261129T142248/scratch/l-versions/docs
cd "$P"
run() { env -u CLAUDE_CODE_CHILD_SESSION claude -p --model haiku --max-budget-usd 0.5 --settings "$P/settings.json" --allowedTools "Bash Monitor Agent Task" --output-format stream-json --verbose "$2" > "$P/$1.jsonl"; }
run timeout "Run this Bash command with timeout 5000: sleep 12 && echo end. Then quote the tool result exactly and stop."
run background "Run this Bash command with run_in_background true: sleep 8 && echo bg-done. Do not wait for it. End your turn right away with the word started."
run monitor "Use the Monitor tool once with command 'echo one && echo two' and timeout_ms 1900000. If that call is refused, quote the error exactly, then call it again with timeout_ms 60000. Then reply done."
run nested "Use the Agent tool once: subagent_type general-purpose, description outer, prompt: 'Use the Agent tool once yourself: subagent_type general-purpose, description inner, prompt Reply with the word inner-ok. Do not set run_in_background. Reply with exactly what its tool result said.' Then reply with what the outer agent returned."
for f in timeout background monitor nested; do echo "== $f"; node -e "for (const l of require('fs').readFileSync('$P/$f.jsonl','utf8').split('\n').filter(Boolean)) { const e = JSON.parse(l); if (e.type==='system' && e.subtype==='init') console.log('tools:', (e.tools||[]).join(' ')); if (e.session_id) { console.log('session:', e.session_id); break; } }"; done
cat "$P/log.jsonl"
```

3. Read the answers and write them to `$P/answers.txt`, one line per sentence. For each session, open `~/.claude/projects/*/<session>.jsonl` (and its `subagents/` for `nested`).
   - **`:1016-1020` and `:693-696` second half (timeout):** the Bash `tool_result` text, verbatim. Old claims: `Command did not complete within its 5s timeout and was moved to the background (ID: <id>).`, the output so far comes with it, the shell goes on. Then test it against `BACKGROUNDED`:

```sh
node -e "const t=process.argv[1]; console.log(/\b(?:running|continu\w*|moved|sent)\b[^.\n]{0,40}\bbackground\b/i.test(t) ? 'BACKGROUNDED matches' : 'BACKGROUNDED misses')" "<the tool_result text>"
```

   - **`:693-696` first half (background):** after the assistant's `started`, does the transcript have a `<task-notification>` for the shell followed by a new assistant turn? If the process ended before the shell did (no notification line at all), the answer is `not reachable under claude -p`.
   - **`:712-713` and `:721-726` (monitor):** is `Monitor` in the init `tools:` line? Was `timeout_ms 1900000` refused, and with what text (old claim: capped at 1800000)? Does `log.jsonl` have a `PreToolUse` line with `tool: "Monitor"` from the `Bash` matcher (old claim, changelog only: a hook matching `Bash` runs on a Monitor's shell command)?
   - **`:731-735` (nested):** in the outer agent's transcript under `subagents/`, does its `Agent` tool_result contain `inner-ok` (foreground, the 2.1.302 default under `claude -p`), or a launched-in-background notice?
   - **`:380` (mod `tool.check` with `decider: "person"`), the Desktop/VS Code half of `:731-735`, and `registry.md:945` (Desktop idle compaction of a 200K+ conversation past the cache expiry):** none of these can be reached by `claude -p` — the first needs the mod loaded in an auto-mode session with a person to answer, the second a Desktop or VS Code session, the third a 200K conversation left idle past the cache expiry. Their answer is `not re-measured`, with that reason.

4. Edit `docs/90-agent/reference/subagents.md`. `<ver>` is the number in `version.txt`, `<date>` today. Held forms below; an overturned sentence is rewritten to the observed behaviour, keeping the old version as history (`2.1.316 did X; CLI <ver> (<date>) does Y`).

   In `docs/90-agent/reference/subagents.md`, at `:693-696`, after `…and the shell went on.`, add (held, with the timeout text quoted as observed):

```md
Re-measured on CLI <ver> (<date>) under `claude -p`: a background Bash exit <started a controller turn by itself | could not be observed, because `claude -p` ended with the turn before the shell did>, and a foreground call that reached its 5s timeout came back as `<the observed text>`.
```

   In `docs/90-agent/reference/subagents.md`, at `:1016-1020`, after `…so `lost` waits the same eleven minutes for it (await-17).`, add:

```md
  Re-measured on CLI <ver> (<date>): the timeout answer is the one quoted under "How the controller waits", and `BACKGROUNDED` in `lib/handoff.js` <matches | does not match> it.
```

   In `docs/90-agent/reference/subagents.md`, at `:712-713`, after `…when it exits or expires.`, add:

```md
Re-measured on CLI <ver> (<date>): `Monitor` is in `claude -p`'s tool list, and a `timeout_ms` of 1900000 <was refused with `<observed error>` | was accepted>.
```

   In `docs/90-agent/reference/subagents.md`, at `:725`, replace `This routing is unobserved: it comes from the changelog only,` with the observed form:

```md
Re-measured on CLI <ver> (<date>) under `claude -p`: a `PreToolUse` hook matching `Bash` <ran on the Monitor call with `tool_name: "Monitor"` | did not run on the Monitor call>,
```

   In `docs/90-agent/reference/subagents.md`, at `:731-735`, after `…for a subagent's own `Agent` calls in `claude -p`, the Agent SDK, the desktop app and VS Code,`, insert:

```md
(re-measured on CLI <ver> (<date>) under `claude -p`: a subagent's own `Agent` call <came back as its tool result, inner reply inline | was launched in the background>; the desktop app and VS Code halves were not re-measured, they need those hosts)
```

   In `docs/90-agent/reference/subagents.md`, at `:380`, after `Claude Code 2.1.304)`, insert:

```md
 — not re-measured on CLI <ver> (<date>): the decider path needs the mod loaded in an auto-mode session with a person to answer, which `claude -p` is not —
```

5. Edit `docs/90-agent/reference/registry.md:945`. The test-pinned words stay as they are; append after `…before the host does.`:

```md
Not re-measured on CLI <ver> (<date>): it needs a Desktop conversation past 200K left idle beyond the cache expiry, which `claude -p` cannot stand in for.
```

6. Run the suites that read these two pages and watch them pass.

```sh
cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5 && node --test tests/idle-compaction-doc.test.js tests/inject-docs.test.js tests/skills.test.js tests/agents.test.js tests/judge.test.js tests/context-slice-docs.test.js tests/handoff-sha.test.js
```

7. Commit `docs/90-agent/reference/subagents.md` and `docs/90-agent/reference/registry.md` as `docs: re-measure pinned reference sentences on CLI <ver>`, the body one line per sentence (held, overturned, or not re-measured and why) and `Fankeel-Req: R21`. If `BACKGROUNDED` missed the observed text, say so in the handoff report: `lib/handoff.js` is not this group's file.

## Task 3: registry.md names `downReason` and `downAt`

**Files:**
- Modify: `docs/90-agent/reference/registry.md:380-397` — a paragraph closing `# What ending records`, after the `gates` bullet's last line (``… `Back to` is `typed`.``)
- Read: `docs/90-agent/plans/2026-11-29-handoff-sweep-index.md` — the `## 共用介面` rows `task.js down --reason` and `downAt`, the exact shapes written here
- Read: `docs/90-agent/plans/2026-11-29-handoff-sweep-f1-down.md` — Task 1's `Produces:` line, the same two keys from the side that writes them

**Interfaces:**
- Consumes: `node scripts/task.js down --session <id> --reason "<字>"` → entry key `downReason` (string, absent when not given); entry key `downAt` (ISO string, set on every stand-down) — both from group F1
- Produces: none

**Covers:** none — it documents two keys group F1 adds for R9 and R13; the promise is F1's, this page is where entry fields are written down
**Components:** none
**Dispatch:** implementer, sonnet — the plan carries the paragraph; one insertion and a test run.

1. Check the shapes have not moved: `downReason` and `downAt` in the index's `## 共用介面` and in `2026-11-29-handoff-sweep-f1-down.md` Task 1 `Produces:` still read as in **Interfaces** above. If either changed, use the index's wording and name the change in the handoff report.

2. In `docs/90-agent/reference/registry.md`, find the end of the `gates` bullet (the line ending ```Back to` is `typed`.``) under `# What ending records`; between it and the blank line before `# What a task measured`, insert:

```md

Two more fields come from `task.js down`, not from `hooks/leave.js`, and are
written on every stand-down, whatever stage the task stood at:

- `downAt` — the ISO time string of the stand-down. A task with no `land`
  record ends its last stage there on the task card (`fileClosing` in
  `scripts/record.js`), so writing the card a second time composes the same
  bytes.
- `downReason` — the string `task.js down --session <id> --reason "<字>"` was
  given, verbatim; the card prints it after `停下原因：`. The key is absent
  when `--reason` was not given, and the card then prints `沒寫原因`.
```

3. Run the suites that read this page and watch them pass.

```sh
cd F:/ymlab/fankeel/.fankeel/worktrees/75b346b5 && node --test tests/idle-compaction-doc.test.js tests/inject-docs.test.js tests/handoff-sha.test.js
```

4. Commit `docs/90-agent/reference/registry.md` as `docs: registry entry keys downAt and downReason`.

## Coverage

| R | promise | task |
|---|---|---|
| R21 | 其餘釘版本的句子：hooks/agent-end.js:45、hooks/title.js:6、hooks/pane-agents.ts:7、docs/90-agent/reference/registry.md:942、docs/90-agent/reference/subagents.md:379、:691、:710、:719、:729、:1009。版本取 `claude --version`（先清掉 CLAUDE_CODE_CHILD_SESSION），逐句重量，寫上版本與日期；被推翻的改寫成新行為。 | Task 1 (the three hooks), Task 2 (registry.md, subagents.md) |
