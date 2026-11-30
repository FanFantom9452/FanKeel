import type { Register, EngineInterface, UiPressArgument, RenderElement } from 'claude-code'
// @ts-ignore TS5097: the engine loads a .ts import; the validator's compiler options have no allowImportingTsExtensions (2.1.332)
import { parentOf, isActive, SESSION_ID, thresholdWith } from './compact.ts'
// @ts-ignore TS5097: the engine loads a .ts import; the validator's compiler options have no allowImportingTsExtensions (2.1.332)
import { statusRows, ledgerDoneIds, ledgerTimes, planTasks, awaySince, picksFrom, since as stageSince } from './pane-status.ts'
import type { Entry, Other, PlanInfo, PlanTask, Seg as StatusSeg, Row as StatusRow, StatusInput, Fold, TodoEntry, TodoPick, Tab } from './pane-status.ts'
// @ts-ignore TS5097: the engine loads a .ts import; the validator's compiler options have no allowImportingTsExtensions (2.1.332)
import { limitOf } from './pane-bar.ts'
import type { Context, Limit } from './pane-bar.ts'
// @ts-ignore TS5097: the engine loads a .ts import; the validator's compiler options have no allowImportingTsExtensions (2.1.332)
import { taskDir, pendingName, parsePending } from './pane-gate.ts'
import type { Pending } from './pane-gate.ts'
// design-2 §2: the survey report and a TODO file, read the way group A1 wrote them down (the mod cannot read lib/).
// @ts-ignore TS5097: the engine loads a .ts import; the validator's compiler options have no allowImportingTsExtensions (2.1.332)
import { surveyName, parseSurvey, parseTodoEntry } from './pane-survey.ts'
import type { Survey, TodoEntry as TodoFile } from './pane-survey.ts'
// @ts-ignore TS5097: the engine loads a .ts import; the validator's compiler options have no allowImportingTsExtensions (2.1.332)
import { settle, remember, TAIL } from './pane-shell.ts'
import type { Shell } from './pane-shell.ts'
// @ts-ignore TS5097: the engine loads a .ts import; the validator's compiler options have no allowImportingTsExtensions (2.1.332)
import { agentRan, agentStart, agentTree, orderAgents, workflowNode, agentTokens, agentSpend, modelAlias, mainCalls, spendCats } from './pane-agents.ts'
import type { Ran, Spend, Calls, SpendCats } from './pane-agents.ts'
import type { AgentFile, AgentNode } from './pane-agents.ts'
// @ts-ignore TS5097: the engine loads a .ts import; the validator's compiler options have no allowImportingTsExtensions (2.1.332)
import { paneParts, tabsSvg, tabCounts, hitAt, cellsOf, rulerSvg } from './pane-svg.ts'
import type { Act, Hit, Mark } from './pane-svg.ts'
// @ts-ignore TS5097: the engine loads a .ts import; the validator's compiler options have no allowImportingTsExtensions (2.1.332)
import { say, langAt } from './pane-lang.ts'
// @ts-ignore TS5097: the engine loads a .ts import; the validator's compiler options have no allowImportingTsExtensions (2.1.332)
import { limitRow, appendRow, accountOf } from './pane-limits.ts'
import type { Lang } from './pane-lang.ts'
// @ts-ignore TS5097: the engine loads a .ts import; the validator's compiler options have no allowImportingTsExtensions (2.1.332)
import { stepsOf } from './pane-steps.ts'
import type { Step } from './pane-steps.ts'

// The fankeel mod's drawing: the Pane, on the terminal and Claude Desktop. It opens itself when the session starts
// /fankeel init or owns a task, and is never closed by the mod; /fankeel-panel toggles it. Since 2026-11-17 (F12)
// nothing is drawn above the prompt: what the band held — the gate's seconds, the clash, away, Remote Control and
// ctx/5h/7d — is in the Pane's overview. docs/99-archive/2026-10-12-pane-band.md was the design.
// Nothing here runs unless the module was enabled, and nothing outside it depends on it.
export const PANE = 'fankeel'
export const COMMAND = 'fankeel-panel'
export const POLL_MS = 250

// The surfaces measured to draw a Pane. Remote Control attaches none of them, and the mobile app draws no mod.
const PLACES = ['terminal', 'desktop']

type Seen = {
  id: string
  entry: Entry | null
  // Whether the session ran /fankeel init and has no task yet: the Pane opens for it, with the blank view.
  init: boolean
  others: Other[]
  pending: Pending | null
  context: Context | null
  limits: Limit[]
  plan: PlanInfo | null
  // The session's own step list (stepsOf over $.session.messages()), read only while there is no plan: null when it
  // listed none, 'unread' when the messages could not be read.
  steps: Step[] | null | 'unread'
  // pane-31: the groups of an index-plus-groups build this task runs (groupsOf), null where it runs fewer than two.
  groups: PlanGroup[] | null
  // Whether Remote Control is connected, from Claude Code's own session file; null where that cannot be read (remoteOf).
  remote: boolean | null
  // What probeOf read, or null while FANKEEL_PANE_PROBE is unset.
  probe: string | null
  // This task's subagents as a tree, from Claude Code's subagents files (agentsOf).
  agents: AgentNode[]
  // The background shells this session started, as the tool.call observer recorded them and the tick settled them (shellsOf).
  shells: Shell[]
  // The station's url from serve.json (stationOf), or null when none is up.
  station: string | null
  // The station's key for this task's project (lib/station.js pkeyOf), and its open TODO entries while a station is up (todosOf).
  pkey: string
  todos: TodoEntry[]
  // F4: the entry's `todo` ids as picks with their titles (picksFrom over todosOf's `every`); null where the bucket could not be read.
  picks: TodoPick[] | null
  // design-2 §2: the newest survey report of the task directory (surveyOf), null while survey runs or none is there;
  // and the TODO file the TODO tab opened (todoFileOf), its id beside it so a later press does not show an earlier file.
  survey: Survey | null
  todoEntry?: { id: string; file: TodoFile | null }
  // The session's model alias, read each tick; the effort the last main-loop turn.step carried, which only that observer sets.
  model: string | null
  effort: string | null
  // spend-7: what the main session's own transcript spent (mainOf), null before it has a request or until it is first read; a read that fails keeps the last.
  main?: Spend | null
  // What the main session, its foreground and background subagents and its workflows each spent (hooks/pane-agents.ts
  // spendCats), null until the main transcript has been read.
  spend: SpendCats | null
  // The machine profile's pane.lang, else ui.lang, read each tick (langOf); every word the Pane draws follows it.
  lang: Lang
  // The registry root the entry was found under (findEntry), '' with none: where writePane puts the Pane's file.
  root: string
}

// What a file last parsed to, and the time and size it had then: the tick runs
// four times a second in every session that enabled the mod, and a neighbour's
// registry file or a plan file that has not moved is not read again. The
// session's own registry file, the pending file and the ledger are read every tick.
type Cache = Map<string, { stamp: string; value: unknown }>

const blank = (id: string): Seen => ({ id, entry: null, init: false, others: [], pending: null, context: null, limits: [], plan: null, steps: null, groups: null, remote: null, probe: null, agents: [], shells: [], station: null, pkey: '', todos: [], picks: [], survey: null, model: null, effort: null, spend: null, lang: 'zh', root: '' })

// The last message each silent catch logged: the tick runs four times a second, and a failure that stays is said once.
type Logged = { context: string; plan: string; groups: string; open: string; registry: string; neighbour: string; gate: string; live: string; remote: string; remoteRun: string; paneSvg: string; paneClient: string; agents: string; station: string; todo: string; model: string; shells: string; lang: string; limits: string; steps: string; paneFile: string; main: string; survey: string; todoFile: string }

// A registry file that is there and does not parse: told apart so `tick` can wait it out for a while, then give up on it.
class Unreadable extends Error {}

// Five seconds at POLL_MS: how many ticks in a row a registry file may stay unreadable before it counts as no task.
const UNREADABLE_TICKS = 20

function logOnce($: EngineInterface, logged: Logged, key: keyof Logged, text: string): void {
  if (logged[key] === text) return
  logged[key] = text
  $.ui.log(text, { to: 'debug' })
}

async function readJson($: EngineInterface, file: string): Promise<Entry | null> {
  try {
    const got = JSON.parse(String(await $.fs.read(file)))
    return got && typeof got === 'object' && !Array.isArray(got) ? (got as Entry) : null
  } catch {
    return null
  }
}

// The entry's own gateAt (lib/registry.js gateOpen), counted when no pending file names the open gate.
function openGateAt(entry: Entry | null): number | null {
  const at = entry?.gateAt
  return typeof at === 'number' && Number.isFinite(at) ? at : null
}

// F12: the overview's ctx, 5h and 7d (hooks/pane-status.ts StatusInput.limits) as whole percents: ctx of the window
// where the engine reports one, else of the compact threshold, null with neither; 5h and 7d the engine's percentUsed.
export function overviewLimits(context: Context | null, limits: Limit[]): { ctx: number | null; five: number | null; seven: number | null } {
  const window = context?.window
  const whole = !context ? 0 : typeof window === 'number' && Number.isFinite(window) && window > 0 ? window : Number.isFinite(context.at) && context.at > 0 ? context.at : 0
  const pct = (l: Limit | null): number | null => (l && Number.isFinite(l.percentUsed) ? Math.round(l.percentUsed) : null)
  return { ctx: context && whole > 0 ? Math.round((context.tokens / whole) * 100) : null, five: pct(limitOf(limits, 'five_hour')), seven: pct(limitOf(limits, 'seven_day')) }
}

// hooks/compact.ts findEntry, written again: the engine follows $ only into a
// function of this file, never across an import.
async function findEntry($: EngineInterface, id: string): Promise<{ entry: Entry; root: string } | null> {
  let dir: string | null = await $.session.root()
  while (dir) {
    const root = dir.replace(/[\\/]+$/, '')
    const file = `${root}/.fankeel/sessions/${id}.json`
    if (await $.fs.exists(file)) {
      const entry = await readJson($, file)
      // A file that is there and does not parse is one caught mid-write, not a task that ended: `tick` waits for it.
      if (!entry) throw new Unreadable('registry file unreadable: ' + file)
      return { entry, root }
    }
    dir = parentOf(dir)
  }
  return null
}

const posix = (p: string): string => p.replace(/\\/g, '/')

// path.resolve(root, rel) by hand on forward slashes: `..` and `.` folded, a drive letter or a leading / kept.
function resolveIn(root: string, rel: string): string {
  const r = posix(rel.trim())
  const whole = /^[A-Za-z]:\/|^\//.test(r) ? r : `${root}/${r}`
  const m = /^([A-Za-z]:)?(\/?)(.*)$/.exec(whole) as RegExpExecArray
  const out: string[] = []
  for (const seg of (m[3] ?? '').split('/')) {
    if (seg === '..') out.pop()
    else if (seg && seg !== '.') out.push(seg)
  }
  return (m[1] ?? '') + '/' + out.join('/')
}

