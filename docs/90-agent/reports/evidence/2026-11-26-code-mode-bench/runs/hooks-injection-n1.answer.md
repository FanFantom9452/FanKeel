**Verdict:** not all injection is unconditional. One hook adds context based on the file written, and one block depends on the prompt's opening word. I found no standing rule that is first loaded when a file is touched. Paths are under `F:/ymlab/fankeel-dist/`.

Registration is in `.claude-plugin/plugin.json:11-255`; `hooks/hooks.json:2` only loads `mod.ts`. Sizes are in characters. "Active" means the session has an active task; "n/m" means not measured.

| Hook (`.js`): event, matcher | Text sent to the model | When; size |
|---|---|---|
| `inject`: UserPromptSubmit, all | Init block (`:184`); otherwise stage rules, task state and extra notes (`:382`) | Init: `/fankeel` with no task, 1195. Otherwise every active prompt: 2451–2708 by stage, before most extras. Short controller form: n/m |
| `carry`: SessionStart, `startup\|clear\|fork\|resume` | Reopened-gate line (`:68`) or handoff/orphan offer (`:112`) | When one applies; 141, offer n/m |
| `resume`: PostToolUse, AskUserQuestion | Stage rules and notes (`:170`) | Active answers, if non-empty; sample 2536 |
| `brief`: SubagentStart, all | Subagent or stage-agent brief (`:172`) | Active starts, except a late stage-agent wake; sample 1307; stage-agent target ≤9500 (`lib/render.js:910`) |
| `budget`: Pre/PostToolUse, all | Soft token warning (`:194`); hard-limit or hand-back refusals; judge Read refusal (`:86`) | Active subagents; warning on each call over the soft limit; n/m |
| `gate-write`: PostToolUse, `Write\|Edit` | Invalid gate JSON, with errors (`:86`) | Each bad write of its own handoff; n/m |
| `touch`: PostToolUse, `Edit\|Write\|NotebookEdit` | None; records the path as a claim (`:45`) | 0 |
| `guard`: PreToolUse, edit tools, `Bash\|PowerShell`, `Agent\|Task` | Allow/ask/deny reasons; commit-scan warning (`lib/sensitive.js:238,250`) | Conditional; n/m |
| `gate`: PreToolUse, AskUserQuestion | Refusal reasons, rewritten questions or answers (`:453-465`) | Conditional; n/m |
| `title`: PreToolUse, `Agent\|Task` | Rewrites call input (`:54`); a late override also shows a `systemMessage` | When something changes, not in auto mode; n/m |
| `dispatch-gate`: PreToolUse, `Agent\|Task` | Cost ask (`:258`); quota `additionalContext` (`:260`) | Over the call limit; quota note normally once per session per 7-day window; n/m |
| `relay-cap`: PreToolUse, SendMessage tools | Length refusal (`:43`) | Active, over 2000 |
| `wake-gate`: same | Refuses waking a finished agent (`:50`) | Conditional; n/m |
| `wrap-up`: PreToolUse, `mcp__ccd_turn__wrap_up` | Refusal (`:67,72`) | Active, call asks for a decision; n/m |
| `agent-end`: SubagentStart/Stop, all | Block reason on stop (`:113`) | Unfinished shell, or return over 3000; n/m |
| `stop`: Stop, all | Block reason or phone message (`:104,117,128,142,163`) | Conditional; n/m |
| `stop-failure`, `leave`: StopFailure, SessionEnd | None | 0 |

`mod.ts` adds no prompt text in its own handlers: it marks who decides some asks (`:56-59`) and records agent spawns (`:63-85`). `compact.ts:196` passes instructions to compaction at a token threshold or when the user is away (n/m).

**Prompt keyword: yes, for the init block**
- The pattern is `/^[/@$]fankeel(:fankeel)?(\s|$)/i`, tested on the trimmed prompt (`hooks/inject.js:41-42`).
- It also needs no active task, or only a placeholder with no task (`:120-123`), and a valid session id (`:145`, `:180`).
- With an active task, the stage block needs no keyword (`:122`, `:379-383`). `<task-notification>` and `（手機）` prefixes change some side effects or extras (`:108`, `:282`).

**`additionalContext` keyed on `tool_input.file_path`**
- **PreToolUse: none.** The warnings there depend on the commit command and what it carries (`lib/sensitive.js:230-250`), or on quota (`hooks/dispatch-gate.js:260`).
- **PostToolUse: yes, only `gate-write.js`.** `const written = targetOf(payload);` (`hooks/gate-write.js:59`) reads `file_path` or `notebook_path` (`lib/guard.js:86-87`).
- It then requires `if (!file || normalize(written) !== normalize(file)) return;` (`hooks/gate-write.js:68`).
- It also needs an active task, a matching in-progress agent (`:57`, `:62-63`) and invalid content (`:79-81`). Only then does it send `additionalContext` (`:83-86`). This is validation feedback after the write.
- `budget.js`'s PostToolUse warning depends on token count, not path (`:190-195`).

**Path-dependent text sent as refusal or ask reasons, not `additionalContext`**
- **Write or Edit:** a stage agent writing outside its allowed place (Write only), or another subagent writing the handoff file (`hooks/guard.js:307-314`).
- **Profile files:** pre-answered tasks get an ask or deny (`hooks/guard.js:349-358`).
- **Claimed files:** a clash with another live session gets an ask or deny (`hooks/guard.js:429-436`; `lib/guard.js:200-207`).
- **Controlled stages:** main-session edits are denied except in the ask and scratch directories (`hooks/guard.js:326-336`).
- **Read:** a judge reading without `limit` is refused unless the path ends in `-brief.md` (`hooks/budget.js:80-87`). No Read hook adds file-specific `additionalContext`.
- **Hard token limit:** Write or Edit paths containing `.fankeel/build/` are exempt from the refusal (`hooks/budget.js:178-180`).

**Indirect effect:** claimed paths help choose which saved task facts go into a subagent brief (`lib/render.js:884`; `lib/facts.js:42-43`). This happens when the subagent starts, not when the file is touched.

**Coverage:** I read the command scripts and `mod.ts`, but only the relevant parts of `compact.ts`, `pane.ts` and the helper libraries. I didn't open the other `pane-*.ts` files; I only searched the `.ts` files for injection calls. Measured sizes come from sample tasks and will vary with real tasks and profiles.