// The Pane's agent tree: Claude Code's own files about this session's
// subagents in, a tree out. <configDir>/projects/<slug>/<session>/subagents/
// holds agent-<id>.meta.json (agentType, description, parentAgentId) from the
// dispatch on, agent-<id>.jsonl (the transcript, whose api-request and
// assistant lines name the model and effort within a second of the dispatch)
// and agent-<id>.prefix.json (state.model, state.effortValue), which 2.1.322
// did not write and CLI 2.1.332 (2026-11-30) writes when the agent stops; when
// one stopped is in .fankeel/build/agents-<session>.json (lib/agentends.js). No
// engine call here, so tests/pane-agents.test.js runs it under plain node.

// at is the meta's mtime, which Claude Code rewrites when the agent stops;
// started is the transcript's first timestamp, null before its first line.
// wrote is the transcript's mtime, the agent's last report; absent or null where it was not read.
// unsent is agentUnsent of its transcript (await-30); absent or null where it was not read.
export type AgentFile = { id: string; at: number; meta: Record<string, unknown> | null; prefix: Record<string, unknown> | null; tokens?: number | null; started?: number | null; spend?: Spend | null; ran?: Ran | null; wrote?: number | null; unsent?: boolean | null }
// stalled: no stop, its own transcript quiet for STALL_MS, and every agent under it stopped or stalled (agentTree).
export type AgentNode = { id: string; title: string; type: string; model: string; effort: string; at: number; end: number | null; tokens: number | null; spend?: Spend | null; kids: AgentNode[]; group?: boolean; stalled: boolean }

const record = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {})
const str = (v: unknown): string => (typeof v === 'string' ? v : '')

// The prefix hooks/title.js opens a description with: `sonnet 5.5 · medium: `.
const TITLED = /^([a-z]+(?: [\d.]+)?) · ([a-z]+): ([\s\S]*)$/

// A model id as the title hook writes it: claude-sonnet-5-5 is sonnet 5.5; a
// date and a context suffix such as [1m] are dropped; anything else stays as it is.
export function modelAlias(id: string): string {
  const m = /^claude-([a-z]+)-(\d+)(?:-(\d{1,2}))?(?:-\d{8})?(?:\[[^\]]*\])?$/.exec(id)
  if (!m) return id
  return m[3] ? `${m[1]} ${m[2]}.${m[3]}` : `${m[1]} ${m[2]}`
}

// What an agent's transcript spent: input, cache writes and output, cache
// reads left out. A request is written as several lines under one requestId,
// so each counts once and its last line wins; a line with none counts on its
// own, as lib/usage.js does. No usage line at all is null, never 0.
export function agentTokens(text: string): number | null {
  const by = new Map<string, number>()
  let loose = 0
  for (const line of text.split('\n')) {
    if (!line.trim()) continue
    let e: Record<string, unknown>
    try {
      e = record(JSON.parse(line))
    } catch {
      continue
    }
    if (e.type !== 'assistant') continue
    const usage = record(record(e.message).usage)
    if (!Object.keys(usage).length) continue
    const n = (k: string): number => (typeof usage[k] === 'number' && Number.isFinite(usage[k]) ? (usage[k] as number) : 0)
    by.set(str(e.requestId) || `line-${loose++}`, n('input_tokens') + n('cache_creation_input_tokens') + n('output_tokens'))
  }
  if (!by.size) return null
  let sum = 0
  for (const v of by.values()) sum += v
  return sum
}

// When an agent started: the first timestamp in its transcript, null where none parses.
export function agentStart(text: string): number | null {
  for (const line of text.split('\n')) {
    if (!line.trim()) continue
    let e: Record<string, unknown>
    try {
      e = record(JSON.parse(line))
    } catch {
      continue
    }
    const t = Date.parse(str(e.timestamp))
    if (Number.isFinite(t)) return t
  }
  return null
}

// What an agent runs on, read off its own transcript: the model and effort of
// the last api-request line (params.model, params.output_config.effort) or
// assistant line (message.model, effort), each field kept from the last line
// that names it. A `<synthetic>` line is Claude Code's own, not a request.
// Null where no line names either.
export type Ran = { model: string; effort: string }
export function agentRan(text: string): Ran | null {
  let model = ''
  let effort = ''
  for (const line of text.split('\n')) {
    if (!line.trim()) continue
    let e: Record<string, unknown>
    try {
      e = record(JSON.parse(line))
    } catch {
      continue
    }
    let m = ''
    let f = ''
    if (e.type === 'api-request') {
      const params = record(e.params)
      m = str(params.model)
      f = str(record(params.output_config).effort)
    } else if (e.type === 'assistant') {
      m = str(record(e.message).model)
      f = str(e.effort)
    } else continue
    if (m === '<synthetic>') continue
    if (m) model = m
    if (f) effort = f
  }
  return model || effort ? { model, effort } : null
}