// lib/station.js pkeyOf, written again: the entry's project NAME resolved through <root>/.fankeel/projects.json
// (lib/projects.js rowFor) to that row's path — the root itself, root/<rel> under it, the absolute path outside it.
// A name the list lacks, or a list that is missing or does not parse, keeps root/<project>. The name is matched
// case-insensitively; paths are compared as written (no drive-letter folding), so a row spelled F:/Proj under F:/proj
// keys as an outside path.
async function pkeyOf($: EngineInterface, root: string, entry: Entry): Promise<string> {
  if (typeof entry.project !== 'string' || !entry.project) return root
  const name = entry.project
  let rows: unknown = null
  try {
    const file = `${root}/.fankeel/projects.json`
    if (await $.fs.exists(file)) rows = (JSON.parse(String(await $.fs.read(file)).replace(/^\uFEFF/, '')) as { projects?: unknown }).projects
  } catch {
    rows = null
  }
  if (!Array.isArray(rows)) return `${root}/${name}`
  const head = (posix(name.trim()).replace(/^\.\//, '').replace(/\/+$/, '').split('/')[0] ?? '').toLowerCase()
  const row = rows.find((r) => r && typeof r.name === 'string' && typeof r.path === 'string' && r.name.trim() && r.path.trim() && r.name.trim().toLowerCase() === head)
  if (!row) return `${root}/${name}`
  return resolveIn(root, row.path)
}

// The account this session's readings belong to: CLAUDE_CODE_ACCOUNT_UUID comes first
// (rowAccount, below); failing that, the sign-in (hooks/pane-limits.ts accountOf) in the
// .claude.json in its config dir, else the one beside the home directory — where Claude
// Code keeps it when no CLAUDE_CONFIG_DIR is set. null when neither reads, a `$` with no
// `env` included: the row is written without an account rather than not at all.
async function accountFor($: EngineInterface, entry: Entry): Promise<string | null> {
  try {
    const home = ((await $.env.get('HOME')) || (await $.env.get('USERPROFILE')) || '').replace(/[\\/]+$/, '')
    const dir = await configDirOf($, entry)
    for (const file of [dir ? `${dir}/.claude.json` : '', home ? `${home}/.claude.json` : '']) {
      if (!file || !(await $.fs.exists(file))) continue
      const id = accountOf(String(await $.fs.read(file)))
      if (id) return id
    }
  } catch (err) {
    return null
  }
  return null
}

// account-record design §1: the account is CLAUDE_CODE_ACCOUNT_UUID when the engine has it
// (Claude Desktop sets it), else the .claude.json sign-in accountFor reads; null when neither reads.
async function rowAccount($: EngineInterface, entry: Entry): Promise<string | null> {
  let env = ''
  try {
    env = String((await $.env.get('CLAUDE_CODE_ACCOUNT_UUID')) || '')
  } catch (err) {
    env = ''
  }
  return env || (await accountFor($, entry)) || null
}

// hooks/pane-limits.ts decides whether this tick is a new row; this writes it.
// Only while the session owns a task; a write that fails is said once and the tick goes on.
// The percentages are account-wide, so the last key is kept per session: a second session's opening row is not deduped away.
const lastLimits = new Map<string, string>()
export async function recordLimits($: EngineInterface, root: string, id: string, entry: Entry, limits: Limit[], logged: Logged): Promise<void> {
  if (!isActive(entry) || !limits.length) return
  try {
    const next = limitRow(limits, entry, await $.clock.now(), lastLimits.get(id) ?? '')
    if (!next) return
    const file = `${root}/.fankeel/build/limits/${id}.jsonl`
    const text = (await $.fs.exists(file)) ? String(await $.fs.read(file)) : ''
    const account = await rowAccount($, entry)
    await $.fs.write(file, appendRow(text, { ...next.row, ...(account ? { account } : {}) }))
    lastLimits.set(id, next.key)
  } catch (err) {
    logOnce($, logged, 'limits', `fankeel pane: limits row not written, ${String(err)}`)
  }
}

// pane-20: the Pane as the station's session page shows it (lib/panestate.js reads it back). statusRows at
// PANE_COLS with every block open and nothing dropped, each row its segments' text joined, and the away
// record whole: every gate that passed on a pre-answer and every stopped command, not the newest alone.
// Under build/, which .fankeel/.gitignore already leaves out.
export const PANE_COLS = 60
export type PaneRecord = {
  v: 1
  id: string
  at: number
  cols: number
  rows: { block: string; text: string }[]
  away: { since: number; passed: string[]; stopped: { kind: string; command: string }[] } | null
}

export function paneFile(root: string, id: string): string {
  return `${root}/.fankeel/build/pane/${id}.json`
}

export function paneRecord(input: StatusInput, at: number): PaneRecord {
  const rows = statusRows({ ...input, cols: PANE_COLS, room: Number.MAX_SAFE_INTEGER, folded: {} })
  const entry = input.entry
  // away-stuck design §7: a handover alone is away too (hooks/pane-status.ts awaySince).
  const since = entry ? awaySince(entry) : undefined
  let away: PaneRecord['away'] = null
  if (entry && since !== undefined) {
    const pre = entry.preanswered
    const passed = pre && typeof pre === 'object' && !Array.isArray(pre) ? Object.keys(pre as Record<string, unknown>) : []
    // hooks/pane-status.ts lastStopped's reading: a list now, an older record one object.
    const raw: unknown[] = Array.isArray(entry.stopped) ? entry.stopped : entry.stopped && typeof entry.stopped === 'object' ? [entry.stopped] : []
    const stopped = raw
      .filter((s): s is Record<string, unknown> => !!s && typeof s === 'object')
      .map((s) => ({ kind: String(s.kind ?? ''), command: String(s.command ?? '') }))
    away = { since, passed, stopped }
  }
  return { v: 1, id: input.id, at, cols: PANE_COLS, rows: rows.map((r) => ({ block: r.block, text: r.segs.map((s) => s.text).join('') })), away }
}

// Called by tick when what the Pane draws moved, so not four times a second. Only while the session owns a
// task; a write that fails is said once and the tick goes on, as recordLimits does.
async function writePane($: EngineInterface, seen: Seen, at: number, logged: Logged): Promise<void> {
  if (!seen.entry || !seen.root) return
  try {
    const input: StatusInput = {
      id: seen.id, entry: seen.entry, others: seen.others, plan: seen.plan, steps: seen.steps, groups: seen.groups, total: seen.groups ? groupTotals(seen.groups, at) : null, cols: PANE_COLS, room: 0, now: at, probe: seen.probe,
      gateAt: seen.pending ? (seen.pending.at ?? at) : openGateAt(seen.entry), agents: seen.agents, shells: seen.shells, station: seen.station,
      todos: seen.todos, picks: seen.picks, pkey: seen.pkey, lang: seen.lang, limits: overviewLimits(seen.context, seen.limits), remote: seen.remote,
    }
    await $.fs.write(paneFile(seen.root, seen.id), JSON.stringify(paneRecord(input, at)) + '\n')
    logged.paneFile = ''
  } catch (err) {
    logOnce($, logged, 'paneFile', `fankeel pane: Pane file not written, ${String(err)}`)
  }
}

// The tokens in play against the count hooks/compact.ts compacts at — its own
// `thresholdWith`, so FANKEEL_COMPACT_AT, the profile's compact.at and MAIN_AT are read
// in one place, and `off` is Infinity — and the rate limits the same call
// reports: `five_hour` and `seven_day` are the two drawn.
// No context while the engine has no count; neither when it cannot be asked.
async function contextOf($: EngineInterface, logged: Logged, found: { entry: Entry; root: string }): Promise<{ context: Context | null; limits: Limit[] }> {
  try {
    const usage = await $.session.usage()
    const limits = Array.isArray(usage.rateLimits) ? (usage.rateLimits as Limit[]) : []
    if (typeof usage.context.tokens !== 'number') return { context: null, limits }
    const window = usage.context.window
    const io = {
      compactAt: () => $.env.get('FANKEEL_COMPACT_AT'),
      exists: (path: string) => $.fs.exists(path),
      read: async (path: string) => String(await $.fs.read(path)),
      stat: (path: string) => $.fs.stat(path),
      log: (text: string) => $.ui.log(text, { to: 'debug' }),
    }
    return { context: { tokens: usage.context.tokens, at: await thresholdWith(io, found), ...(typeof window === 'number' && Number.isFinite(window) && window > 0 ? { window } : {}) }, limits }
  } catch (err) {
    logOnce($, logged, 'context', `fankeel pane: no token count, ${String(err)}`)
    return { context: null, limits: [] }
  }
}

// Where the engine says the session draws, read only while FANKEEL_PANE_PROBE is set: the mod API has no
// Remote Control field, and whether these two answers move when it is switched on is what the probe is for.
async function probeOf($: EngineInterface): Promise<string | null> {
  if (!(await $.env.get('FANKEEL_PANE_PROBE'))) return null
  try {
    return `surfaces [${(await $.session.surfaces()).join(', ')}] · surface ${String(await $.session.surface())}`
  } catch (err) {
    return `surfaces ? · ${String(err)}`
  }
}

// A claim that names a plan file by its basename: dated, and no spec, index or plan notes (skills/fankeel-plan, "Where it goes").
const planName = (name: string): boolean => /^\d{4}-\d{2}-\d{2}-/.test(name) && !/-(design|index|notes)$/.test(name)

// The newest plan this task claimed: one with a build ledger of its own — the ledger is where lib/ledger.js
// ledgerPath puts it, and ledgerDoneIds refuses one whose first line names another plan — or, design §5, a dated
// plan file on disk with no ledger of its own yet, every task open. The tasks are the plan's own headings; a claim
// whose file has none (a spec, an index) is passed over for an older one.
export async function planOf($: EngineInterface, root: string, entry: Entry, cache: Cache, logged: Logged): Promise<PlanInfo | null> {
  const claims = Array.isArray(entry.claims) ? entry.claims : []
  for (let i = claims.length - 1; i >= 0; i--) {
    const claim = claims[i]
    if (typeof claim !== 'string' || !claim.endsWith('.md')) continue
    const name = claim.slice(Math.max(claim.lastIndexOf('/'), claim.lastIndexOf('\\')) + 1, -3)
    const file = `${root}/.fankeel/build/${name}/progress.md`
    const text = (await $.fs.exists(file)) ? String(await $.fs.read(file)) : null
    const own = text === null ? null : ledgerDoneIds(text, claim)
    const planFile = `${root}/${claim}`
    if (own === null && !(planName(name) && (await $.fs.exists(planFile)))) continue
    let tasks: PlanTask[] = []
    try {
      const stat = await $.fs.stat(planFile)
      const stamp = `${stat.mtimeMs}:${stat.size}`
      let hit = cache.get(planFile)
      if (!hit || hit.stamp !== stamp) {
        hit = { stamp, value: planTasks(String(await $.fs.read(planFile))) }
        cache.set(planFile, hit)
      }
      tasks = hit.value as PlanTask[]
    } catch (err) {
      logOnce($, logged, 'plan', `fankeel pane: plan file unreadable, ${String(err)}`)
    }
    if (tasks.length > 0) {
      // Each task's start and end from the same ledger, attached only where it holds any.
      const times = text === null ? null : ledgerTimes(text, claim)
      return times && Object.keys(times).length ? { name, done: own ?? [], tasks, times } : { name, done: own ?? [], tasks }
    }
    // A plan with a ledger of its own decides, as before: no tasks read is no plan.
    if (own !== null) return null
  }
  return null
}

// The session's own step list, parsed again only when its message count moved; 'unread' when messages() throws, says
// deny or gives no list.
export async function stepsFor($: EngineInterface, id: string, cache: Cache, logged: Logged): Promise<Step[] | null | 'unread'> {
  try {
    const messages: unknown = await $.session.messages()
    if (!Array.isArray(messages)) throw new Error('messages() gave no list')
    const key = `steps:${id}`
    const stamp = String(messages.length)
    let hit = cache.get(key)
    if (!hit || hit.stamp !== stamp) {
      hit = { stamp, value: stepsOf(messages) }
      cache.set(key, hit)
    }
    logged.steps = ''
    return hit.value as Step[] | null
  } catch (err) {
    logOnce($, logged, 'steps', `fankeel pane: session steps unreadable, ${String(err)}`)
    return 'unread'
  }
}

// pane-31: one group of an index-plus-groups build (skills/fankeel-plan, "Splitting a plan that will not fit"): its
// plan's basename, the label after the index's stem (`a-pane-replay`), its tasks done and in all, and what the agents
// whose title names it spent — from the first one's `at` to the last one's `end`, `end` null while one still runs;
// all four null where no agent names it.
export type PlanGroup = { name: string; label: string; done: number; total: number; at: number | null; end: number | null; tokens: number | null; usd: number | null }
// The build whole: tasks done and in all, from the first group's start to the last one's end (now while one runs), tokens and dollars summed.
export type GroupTotal = { done: number; total: number; ms: number | null; tokens: number | null; usd: number | null }

// lib/ledger.js HEADER_PREFIX.
const LEDGER_HEAD = '# fankeel build ledger — plan: '
const baseOf = (p: string): string => p.slice(Math.max(p.lastIndexOf('/'), p.lastIndexOf('\\')) + 1)
const dirOf = (p: string): string => p.slice(0, Math.max(p.lastIndexOf('/'), p.lastIndexOf('\\')) + 1)

// Where a group plan's index could be: `<dir>/<prefix>-index.md` for each shorter prefix of its basename, longest
// first. An index is its own.
export function indexCandidates(plan: string): string[] {
  const base = baseOf(plan).replace(/\.md$/, '')
  if (base.endsWith('-index')) return [plan]
  const parts = base.split('-')
  const out: string[] = []
  for (let i = parts.length - 1; i >= 1; i--) out.push(`${dirOf(plan)}${parts.slice(0, i).join('-')}-index.md`)
  return out
}

// The group plans an index's groups table links, in its order, as paths beside the index: a table row whose second
// cell is nothing but `[..](<file>.md)`.
export function indexGroups(index: string, text: string): string[] {
  const out: string[] = []
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line.startsWith('|')) continue
    const m = /^\[[^\]]*\]\(([^()/\\\s]+\.md)\)$/.exec((line.split('|')[2] ?? '').trim())
    const plan = m ? dirOf(index) + m[1] : ''
    if (plan && plan !== index && !out.includes(plan)) out.push(plan)
  }
  return out
}

