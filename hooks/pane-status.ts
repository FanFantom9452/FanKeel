// The status half of the fankeel Pane: a registry entry and the engine's
// numbers in, rows out. No engine call here, so tests/pane-status.test.js runs
// it under plain node. What each block holds is
// docs/99-archive/2026-10-12-pane-band-design.md section 3.

// @ts-ignore TS5097: the engine loads a .ts import; the validator's compiler options have no allowImportingTsExtensions (2.1.332)
import { str, list, width, cut, WIDE, DIM, minutes, bar, pct, fivePaint, weekPaint, secondsLeft } from './pane-bar.ts'
import type { Pending } from './pane-gate.ts'
import type { Paint } from './pane-bar.ts'
// @ts-ignore TS5097: the engine loads a .ts import; the validator's compiler options have no allowImportingTsExtensions (2.1.332)
import { tokenLabel, spendLabel } from './pane-agents.ts'
import type { AgentNode, Spend } from './pane-agents.ts'
// @ts-ignore TS5097: the engine loads a .ts import; the validator's compiler options have no allowImportingTsExtensions (2.1.332)
import { cutShells, shellLabel, KEEP_MS } from './pane-shell.ts'
import type { Shell } from './pane-shell.ts'
// @ts-ignore TS5097: the engine loads a .ts import; the validator's compiler options have no allowImportingTsExtensions (2.1.332)
import { say } from './pane-lang.ts'
import type { Lang, Word } from './pane-lang.ts'
// pane-31: the groups of an index-plus-groups build, as hooks/pane.ts groupsOf and groupTotals make them. A type
// import only: node strips it at load, so this file still loads (and tests) without hooks/pane.ts.
import type { PlanGroup, GroupTotal } from './pane.ts'
// design-2 §2: the survey report and a TODO file as hooks/pane-survey.ts parses them (group A1). A type import only.
import type { Survey, SurveyTodo, TodoEntry as TodoFile } from './pane-survey.ts'
import type { Step } from './pane-steps.ts'

// Kept as exports of this file: hooks/pane.ts imports them from here.
export { str, list, width, cut, WIDE }

// F12: the names the band and the Pane shared, defined here since the Pane takes the band's place.
// The band's own copy (hooks/pane-band.ts) is gone.
// TokenBar's fankeel ramp (xterm 60 62 67 68 75 78 81), as hex.
export const RAMP: Record<string, string> = {
  survey: '#5f5f87',
  design: '#5f5fd7',
  plan: '#5f87af',
  build: '#5f87d7',
  verify: '#5fafff',
  audit: '#5fd787',
  land: '#5fd7ff',
}
// The stations still ahead, and a task not begun.
export const TODO = '#878787'
export const GUARD = '#d7af5f'
export const FLAG = '#ff5f5f'
export const WHERE = '#8a8a8a'
export const CLASH = '#ff0000'
export const INK = '#000000'
// The dot of the Remote Control chip when connected (pane-svg.ts): the green of a finished task in the Pane.
export const CONNECTED = '#87af5f'

// A stage off the ramp (init, or one a later version adds) is drawn as secondary text.
export const stageColor = (stage: string): string => (Object.hasOwn(RAMP, stage) ? RAMP[stage] ?? WHERE : WHERE)

export const claimsOf = (entry: Entry): string[] => list(entry.claims ?? entry.scope)

// How many other sessions hold a file this one holds.
export function clashes(entry: Entry, others: { entry: Entry }[]): number {
  const mine = claimsOf(entry)
  return others.filter((other) => claimsOf(other.entry).some((file) => mine.includes(file))).length
}

// When this visit to `stage` began: the last move into it, else the stage's
// first clock mark. `clock` keeps one pair a stage, so a route-back reads
// there as one long visit.
export function since(entry: Entry, stage: string): number | null {
  const moves = Array.isArray(entry.moves) ? entry.moves : []
  for (let i = moves.length - 1; i >= 0; i--) {
    const move = moves[i]
    if (Array.isArray(move) && move[0] === stage && typeof move[1] === 'number') return move[1]
  }
  const clock = (entry.clock && typeof entry.clock === 'object' ? entry.clock : {}) as Record<string, unknown>
  const pair = clock[stage]
  return Array.isArray(pair) && typeof pair[0] === 'number' ? pair[0] : null
}

// docs/03-decisions/2026-11-06-away-queue.md: `stopped` is a list now, an older
// record one object; the newest is drawn, with how many more wait behind it.
// lib/registry.js stoppedOf is the same shape — the mod cannot require it.
export function lastStopped(v: unknown): { kind?: unknown; command?: unknown; more: number } | null {
  const list = Array.isArray(v) ? v : v && typeof v === 'object' ? [v] : []
  const last = list[list.length - 1]
  return last && typeof last === 'object' ? { ...(last as { kind?: unknown; command?: unknown }), more: list.length - 1 } : null
}

// The most characters of a stopped command awaySegs draws.
const STOPPED_COLS = 40

// away-stuck design §7: away is leavingAt (the user said 要離開, a number) or
// handoverAt (option one of the handover gate, an ISO string), leavingAt first.
export function awaySince(entry: Entry): number | undefined {
  const left = entry.leavingAt
  if (typeof left === 'number' && Number.isFinite(left)) return left
  const handed = typeof entry.handoverAt === 'string' ? Date.parse(entry.handoverAt) : NaN
  return Number.isFinite(handed) ? handed : undefined
}

// docs/03-decisions/2026-11-05-away-entrance.md: the away group as one line of
// segments — how long, which gates passed, the newest stop that waits.
export function awaySegs(entry: Entry, now: number, lang?: Lang): Seg[] {
  const since = awaySince(entry)
  if (since === undefined) return []
  const marks = entry.preanswered && typeof entry.preanswered === 'object' ? Object.keys(entry.preanswered as Record<string, unknown>) : []
  const stopped = lastStopped(entry.stopped)
  const segs: Seg[] = [{ text: say(lang, 'band.away', { n: minutes(now - since) }), backgroundColor: GUARD, color: INK, bold: true, gap: 2 }]
  if (marks.length) segs.push({ text: say(lang, 'band.passed', { s: marks.join(' ') }), color: GUARD, gap: 1 })
  if (stopped && typeof stopped.kind === 'string') {
    const c = [...String(stopped.command ?? '')].slice(0, STOPPED_COLS).join('') + (stopped.more > 0 ? ` +${stopped.more}` : '')
    segs.push({ text: say(lang, 'band.stopped', { k: stopped.kind, c }), color: FLAG, bold: true, gap: 1 })
  }
  return segs
}

export type Entry = Record<string, unknown>
export type Other = { id: string; entry: Entry }
// `color` is a hex, or absent for the terminal's own. The segments of a row
// touch: one that wants a space before it carries the space in its text.
// `press` makes the segment a Button on the Pane (hooks/pane.ts piece): 'station' opens the station at the hash `to`
// (this session's page), 'fold' folds or opens the block `fold` names, 'todo' opens the station at the hash `to`, and
// 'lang' takes the next language. `title` is the whole text where `text` was cut to fit.
// `backgroundColor` and `gap` are the band's (awaySegs): a badge's ground, and the cells of space before a segment.
// design-2 §2: 'open-todo' shows the TODO `arg` names whole, 'back-todo' returns to the list, 'open-group' lists the
// rows whose verdict is `arg` ('ask' | 'wait' | 'keep' | 'other').
export type Seg = { text: string; color?: string; backgroundColor?: string; bold?: boolean; gap?: number; press?: 'station' | 'start' | 'fold' | 'todo' | 'lang' | 'open-todo' | 'back-todo' | 'open-group'; fold?: Fold; to?: string; arg?: string; title?: string }
// design §1: six tabs, each answering one question. Away went into tasks; the TODO into the overview. design-2 §2: the
// notes tab is the TODO tab, and the notes went to the bottom of tasks.
export const TABS = ['overview', 'agents', 'shell', 'tasks', 'todo', 'spend'] as const
export type Tab = (typeof TABS)[number]
// F12: the overview's blocks, top to bottom (mockup-F12.html). The mod cannot read lib/, so
// lib/overview-fields.json holds the same list and tests/overview-parity.test.js keeps the two equal.
export const OVERVIEW = ['gate', 'clash', 'away', 'task', 'limits', 'summary', 'spend', 'foot'] as const

// The blocks a head row folds; docs/90-agent/plans/2026-10-17-pane-fold-todo-design.md sections 1 and 2.
// agRun, agDone, agWf: the Agents tab's three folds (running, done, workflow steps), .fankeel/build/2026-11-18-pane-foot-todo/mockup.html.
// picks: F4's list of this task's picked TODO, before a plan (picksBlock).
export type Fold = 'task' | 'route' | 'tasks' | 'todo' | 'agents' | 'shells' | 'agRun' | 'agDone' | 'agWf' | 'picks' | 'survey'
// One open entry of the project's TODO bucket (hooks/pane.ts todosOf): its file name without `.md`, its title, its state.
export type TodoEntry = { id: string; title: string; state: string }
// F4 (mockup-F4.html): one TODO this task picked — an id of its registry entry's `todo` — with its title, whether
// `todo.js done` closed it (`state: done`), and whether its file is gone from the bucket (renamed or deleted).
export type TodoPick = { id: string; title: string; done: boolean; missing: boolean }

// The entry's `todo` ids as picks, in the registry's order, from every entry of the bucket (hooks/pane.ts todosOf's
// `every`): [] where it picked none, null where the bucket has not been read.
export function picksFrom(todo: unknown, every: TodoEntry[] | null): TodoPick[] | null {
  const ids = list(todo)
  if (!ids.length) return []
  if (!every) return null
  const byId = new Map(every.map((t) => [t.id, t]))
  return ids.map((id) => {
    const t = byId.get(id)
    return t ? { id, title: t.title || id, done: t.state === 'done', missing: false } : { id, title: id, done: false, missing: true }
  })
}

// F4's words. hooks/pane-lang.ts is not this change's file, so they sit here in Chinese and English; `both`, like an
// unset ui.lang, draws the Chinese. say() throws on a key its table lacks, so hooks/pane-svg.ts headOf asks here for `picks`.
const PICK_ZH = {
  head: '本輪 TODO',
  n: '{n} 條',
  k: '（完成 {k}{bad}）',
  bad: '，{m} 條讀不到',
  gone: '讀不到',
  why: '檔案不在 todo/，可能已改名或刪除',
  lost: '讀不到：{ids}',
  sep: '、',
  find1: '在監控站找這條',
  find2: '在監控站找這兩條',
  findN: '在監控站找這 {n} 條',
  // pane-36: the TODO tab's one row once the picks have gone to the tasks tab.
  moved: '本輪 {n} 條在 Tasks 分頁，帶完成記號',
}
export type PickWord = keyof typeof PICK_ZH
const PICK_EN: Record<PickWord, string> = {
  head: "this round's TODO",
  n: '{n}',
  k: ' ({k} done{bad})',
  bad: ', {m} unreadable',
  gone: 'unreadable',
  why: 'the file is not in todo/: renamed or deleted',
  lost: 'unreadable: {ids}',
  sep: ', ',
  find1: 'find it in the station',
  find2: 'find both in the station',
  findN: 'find these {n} in the station',
  moved: "this round's {n} are on the Tasks tab, with done marks",
}
export function pickSay(lang: Lang | null | undefined, key: PickWord, vars: Record<string, string | number> = {}): string {
  return (lang === 'en' ? PICK_EN : PICK_ZH)[key].replace(/\{(\w+)\}/g, (m: string, k: string) => (Object.hasOwn(vars, k) ? String(vars[k]) : m))
}