// await-30: the transcript's last message is a final text with no tool call in it, and a SubagentHandback before
// it came back refused (an error, or no `"success": true`) with none that went through: its report never arrived.
export function agentUnsent(text: string): boolean {
  const rows: Record<string, unknown>[] = []
  for (const line of text.split('\n')) {
    if (!line.trim()) continue
    let e: Record<string, unknown>
    try {
      e = record(JSON.parse(line))
    } catch {
      continue
    }
    if (e.type === 'assistant' || e.type === 'user') rows.push(e)
  }
  const parts = (e: Record<string, unknown>): Record<string, unknown>[] => {
    const c = record(e.message).content
    return Array.isArray(c) ? c.map(record) : []
  }
  const last = rows[rows.length - 1]
  if (!last || last.type !== 'assistant') return false
  const tail = parts(last)
  if (tail.some((b) => b.type === 'tool_use') || !tail.some((b) => b.type === 'text' && str(b.text).trim())) return false
  const ids = new Set(rows.filter((e) => e.type === 'assistant').flatMap(parts).filter((b) => b.type === 'tool_use' && b.name === 'SubagentHandback').map((b) => str(b.id)))
  let refused = false
  for (const e of rows) {
    if (e.type !== 'user') continue
    for (const b of parts(e)) {
      if (b.type !== 'tool_result' || !ids.has(str(b.tool_use_id))) continue
      const said = Array.isArray(b.content) ? b.content.map((x) => str(record(x).text)).join('\n') : str(b.content)
      if (b.is_error !== true && /"success"\s*:\s*true/.test(said)) return false
      refused = true
    }
  }
  return refused
}

// A token count the width of a minutes figure: 892, 79.4k, 1.7M.
export function tokenLabel(n: number): string {
  if (n < 1000) return String(n)
  if (n < 1000000) return `${(n / 1000).toFixed(1)}k`
  return `${(n / 1000000).toFixed(1)}M`
}

// judge-12 (docs/90-agent/judgements/2026-11-11-agent-token-cost.md): the
// row's old figure summed every request's input, cache writes and output, and
// was read as context. USD per million tokens, copied from lib/prices.js — a
// mod imports only its siblings — and held equal to it by tests/pane-spend.test.js.
type Rate = { input: number; output: number; cacheRead: number; cacheWrite5m: number; cacheWrite1h: number }
export const RATES: Record<string, Rate> = {
  'claude-opus-5-5': { input: 4, output: 20, cacheRead: 0.2, cacheWrite5m: 5, cacheWrite1h: 8 },
  'claude-fable-5-2': { input: 8, output: 40, cacheRead: 0.2, cacheWrite5m: 10, cacheWrite1h: 16 },
  'claude-fable-5-1': { input: 10, output: 50, cacheRead: 0.25, cacheWrite5m: 12.5, cacheWrite1h: 20 },
  'claude-fable-5': { input: 10, output: 50, cacheRead: 1, cacheWrite5m: 12.5, cacheWrite1h: 20 },
  'claude-opus-5': { input: 5, output: 25, cacheRead: 0.5, cacheWrite5m: 6.25, cacheWrite1h: 10 },
  'claude-opus-4-8': { input: 5, output: 25, cacheRead: 0.5, cacheWrite5m: 6.25, cacheWrite1h: 10 },
  'claude-sonnet-5-5': { input: 2, output: 10, cacheRead: 0.1, cacheWrite5m: 2.5, cacheWrite1h: 4 },
  'claude-sonnet-5': { input: 2, output: 10, cacheRead: 0.2, cacheWrite5m: 2.5, cacheWrite1h: 4 },
  'claude-haiku-5-5': { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite5m: 0.125, cacheWrite1h: 0.2 },
  'claude-haiku-5-5>100k': { input: 0.5, output: 2.5, cacheRead: 0.05, cacheWrite5m: 0.625, cacheWrite1h: 1 },
  'claude-haiku-4-5-20251001': { input: 1, output: 5, cacheRead: 0.1, cacheWrite5m: 1.25, cacheWrite1h: 2 },
}

// An exact id, else the id without a date or a [1m]-style suffix; else unpriced.
export function rateOf(id: string): Rate | null {
  const bare = id.replace(/\[[^\]]*\]$/, '')
  return RATES[bare] ?? RATES[bare.replace(/-\d{8}$/, '')] ?? null
}