// A group's label: its plan's basename after the index's stem and a dash; the whole basename where it does not start so.
export function labelOf(index: string, plan: string): string {
  const stem = baseOf(index).replace(/-index\.md$/, '')
  const base = baseOf(plan).replace(/\.md$/, '')
  return base.startsWith(`${stem}-`) ? base.slice(stem.length + 1) : base
}

// What the agents whose title names a group spent: a title holding its label, or `group <letter>` for the label's
// first part; a workflow's group node is passed over, its agents are not.
export function groupSpend(label: string, agents: AgentNode[]): Pick<PlanGroup, 'at' | 'end' | 'tokens' | 'usd'> {
  const all = (list: AgentNode[]): AgentNode[] => list.flatMap((a) => [a, ...all(a.kids)])
  const want = label.toLowerCase()
  const letter = (want.split('-')[0] ?? '').replace(/[^a-z0-9]/g, '')
  const byLetter = letter ? new RegExp(`\\bgroup\\s+${letter}\\b`, 'i') : null
  const mine = all(agents).filter((a) => !a.group && (String(a.title).toLowerCase().includes(want) || (!!byLetter && byLetter.test(String(a.title)))))
  if (!mine.length) return { at: null, end: null, tokens: null, usd: null }
  const toks = mine.map((a) => a.tokens).filter((t): t is number => typeof t === 'number' && Number.isFinite(t))
  const usds = mine.map((a) => (a.spend ? a.spend.usd : null)).filter((u): u is number => typeof u === 'number' && Number.isFinite(u))
  return {
    at: Math.min(...mine.map((a) => a.at)),
    end: mine.some((a) => a.end === null) ? null : Math.max(...mine.map((a) => a.end as number)),
    tokens: toks.length ? toks.reduce((s, t) => s + t, 0) : null,
    usd: usds.length ? usds.reduce((s, u) => s + u, 0) : null,
  }
}

// The build whole, for the total row.
export function groupTotals(groups: PlanGroup[], now: number): GroupTotal {
  const sum = (xs: (number | null)[]): number | null => {
    const got = xs.filter((x): x is number => typeof x === 'number' && Number.isFinite(x))
    return got.length ? got.reduce((s, x) => s + x, 0) : null
  }
  const begun = groups.filter((g) => g.at !== null)
  const ms = begun.length ? Math.max(...begun.map((g) => g.end ?? now)) - Math.min(...begun.map((g) => g.at as number)) : null
  return { done: groups.reduce((s, g) => s + g.done, 0), total: groups.reduce((s, g) => s + g.total, 0), ms, tokens: sum(groups.map((g) => g.tokens)), usd: sum(groups.map((g) => g.usd)) }
}

// A file's text, read again only when its time or size moved. Keyed `text:<file>`, apart from planOf's parsed tasks.
async function readCached($: EngineInterface, file: string, cache: Cache): Promise<string> {
  const stat = await $.fs.stat(file)
  const stamp = `${stat.mtimeMs}:${stat.size}`
  const key = `text:${file}`
  const hit = cache.get(key)
  if (hit && hit.stamp === stamp && typeof hit.value === 'string') return hit.value
  const text = String(await $.fs.read(file))
  cache.set(key, { stamp, value: text })
  return text
}

// The index this task builds from: the newest claimed `-index.md`; else, for a task with a start, the index beside
// the plan of the newest ledger written since that names an index (a newer ledger that does not parse, or whose
// plan has no index candidate, is skipped) — .fankeel/build/ listed for directories that moved at or after the
// start, so a plan git does not track is found too. Kept once found; while none is, listed again every SUB_RETRY_MS.
async function indexFor($: EngineInterface, root: string, entry: Entry, cache: Cache): Promise<string> {
  const claims = Array.isArray(entry.claims) ? entry.claims.filter((c): c is string => typeof c === 'string') : []
  const claimed = [...claims].reverse().find((c) => c.endsWith('-index.md'))
  if (claimed) return claimed
  const started = Date.parse(String(entry.started))
  if (!Number.isFinite(started)) return ''
  const key = `groups-index:${started}`
  const known = cache.get(key)
  if (known && typeof known.value === 'string' && known.value) return known.value
  if (known && Date.now() - Number(known.stamp) < SUB_RETRY_MS) return ''
  // Stamped before the scan: a read or list that throws still waits out SUB_RETRY_MS rather than rescanning every tick.
  cache.set(key, { stamp: String(Date.now()), value: '' })
  let index = ''
  const build = `${root}/.fankeel/build`
  if (await $.fs.exists(build)) {
    const dirs = (await $.fs.list(build)).filter((f) => f.kind === 'dir' && f.mtimeMs >= started).sort((a, b) => b.mtimeMs - a.mtimeMs)
    for (const d of dirs) {
      const ledger = `${build}/${d.name}/progress.md`
      if (!(await $.fs.exists(ledger))) continue
      const first = String(await $.fs.read(ledger)).split(/\r?\n/)[0] ?? ''
      if (!first.startsWith(LEDGER_HEAD)) continue
      for (const c of indexCandidates(first.slice(LEDGER_HEAD.length))) {
        if (await $.fs.exists(`${root}/${c}`)) {
          index = c
          break
        }
      }
      if (index) break
    }
  }
  cache.set(key, { stamp: String(Date.now()), value: index })
  return index
}

// pane-31: each group of the index this task builds from, in the index's order: its tasks from its plan file (none
// where the file is not there yet), its done from its own ledger (ledgerDoneIds; none before it has one), and what
// its agents spent. Fewer than two groups is null: planOf draws a lone plan as it always did.
export async function groupsOf($: EngineInterface, root: string, entry: Entry, agents: AgentNode[], cache: Cache, logged: Logged): Promise<PlanGroup[] | null> {
  try {
    const index = await indexFor($, root, entry, cache)
    if (!index) return null
    const plans = indexGroups(index, await readCached($, `${root}/${index}`, cache))
    if (plans.length < 2) return null
    const out: PlanGroup[] = []
    for (const plan of plans) {
      const name = baseOf(plan).replace(/\.md$/, '')
      const label = labelOf(index, plan)
      const planFile = `${root}/${plan}`
      const tasks: PlanTask[] = (await $.fs.exists(planFile)) ? planTasks(await readCached($, planFile, cache)) : []
      const ledger = `${root}/.fankeel/build/${name}/progress.md`
      const done = (await $.fs.exists(ledger)) ? (ledgerDoneIds(await readCached($, ledger, cache), plan) ?? []) : []
      out.push({ name, label, done: done.filter((n) => tasks.some((t) => t.n === n)).length, total: tasks.length, ...groupSpend(label, agents) })
    }
    return out
  } catch (err) {
    logOnce($, logged, 'groups', `fankeel pane: plan groups unreadable, ${String(err)}`)
    return null
  }
}

// The neighbours hooks/inject.js found running at this session's last prompt
// (`.fankeel/build/live.json`), or null where that cannot be told: no file, one
// that does not parse, no `at`, or `ids` that is no list — lib/live.js writes
// null there when it could not tell. The mod has no pid to signal, so this file
// is all it knows of who is alive. Read every tick: it is one short line.
async function liveOf($: EngineInterface, root: string, logged: Logged): Promise<{ at: number; ids: string[] } | null> {
  const file = `${root}/.fankeel/build/live.json`
  try {
    if (!(await $.fs.exists(file))) return null
    const got = JSON.parse(String(await $.fs.read(file))) as { at?: unknown; ids?: unknown } | null
    if (!got || typeof got.at !== 'number' || !Number.isFinite(got.at) || !Array.isArray(got.ids)) return null
    return { at: got.at, ids: got.ids.filter((x): x is string => typeof x === 'string') }
  } catch (err) {
    logOnce($, logged, 'live', `fankeel pane: live list does not parse, ${file}, ${String(err)}`)
    return null
  }
}

// The config directory this session runs under: the one its entry recorded, else ~/.claude; '' when neither is known.
async function configDirOf($: EngineInterface, entry: Entry): Promise<string> {
  const home = (await $.env.get('HOME')) || (await $.env.get('USERPROFILE'))
  const configDir = typeof entry.configDir === 'string' && entry.configDir ? entry.configDir : home ? `${home}/.claude` : ''
  return configDir.replace(/[\\/]+$/, '')
}

// Whether Remote Control is on for this session: Claude Code writes <configDir>/sessions/<pid>.json with
// the session's `sessionId`, and a `bridgeSessionId` that is a non-empty string while it is connected
// (null once switched off, absent if it never was; measured on 2.1.295). The file for this session is
// found by its sessionId, not by its name. null where it cannot be told (design §4): no config directory, no sessions directory, no readable file naming this session, or a read that throws — drawn 不明, never 未連線.
async function remoteOf($: EngineInterface, entry: Entry, id: string, cache: Cache, logged: Logged): Promise<boolean | null> {
  try {
    const configDir = await configDirOf($, entry)
    if (!configDir) return null
    const dir = `${configDir}/sessions`
    if (!(await $.fs.exists(dir))) return null
    // Several files can name this session (a dead pid leaves its own behind): the newest one is the truth.
    let newest = -Infinity
    let remote: boolean | null = null
    const listed = new Set<string>()
    for (const file of await $.fs.list(dir)) {
      if (!file.name.endsWith('.json')) continue
      const path = `${dir}/${file.name}`
      listed.add(path)
      const stamp = `${file.mtimeMs}:${file.size}`
      let hit = cache.get(path)
      if (!hit || hit.stamp !== stamp) {
        // A file caught mid-write keeps its last good reading, and is read again next tick.
        const fresh = await readJson($, path)
        if (fresh) {
          hit = { stamp, value: fresh }
          cache.set(path, hit)
        } else hit = { stamp, value: hit ? hit.value : null }
      }
      const got = hit.value as { sessionId?: unknown; bridgeSessionId?: unknown } | null
      if (got && got.sessionId === id && file.mtimeMs >= newest) {
        const on = typeof got.bridgeSessionId === 'string' && got.bridgeSessionId !== ''
        // On an equal mtime connected wins, so the answer does not depend on the listing's order.
        remote = file.mtimeMs === newest ? remote === true || on : on
        newest = file.mtimeMs
      }
    }
    for (const key of cache.keys()) if (key.startsWith(`${dir}/`) && !listed.has(key)) cache.delete(key)
    logged.remote = ''
    return remote
  } catch (err) {
    logOnce($, logged, 'remote', `fankeel pane: Remote Control state unreadable, ${String(err)}`)
    return null
  }
}

