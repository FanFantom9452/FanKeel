**Verdict:** injection is not all unconditional. One `PostToolUse` hook, `gate-write.js`, returns `additionalContext` only for a particular file path. No rule is injected on a Read, no `PreToolUse` injection depends on `file_path`, and I found no table mapping paths to rules.

Paths are under `hooks/`; registration is in `.claude-plugin/plugin.json:11-255`, and `hooks.json:2` loads only `mod.ts`. Unless noted, hooks need an active fankeel task. Sizes are characters.

| Hook | Event / matcher | Text the model receives | How often / size |
|---|---|---|---|
| inject | UserPromptSubmit / all | Stage block and rules, plus conditional notices (`inject.js:382`); init block (`:184`) | Every prompt in a task. Samples 2,440–2,659; init 1,195 without station or input lines. Short form for some controller machine turns (`:356`) |
| carry | SessionStart / `startup\|clear\|fork\|resume` | Handoff or orphaned-task offer (`carry.js:112`); open-gate notice (`:68`) | At most once per event, when eligible. Notice 141; offers not measured |
| resume | PostToolUse / AskUserQuestion | Stage rules, board, tuning and leaving notes (`resume.js:170`) | Each answer. Samples 2,667–2,886, including the missing-`gateAt` warning |
| brief | SubagentStart / all | Subagent or stage-agent brief (`brief.js:172`) | Each start; skips late wakes (`:142`). General samples about 1.3k; stage-agent trimming target 9,500 (`lib/render.js:910`) |
| gate-write | PostToolUse / `Write\|Edit` | Invalid gate-block errors (`gate-write.js:86`) | Each invalid write of the matching handoff; varies |
| budget | PreToolUse, PostToolUse / all | Context-budget warning after a tool (`budget.js:194`); denials (`:130-182`) | Warning on every subagent call at 300k+ tokens, a few hundred characters. Denials cover judge reads, long or early handbacks, and 450k+ tokens |
| dispatch-gate | PreToolUse / `Agent\|Task` | Quota note (`dispatch-gate.js:260`); over-limit ask reason (`:258`) | Note once per session per 7-day window if the marker writes, at 80%+; short. No task needed |
| guard | PreToolUse / edits, shells, `Agent\|Task` | No `additionalContext` of its own seen; ask/deny reasons (`guard.js:290,358,436`); commit-scan output (`:149`, builder not read) | When a rule trips; varies |
| gate | PreToolUse / AskUserQuestion | Refusals (e.g. `gate.js:810`), rewritten questions or answers (`:459,464`) | Conditional; varies |
| relay-cap | PreToolUse / send-message tools | Denial (`relay-cap.js:43`) | Each message over 2,000; short |
| wake-gate | Same | Denial (`wake-gate.js:50`) | Sends to a handed-back agent, except brain or judge |
| wrap-up | PreToolUse / `mcp__ccd_turn__wrap_up` | Denial (`wrap-up.js:67,72`) | Each call that asks for a decision |
| title | PreToolUse / `Agent\|Task` | Rewrites input (`title.js:54`); a `systemMessage` for a late override (`:53`) | When needed, not in auto mode; no task needed |
| agent-end | SubagentStart, SubagentStop | Block reason on Stop only (`agent-end.js:113`) | Pending shell, or final message over 3,000 |
| stop | Stop / all | Block reason or phone message (`stop.js:104-163`) | Conditional; phone needs only a registry entry |
| touch, stop-failure, leave | PostToolUse edits, StopFailure, SessionEnd | None seen; they record state | No injection |
| compact.ts | mod `turn.complete` | Compaction instructions (`compact.ts:154`) | At the threshold or when the user is away |
| mod.ts | mod `tool.check`, `agent.spawn` | No text added (`mod.ts:56-85`) | No injection |

**File-path condition**
- The matcher is only `Write|Edit` (`plugin.json:61`). The script reads the target with `targetOf(payload)` (`gate-write.js:59`), which checks `file_path` (`lib/guard.js:86`).
- It exits unless `normalize(written) !== normalize(file)` is false (`gate-write.js:68`). Here `file` is this agent's current-stage handoff.
- It also needs a matching in-flight agent mark (`:62-63`) and an invalid block (`:81`). It reports validation errors, not a rule about that path.
- **Other path checks:** these deny or ask rather than add context. The judge's Read check exempts `-brief.md` (`budget.js:85`). `guard.js` checks handoff, scratch, profile and claimed-file paths (`:307-368`, `:429`).
- `budget.js:194` is also `PostToolUse` context, but depends on token count, not path.

**Prompt conditions**
- **Init block:** with no active task, or only a placeholder, it needs a prompt matching `^[/@$]fankeel(:fankeel)?(\s|$)` and a valid session ID (`inject.js:41-42,122-145,180`). This is a command-prefix check, not a search for keywords anywhere in the prompt.
- **Task block:** no keyword is needed. Task notifications suppress some added notices (`:282,302,309,382`). In controlled stages, handbacks and notifications can get the short block (`:346-357`).
- So stage rules depend on task state and stage, not on the file being touched.

**Coverage:** I read `plugin.json`, `mod.ts`, all the `.js` hooks except `gate.js` lines 1–359 on the first pass (read afterwards), and `compact.ts`. In `pane.ts`, I read only lines 1370–1454 plus search hits. I **did not fully read** it or the `pane-*.ts` files. Searches of them showed no context-injection call, which is weaker evidence than a full read. I read only parts of `lib/render.js`.

**Size limits:** samples used a made-up bounded task on the full route, with no profile, claims or neighbors, at this checkout's path. Real blocks will differ.