// The two rows above the prompt: which station this session is at, then how
// much is left of the context, the five-hour window and the seven-day one. An
// entry and the engine's numbers in, segments out; no engine call here, so
// tests/pane-band.test.js runs it under plain node.
// docs/90-agent/plans/2026-10-12-pane-band-design.md sections 1 and 2.

import { str, list, width, bar, markedBar, ctxPaint, ctxWindowPaint, fivePaint, weekPaint, deviation, elapsed, FIVE_HOURS, WEEK, limitOf, pct, kilo, signed, minutes, secondsLeft, DIM } from './pane-bar.ts'
import type { Context, Limit, Paint } from './pane-bar.ts'
import { say } from './pane-lang.ts'
import type { Lang } from './pane-lang.ts'

// `gap` is the cells of space before the segment; without one it sits against the last.
export type Seg = { text: string; color?: string; backgroundColor?: string; bold?: boolean; gap?: number }
type Entry = Record<string, unknown>
// `gateUntil` is the `until` of the gate that is waiting, or null, and `gateAt` the
// `at` its pending file names, when the wait began: only the desktop's ring reads it.
// `tasks` is the plan's ledger count, or null.
export type BandInput = {
  entry: Entry | null
  others: { entry: Entry }[]
  gateUntil: number | null
  gateAt?: number | null
  context: Context | null
  limits: Limit[]
  tasks: { done: number; total: number } | null
  // Whether Remote Control is connected: Claude Code's session file has a bridgeSessionId.
  remote?: boolean
  // The session's model alias and effort; row one ends with them when there is a model.
  model?: string | null
  effort?: string | null
  // The words' language, the machine profile's pane.lang, else ui.lang (hooks/pane-lang.ts langAt); absent is Chinese.
  lang?: Lang
  // The loaded plugin's package.json version (hooks/pane.ts); null draws `v?`; absent draws nothing.
  version?: string | null
  cols: number
  now: number
}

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
// The ✓ of 遠端: the green of a finished task in the Pane.
export const CONNECTED = '#87af5f'

// A stage off the ramp (init, or one a later version adds) is drawn as secondary text.
export const stageColor = (stage: string): string => (Object.hasOwn(RAMP, stage) ? RAMP[stage] : WHERE)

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

function inked(text: string, paint: Paint, gap = 0): Seg {
  const seg: Seg = { text, color: paint.color }
  if (paint.bold) seg.bold = true
  if (gap) seg.gap = gap
  return seg
}

// One way of drawing the second row. They are tried in this order and the first
// that fits is drawn: the space round `│` closes up, then the bars shorten
// together, then the 7d meter goes, then the 5h one. No reset is drawn here at
// any width, and the Pane draws none either.
type Shape = { five: boolean; week: boolean; sp: number; cells: number }
function shapes(): Shape[] {
  const out: Shape[] = [{ five: true, week: true, sp: 2, cells: 10 }]
  for (const [five, week] of [[true, true], [true, false], [false, false]]) {
    for (let cells = 10; cells >= 5; cells--) out.push({ five, week, sp: 1, cells })
  }
  return out
}

// docs/03-decisions/2026-11-06-away-queue.md: `stopped` is a list now, an older
// record one object; the newest is drawn, with how many more wait behind it.
// lib/registry.js stoppedOf is the same shape — the mod cannot require it.
export function lastStopped(v: unknown): { kind?: unknown; command?: unknown; more: number } | null {
  const list = Array.isArray(v) ? v : v && typeof v === 'object' ? [v] : []
  const last = list[list.length - 1]
  return last && typeof last === 'object' ? { ...(last as { kind?: unknown; command?: unknown }), more: list.length - 1 } : null
}

// docs/03-decisions/2026-11-05-away-entrance.md: the user said they are leaving
// (leavingAt). What ran without them (preanswered) and what waits for them
// (stopped, hooks/guard.js). After the gate group, and the first group dropped
// when the row does not fit: the Pane and the phone say the same three things.
const STOPPED_COLS = 40

// away-stuck design §7: away is leavingAt (the user said 要離開, a number) or
// handoverAt (option one of the handover gate, an ISO string), leavingAt first.
export function awaySince(entry: Entry): number | undefined {
  const left = entry.leavingAt
  if (typeof left === 'number' && Number.isFinite(left)) return left
  const handed = typeof entry.handoverAt === 'string' ? Date.parse(entry.handoverAt) : NaN
  return Number.isFinite(handed) ? handed : undefined
}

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