// How long a session with no subagents directory yet waits before projects/ is listed again.
const SUB_RETRY_MS = 10000

// This task's subagents, from Claude Code's own files under
// <configDir>/projects/<slug>/<session>/subagents (hooks/pane-agents.ts) and
// the stops hooks/agent-end.js wrote. The session's directory is found by its
// name under projects/ and kept; a meta, prefix or transcript file is read again only
// when it moved, and the transcript gives the model and effort before the prefix file does. Anything unreadable is no agents.
// `spent` is every agent's spend for the spend block: the subagents', and one level deeper (hooks/budget.js) each
// workflow's, under subagents/workflows/<run>/.
type Agents = { nodes: AgentNode[]; spent: { id: string; spend: Spend | null; workflow: boolean }[] }
async function agentsOf($: EngineInterface, entry: Entry, id: string, root: string, cache: Cache, logged: Logged): Promise<Agents> {
  const none: Agents = { nodes: [], spent: [] }
  try {
    const started = Date.parse(String(entry.started))
    if (!Number.isFinite(started)) return none
    const key = `subagents:${id}`
    const known = cache.get(key)
    let sub = known && typeof known.value === 'string' ? known.value : ''
    if (!sub) {
      if (known && Date.now() - Number(known.stamp) < SUB_RETRY_MS) return none
      const configDir = await configDirOf($, entry)
      const projects = `${configDir}/projects`
      if (configDir && (await $.fs.exists(projects))) {
        for (const dir of await $.fs.list(projects)) {
          // spend-7: the main transcript sits beside the subagents directory, so this one listing finds it for mainOf.
          const main = `${projects}/${dir.name}/${id}.jsonl`
          if (await $.fs.exists(main)) cache.set(`main:${id}`, { stamp: '', value: main })
          const at = `${projects}/${dir.name}/${id}/subagents`
          if (await $.fs.exists(at)) {
            sub = at
            break
          }
        }
      }
      cache.set(key, { stamp: String(Date.now()), value: sub })
      if (!sub) return none
    }
    let listed: Awaited<ReturnType<EngineInterface['fs']['list']>>
    try {
      listed = await $.fs.list(sub)
    } catch (err) {
      // The cached directory is gone: look for it again next tick.
      cache.delete(key)
      throw err
    }
    const stamps = new Map(listed.map((f) => [f.name, `${f.mtimeMs}:${f.size}`]))
    const read = async (name: string, dir = sub, at = stamps): Promise<Record<string, unknown> | null> => {
      const stamp = at.get(name)
      if (!stamp) return null
      const path = `${dir}/${name}`
      let hit = cache.get(path)
      if (!hit || hit.stamp !== stamp) {
        hit = { stamp, value: await readJson($, path) }
        // A file caught mid-write is read again next tick.
        if (hit.value) cache.set(path, hit)
      }
      return (hit.value as Record<string, unknown> | null) ?? null
    }
    // The transcript's token count, first timestamp, spend and the model and effort it ran on, kept by its stamp: a running agent's file grows each request.
    type Spent = { tokens: number | null; started: number | null; spend: Spend | null; ran: Ran | null }
    const unread: Spent = { tokens: null, started: null, spend: null, ran: null }
    const spentAt = async (path: string, stamp: string | undefined): Promise<Spent> => {
      if (!stamp) return unread
      const hit = cache.get(path)
      if (hit && hit.stamp === stamp && hit.value && typeof hit.value === 'object') return hit.value as Spent
      let text: string
      try {
        text = String(await $.fs.read(path))
      } catch {
        // Gone or locked between the listing and the read: nothing this tick, tried again the next.
        return unread
      }
      const value: Spent = { tokens: agentTokens(text), started: agentStart(text), spend: agentSpend(text), ran: agentRan(text) }
      cache.set(path, { stamp, value })
      return value
    }
    // A directory's agent-<id>.meta.json files dispatched at or after the task started, each with its prefix and transcript beside it.
    const agentFiles = async (dir: string, list: typeof listed): Promise<AgentFile[]> => {
      const at = new Map(list.map((f) => [f.name, `${f.mtimeMs}:${f.size}`]))
      const mtime = new Map(list.map((f) => [f.name, f.mtimeMs]))
      const out: AgentFile[] = []
      for (const f of list) {
        const m = /^agent-(.+)\.meta\.json$/.exec(f.name)
        if (!m || f.mtimeMs < started) continue
        const { tokens, started: begun, spend, ran } = await spentAt(`${dir}/agent-${m[1]}.jsonl`, at.get(`agent-${m[1]}.jsonl`))
        // wrote: the transcript's mtime, the agent's last report (AgentFile.wrote, P1's stall test); null with no transcript.
        const wrote = mtime.get(`agent-${m[1]}.jsonl`) ?? null
        out.push({ id: m[1] ?? '', at: f.mtimeMs, meta: await read(f.name, dir, at), prefix: await read(`agent-${m[1]}.prefix.json`, dir, at), tokens, started: begun, spend, ran, wrote })
      }
      return out
    }
    const files = await agentFiles(sub, listed)
    const spent: Agents['spent'] = files.map((f) => ({ id: f.id, spend: f.spend ?? null, workflow: false }))
    // A Workflow run's agents sit one level deeper, under subagents/workflows/<run>/ (hooks/budget.js); the engine's
    // `kind` for a directory is 'dir'. Each run is drawn as one group node holding its agents.
    const runs: { name: string; files: AgentFile[] }[] = []
    if (listed.some((f) => f.name === 'workflows' && f.kind === 'dir')) {
      for (const run of await $.fs.list(`${sub}/workflows`)) {
        if (run.kind !== 'dir') continue
        const dir = `${sub}/workflows/${run.name}`
        const inRun = await $.fs.list(dir)
        // Spend is every transcript's, meta or none; the tree is the agents a meta names.
        for (const f of inRun) {
          const m = /^agent-(.+)\.jsonl$/.exec(f.name)
          if (m && f.mtimeMs >= started) spent.push({ id: m[1] ?? '', spend: (await spentAt(`${dir}/${f.name}`, `${f.mtimeMs}:${f.size}`)).spend, workflow: true })
        }
        const runFiles = await agentFiles(dir, inRun)
        if (runFiles.length) runs.push({ name: run.name, files: runFiles })
      }
    }
    const ends = await readJson($, `${root}/.fankeel/build/agents-${id}.json`)
    const ended: Record<string, number> = {}
    if (ends && ends.ended && typeof ends.ended === 'object') {
      for (const [k, v] of Object.entries(ends.ended)) if (typeof v === 'number' && Number.isFinite(v)) ended[k] = v
    }
    logged.agents = ''
    const now = Date.now()
    const groups = runs.map((r) => workflowNode(r.name, agentTree(r.files, ended, started, now))).filter((n): n is AgentNode => n !== null)
    return { nodes: orderAgents([...agentTree(files, ended, started, now), ...groups]), spent }
  } catch (err) {
    logOnce($, logged, 'agents', `fankeel pane: agents unreadable, ${String(err)}`)
    return none
  }
}

// spend-7: the main session's own transcript, <configDir>/projects/<slug>/<id>.jsonl as agentsOf's search
// found it (projects/ is listed once per search, not once per reader), priced by hooks/pane-agents.ts
// agentSpend with the sidechain left out. `$.fs.read` takes a file whole and a long session's transcript
// runs to megabytes (about 3 ms a megabyte to read and price), so it is read again only when it moved and MAIN_POLL_MS has passed.
// The same read gives the spend block its Agent and Workflow calls (hooks/pane-agents.ts mainCalls).
const MAIN_POLL_MS = 3000
type Main = { spend: Spend | null; calls: Calls | null }
async function mainOf($: EngineInterface, id: string, cache: Cache, logged: Logged): Promise<Main> {
  const unread: Main = { spend: null, calls: null }
  const known = cache.get(`main:${id}`)
  const file = known && typeof known.value === 'string' ? known.value : ''
  if (!file) return unread
  const hit = cache.get(file)
  const last = ((hit && hit.value) as Main | null) ?? unread
  try {
    const stat = await $.fs.stat(file)
    const moved = `${stat.mtimeMs}:${stat.size}`
    const [was, readAt] = hit ? hit.stamp.split('@') : ['', '0']
    if (hit && (was === moved || Date.now() - Number(readAt) < MAIN_POLL_MS)) return last
    const text = String(await $.fs.read(file))
    const value: Main = { spend: agentSpend(text, true), calls: mainCalls(text) }
    cache.set(file, { stamp: `${moved}@${Date.now()}`, value })
    logged.main = ''
    return value
  } catch (err) {
    // A transcript locked mid-write (EBUSY on Windows) keeps the row it had rather than blanking it until the next poll.
    logOnce($, logged, 'main', `fankeel pane: main transcript unreadable, ${String(err)}`)
    return last
  }
}

// What a station's url looks like: scripts/station.js binds 127.0.0.1. Anything
// else in serve.json draws no button, since pressing it hands the url to a shell's `start`.
const STATION_URL = /^http:\/\/127\.0\.0\.1:\d{1,5}\/?$/

// The station's url as <configDir>/fankeel/serve.json records it (lib/serve.js),
// or null when there is none. With no entry the config directory is
// CLAUDE_CONFIG_DIR, else ~/.claude.
async function stationOf($: EngineInterface, entry: Entry | null, logged: Logged): Promise<string | null> {
  try {
    const recorded = !!entry && typeof entry.configDir === 'string' && !!entry.configDir
    const configDir = recorded && entry ? await configDirOf($, entry) : ((await $.env.get('CLAUDE_CONFIG_DIR')) || (await configDirOf($, {}))).replace(/[\\/]+$/, '')
    if (!configDir) return null
    const file = `${configDir}/fankeel/serve.json`
    if (!(await $.fs.exists(file))) return null
    const got = await readJson($, file)
    return got && typeof got.url === 'string' && STATION_URL.test(got.url) ? got.url : null
  } catch (err) {
    logOnce($, logged, 'station', `fankeel pane: station record unreadable, ${String(err)}`)
    return null
  }
}

// The machine profile's pane.lang, else ui.lang (hooks/pane-lang.ts langAt), under the config
// directory stationOf reads serve.json from: the entry's, else CLAUDE_CONFIG_DIR,
// else ~/.claude. Read every tick, so a pick on the station shows on the next one.
async function machineDirOf($: EngineInterface, entry: Entry | null): Promise<string> {
  const recorded = !!entry && typeof entry.configDir === 'string' && !!entry.configDir
  return recorded && entry ? await configDirOf($, entry) : ((await $.env.get('CLAUDE_CONFIG_DIR')) || (await configDirOf($, {}))).replace(/[\\/]+$/, '')
}
async function langOf($: EngineInterface, entry: Entry | null, logged: Logged): Promise<Lang> {
  try {
    const configDir = await machineDirOf($, entry)
    const io = {
      exists: (path: string) => $.fs.exists(path),
      read: async (path: string) => String(await $.fs.read(path)),
      log: (text: string) => logOnce($, logged, 'lang', text),
    }
    return await langAt(io, configDir)
  } catch (err) {
    logOnce($, logged, 'lang', `fankeel pane: pane.lang unreadable, ${String(err)}`)
    return 'zh'
  }
}