// peak: the largest single request's context (input + cache read + cache
// write); usd: what the requests cost, null when one is unpriced; written:
// every request's cache writes added up. `main` reads the main session's own
// transcript (spend-7): an agent's sidechain line there is the agent's, not its.
// A line whose four token counts are all 0 (Claude Code's own `<synthetic>`
// "No response requested.") costs $0 on any rate, so it is left out rather
// than hiding the whole row's dollars as unpriced.
export type Spend = { peak: number; usd: number | null; written: number }
export function agentSpend(text: string, main = false): Spend | null {
  const by = new Map<string, { model: string; u: Record<string, unknown> }>()
  let loose = 0
  for (const line of text.split('\n')) {
    if (!line.trim()) continue
    let e: Record<string, unknown>
    try {
      e = record(JSON.parse(line))
    } catch {
      continue
    }
    if (e.type !== 'assistant') continue
    if (main && e.isSidechain === true) continue
    const message = record(e.message)
    const u = record(message.usage)
    if (!Object.keys(u).length) continue
    if (['input_tokens', 'output_tokens', 'cache_read_input_tokens', 'cache_creation_input_tokens'].every((k) => !u[k])) continue
    by.set(str(e.requestId) || `line-${loose++}`, { model: str(message.model), u })
  }
  if (!by.size) return null
  let peak = 0
  let written = 0
  let usd = 0
  let priced = true
  for (const { model, u } of by.values()) {
    const n = (k: string): number => (typeof u[k] === 'number' && Number.isFinite(u[k]) ? (u[k] as number) : 0)
    const write = n('cache_creation_input_tokens')
    const split = record(u.cache_creation)
    const hour = typeof split.ephemeral_1h_input_tokens === 'number' ? (split.ephemeral_1h_input_tokens as number) : 0
    peak = Math.max(peak, n('input_tokens') + n('cache_read_input_tokens') + write)
    written += write
    const r = rateOf(model)
    if (!r) {
      priced = false
      continue
    }
    usd += (n('input_tokens') * r.input + n('output_tokens') * r.output + n('cache_read_input_tokens') * r.cacheRead
      + (write - hour) * r.cacheWrite5m + hour * r.cacheWrite1h) / 1e6
  }
  return { peak, usd: priced ? Math.round(usd * 1e6) / 1e6 : null, written }
}

// ` · ctx 214k · $2.50 ♻×4.7`: the peak in whole k, the cost, and — once the
// cache writes reach REWRITE_AT times the peak — how many times over the
// context was written, which is what a cache that expired while the agent
// waited looks like. REWRITE_AT is lib/rewrite.js's, copied because a mod
// imports only its siblings, and held equal to it by tests/rewrite.test.js;
// the retro reads the same figure through `conversation.js --rewrites`.
export const REWRITE_AT = 1.5
export function spendLabel(s: Spend): string {
  const ctx = s.peak < 1000 ? String(s.peak) : `${Math.round(s.peak / 1000)}k`
  const usd = s.usd === null ? '' : ` · $${s.usd.toFixed(2)}`
  const times = s.peak > 0 ? s.written / s.peak : 0
  return ` · ctx ${ctx}${usd}${times >= REWRITE_AT ? ` ♻×${times.toFixed(1)}` : ''}`
}

// design §3: an agent with no stop that has not written for this long, every agent under it stopped or stalled, is stalled —
// counted apart from running. lib/agentends.js STALL_MS is the same number, held equal by
// tests/agentends-stalled.test.js, since a mod imports only its siblings.
export const STALL_MS = 600000