export function bandRows(input: BandInput): Seg[][] | null {
  const { entry, others, gateUntil, context, limits, tasks, cols, now } = input
  if (!entry) return null
  const stage = str(entry.stage)
  const route = list(entry.route)
  const at = route.indexOf(stage)
  const flags = clashes(entry, others)
  const colour = stageColor(stage)
  const rail: Seg = { text: '▌', color: flags ? CLASH : colour }
  const used = (segs: Seg[]): number => segs.reduce((n, seg) => n + (seg.gap ?? 0) + width(seg.text), 0)

  const head: Seg[] = [rail, { text: `FANKEEL ${stage.toUpperCase()}`, color: colour, bold: true }]
  if (input.version !== undefined) head.push({ text: `v${input.version ?? '?'}`, color: WHERE, gap: 1 })
  if (at >= 0) head.push({ text: '●'.repeat(at + 1), color: colour, gap: 2 })
  if (route.length - at - 1 > 0) {
    const ahead: Seg = { text: '○'.repeat(route.length - at - 1), color: TODO }
    if (at < 0) ahead.gap = 2
    head.push(ahead)
  }
  const count: Seg[] = tasks && tasks.total > 0
    ? [{ text: 'tasks', color: WHERE, gap: 2 }, { text: `${Math.max(0, Math.min(tasks.done, tasks.total))}/${tasks.total}`, gap: 1 }]
    : []
  const started = since(entry, stage)
  const lang = input.lang
  const here: Seg[] = started === null
    ? []
    : [{ text: say(lang, 'band.here'), color: WHERE, gap: 2 }, { text: String(minutes(now - started)), gap: 1 }, { text: say(lang, 'band.min'), color: WHERE, gap: 1 }]
  const waits = (entry.waited && typeof entry.waited === 'object' ? entry.waited : {}) as Record<string, unknown>
  const wait = waits[stage]
  // A gate still open has not reached `waited` yet (gateClose adds it on the answer): its running time counts now.
  const openAt = [input.gateAt, entry.gateAt].find((v): v is number => typeof v === 'number' && Number.isFinite(v))
  const open = openAt === undefined ? 0 : Math.max(0, now - openAt)
  const waited = minutes((typeof wait === 'number' && Number.isFinite(wait) ? wait : 0) + open)
  const gate: Seg[] = gateUntil === null
    ? []
    : [
        { text: say(lang, 'band.gate'), backgroundColor: GUARD, color: INK, bold: true, gap: 2 },
        { text: say(lang, 'band.left', { n: secondsLeft(gateUntil, now) }), color: GUARD, bold: true, gap: 2 },
      ]
  const yours: Seg[] = gateUntil === null
    ? [{ text: say(lang, 'band.you'), color: WHERE, gap: 2 }, { text: String(waited), gap: 1 }, { text: say(lang, 'band.min'), color: WHERE, gap: 1 }]
    : [{ text: say(lang, 'band.youFor', { n: waited }), color: GUARD, gap: 2 }]
  // Follows the stage groups on row one and is the second group dropped, after the model: ✓ in green while Remote Control is connected, ✗ in the grey text colour when not (off is normal, not an alarm).
  const remote: Seg[] = [{ text: say(lang, 'band.remote'), color: WHERE, gap: 2 }, input.remote ? { text: '✓', color: CONNECTED, gap: 1 } : { text: '✗', color: WHERE, gap: 1 }]
  const model: Seg[] = input.model ? [{ text: input.effort ? `${input.model} · ${input.effort}` : input.model, color: WHERE, gap: 2 }] : []
  const away = awaySegs(entry, now, lang)
  // `drop` is how many of the five droppable groups are gone: the model, then 遠端, then the stage minutes, then the wait, then tasks.
  // The away group goes before any of them: it is the one group a person who is here does not need.
  const firstAt = (drop: number, withAway: boolean): Seg[] => {
    const a = drop < 5 ? count : []
    const b = drop < 4 ? yours : []
    const c = drop < 3 ? here : []
    const r = drop < 2 ? remote : []
    const m = drop < 1 ? model : []
    const w = withAway ? away : []
    return gateUntil === null ? [...head, ...a, ...c, ...b, ...w, ...r, ...m] : [...head, ...a, ...gate, ...w, ...b, ...c, ...r, ...m]
  }
  let first = firstAt(0, true)
  if (used(first) > cols) first = firstAt(0, false)
  for (let drop = 1; drop <= 5 && used(first) > cols; drop++) first = firstAt(drop, false)

  const five = limitOf(limits, 'five_hour')
  const week = limitOf(limits, 'seven_day')
  const secondAt = (shape: Shape): Seg[] => {
    const row: Seg[] = [rail]
    // A meter after the first is parted from it by `│`, with `sp` cells either side.
    const open = (label: string): void => {
      if (row.length === 1) {
        row.push({ text: label, color: DIM })
        return
      }
      row.push({ text: '│', color: DIM, gap: shape.sp }, { text: label, color: DIM, gap: shape.sp })
    }
    const draw = (part: number, whole: number, paint: Paint): void => {
      const { fill, track } = bar(part, whole, shape.cells)
      if (fill) row.push(inked(fill, paint))
      if (track) row.push({ text: track, color: DIM })
    }
    const marked = (part: number, whole: number, at: number, paint: Paint, markSeg: (text: string) => Seg): void => {
      for (const p of markedBar(part, whole, shape.cells, at)) {
        if (p.kind === 'fill') row.push(inked(p.text, paint))
        else row.push(p.kind === 'mark' ? markSeg(p.text) : { text: p.text, color: DIM })
      }
    }
    if (context) {
      const { window } = context
      const sized = typeof window === 'number' && Number.isFinite(window) && window > 0
      // With a window the colour and mark follow TokenBar's tiers by percent of that window; with none they follow the compact threshold. The white line is still the compact threshold.
      const paint = sized ? ctxWindowPaint(context.tokens, window) : ctxPaint(context.tokens, context.at)
      open('ctx ')
      if (sized) {
        // The white line sits at the compact threshold, when that is a point inside the window.
        if (context.at < window) {
          marked(context.tokens, window, context.at, paint, (text) => ({ text, color: '#ffffff', bold: true }))
        } else {
          draw(context.tokens, window, paint)
        }
        row.push(inked(kilo(context.tokens), paint, 1), { text: `/${kilo(window)}`, color: WHERE })
      } else if (Number.isFinite(context.at)) {
        draw(context.tokens, context.at, paint)
        row.push(inked(kilo(context.tokens), paint, 1), { text: `/${kilo(context.at)}`, color: WHERE })
      } else {
        // No window, and compact.at off is an infinite threshold: the count alone, with nothing to measure it against.
        row.push(inked(kilo(context.tokens), paint))
      }
      if (paint.mark) row.push(inked(paint.mark, paint, 1))
    }
    if (five && shape.five) {
      const paint = fivePaint(five.percentUsed)
      open('5h ')
      // The even pace: a `│` at the share of the five hours gone by, as on the 7d meter of TokenBar.
      const gone = elapsed(five, now, FIVE_HOURS)
      if (gone === null) draw(five.percentUsed, 100, paint)
      else {
        marked(five.percentUsed, 100, gone * 100, paint, (text) => ({ text, color: WHERE }))
      }
      row.push(inked(pct(five.percentUsed), paint, 1))
      if (paint.mark) row.push(inked(paint.mark, paint, 1))
    }
    if (week && shape.week) {
      const dev = deviation(week, now)
      const paint = weekPaint(week.percentUsed, dev)
      open('7d ')
      const gone = elapsed(week, now, WEEK)
      if (gone === null) draw(week.percentUsed, 100, paint)
      else {
        marked(week.percentUsed, 100, gone * 100, paint, (text) => ({ text, color: WHERE }))
      }
      row.push(inked(pct(week.percentUsed), paint, 1))
      if (dev !== null) {
        row.push(inked(signed(dev), paint, 2))
        if (paint.mark) row.push(inked(paint.mark, paint, 1))
      }
    }
    if (flags) row.push({ text: `⚑${flags}`, color: FLAG, bold: true, gap: 2 })
    return row
  }
  const tried = shapes().map(secondAt)
  const second = tried.find((row) => used(row) <= cols) ?? tried[tried.length - 1]
  // A second row with nothing but its rail is not drawn.
  return second.length > 1 ? [first, second] : [first]
}