// The language button (shortcut l): the next of zh → en → both, written to the machine profile's pane.lang
// (the file langOf reads, as lib/profile.js write writes it) and drawn at once. A profile that does not parse
// is left as it is, as lib/profile.js leaves it: writing over it would lose every other key in it.
const NEXT_LANG: Record<Lang, Lang> = { zh: 'en', en: 'both', both: 'zh' }
async function pressLang($: EngineInterface, state: State): Promise<void> {
  const next = NEXT_LANG[state.seen.lang] ?? 'en'
  try {
    const dir = await machineDirOf($, state.seen.entry)
    if (!dir) throw new Error('no config directory')
    const file = `${dir}/fankeel/profile.json`
    const was = (await $.fs.exists(file)) ? String(await $.fs.read(file)).replace(/^﻿/, '') : ''
    const obj: unknown = was.trim() ? JSON.parse(was) : {}
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new Error(`${file} is not a JSON object`)
    await $.fs.write(file, JSON.stringify({ ...obj, 'pane.lang': next }, null, 2) + '\n')
    state.seen.lang = next
    $.ui.invalidate('ui.render')
  } catch (err) {
    logOnce($, state.logged, 'lang', `fankeel pane: pane.lang not written, ${String(err)}`)
  }
}

// A press on a drawn target (hooks/pane-svg.ts Act): a tab, a fold, an agent's fold (F5), the language, the remote chip (F10), or the station at `to`.
async function pressed($: EngineInterface, state: State, act: Act): Promise<void> {
  if (act.press === 'lang') return pressLang($, state)
  if (act.press === 'remote') return pressRemote($, state)
  if (act.press === 'start') return pressStart($, state)
  if (act.press === 'station') {
    const url = state.seen.station
    if (url) await pressStation($, state, url + act.to, 'desktop')
    return
  }
  // design-2 §2: the TODO tab's presses. An opened TODO is read now, so the press shows it without waiting a tick.
  if (act.press === 'open-todo' || act.press === 'back-todo' || act.press === 'open-group') {
    state.todo = todoNav(state.todo, act)
    if (state.todo.open) state.seen.todoEntry = await todoFileOf($, state.seen.pkey, state.todo.open, state.cache, state.logged)
    $.ui.invalidate('ui.render')
    return
  }
  if (act.press === 'tab') state.tab = act.tab
  else if (act.press === 'agent') state.collapsed = state.collapsed.includes(act.id) ? state.collapsed.filter((id) => id !== act.id) : [...state.collapsed, act.id]
  else if (act.press === 'spend') state.spendSel = act.cat === null || act.cat === state.spendSel ? null : act.cat
  else state.folded[act.fold] = !state.folded[act.fold]
  $.ui.invalidate('ui.render')
}

// design-2 §2: the report with its `next` filled where it says `route: unchanged` (parseSurvey leaves it ''): the
// station after survey on the entry's route, '' with none.
export function surveyNext(got: Survey, route: string[]): Survey {
  if (got.next) return got
  const at = route.indexOf('survey')
  return { ...got, next: at >= 0 ? route[at + 1] ?? '' : '' }
}

