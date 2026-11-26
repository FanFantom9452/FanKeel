**Verdict:** injection isn't all unconditional. One non-blocking rule message is keyed on a Write/Edit path. Several denials also depend on the path. The only keyword trigger is `/fankeel`.

`hooks/hooks.json:2` only loads `mod.ts`; the command hooks are registered in `.claude-plugin/plugin.json:11-255`. Sizes are in characters. "Measured" means a sample task with no profile; other sizes weren't measured. Paths are under `hooks/` unless shown otherwise.

| Hook: event / matcher | Text the model gets | How often; size |
|---|---|---|
| `carry`: SessionStart / `startup\|clear\|fork\|resume` | Reopened gate (`carry.js:68`) or handoff/orphan offer (`:103-112`) | At session start, if applicable; gate 141 |
| `inject`: UserPromptSubmit / none | Init block if inactive (`inject.js:181-184`); otherwise stage rules and extra notes (`:382`) | Every active-task prompt. Init 1,195; stage block 2,451–2,708 (measured at reference root), plus extras. Some machine turns get a shorter block (`:349-357`) |
| `resume`: PostToolUse / AskUserQuestion | Stage restatement and notes (`resume.js:167-171`) | Each answer in an active task; 2,446–2,631 on three stages |
| `brief`: SubagentStart / none | Subagent brief (`brief.js:166-173`) | Active task; skips late wake of a stage agent. General agent about 1,285; trimmed toward 9,500 at reference root (`lib/render.js:910`) |
| `budget`: Pre + PostToolUse / none | Soft-limit note (`budget.js:191-197`); denials for budget, long hand-back, unfinished children, judge reads (`:128-186`) | Soft note after every subagent call over the limit; a few hundred |
| `gate-write`: PostToolUse / `Write\|Edit` | Invalid gate block errors (`gate-write.js:83-90`) | Each invalid matching write; varies with errors |
| `touch`: PostToolUse / `Edit\|Write\|NotebookEdit` | Nothing; records claims (`touch.js:42-45`) | n/a |
| `guard`: PreToolUse / edit tools, shells, `Agent\|Task` | Ask/deny reasons (`guard.js:184-495`); commit scan result (`:149`) | Only when a check hits; varies |
| `gate`: PreToolUse / AskUserQuestion | Deny reasons, rewritten questions or answers (`gate.js:452-466`); `systemMessage` | Conditional; varies |
| `title`: PreToolUse / `Agent\|Task` | Rewrites the description and sometimes model or agent type (`title.js:53-54`) | Not in auto mode |
| `dispatch-gate`: PreToolUse / `Agent\|Task` | Quota `additionalContext` (`dispatch-gate.js:260`); ask reason (`:257-258`) | Quota once per session and window; ask past the call limit; a few hundred |
| `relay-cap`: PreToolUse / send-message tools | Deny (`relay-cap.js:43-44`) | Message over 2,000; a few hundred |
| `wake-gate`: same matcher | Deny (`wake-gate.js:50-52`) | Waking an agent that already handed back |
| `wrap-up`: PreToolUse / `mcp__ccd_turn__wrap_up` | Deny (`wrap-up.js:67-72`) | Box contains a question or actions |
| `agent-end`: SubagentStart + Stop / none | Stop-block reason (`agent-end.js:113`) | Pending shell, or reply over 3,000 |
| `stop`: Stop / none | Block reason or phone message (`stop.js:104,117,128,142,163`) | Conditional; varies |
| `stop-failure`: StopFailure; `leave`: SessionEnd | Nothing; record only | n/a |
| `compact.ts`: turn.complete | Compaction instructions (`compact.ts:55-69,154`) | At the token threshold or when the user is away |
| `mod.ts`: tool.check, agent.spawn | No injected text; sets who decides, logs spawns (`mod.ts:56-85`) | n/a |

**Does any Pre/PostToolUse hook return `additionalContext` keyed on `tool_input.file_path`? Yes, `gate-write.js`.**
- `lib/guard.js:86` reads `file_path` or `notebook_path`.
- `gate-write.js:59` gets that target, and `:68` exits unless `normalize(written) !== normalize(file)` is false, meaning it is this stage's handoff file.
- `:83-86` returns `additionalContext`.
- It also requires an active task (`:57`), a matching running subagent (`:62-63`) and an invalid gate block (`:81`). A Read never triggers it.

The other two `additionalContext` outputs from these events aren't keyed on a path: the budget note uses token count (`budget.js:190`), and the quota note uses quota readings (`dispatch-gate.js:221-222`). `resume.js` is keyed on AskUserQuestion.

**Path-dependent rules delivered as ask/deny reasons, not `additionalContext`:**
- A subagent writing the handoff file is restricted (`guard.js:307-313`).
- Controller edits in a controlled stage are denied, except in the ask and scratch directories (`guard.js:326-336`).
- Profile-file edits under a pre-answered task are asked or denied (`guard.js:349-358`).
- Edits that collide with another session are checked by path (`guard.js:409-436`).
- A judge's Read without a positive `limit` is denied unless the file ends in `-brief.md` (`budget.js:81-87`). This applies to subagents in active tasks.

**Prompt keywords:** with no active task, the init block requires a prompt starting with `/fankeel`, `@fankeel` or `$fankeel`, optionally followed by `:fankeel` (`inject.js:41-42,123,145,180`). `/fankeel-audit` doesn't match. With an active task, injection needs no keyword (`inject.js:122,379`). The `<task-notification>` and `（手機）` prefixes only change side effects or extra lines (`:108,282`), and notifications can contribute to choosing the short block (`:349-357`).

**Coverage:** I read `hooks.json`, `mod.ts`, `compact.ts` and all the `.js` hooks. I didn't read the `pane*.ts` files in full: I read `pane.ts:1370-1469`. A search of the `.ts` files for hook registrations and injection calls found only observer, command and UI handlers in the pane code, and no `additionalContext`.