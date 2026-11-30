import type { Register, EngineInterface } from 'claude-code'

// Compacts the main conversation once its context reaches the profile's
// compact.at (MAIN_AT where nothing sets one, never when it is off), but only in a
// session that owns an active fankeel task: the user's own autoCompactEnabled
// is false, and other sessions keep that choice.
// The engine runs this module; it cannot require lib/, so MAIN_AT is written
// again here and tests/compact.test.js pins it to lib/profile.js's compact.at
// builtin. It is not lib/context.js HARD, the subagent cap hooks/budget.js enforces.
export const MAIN_AT = 350000

// lib/registry.js SESSION_ID: the registry file is named by this id.
export const SESSION_ID = /^[0-9a-fA-F][0-9a-fA-F-]{7,63}$/

type Entry = { project?: unknown; configDir?: unknown; task?: unknown; stage?: unknown; class?: unknown; active?: unknown; awayAt?: unknown }

export function parentOf(dir: string): string | null {
  const trimmed = dir.replace(/[\\/]+$/, '')
  const cut = Math.max(trimmed.lastIndexOf('/'), trimmed.lastIndexOf('\\'))
  if (cut < 0) return null
  if (cut === 0) return trimmed.length > 1 ? '/' : null
  return trimmed.slice(0, cut)
}

// hooks/inject.js noTask: active is exactly true, and an entry that only ran
// /fankeel (stage init, no task) is not in the mode yet. hooks/pane.ts opens
// the Pane on every entry this keeps, the ask entry among them (entry-9).
export function isActive(entry: Entry | null): boolean {
  if (!entry || entry.active !== true) return false
  return !(entry.stage === 'init' && !entry.task)
}

// ask-3: scripts/judge.js open writes { active: true, stage: 'ask', class: 'ask',
// task: '' } for a /fankeel-ask with no task (lib/stages.js ASK). It keeps the
// Pane, but a judge's question is no task to compact for, away or not.
export function compacts(entry: Entry | null): boolean {
  if (!entry || !isActive(entry)) return false
  return !(entry.stage === 'ask' && !entry.task)
}

// compact-9: what a long task loses at compaction is what the user said, not
// the bookkeeping. Measured 2026-11-26 over the 99 summaries in this
// project's transcripts: all were Claude Code's own auto compactions, all kept
// its built-in "4. Errors and fixes" and "6. All user messages" sections, and
// none held a line of this list — so whether these instructions are appended
// to that prompt or replace it is unmeasured. The three lines after the class
// say the cookbook's order (user corrections > errors > work in progress >
// work done) either way.
export function instructionsFor(id: string, entry: Entry, pluginRoot: string): string {
  // hooks/gate.js held a question back from a user who is away (awayAt):
  // hooks/inject.js asks it again on the user's next message, from the summary.
  const held = typeof entry.awayAt === 'number'
    ? ['- the question held back while the user was away, word for word with its options: ask it again on the user\'s next message']
    : []
  return [
    'fankeel: this session is running a fankeel task. The summary must keep, word for word:',
    `- session ${id} (every task.js call needs --session ${id})`,
    `- task: ${String(entry.task)}`,
    `- stage: ${String(entry.stage)}, class: ${String(entry.class ?? 'unknown')}`,
    '- every correction the user made, in the user\'s own words, and the approach it replaced',
    '- every approach that failed or that the user turned down, with why, so it is not tried again',
    '- when space runs short, keep in this order: user corrections, then errors, then work in progress, then work already done',
    '- the plan file path, the build group in progress, and every task already recorded complete',
    '- the agentId of every dispatched agent that has not returned yet, and what it was sent to do',
    '- the last handoff and commit file paths named in the conversation',
    '- the design.md and context.md paths under .fankeel/build/, when the conversation named them',
    ...held,
    `- the plugin scripts live under ${pluginRoot}/scripts`,
  ].join('\n')
}

// The registry root is the nearest ancestor holding .fankeel/sessions
// (lib/registry.js findStateRoot); looking for this session's own file there
// also skips a machine-wide registry that does not hold it.
async function findEntry($: EngineInterface, id: string): Promise<{ entry: Entry; root: string } | null> {
  let dir: string | null = await $.session.root()
  while (dir) {
    const root = dir.replace(/[\\/]+$/, '')
    const file = `${root}/.fankeel/sessions/${id}.json`
    if (await $.fs.exists(file)) {
      try {
        return { entry: JSON.parse(String(await $.fs.read(file))) as Entry, root }
      } catch (err) {
        $.ui.log(`fankeel compact: unreadable session file ${file}: ${err}`, { to: 'debug' })
        return null
      }
    }
    dir = parentOf(dir)
  }
  return null
}

// lib/profile.js KEYS['compact.at'] values; anything else in a file is read as absent.
const COMPACT_AT = /^(350000|450000|600000|1000000|off)$/

async function profileAt(io: ThresholdIo, file: string): Promise<string | null> {
  try {
    if (!(await io.exists(file))) return null
    const v = (JSON.parse(String(await io.read(file)).replace(/^﻿/, '')) as Record<string, unknown>)['compact.at']
    // lib/profile.js parseValue reads String(raw), so a hand-written number counts.
    const at = typeof v === 'string' || typeof v === 'number' ? String(v).trim().toLowerCase() : ''
    return COMPACT_AT.test(at) ? at : null
  } catch (err) {
    io.log(`fankeel compact: unreadable profile ${file}: ${err}`)
    return null
  }
}

