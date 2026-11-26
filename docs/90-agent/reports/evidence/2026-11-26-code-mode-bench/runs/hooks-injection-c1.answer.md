**Verdict:** injection isn't all unconditional, since most of it depends on session state. One block needs a prompt keyword, and one `additionalContext` depends on the file path. In the code I read, no coding rule loads because you Read, Edit or Write an ordinary source file.

Paths are under `F:/ymlab/fankeel-dist/`. Registration is in `.claude-plugin/plugin.json`; `hooks/hooks.json` only loads `mod.ts`. Sizes are in characters; "n/m" means not measured. "Active" means the session has an active fankeel task.

| Hook: event, matcher | Text the model gets: when, size |
|---|---|
| `inject`: UserPromptSubmit, all | Init block on `/fankeel` without a task: 1195 with only a session ID. Active: stage block every prompt, 2451–2708 on a sample task; some machine turns get a shorter one. Optional queued, tune and waiting lines (`:382`) |
| `carry`: SessionStart, `startup\|clear\|fork\|resume` | Orphaned or handed-off tasks; on resume, only an open-gate reminder; n/m |
| `brief`: SubagentStart, all | Active: subagent brief at each start or wake; trimmed toward 9500; a late stage agent gets none (`:169`) |
| `resume`: PostToolUse, AskUserQuestion | Active: stage rules after each answer, plus board and tune notes; n/m (`:167`) |
| `budget`: PreToolUse and PostToolUse, all | Active subagents: after each tool at 300k tokens or more, a short notice (`:191`). Denials at 450k, for long hand-backs or pending children, and for a judge's unlimited Read |
| `gate-write`: PostToolUse, `Write\|Edit` | Invalid handoff gate only: error list, length varies (`:83`) |
| `touch`: PostToolUse, `Edit\|Write\|NotebookEdit` | None; records file claims |
| `guard`: PreToolUse, edit, shell and Agent matchers | Deny or ask reasons. A sensitive-word commit warning is `additionalContext` (`lib/sensitive.js:238,250`) |
| `gate`: PreToolUse, AskUserQuestion | Denial reasons or a rewritten question (`updatedInput`); n/m |
| `title`: PreToolUse, `Agent\|Task` | Rewrites description and sometimes model or agent type; no `additionalContext` (`:54`) |
| `dispatch-gate`: PreToolUse, `Agent\|Task` | Ask reason past the in-flight limit; quota note as `additionalContext` (`:260`) |
| `relay-cap`: PreToolUse, send-message tools | Denies long messages (cap 2000) |
| `wake-gate`: PreToolUse, send-message tools | Denies waking an agent that already handed back |
| `wrap-up`: PreToolUse, `mcp__ccd_turn__wrap_up` | Denies when a decision should be handled first |
| `stop`: Stop, all | Conditional block reason: idle stage, judgement reply, neighbor wait or phone message |
| `agent-end`: SubagentStart and SubagentStop, all | Can block with a reason (`:113`), such as an over-cap return; otherwise records |
| `stop-failure`, `leave`: StopFailure, SessionEnd | No injection found by search |
| `mod.ts` and the modules it loads | `mod.ts` only marks who answers an ask and records spawns. `compact.ts:154` passes compaction instructions. A search of the other `.ts` files found no context injection; I didn't read them all |

**Prompt keyword: yes.** The init block requires a prompt starting with `/`, `@` or `$` plus `fankeel` or `fankeel:fankeel`:
- `hooks/inject.js:42`: `/^[/@$]fankeel(:fankeel)?(\s|$)/i`
- `hooks/inject.js:122-123` applies it when there's no active task, or only a taskless init or ask record.
- Once a task is active, the stage block needs no keyword. `<task-notification>` prompts only change or omit parts (`:282-309`).

**`additionalContext` keyed on `tool_input.file_path`: yes, one, in PostToolUse.**
- `lib/guard.js:86`: `for (const key of ['file_path', 'notebook_path'])`
- `hooks/gate-write.js:261`: `const written = targetOf(payload);`
- `hooks/gate-write.js:270`: `if (!file || normalize(written) !== normalize(file)) return;`
- `hooks/gate-write.js:286-288`: emits `additionalContext: 'fankeel: the json gate block just written to ' + file + ' is invalid at '`

It also requires an active task, a matching in-flight agent and an invalid gate. It checks the stage's own handoff file after the write; it isn't a general per-path rule. I found no PreToolUse `additionalContext` keyed on the path.

**Other path-based rules (denials or asks, not `additionalContext`):**
- **Judge reads:** `hooks/budget.js:81-86` denies a `fankeel-judge` Read with no limit, except for `-brief.md` files.
- **Over budget:** `hooks/budget.js:178-180` still allows Write and Edit under `.fankeel/build/`.
- **Agent and controller writes:** `hooks/guard.js:307-338` limits where some agents and controlled stages can write.
- **Protected files:** `lib/guard.js:1177-1179` matches fankeel profile and session files during pre-answered tasks; `hooks/guard.js:354-358` asks or denies.
- **Claimed files:** `hooks/guard.js:429-436` asks or denies when another live session claims the file and guard mode is on.

None of these path rules fires just because a Read touches a particular source file.

I only read the code and ran its size functions; I didn't trigger any hooks.