// station-v3 §7 (.fankeel/build/2026-11-27-station-redesign/mockup-F6.html): the overview's first row and the rows
// under it. hooks/pane-lang.ts is not this change's file, so the words sit here as F4's did; `both` draws the Chinese.
const ASK_ZH = {
  count: 'gate 在等',
  left: '還 {n} 秒',
  terminal: '等你回答',
  waited: '已等 {n} 分',
  clear: '不需要你',
  clearWhy: '沒有關卡在等，也沒有撞檔、卡住或離開中',
  meta: '{s} 站 · {n} 個選項 · 建議：{r}',
  metaNone: '{s} 站 · {n} 個選項',
  atStation: '在監控站回答；倒數完改在 terminal 問',
  atTerminal: '在 terminal 回答；這台沒開監控站倒數',
  now: '現在在做',
  nowRun: '{r} 在跑 · {d} 完成',
  nowIdle: '等你，沒有代理在跑',
  nowNone: '沒有代理或背景指令在跑',
  shellMin: 'Shell · {n} 分',
  spendSplit: '主對話 {m} · 代理 {a}',
  todo: 'TODO',
}
export type AskWord = keyof typeof ASK_ZH
const ASK_EN: Record<AskWord, string> = {
  count: 'gate waiting',
  left: '{n}s left',
  terminal: 'waiting for your answer',
  waited: '{n} min so far',
  clear: 'Nothing needs you',
  clearWhy: 'no gate waiting, no shared files, nothing stuck, not away',
  meta: '{s} · {n} options · recommended: {r}',
  metaNone: '{s} · {n} options',
  atStation: 'answer in the station; after the countdown the terminal asks',
  atTerminal: 'answer in the terminal; no station countdown here',
  now: 'Now',
  nowRun: '{r} running · {d} done',
  nowIdle: 'waiting for you, no agent running',
  nowNone: 'no agent or background command running',
  shellMin: 'Shell · {n} min',
  spendSplit: 'main {m} · agents {a}',
  todo: 'TODO',
}
export const ASK_KEYS = Object.keys(ASK_ZH) as AskWord[]
export function askSay(lang: Lang | null | undefined, key: AskWord, vars: Record<string, string | number> = {}): string {
  return (lang === 'en' ? ASK_EN : ASK_ZH)[key].replace(/\{(\w+)\}/g, (m: string, k: string) => (Object.hasOwn(vars, k) ? String(vars[k]) : m))
}

// station-v3 §7: which first row the overview draws. A pending file whose until is still ahead is the countdown; else
// a gateAt on the entry (lib/registry.js gateOpen stamps it, gateClose deletes it) is the terminal wait; else nothing
// needs the user. The question is the pending file's first; with gate.station off there is no file, so none.
export type AskState =
  | { kind: 'count'; secs: number; whole: number | null; question: string | null; meta: string | null }
  | { kind: 'terminal'; mins: number; question: string | null; meta: string | null }
  | { kind: 'clear' }
export function askState(input: { now: number; gateAt?: number | null; pending?: Pending | null; entry: Entry | null; lang?: Lang }): AskState {
  const { now, pending, lang } = input
  const q = pending && Array.isArray(pending.questions) ? pending.questions[0] : undefined
  const question = q && typeof q.question === 'string' && q.question ? q.question : null
  const own = input.entry && typeof input.entry.stage === 'string' ? input.entry.stage : ''
  const stage = own || (q && typeof q.header === 'string' ? q.header : '')
  const opts = q && Array.isArray(q.options) ? q.options : []
  const REC = /\s*\(Recommended\)\s*$/
  const rec = opts.find((o) => o && typeof o.label === 'string' && REC.test(o.label))
  const meta = q ? askSay(lang, rec ? 'meta' : 'metaNone', { s: stage, n: opts.length, r: rec ? rec.label.replace(REC, '') : '' }) : null
  if (pending && pending.until > now) {
    const whole = pending.at !== null && pending.until > pending.at ? Math.round((pending.until - pending.at) / 1000) : null
    return { kind: 'count', secs: secondsLeft(pending.until, now), whole, question, meta }
  }
  const at = input.gateAt
  if (typeof at === 'number' && Number.isFinite(at)) return { kind: 'terminal', mins: Math.max(0, Math.floor((now - at) / 60000)), question: null, meta: null }
  return { kind: 'clear' }
}

// The overview's gate block from an AskState: the head (its words and the seconds left or the minutes waited), the
// question on two rows at most, cut on the second with the whole in `title`, the meta, and where to answer. Clear
// has no rows: the next task's hooks/pane-svg.ts draw will draw 不需要你 in the ask row itself.
export function askRows(st: AskState, inner: number, lang?: Lang): Row[] {
  if (st.kind === 'clear') return []
  const head = st.kind === 'count' ? `${askSay(lang, 'count')} · ${askSay(lang, 'left', { n: st.secs })}` : `${askSay(lang, 'terminal')} · ${askSay(lang, 'waited', { n: st.mins })}`
  const rows: Row[] = [row('gate', { ...title('gate', cut(head, inner)), title: head })]
  if (st.question) {
    const lines = wrap(st.question, inner)
    const rest = lines.slice(1).join(WIDE.test(lines[1] ?? '') ? '' : ' ')
    const two = lines.length > 2 ? [lines[0] ?? '', cut(rest, inner)] : lines
    for (const t of two) rows.push(row('gate', { text: t, bold: true, title: st.question }))
  }
  if (st.meta) rows.push(row('gate', { ...dim(cut(st.meta, inner)), title: st.meta }))
  const where = askSay(lang, st.kind === 'count' ? 'atStation' : 'atTerminal')
  rows.push(row('gate', { ...dim(cut(where, inner)), title: where }))
  return rows
}
// design §3: an agents-block row's agent — the tree's id (hooks/pane.ts collapses by it), its level (0 a root),
// how many agents hang under it, its own dollars and its subtree's (0 where unpriced), whether it is collapsed,
// and whether it is stalled. The 還有 N 個 row has none.
// group: a Workflow's row, whose own dollars are always $0 (its script runs no model): it reads its steps' total.
export type AgentRow = { id: string; depth: number; kids: number; spend: number; sum: number; folded: boolean; stalled: boolean; group?: boolean }
// One drawn row. No segments is the blank row above a block. `who` is the
// neighbour a clash row names: hooks/pane.ts counts them against the band's flag.
// `jump` (the overview alone, design §2): the tab a press on the row opens, or 'gate' for the station's gate page.
export type Row = { block: string; segs: Seg[]; who?: string; agent?: AgentRow; jump?: Tab | 'gate' }
// A task of the plan: its number, its heading, whether it is the user's to do, and its
// first `**Dispatch:**` line up to its ` — ` (`implementer, sonnet`), '' where it has none.
export type PlanTask = { n: number; name: string; user: boolean; dispatch?: string }
// A plan's build ledger: its basename, the task numbers recorded complete, the tasks it has, and — where the
// ledger has any — each task's start and end (ledgerTimes).
export type PlanInfo = { name: string; done: number[]; tasks: PlanTask[]; times?: Record<number, TaskTime> }
// A task's `Time: Task <n> start|end <ISO>` lines (scripts/ledger.js timeLine) as ms; null where none was written.
export type TaskTime = { start: number | null; end: number | null }
export type StatusInput = {
  id: string
  entry: Entry | null
  others: Other[]
  plan: PlanInfo | null
  // The session's own step list (hooks/pane.ts stepsFor), drawn on the tasks tab while there is no plan: null when it
  // listed none, 'unread' when its messages could not be read; absent draws none.
  steps?: Step[] | null | 'unread'
  // pane-31: the groups of the index this task builds from (hooks/pane.ts groupsOf) and their total (groupTotals);
  // two or more draw the tasks block as a bar, a row a group and a total row in place of the plan's tasks.
  groups?: PlanGroup[] | null
  total?: GroupTotal | null
  cols: number
  room: number
  now: number
  probe?: string | null
  // When the question the pending file holds went out; the band reads the same, so both stop together.
  gateAt?: number | null
  // station-v3 §7: the pending file hooks/gate.js writes, as hooks/pane-gate.ts parsePending read it, null with none.
  // Given, the overview's gate block is askRows and its summary says when nothing runs; absent keeps F12's rows, so a
  // caller that does not read the file draws what it drew before.
  pending?: Pending | null
  // This task's subagents as a tree (hooks/pane-agents.ts agentTree); absent or empty draws no block.
  agents?: AgentNode[]
  // This session's background shells (hooks/pane.ts shellsOf); absent, or none running or lately ended, draws no block.
  shells?: Shell[]
  // The station's url, from <configDir>/fankeel/serve.json (hooks/pane.ts stationOf); absent or null when none is up.
  station?: string | null
  // The blocks folded to their head row (hooks/pane.ts state); absent is every block open.
  folded?: Partial<Record<Fold, boolean>>
  // design §3: the agents collapsed to their own row (hooks/pane.ts state, in memory); absent is every agent open.
  collapsed?: string[]
  // The project's open TODO entries, Ready first (hooks/pane.ts todosOf), and the station's key for the project.
  todos?: TodoEntry[]
  pkey?: string
  // F4: this task's picked TODO (hooks/pane.ts picksFrom); null while the bucket has not been read. Absent draws no
  // picks whatever the entry's `todo` holds, so a caller that does not read the bucket draws what it drew before.
  picks?: TodoPick[] | null
  // The words' language, the machine profile's pane.lang, else ui.lang (hooks/pane-lang.ts langAt); absent is Chinese.
  lang?: Lang
  // The loaded plugin's package.json version (hooks/pane.ts); null draws `v?`; absent draws nothing.
  version?: string | null
  // spend-7: the main session itself — its model alias and effort as the band has them (hooks/pane.ts), and what its
  // own transcript spent (hooks/pane-agents.ts agentSpend, sidechain left out); absent, or neither a model nor a spend, draws no row.
  main?: { model: string | null; effort: string | null; spend: Spend | null }
  // The desktop Pane's tab (hooks/pane.ts): absent draws every block as the terminal does; `overview` swaps the lists for one count row.
  tab?: Tab
  // Open station was pressed and the browser has not opened yet (hooks/pane.ts, at most 5 s): the station's button
  // reads foot.opening, on the terminal's Button and the Desktop foot alike. Absent or false is foot.station.
  opening?: boolean
  // hooks/pane.ts pressStart: with no station up, the start button's states. `starting` is a start still running; `startFail` the
  // reason the last one failed (a non-empty string), which the button carries. Absent draws the idle start button.
  starting?: boolean
  startFail?: string | null
  // F12: the context window, the five-hour and the seven-day window, each an integer percent used, 0 to 100
  // (ctx: the context window; five, seven: percentUsed), null where
  // the engine gave no reading (hooks/pane.ts does not pass it yet; group P2 will fill it); absent draws no limits block.
  limits?: { ctx: number | null; five: number | null; seven: number | null }
  // F12: whether Remote Control is connected (Claude Code's session file, bridgeSessionId; hooks/pane.ts remoteOf).
  // statusRows does not read it; only paneParts (pane-svg.ts) does, and there undefined and null both become 'unknown', drawing 遠端 不明 (design §4).
  remote?: boolean | null
  // pane-29: Claude Desktop draws this Pane (hooks/pane.ts, e.surface). Its chat already shows the model and effort, so
  // the task block has no main row there; the terminal keeps it. The overview's spend row still reads `main`. Absent or false draws it.
  desktop?: boolean
  // design-2 §2: the newest survey report of this task (hooks/pane.ts surveyOf), null while survey still runs or no
  // report is there; absent draws no TODO tab block. todoOpen: the TODO the tab shows whole, its file null where it is
  // gone and undefined while not read; todoGroup: the verdict key ('ask' | 'wait' | 'keep' | 'other') of the group
  // whose rows are listed; todoCur: the row last opened, drawn bold.
  survey?: Survey | null
  todoOpen?: { id: string; entry: TodoFile | null | undefined } | null
  todoGroup?: string | null
  todoCur?: string | null
}

