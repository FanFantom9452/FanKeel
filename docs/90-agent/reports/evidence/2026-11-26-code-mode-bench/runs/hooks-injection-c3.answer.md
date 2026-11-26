**Verdict:** injection isn't all unconditional; most of it depends on task state. I found no per-path rule loading. One PostToolUse hook does return `additionalContext` based on `tool_input.file_path`.

- **File path, `additionalContext`: yes, one case.** `hooks/gate-write.js:59` reads `const written = targetOf(payload);`, which is `file_path` or `notebook_path` (`lib/guard.js:86`).
  - `:68` reads `if (!file || normalize(written) !== normalize(file)) return;`, and `:83-86` emits the context.
  - It fires only when a marked stage agent in an active task writes its own handoff file with an invalid gate block. The text is an error message, not a stored rule.
- **File path, denial text:** these reach the model, but not as `additionalContext`.
  - Read: `hooks/budget.js:81-86`, for the `fankeel-judge` subagent only. A Read with no limit is refused unless the path matches `/-brief\.md$/i.test(String(input.file_path || ''))`.
  - Write/Edit: protected profile files (`hooks/guard.js:354-358`, `lib/guard.js:1179`) and brain or handoff writes (`guard.js:307-312`).
  - Edit/Write/NotebookEdit: controller writes (`guard.js:326-333`, with brief and scratch paths exempt) and clashes between sessions (`:409-436`).
- **PreToolUse `additionalContext`:** none is keyed on `file_path`. It comes from the quota note (`dispatch-gate.js:260`) and the commit scan (`lib/sensitive.js:238,250`, via `guard.js:136-149`).
- **Prompt keyword:** the init block needs `/^[/@$]fankeel(:fankeel)?(\s|$)/i` (`inject.js:41-42`, `:123`, `:181`) and no real active task. With an active task, any prompt gets the stage block.

Registration is in `.claude-plugin/plugin.json`. `hooks/hooks.json` only loads `mod.ts`. "Task" below means an active fankeel task. Sizes are limits from the code, not measured output.

| Hook (registration line): event, matcher | Injected text; how often; size |
|---|---|
| `carry` (12): SessionStart, `startup\|clear\|fork\|resume` | Handoff or orphaned-task offers (`:103-112`), or on resume an open-gate reminder (`:68`). Once per start, if one applies, never in a subagent. Up to 3 of each; reminder about 150 chars. |
| `inject` (25): UserPromptSubmit, none | Task: stage rules and status, plus any stuck, returned-user, queued, tune or waiter lines (`:379-382`); a shorter form for some machine turns (`:377`). Every prompt. Init block: keyword only. Host limit 10,000 (`lib/render.js:696`). |
| `resume` (39): PostToolUse, `AskUserQuestion` | Stage rules, plus board, tune or leaving notes (`:118-170`). After each such call in a task. Not measured. |
| `touch` (50): PostToolUse, `Edit\|Write\|NotebookEdit` | No context output found. |
| `gate-write` (61): PostToolUse, `Write\|Edit` | The invalid-gate error above. Each bad write; grows with the error count. |
| `budget` (75, 235): PostToolUse and PreToolUse, none | Soft-limit notice after each subagent tool call at 300k tokens or more (`:190-195`), a few hundred chars. Denials: 450k limit, long hand-back, pending children, judge Read (`:128-182`). |
| `brief` (87): SubagentStart, none | Subagent brief (`:166-172`) at each start or wake in a task. A brain sent for another stage gets none (`:142`). Content varies by agent type; trimmed toward 9,500 (`lib/render.js:910`). The dispatch prompt's first word selects the brain's stage. |
| `agent-end` (93, 105): SubagentStart and SubagentStop, none | No context; can block with a reason (`:113`). |
| `stop` (117): Stop, none | Conditional block reasons, including phone messages (`:104-163`). |
| `stop-failure` (129), `leave` (247): StopFailure, SessionEnd | No context output found. |
| `guard` (142, 164, 175): PreToolUse, edit tools, `Bash\|PowerShell`, `Agent\|Task` | Conditional ask or deny reasons; commit warning as context. |
| `gate` (153): PreToolUse, `AskUserQuestion` | No `additionalContext`; rewrites input (`:459-464`) or denies. |
| `title` (186): PreToolUse, `Agent\|Task` | No context; rewrites the description (`:54`). |
| `dispatch-gate` (197): PreToolUse, `Agent\|Task` | Ask when over the in-flight limit (`:232-258`). Quota note from 80% by default (`:37`, `:221-222`), limited by `firstQuota`. One or two sentences. |
| `relay-cap`, `wake-gate` (208, 214): PreToolUse, send-message tools | Denial only: message over 2,000 chars (`relay-cap.js:43`), or agent already handed back (`wake-gate.js:50`). |
| `wrap-up` (225): PreToolUse, `mcp__ccd_turn__wrap_up` | Denial only (`:67-72`). |

**TypeScript mod**
- `compact.ts:49-69` builds summary instructions for compaction, about 1k chars plus the task name. Its `turn.complete` handler triggers this at a token threshold or when you're away.
- `mod.ts:56-90` only sets who may answer a permission prompt and records agent spawns.
- I only searched the `pane*.ts` files for injection calls and found none. The `tool.call` handler I read in `pane.ts:1395` only observes.

**Limits:** this comes from reading and searching the source. I didn't run any hooks or read every shared library.