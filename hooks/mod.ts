import type { Register, EngineInterface } from 'claude-code'
// @ts-ignore TS5097: the engine loads a .ts import; the validator's compiler options have no allowImportingTsExtensions (2.1.332)
import { register as compact, parentOf } from './compact.ts'
// @ts-ignore TS5097: the engine loads a .ts import; the validator's compiler options have no allowImportingTsExtensions (2.1.332)
import { register as pane } from './pane.ts'

// hooks/brief.js reads this record (hooks/brief.js spawnRecord): a subagent has
// neither transcript nor meta file while its SubagentStart hook runs, and the
// mod sees what the hook cannot. Same name rule on both sides.
const SPAWN_ID = /^[\w.-]+$/
const PROMPT_MAX = 200

// hooks/dispatch-gate.js opens every ask with these words (its `head`, :121),
// and lib/guard.js opens a pre-answered task's hard-stop ask with STOP_PREFIX;
// tests/mod-decider.test.js reads both sources for them.
export const GATE_PREFIX = 'fankeel: this is Agent call '
export const STOP_PREFIX = "fankeel: this task's gates are pre-answered"
// The tools whose ask a person answers: the Agent gate, and the two shells
// hooks/guard.js stops (its SHELL_TOOLS less Monitor, which only blocks or
// asks). A matcher array is one-of (index.d.ts MatcherValue), so one
// registration covers the three.
export const PERSON_TOOLS = ['Agent', 'Bash', 'PowerShell']

type Verdict = { decision: string; reason?: string; decider?: string; [k: string]: unknown }

// A dispatch-gate ask and a pre-answered hard stop's ask are the person's to
// answer, never the auto-mode classifier's (CC 2.1.304 decider "person"):
// engine waits for that person — on 2026-11-04 a verify agent sat 40 minutes on
// a git push. While the user is away hooks/guard.js denies a hard stop instead
// and queues it (docs/03-decisions/2026-11-06-away-queue.md), so no such ask
// reaches here then. Every other verdict passes as it came.
export function personDecides(out: Verdict): Verdict {
  if (!out || out.decision !== 'ask' || typeof out.reason !== 'string') return out
  if (!out.reason.startsWith(GATE_PREFIX) && !out.reason.startsWith(STOP_PREFIX)) return out
  return { ...out, decider: 'person' }
}

// The registry root the way hooks/pane.ts findEntry finds it, written again: the
// engine follows $ only into a function of this file. The nearest ancestor of the
// session's root that holds this session's registry file; null where there is none.
async function spawnRoot($: EngineInterface): Promise<string | null> {
  const id = await $.session.id()
  let dir: string | null = await $.session.root()
  while (dir) {
    const root = dir.replace(/[\\/]+$/, '')
    if (await $.fs.exists(`${root}/.fankeel/sessions/${id}.json`)) return root
    dir = parentOf(dir)
  }
  return null
}

export const register: Register = (on, options) => {
  compact(on, options)
  pane(on, options)

  // The classic PreToolUse hooks (hooks/dispatch-gate.js, hooks/guard.js) have
  // already asked inside next(e); this only names who may answer that ask.
  on('tool.check', { tool: PERSON_TOOLS }, async ($, e, next) => {
    const out = await next(e)
    return personDecides(out as unknown as Verdict) as unknown as typeof out
  })

  // A write that cannot happen is said once; the spawn goes on either way.
  let said = false
  on('agent.spawn', async ($, e, next) => {
    const out = await next(e)
    const agentId = out.agentId
    if (!agentId || !SPAWN_ID.test(agentId)) return out
    try {
      const root = await spawnRoot($)
      if (!root) return out
      const first = String(e.prompt ?? '').split(/\r?\n/, 1)[0] ?? ''
      const record = {
        prompt: [...first].slice(0, PROMPT_MAX).join(''),
        subagentType: e.subagentType ?? '',
        parentAgentId: e.parentAgentId ?? '',
        at: new Date().toISOString(),
      }
      await $.fs.write(`${root}/.fankeel/build/spawn/${agentId}.json`, JSON.stringify(record))
    } catch (err) {
      if (!said) {
        said = true
        $.ui.log(`fankeel spawn: record of ${agentId} not written, ${String(err)}`, { to: 'debug' })
      }
    }
    return out
  })
}