// Each block's rail, a fixed colour whatever the stage, on its first drawn row;
// an alarm (ALARMS) carries it on every row. The task block has
// no colour: its rail is the terminal's own.
export const RAILS: Record<string, string> = {
  clash: GUARD,
  gate: GUARD,
  limits: WHERE,
  spend: WHERE,
  away: GUARD,
  view: WHERE,
  ask: WHERE,
  tasks: WHERE,
  agents: WHERE,
  shells: WHERE,
  notes: WHERE,
  todo: WHERE,
  survey: WHERE,
  foot: DIM,
}

const rail = (block: string): Seg => (Object.hasOwn(RAILS, block) ? { text: '▌', color: RAILS[block] } : { text: '▌' })
// A drawn row: the rail, then the segments that have text. statusRows swaps the rail for a space on a section's later rows.
const row = (block: string, ...segs: Seg[]): Row => ({ block, segs: [rail(block), ...segs.filter((seg) => seg.text)] })
// A block's name, bold in its rail colour.
const title = (block: string, text: string): Seg => ({ text, color: RAILS[block], bold: true })
const record = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {})
// Labels and secondary text.
const dim = (text: string): Seg => ({ text, color: WHERE })
// A fold head: ▾ while the block under it is open, ▸ while it is folded, drawn as a Button.
const head = (fold: Fold, folded: boolean, text: string): Seg => ({ text: `${folded ? '▸' : '▾'} ${text}`, color: WHERE, bold: true, press: 'fold', fold })

// The tail of `s` that fits: a path is told apart by its end.
function tail(s: string, cols: number): string {
  if (width(s) <= cols) return s
  let out = ''
  for (const ch of [...s].reverse()) {
    if (width(ch + out) > cols - 1) break
    out = ch + out
  }
  return '…' + out
}

// `s` whole, in rows of at most `cols` cells: a row that fills inside a word of
// narrow characters breaks at its last space, any other where it is full.
function wrap(s: string, cols: number): string[] {
  const rows: string[] = []
  let row = ''
  for (const ch of s) {
    if (width(row + ch) <= cols) {
      row += ch
      continue
    }
    const at = row.lastIndexOf(' ')
    const word = row.slice(at + 1)
    if (ch !== ' ' && at > 0 && !WIDE.test(word + ch)) {
      rows.push(row.slice(0, at).trimEnd())
      row = word + ch
    } else {
      rows.push(row.trimEnd())
      row = ch === ' ' ? '' : ch
    }
  }
  if (row) rows.push(row)
  return rows
}

// Whole minutes, or `?` where the registry has no reading.
const mins = (ms: unknown): string => (typeof ms === 'number' && Number.isFinite(ms) ? String(minutes(ms)) : '?')

const LEDGER = '# fankeel build ledger — plan: '
// lib/ledger.js HEADER_PREFIX, owns and completed: the tasks the ledger records
// complete, ascending, or null when its first line names another plan.
export function ledgerDoneIds(text: string, claim: string): number[] | null {
  const lines = text.split(/\r?\n/)
  if (lines[0] !== LEDGER + claim) return null
  const done = new Set<number>()
  for (const line of lines) {
    const m = /^Task (\d+): complete\b/.exec(line.trim())
    if (m) done.add(Number(m[1]))
  }
  return [...done].sort((a, b) => a - b)
}

// scripts/ledger.js timeLine — each task's first start and newest end, or null when the ledger's first line names
// another plan. A time that does not parse is skipped.
export function ledgerTimes(text: string, claim: string): Record<number, TaskTime> | null {
  const lines = text.split(/\r?\n/)
  if (lines[0] !== LEDGER + claim) return null
  const out: Record<number, TaskTime> = {}
  for (const line of lines) {
    const m = /^Time: Task (\d+) (start|end) (\S+)$/.exec(line.trim())
    if (!m) continue
    const at = Date.parse(m[3] as string)
    if (!Number.isFinite(at)) continue
    const n = Number(m[1])
    const t = out[n] ?? (out[n] = { start: null, end: null })
    if (m[2] === 'start') {
      if (t.start === null) t.start = at
    } else t.end = at
  }
  return out
}

// The ms task `n` took by its ledger times — start to end once complete, start to now while open; null with no
// start, or complete with no end.
export function taskMs(plan: PlanInfo, n: number, now: number): number | null {
  const t = plan.times?.[n]
  if (!t || t.start === null) return null
  const end = plan.done.includes(n) ? t.end : now
  return end === null ? null : Math.max(0, end - t.start)
}

