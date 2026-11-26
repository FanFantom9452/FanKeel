**Verdict:** not all injection is unconditional. No rule is added when a file is **Read**. One `PostToolUse` hook returns `additionalContext` depending on `file_path`, and one prompt keyword (`/fankeel`) switches on the init block.

**Registration:** the command hooks are in `.claude-plugin/plugin.json`. `hooks/hooks.json:2` only loads `mod.ts`. "Active" below means this session has an active fankeel task. Sizes are in characters.

| Hook: event, matcher | Text sent to the model | When | Size |
|---|---|---|---|
| `carry`: SessionStart, `startup\|clear\|fork\|resume` | Handed-off or orphaned tasks (up to 3 each); on resume, "ask the open gate again" | Only if one exists; no orphans on startup | Reopen line 141; others not measured |
| `inject`: UserPromptSubmit | Active: stage block, sometimes shortened, plus notices (away, queued, stuck, tune, waiting). Otherwise: init block on `/fankeel` | Every prompt when active | Sample blocks 2451–2708 (cap constant 2640); init 1195 without optional lines |
| `resume`: PostToolUse, AskUserQuestion | Stage rules, plus board, tune and leaving notes | Each answer when active | Not measured |
| `budget`: PreToolUse and PostToolUse, all tools | Post: soft token-budget warning. Pre: refusals for budget, judge reads and hand-backs | Subagents; warning on every call past the limit | Short, not measured |
| `gate-write`: PostToolUse, `Write\|Edit` | "json gate block … is invalid" | Each bad write of the handoff file | Grows with errors |
| `touch`: PostToolUse, `Edit\|Write\|NotebookEdit` | None; records the claimed path | n/a | 0 |
| `brief`: SubagentStart | Subagent or stage-agent brief | Each subagent when active; skips a stage mismatch | `BRIEF_MAX` 9500 for trimming; actual not measured |
| `agent-end`: SubagentStart and SubagentStop | Can block with a reason (pending shell or over cap) | When that applies | Not measured |
| `guard`: PreToolUse, edit tools, shells, `Agent\|Task` | Allow/ask/deny reasons only, no `additionalContext` | When a check hits | Short, not measured |
| `gate`: PreToolUse, AskUserQuestion | Refusals; may change questions or fill in answers | When a check or answer applies | Not measured |
| `title`: PreToolUse, `Agent\|Task` | Rewrites description, model or agent type | Not in auto mode | n/a |
| `dispatch-gate`: PreToolUse, `Agent\|Task` | 7-day quota note; asks past the in-flight limit | Note once per reset window, from 80% | One or two sentences |
| `relay-cap`, `wake-gate`: PreToolUse, SendMessage tools | Refusals: over 2000 characters, or agent already handed back | When hit | Short |
| `wrap-up`: PreToolUse, `mcp__ccd_turn__wrap_up` | Refuses a next-step box that asks for a decision | When active | Short |
| `stop`: Stop | Block reason (idle stage, neighbour wait, reply check) or phone message | When hit | Varies |
| `stop-failure`: StopFailure; `leave`: SessionEnd | No injection seen | n/a | 0 |
| `mod.ts` and the modules it loads | No context added; `compact.ts` passes instructions to compaction; panes showed no injection in my search | Token threshold or away | Not measured |

**Prompt keyword**
- `hooks/inject.js:42`: `/^[/@$]fankeel(:fankeel)?(\s|$)/i`
- `hooks/inject.js:123`: `const starting = startsFankeel(payload.prompt);`
- `hooks/inject.js:184`: `additionalContext: renderInit({ sessionId, station: page, serve, input }),`
- This applies when there is no active task, or it is still at the init or ask stage with no task name (`:120-122`). The init block also needs a usable session path (`:145`).
- With an active task, the block is sent without any keyword (`:381-382`). The prompt and transcript only affect extras and whether it is shortened (`:282-303`, `:349-357`).

**`additionalContext` keyed on `tool_input.file_path`: yes, only `gate-write`**
- `lib/guard.js:86`: `for (const key of ['file_path', 'notebook_path'])`
- `hooks/gate-write.js:59`: `const written = targetOf(payload);`
- `hooks/gate-write.js:68`: `if (!file || normalize(written) !== normalize(file)) return;`
- `hooks/gate-write.js:86`: `additionalContext: 'fankeel: the json gate block just written to ' + file + ' is invalid at '`
- It also needs an active task, a running-agent record matching this `agent_id` and stage (`:57-63`), and an invalid block (`:81`). It is a check on the output, not guidance given before editing.
- The other `additionalContext` outputs in these two events don't depend on the path: `hooks/budget.js:190` uses token count, `hooks/dispatch-gate.js:260` uses quota, and `hooks/resume.js:170` follows an answered question.

**Path-dependent text sent another way (a refusal or question reason)**
- **Read:** `hooks/budget.js:82-86` refuses a `fankeel-judge` Read with no limit unless the path ends in `-brief.md`: `if (/-brief\.md$/i.test(String(input.file_path || ''))) return null;`. This is the only Read-specific rule I found; the token-budget refusal also covers Reads, whatever the path.
- **Write/Edit:** `hooks/guard.js:309-312` protects brain and handoff files. `:354-358` applies pre-answered file stops. `:429-436` handles files another session has claimed.
- **Controlled stage:** `hooks/guard.js:326-335` blocks the main session's writes, except ask briefs and scratch files.

**Coverage:** I read most JS hooks with comment and import lines removed. For `gate.js` I read only matching output lines and one output section, and for `agent-end.js` and `leave.js` only matches or excerpts. I searched the `.ts` files and read excerpts, not every line. Block and init sizes come from running the renderers with sample data, so real sizes will differ.