// pane-34: a survey report that has closed its round carries a ```json gate block (lib/gatereport.js GATE_BLOCK,
// hooks/pane-survey.ts:90); one holding only its `workflow: <path>` line (agents/fankeel-brain.md:144) is survey running.
const GATED = /^`{3}json gate\r?$/m

// design-2 §2: the newest survey-<n>.md of the task directory, parsed again only when its stamp moved (the redraw
// budget is 5 ms). null while survey runs, so the last round's list is never drawn as this one's: the stage is survey
// with no gate out, and the newest report has no gate block or was written before this visit to survey began. A
// pending file alone does not say a gate is out — hooks/gate.js writes survey-pending.json only when gate.station is
// seconds (pane-34), so a terminal gate is told by the report's own gate block. Also null where no report is there.
export async function surveyOf($: EngineInterface, dir: string | null, entry: Entry, pending: Pending | null, cache: Cache, logged: Logged): Promise<Survey | null> {
  if (!dir) return null
  try {
    if (!(await $.fs.exists(dir))) return null
    const files = await $.fs.list(dir)
    const name = surveyName(files.map((f) => f.name))
    const f = name ? files.find((x) => x.name === name) : undefined
    if (!name || !f) return null
    const path = `${dir}/${name}`
    const stamp = `${f.mtimeMs}:${f.size}`
    let hit = cache.get(path)
    if (!hit || hit.stamp !== stamp) {
      const text = String(await $.fs.read(path))
      hit = { stamp, value: { survey: parseSurvey(text), gated: GATED.test(text) } }
      cache.set(path, hit)
    }
    logged.survey = ''
    const got = hit.value as { survey: Survey; gated: boolean }
    if (entry.stage === 'survey' && !pending) {
      // A rerun's new report is not written yet: the newest is the last round's, older than this visit.
      const began = stageSince(entry, 'survey')
      if (!got.gated || (began !== null && f.mtimeMs < began)) return null
    }
    return surveyNext(got.survey, Array.isArray(entry.route) ? entry.route.map(String) : [])
  } catch (err) {
    logOnce($, logged, 'survey', `fankeel pane: survey report unreadable, ${String(err)}`)
    return null
  }
}

// design-2 §2: the TODO file the TODO tab opened, from the bucket `<dir>/.fankeel/docs.json` names as todosOf finds
// it, parsed again only when its stamp moved. null where the file is not there (renamed or deleted after the survey).
async function todoFileOf($: EngineInterface, dir: string, id: string, cache: Cache, logged: Logged): Promise<{ id: string; file: TodoFile | null }> {
  try {
    const docs = `${dir}/.fankeel/docs.json`
    const conf = await readJson($, docs)
    // A docs.json that is there and does not read is said once; no bucket is quiet. Any other way out without a read
    // resets the once-latch, so a failure that comes back after it is said again.
    if (!conf && (await $.fs.exists(docs))) {
      logOnce($, logged, 'todoFile', `fankeel pane: ${docs} unreadable, TODO file ${id} not read`)
      return { id, file: null }
    }
    const buckets = conf && Array.isArray(conf.buckets) ? (conf.buckets as unknown[]) : []
    const bucket = buckets.find((b): b is Record<string, unknown> => !!b && typeof b === 'object' && (b as Record<string, unknown>).role === 'todo')
    if (!bucket || typeof bucket.path !== 'string') {
      logged.todoFile = ''
      return { id, file: null }
    }
    const folder = `${dir}/${bucket.path}`
    const name = `${id}.md`
    const f = (await $.fs.exists(folder)) ? (await $.fs.list(folder)).find((x) => x.name === name) : undefined
    if (!f) {
      logged.todoFile = ''
      return { id, file: null }
    }
    const path = `${folder}/${name}`
    // Its own key: todosOf drops every `${folder}/` key its listing no longer has.
    const key = `todo-file:${path}`
    const stamp = `${f.mtimeMs}:${f.size}`
    let hit = cache.get(key)
    if (!hit || hit.stamp !== stamp) {
      hit = { stamp, value: parseTodoEntry(id, String(await $.fs.read(path))) }
      cache.set(key, hit)
    }
    logged.todoFile = ''
    return { id, file: hit.value as TodoFile }
  } catch (err) {
    logOnce($, logged, 'todoFile', `fankeel pane: TODO file ${id} unreadable, ${String(err)}`)
    return { id, file: null }
  }
}

// design-2 §2: what a press in the TODO tab does to which TODO is open, which row was opened last (drawn bold back on
// the list), and which verdict group is listed ('ask' | 'wait' | 'keep' | 'other'). A press of the listed group again closes it. Any other press
// changes nothing.
export type TodoNav = { open: string | null; cur: string | null; group: string | null }
export function todoNav(nav: TodoNav, act: Act): TodoNav {
  if (act.press === 'open-todo') return { ...nav, open: act.id, cur: act.id }
  if (act.press === 'back-todo') return { ...nav, open: null }
  if (act.press === 'open-group') return { ...nav, group: nav.group === act.group ? null : act.group }
  return nav
}

// lib/todo.js STATES, the open ones in the order the station's TODO panel files them; any other state but `done` comes after.
const TODO_ORDER = ['ready', 'decision', 'blocked', 'watch']

// One frontmatter field of an entry file, as lib/docs.js frontmatter reads it: a `key: value` line between the opening `---` fences, quotes trimmed.
function field(text: string, key: string): string {
  const fm = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)
  const kv = fm ? new RegExp(`^${key}\\s*:\\s*(.*)$`, 'mi').exec(fm[1] ?? '') : null
  return kv ? (kv[1] ?? '').trim().replace(/^["']|["']$/g, '') : ''
}

// The project's TODO entries: the `todo` bucket `<dir>/.fankeel/docs.json` declares (lib/todo.js bucketPath), each
// `.md` file in it one entry, its id the file name. `open` is every state but `done`, as lib/station.js todoOf counts
// them, Ready first, then by id; `every` is all of them, `done` included, in listing order, which picksFrom
// (hooks/pane-status.ts) reads for this task's picks — the mod cannot read lib/, and this listing is already here.
// A file is read again only when its listing stamp moved. No bucket is no entries; a read that throws is `every` null.
async function todosOf($: EngineInterface, dir: string, cache: Cache, logged: Logged): Promise<{ open: TodoEntry[]; every: TodoEntry[] | null }> {
  try {
    const conf = await readJson($, `${dir}/.fankeel/docs.json`)
    const buckets = conf && Array.isArray(conf.buckets) ? (conf.buckets as unknown[]) : []
    const bucket = buckets.find((b): b is Record<string, unknown> => !!b && typeof b === 'object' && (b as Record<string, unknown>).role === 'todo')
    if (!bucket || typeof bucket.path !== 'string') return { open: [], every: [] }
    const folder = `${dir}/${bucket.path}`
    if (!(await $.fs.exists(folder))) return { open: [], every: [] }
    const todos: TodoEntry[] = []
    const every: TodoEntry[] = []
    const listed = new Set<string>()
    for (const f of await $.fs.list(folder)) {
      if (!f.name.endsWith('.md')) continue
      const path = `${folder}/${f.name}`
      listed.add(path)
      const stamp = `${f.mtimeMs}:${f.size}`
      let hit = cache.get(path)
      if (!hit || hit.stamp !== stamp) {
        const text = String(await $.fs.read(path))
        hit = { stamp, value: { id: f.name.slice(0, -3), title: field(text, 'title'), state: field(text, 'state') } }
        cache.set(path, hit)
      }
      const t = hit.value as TodoEntry
      every.push({ ...t, title: t.title || t.id })
      if (t.state !== 'done') todos.push({ ...t, title: t.title || t.id })
    }
    for (const key of cache.keys()) if (key.startsWith(`${folder}/`) && !listed.has(key)) cache.delete(key)
    const rank = (state: string): number => (TODO_ORDER.includes(state) ? TODO_ORDER.indexOf(state) : TODO_ORDER.length)
    logged.todo = ''
    return { open: todos.sort((a, b) => rank(a.state) - rank(b.state) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)), every }
  } catch (err) {
    logOnce($, logged, 'todo', `fankeel pane: TODO entries unreadable, ${String(err)}`)
    return { open: [], every: null }
  }
}

// Opens the station's page in the host's browser: `start` on Windows, else
// `open`, then `xdg-open`. When none of them runs, the url is copied instead,
// and when that fails too a toast says so with the url in it.
async function openStation($: EngineInterface, url: string, surface: UiPressArgument['surface'], lang: Lang): Promise<void> {
  const windows = (await $.env.get('OS')) === 'Windows_NT'
  const tries = windows ? [['cmd', '/c', 'start', '', url]] : [['open', url], ['xdg-open', url]]
  for (const argv of tries) {
    try {
      const done = await $.process.run(argv, { timeoutMs: 10000 })
      if (done.exitCode === 0) return
    } catch {
      // `$.process.run` is CLI only: on another engine it rejects, and the next try or the copy follows.
    }
  }
  try {
    if ((await $.ui.copy({ text: url, surface })).isCopied) return
  } catch {
    // Said by the toast below, the same as a copy the surface declined.
  }
  $.ui.toast(say(lang, 'pane.toast', { url }))
}

// How long the station button says 開啟中… at most (design F4): a browser that never answers does not leave it saying so.
const OPENING_MS = 5000

// The station button pressed, on Desktop's foot or the terminal's Button: it says 開啟中… until openStation is done
// or OPENING_MS has passed, whichever comes first, on both surfaces through the one StatusInput.opening.
async function pressStation($: EngineInterface, state: State, url: string, surface: UiPressArgument['surface']): Promise<void> {
  state.openSeq += 1
  const n = state.openSeq
  state.opening = n
  $.ui.invalidate('ui.render')
  try {
    $.clock.after(OPENING_MS, () => endOpening($, state, n))
  } catch {
    // A timer the host would not set: the end of openStation below still takes the words off.
  }
  try {
    await openStation($, url, surface, state.seen.lang)
  } finally {
    endOpening($, state, n)
  }
}

// Ends press `n`'s 開啟中…, unless a later press is the one showing.
function endOpening($: EngineInterface, state: State, n: number): void {
  if (state.opening !== n) return
  state.opening = 0
  $.ui.invalidate('ui.render')
}

// The start button (hooks/pane-svg.ts footSvg, Act { press: 'start' }), shown while no station is up: it starts one in the
// background with `station.js serve --detach` and says 啟動中… until that returns or START_CAP_MS passes. A press meanwhile is
// dropped. The child gets the config dir stationOf reads serve.json from, so the record it writes is the one read back.
const START_CAP_MS = 12000
async function pressStart($: EngineInterface, state: State): Promise<void> {
  if (state.starting) return
  state.startSeq += 1
  const n = state.startSeq
  state.starting = true
  state.startFail = null
  $.ui.invalidate('ui.render')
  const fail = (why: string): void => {
    if (!state.starting || state.startSeq !== n) return
    state.starting = false
    state.startFail = why.trim() || 'unknown'
    $.ui.invalidate('ui.render')
  }
  const lang = state.seen.lang
  try {
    $.clock.after(START_CAP_MS, () => fail(say(lang, 'foot.startTimeout')))
  } catch {
    // A timer the host would not set: process.run's own timeoutMs still ends it.
  }
  try {
    const dir = await machineDirOf($, state.seen.entry)
    const done = await $.process.run(['node', $.plugin.root + '/scripts/station.js', 'serve', '--detach'], { timeoutMs: 10000, env: { CLAUDE_CONFIG_DIR: dir } })
    if (!state.starting || state.startSeq !== n) return
    if (done.exitCode !== 0) return fail(String(done.stderr ?? '').split(/\r?\n/).find((l) => l.trim()) ?? `exit ${done.exitCode}`)
    const url = await stationOf($, state.seen.entry, state.logged)
    if (!url) return fail(say(lang, 'foot.startNoRecord'))
    // Set before the start is cleared, so the foot goes from starting to the station button without a frame of the idle one.
    state.seen.station = url
    state.starting = false
    $.ui.invalidate('ui.render')
  } catch (err) {
    fail(err instanceof Error ? err.message : String(err))
  }
}

// design §4 / F10: the remote chip on the overview's first row (hooks/pane-svg.ts askSvg, Act { press: 'remote' }).
// A press runs Claude Code's /remote-control through $.command.run, connected or not: connected, it shows the link.
// The chip says 開啟中… (askSvg remote 'opening') until the run settles or OPENING_MS passes; a press meanwhile is dropped.
const REMOTE_COMMAND = 'remote-control'
// pane-30: why a press opened nothing, on the screen at every press as well as once in the debug log: a toast says
// it, as openStation's does, and the chip says it shorter (REMOTE_BUSY_CHIP below).
const REMOTE_BUSY: Record<Lang, string> = {
  zh: '遠端沒打開：session 在跑，等它停下或打 /remote-control',
  en: 'Remote Control not opened: the session is busy. Wait for it to stop, or type /remote-control',
  both: '遠端沒打開(Remote Control not opened)：session 在跑，等它停下或打 /remote-control',
}
const REMOTE_NONE: Record<Lang, string> = {
  zh: '遠端沒打開：這裡不能代打指令，請打 /remote-control',
  en: 'Remote Control not opened: this surface cannot run the command. Type /remote-control',
  both: '遠端沒打開(Remote Control not opened)：這裡不能代打指令，請打 /remote-control',
}
// pane-30, the user's pick (survey 2026-11-25): the reason is drawn on the chip itself for REMOTE_REFUSED_MS, the
// toast above being one a Desktop surface may not show. The chip has no room for 遠端沒打開：, so these are shorter.
const REMOTE_REFUSED_MS = 4000
const REMOTE_BUSY_CHIP: Record<Lang, string> = {
  zh: 'session 在跑，等它停下或打 /remote-control',
  en: 'Busy: wait, or type /remote-control',
  both: 'session 在跑，等它停下或打 /remote-control',
}
const REMOTE_NONE_CHIP: Record<Lang, string> = {
  zh: '這裡不能代打，請打 /remote-control',
  en: 'Cannot run here: type /remote-control',
  both: '這裡不能代打，請打 /remote-control',
}
async function pressRemote($: EngineInterface, state: State): Promise<void> {
  if (state.remoteOpening) return
  state.remoteSeq += 1
  const n = state.remoteSeq
  state.remoteOpening = n
  // A press clears the last refusal's reason: this run gets its own.
  state.remoteRefused = null
  $.ui.invalidate('ui.render')
  try {
    $.clock.after(OPENING_MS, () => endRemote($, state, n))
  } catch {
    // A timer the host would not set: the finally below still ends it.
  }
  try {
    await $.command.run({ command: REMOTE_COMMAND })
    state.logged.remoteRun = ''
  } catch (err) {
    // Rejected inside a hook the turn waits on; a TypeError means this host has no command.run.
    const none = err instanceof TypeError
    logOnce($, state.logged, 'remoteRun', `fankeel pane: Remote Control not opened, ${String(err)}`)
    const lang = state.seen.lang
    state.remoteRefused = { n, why: (none ? REMOTE_NONE_CHIP : REMOTE_BUSY_CHIP)[lang] ?? REMOTE_BUSY_CHIP.zh }
    try {
      $.clock.after(REMOTE_REFUSED_MS, () => endRefused($, state, n))
    } catch {
      // A timer the host would not set: the reason stays until the next press clears it.
    }
    try {
      $.ui.toast((none ? REMOTE_NONE : REMOTE_BUSY)[lang] ?? REMOTE_BUSY.zh)
    } catch {
      // A surface with no toast: the chip and the debug log line above say it.
    }
  } finally {
    endRemote($, state, n)
  }
}

// Ends press `n`'s 開啟中… on the remote chip, unless a later press is the one showing.
function endRemote($: EngineInterface, state: State, n: number): void {
  if (state.remoteOpening !== n) return
  state.remoteOpening = 0
  $.ui.invalidate('ui.render')
}

// pane-30: ends press `n`'s reason on the chip, unless a later press is the one showing.
function endRefused($: EngineInterface, state: State, n: number): void {
  if (state.remoteRefused?.n !== n) return
  state.remoteRefused = null
  $.ui.invalidate('ui.render')
}

// Everything both drawings show: this session's entry, the other active
// entries beside it, the gate hooks/gate.js is holding, the context count and
// the plan's ledger; the neighbours and the plan file are read again only when
// their mtimeMs or size changes. The neighbours are read whether or not the
// Pane is up, because the Pane file (writePane) records the clash. A neighbour the live list says has gone is left out of both.
async function look($: EngineInterface, cache: Cache, logged: Logged): Promise<Seen> {
  const id = await $.session.id()
  if (!SESSION_ID.test(id)) return blank(id)
  const found = await findEntry($, id)
  // entry-9: an ask entry (scripts/judge.js open: { active: true, stage: 'ask', class: 'ask', task: '' }) is active —
  // hooks/compact.ts isActive leaves out only init with no task — so /fankeel-ask with no task opens the Pane as a task
  // does, once; its stage is on no route, so routeSvg draws nothing. A session already in a task gets no second entry.
  if (!found || !isActive(found.entry)) {
    const init = !!found && found.entry.active === true && found.entry.stage === 'init'
    return { ...blank(id), station: await stationOf($, null, logged), init }
  }
  const entry = found.entry as Entry

  const alive = await liveOf($, found.root, logged)
  const others: Other[] = []
  const unreadable: string[] = []
  const sessions = `${found.root}/.fankeel/sessions`
  for (const file of await $.fs.list(sessions)) {
    if (!file.name.endsWith('.json') || file.name === `${id}.json`) continue
    const path = `${sessions}/${file.name}`
    const stamp = `${file.mtimeMs}:${file.size}`
    let hit = cache.get(path)
    if (!hit || hit.stamp !== stamp) {
      hit = { stamp, value: await readJson($, path) }
      // A file that did not parse may be one caught mid-write: it is read again next tick.
      if (hit.value) cache.set(path, hit)
    }
    const other = hit.value as Entry | null
    if (!other) unreadable.push(path)
    // Unknown means live, and so does a registry file that moved after the list was written:
    // a clash shown for a session that has gone is noise, one hidden is two terminals overwriting each other.
    const sid = file.name.slice(0, -5)
    if (other && isActive(other) && (!alive || alive.ids.includes(sid) || file.mtimeMs > alive.at)) others.push({ id: sid, entry: other })
  }
  // All the paths in one line, so two files that stay unreadable do not take turns being logged.
  if (unreadable.length) logOnce($, logged, 'neighbour', `fankeel pane: neighbour registry file unreadable, ${unreadable.join(', ')}`)
  else logged.neighbour = ''

  let pending: Pending | null = null
  const dir = taskDir(found.root, entry)
  if (dir && (await $.fs.exists(dir))) {
    const name = pendingName((await $.fs.list(dir)).map((f) => f.name), String(entry.stage))
    if (name) {
      const pendingFile = `${dir}/${name}`
      const text = String(await $.fs.read(pendingFile))
      pending = parsePending(text, Date.now())
      if (!pending) {
        // parsePending says null for a gate that expired or has no questions too: only a file that is not JSON is logged.
        try {
          JSON.parse(text)
          logged.gate = ''
        } catch {
          logOnce($, logged, 'gate', `fankeel pane: pending file does not parse, ${pendingFile}`)
        }
      } else logged.gate = ''
    }
  }

  // design-2 §2: the survey report the TODO tab draws.
  const survey = await surveyOf($, dir, entry, pending, cache, logged)

  const { context, limits } = await contextOf($, logged, found)
  await recordLimits($, found.root, id, found.entry, limits, logged)
  const plan = await planOf($, found.root, entry, cache, logged)
  const steps = plan ? null : await stepsFor($, id, cache, logged)
  const probe = await probeOf($)
  const remote = await remoteOf($, entry, id, cache, logged)
  const { nodes: agents, spent } = await agentsOf($, entry, id, found.root, cache, logged)
  const groups = await groupsOf($, found.root, entry, agents, cache, logged)
  const { spend: main, calls } = await mainOf($, id, cache, logged)
  // The agents' titles by id, so the spend tab's list can name who spent what (hooks/pane-agents.ts spendWho).
  const titles = new Map<string, string>()
  const titleAll = (list: AgentNode[]): void => list.forEach((a) => { titles.set(a.id, a.title || a.type || a.id); titleAll(a.kids) })
  titleAll(agents)
  const spend = calls ? spendCats(main, spent, calls, titles) : null
  const station = await stationOf($, entry, logged)
  // lib/station.js pkeyOf: the registry root, and the entry's project under it when it names one.
  const pkey = await pkeyOf($, found.root, entry)
  // F1: the Pane counts the TODO entries whether or not a station is up; with none their counts are words.
  const { open: todos, every } = await todosOf($, pkey, cache, logged)
  // F4: the entry's picked TODO with their titles, from the same listing.
  const picks = picksFrom(entry.todo, every)
  let model: string | null = null
  try {
    const m = await $.session.model()
    model = m ? modelAlias(String(m)) : null
    logged.model = ''
  } catch (err) {
    logOnce($, logged, 'model', `fankeel pane: session model unreadable, ${String(err)}`)
  }
  return { id, entry, init: false, others, pending, context, limits, plan, steps, groups, remote, probe, agents, main, spend, shells: [], station, pkey, todos, picks, survey, model, effort: null, lang: 'zh', root: found.root }
}

// How often the running shells' output files are read again: `$.fs.read` takes a file whole, and a suite's output grows every tick.
const SHELL_POLL_MS = 2000

// Where Claude Code writes this session's background output: <temp>/claude/<slug>/<session>/tasks, the slug
// being whichever directory under <temp>/claude holds this session. Found once and kept; '' while there is none.
async function shellDirOf($: EngineInterface, state: State, id: string): Promise<string> {
  if (state.tasksDir) return state.tasksDir
  const temp = ((await $.env.get('TEMP')) || (await $.env.get('TMP')) || (await $.env.get('TMPDIR')) || '/tmp').replace(/[\\/]+$/, '')
  const base = `${temp}/claude`
  if (!(await $.fs.exists(base))) return ''
  for (const dir of await $.fs.list(base)) {
    const at = `${base}/${dir.name}/${id}/tasks`
    if (await $.fs.exists(at)) {
      state.tasksDir = at
      return at
    }
  }
  return ''
}

// The recorded shells, each running one settled against its output file's last TAIL characters
// (hooks/pane-shell.ts settle): a missing file past the grace is ended with no code. Read at most every
// SHELL_POLL_MS, and only while one runs. Anything unreadable leaves the shells as they were, said once.
async function shellsOf($: EngineInterface, state: State, id: string, now: number): Promise<Shell[]> {
  if (!state.shells.some((s) => s.end === null) || now - state.shellAt < SHELL_POLL_MS) return state.shells
  state.shellAt = now
  try {
    const dir = await shellDirOf($, state, id)
    if (!dir) {
      logOnce($, state.logged, 'shells', `fankeel pane: background shell tasks directory not found for session ${id}`)
      return state.shells
    }
    const settled = new Map<string, Shell>()
    for (const s of state.shells) {
      if (s.end !== null) continue
      const file = `${dir}/${s.id}.output`
      const tail = (await $.fs.exists(file)) ? String(await $.fs.read(file)).slice(-TAIL) : null
      settled.set(s.id, settle(s, tail, now))
    }
    // Merged by id: the observer may have recorded a new shell while the files were read.
    state.shells = state.shells.map((s) => settled.get(s.id) ?? s)
    state.logged.shells = ''
  } catch (err) {
    logOnce($, state.logged, 'shells', `fankeel pane: background shell output unreadable, ${String(err)}`)
  }
  return state.shells
}

type State = {
  seen: Seen
  print: string
  // Whether a task or an init was there the last time the open for it went through.
  edge: { task: boolean }
  // Ticks in a row the registry file was unreadable.
  bad: number
  busy: boolean
  cache: Cache
  logged: Logged
  // The blocks folded to their head row: memory only, so a new session starts with every block open.
  folded: Partial<Record<Fold, boolean>>
  // The agents folded to their own row in the agents tab, by agent id (StatusInput.collapsed): memory only, as `folded` is.
  collapsed: string[]
  // The background shells the tool.call observer recorded, newest last (hooks/pane-shell.ts remember): memory only.
  shells: Shell[]
  // When shellsOf last read the output files, and the tasks directory once found ('' until then).
  shellAt: number
  tasksDir: string
  // The desktop Pane's tab: memory only.
  tab: Tab
  // The targets of each Client hit layer the last desktop Pane drew, by the layer's id (hooks/pane-svg.ts paneParts).
  hits: Map<string, Hit[]>
  // The target the pointer is over and the one a left press holds down, by hit layer id and index (hooks/pane-tabs.ts
  // posts them), handed to the drawing as hooks/pane-svg.ts Mark: memory only.
  mark: Mark
  // The last cell a probe-mode hit layer reported the pointer in, with the sub-cell `fine` where the terminal has it.
  pointer: { x: number; y: number; fine: unknown } | null
  // The station button's press still opening (StatusInput.opening): that press's number, 0 for none; `openSeq` numbers
  // the presses, so an earlier press's timer coming due during a later one leaves it alone. Memory only.
  opening: number
  openSeq: number
  // The spend category whose list is open on the spend tab (hooks/pane-svg.ts spendSvg sel); null is none.
  spendSel: string | null
  // design-2 §2: the TODO tab's open TODO, its last opened row and its listed group (todoNav). Memory only.
  todo: TodoNav
  // The remote chip's press still running (askSvg remote 'opening'): that press's number, 0 for none; `remoteSeq`
  // numbers the presses as `openSeq` does. Memory only.
  remoteOpening: number
  remoteSeq: number
  // pane-30: the reason the last refused press shows on the chip, and that press's number; null for none. Memory only.
  remoteRefused: { n: number; why: string } | null
  // The start button (pressStart): a start still running, the reason the last one failed (null for none), and the number
  // of the press showing, so a late timer or reply of an earlier press leaves a later one alone. Memory only.
  starting: boolean
  startFail: string | null
  startSeq: number
  // Whether a desktop drawing has carried the donuts' sweep (hooks/pane-svg.ts DN_CSS): after it, paneParts draws
  // them without (design §4). Memory only, so a new session sweeps once again.
  swept: boolean
}

// The hover or the press a hit layer posted, kept as the Mark the drawing is handed: a redraw only when it moved to
// another target, so a pointer gliding inside one pill costs nothing.
function remark($: EngineInterface, state: State, which: keyof Mark, to: Mark['hover']): void {
  const was = state.mark[which]
  if (was === to || (was && to && was.id === to.id && was.at === to.at)) return
  state.mark = { ...state.mark, [which]: to }
  $.ui.invalidate('ui.render')
}

// The probe's ruler: a column of row numbers, the explicit-size stripes beside it, and a Client over both that reports the
// cell under the pointer. `hits` gets an empty list under its id so ui.message lets the posts through.
function rulerOf(Box: any, Text: any, Svg: any, Client: any, hits: Map<string, Hit[]>, rows: number) {
  hits.set('ruler', [])
  const numbers = Array.from({ length: rows }, (_, i) => h(Text, { key: `n${i}` }, String(i).padStart(2)))
  return h(Box, { key: 'ruler', flexDirection: 'row', width: 44, height: rows },
    h(Box, { flexDirection: 'column', width: 3 }, ...numbers),
    h(Svg, { source: rulerSvg(rows), alt: 'probe ruler' }),
    h(Box, { position: 'absolute', top: 0, left: 0 }, h(Client, { key: 'hit-ruler', module: './pane-tabs.ts', props: { id: 'ruler', columns: 44, rows, targets: [], probe: true }, width: 44, height: rows })))
}

// An unplaced pane (narrow terminal) is registered but not drawn: not open.
async function isOpen($: EngineInterface): Promise<boolean> {
  return (await $.ui.panes()).some((pane) => pane.id === PANE && pane.isPlaced)
}

// Declared up here, not inside register: the engine refuses a module that hands $ to a closure.
async function tick($: EngineInterface, state: State): Promise<void> {
  if (state.busy) return
  state.busy = true
  try {
    let next: Seen
    try {
      next = await look($, state.cache, state.logged)
      state.bad = 0
      state.logged.registry = ''
    } catch (err) {
      if (!(err instanceof Unreadable)) throw err
      state.bad += 1
      logOnce($, state.logged, 'registry', `fankeel pane: ${err.message}`)
      // Caught mid-write: wait, with nothing changed. One that stays unreadable is no task.
      if (state.bad < UNREADABLE_TICKS) return
      next = blank(state.seen.id)
    }
    // The minute is in the key so the minutes, the neighbours' ages and the reset countdowns move while
    // nothing else does; while a gate waits the second is too, for the seconds it has left.
    // Another task, or another project's bucket, shows none of the last one's open TODO. A registry read that failed is
    // a blank entry under the same id, so it is no change.
    if (next.id !== state.seen.id || (next.entry && state.seen.entry && next.pkey !== state.seen.pkey)) state.todo = { open: null, cur: null, group: null }
    next.effort = state.seen.effort
    next.lang = await langOf($, next.entry, state.logged)
    const clock = next.entry ? await $.clock.now() : 0
    next.shells = next.entry ? await shellsOf($, state, next.id, clock) : []
    // design-2 §2: the TODO the TODO tab shows whole, read again each tick so an edit to its file shows.
    next.todoEntry = next.entry && state.todo.open ? await todoFileOf($, next.pkey, state.todo.open, state.cache, state.logged) : undefined
    const minute = Math.floor(clock / 60000)
    const second = next.pending ? Math.floor(clock / 1000) : 0
    const now = JSON.stringify([next.entry, next.others, next.context, next.limits, next.plan, next.steps, next.groups, next.remote, next.probe, next.agents, next.main ?? null, next.spend, next.shells, next.station, next.pkey, next.todos, next.picks, next.survey, next.todoEntry ?? null, next.model, next.effort, next.lang, minute, second])
    // The opens and closes have their own memory, `edge`, which moves only when they all went through: a rejected
    // one is met again next tick as the same edge, while `seen` and the redraw below never wait on them.
    try {
      // Asked here, after `look`: /fankeel-panel may have opened or closed the pane while it read files.
      // An init or a task appears: the pane opens, once; a pane the user then closes stays closed, and the mod never closes one: /fankeel-panel does. No toast: the Pane shows the task.
      const here = !!next.entry || next.init
      if (!state.edge.task && here && !(await isOpen($))) await $.ui.open({ id: PANE, title: 'fankeel' })
      state.edge = { task: here }
      state.logged.open = ''
    } catch (err) {
      logOnce($, state.logged, 'open', `fankeel pane: pane not opened, ${String(err)}`)
    }
    state.seen = next
    if (now !== state.print) {
      state.print = now
      $.ui.invalidate('ui.render')
      await writePane($, next, clock, state.logged)
    }
  } catch (err) {
    $.ui.log(`fankeel pane: tick skipped, ${String(err)}`, { to: 'debug' })
  } finally {
    state.busy = false
  }
}

export const register: Register = (on) => {
  const state: State = {
    seen: blank(''), print: '', edge: { task: false }, bad: 0, busy: false, cache: new Map(),
    logged: { context: '', plan: '', groups: '', open: '', registry: '', neighbour: '', gate: '', live: '', remote: '', remoteRun: '', paneSvg: '', paneClient: '', agents: '', station: '', todo: '', model: '', shells: '', lang: '', limits: '', steps: '', paneFile: '', main: '', survey: '', todoFile: '' },
    folded: {}, collapsed: [], shells: [], shellAt: 0, tasksDir: '', tab: 'overview', hits: new Map(), mark: { hover: null, down: null }, pointer: null, opening: 0, openSeq: 0,
    spendSel: null, remoteOpening: 0, remoteSeq: 0, remoteRefused: null, starting: false, startFail: null, startSeq: 0, swept: false, todo: { open: null, cur: null, group: null },
  }

  // The loaded plugin's own version: $.plugin.root is the copy the engine runs, not the repo or a cache entry.
  let version: string | null = null
  on('session.start', async ($, e, next) => {
    try {
      const got = JSON.parse(String(await $.fs.read($.plugin.root + '/package.json'))) as { version?: unknown }
      if (typeof got.version === 'string') version = got.version
    } catch {
      version = null
    }
    await $.command.register({ name: COMMAND, description: say(await langOf($, null, state.logged), 'pane.command') })
    $.clock.every(POLL_MS, () => tick($, state))
    return next(e)
  })

  // Observe only: the main loop's effort, a level or a budget, is what the Pane's task block shows.
  on('turn.step', async function* ($, e, next) {
    if (!e.agentId) state.seen.effort = e.effort === undefined ? null : String(e.effort)
    return yield* next(e)
  })

  // Observe only: a Bash or PowerShell call the engine sent to the background answers with its
  // `backgroundTaskId`, and the shells block lists it from here (shellsOf). Every other call passes untouched.
  on('tool.call', async ($, e, next) => {
    const out = await next(e)
    const call = e as unknown as { tool?: string; command?: unknown; description?: unknown }
    const result = (out as unknown as { result?: { backgroundTaskId?: unknown } }).result
    const task = result && typeof result === 'object' ? result.backgroundTaskId : undefined
    if ((call.tool === 'Bash' || call.tool === 'PowerShell') && typeof task === 'string' && task && typeof call.command === 'string') {
      const description = typeof call.description === 'string' && call.description.trim() ? call.description : undefined
      state.shells = remember(state.shells, { id: task, command: call.command, description, at: await $.clock.now(), end: null, code: null })
      state.shellAt = 0
    }
    return out
  })

  on('command.run', { command: COMMAND }, async ($) => {
    const lang = state.seen.lang
    if (await isOpen($)) {
      await $.ui.close({ id: PANE })
      return { text: say(lang, 'pane.closed') }
    }
    const opened = await $.ui.open({ id: PANE, title: 'fankeel' })
    await tick($, state)
    if (opened.isPlaced) return { text: say(state.seen.lang, 'pane.opened') }
    const surfaces = await $.session.surfaces()
    if (!surfaces.some((surface) => PLACES.includes(surface))) return { text: say(state.seen.lang, 'pane.noSurface') }
    return { text: opened.reason ? say(state.seen.lang, 'pane.reason', { reason: opened.reason }) : say(state.seen.lang, 'pane.narrow') }
  })

  // A post from a hit layer (hooks/pane-tabs.ts), the Client keyed `hit-<id>`: {id, hover: at} as the pointer moves
  // onto another target (-1 off them all), {id, x, y} in cells for a left press, {id, up: true} when it is let go,
  // and {id, at} for the target the keyboard pressed. A press maps its cell to the target the layer's last drawing
  // laid there (hitAt), the tab bar's pills included: their widths follow the counts (tabCounts). Only this plugin's hooks see its posts
  // (index.d.ts, Client post): one from a Client that is not that layer's, or naming a layer no drawing laid, goes on
  // untouched. An event with no element is passed as the layer's: the engine always stamps one, the tests' fakes do not.
  on('ui.message', async ($, e, next) => {
    const d = e.data as { id?: unknown; x?: unknown; y?: unknown; at?: unknown; hover?: unknown; up?: unknown } | null
    const id = d && typeof d.id === 'string' ? d.id : null
    const hits = id !== null && (!e.element || e.element === `hit-${id}`) ? state.hits.get(id) : undefined
    if (d && id !== null && hits) {
      const f = (d as { fine?: unknown }).fine
      if (state.seen.probe && typeof d.x === 'number' && typeof d.y === 'number' && typeof d.hover === 'number' && (!state.pointer || state.pointer.x !== d.x || state.pointer.y !== d.y || JSON.stringify(state.pointer.fine) !== JSON.stringify(f))) {
        state.pointer = { x: d.x, y: d.y, fine: f }
        $.ui.invalidate('ui.render')
      }
      const x = typeof d.x === 'number' ? d.x : null
      const y = typeof d.y === 'number' ? d.y : null
      let act: Act | null = null
      if (typeof d.hover === 'number') {
        if (d.hover >= 0 && d.hover < hits.length) remark($, state, 'hover', { id, at: d.hover })
        else if (state.mark.hover?.id === id) remark($, state, 'hover', null)
      } else if (d.up === true) remark($, state, 'down', null)
      else if (typeof d.at === 'number') act = hits[d.at]?.act ?? null
      else if (x !== null && y !== null) {
        const t = hitAt(hits, x, y)
        const at = t ? hits.indexOf(t) : -1
        if (at >= 0) {
          remark($, state, 'down', { id, at })
          act = hits[at]?.act ?? null
        }
      }
      if (act) await pressed($, state, act)
    }
    return next(e)
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e): Promise<RenderElement> => {
    const { Box, Text, Button } = $.ui.resolve(e)
    const seen = state.seen
    const props = (e.props ?? {}) as { bodyColumns?: number; scroll?: { bodyRows?: number } }
    // The body's own cells where the surface measured them (41 by 32 on Claude Desktop); the viewport is the whole surface.
    const cols = Math.max(20, props.bodyColumns ?? (e.viewport?.columns ?? 44) - 2)
    const room = Math.max(1, props.scroll?.bodyRows ?? (e.viewport?.rows ?? 24) - 4)
    // One reading for the whole drawing, so the status block's minutes are of the same moment.
    const now = Date.now()
    // The tab bar is drawn on Claude Desktop alone, and only where the engine has both its pieces.
    let bar = false
    if (e.surface === 'desktop') {
      try {
        const got = $.ui.resolve(e)
        bar = !!got.Svg && !!got.Client
        if (!bar && !!got.Svg) logOnce($, state.logged, 'paneClient', 'fankeel pane: tab bar not drawn, the engine has no Client')
      } catch { /* the Svg fall-back below says so */ }
    }
    const input: StatusInput = {
      id: seen.id,
      entry: seen.entry,
      others: seen.others,
      plan: seen.plan,
      steps: seen.steps,
      groups: seen.groups,
      total: seen.groups ? groupTotals(seen.groups, now) : null,
      cols,
      room,
      now,
      probe: seen.probe && e.surface === 'desktop' ? `${seen.probe} · hover ${state.pointer ? `${state.pointer.x},${state.pointer.y} ${JSON.stringify(state.pointer.fine ?? null)}` : '-'} · ${cols}×${room}` : seen.probe,
      gateAt: seen.pending ? (seen.pending.at ?? now) : openGateAt(seen.entry),
      agents: seen.agents,
      shells: seen.shells,
      station: seen.station,
      folded: state.folded,
      collapsed: state.collapsed,
      todos: seen.todos,
      picks: seen.picks,
      pkey: seen.pkey,
      lang: seen.lang,
      version,
      main: { model: seen.model, effort: seen.effort, spend: seen.main ?? null },
      desktop: e.surface === 'desktop',
      tab: bar ? state.tab : undefined,
      opening: state.opening > 0,
      starting: state.starting,
      startFail: state.startFail,
      limits: overviewLimits(seen.context, seen.limits),
      remote: seen.remote,
      survey: seen.survey,
      todoOpen: state.todo.open ? { id: state.todo.open, entry: seen.todoEntry && seen.todoEntry.id === state.todo.open ? seen.todoEntry.file : undefined } : null,
      todoGroup: state.todo.group,
      todoCur: state.todo.cur,
      pending: seen.pending,
    }
    const status = statusRows(input)
    const blankRow = () => h(Text, {}, ' ')
    // A row's segments touch: each carries its own colour, and its own space where it wants one.
    const piece = (seg: StatusSeg) => {
      const url = seen.station
      if (seg.press === 'station' && url) return h(Button, { key: 'station', label: seg.text, hotkey: 's', onPress: (press: UiPressArgument) => pressStation($, state, url + (seg.to ?? ''), press.surface) })
      if (seg.press === 'start') return seg.arg === 'starting' ? h(Text, { color: seg.color, wrap: 'truncate-end' }, seg.text) : h(Button, { key: 'start', label: seg.text, hotkey: 's', onPress: () => pressStart($, state) })
      if (seg.press === 'lang') return h(Button, { key: 'lang', label: seg.text, hotkey: 'l', onPress: () => pressLang($, state) })
      const to = seg.to
      if (seg.press === 'todo' && to && url) return h(Button, { key: to, label: seg.text, onPress: (press: UiPressArgument) => pressStation($, state, url + to, press.surface) })
      const fold = seg.fold
      if (seg.press === 'fold' && fold) {
        return h(Button, { key: `fold-${fold}`, label: seg.text, onPress: () => {
          state.folded[fold] = !state.folded[fold]
          $.ui.invalidate('ui.render')
        } })
      }
      return h(Text, { color: seg.color, bold: seg.bold, wrap: 'truncate-end' }, seg.text)
    }
    const line = (row: StatusRow) => (row.segs.length === 0 ? blankRow() : h(Box, { flexDirection: 'row' }, ...row.segs.map(piece)))
    // Claude Desktop draws the route and the clash as Svg, and with a Client the heads, the counts and the foot's
    // buttons too, each that takes a press under a transparent Client laid in the rows its Svg is drawn in; every
    // other surface draws the text.
    if (e.surface === 'desktop') {
      try {
        const { Svg, Client } = $.ui.resolve(e)
        const hits = new Map<string, Hit[]>()
        const layer = (id: string, source: string, alt: string, rows: number, targets: Hit[]) => {
          hits.set(id, targets)
          return h(Box, { key: id, flexDirection: 'column', width: cols, height: rows },
            h(Svg, { source, alt }),
            h(Box, { position: 'absolute', top: 0, left: 0 }, h(Client, { key: `hit-${id}`, module: './pane-tabs.ts', props: { id, columns: cols, rows, targets: targets.map(cellsOf) }, width: cols, height: rows })))
        }
        const tabs = bar ? tabsSvg(state.tab, cols, seen.lang, state.mark, tabCounts(input)) : null
        const head = tabs ? [layer('tabs', tabs.source, tabs.alt, tabs.rows, tabs.hits)] : []
        const gate = seen.pending ? { until: seen.pending.until, at: seen.pending.at ?? now } : null
        const drawn = paneParts(input, status, { client: bar, spend: seen.spend, mark: state.mark, gate, context: seen.context, limits: seen.limits, spendSel: state.spendSel, swept: state.swept, remoteOpening: state.remoteOpening > 0, remoteRefused: state.remoteRefused?.why })
        // design §4: the first drawing whose donut carried the sweep is the one that plays it; later ones leave it out.
        if (!state.swept && drawn.some((part) => 'source' in part && part.source.includes('dn-sweep'))) state.swept = true
        const parts = drawn.flatMap((part) => {
          if ('rows' in part) return part.rows.map(line)
          if (part.hits && part.id && part.cells) return [layer(part.id, part.source, part.alt, part.cells, part.hits)]
          return [h(Svg, { source: part.source, alt: part.alt })]
        })
        const ruler = seen.probe ? [rulerOf(Box, Text, Svg, Client, hits, room)] : []
        state.hits = hits
        return h(Box, { flexDirection: 'column' }, ...head, ...parts, ...ruler) as RenderElement
      } catch (err) {
        logOnce($, state.logged, 'paneSvg', `fankeel pane: Pane Svg not drawn, ${String(err)}`)
      }
    }
    return h(Box, { flexDirection: 'column' }, ...status.map(line)) as RenderElement
  })
}