// lib/plantasks.js parsePlan: the `## Task N:` headings of a plan, a fenced one
// not counted, each with whether its first `**Dispatch:**` line names the user.
// Any other `## ` heading ends the tasks.
export function planTasks(text: string): PlanTask[] {
  const tasks: PlanTask[] = []
  let task: PlanTask | null = null
  let said = false
  let fence = 0
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    const t = fence ? null : /^##\s+Task\s+(\d+):\s*(.*)$/.exec(line)
    if (t) {
      task = { n: Number(t[1]), name: (t[2] ?? '').trim(), user: false, dispatch: '' }
      said = false
      tasks.push(task)
      continue
    }
    if (!fence && /^##\s/.test(line)) task = null
    const f = /^`{3,}/.exec(line)
    if (f) {
      if (fence === 0) fence = f[0].length
      else if (f[0].length >= fence) fence = 0
      continue
    }
    if (fence || !task || said) continue
    const d = /^\*\*Dispatch:\*\*\s*(.*)$/.exec(line)
    if (!d) continue
    said = true
    const line1 = d[1] ?? ''
    task.dispatch = (line1.split(' — ')[0] ?? '').trim()
    const word = /^([a-z][a-z-]*)/i.exec(line1)
    task.user = !!word && (word[1] ?? '').toLowerCase() === 'user'
  }
  return tasks
}

// `inner` is the cells a row has after its rail.
function taskBlock(entry: Entry, inner: number, open: Partial<Record<Fold, boolean>>, lang?: Lang, under: Row[] = []): Row[] {
  const folded = !!open.route
  const rows = [row('task', head('task', !!open.task, say(lang, 'fold.task')))]
  if (!open.task) {
    wrap(str(entry.task) || '—', inner).forEach((text) => rows.push(row('task', { text, bold: true })))
    // F4: the overview's picks row (picksLine) sits right under the task's name.
    rows.push(...under)
    const next = str(entry.next)
    // The label's cells (`next:` / 下一步：), which opens the first row.
    const label = say(lang, 'status.next')
    wrap(next ? `${label} ${next}` : '', inner).forEach((text, i) => {
      rows.push(i ? row('task', { text }) : row('task', dim(text.slice(0, label.length)), { text: text.slice(label.length) }))
    })
  }
  // The stations behind the stage are green, the stage is the terminal's own and bold, those ahead are grey.
  const route = list(entry.route)
  const at = route.indexOf(str(entry.stage))
  // The route opens with its head row, `route.count` (路線 第 2/6 站 / route stage 2/6); folded, the head alone, with the stage after it.
  if (at >= 0) rows.push(row('task', head('route', folded, `${say(lang, 'route.count', { k: at + 1, n: route.length })}${folded ? ` ${route[at]}` : ''}`)))
  if (at >= 0 && !folded) {
    let cur: Seg[] = []
    let used = 0
    route.forEach((name, i) => {
      const station: Seg = i < at ? { text: name, color: DONE } : i === at ? { text: name, bold: true } : { text: name, color: TODO }
      // 3: the cells of ` › `.
      if (cur.length && used + 3 + width(name) > inner) {
        rows.push(row('task', ...cur))
        cur = []
        used = 0
      }
      if (cur.length) {
        cur.push({ text: ' › ', color: TODO })
        used += 3
      }
      cur.push(station)
      used += width(name)
    })
    rows.push(row('task', ...cur))
  }
  return rows
}

// spend-7: the main session's row, last in the task block — `main · opus 5.5 · medium · ctx 214k · $2.50` — ending
// in the label an agent row ends with (spendLabel), so the main session and its agents read alike. Remote Control is
// not on it (design §4): a Client's overview draws it as the ask row's chip (hooks/pane-svg.ts askSvg). pane-29: the
// terminal alone draws it; on Claude Desktop (StatusInput.desktop) statusRows leaves it out.
function mainRow(main: StatusInput['main'], inner: number, lang?: Lang): Row[] {
  if (!main || (!main.model && !main.spend)) return []
  const room = Math.max(4, inner)
  const m = say(lang, 'status.main')
  const model = main.model || '?'
  const tail = main.spend ? spendLabel(main.spend) : ''
  const full = `${m} · ${model}${main.effort ? ` · ${main.effort}` : ''}${tail}`
  if (width(full) <= room) return [row('task', dim(full))]
  // Short of room the effort goes, then the model name is cut; `ctx` and `$` in the tail stay. Only a tail wider than the row is itself cut.
  const bare = `${m} · ${model}${tail}`
  const text = width(bare) <= room ? bare : width(`${m} · …${tail}`) <= room ? `${m} · ${cut(model, room - width(`${m} · ${tail}`))}${tail}` : cut(bare, room)
  return [row('task', { ...dim(text), title: full })]
}

// `12m`, `3h`, or '' where `updated` does not parse.
export function ago(updated: unknown, now: number): string {
  const at = typeof updated === 'string' ? Date.parse(updated) : NaN
  if (!Number.isFinite(at)) return ''
  const m = Math.max(0, Math.floor((now - at) / 60000))
  return m >= 60 ? `${Math.floor(m / 60)}h` : `${m}m`
}

// Each file this session holds that a neighbour holds too, then one row a
// neighbour holding it: its task, its stage, and how long since it moved.
function clashBlock(entry: Entry, others: Other[], inner: number, now: number, lang?: Lang): Row[] {
  const rows: Row[] = []
  for (const file of claimsOf(entry)) {
    const holders = others.filter((other) => claimsOf(other.entry).includes(file))
    if (!holders.length) continue
    // 2: the cells of `⚑ `, and of the indent under it.
    const shown = tail(file, Math.max(4, inner - 2))
    rows.push(row('clash', { text: `⚑ ${shown}`, color: GUARD, bold: true, ...(shown === file ? {} : { title: file }) }))
    for (const other of holders) {
      const age = ago(other.entry.updated, now)
      const meta = ` @ ${str(other.entry.stage) || '?'}${age ? ` · ${age}` : ''}`
      const task = str(other.entry.task) || other.id.slice(0, 8)
      const name = cut(task, Math.max(4, inner - 2 - width(meta)))
      rows.push({ ...row('clash', { text: `  ${name}`, ...(name === task ? {} : { title: task }) }, dim(meta)), who: other.id })
    }
  }
  // The head, in the same style as the other blocks' but in GUARD — a shared file is a warning, not an error — keeps its ⚑.
  if (rows.length) rows.unshift(row('clash', { text: `⚑ ${say(lang, 'fold.files')}`, color: GUARD, bold: true }))
  return rows
}

// A task complete, and an agent out on one.
export const DONE = '#87af5f'
export const OUT = '#af87d7'
// The minutes an agent is out before its row turns amber.
const LONG = 20
// A plan of more tasks than this folds into a window.
const WHOLE = 6

// The subagent a task's row reads its model, minutes and tokens from: the newest
// in the whole tree whose title names `task <n>` — lib/detail.js TASK_REF ties a
// dispatch to a task the same way, and by nothing else.
const TASK_REF = /\btask\s+(\d+)\b/i
export function agentOf(nodes: AgentNode[], n: number): AgentNode | null {
  const all = (list: AgentNode[]): AgentNode[] => list.flatMap((a) => [a, ...all(a.kids)])
  let best: AgentNode | null = null
  for (const a of all(nodes)) {
    const m = TASK_REF.exec(a.title || '')
    if (!m || Number(m[1]) !== n) continue
    // A reviewer's title can name the task too; the row is the implementer's.
    const rank = /implementer$/.test(a.type || '') ? 1 : 0
    const held = best ? (/implementer$/.test(best.type || '') ? 1 : 0) : -1
    if (rank > held || (rank === held && a.at > best!.at)) best = a
  }
  return best
}

// The model a plan's Dispatch line names: `implementer, sonnet, high` is sonnet;
// `in-session` is itself; any other line is ''.
export function dispatchModel(dispatch: string): string {
  const m = /^implementer,\s*([a-z][a-z0-9.-]*)/i.exec(dispatch)
  if (m && m[1] !== undefined) return m[1]
  return /^in-session\b/i.test(dispatch) ? 'in-session' : ''
}

// The plan's tasks against its ledger. Six or fewer are listed; more fold to
// the count done, the first open task and the two after it, and how many are
// left — six rows at most. Each row names who it went to: the subagent whose
// title names the task (agentOf) with its model, minutes and tokens, running
// while that agent runs; before one has gone out, the plan's Dispatch model.
// `inflight` is one mark, or a list of them once two agents are out
// (lib/registry.js inflights); with no agent tied to an open task by name, the
// mark is drawn on the first open task that is not the user's. With no ledger, a
// mark on this stage is one row of its own.
// F4: before a plan, the tasks block is this task's picks — the fold head `▾ 本輪 TODO k/n`, then every pick, none
// folded away: ● closed, ○ open, its title wrapped whole and its id at the end, never split; a pick whose file is gone
// is `? 讀不到 (id)` and a row saying why, and the block ends in a press to the station's TODO panel. Not read yet
// (null): the head with … and a grey bar where each title will be.
function picksBlock(picks: TodoPick[] | null, ids: string[], pkey: string, inner: number, folded: boolean, lang?: Lang): Row[] {
  const pad: Seg = { text: ' ' }
  // 3: the cells of the pad, the mark and the pad before a title; a later row of it opens with as many.
  const indent: Seg = { text: '   ' }
  if (picks === null) {
    const top = row('tasks', head('picks', folded, `${pickSay(lang, 'head')} …`))
    if (folded) return [top]
    return [top, ...ids.map((id) => row('tasks', pad, { text: '○', color: TODO }, pad, { text: '▒'.repeat(Math.max(2, Math.min(16, inner - 6 - width(id)))), color: DIM }, dim(` (${id})`)))]
  }
  const k = picks.filter((p) => p.done).length
  const top = row('tasks', head('picks', folded, `${pickSay(lang, 'head')} ${k}/${picks.length}`))
  if (folded) return [top]
  const rows = [top]
  for (const p of picks) {
    const idt = ` (${p.id})`
    if (p.missing) {
      rows.push(row('tasks', pad, { text: '?', color: GUARD }, pad, { text: pickSay(lang, 'gone'), color: GUARD }, dim(idt)))
      rows.push(row('tasks', indent, dim(cut(pickSay(lang, 'why'), inner - 3))))
      continue
    }
    const mark: Seg = p.done ? { text: '●', color: DONE } : { text: '○', color: TODO }
    const ink = p.done ? WHERE : undefined
    wrap(p.title, inner - 3).forEach((t, i) => {
      const lead: Seg[] = i ? [indent] : [pad, mark, pad]
      rows.push(row('tasks', ...lead, { text: t, color: ink }))
    })
    const last = rows[rows.length - 1]
    if (last && width(last.segs.slice(1).map((s) => s.text).join('')) + width(idt) <= inner) last.segs.push(dim(idt))
    else rows.push(row('tasks', indent, dim(`(${p.id})`)))
  }
  const lost = picks.filter((p) => p.missing).length
  const find = lost === 1 ? pickSay(lang, 'find1') : lost === 2 ? pickSay(lang, 'find2') : pickSay(lang, 'findN', { n: lost })
  if (lost && pkey) rows.push(row('tasks', pad, { text: find, press: 'todo', to: `#/p/${encodeURIComponent(pkey)}/todo` }))
  return rows
}

// F4: the overview's row in the task block, under the task's name — `本輪 TODO 15 條（完成 1）`, `，2 條讀不到` inside the
// brackets and a row naming them where files are gone, grey bars while not read. No ids, no row.
function picksLine(picks: TodoPick[] | null, ids: string[], inner: number, lang?: Lang): Row[] {
  if (!ids.length) return []
  const lead = dim(`${pickSay(lang, 'head')} `)
  if (picks === null) return [row('task', lead, { text: pickSay(lang, 'n', { n: '▒▒' }), color: DIM }, { text: pickSay(lang, 'k', { k: '▒', bad: '' }), color: DIM })]
  const k = picks.filter((p) => p.done).length
  const lost = picks.filter((p) => p.missing).map((p) => p.id)
  const bad = lost.length ? pickSay(lang, 'bad', { m: lost.length }) : ''
  const rows = [row('task', lead, { text: pickSay(lang, 'n', { n: picks.length }) }, dim(pickSay(lang, 'k', { k, bad })))]
  if (lost.length) rows.push(row('task', { text: cut(pickSay(lang, 'lost', { ids: lost.join(pickSay(lang, 'sep')) }), inner), color: GUARD }))
  return rows
}

// design-2 §2: the TODO tab. null is survey still reading: its one row, nothing of the last round. Else the picks first,
// the biggest block: `○ id title` and the reason under it, both a press that opens it; eight at most, then 還有 N 條.
// Then a row per verdict group that has rows (要你決定 · 等 · 保留 · 其他), a press that lists them under it; the conclusion wrapped whole; 分類 class → next;
// and the reads folded under 讀了 N 個檔, opened by its press, with the 讀不到 · 不確定 · 略過 counts under it.
const SHOW = 8
// The rows outside the picks are grouped by verdict, not by the report's `## ` heading (mockup T_GROUP, design-2.md:37),
// in this order. `now` rows are the picks; `other`, a verdict A1 could not name, goes last. The press's arg is the key.
const GROUP_ORDER = ['ask', 'wait', 'keep', 'other'] as const
const GROUP_WORD: Record<(typeof GROUP_ORDER)[number], Word> = { ask: 'survey.g.ask', wait: 'survey.g.wait', keep: 'survey.g.keep', other: 'survey.g.other' }
const GROUP_NOTE: Record<(typeof GROUP_ORDER)[number], Word> = { ask: 'survey.gw.ask', wait: 'survey.gw.wait', keep: 'survey.gw.keep', other: 'survey.gw.other' }
// One TODO of the survey list: `○ id title` and the reason under it, both the press that opens it when it has an
// id. scripts/mockup-match.js reads the press off these rows (mockup-2), so the tab and the check build a row one way.
export function todoRows(t: SurveyTodo, mark: string, inner: number, cur: string | null): Row[] {
  const pad: Seg = { text: ' ' }
  const indent: Seg = { text: '   ' }
  const open: Partial<Seg> = t.id ? { press: 'open-todo', arg: t.id } : {}
  // 7: the pad, the mark and the pad before a title, and the four cells fit() gives a press.
  const out: Row[] = [row('survey', pad, { text: mark, color: TODO }, pad, { text: cut(`${t.id ? `${t.id} ` : ''}${t.title}`, inner - 7), bold: !!t.id && t.id === cur, ...open })]
  if (t.why) out.push(row('survey', indent, { ...dim(cut(t.why, inner - 7)), ...open }))
  return out
}

// pane-36 (the user's ruling at the 2026-11-26 survey gate): the picks are the TODO tab's while survey holds its gate,
// the stage still survey; after it they are this task's `todo` ids, the tasks tab's until the plan has tasks. Only
// where the caller read the bucket (picks not undefined; null is not read yet, drawn as grey bars) and the entry names
// ids: with none, the TODO tab keeps the list rather than lose it.
export function handed(entry: Entry | null | undefined, picks: TodoPick[] | null | undefined): boolean {
  return !!entry && entry.stage !== 'survey' && picks !== undefined && list(entry.todo).length > 0
}

// Every pick of a survey as todoRows draws it: all of them, not the eight the tab shows, one array of rows a pick.
export function pickRows(survey: Survey, inner: number): Row[][] {
  return survey.picks.map((t) => todoRows(t, '○', inner, null))
}

// pane-36: `moved` is how many picks the tasks tab holds now (handed), 0 while they are this tab's. Then the picks are
// not listed here: the head counts the other rows, and one row says where the picks went.
function surveyBlock(survey: Survey | null, inner: number, readsOpen: boolean, group: string | null, cur: string | null, moved: number, lang?: Lang): Row[] {
  if (survey === null) return [row('survey', title('survey', say(lang, 'survey.loading')))]
  const pad: Seg = { text: ' ' }
  const indent: Seg = { text: '   ' }
  const rest = survey.groups.flatMap((g) => g.rows).filter((t) => t.verdict !== 'now')
  const rows: Row[] = moved
    ? [row('survey', title('survey', say(lang, 'survey.restHead', { n: rest.length })))]
    : [row('survey', title('survey', say(lang, 'survey.head')), dim(` ${say(lang, 'survey.n', { n: survey.picks.length })}`))]
  const item = (t: SurveyTodo, mark: string): void => {
    rows.push(...todoRows(t, mark, inner, cur))
  }
  if (moved) for (const t of wrap(pickSay(lang, 'moved', { n: moved }), inner - 1)) rows.push(row('survey', pad, dim(t)))
  else {
    if (!survey.picks.length) for (const t of wrap(say(lang, 'survey.none'), inner - 1)) rows.push(row('survey', pad, dim(t)))
    for (const t of survey.picks.slice(0, SHOW)) item(t, '○')
    if (survey.picks.length > SHOW) rows.push(row('survey', indent, dim(say(lang, 'survey.rest', { n: survey.picks.length - SHOW }))))
  }
  if (!moved && rest.length) rows.push(row('survey', pad, { text: cut(say(lang, 'survey.restHead', { n: rest.length }), inner - 1), color: WHERE, bold: true }))
  for (const key of GROUP_ORDER) {
    const list = rest.filter((t) => t.verdict === key)
    if (!list.length) continue
    const on = key === group
    rows.push(row('survey', pad, { text: cut(`${on ? '▾' : '▸'} ${say(lang, GROUP_WORD[key])} ${list.length}`, inner - 5), color: WHERE, press: 'open-group', arg: key }))
    rows.push(row('survey', indent, dim(cut(say(lang, GROUP_NOTE[key]), inner - 3))))
    if (!on) continue
    for (const t of list.slice(0, SHOW)) item(t, '·')
    if (list.length > SHOW) rows.push(row('survey', indent, dim(say(lang, 'survey.rest', { n: list.length - SHOW }))))
  }
  for (const t of wrap(survey.conclusion, inner - 1)) rows.push(row('survey', pad, { text: t }))
  if (survey.cls || survey.next) rows.push(row('survey', pad, dim(say(lang, 'survey.cls')), { text: `${survey.cls || '?'} → ${survey.next || '?'}`, bold: true }))
  if (survey.reads.length) {
    const c = survey.counts
    const miss = c.notFound + c.unknown + c.skipped ? say(lang, 'survey.miss', { a: c.notFound, b: c.unknown, c: c.skipped }) : say(lang, 'survey.allRead')
    // The counts are a row of their own, folded or not: beside the head they would not fit 41 columns.
    rows.push(row('survey', head('survey', !readsOpen, say(lang, 'survey.reads', { n: survey.reads.length }))))
    rows.push(row('survey', indent, dim(cut(miss, inner - 3))))
    if (readsOpen) for (const r of survey.reads) rows.push(row('survey', indent, dim(cut(`${r.path} — ${r.why}`, inner - 3))))
  }
  return rows
}

// lib/todo.js STATES as the Pane's TODO words: `decision` is todo.decide.
const STATE_WORD: Record<string, Word> = { ready: 'todo.ready', decision: 'todo.decide', blocked: 'todo.blocked', watch: 'todo.watch' }

// design-2 §2: one TODO whole, in the list's place. The back row comes first (back-todo, and Esc on Desktop), then
// `{id}.md · 狀態 {state} · 標籤 {label}` then the group (`—` for an empty label), the title bold and wrapped whole, why survey picked it, the description, every body
// line wrapped, and the done items last (the `## 驗收` items, or the 完成條件 line on an older entry). A file that is gone says so under the back row; one not read yet is `…`.
function detailBlock(open: { id: string; entry: TodoFile | null | undefined }, why: string, picked: boolean, inner: number, lang?: Lang): Row[] {
  const pad: Seg = { text: ' ' }
  const rows: Row[] = [row('survey', { ...title('survey', say(lang, 'survey.back')), press: 'back-todo' })]
  const e = open.entry
  if (e === undefined) return [...rows, row('survey', pad, dim('…'))]
  if (e === null) return [...rows, row('survey', pad, { text: cut(say(lang, 'survey.gone', { id: open.id }), inner - 1), color: GUARD })]
  const para = (s: string, seg: Partial<Seg> = {}): void => {
    for (const t of wrap(s, inner - 1)) rows.push(row('survey', pad, { text: t, ...seg }))
  }
  const stateWord = Object.hasOwn(STATE_WORD, e.state) ? STATE_WORD[e.state] : undefined
  const state = stateWord ? say(lang, stateWord) : e.state
  rows.push(row('survey', pad, dim(cut([say(lang, 'survey.meta', { id: e.id, state, label: e.label || '—' }), e.group].filter(Boolean).join(' · '), inner - 1))))
  para(e.title, { bold: true })
  if (why) para(`${say(lang, picked ? 'survey.pick' : 'survey.skip')}${why}`, { color: WHERE })
  if (e.description) para(e.description)
  for (const l of e.body) if (l.trim() && !/^完成條件：/.test(l.trim())) para(l.trim())
  if (e.done) para(`${say(lang, e.accepted ? 'survey.accept' : 'survey.done')}${e.done}`, { bold: true })
  return rows
}

// Whether the survey picked the TODO `id` (it is among the report's picks).
function pickedOf(survey: Survey | null | undefined, id: string): boolean {
  return !!survey && survey.picks.some((t) => t.id === id)
}

// Why the survey picked or filed the TODO `id`: its row's reason in the report, '' where no row names it.
function whyOf(survey: Survey | null | undefined, id: string): string {
  if (!survey) return ''
  return [...survey.picks, ...survey.groups.flatMap((g) => g.rows)].find((t) => t.id === id)?.why ?? ''
}

function tasksBlock(entry: Entry, plan: PlanInfo | null, agents: AgentNode[], inner: number, now: number, folded: boolean, lang?: Lang): Row[] {
  if (!plan || !plan.tasks.length) return []
  const stage = str(entry.stage)
  const marks = Array.isArray(entry.inflight) ? entry.inflight : [entry.inflight]
  const mark = marks.map(record).find((m) => m.stage === stage)
  const known = !!mark && typeof mark.at === 'number' && Number.isFinite(mark.at)
  const out = mark ? mins(known ? now - (mark.at as number) : null) : ''
  const late = known && Number(out) >= LONG
  const info: PlanInfo = plan
  const done = new Set(info.done)
  const open = info.tasks.filter((t) => !done.has(t.n))
  const count = info.tasks.length - open.length
  // A task its ledger says went out (a start, no completion) runs while no subagent names it.
  const started = (t: PlanTask): boolean => !done.has(t.n) && typeof info.times?.[t.n]?.start === 'number'
  const live = (t: PlanTask): boolean => {
    const a = agentOf(agents, t.n)
    return a ? runs(a) : started(t)
  }
  const running = mark && !open.some(live) ? open.find((t) => !t.user) : undefined
  // Numbers right-aligned to the widest one.
  const pad = String(Math.max(...plan.tasks.map((t) => t.n))).length
  const one = (t: PlanTask): Row => {
    const label = ` ${String(t.n).padStart(pad)} `
    // 1: the mark every task row opens with.
    const name = (after: string): string => label + cut(t.name, Math.max(4, inner - 1 - width(label) - width(after)))
    const agent = agentOf(agents, t.n)
    const spent = agent && agent.spend ? spendLabel(agent.spend) : agent && typeof agent.tokens === 'number' ? ` · ${tokenLabel(agent.tokens)}` : ''
    const model = dispatchModel(str(t.dispatch))
    // With no subagent behind it, the row's minutes are the ledger's (taskMs) — start to end, or to now while open.
    const ms = taskMs(info, t.n, now)
    const by = agent
      ? ` · ${agent.model} · ${say(lang, 'status.min', { n: mins((agent.end ?? now) - agent.at) })}${spent}`
      : [model, ms === null ? '' : say(lang, 'status.min', { n: mins(ms) })].filter(Boolean).map((s) => ` · ${s}`).join('')
    if (done.has(t.n)) return row('tasks', { text: '●', color: DONE }, dim(name(by) + by))
    if (agent ? runs(agent) : started(t)) return row('tasks', { text: '◉', color: OUT }, { text: name(by), bold: true }, { text: by, color: OUT })
    if (t === running) {
      const after = say(lang, 'status.out', { n: out })
      return row('tasks', { text: '◉', color: OUT }, { text: name(after), bold: true }, { text: after, color: late ? GUARD : OUT })
    }
    if (t.user) return row('tasks', { text: '◐', color: GUARD }, { text: name(say(lang, 'status.yours')) }, dim(say(lang, 'status.yours')))
    return row('tasks', { text: '○', color: TODO }, { text: name(by) }, dim(by))
  }
  const top = row('tasks', head('tasks', folded, `${say(lang, 'fold.tasks')} ${count}/${plan.tasks.length}`))
  if (folded) return [top]
  if (plan.tasks.length <= WHOLE) return [top, ...plan.tasks.map(one)]
  const rows = [top]
  if (count) rows.push(row('tasks', { text: '✓', color: DONE }, dim(say(lang, 'status.done', { n: count }))))
  rows.push(...open.slice(0, 3).map(one))
  const rest = open.slice(3)
  if (rest.length) {
    const yours = rest.filter((t) => t.user).length
    rows.push(row('tasks', { text: '○', color: TODO }, dim(say(lang, 'status.rest', { n: rest.length }) + (yours ? say(lang, 'status.restYours', { n: yours }) : ''))))
  }
  return rows
}

// The session's own steps before a plan: the head `▾ 本站步驟 做完 d/n 步`, where they come from, then a row a step —
// ● done, ◉ doing, ○ not yet — unnumbered. Past WHOLE steps they fold as the plan's tasks do: the count done, the next
// three open, the rest as one row.
function stepsBlock(steps: Step[], inner: number, folded: boolean, lang?: Lang): Row[] {
  const d = steps.filter((s) => s.status === 'completed').length
  const top = row('tasks', head('tasks', folded, say(lang, 'fold.steps', { d, n: steps.length })))
  if (folded) return [top]
  const one = (s: Step): Row => {
    const text = ` ${cut(s.content, inner - 2)}`
    if (s.status === 'completed') return row('tasks', { text: '●', color: DONE }, dim(text))
    if (s.status === 'in_progress') return row('tasks', { text: '◉', color: OUT }, { text, bold: true })
    return row('tasks', { text: '○', color: TODO }, { text })
  }
  const from = row('tasks', dim(cut(say(lang, 'steps.from'), inner - 1)))
  if (steps.length <= WHOLE) return [top, from, ...steps.map(one)]
  const open = steps.filter((s) => s.status !== 'completed')
  const rows = [top, from]
  if (d) rows.push(row('tasks', { text: '✓', color: DONE }, dim(say(lang, 'status.done', { n: d }))))
  rows.push(...open.slice(0, 3).map(one))
  if (open.length > 3) rows.push(row('tasks', { text: '○', color: TODO }, dim(say(lang, 'status.rest', { n: open.length - 3 }))))
  return rows
}

// pane-31: an index-plus-groups build as the tasks block — the head with every group's tasks done of all, a bar of
// the same, one row a group (● every task done, ◉ an agent of it still runs, ○ else) with its minutes, tokens and
// dollars, `?` where one is not known and nothing where no agent names the group, then the total row.
function groupsBlock(groups: PlanGroup[], total: GroupTotal, inner: number, now: number, folded: boolean, lang?: Lang): Row[] {
  const top = row('tasks', head('tasks', folded, `${say(lang, 'fold.tasks')} ${total.done}/${total.total}`))
  if (folded) return [top]
  const tok = (n: number | null): string => `${n === null ? '?' : tokenLabel(n)} tok`
  const usd = (n: number | null): string => (n === null ? '$?' : `$${n.toFixed(2)}`)
  const word = `${say(lang, 'status.build')} `
  const tail = ` ${total.done} / ${total.total}`
  const { fill, track } = bar(total.done, total.total, Math.max(4, Math.min(20, inner - width(word) - width(tail))))
  const rows = [top, row('tasks', dim(word), { text: fill, color: DONE }, { text: track, color: DIM }, dim(tail))]
  for (const g of groups) {
    const known = g.at !== null || g.tokens !== null || g.usd !== null
    const ms = g.at === null ? null : (g.end ?? now) - g.at
    const spent = known ? ` · ${say(lang, 'status.min', { n: mins(ms) })} · ${tok(g.tokens)} · ${usd(g.usd)}` : ''
    // 1: the mark the row opens with.
    const text = cut(` ${g.label} ${g.done}/${g.total}${spent}`, inner - 1)
    if (g.total > 0 && g.done >= g.total) rows.push(row('tasks', { text: '●', color: DONE }, dim(text)))
    else if (g.at !== null && g.end === null) rows.push(row('tasks', { text: '◉', color: OUT }, { text, bold: true }))
    else rows.push(row('tasks', { text: '○', color: TODO }, { text }))
  }
  const m = total.ms === null ? null : minutes(total.ms)
  const hm = m === null ? '?' : `${Math.floor(m / 60)}h${m % 60}m`
  rows.push(row('tasks', dim(cut(`${say(lang, 'status.total')} ${hm} · ${tok(total.tokens)} · ${usd(total.usd)}`, inner))))
  return rows
}

// The station, the foot's last rows: one button that opens this session's page
// and one that takes the next language, on a row together when they fit `inner`
// and one to a row when they do not; with no station up, grey words saying so
// above the language button. No url row: a browser that will not open shows the
// url in hooks/pane.ts's toast.
function stationRows(url: string | null | undefined, inner: number, id: string, lang?: Lang, opening = false, start: { starting?: boolean; fail?: string | null } = {}): Row[] {
  const station: Seg = { text: say(lang, opening ? 'foot.opening' : 'foot.station'), press: 'station', to: `#/s/${encodeURIComponent(id)}` }
  const next: Seg = { text: say(lang, 'foot.lang'), press: 'lang' }
  if (!url) {
    // The terminal draws a Button four cells wider than its label; the reason is cut to fit, never the verb.
    const fail = start.fail ? say(lang, 'foot.startFail', { why: start.fail }) : ''
    const go: Seg = start.starting ? { ...dim(say(lang, 'foot.starting')), press: 'start', arg: 'starting' } : fail ? { text: cut(fail, Math.max(4, inner - 4)), press: 'start', arg: 'failed', color: GUARD } : { text: say(lang, 'foot.start'), press: 'start' }
    return [row('foot', go), row('foot', next)]
  }
  // The terminal draws a Button four cells wider than its label.
  if (width(station.text) + width(next.text) + 9 <= inner) return [row('foot', station, { text: ' ' }, next)]
  return [row('foot', station), row('foot', next)]
}

// lib/todo.js STATES, the four the TODO block has a Button for, in the station panel's order, each with its word in the string table.
export const TODO_STATES: [string, Word][] = [['ready', 'todo.ready'], ['decision', 'todo.decide'], ['blocked', 'todo.blocked'], ['watch', 'todo.watch']]

// A count of TODO entries with its unit: `8 條`, in English `8`.
export function todoCount(n: number, lang?: Lang): string {
  const w = say(lang, 'todos.word')
  return `${n.toLocaleString('en-US')}${w ? ` ${w}` : ''}`
}

// The project's open TODO entries under a fold head that counts them in 條, then each state that has entries with
// its count: with a station up a Button opening the station's TODO panel on that state's group
// (`todo/state:<state>`, the id assets/station/station.js gives the group's heading), with none grey words and one
// grey row saying the station opens them. A state with none is not drawn. The counts share one row when they fit
// `inner` and fall to rows of two when they do not. No entries, no block, but where `empty` (the overview, whose
// Desktop drawing is the empty ring) the head alone.
function todoBlock(todos: TodoEntry[], pkey: string, inner: number, folded: boolean, lang: Lang | undefined, station: boolean, empty: boolean): Row[] {
  if (!todos.length && !empty) return []
  const at = `#/p/${encodeURIComponent(pkey)}/todo`
  const rows = [row('todo', head('todo', folded, `${say(lang, 'fold.todo')} ${todoCount(todos.length, lang)}`))]
  if (folded || !todos.length) return rows
  // Only a state with entries is drawn: a grey zero between Buttons reads as a broken Button.
  const keys = TODO_STATES.flatMap(([state, word]): Seg[] => {
    const n = todos.filter((t) => t.state === state).length
    const text = `${say(lang, word)} ${todoCount(n, lang)}`
    return n ? [station ? { text, press: 'todo', to: `${at}/${encodeURIComponent(`state:${state}`)}` } : dim(text)] : []
  })
  const gap: Seg = { text: ' ' }
  const spread = (ks: Seg[]): Seg[] => ks.flatMap((k, i) => (i ? [gap, k] : [k]))
  // The terminal draws a Button four cells wider than its label.
  const cells = keys.reduce((sum, k) => sum + width(k.text) + (k.press ? 4 : 0), 0) + keys.length - 1
  if (cells <= inner) rows.push(row('todo', ...spread(keys)))
  else for (let i = 0; i < keys.length; i += 2) rows.push(row('todo', ...spread(keys.slice(i, i + 2))))
  if (!station) rows.push(row('todo', dim(cut(say(lang, 'todos.hint'), inner))))
  return rows
}

// A row cut to `cols` cells: the segment that crosses the edge is cut, and the ones after it go.
function fit(r: Row, cols: number): Row {
  let left = cols
  const segs: Seg[] = []
  for (const seg of r.segs) {
    // The terminal draws a Button four cells wider than its label.
    const extra = seg.press ? 4 : 0
    if (left - extra <= 0) break
    const w = width(seg.text)
    segs.push(w + extra <= left ? seg : { ...seg, text: cut(seg.text, left - extra) })
    left -= w + extra
  }
  return { ...r, segs }
}

// The most roots the agents block lists, and the most agents under each, where it shares the Pane with other blocks.
const AGENT_ROOTS = 6
const AGENT_KIDS = 3
// design §3: on the Agents tab each level lists at most this many, the rest one 還有 N 個 row. The approved mockup
// lists all 17 of a task's agents; an agent row is about 400 characters of Svg, so 20 keeps a 222-row tree under SVG_MAX.
export const AGENT_LEVEL = 20

// Running: no stop, and not stalled (hooks/pane-agents.ts agentTree).
const runs = (n: AgentNode): boolean => n.end === null && !n.stalled
// An agent's own dollars, 0 where unpriced or unread; and its subtree's, itself included.
const usdOf = (n: AgentNode): number => (n.spend && typeof n.spend.usd === 'number' && Number.isFinite(n.spend.usd) ? n.spend.usd : 0)
const sumOf = (n: AgentNode): number => n.kids.reduce((s, k) => s + sumOf(k), usdOf(n))

// This task's subagents: a fold head, `▾ agents` with how many run, how many are
// stalled (where any are) and how many stopped, then a row an agent — ○ running in OUT,
// ○ stalled in GUARD, ● stopped in DONE — its title, its model, its effort, its minutes,
// the spend its transcript showed, 停住 where stalled, and Σ of its subtree where it is
// collapsed. Every level is drawn, two cells deeper a level behind ├ and └, except under an
// agent in `collapsed`. On the Agents tab (`whole`) each level lists AGENT_LEVEL, elsewhere
// AGENT_ROOTS roots and AGENT_KIDS under each; the rest is one 還有 N 個 row. The counts in
// the head include every descendant, drawn or not. Folded, the head row alone.
function agentsBlock(nodes: AgentNode[], inner: number, now: number, folded: boolean, lang?: Lang, whole = false, collapsed: string[] = [], sections: Partial<Record<Fold, boolean>> = {}): Row[] {
  if (!nodes.length) return []
  const all = (list: AgentNode[]): AgentNode[] => list.flatMap((n) => [n, ...all(n.kids)])
  const every = all(nodes).filter((n) => !n.group)
  const running = every.filter(runs).length
  const stalled = every.filter((n) => n.end === null && n.stalled).length
  const done = every.length - running - stalled
  const shut = new Set(collapsed)
  const one = (n: AgentNode, lead: string, depth: number): Row => {
    const quiet = n.end === null && !!n.stalled
    const fold = n.kids.length > 0 && shut.has(n.id)
    const sum = sumOf(n)
    const spent = n.spend ? spendLabel(n.spend) : typeof n.tokens === 'number' ? ` · ${tokenLabel(n.tokens)}` : ''
    // A Workflow's row: its steps' total in place of its own $0, the subtotal the head and the spend never add again;
    // the effort is dropped so the Workflow total fits 41 cells.
    const after = ` · ${n.model}${n.group ? '' : ` · ${n.effort}`} · ${say(lang, 'status.min', { n: mins((n.end ?? now) - n.at) })}${n.group ? ` · ${say(lang, 'agents.total', { v: sum.toFixed(2) })}` : spent}${quiet ? say(lang, 'status.stalled') : ''}${fold ? say(lang, 'status.sum', { v: sum.toFixed(2) }) : ''}`
    const name = cut(n.title || n.type || n.id, Math.max(4, inner - width(lead) - 2 - width(after)))
    const mark: Seg = runs(n) ? { text: '○', color: OUT } : quiet ? { text: '○', color: GUARD } : { text: '●', color: DONE }
    const r = row('agents', { text: lead }, mark, runs(n) ? { text: ` ${name}`, bold: true } : dim(` ${name}`), dim(after))
    return { ...r, agent: { id: n.id, depth, kids: n.kids.length, spend: usdOf(n), sum, folded: fold, stalled: quiet, group: !!n.group } }
  }
  const counts = stalled ? say(lang, 'status.agentsStalled', { r: running, s: stalled, d: done }) : say(lang, 'status.agents', { r: running, d: done })
  const rows = [row('agents', head('agents', folded, say(lang, 'fold.agents')), dim(counts))]
  if (folded) return rows
  const walk = (list: AgentNode[], depth: number): void => {
    const cap = whole ? AGENT_LEVEL : depth ? AGENT_KIDS : AGENT_ROOTS
    const shown = list.slice(0, cap)
    const more = list.length - shown.length
    // Two cells deeper a level below the first.
    const pad = '  '.repeat(Math.max(0, depth - 1))
    shown.forEach((n, i) => {
      rows.push(one(n, depth ? `${pad} ${i === shown.length - 1 && !more ? '└' : '├'} ` : '', depth))
      if (n.kids.length && !shut.has(n.id)) walk(n.kids, depth + 1)
    })
    if (more) rows.push(row('agents', dim(depth ? pad + say(lang, 'status.kidsMore', { n: more }) : say(lang, 'status.rootsMore', { n: more }))))
  }
  // The Agents tab: three folds, running, done and the workflows with their steps, each counting every agent under it.
  if (whole) {
    const sec = (fold: Fold, list: AgentNode[]): void => {
      if (!list.length) return
      rows.push(row('agents', head(fold, !!sections[fold], `${say(lang, `fold.${fold}` as Word)} ${all(list).filter((n) => !n.group).length}`)))
      if (!sections[fold]) walk(list, 0)
    }
    sec('agRun', nodes.filter((n) => !n.group && n.end === null))
    sec('agDone', nodes.filter((n) => !n.group && n.end !== null))
    sec('agWf', nodes.filter((n) => n.group))
    return rows
  }
  walk(nodes, 0)
  return rows
}

// This session's background shells: a fold head, `▾ shells` with how many run
// and how many ended within KEEP_MS, then at most three rows (hooks/pane-shell.ts
// cutShells) — ○ running in OUT with its minutes so far, ● ended in DONE with the
// minutes it ran and `exit N`, in FLAG when N is not 0, or 結束 where no code
// could be read. Folded, the head row alone; none to show, no block.
export function shellsBlock(shells: Shell[], inner: number, now: number, folded: boolean, lang?: Lang): Row[] {
  const shown = shells.filter((s) => s.end === null || now - s.end < KEEP_MS)
  if (!shown.length) return []
  const running = shown.filter((s) => s.end === null).length
  const rows = [row('shells', head('shells', folded, say(lang, 'fold.shells')), dim(say(lang, 'status.shells', { r: running, d: shown.length - running })))]
  if (folded) return rows
  for (const s of cutShells(shells, now)) {
    const ended = s.end !== null
    const after = ` · ${say(lang, 'status.min', { n: mins((s.end ?? now) - s.at) })}${ended ? ' · ' : ''}`
    const exit = !ended ? '' : s.code === null ? say(lang, 'status.ended') : say(lang, 'status.exit', { n: s.code })
    const name = cut(shellLabel(s.command, s.description), Math.max(4, inner - 2 - width(after) - width(exit)))
    if (!ended) rows.push(row('shells', { text: '○', color: OUT }, { text: ` ${name}`, bold: true }, dim(after)))
    else rows.push(row('shells', { text: '●', color: DONE }, dim(` ${name}${after}`), s.code === null || s.code === 0 ? dim(exit) : { text: exit, color: FLAG }))
  }
  return rows
}

// Given up in this order when the rows do not fit, after the agents' own agents: `spend` and `notes` go whole;
// `todo`, `shells`, `agents` and `tasks` keep their head rows. The task, the gate, the clash, the away, the limits,
// the summary and the foot never go.
const DROP = ['spend', 'todo', 'notes', 'shells', 'agents', 'tasks']
// The blocks that are alarms, not sections: every row of one keeps its rail.
const ALARMS = ['gate', 'clash', 'away']

// lib/registry.js unseenStuck's reading, written here because the mod cannot
// require lib/: the stuck entries with no `seen`, in the order they were added.
export function unseenStuck(entry: Entry): { why: string; run: string | null }[] {
  const raw: unknown[] = Array.isArray(entry.stuck) ? entry.stuck : []
  return raw
    .filter((s): s is Record<string, unknown> => !!s && typeof s === 'object' && !('seen' in (s as object)) && typeof (s as Record<string, unknown>).why === 'string')
    .map((s) => ({ why: String(s.why), run: typeof s.run === 'string' && s.run ? s.run : null }))
}

// docs/03-decisions/2026-11-05-away-entrance.md: three rows for someone who just
// came back — how long they were away, which gates passed on their pre-answers,
// and the hard stop that waits. An alarm: its rail on every row, never dropped.
export function awayBlock(entry: Entry, inner: number, now: number, lang?: Lang): Row[] {
  const since = awaySince(entry)
  if (since === undefined) return []
  const marks = Object.keys(record(entry.preanswered))
  const stopped = lastStopped(entry.stopped)
  const rows: Row[] = [row('away', title('away', say(lang, 'status.away', { n: mins(now - since) })))]
  // A row cut to `inner` keeps its whole text in `title`.
  const cutRow = (whole: string, rest: Partial<Seg> = {}): Seg => {
    const text = cut(whole, inner)
    return { text, ...rest, ...(text === whole ? {} : { title: whole }) }
  }
  rows.push(row('away', cutRow(`· ${say(lang, 'status.passed', { s: marks.length ? marks.join(' ') : '—' })}`, { color: GUARD })))
  if (stopped && typeof stopped.kind === 'string') rows.push(row('away', cutRow(`· ${say(lang, 'status.stopped', { k: stopped.kind, c: String(stopped.command ?? '') + (stopped.more > 0 ? ` +${stopped.more}` : '') })}`, { color: GUARD, bold: true })))
  // away-stuck design §7: the newest stuck the user has not seen, +N for the rest.
  const stuck = unseenStuck(entry)
  const last = stuck[stuck.length - 1]
  if (last) rows.push(row('away', cutRow(`· ${say(lang, 'status.stuck', { w: last.why, r: last.run ?? '—' })}${stuck.length > 1 ? ` +${stuck.length - 1}` : ''}`, { color: FLAG, bold: true })))
  return rows
}

// F12: the gate that waits, one GUARD row with the seconds since it went out (gateAt); no gate open, no row.
function gateBlock(gateAt: number | null | undefined, inner: number, now: number, lang?: Lang): Row[] {
  if (typeof gateAt !== 'number' || !Number.isFinite(gateAt)) return []
  const n = Math.max(0, Math.floor((now - gateAt) / 1000))
  return [row('gate', title('gate', cut(say(lang, 'status.gateWait', { n }), inner)))]
}

// F12: the away block as the overview draws it, one row — how long, then how many gates passed, stops wait and
// stuck runs are unseen, a count left out at 0. The terminal keeps awayBlock's three rows.
function awayBrief(entry: Entry, inner: number, now: number, lang?: Lang): Row[] {
  const since = awaySince(entry)
  if (since === undefined) return []
  const passed = Object.keys(record(entry.preanswered)).length
  const last = lastStopped(entry.stopped)
  const stopped = last && typeof last.kind === 'string' ? last.more + 1 : 0
  const stuck = unseenStuck(entry).length
  const parts = [
    passed ? say(lang, 'status.briefPassed', { n: passed }) : '',
    stopped ? say(lang, 'status.briefStopped', { n: stopped }) : '',
    stuck ? say(lang, 'status.briefStuck', { n: stuck }) : '',
  ].filter(Boolean)
  const whole = say(lang, 'status.awayBrief', { n: mins(now - since), s: parts.length ? parts.join(' · ') : '—' })
  const text = cut(whole, inner)
  return [row('away', { ...title('away', text), ...(text === whole ? {} : { title: whole }) })]
}

// F12: what the band's second row drew — ctx, 5h, 7d — a row each: the label, a bar of the percent used, the
// percent, and ⚠ where the paint has a mark. A reading that is null is not drawn, but with `all` (the v3 overview,
// pane-37) it is a row of its label and a grey —, the alt of the meter row's dashed well; none at all, no block.
function limitsBlock(limits: StatusInput['limits'], inner: number, all = false): Row[] {
  if (!limits) return []
  const meters: [string, number | null, (v: number) => Paint][] = [
    ['ctx', limits.ctx, fivePaint],
    ['5h', limits.five, fivePaint],
    ['7d', limits.seven, (v) => weekPaint(v, null)],
  ]
  // 4: the label and its space; 5: a space and the percent (pct pads to four); 2: a space and the ⚠.
  const cells = Math.max(4, Math.min(10, inner - 4 - 5 - 2))
  const rows: Row[] = []
  for (const [label, v, paintOf] of meters) {
    if (typeof v !== 'number' || !Number.isFinite(v)) {
      if (all) rows.push(row('limits', dim(label.padEnd(4)), dim('—')))
      continue
    }
    const paint = paintOf(v)
    const { fill, track } = bar(v, 100, cells)
    const ink = (text: string): Seg => ({ text, color: paint.color, ...(paint.bold ? { bold: true } : {}) })
    rows.push(row('limits', dim(label.padEnd(4)), ink(fill), { text: track, color: DIM }, ink(` ${pct(v)}`), ...(paint.mark ? [ink(` ${paint.mark}`)] : [])))
  }
  return rows
}

// F12: what this task spent, one row — the whole, the main session, then its agents summed over the tree — from
// the main session's own spend and each agent's; nothing priced, no row.
function spendBlock(main: StatusInput['main'], agents: AgentNode[], inner: number, lang?: Lang): Row[] {
  const all = (list: AgentNode[]): AgentNode[] => list.flatMap((a) => [a, ...all(a.kids)])
  const own = main && main.spend && typeof main.spend.usd === 'number' ? main.spend.usd : null
  const priced = all(agents).map((a) => (a.spend ? a.spend.usd : null)).filter((u): u is number => typeof u === 'number' && Number.isFinite(u))
  const theirs = priced.length ? priced.reduce((sum, u) => sum + u, 0) : null
  if (own === null && theirs === null) return []
  const usd = (n: number): string => `$${n.toFixed(2)}`
  const parts = [`${say(lang, 'spend.head')} ${usd((own ?? 0) + (theirs ?? 0))}`]
  if (own !== null) parts.push(`${say(lang, 'spend.main')} ${usd(own)}`)
  if (theirs !== null) parts.push(`${say(lang, 'spend.agents')} ${usd(theirs)}`)
  const whole = parts.join(' · ')
  const text = cut(whole, inner)
  return [row('spend', { ...dim(text), ...(text === whole ? {} : { title: whole }) })]
}

export function statusRows(input: StatusInput): Row[] {
  const { id, entry, others, cols, room, now, lang } = input
  if (!entry) {
    return [
      { block: 'empty', segs: [{ text: cut(say(lang, 'status.empty'), cols) }] },
      { block: 'empty', segs: [dim(cut(say(lang, 'status.start'), cols))] },
      ...(input.version === undefined ? [] : [{ block: 'empty', segs: [dim(cut(`fankeel v${input.version ?? '?'}`, cols))] }]),
      // The station rows with their rail left off, as the two above have none.
      ...stationRows(input.station, cols, id, lang, !!input.opening, { starting: input.starting, fail: input.startFail }).map((r): Row => ({ block: 'empty', segs: r.segs.slice(1) })),
    ]
  }
  // 1: the cell every drawn row opens with, its block's rail or the space under it.
  const inner = Math.max(4, cols - 1)
  // A block's name: its first row's block. A block is never empty, but the index type says it may be.
  const nameOf = (block: Row[]): string => block[0]?.block ?? ''
  const folded = input.folded ?? {}
  const tab = input.tab
  // F12: the overview's spend row carries the main session's spend, and mockup-F12 shows each item once; at 41
  // columns the spend tail would also push the model and effort off the main row.
  const main = tab === 'overview' && input.main ? { ...input.main, spend: null } : input.main
  // F4: the task's picked TODO, drawn only where the caller read the bucket (StatusInput.picks).
  const ids = input.picks === undefined ? [] : list(entry.todo)
  const picksRow = tab === 'overview' ? picksLine(input.picks ?? null, ids, inner, lang) : []
  const blocks: Row[][] = [[...taskBlock(entry, inner, folded, lang, picksRow), ...(folded.task || input.desktop ? [] : mainRow(main, inner, lang))]]
  // F12: an open gate, then the clash, then away, above the tab's list: what needs the user goes first.
  const gate = tab === 'overview' && input.pending !== undefined ? askRows(askState(input), inner, lang) : gateBlock(input.gateAt, inner, now, lang)
  if (gate.length) blocks.push(gate)
  const clash = clashBlock(entry, others, inner, now, lang)
  if (clash.length) blocks.push(clash)
  // The overview has the away block as one brief row; the terminal has it whole.
  const away = tab === 'overview' ? awayBrief(entry, inner, now, lang) : awayBlock(entry, inner, now, lang)
  if (away.length) blocks.push(away)
  // F12: ctx, 5h and 7d, which the band drew; the overview and the terminal keep them, the other tabs do not.
  const limits = limitsBlock(input.limits, inner, tab === 'overview' && input.pending !== undefined)
  if (limits.length) blocks.push(limits)
  const many = !!input.groups && input.groups.length >= 2 && !!input.total
  const tasks = many ? groupsBlock(input.groups as PlanGroup[], input.total as GroupTotal, inner, now, !!folded.tasks, lang) : tasksBlock(entry, input.plan, input.agents ?? [], inner, now, !!folded.tasks, lang)
  if (tasks.length) blocks.push(tasks)
  // F4, pane-36: before a plan has tasks, the tasks block is the picks once survey has handed them over (handed); the
  // terminal, with no tab, draws them at every stage. The overview has them as its task block's row instead.
  const moved = handed(entry, input.picks) ? ids.length : 0
  if (!tasks.length && ids.length && (moved || !tab) && tab !== 'overview') blocks.push(picksBlock(input.picks ?? null, ids, input.pkey ?? '', inner, !!folded.picks, lang))
  // The session's own steps fill the tasks tab where neither a plan nor picks do; a plan always wins.
  const steps = input.steps
  const stepped = tab === 'tasks' && !input.plan?.tasks.length && Array.isArray(steps) && steps.length > 0 && !blocks.some((block) => nameOf(block) === 'tasks')
  if (stepped) blocks.push(stepsBlock(steps as Step[], inner, !!folded.tasks, lang))
  const agents = agentsBlock(input.agents ?? [], inner, now, !!folded.agents, lang, input.tab === 'agents', input.collapsed ?? [], folded)
  if (agents.length) blocks.push(agents)
  const shells = shellsBlock(input.shells ?? [], inner, now, !!folded.shells, lang)
  if (shells.length) blocks.push(shells)

  // The registry keeps the newest note last.
  const allNotes = list(entry.notes)
  const notes = input.tab && input.tab !== 'overview' ? allNotes : allNotes.slice(-3)
  if (notes.length) blocks.push([row('notes', title('notes', say(lang, 'fold.notes'))), ...notes.map((note) => row('notes', { text: cut(`· ${note}`, inner) }))])

  // The TODO block whatever the station: with none up its counts are words. The overview makes it at 0 too.
  const todo = todoBlock(input.todos ?? [], input.pkey ?? '', inner, !!folded.todo, lang, !!input.station, tab === 'overview')
  if (todo.length) blocks.push(todo)
  // design-2 §2: the TODO tab's one block, the list or the TODO opened from it. `folded.survey` means the reads are
  // open: the fold starts closed, and a press sets it.
  if (tab === 'todo' && input.survey !== undefined) {
    const open = input.todoOpen ?? null
    blocks.push(open ? detailBlock(open, whyOf(input.survey, open.id), pickedOf(input.survey, open.id), inner, lang) : surveyBlock(input.survey, inner, !!folded.survey, input.todoGroup ?? null, input.todoCur ?? null, moved, lang))
  }

  if (tab) {
    // design §1: what each tab draws besides the gate and the clash, which every tab keeps. Away went into Tasks,
    // and the TODO is the overview's (the terminal, with no tab, still draws its block). design-2 §2: the notes went to
    // the bottom of Tasks, and the TODO tab draws the survey block.
    const OWN: Record<Tab, string[]> = { overview: [], agents: ['agents'], shell: ['shells'], tasks: ['tasks', 'away', 'notes'], todo: ['survey'], spend: ['limits', 'spend'] }
    const VIEW: Record<Tab, string[]> = { ...OWN, overview: ['task', 'away', 'limits', 'todo'], tasks: ['task', ...OWN.tasks] }
    const alarm = (block: Row[]): boolean => ['gate', 'clash'].includes(nameOf(block))
    const kept = blocks.filter((block) => alarm(block) || VIEW[tab].includes(nameOf(block)))
    blocks.length = 0
    // The gate and the clash first, then the tab's own blocks in the order they were made.
    blocks.push(...kept.filter(alarm), ...kept.filter((block) => !alarm(block)))
    if (tab === 'overview' || tab === 'spend') {
      const spend = spendBlock(input.main, input.agents ?? [], inner, lang)
      if (spend.length) blocks.push(spend)
    }
    // A tab with nothing of its own says what fills it, so a press on it shows it changed.
    if (tab !== 'overview' && !blocks.some((block) => OWN[tab].includes(nameOf(block)))) {
      // F4: the tasks tab with no picks and no plan says both fill it (mockup-F4.html, 0 條).
      const words = tab === 'tasks' ? say(lang, 'steps.none') : say(lang, `view.${tab}` as Word)
      blocks.push(wrap(words, inner).map((t) => row('view', dim(t))))
      if (tab === 'tasks' && input.steps === 'unread') blocks.push(wrap(say(lang, 'steps.unread'), inner).map((t) => row('view', dim(t))))
    }
    // design §1: the question the tab answers is its first row.
    // design-2 §2: a TODO opened whole has its back row first instead.
    if (tab !== 'overview' && !(tab === 'todo' && input.todoOpen)) blocks.unshift(wrap(say(lang, `ask.${tab}` as Word), inner).map((t) => row('ask', dim(t))))
    if (tab === 'overview') {
      // design §2: a count row a kind, each a press to its tab; the TODO card is gone.
      const plan = input.plan
      const sum = many ? (input.total as GroupTotal) : null
      const parts: [string, Tab][] = sum ? [[say(lang, 'summary.tasks', { d: sum.done, n: sum.total }), 'tasks']] : plan && plan.tasks.length ? [[say(lang, 'summary.tasks', { d: plan.tasks.filter((t) => plan.done.includes(t.n)).length, n: plan.tasks.length }), 'tasks']] : []
      const counts: [Word, number, Tab][] = [['summary.agents', (input.agents ?? []).length, 'agents'], ['summary.shells', (input.shells ?? []).length, 'shell'], ['summary.notes', allNotes.length, 'tasks']]
      // pane-37: on the v3 overview the counts are the cards' alt, so they carry what the cards draw: the agents done,
      // the shells running.
      const flat = (l: AgentNode[]): AgentNode[] => l.flatMap((a) => [a, ...flat(a.kids)])
      const done = flat(input.agents ?? []).filter((a) => !a.group && a.end !== null).length
      const running = (input.shells ?? []).filter((s) => s.end === null).length
      const tail: Partial<Record<Word, string>> = input.pending !== undefined ? { 'summary.agents': ` · ${say(lang, 'card.done', { n: done })}`, 'summary.shells': ` · ${say(lang, 'card.run', { n: running })}` } : {}
      for (const [word, n, to] of counts) if (n > 0) parts.push([say(lang, word, { n }) + (tail[word] ?? ''), to])
      if (parts.length) blocks.push(parts.map(([t, to]): Row => ({ ...row('summary', dim(cut(t, inner))), jump: to })))
      else if (input.pending !== undefined) blocks.push([{ ...row('summary', dim(cut(askSay(lang, 'nowNone'), inner))), jump: 'agents' }])
    }
  }

  // The probe is asked for by hand (hooks/pane.ts probeOf): it is drawn whole, in the block that never drops.
  const probed = input.probe ? wrap(input.probe, inner).map((text) => row('foot', dim(text))) : []
  blocks.push([...probed, row('foot', dim(cut(say(lang, 'status.close', { id: id.slice(0, 8) }), inner))), ...(input.version === undefined ? [] : [row('foot', dim(cut(`fankeel v${input.version ?? '?'}`, inner)))]), ...stationRows(input.station, inner, id, lang, !!input.opening, { starting: input.starting, fail: input.startFail })])
  // F12: the overview in OVERVIEW's order — the gate, the clash and away above the task. design §2: every block
  // but the clash and the foot is a press — the gate to the station's gate page, the rest to the tab that answers it.
  if (tab === 'overview') {
    // The TODO block is not in OVERVIEW (lib/overview-fields.json mirrors it): it sits after the summary cards. pane-37:
    // the v3 overview keeps this order too — the meters, the cards, then the TODO and spend rings side by side.
    const at = (block: Row[]): number => {
      const name = block[0]?.block ?? ''
      return name === 'todo' ? (OVERVIEW as readonly string[]).indexOf('summary') + 0.5 : (OVERVIEW as readonly string[]).indexOf(name)
    }
    blocks.sort((a, b) => at(a) - at(b))
    // pane-36: with a survey to show, the TODO block opens the TODO tab, where every entry of the round is listed; with
    // none it keeps its presses to the station's TODO panel.
    const JUMP: Record<string, Tab | 'gate'> = { gate: 'gate', task: 'tasks', away: 'tasks', limits: 'spend', spend: 'spend', ...(input.survey ? { todo: 'todo' as const } : {}) }
    blocks.forEach((block, i) => {
      const to = Object.hasOwn(JUMP, nameOf(block)) ? JUMP[nameOf(block)] : undefined
      if (to) blocks[i] = block.map((r) => ({ ...r, jump: to }))
    })
  }

  // Every block but the first costs a blank row above it.
  const size = (): number => blocks.reduce((n, block) => n + block.length, blocks.length - 1)
  // Before any block goes, the agents' own agents do: every row below a root, and the 還有 N 個 rows under them.
  const ag = blocks.findIndex((block) => nameOf(block) === 'agents')
  const whole = !!tab && tab !== 'overview'
  if (!whole && size() > room && ag >= 0) blocks[ag] = (blocks[ag] ?? []).filter((r) => (r.agent ? r.agent.depth === 0 : !/^\s*[├└] /.test(r.segs[1]?.text ?? '')))
  for (const name of DROP) {
    if (whole || size() <= room) break
    const at = blocks.findIndex((block) => nameOf(block) === name)
    if (at < 0) continue
    const hit = blocks[at]
    const head0 = hit?.[0]
    if (name === 'notes' || name === 'spend') blocks.splice(at, 1)
    // A head cut down to itself says so: its ▾ is the fold's, and would read as open and empty.
    else if (hit && head0 && hit.length > 1) blocks[at] = [{ ...head0, segs: [...head0.segs, dim(say(lang, 'status.noRoom'))] }]
  }
  // A section's rail is on its first drawn row alone: the rows under it open
  // with one plain space instead, so `inner` holds and no wrap or cut moves.
  const railed = blocks.map((block) => (ALARMS.includes(nameOf(block)) ? block : block.map((r, i) => (i ? { ...r, segs: [{ text: ' ' }, ...r.segs.slice(1)] } : r))))
  return railed.flatMap((block, i) => (i ? [{ block: nameOf(block), segs: [] }, ...block] : block)).map((r) => fit(r, cols))
}