// Every subagent dispatched at or after `since`, hung under its parentAgentId;
// one whose parent is not in the list is a root. The model is the
// transcript's, else the prefix file's, else the title's, else the meta's,
// else ?; the effort the transcript's, else the prefix file's, else the
// title's, else ?. Each list puts first an agent that runs or has one running under it, then the newest.
// Stalled at `now`: no stop, its own transcript read and quiet since now - STALL_MS, and every agent under it
// stopped (at any time) or stalled itself. One whose transcript was not read is never stalled.
export function agentTree(files: AgentFile[], ended: Record<string, number>, since: number, now: number = Date.now()): AgentNode[] {
  const nodes = new Map<string, { node: AgentNode; parent: string }>()
  const wrote = new Map<string, number>()
  for (const f of files) {
    if (!f.meta || !(f.at >= since)) continue
    const description = str(f.meta.description)
    const titled = TITLED.exec(description)
    const state = record(record(f.prefix).state)
    const ran = f.ran ?? null
    const model = ran && ran.model ? modelAlias(ran.model) : str(state.model) ? modelAlias(str(state.model)) : titled ? titled[1]! : str(f.meta.model) || '?'
    const effort = (ran ? ran.effort : '') || str(state.effortValue) || (titled ? titled[2] : '') || '?'
    const was = ended[f.id]
    // await-30: a stop after a refused hand-back is not an end — the report never arrived — so it stays open and can stall.
    const end = f.unsent === true ? null : typeof was === 'number' && Number.isFinite(was) ? was : null
    const tokens = typeof f.tokens === 'number' && Number.isFinite(f.tokens) ? f.tokens : null
    const at = typeof f.started === 'number' && Number.isFinite(f.started) ? f.started : f.at
    if (typeof f.wrote === 'number' && Number.isFinite(f.wrote)) wrote.set(f.id, f.wrote)
    const node: AgentNode = { id: f.id, title: titled ? titled[3]! : description, type: str(f.meta.agentType), model, effort, at, end, tokens, spend: f.spend ?? null, kids: [], stalled: false }
    nodes.set(f.id, { node, parent: str(f.meta.parentAgentId) })
  }
  const roots: AgentNode[] = []
  for (const { node, parent } of nodes.values()) {
    const up = parent ? nodes.get(parent) : undefined
    if (up) up.node.kids.push(node)
    else roots.push(node)
  }
  const before = now - STALL_MS
  const mark = (n: AgentNode): void => {
    n.kids.forEach(mark)
    const w = wrote.get(n.id)
    n.stalled = n.end === null && w !== undefined && w < before && n.kids.every((k) => k.end !== null || k.stalled)
  }
  roots.forEach(mark)
  return orderAgents(roots)
}

// Each list puts first an agent that runs or has one running under it, then the newest; a stalled one does not run.
export function orderAgents(list: AgentNode[]): AgentNode[] {
  const live = (n: AgentNode): boolean => (n.end === null && !n.stalled) || n.kids.some(live)
  for (const n of list) orderAgents(n.kids)
  list.sort((a, b) => (live(a) !== live(b) ? (live(a) ? -1 : 1) : b.at - a.at))
  return list
}

// A Workflow run as one group node over its agents: titled by the run, the models and efforts its agents ran on,
// from the first agent's start, running while any agent runs, else ended with the last. `group` keeps it out of
// the agent counts. No agents, no node.
export function workflowNode(run: string, kids: AgentNode[]): AgentNode | null {
  if (!kids.length) return null
  const all = (list: AgentNode[]): AgentNode[] => list.flatMap((a) => [a, ...all(a.kids)])
  const every = all(kids)
  const join = (xs: string[]): string => [...new Set(xs.filter((x) => x && x !== '?'))].join('/') || '?'
  const running = every.some((n) => n.end === null)
  return {
    id: run, title: `Workflow ${run}`, type: 'workflow', model: join(every.map((n) => n.model)), effort: join(every.map((n) => n.effort)),
    at: Math.min(...every.map((n) => n.at)), end: running ? null : Math.max(...every.map((n) => n.end as number)), tokens: null, spend: null, kids, group: true,
    stalled: running && every.every((n) => n.end !== null || n.stalled),
  }
}

// spend block: the main transcript's Agent and Workflow calls. `async` maps an agentId to its result's
// toolUseResult.isAsync (a foreground subagent is false); `reports` counts the task-notification entries
// of queue-operation enqueue lines, each mapped by its tool-use-id to the call that made it. A foreground
// subagent has no notification and counts 0.
export type Calls = { async: Map<string, boolean>; reports: { agent: number; workflow: number } }
export function mainCalls(text: string): Calls {
  const named = new Map<string, string>()
  const async = new Map<string, boolean>()
  const notes: string[] = []
  for (const line of text.split('\n')) {
    if (!line.trim()) continue
    let e: Record<string, unknown>
    try {
      e = record(JSON.parse(line))
    } catch {
      continue
    }
    if (e.type === 'assistant') {
      const content = record(e.message).content
      if (Array.isArray(content)) for (const c of content) if (record(c).type === 'tool_use') named.set(str(record(c).id), str(record(c).name))
    } else if (e.type === 'user') {
      const r = record(e.toolUseResult)
      if (str(r.agentId) && typeof r.isAsync === 'boolean') async.set(str(r.agentId), r.isAsync)
    } else if (e.type === 'queue-operation' && e.operation === 'enqueue') {
      notes.push(str(e.content))
    }
  }
  const reports = { agent: 0, workflow: 0 }
  for (const note of notes) {
    for (const m of note.matchAll(/<task-notification>[\s\S]*?<\/task-notification>/g)) {
      const id = /<tool-use-id>\s*([^<\s]+)\s*<\/tool-use-id>/.exec(m[0])
      const name = id ? named.get(id[1]!) : ''
      if (name === 'Agent') reports.agent++
      else if (name === 'Workflow') reports.workflow++
    }
  }
  return { async, reports }
}