// lib/docs.js projectRootsFor: the first segment of the entry's project, when
// that is a directory under the registry root; otherwise the root itself.
async function projectRootOf(io: ThresholdIo, root: string, project: unknown): Promise<string> {
  if (typeof project !== 'string') return root
  const p = project.replace(/\\/g, '/').replace(/^\.\//, '')
  if (p.startsWith('/') || p.includes('..')) return root
  const head = p.split('/')[0]
  if (!head) return root
  try {
    return (await io.stat(`${root}/${head}`)).kind === 'dir' ? `${root}/${head}` : root
  } catch {
    return root
  }
}

// The file and env reads the threshold needs, as plain functions: the engine refuses $ passed to an imported function, so hooks/pane.ts builds this from its own $.
export type ThresholdIo = {
  compactAt(): Promise<string | undefined>
  exists(path: string): Promise<boolean>
  read(path: string): Promise<string>
  stat(path: string): Promise<{ kind: string }>
  log(text: string): void
}

// lib/profile.js: the project file under the entry's project root, then the
// machine file under the entry's configDir.
export async function thresholdWith(io: ThresholdIo, found: { entry: Entry; root: string } | null): Promise<number> {
  const raw = Number(await io.compactAt())
  if (Number.isFinite(raw) && raw > 0) return raw
  if (found) {
    const { entry, root } = found
    const project = await projectRootOf(io, root, entry.project)
    const machine = typeof entry.configDir === 'string' && entry.configDir ? `${entry.configDir.replace(/[\\/]+$/, '')}/fankeel/profile.json` : null
    const at = (await profileAt(io, `${project}/.fankeel/profile.json`)) ?? (machine ? await profileAt(io, machine) : null)
    if (at === 'off') return Infinity
    if (at) return Number(at)
  }
  return MAIN_AT
}

// compact-overdue: Desktop keeps no debug log a user can find, and a session
// sat at 511k with nothing saying whether this module ever tried. Each line
// goes to the debug log and to .fankeel/build/compact/<session>.log under the
// registry root, the last LOG_KEEP lines kept; a write that fails is dropped.
export const LOG_KEEP = 40

async function note($: EngineInterface, file: string | null, text: string): Promise<void> {
  $.ui.log(text, { to: 'debug' })
  if (!file) return
  try {
    const old = (await $.fs.exists(file)) ? String(await $.fs.read(file)) : ''
    const lines = (old + new Date().toISOString() + ' ' + text + '\n').split('\n').filter(Boolean)
    await $.fs.write(file, lines.slice(-LOG_KEEP).join('\n') + '\n')
  } catch {
    // the debug line above is already out
  }
}

// Not awaited by the hook: compact rejects while a turn runs, and the turn may
// still count as running until this hook returns. Three tries, a second apart; tests/compact.test.js pins the three.
async function compactWithRetry($: EngineInterface, instructions: string, log: string | null): Promise<boolean> {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await $.session.compact({ instructions })
      await note($, log, `fankeel compact: attempt ${attempt} ${res && res.skip ? 'skipped by a hook' : 'done'}`)
      return true
    } catch (err) {
      await note($, log, `fankeel compact: attempt ${attempt} rejected: ${String(err)}`)
      await $.clock.sleep(1000)
    }
  }
  return false
}

export const register: Register = (on) => {
  let pending = false
  let awayDone = 0
  // The module's one turn.complete: the engine refuses a second without a matcher.
  on('turn.complete', async ($, e, next) => {
    const out = await next(e)
    if (e.agentId !== undefined || pending) return out
    try {
      const { context } = await $.session.usage()
      const id = await $.session.id()
      if (!SESSION_ID.test(id)) return out
      const found = await findEntry($, id)
      const at = await thresholdWith(
        {
          compactAt: () => $.env.get('FANKEEL_COMPACT_AT'),
          exists: (path) => $.fs.exists(path),
          read: async (path) => String(await $.fs.read(path)),
          stat: (path) => $.fs.stat(path),
          log: (text) => $.ui.log(text, { to: 'debug' }),
        },
        found,
      )
      if (!found || !compacts(found.entry)) return out
      // hooks/gate.js sets awayAt when it holds a question back from a user who answered 要離開 (gate.away): compact now, whatever compact.at says.
      // Only an awayAt newer than the last one acted on: nothing here clears it, inject.js does on the user's next prompt.
      const awayAt = found.entry.awayAt
      const away = typeof awayAt === 'number' && awayAt > awayDone
      if (typeof context.tokens !== 'number' || (context.tokens < at && !away)) return out
      const entry = found.entry
      pending = true
      const log = `${found.root}/.fankeel/build/compact/${id}.log`
      await note($, log, away ? `fankeel compact: user is away, ${context.tokens} tokens, compacting` : `fankeel compact: ${context.tokens} tokens >= ${at}, compacting`)
      void compactWithRetry($, instructionsFor(id, entry, $.plugin.root), log).then((ok) => {
        // A failed compaction leaves awayDone alone: the next turn.complete retries this awayAt.
        if (ok && away) awayDone = awayAt
      }).finally(() => {
        pending = false
      })
    } catch (err) {
      $.ui.log(`fankeel compact: skipped, ${String(err)}`, { to: 'debug' })
    }
    return out
  })
}