// usd: dollars; share: whole percent of the four's total, the shares summing to 100, or null when the total is
// $0 (every priced source cost nothing, so there is no whole to take a percent of); reports: notification count;
// partial: an agent in the category is unpriced, so usd is a floor.
export type SpendCat = { usd: number; share: number | null; reports: number; partial?: true }
// who: spendWho's split, present only when spendCats was given the agents' titles (hooks/pane.ts gives them).
export type SpendCats = { main: SpendCat | null; foreground: SpendCat | null; background: SpendCat | null; workflow: SpendCat | null; total: number; who?: SpendWho }

// Who each category's dollars went to, split as spendCats splits them: the main session titled '', each priced agent
// by its title in `titles` (else its id), largest first. An unpriced agent is left out: it has no dollars to list.
export type SpendWho = Record<'main' | 'foreground' | 'background' | 'workflow', { title: string; usd: number }[]>
export function spendWho(main: Spend | null, agents: { id: string; spend: Spend | null; workflow: boolean }[], calls: Calls, titles: Map<string, string>): SpendWho {
  const who: SpendWho = { main: [], foreground: [], background: [], workflow: [] }
  if (main && typeof main.usd === 'number') who.main.push({ title: '', usd: main.usd })
  for (const a of agents) {
    if (!a.spend || typeof a.spend.usd !== 'number') continue
    const k = a.workflow ? 'workflow' : calls.async.get(a.id) === true ? 'background' : 'foreground'
    who[k].push({ title: titles.get(a.id) ?? a.id, usd: a.spend.usd })
  }
  for (const k of Object.keys(who) as (keyof SpendWho)[]) who[k].sort((x, y) => y.usd - x.usd)
  return who
}

// The four categories from the main session's spend, every subagent file's (workflow: true for one under
// subagents/workflows/<run>/) and mainCalls of the main transcript. A category with no priced source is
// null, never 0, so the Pane can draw it as no data; the total is the four's sum.
export function spendCats(main: Spend | null, agents: { id: string; spend: Spend | null; workflow: boolean }[], calls: Calls, titles?: Map<string, string>): SpendCats {
  const sums = { main: null as number | null, foreground: null as number | null, background: null as number | null, workflow: null as number | null }
  const unpriced = new Set<keyof typeof sums>()
  const add = (k: keyof typeof sums, s: Spend | null): void => {
    if (s && s.usd !== null) sums[k] = (sums[k] ?? 0) + s.usd
    else if (s) unpriced.add(k)
  }
  add('main', main)
  for (const a of agents) add(a.workflow ? 'workflow' : calls.async.get(a.id) === true ? 'background' : 'foreground', a.spend)
  const keys = Object.keys(sums) as (keyof typeof sums)[]
  const total = keys.reduce((n, k) => n + (sums[k] ?? 0), 0)
  // Largest-remainder rounding, so the shares add to exactly 100.
  const exact = keys.map((k) => (total > 0 && sums[k] !== null ? ((sums[k] as number) / total) * 100 : 0))
  const share = exact.map(Math.floor)
  let left = (total > 0 ? 100 : 0) - share.reduce((n, v) => n + v, 0)
  for (const i of exact.map((_, i) => i).sort((a, b) => exact[b]! - share[b]! - (exact[a]! - share[a]!))) {
    if (left <= 0) break
    if (sums[keys[i]!] !== null) {
      share[i] = share[i]! + 1
      left--
    }
  }
  const reports = { main: 0, foreground: 0, background: calls.reports.agent, workflow: calls.reports.workflow }
  const cat = (k: keyof typeof sums, i: number): SpendCat | null =>
    sums[k] === null ? null : { usd: sums[k] as number, share: total > 0 ? share[i]! : null, reports: reports[k], ...(unpriced.has(k) ? { partial: true as const } : {}) }
  const out: SpendCats = { main: cat('main', 0), foreground: cat('foreground', 1), background: cat('background', 2), workflow: cat('workflow', 3), total: Math.round(total * 1e6) / 1e6 }
  return titles ? { ...out, who: spendWho(main, agents, calls, titles) } : out
}
